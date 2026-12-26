// Collector: dry-run, idempotence, politeness (robots / 403 / 429 / captcha / login wall + skip log),
// CY-egress + tunnel decision (HOST_PUBLIC_IP), peer selection, seeds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, tmpDir, rm, read } from './helpers.mjs';
import { runCollect, fixtureFetchers, gatedRun, main as collectMain } from '../collector/src/collect.mjs';
import { parseSeeds, robotsAllows, detectWall, readManifest } from '../collector/src/lib.mjs';
import { decide, parseGeo, normalizeIp, main as vpnMain, EXPECT_COUNTRY, HOST_IP_ENV } from '../collector/src/vpn-check.mjs';
import { findCountryId, pickPeers, exportLines, recommendationsUrl, main as peerMain } from '../collector/fetch-nord-cy-peer.mjs';

const FIX = path.join(ROOT, 'collector/fixtures');
const quiet = () => {};
const skipLog = (dir) => (fs.existsSync(path.join(dir, 'skip-log.jsonl')) ? fs.readFileSync(path.join(dir, 'skip-log.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);
const seeds = (...urls) => urls.map((url) => ({ url, source_name: 't', source_tier: 'blog' }));

// Documentation-range addresses (RFC 5737) — not real hosts.
const HOST_IP = '203.0.113.5';
const TUNNEL_IP = '198.51.100.9';
const geo = (country, ip) => async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ country, ip }) });

test('dry-run against fixtures stores html/text/meta/images and is idempotent', async () => {
  const raw = tmpDir();
  try {
    const f = fixtureFetchers(FIX);
    const s = parseSeeds(read('collector/fixtures/seeds.fixture.txt'));
    assert.equal(s.length, 4); // duplicate collapsed
    const a = await runCollect({ seeds: s, rawDir: raw, ...f, log: quiet });
    assert.equal(a.fetched, 3); assert.equal(a.failed, 1);
    const m = readManifest(path.join(raw, 'manifest.json'));
    const ok = Object.values(m.entries).filter((e) => e.status === 'ok');
    assert.equal(ok.length, 3);
    for (const e of ok) for (const k of ['html', 'text', 'meta']) assert.ok(fs.existsSync(path.join(raw, e[k])), e[k]);
    assert.ok(ok.some((e) => e.images.some((i) => i.file && fs.existsSync(path.join(raw, i.file)))));
    const b = await runCollect({ seeds: s, rawDir: raw, ...f, log: quiet });
    assert.equal(b.fetched, 0); assert.equal(b.skipped, 3); // already-fetched URLs are skipped
  } finally { rm(raw); }
});

test('CLI dry-run (--skip-vpn) works; --skip-vpn without --dry-run is refused', async () => {
  const raw = tmpDir();
  try {
    assert.equal(await collectMain(['--dry-run', '--skip-vpn', '--out', raw]), 0);
    assert.equal(await collectMain(['--skip-vpn', '--out', raw]), 2);
  } finally { rm(raw); }
});

test('robots-disallow is skipped without a request and logged with its reason', async () => {
  const raw = tmpDir(); let calls = 0;
  try {
    const st = await runCollect({ seeds: seeds('https://a.example/x'), rawDir: raw, fetchPage: async () => { calls++; return { status: 200, html: '<p>x</p>' }; }, fetchImage: async () => { throw new Error('n/a'); }, robots: async () => false, log: quiet });
    assert.equal(calls, 0); assert.equal(st.fetched, 0);
    assert.equal(skipLog(raw)[0].reason, 'robots-disallow');
  } finally { rm(raw); }
});

for (const code of [403, 429]) {
  test(`HTTP ${code} marks the host blocked: later URLs of that host are not requested, other hosts continue`, async () => {
    const raw = tmpDir(); const requested = [];
    try {
      const fetchPage = async (u) => { requested.push(u); return u.includes('blocked.example') && requested.filter((x) => x.includes('blocked.example')).length === 1 ? { status: code, html: '' } : { status: 200, html: '<main><h1>t</h1></main>' }; };
      const st = await runCollect({ seeds: seeds('https://blocked.example/1', 'https://blocked.example/2', 'https://ok.example/1'), rawDir: raw, fetchPage, fetchImage: async () => { throw new Error('x'); }, log: quiet });
      assert.deepEqual(requested, ['https://blocked.example/1', 'https://ok.example/1']);
      assert.equal(st.fetched, 1); assert.equal(st.skippedBlocked, 1);
      const reasons = skipLog(raw).map((e) => e.reason);
      assert.ok(reasons.includes(`http-${code}`) && reasons.includes('host-blocked'));
    } finally { rm(raw); }
  });
}

