// Pipeline: region table, normalization, validation, SQLite integrity, idempotent export, site extractors, title rules, seeds ↔ titles.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, tmpDir, rm, readJson, read } from './helpers.mjs';
import { validateRegions, validateRecipes, validateDictionary, REGION_KEYS, KANA_RE } from '../pipeline/lib/validate.mjs';
import { buildResolver } from '../pipeline/lib/normalize.mjs';
import { extractPage, draftFromPage } from '../pipeline/lib/extract-sites.mjs';
import { leaksAlternative } from '../pipeline/lib/steps.mjs';
import { summarizeSeeds } from '../scripts/check-seeds.mjs';
import { fold, hasJapanese } from '../web/src/fold.js';

const regions = readJson('data/regions.json');
const dict = readJson('data/ingredients.dictionary.json');
const cats = readJson('data/categories.json');

function runCli(args) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'pipeline/cli.mjs'), ...args], { encoding: 'utf8', cwd: ROOT });
  return { code: r.status, out: r.stdout + r.stderr };
}
// One throw-away export of the SAMPLE data (generated JSON is gitignored, so tests must not depend on web/public/data).
const sampleDir = tmpDir();
const sampleArgs = ['all', '--source', 'data/source', '--out', path.join(sampleDir, 'out'), '--db', path.join(sampleDir, 'l.sqlite'), '--build', path.join(sampleDir, 'build')];
const sampleRun = runCli(sampleArgs);
const sampleRecipes = () => JSON.parse(fs.readFileSync(path.join(sampleDir, 'out', 'recipes.json'), 'utf8'));
test.after(() => rm(sampleDir));

test('regions.json: 5 regions + national; every area maps to a known region; boundary cases carry a note; only the table decides the region', () => {
  assert.deepEqual(validateRegions(regions), []);
  assert.deepEqual(Object.keys(regions.regions).sort(), [...REGION_KEYS].sort());
  assert.deepEqual(regions.order, ['dakar-cap-vert', 'saint-louis-nord', 'casamance-sud', 'sine-saloum-centre', 'est-interieur', 'national']);
  assert.deepEqual(REGION_KEYS.filter((k) => k !== 'national').map((k) => regions.regions[k].label_ja), ['ダカール・キャップヴェール', 'サン＝ルイ・北部', 'カザマンス・南部', 'シヌ・サルーム・中部', '東部・内陸部']);
  assert.equal(regions.regions.national.label_ja, '全国・由来不特定');
  for (const [k, a] of Object.entries(regions.areas)) assert.ok(regions.regions[a.region] && a.region !== 'national', k);
  const expect = { dakar: 'dakar-cap-vert', goree: 'dakar-cap-vert', 'saint-louis': 'saint-louis-nord', louga: 'saint-louis-nord', ziguinchor: 'casamance-sud', kolda: 'casamance-sud', kaolack: 'sine-saloum-centre', fatick: 'sine-saloum-centre', tambacounda: 'est-interieur', kedougou: 'est-interieur' };
  for (const [k, r] of Object.entries(expect)) assert.equal(regions.areas[k].region, r, k);
  for (const k of ['matam', 'joal-fadiouth', 'thies', 'touba']) { assert.equal(regions.areas[k].boundary, true, k); assert.ok(regions.areas[k].note.length > 10, k); }
  for (const k of REGION_KEYS.filter((x) => x !== 'national')) assert.ok(Object.values(regions.areas).some((a) => a.region === k), `${k} has areas`);
  const broken = JSON.parse(JSON.stringify(regions));
  broken.areas.dakar.region = 'national'; delete broken.areas.thies.note;
  assert.ok(validateRegions(broken).length >= 2);
});

test('README documents the region boundary decisions', () => {
  const md = read('README.md');
  for (const w of ['ダカール・キャップヴェール', 'サン＝ルイ・北部', 'カザマンス・南部', 'シヌ・サルーム・中部', '東部・内陸部', '全国', 'トゥーバ', 'region_basis', 'data/regions.json']) assert.ok(md.includes(w), w);
});

test('categories: dish categories (8 kinds) and ingredient categories never share a key (they share the fallback image namespace)', () => {
  for (const k of ['rice', 'stew', 'fish', 'meat-poultry', 'legume-veg', 'porridge', 'fried-snack', 'sweets-drinks']) assert.ok(cats.recipe_categories[k], k);
  assert.deepEqual(Object.keys(cats.recipe_categories).filter((k) => k in cats.ingredient_categories), []);
  assert.ok(!Object.keys(cats.recipe_categories).includes('recipe'));
});

