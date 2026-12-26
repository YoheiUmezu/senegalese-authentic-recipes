#!/usr/bin/env node
// Summarises collector/seeds.txt: valid (uncommented) seeds per region and per domain, and the commented-out (held) URLs.
// The `# region=<key> area=<key|-> cat=<key> slug=<slug> dish=<name>` comment before a URL is the curator's hint (the collector itself ignores it).
// A page that describes several dishes (one Wikipedia article) is listed once per dish; the collector fetches each distinct URL once.
// region/area are a PLAN to be confirmed against the collected source in stage 2 (national = no established origin); they are not data.
//   node scripts/check-seeds.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function summarizeSeeds(text) {
  const valid = [];
  const held = [];
  let region = null, area = null, cat = null, slug = null, dish = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const hint = line.match(/^#\s*region=([a-z-]+)\s+area=([a-z-]+|-)\s+cat=([a-z-]+)\s+slug=([a-z0-9-]+)\s+dish=(.+?)\s*$/);
    if (hint) { region = hint[1]; area = hint[2] === '-' ? null : hint[2]; cat = hint[3]; slug = hint[4]; dish = hint[5]; continue; }
    if (/^https?:\/\/\S+$/.test(line)) valid.push({ url: line, region, area, cat, slug, dish });
    const c = line.match(/^#\s*(https?:\/\/\S+)\s*(?:#\s*(.*))?$/);
    if (c) held.push({ url: c[1], note: c[2] ?? '' });
  }
  const tally = (list, key) => list.reduce((a, x) => { const k = key(x); a[k] = (a[k] ?? 0) + 1; return a; }, {});
  const host = (u) => new URL(u).hostname;
  const dishes = [...new Map(valid.map((x) => [x.slug, x])).values()];
  return {
    valid, held,
    // per DISH (a dish counts once even when several pages describe it): region / category come from its first hint
    byRegion: tally(dishes, (x) => x.region ?? 'unknown'),
    byCategory: tally(dishes, (x) => x.cat ?? 'unknown'),
    byDomain: tally([...new Set(valid.map((x) => x.url))], (u) => host(u)), // distinct URLs
    dishes: new Set(valid.map((x) => x.slug)).size,
    uniqueUrls: new Set(valid.map((x) => x.url)).size,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = summarizeSeeds(fs.readFileSync(path.join(ROOT, 'collector/seeds.txt'), 'utf8'));
  if (process.argv.includes('--json')) console.log(JSON.stringify({ valid: s.valid.length, held: s.held.length, byRegion: s.byRegion, byCategory: s.byCategory, byDomain: s.byDomain, dishes: s.dishes, uniqueUrls: s.uniqueUrls }, null, 2));
  else {
    console.log(`valid seed lines: ${s.valid.length} (${s.uniqueUrls} distinct URLs, ${s.dishes} dishes) · held/commented URLs: ${s.held.length}`);
    for (const [k, n] of Object.entries(s.byRegion).sort()) console.log(`  region ${k}: ${n}`);
    for (const [k, n] of Object.entries(s.byCategory).sort()) console.log(`  category ${k}: ${n}`);
    for (const [k, n] of Object.entries(s.byDomain).sort()) console.log(`  domain ${k}: ${n}`);
  }
}