test('captcha → skipped + host blocked; login wall → skipped, host stays usable; nothing is saved for them', async () => {
  const raw = tmpDir();
  try {
    const pages = { 'https://c.example/1': '<div class="g-recaptcha"></div>', 'https://c.example/2': '<main><h1>x</h1></main>', 'https://l.example/1': '<form><input type="password"></form>', 'https://l.example/2': '<main><h1>ok</h1></main>' };
    const requested = [];
    const st = await runCollect({ seeds: seeds(...Object.keys(pages)), rawDir: raw, fetchPage: async (u) => { requested.push(u); return { status: 200, html: pages[u], finalUrl: u }; }, fetchImage: async () => { throw new Error('x'); }, log: quiet });
    assert.ok(!requested.includes('https://c.example/2'));
    assert.ok(requested.includes('https://l.example/2'));
    assert.equal(st.skippedWall, 2); assert.equal(st.fetched, 1);
    const log = skipLog(raw);
    assert.ok(log.some((e) => e.reason === 'captcha') && log.some((e) => e.reason === 'login-wall'));
    assert.ok(!fs.existsSync(path.join(raw, 'html', 'c.example')));
  } finally { rm(raw); }
});

test('detectWall / robotsAllows unit behaviour (English / Arabic / French wall phrases)', () => {
  assert.equal(detectWall('<div class="h-captcha"></div>'), 'captcha');
  assert.equal(detectWall('<p>ok</p>', 'https://x.example/member/login?next=/'), 'login-wall');
  assert.equal(detectWall('<main><h1>Tabbouleh</h1><p>Ingredients</p></main>', 'https://x.example/r/1'), null);
  assert.equal(detectWall('<main><h1>تبولة</h1><p>المقادير</p></main>', 'https://x.example/r/2'), null);
  assert.equal(detectWall('<p>Please sign in to continue</p><input type="password">', 'https://x.example/r/3'), 'login-wall');
  assert.equal(detectWall('<p>Vérification de sécurité : prouvez que vous n\'êtes pas un robot</p>', 'https://x.example/r/4'), 'captcha');
  const robots = 'User-agent: *\nDisallow: /admin/\nDisallow: /app/\nUser-agent: dotbot\nDisallow: /\n';
  assert.equal(robotsAllows(robots, '/recipe/6857440'), true);
  assert.equal(robotsAllows(robots, '/admin/x'), false);
});