test('sample pipeline: 0 errors, integrity OK, JSON export is idempotent, excluded samples never reach the app', () => {
  assert.equal(sampleRun.code, 0, sampleRun.out);
  assert.match(sampleRun.out, /integrity check: OK/);
  assert.match(sampleRun.out, /duplicate slugs=0 missing required fields=0 unregistered canonicals=0/);
  const files = ['recipes.json', 'ingredients.json', 'categories.json', 'regions.json'];
  const out = path.join(sampleDir, 'out');
  const first = files.map((f) => fs.readFileSync(path.join(out, f), 'utf8'));
  const again = runCli(sampleArgs);
  assert.equal(again.code, 0, again.out);
  assert.match(again.out, /recipes\.json \(unchanged\)/);
  assert.deepEqual(files.map((f) => fs.readFileSync(path.join(out, f), 'utf8')), first);
  const recipes = JSON.parse(first[0]);
  assert.equal(recipes.length, 10);
  assert.ok(!recipes.some((r) => r.slug.startsWith('excluded-')));
  for (const k of REGION_KEYS) assert.ok(recipes.some((r) => r.region === k), `sample covers ${k}`);
  for (const r of recipes) {
    assert.ok(r.image_key.startsWith('senegalese/'));
    assert.ok(r.region_basis.length > 5);
    assert.ok(r.region === 'national' ? r.area == null : regions.areas[r.area]?.region === r.region, `${r.slug}: area decides region`);
    assert.ok(r.steps.every((s) => typeof s === 'string' && s.length > 0));
    assert.equal(r.source_kind, 'sample');
    assert.ok(r.title_wo !== undefined && r.title_fr.length > 2 && Array.isArray(r.title_aliases), r.slug);
  }
  const report = fs.readFileSync(path.join(sampleDir, 'build/excluded-report.md'), 'utf8');
  for (const id of ['excluded-easy-thieb', 'excluded-vegan-mafe', 'excluded-microwave-ndambe', 'excluded-instant-mix', 'excluded-canned-beans', 'excluded-fusion', 'excluded-en-source-title', 'excluded-fr-title']) assert.ok(report.includes(id), id);
});

test('SQLite integrity: duplicate slugs, missing fields and unregistered canonicals are all caught (0 in the sample)', () => {
  const dup = tmpDir();
  try {
    fs.mkdirSync(path.join(dup, 'src'));
    const sample = readJson('data/source/10-sample.json');
    fs.writeFileSync(path.join(dup, 'src', 'a.json'), JSON.stringify([sample[0], sample[0]]));
    const r = runCli(['validate', '--source', path.join(dup, 'src'), '--db', path.join(dup, 'x.sqlite'), '--build', path.join(dup, 'b'), '--out', path.join(dup, 'o')]);
    assert.notEqual(r.code, 0); assert.match(r.out, /DUPLICATE_SLUG/);
    const bad = JSON.parse(JSON.stringify(sample[1]));
    bad.ingredients.push({ name: 'ドラゴンフルーツの粉', required: true, amount_label: '少々' });
    fs.writeFileSync(path.join(dup, 'src', 'a.json'), JSON.stringify([bad]));
    const r2 = runCli(['validate', '--source', path.join(dup, 'src'), '--db', path.join(dup, 'x.sqlite'), '--build', path.join(dup, 'b'), '--out', path.join(dup, 'o')]);
    assert.notEqual(r2.code, 0); assert.match(r2.out, /UNREGISTERED_CANONICAL/);
    delete bad.ingredients.at(-1).name; bad.ingredients.pop(); bad.steps = [];
    fs.writeFileSync(path.join(dup, 'src', 'a.json'), JSON.stringify([bad]));
    const r3 = runCli(['validate', '--source', path.join(dup, 'src'), '--db', path.join(dup, 'x.sqlite'), '--build', path.join(dup, 'b'), '--out', path.join(dup, 'o')]);
    assert.notEqual(r3.code, 0); assert.match(r3.out, /MISSING_FIELD/);
  } finally { rm(dup); }
});

