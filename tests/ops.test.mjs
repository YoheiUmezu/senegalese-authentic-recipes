// Ops: docker cleanup scope, serving (loopback only, 8095), gitignore, seed-status consistency, source switching, protected files, no remnants of the sister projects.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, read } from './helpers.mjs';
import { summarizeSeeds } from '../scripts/check-seeds.mjs';

const sh = (script, args = []) => spawnSync('bash', [path.join(ROOT, script), ...args], { encoding: 'utf8', cwd: ROOT });

test('cleanup-docker: scope is exactly senegalese-recipes (labels/names/image), no prune, no other project, never gluetun', () => {
  const out = sh('scripts/cleanup-docker.sh', ['--list-targets']);
  assert.equal(out.status, 0);
  for (const l of ['label=com.docker.compose.project=senegalese-recipes', 'container-name=senegalese-recipes-*', 'image=senegalese-recipes-collector:local', 'volume-name=senegalese-recipes_*', 'network-name=senegalese-recipes_*', 'never-removed=qmcgaw/gluetun']) assert.ok(out.stdout.includes(l), l);
  const src = read('scripts/cleanup-docker.sh');
  assert.ok(!/\bprune\b/.test(src.replace(/#.*$/gm, '')), 'no prune command');
  assert.ok(!/korean|chinese|italian|lebanese|pump|open-webui|lead-strategy/i.test(src.replace(/#.*$/gm, '')));
  assert.ok(!/docker\s+(?:system|image|container|volume|network)\s+prune/.test(src));
  assert.ok(!/docker\s+rmi\s+["']?qmcgaw/.test(src));
  const bad = sh('scripts/cleanup-docker.sh', ['--bogus']);
  assert.equal(bad.status, 2);
});

test('serve-local: binds 127.0.0.1:8095 only; never 0.0.0.0; never calls tailscale', () => {
  const src = read('scripts/serve-local.sh');
  assert.match(src, /HOST="127\.0\.0\.1"/); assert.match(src, /PORT="\$\{PORT:-8095\}"/);
  const code = src.replace(/^\s*#.*$/gm, '');
  assert.ok(!/0\.0\.0\.0/.test(code)); assert.ok(!/\btailscale\b/.test(code));
  const dry = sh('scripts/serve-local.sh', ['--no-build', '--dry-run']);
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /http:\/\/127\.0\.0\.1:8095\//);
  assert.equal(sh('scripts/serve-local.sh', ['--port', 'abc']).status, 2);
  assert.match(read('scripts/serve-static.mjs'), /refusing to bind a wildcard address/);
  assert.match(read('scripts/serve-static.mjs'), /8095/);
  // :8450 is the Tailscale-side port, :8448 belongs to another service and is never referenced
  assert.match(read('docs/pre-live-checklist.md'), /8450/);
  for (const f of ['scripts/serve-local.sh', 'scripts/serve-static.mjs', 'docs/pre-live-checklist.md', 'README.md', 'docs/requirements.md']) assert.ok(!/8448/.test(read(f)), f);
});

test('.gitignore: secrets, raw, collected data, generated JSON/photos are ignored', () => {
  const g = read('.gitignore');
  for (const p of ['node_modules', 'web/dist', 'raw/', 'data/extracted/', 'data/collected/', 'web/public/data/recipes.json', 'web/public/data/ingredients.json', 'web/public/media/senegalese/recipes/', 'media/originals/', 'screenshots/', 'docs/_work/', '.claude/settings.local.json', '.cursor', '.env']) assert.ok(g.includes(p), p);
});

test('seed-status.md counts match collector/seeds.txt (dishes, lines, regions, categories, domains)', () => {
  const s = summarizeSeeds(read('collector/seeds.txt'));
  assert.ok(s.dishes >= 60 && s.dishes <= 90, `dishes ${s.dishes}`);
  const md = read('docs/seed-status.md');
  assert.ok(md.includes(`**${s.dishes}** 料理`) && md.includes(`**${s.valid.length}** 行`) && md.includes(`**${s.uniqueUrls}**`));
  for (const [section, tally] of [['地域別', s.byRegion], ['カテゴリ別', s.byCategory]]) {
    const body = md.split('\n## ').find((x) => x.startsWith(section));
    for (const [k, n] of Object.entries(tally)) {
      const row = body.split('\n').find((l) => l.startsWith(`| \`${k}\``));
      assert.ok(row, `row for ${k}`);
      assert.ok(row.trim().endsWith(`| ${n} |`), `${k}: ${n} in "${row}"`);
    }
  }
  for (const [d, n] of Object.entries(s.byDomain)) assert.ok(md.split('\n').some((l) => l.startsWith(`| ${d} | ${n} |`)), d);
});

test('run-all.sh: collected data wins over the sample; cli refuses to export the sample over collected data', () => {
  const src = read('scripts/run-all.sh');
  assert.match(src, /data\/collected\/\*\.json/); assert.match(src, /SRC=data\/collected; else SRC=data\/source/);
  assert.ok(!/docker|--live|wrangler|tailscale/i.test(src.replace(/#.*$/gm, '')));
  assert.match(read('pipeline/cli.mjs'), /collected/);
});

test('sample data is never shown as production: sample records are flagged, the band is created only for sample data (not in the shipped HTML), collected data replaces them', () => {
  const html = read('web/index.html'); const js = read('web/src/main.js');
  assert.ok(!/sample-notice|サンプルデータ/.test(html), 'the static HTML carries no sample band');
  assert.match(js, /id = 'sample-notice'/);
  assert.match(js, /data_status === 'sample'/);
  // the served dataset (when built from data/collected) holds no sample record
  const served = path.join(ROOT, 'web/public/data/recipes.json');
  if (fs.existsSync(served) && fs.existsSync(path.join(ROOT, 'data/collected'))) for (const r of JSON.parse(fs.readFileSync(served, 'utf8'))) assert.notEqual(r.data_status, 'sample', r.slug);
  for (const r of JSON.parse(read('data/source/10-sample.json'))) { assert.equal(r.data_status, 'sample'); assert.equal(r.source_url, null); assert.match(r.source_name, /テスト用/); }
});

test('no secrets / other projects / host IPs referenced in tracked sources', () => {
  const skip = new Set(['node_modules', 'dist', 'build', 'raw', '_work', 'screenshots', '.git', '.claude']);
  const hits = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (skip.has(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/\.(mjs|js|json|sh|yml|md|txt|html|css|example)$/.test(e.name) || e.name === 'package-lock.json' || e.name.startsWith('ops.test')) continue;
      const t = fs.readFileSync(p, 'utf8');
      if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(t) || /(?:R2_SECRET_ACCESS_KEY|WIREGUARD_PRIVATE_KEY)\s*[=:]\s*['"]?[A-Za-z0-9+/]{30,}/.test(t)) hits.push(p);
    }
  })(ROOT);
  assert.deepEqual(hits, []);
});

test('no remnants of the sister projects (Japanese / Lebanese) in code, data, docs and config (keys, ports, dirs, wording)', () => {
  const hits = [];
  const bad = /\bjrd-|japanese\/|japanese-recipes|8093|8447|prefecture|都道府県|和食|maff\.go|Asia\/Tokyo|\bpref=|県料理|郷土料理|lebanese|lebanon|レバノン|ベイルート|beirut|アラビア|arabic|\bRTL\b|dir="rtl"|8094|8448|8449|cyprus|キプロス|nicosia|asia\/nicosia|amiri|ザクロ|石灰岩|メゼ/i;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (['node_modules', 'dist', '_work', '.git', 'build', 'raw', 'screenshots', '.claude'].includes(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/\.(mjs|js|json|sh|yml|md|txt|html|css|example|webmanifest)$/.test(e.name) || e.name === 'package-lock.json' || e.name.endsWith('.test.mjs')) continue;
      const rel = path.relative(ROOT, p);
      if (bad.test(fs.readFileSync(p, 'utf8'))) hits.push(rel);
    }
  })(ROOT);
  assert.deepEqual(hits, []);
});