test('egress decision: CY alone is NOT enough — it must also differ from the host IP', () => {
  assert.equal(EXPECT_COUNTRY, 'CY');
  const jp = (ip) => ({ country: 'CY', ip });
  assert.equal(decide([jp(TUNNEL_IP), jp(TUNNEL_IP)], { hostIp: HOST_IP }).ok, true);
  // host is in Cyprus: CY country, but the same IP as the host → no tunnel → abort
  const same = decide([jp(HOST_IP)], { hostIp: HOST_IP });
  assert.equal(same.ok, false); assert.match(same.reason, /NOT going through the VPN tunnel/);
  assert.equal(decide([{ country: 'US', ip: TUNNEL_IP }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([{ country: 'TR', ip: TUNNEL_IP }, jp(TUNNEL_IP)], { hostIp: HOST_IP }).ok, false);
  // the Lebanon-exit failure mode: geolocation services disagree (FR vs LB) → must stay a failure
  assert.equal(decide([{ country: 'FR', ip: TUNNEL_IP }, { country: 'LB', ip: TUNNEL_IP }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([jp(TUNNEL_IP), { country: 'LB', ip: TUNNEL_IP }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([jp(null)], { hostIp: HOST_IP }).ok, false); // no egress IP reported → unverifiable
  assert.equal(decide([jp(TUNNEL_IP), jp('198.51.100.77')], { hostIp: HOST_IP }).ok, false); // endpoints disagree
  assert.equal(decide([{ error: 'timeout' }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([], { hostIp: HOST_IP }).ok, false);
  // HOST_PUBLIC_IP missing / invalid → abort even when everything else looks fine
  assert.equal(decide([jp(TUNNEL_IP)], {}).ok, false);
  assert.equal(decide([jp(TUNNEL_IP)], { hostIp: '' }).ok, false);
  assert.equal(decide([jp(TUNNEL_IP)], { hostIp: 'not-an-ip' }).ok, false);
  assert.equal(HOST_IP_ENV, 'HOST_PUBLIC_IP');
  assert.deepEqual(parseGeo('cy\n'), { country: 'CY', ip: null });
  assert.deepEqual(parseGeo(`{"country":"CY","ip":"${TUNNEL_IP}"}`), { country: 'CY', ip: TUNNEL_IP });
  assert.deepEqual(parseGeo('<html>'), { country: null, ip: null });
  assert.equal(normalizeIp('010.0.0.1'), '10.0.0.1'); assert.equal(normalizeIp('999.1.1.1'), null);
});

test('HOST_PUBLIC_IP unset → abort BEFORE any network call and before work()', async () => {
  let fetched = 0; let worked = false;
  const err = [];
  const fetchImpl = async () => { fetched++; return { ok: true, text: async () => '{}' }; };
  const code = await gatedRun(() => vpnMain(['--endpoint', 'https://geo.example/a'], {}, { log: quiet, err: (m) => err.push(m) }, fetchImpl), async () => { worked = true; return 0; });
  assert.equal(code, 1); assert.equal(worked, false); assert.equal(fetched, 0);
  assert.match(err.join('\n'), /HOST_PUBLIC_IP is not set/);
  const bad = await vpnMain(['--endpoint', 'https://geo.example/a'], { HOST_PUBLIC_IP: 'abc' }, { log: quiet, err: quiet }, fetchImpl);
  assert.equal(bad, 1); assert.equal(fetched, 0);
});

test('CY country but egress IP == host IP (no tunnel) aborts before ANY request: work() is never called', async () => {
  let worked = false; const out = [];
  const code = await gatedRun(() => vpnMain(['--endpoint', 'https://geo.example/a'], { HOST_PUBLIC_IP: HOST_IP }, { log: (m) => out.push(m), err: (m) => out.push(m) }, geo('CY', HOST_IP)), async () => { worked = true; return 0; });
  assert.equal(code, 1); assert.equal(worked, false);
  assert.ok(out.join('\n').includes('NOT going through the VPN tunnel'));
});

test('non-CY egress aborts; CY egress through a different IP passes; no IP ever appears in the output', async () => {
  let worked = false; const out = [];
  const io = { log: (m) => out.push(m), err: (m) => out.push(m) };
  const env = { HOST_PUBLIC_IP: HOST_IP };
  const us = await gatedRun(() => vpnMain(['--endpoint', 'https://geo.example/a'], env, io, geo('US', TUNNEL_IP)), async () => { worked = true; return 0; });
  assert.equal(us, 1); assert.equal(worked, false);
  assert.ok(out.join('\n').includes('expected CY'));
  const ok = await gatedRun(() => vpnMain(['--endpoint', 'https://geo.example/a'], env, io, geo('CY', TUNNEL_IP)), async () => { worked = true; return 0; });
  assert.equal(ok, 0); assert.equal(worked, true);
  const all = out.join('\n');
  assert.ok(!all.includes(HOST_IP) && !all.includes(TUNNEL_IP), 'logs must not contain any IP address');
});

test('collector source: gate precedes playwright import; en-US / Asia/Nicosia; TLS errors never ignored; politeness reasons present', () => {
  const src = read('collector/src/collect.mjs');
  const calls = [...src.matchAll(/liveFetchers\(\)/g)].map((m) => m.index);
  assert.equal(calls.length, 2); // definition + a single call site
  assert.ok(calls[1] > src.indexOf('return gatedRun(')); // the only call is inside the gated work callback
  assert.ok(!/^import .*playwright/m.test(src)); // playwright is only imported dynamically, after the gate
  assert.match(src, /locale: 'en-US'/); assert.match(src, /Asia\/Nicosia/);
  assert.match(src, /ignoreHTTPSErrors: false/); assert.ok(!/ignoreHTTPSErrors: true/.test(src));
  for (const r of ['robots-disallow', 'http-', 'captcha', 'login-wall', 'host-blocked']) assert.ok(src.includes(r), r);
  // the host IP is never written anywhere by the collector code
  for (const f of ['collector/src/collect.mjs', 'collector/src/vpn-check.mjs', 'collector/src/post-collect.mjs']) {
    assert.ok(!/(writeFile|appendFile)[^;]*HOST_PUBLIC_IP/.test(read(f)), f);
  }
});

test('NordVPN peer fetcher: CY only, online only, valid key, public values only', () => {
  const pk = 'A'.repeat(43) + '=';
  const srv = (host, cc, status = 'online', key = pk) => ({ hostname: host, station: '203.0.113.7', status, load: 10, locations: [{ country: { code: cc } }], technologies: [{ identifier: 'wireguard_udp', metadata: [{ name: 'public_key', value: key }] }] });
  assert.equal(findCountryId([{ id: 1, code: 'US' }, { id: 108, code: 'CY' }]), 108);
  assert.match(recommendationsUrl(108), /country_id\]=108/);
  const peers = pickPeers([srv('cy1', 'CY'), srv('us1', 'US'), srv('cy2', 'CY', 'offline'), srv('cy3', 'CY', 'online', 'bad'), srv('cy4', 'CY')], 'cy4');
  assert.deepEqual(peers.map((p) => p.hostname), ['cy4', 'cy1']);
  const lines = exportLines(peers[0]).join('\n');
  assert.match(lines, /VPN_ENDPOINT_IP='203\.0\.113\.7'/); assert.ok(!/PRIVATE/i.test(lines));
});
test('peer fetcher main: exits 1 when CY is absent or has no peer', async () => {
  const io = { log: () => {}, err: () => {} };
  assert.equal(await peerMain([], io, async () => [{ id: 1, code: 'US' }]), 1);
  assert.equal(await peerMain([], io, async (u) => (u.includes('countries') ? [{ id: 9, code: 'CY' }] : [])), 1);
  const out = []; const pk = 'B'.repeat(43) + '=';
  const code = await peerMain(['--export'], { log: (l) => out.push(l), err: () => {} }, async (u) => (u.includes('countries') ? [{ id: 9, code: 'CY' }] : [{ hostname: 'cy9', station: '198.51.100.2', status: 'online', locations: [{ country: { code: 'CY' } }], technologies: [{ identifier: 'wireguard_udp', metadata: [{ name: 'public_key', value: pk }] }] }]));
  assert.equal(code, 0); assert.ok(out.some((l) => l.startsWith('export WIREGUARD_PUBLIC_KEY=')));
});

test('seeds.txt: 55-65 dishes, parses, no duplicate URLs, https only, hosts decidable, every region + the national bucket valid, hint lines complete', async () => {
  const s = parseSeeds(read('collector/seeds.txt'));
  assert.equal(new Set(s.map((x) => x.url)).size, s.length);
  assert.ok(s.every((x) => x.url.startsWith('https://')));
  const { sourceKindOfHost } = await import('../web/src/source-kind.js');
  for (const x of s) assert.ok(sourceKindOfHost(new URL(x.url).hostname), x.url);
  for (const x of s) assert.ok(['reference', 'blog', 'official'].includes(x.source_tier) && x.source_name, x.url);
  const { summarizeSeeds } = await import('../scripts/check-seeds.mjs');
  const sum = summarizeSeeds(read('collector/seeds.txt'));
  assert.ok(sum.dishes >= 55 && sum.dishes <= 65, `dish count ${sum.dishes}`);
  assert.equal(sum.uniqueUrls, s.length);
  const regions = JSON.parse(read('data/regions.json'));
  const cats = JSON.parse(read('data/categories.json'));
  assert.ok(sum.valid.every((v) => v.slug && v.dish && v.region && v.cat));
  for (const v of sum.valid) {
    assert.ok(regions.regions[v.region], `${v.slug}: region ${v.region}`);
    assert.ok(cats.recipe_categories[v.cat], `${v.slug}: category ${v.cat}`);
    if (v.region === 'national') assert.equal(v.area, null, `${v.slug}: national has no area`);
    else assert.equal(regions.areas[v.area]?.region, v.region, `${v.slug}: area ${v.area} decides the region`);
  }
  // one dish keeps one hint everywhere it appears
  const first = new Map();
  for (const v of sum.valid) { const k = `${v.region}|${v.area}|${v.cat}`; if (!first.has(v.slug)) first.set(v.slug, k); assert.equal(first.get(v.slug), k, v.slug); }
  for (const k of Object.keys(cats.recipe_categories)) assert.ok(sum.byCategory[k] > 0, `no seed for category ${k}`);
  // honest region coverage: a region is only claimed when the source says so, so some regions may stay empty — but national must exist
  assert.ok(sum.byRegion.national > 0);
});

test('compose / Dockerfile: lebanese-recipes names, no secrets, Nicosia timezone, host IP passed through only', () => {
  const c = read('collector/docker-compose.yml');
  assert.match(c, /^name: lebanese-recipes$/m);
  for (const n of ['lebanese-recipes-collector-host', 'lebanese-recipes-gluetun', 'lebanese-recipes-collector-gluetun', 'lebanese-recipes-collector:local']) assert.ok(c.includes(n), n);
  assert.ok(!/korean|chinese|italian/i.test(c));
  assert.match(c, /TZ: Asia\/Nicosia/);
  assert.match(c, /HOST_PUBLIC_IP: \$\{HOST_PUBLIC_IP:-\}/);
  assert.ok(!/WIREGUARD_PRIVATE_KEY:\s*[A-Za-z0-9+/=]{20,}/.test(c));
  assert.match(read('collector/Dockerfile'), /LABEL project="lebanese-recipes"/);
  const env = read('collector/.env.example');
  assert.match(env, /__PLACEHOLDER_/);
  assert.ok(!/^HOST_PUBLIC_IP=/m.test(env));
});
