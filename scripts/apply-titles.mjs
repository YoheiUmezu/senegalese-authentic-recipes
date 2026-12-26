#!/usr/bin/env node
// Applies data/title-readings.json to source records: sets title_wo / title_fr / title_aliases / title_kana / title_ja for every record whose slug is in the table.
//   node scripts/apply-titles.mjs [--dir data/source] [--check]
// --check only reports differences (exit 1 when any record differs) and writes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dir = path.resolve(ROOT, args.includes('--dir') ? args[args.indexOf('--dir') + 1] : 'data/source');
const check = args.includes('--check');

const table = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/title-readings.json'), 'utf8'));
const bySlug = new Map(table.groups.flatMap((g) => g.items.map((i) => [i.slug, i])));

let diffs = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
  const file = path.join(dir, f);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(data)) continue;
  let changed = false;
  for (const r of data) {
    const t = bySlug.get(r.slug);
    if (!t) continue;
    const want = { title_wo: t.wo ?? '', title_fr: t.fr, title_aliases: t.aliases ?? [], title_kana: t.kana, title_ja: t.title_ja };
    for (const [k, v] of Object.entries(want)) if (JSON.stringify(r[k]) !== JSON.stringify(v)) { diffs++; changed = true; if (!check) r[k] = v; else console.log(`${f}: ${r.slug}.${k}: ${r[k]} → ${v}`); }
  }
  if (changed && !check) fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}
console.log(check ? `${diffs} difference(s)` : `applied (${diffs} field change(s))`);
if (check && diffs) process.exit(1);