test('dictionary: every entry has label_ja / label_fr / label_wo / aliases; no alias is claimed twice; katakana, English, French and Wolof ways in', () => {
  assert.deepEqual(validateDictionary(dict, cats, buildResolver(dict).collisions), []);
  assert.ok(Object.keys(dict).length >= 80);
  const r = buildResolver(dict);
  const cases = { 'ササゲ': 'black-eyed-pea', 'ささげ': 'black-eyed-pea', 'niébé': 'black-eyed-pea', 'niebe': 'black-eyed-pea', 'black-eyed peas': 'black-eyed-pea', 'ñebbe': 'black-eyed-pea', 'cowpeas': 'black-eyed-pea',
    '落花生': 'peanut', 'ピーナッツ': 'peanut', 'gerte': 'peanut', 'arachide': 'peanut', 'groundnut': 'peanut', 'ピーナッツペースト': 'peanut-paste', 'オクラ': 'okra', 'gombo': 'okra', 'kandja': 'okra',
    'ミレット': 'millet', 'mil': 'millet', 'souna': 'millet', 'ハイビスカス': 'hibiscus', 'bissap': 'hibiscus', 'oseille de guinée': 'hibiscus', 'タマリンド': 'tamarind', 'dakhar': 'tamarind',
    'ゲッジ': 'guedj', 'ネテトゥ': 'netetu', 'soumbala': 'netetu', 'kethiakh': 'kethiakh', 'ケティアク': 'kethiakh', 'ヤギ肉': 'goat', 'mutton': null,
    '玉ねぎ': 'onion', 'oignon': 'onion', 'ニンニク': 'garlic', 'tomate': 'tomato', 'トマトペースト': 'tomato-paste', 'concentré de tomate': 'tomato-paste', 'パーム油': 'palm-oil', 'huile de palme': 'palm-oil',
    '2 cups black-eyed peas': null, '米（長粒米）500g': 'rice', 'ごはん': null };
  for (const [raw, want] of Object.entries(cases)) { if (want !== null) assert.equal(r.resolve(raw), want, raw); }
  assert.equal(r.resolve('gousses d\'ail'), 'garlic');
  // folding: case, diacritics, ŋ, spaces, long vowel marks
  assert.equal(fold('Thiéboudienne'), fold('thieboudienne'));
  assert.equal(fold('Ceebu jën'), fold('ceebu jen'));
  assert.equal(fold('Ñebbe'), fold('nebbe'));
  assert.equal(fold('Doomu ŋaar'), fold('doomu naar'));
  assert.equal(fold('チェーブジェン'), fold('ちぇぶじぇん'));
  assert.equal(fold('Thiéré bassi-salté'), fold('thiere bassi salte'));
  const toKata = (t) => t.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  for (const [c, e] of Object.entries(dict)) { assert.equal(r.resolve(toKata(e.label_ja)), c, `${c}: katakana spelling of the label resolves`); assert.equal(r.resolve(e.label_fr), c, `${c}: French label resolves`); if (e.label_wo) assert.equal(r.resolve(e.label_wo), c, `${c}: Wolof label resolves`); }
  // a broken entry is rejected
  const broken = { ...dict, bad: { label_ja: 'ひよこ', label_fr: '漢字', label_wo: '漢字', category: 'vegetable', aliases: [] } };
  const codes = validateDictionary(broken, cats, buildResolver(broken).collisions).map((e) => e.code);
  assert.ok(codes.includes('BAD_LABEL_FR') && codes.includes('BAD_LABEL_WO'), codes.join());
});

test('validation catches broken records', () => {
  const base = JSON.parse(JSON.stringify(sampleRecipes().find((x) => x.region === 'casamance-sud')));
  const codes = (mut) => validateRecipes([mut(JSON.parse(JSON.stringify(base)))], dict, cats, regions, {}).map((e) => e.code ?? e.rule ?? String(e));
  assert.deepEqual(codes((r) => r), []);
  assert.ok(codes((r) => { r.ingredients[0].canonical = 'no-such-ingredient'; return r; }).join().includes('UNREGISTERED_CANONICAL'));
  assert.ok(codes((r) => { r.region = 'atlantis'; return r; }).join().includes('BAD_REGION'));
  assert.ok(codes((r) => { r.region_basis = ''; return r; }).join().includes('MISSING_REGION_BASIS'));
  assert.ok(codes((r) => { r.region = 'saint-louis-nord'; r.area = null; return r; }).join().includes('MISSING_AREA'));
  assert.ok(codes((r) => { r.area = 'atlantis'; return r; }).join().includes('BAD_AREA'));
  assert.ok(codes((r) => { r.region = 'saint-louis-nord'; r.area = 'ziguinchor'; return r; }).join().includes('REGION_MISMATCH'));
  assert.ok(codes((r) => { r.image_key = 'japanese/recipes/x.webp'; return r; }).join().includes('BAD_IMAGE_KEY'));
  assert.ok(codes((r) => { r.title_kana = 'yassa'; return r; }).join().includes('KANA'));
  assert.ok(codes((r) => { r.title_wo = 'ヤッサ'; return r; }).join().includes('BAD_TITLE_WO'));
  assert.ok(codes((r) => { r.title_fr = 'ヤッサ'; return r; }).join().includes('BAD_TITLE_FR'));
  assert.ok(codes((r) => { r.title_fr = ''; return r; }).join().includes('MISSING_FIELD'));
  assert.ok(codes((r) => { r.title_wo = ''; return r; }).length === 0, 'an unknown Wolof name may stay empty');
  assert.ok(codes((r) => { r.title_aliases = 'x'; return r; }).length > 0);
  assert.ok(codes((r) => { r.steps = ['x']; return r; }).join().includes('STEP'));
  assert.ok(codes((r) => { r.steps = ['']; return r; }).join().includes('EMPTY_STEP'));
  assert.ok(codes((r) => { r.steps = ['レモンを搾る。缶詰で代用してもよい。']; return r; }).join().includes('NOTES_IN_STEPS'));
  assert.ok(codes((r) => { r.image_credit = '作者: 誰か'; return r; }).join().includes('BAD_IMAGE_CREDIT'));
});

