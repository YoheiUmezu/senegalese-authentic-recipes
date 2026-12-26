// Collector: dry-run, idempotence, politeness (robots / 403 / 429 / captcha / login wall + skip log),
// SN-egress + tunnel decision (HOST_PUBLIC_IP), configurable fallback exit country, peer selection, seeds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, tmpDir, rm, read } from './helpers.mjs';
import { runCollect, fixtureFetchers, gatedRun, main as collectMain } from '../collector/src/collect.mjs';
import { parseSeeds, robotsAllows, detectWall, readManifest } from '../collector/src/lib.mjs';
import { decide, parseGeo, normalizeIp, resolveExpect, main as vpnMain, EXPECT_COUNTRY, EXPECT_ENV, HOST_IP_ENV } from '../collector/src/vpn-check.mjs';
import { findCountryId, pickPeers, exportLines, recommendationsUrl, main as peerMain } from '../collector/fetch-nord-sn-peer.mjs';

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

test('a PDF seed is never requested: skipped with pdf-manual-read (read by hand in curation)', async () => {
  const raw = tmpDir();
  try {
    let calls = 0;
    const st = await runCollect({ seeds: seeds('https://a.example/booklet.pdf', 'https://a.example/page'), rawDir: raw, fetchPage: async () => { calls++; return { status: 200, html: '<p>x</p>' }; }, fetchImage: async () => { throw new Error('n/a'); }, robots: async () => true, log: quiet });
    assert.equal(calls, 1); assert.equal(st.fetched, 1);
    assert.equal(skipLog(raw)[0].reason, 'pdf-manual-read');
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

test('detectWall / robotsAllows unit behaviour (English / French wall phrases)', () => {
  assert.equal(detectWall('<div class="h-captcha"></div>'), 'captcha');
  assert.equal(detectWall('<p>ok</p>', 'https://x.example/member/login?next=/'), 'login-wall');
  assert.equal(detectWall('<main><h1>Thiéboudienne</h1><p>Ingredients</p></main>', 'https://x.example/r/1'), null);
  assert.equal(detectWall('<main><h1>Ceebu jën</h1><p>Ingrédients</p></main>', 'https://x.example/r/2'), null);
  assert.equal(detectWall('<p>Please sign in to continue</p><input type="password">', 'https://x.example/r/3'), 'login-wall');
  assert.equal(detectWall('<p>Vérification de sécurité : prouvez que vous n\'êtes pas un robot</p>', 'https://x.example/r/4'), 'captcha');
  const robots = 'User-agent: *\nDisallow: /admin/\nDisallow: /app/\nUser-agent: dotbot\nDisallow: /\n';
  assert.equal(robotsAllows(robots, '/recipe/6857440'), true);
  assert.equal(robotsAllows(robots, '/admin/x'), false);
});

test('egress decision: SN alone is NOT enough — it must also differ from the host IP', () => {
  assert.equal(EXPECT_COUNTRY, 'SN');
  const jp = (ip) => ({ country: 'SN', ip });
  assert.equal(decide([jp(TUNNEL_IP), jp(TUNNEL_IP)], { hostIp: HOST_IP }).ok, true);
  // the host itself looks like SN: right country, but the same IP as the host → no tunnel → abort
  const same = decide([jp(HOST_IP)], { hostIp: HOST_IP });
  assert.equal(same.ok, false); assert.match(same.reason, /NOT going through the VPN tunnel/);
  assert.equal(decide([{ country: 'US', ip: TUNNEL_IP }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([{ country: 'TR', ip: TUNNEL_IP }, jp(TUNNEL_IP)], { hostIp: HOST_IP }).ok, false);
  // the geolocation-disagreement failure mode (an SN exit that one service places in FR, another in SN) → must stay a failure: the gate is never relaxed
  assert.equal(decide([{ country: 'FR', ip: TUNNEL_IP }, { country: 'SN', ip: TUNNEL_IP }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([jp(TUNNEL_IP), { country: 'FR', ip: TUNNEL_IP }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([jp(TUNNEL_IP), { country: 'GM', ip: TUNNEL_IP }], { hostIp: HOST_IP }).ok, false); // a neighbour country is no substitute while SN is expected
  assert.equal(decide([jp(null)], { hostIp: HOST_IP }).ok, false); // no egress IP reported → unverifiable
  assert.equal(decide([jp(TUNNEL_IP), jp('198.51.100.77')], { hostIp: HOST_IP }).ok, false); // endpoints disagree
  assert.equal(decide([{ error: 'timeout' }], { hostIp: HOST_IP }).ok, false);
  assert.equal(decide([], { hostIp: HOST_IP }).ok, false);
  // HOST_PUBLIC_IP missing / invalid → abort even when everything else looks fine
  assert.equal(decide([jp(TUNNEL_IP)], {}).ok, false);
  assert.equal(decide([jp(TUNNEL_IP)], { hostIp: '' }).ok, false);
  assert.equal(decide([jp(TUNNEL_IP)], { hostIp: 'not-an-ip' }).ok, false);
  assert.equal(HOST_IP_ENV, 'HOST_PUBLIC_IP');
  assert.deepEqual(parseGeo('sn\n'), { country: 'SN', ip: null });
  assert.deepEqual(parseGeo(`{"country":"SN","ip":"${TUNNEL_IP}"}`), { country: 'SN', ip: TUNNEL_IP });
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

test('SN country but egress IP == host IP (no tunnel) aborts before ANY request: work() is never called', async () => {
  let worked = false; const out = [];
  const code = await gatedRun(() => vpnMain(['--endpoint', 'https://geo.example/a'], { HOST_PUBLIC_IP: HOST_IP }, { log: (m) => out.push(m), err: (m) => out.push(m) }, geo('SN', HOST_IP)), async () => { worked = true; return 0; });
  assert.equal(code, 1); assert.equal(worked, false);
  assert.ok(out.join('\n').includes('NOT going through the VPN tunnel'));
});

test('non-SN egress aborts; SN egress through a different IP passes; no IP ever appears in the output', async () => {
  let worked = false; const out = [];
  const io = { log: (m) => out.push(m), err: (m) => out.push(m) };
  const env = { HOST_PUBLIC_IP: HOST_IP };
  const us = await gatedRun(() => vpnMain(['--endpoint', 'https://geo.example/a'], env, io, geo('US', TUNNEL_IP)), async () => { worked = true; return 0; });
  assert.equal(us, 1); assert.equal(worked, false);
  assert.ok(out.join('\n').includes('expected SN'));
  const ok = await gatedRun(() => vpnMain(['--endpoint', 'https://geo.example/a'], env, io, geo('SN', TUNNEL_IP)), async () => { worked = true; return 0; });
  assert.equal(ok, 0); assert.equal(worked, true);
  const all = out.join('\n');
  assert.ok(!all.includes(HOST_IP) && !all.includes(TUNNEL_IP), 'logs must not contain any IP address');
});

test('fallback exit country is configurable (option or VPN_EXPECT_COUNTRY) but the gate stays just as strict; default is SN', async () => {
  assert.equal(EXPECT_ENV, 'VPN_EXPECT_COUNTRY');
  assert.equal(resolveExpect(undefined, {}), 'SN');
  assert.equal(resolveExpect(undefined, { VPN_EXPECT_COUNTRY: 'gm' }), 'GM');
  assert.equal(resolveExpect('ma', { VPN_EXPECT_COUNTRY: 'GM' }), 'MA'); // the option wins
  for (const bad of ['SEN', 'S', '1', 'S N']) assert.equal(resolveExpect(bad, {}), null, bad);
  const io = { log: quiet, err: quiet };
  const env = { HOST_PUBLIC_IP: HOST_IP };
  const ep = ['--endpoint', 'https://geo.example/a'];
  // a configured fallback country passes only on exactly that country, through the tunnel
  assert.equal(await vpnMain(ep, { ...env, VPN_EXPECT_COUNTRY: 'GM' }, io, geo('GM', TUNNEL_IP)), 0);
  assert.equal(await vpnMain(ep, { ...env, VPN_EXPECT_COUNTRY: 'GM' }, io, geo('SN', TUNNEL_IP)), 1);
  assert.equal(await vpnMain(ep, env, io, geo('GM', TUNNEL_IP)), 1); // default SN: GM is refused
  assert.equal(await vpnMain([...ep, '--expect', 'MR'], env, io, geo('MR', TUNNEL_IP)), 0);
  // fallback does not weaken the tunnel proof or the HOST_PUBLIC_IP requirement
  assert.equal(await vpnMain(ep, { ...env, VPN_EXPECT_COUNTRY: 'GM' }, io, geo('GM', HOST_IP)), 1);
  assert.equal(await vpnMain(ep, { VPN_EXPECT_COUNTRY: 'GM' }, io, geo('GM', TUNNEL_IP)), 1);
  // several services must name the same country: one dissenting answer fails the gate
  let n = 0; const mixed = async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ country: n++ ? 'FR' : 'SN', ip: TUNNEL_IP }) });
  assert.equal(await vpnMain(['--endpoint', 'https://geo.example/a', '--endpoint', 'https://geo.example/b'], env, io, mixed), 1);
  // an invalid country configuration is refused before any request
  let calls = 0; const counting = async () => { calls++; return geo('SN', TUNNEL_IP)(); };
  assert.equal(await vpnMain(ep, { ...env, VPN_EXPECT_COUNTRY: 'SENEGAL' }, io, counting), 2); assert.equal(calls, 0);
});

test('collector source: gate precedes playwright import; Dakar timezone, French-first language; TLS errors never ignored; politeness reasons present', () => {
  const src = read('collector/src/collect.mjs');
  const calls = [...src.matchAll(/liveFetchers\(\)/g)].map((m) => m.index);
  assert.equal(calls.length, 2); // definition + a single call site
  assert.ok(calls[1] > src.indexOf('return gatedRun(')); // the only call is inside the gated work callback
  assert.ok(!/^import .*playwright/m.test(src)); // playwright is only imported dynamically, after the gate
  assert.match(src, /Africa\/Dakar/); assert.match(src, /LANG_HEADER = 'fr-FR/); assert.ok(!/Nicosia|Cyprus|Lebanon/.test(src));
  assert.match(src, /ignoreHTTPSErrors: false/); assert.ok(!/ignoreHTTPSErrors: true/.test(src));
  for (const r of ['robots-disallow', 'http-', 'captcha', 'login-wall', 'host-blocked']) assert.ok(src.includes(r), r);
  // the host IP is never written anywhere by the collector code
  for (const f of ['collector/src/collect.mjs', 'collector/src/vpn-check.mjs', 'collector/src/post-collect.mjs']) {
    assert.ok(!/(writeFile|appendFile)[^;]*HOST_PUBLIC_IP/.test(read(f)), f);
  }
});

test('NordVPN peer fetcher: SN only (default), online only, valid key, public values only; another country only when asked', () => {
  const pk = 'A'.repeat(43) + '=';
  const srv = (host, cc, status = 'online', key = pk) => ({ hostname: host, station: '203.0.113.7', status, load: 10, locations: [{ country: { code: cc } }], technologies: [{ identifier: 'wireguard_udp', metadata: [{ name: 'public_key', value: key }] }] });
  assert.equal(findCountryId([{ id: 1, code: 'US' }, { id: 108, code: 'SN' }]), 108);
  assert.equal(findCountryId([{ id: 1, code: 'US' }, { id: 77, code: 'GM' }], 'GM'), 77);
  assert.match(recommendationsUrl(108), /country_id\]=108/);
  const peers = pickPeers([srv('sn3', 'SN'), srv('us1', 'US'), srv('sn2', 'SN', 'offline'), srv('sn9', 'SN', 'online', 'bad'), srv('sn4', 'SN')], 'sn4');
  assert.deepEqual(peers.map((p) => p.hostname), ['sn4', 'sn3']);
  assert.deepEqual(pickPeers([srv('gm1', 'GM'), srv('sn3', 'SN')], '', 'GM').map((p) => p.hostname), ['gm1']);
  const lines = exportLines(peers[0]).join('\n');
  assert.match(lines, /VPN_EXPECT_COUNTRY='SN'/);
  assert.match(lines, /VPN_ENDPOINT_IP='203\.0\.113\.7'/); assert.ok(!/PRIVATE/i.test(lines));
});
test('peer fetcher main: exits 1 when SN is absent or has no peer; --country switches deliberately', async () => {
  const io = { log: () => {}, err: () => {} };
  assert.equal(await peerMain([], io, async () => [{ id: 1, code: 'US' }]), 1);
  assert.equal(await peerMain([], io, async (u) => (u.includes('countries') ? [{ id: 9, code: 'SN' }] : [])), 1);
  const out = []; const pk = 'B'.repeat(43) + '=';
  const code = await peerMain(['--export'], { log: (l) => out.push(l), err: () => {} }, async (u) => (u.includes('countries') ? [{ id: 9, code: 'SN' }] : [{ hostname: 'sn4.nordvpn.com', station: '198.51.100.2', status: 'online', locations: [{ country: { code: 'SN' } }], technologies: [{ identifier: 'wireguard_udp', metadata: [{ name: 'public_key', value: pk }] }] }]));
  assert.equal(code, 0); assert.ok(out.some((l) => l.startsWith('export WIREGUARD_PUBLIC_KEY=')));
  assert.equal(await peerMain(['--country', 'SENEGAL'], io, async () => []), 2);
  const gm = []; await peerMain(['--country', 'GM', '--export'], { log: (l) => gm.push(l), err: () => {} }, async (u) => (u.includes('countries') ? [{ id: 5, code: 'GM' }] : [{ hostname: 'gm1.nordvpn.com', station: '198.51.100.3', status: 'online', locations: [{ country: { code: 'GM' } }], technologies: [{ identifier: 'wireguard_udp', metadata: [{ name: 'public_key', value: pk }] }] }]));
  assert.ok(gm.includes("export VPN_EXPECT_COUNTRY='GM'"));
});

test('seeds.txt: 60+ dishes, majority of seed URLs outside Wikipedia, parses, no duplicate URLs, https only, hosts decidable, every region + the national bucket valid, hint lines complete', async () => {
  const s = parseSeeds(read('collector/seeds.txt'));
  assert.equal(new Set(s.map((x) => x.url)).size, s.length);
  assert.ok(s.every((x) => x.url.startsWith('https://')));
  const { sourceKindOfHost } = await import('../web/src/source-kind.js');
  for (const x of s) assert.ok(sourceKindOfHost(new URL(x.url).hostname), x.url);
  for (const x of s) assert.ok(['reference', 'blog', 'official'].includes(x.source_tier) && x.source_name, x.url);
  const { summarizeSeeds } = await import('../scripts/check-seeds.mjs');
  const sum = summarizeSeeds(read('collector/seeds.txt'));
  assert.ok(sum.dishes >= 60 && sum.dishes <= 90, `dish count ${sum.dishes}`);
  assert.equal(sum.uniqueUrls, s.length);
  const wiki = s.filter((x) => /(^|\.)(wikipedia|wikibooks|wikimedia)\.org$/.test(new URL(x.url).hostname)).length;
  assert.ok(wiki * 2 < s.length, `Wikipedia/Wikibooks seeds (${wiki}) must be a minority of ${s.length}: captchas are likelier through a VPN`);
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

test('compose / Dockerfile: senegalese-recipes names, no secrets, Dakar timezone, host IP and expected country passed through', () => {
  const c = read('collector/docker-compose.yml');
  assert.match(c, /^name: senegalese-recipes$/m);
  for (const n of ['senegalese-recipes-collector-host', 'senegalese-recipes-gluetun', 'senegalese-recipes-collector-gluetun', 'senegalese-recipes-collector:local']) assert.ok(c.includes(n), n);
  assert.ok(!/korean|chinese|italian|lebanese/i.test(c));
  assert.match(c, /TZ: Africa\/Dakar/);
  assert.match(c, /VPN_EXPECT_COUNTRY: \$\{VPN_EXPECT_COUNTRY:-SN\}/);
  assert.ok(!/8448|8449/.test(c));
  assert.match(c, /HOST_PUBLIC_IP: \$\{HOST_PUBLIC_IP:-\}/);
  assert.ok(!/WIREGUARD_PRIVATE_KEY:\s*[A-Za-z0-9+/=]{20,}/.test(c));
  assert.match(read('collector/Dockerfile'), /LABEL project="senegalese-recipes"/);
  const env = read('collector/.env.example');
  assert.match(env, /__PLACEHOLDER_/);
  assert.ok(!/^HOST_PUBLIC_IP=/m.test(env));
});