test('titles: title_ja = カタカナ読み（説明）, title_wo and title_fr are Latin (title_wo may be empty); the readings table covers every sample AND every seed dish with a basis', () => {
  const recipes = sampleRecipes();
  const table = readJson('data/title-readings.json');
  const groups = table.groups;
  const covered = new Set(groups.flatMap((g) => g.items.map((i) => i.slug)));
  for (const r of recipes) {
    assert.match(r.title_kana, KANA_RE, r.slug);
    assert.ok(r.title_ja.startsWith(`${r.title_kana}（`), r.slug);
    assert.match(r.title_ja, /（[^（）]+）$/, r.slug);
    assert.ok(!r.title_wo || /^[\p{Script=Latin} '’-]+$/u.test(r.title_wo), r.slug);
    assert.match(r.title_fr, /^[\p{Script=Latin} '’-]+$/u, r.slug);
    assert.ok(covered.has(r.slug), `${r.slug} in title-readings`);
  }
  for (const g of groups) { assert.ok(['established', 'standard', 'phonetic'].includes(g.basis), g.id); assert.ok(g.note.length > 10); }
  const seeds = summarizeSeeds(read('collector/seeds.txt'));
  const seedSlugs = new Set(seeds.valid.map((s) => s.slug));
  for (const slug of seedSlugs) assert.ok(covered.has(slug), `seed ${slug} missing in title-readings`);
  // stage 2 adds dishes that were found only in the collected pages (they are not seed hints): the table covers at least every seed
  assert.ok(covered.size >= seedSlugs.size);
  for (const i of groups.flatMap((g) => g.items)) {
    assert.match(i.kana, KANA_RE, i.slug);
    assert.equal(i.title_ja, `${i.kana}（${i.desc}）`, i.slug);
    assert.ok(i.desc.length >= 4 && !/[（）]/.test(i.desc), i.slug);
    assert.ok(typeof i.wo === 'string' && i.fr.length > 2 && Array.isArray(i.aliases), i.slug);
  }
  const doc = read('docs/titles.md');
  for (const slug of covered) assert.ok(doc.includes(`| ${slug} |`), `docs/titles.md lists ${slug}`);
  assert.ok(!/<ruby/i.test(read('web/src/main.js')));
  // sample records already carry the table's names
  const apply = spawnSync(process.execPath, [path.join(ROOT, 'scripts/apply-titles.mjs'), '--check'], { encoding: 'utf8', cwd: ROOT });
  assert.equal(apply.status, 0, apply.stdout);
});

test('steps keep alternatives out of the body', () => {
  assert.equal(leaksAlternative('電子レンジで代用してもよい。'), true);
  assert.equal(leaksAlternative('缶詰を使っても構わない。'), true);
  assert.equal(leaksAlternative('ひよこ豆を一晩水に浸す。'), false);
});

// Synthetic pages that reproduce the structure of MediaWiki articles and recipe pages (the dish content is invented).
const WIKI = `<html><body><h1 id="firstHeading">Testdish</h1><div id="mw-content-text"><div class="mw-parser-output">
<table class="infobox"><tr><th>Region or state</th><td>West Africa</td></tr><tr><th>Main ingredients</th><td>Rice, fish, tomato</td></tr></table>
<p>Testdish is a rice dish.<sup class="reference">[1]</sup></p><p>It is served at lunch.</p>
<div class="mw-heading mw-heading2"><h2 id="History">History</h2><span class="mw-editsection">[edit]</span></div><p>Old stories differ.</p>
<div class="mw-heading mw-heading2"><h2 id="Preparation">Preparation</h2></div><ol><li>Boil the fish.</li><li>Cook the rice in the broth.</li></ol>
<div class="mw-heading mw-heading2"><h2 id="References">References</h2></div><ol class="references"><li>ref text</li></ol>
</div></div></body></html>`;

test('site extractors: Wikipedia/Wikibooks (MediaWiki) article, JSON-LD recipe, heading and prose fallbacks', () => {
  const a = extractPage(WIKI, { url: 'https://en.wikipedia.org/wiki/Testdish' });
  assert.equal(a.method, 'mediawiki:mediawiki'.replace('mediawiki:', 'mediawiki:'));
  assert.equal(a.title, 'Testdish');
  assert.equal(a.description, 'Testdish is a rice dish. It is served at lunch.');
  assert.equal(a.infobox['Region or state'], 'West Africa');
  assert.deepEqual(a.ingredients, ['Rice', 'fish', 'tomato']);
  assert.deepEqual(a.steps, ['Boil the fish.', 'Cook the rice in the broth.']);
  assert.equal(a.sections.history, 'Old stories differ.');
  assert.ok(!JSON.stringify(a).includes('ref text'));
  assert.equal(a.source_kind, 'reference');
  const wb = extractPage(WIKI, { url: 'https://en.wikibooks.org/wiki/Cookbook:Testdish' });
  assert.equal(wb.source_kind, 'reference');

  const ld = `<html><head><script type="application/ld+json">{"@graph":[{"@type":"Recipe","name":"Yassa","recipeIngredient":["4 onions","3 lemons"],"recipeInstructions":[{"@type":"HowToStep","text":"Marinate the chicken."},{"@type":"HowToStep","text":"Slice the onions."}],"image":["https://www.au-senegal.com/x.jpg"]}]}</script></head><body></body></html>`;
  const b = extractPage(ld, { url: 'https://www.au-senegal.com/x/' });
  assert.equal(b.method, 'jsonld'); assert.equal(b.ingredients.length, 2); assert.equal(b.steps.length, 2); assert.equal(b.source_kind, 'blog');
  assert.equal(extractPage(ld, { url: 'https://unknown.example/x' }).source_kind, null);

  const prose = `<html><body><article><h1>Mafe</h1><p>Peanut stew.</p><h2>Ingredients</h2><ul><li>1 cup peanut paste</li><li>4 onions</li></ul><h2>Method</h2><ol><li>Brown the meat.</li><li>Stir in the paste.</li></ol></article></body></html>`;
  const c = extractPage(prose, { url: 'https://unknown.example/y' });
  assert.deepEqual(c.ingredients, ['1 cup peanut paste', '4 onions']); assert.equal(c.steps.length, 2);
  const fr = `<html><body><article><h1>Soupou kandja</h1><h2>Ingrédients</h2><ul><li>300 g de gombo</li></ul><h2>Préparation</h2><ol><li>Couper le gombo.</li></ol></article></body></html>`;
  const d = extractPage(fr, { url: 'https://unknown.example/z' });
  assert.deepEqual(d.ingredients, ['300 g de gombo']); assert.deepEqual(d.steps, ['Couper le gombo.']);

  const draft = draftFromPage(a, { url: 'https://en.wikipedia.org/wiki/Testdish', source_name: 'Wikipedia', source_tier: 'reference' });
  assert.equal(draft.needs_review, true); assert.equal(draft.title_ja, ''); assert.equal(draft.region, ''); assert.equal(draft.area, ''); assert.equal(draft.source_title, 'Testdish');
  assert.equal(draft.source_tier, 'reference'); assert.equal(draft.source_digest.infobox['Region or state'], 'West Africa');
});

test('collected raw pages (skipped when raw/ is absent): every seeded page yields a title and a description or a recipe', { skip: !fs.existsSync(path.join(ROOT, 'raw/manifest.json')) }, () => {
  const manifest = readJson('raw/manifest.json').entries;
  const seeds = summarizeSeeds(read('collector/seeds.txt')).valid;
  for (const s of seeds) {
    const e = manifest[s.url];
    if (!e || e.status !== 'ok') continue;
    const p = extractPage(fs.readFileSync(path.join(ROOT, 'raw', e.html), 'utf8'), { url: s.url });
    assert.ok(p.title, s.url);
    assert.ok((p.ingredients.length && p.steps.length) || p.description, `${s.slug}: ${p.method}`);
  }
});
