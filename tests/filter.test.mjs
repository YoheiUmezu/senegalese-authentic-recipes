// Authenticity filter: excludes shortcut / substitute / arrangement / commercial-base dishes (Japanese, English and French wording)
// and never mis-excludes traditional ones — including the bouillon cube that modern Senegalese home kitchens use (see docs/curation-criteria.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAuthenticity, finalScore, latinText } from '../pipeline/lib/authenticity.mjs';

const rec = (o = {}) => ({ title_ja: 'テスト', title_wo: 'Test', title_fr: 'Essai', text_ja: '', steps: [], ingredients: [], notes_alt: [], source_kind: 'blog', ...o });
const ex = (o) => checkAuthenticity(rec(o)).excluded;
const rules = (o) => checkAuthenticity(rec(o)).hits.map((h) => h.rule);
const ing = (...names) => names.map((name) => ({ name, required: true }));

test('excludes shortcut / appliance / diet / arrangement / creative titles (Japanese)', () => {
  for (const t of ['時短チェブジェン', '簡単ヤッサ', 'かんたんマフェ', '手抜きンダンベ', '10分で作るチェブジェン', 'レンジでヤッサ', '電子レンジでファタヤ', 'エアフライヤーでアカラ', 'ダイエットチェブジェン', '低カロリーマフェ', '代用ティオウ', 'アレンジヤッサ', '創作セネガル料理', 'ヘルシーマフェ', '洋風チェブジェン', '中華風ヤッサ', 'イタリア風マフェ', 'ビーガンチェブジェン', 'ヴィーガンマフェ', 'ベジタリアンヤッサ', 'インスタントマフェ', 'ケトジェニックチェブジェン', 'フュージョンファタヤ', 'ミールキットのヤッサ', 'ウェスタナイズ・マフェ', 'コピーキャットのパステル']) {
    assert.equal(ex({ title_ja: t }), true, t);
  }
  assert.equal(ex({ title_ja: 'チェブジェン（簡単アレンジ）' }), true);
});

test('excludes shortcut / variant wording in English and French titles (title_fr / title_aliases / source_title)', () => {
  for (const t of ['Easy Thieboudienne', 'Quick Yassa in 15 minutes', '30-Minute Mafé', 'Simple Domoda', 'Instant Pot Mafé', 'Air Fryer Fataya', 'Microwave Thiéboudienne', 'Vegan Mafe', 'Vegetarian Yassa', 'Keto Thieb', 'Low-Carb Mafe', 'Westernized Yassa', 'Senegalese-inspired Pasta', 'Fusion Fataya', 'Healthy Thiéboudienne', 'Thiéboudienne rapide', 'Yassa facile', 'Mafé express', 'Thieb allégé', 'Mafé revisité', 'Yassa vegan', 'Mafé végétarien', 'Thiéboudienne en boîte', 'Copycat Yassa', 'Mafé sans gluten']) {
    assert.equal(ex({ title_fr: t }), true, t);
  }
  assert.equal(ex({ source_title: 'Easy Homemade Thieboudienne Recipe' }), true);
  assert.equal(ex({ title_wo: 'Yassa', title_aliases: ['Quick yassa'] }), true); // title_aliases are checked as titles
});

test('page-title labels “vegan / vegetarian” are not an arrangement by themselves; the dish name and the intro decide', () => {
  assert.equal(ex({ source_title: 'Vegan Senegalese Peanut Stew Mafe' }), false);
  assert.equal(ex({ source_title: 'Vegetarian Okra Soup - Soupou Kandja' }), false);
  assert.deepEqual(rules({ title_fr: 'Vegan Mafé' }), ['diet-label-title-en']);
  assert.equal(ex({ text_en: 'This is a vegan version of the classic mafé.' }), true);
  assert.equal(ex({ text_ja: 'ンダンベは肉を使わず、ベジタリアンにも好まれる豆の煮込み。' }), false);
  assert.equal(ex({ text_ja: 'ベジタリアン版のマフェとして広まった。' }), true);
});

test('excludes appliance / diet markers in steps (Japanese and English)', () => {
  assert.equal(ex({ steps: ['耐熱容器に入れ、電子レンジで加熱する。'] }), true);
  assert.equal(ex({ steps: ['エアフライヤーで揚げる。'] }), true);
  assert.equal(ex({ steps_en: ['Cook the stew in the slow cooker for 6 hours.'] }), true);
  assert.equal(ex({ steps_en: ['Microwave for 2 minutes.'] }), true);
  assert.equal(ex({ steps: ['糖質オフにするため油を控える。'] }), true);
  assert.equal(ex({ steps_en: ['Use low-carb cauliflower rice.'] }), true);
});

test('excludes ready-made dishes / mixes / kits and canned substitutes in any field', () => {
  for (const name of ['チェブジェンの素', 'ケーキミックス', 'ヤッサの素', 'インスタントチェブジェン', 'ready-made thieboudienne', 'store-bought yassa sauce', 'thieb kit', 'mafé mix', 'packet mix', 'plat préparé', 'canned black-eyed peas', 'tinned sardines', 'niébé en conserve', 'boîte de haricots']) {
    assert.equal(ex({ ingredients: ing('玉ねぎ', name) }), true, name);
  }
  assert.equal(ex({ steps: ['缶詰のササゲを水気を切って使う。'] }), true);
  assert.equal(ex({ steps: ['サバ缶をほぐして加える。'] }), true);
  assert.equal(ex({ title_ja: '缶詰のササゲで作るンダンベ' }), true);
});

test('bouillon cubes (Maggi / Jumbo / Knorr): used in many Senegalese kitchens — NOT an exclusion by themselves, only when sold as the shortcut', () => {
  // a traditional method that merely lists a cube is kept (the cube belongs to notes_alt in the curated record)
  assert.equal(ex({ ingredients: ing('魚', '玉ねぎ', 'マギーキューブ', 'bouillon cube', 'cube Maggi', 'Jumbo') }), false);
  assert.equal(ex({ steps: ['魚と香味野菜を炒め、キューブ（マギー）を砕いて煮汁に溶かす。'] }), false);
  assert.equal(ex({ steps_en: ['Crumble a Maggi cube into the broth.'] }), false);
  assert.equal(ex({ notes_alt: ['Maggi cube or bouillon cube works too.', 'キューブで時短できる。'] }), false);
  assert.equal(ex({ ingredients: ing('固形ブイヨン'), text_ja: '魚を炒め、赤い煮汁で米を炊く伝統の工程を説明する。' }), false);
  // sold as the shortcut → excluded
  assert.equal(ex({ text_ja: 'キューブだけで作る手抜きの一皿。' }), true);
  assert.equal(ex({ text_ja: 'キューブで時短できるヤッサ。' }), true);
  assert.equal(ex({ text_en: 'Made with Maggi cubes only, no fresh fish needed.' }), true);
  assert.equal(ex({ text_en: 'A bouillon cube shortcut version of the classic.' }), true);
  assert.equal(ex({ title_fr: 'Thiéboudienne aux cubes Maggi express' }), true); // express
  // generic bouillon cubes are not matched as a rule on their own anywhere else
  assert.ok(!rules({ ingredients: ing('マギーキューブ'), steps: ['キューブを溶かす。'] }).includes('commercial-base'));
});

test('does NOT mis-exclude traditional dishes: pressure cooker, food processor, tomato paste, millet, 風味, ○○風 place styles', () => {
  assert.equal(ex({ steps: ['圧力鍋で牛肉を煮る。', 'すり鉢（またはフードプロセッサー）で香味野菜をすり潰す。'] }), false);
  assert.equal(ex({ steps_en: ['Boil the beef in a pressure cooker, then pound the herbs in a mortar.'] }), false);
  assert.equal(ex({ ingredients: ing('トマトペースト', 'ミレット粉', 'タマリンド', 'ネテトゥ', 'ゲッジ', 'オレンジフラワーウォーター', 'オレンジ') }), false);
  assert.equal(ex({ steps: ['オレンジの皮を飾る。'], text_ja: '風味豊かな土地の料理。風土に根ざす。' }), false);
  assert.equal(ex({ title_ja: 'ダカール風ヤッサ（玉ねぎとレモンの鶏肉煮込み）' }), false); // a regional style name is not a westernisation
  assert.equal(ex({ title_ja: 'サン＝ルイ風チェブジェン' }), false);
  assert.equal(ex({ title_ja: 'カザマンス風ンガラハ' }), false);
  assert.equal(ex({ title_fr: 'Thiéboudienne à la saint-louisienne', source_title: 'Dietary notes on rice' }), false); // “dietary” ≠ “diet”
  assert.equal(ex({ source_title: 'Ramadan fast-breaking porridge', text_en: 'Traditionally served to break the fast.' }), false);
});

test('does NOT mis-exclude incidental 簡単 / 手軽 / アレンジ / 代用 / easy / simple in the intro or steps', () => {
  assert.equal(ex({ text_ja: '簡単に言えば、魚と米を一つの鍋で炊く料理である。家庭ごとにアレンジがある。' }), false);
  assert.equal(ex({ text_ja: '手軽な軽食として広まった。昔は代用品としてトウモロコシを混ぜた。' }), false);
  assert.equal(ex({ steps: ['手軽に洗って水気を切る。', '好みで唐辛子を足す。'] }), false);
  assert.equal(ex({ title_ja: 'チェブジェン', text_ja: '簡単には作れない伝統の料理。' }), false);
  assert.equal(ex({ text_en: 'The method is simple but the rice needs patience; each family has its own variation.' }), false);
  assert.equal(ex({ steps_en: ['Rinse the rice easily by hand.'] }), false);
});

test('notes_alt is never scanned', () => {
  assert.equal(ex({ notes_alt: ['電子レンジで簡単に代用できる。缶詰のササゲでも可。', '時短アレンジ', 'Vegan version: skip the meat; microwave works too.', 'Maggi cube instead of guedj.'] }), false);
});

test('hits explain themselves', () => {
  const r = checkAuthenticity(rec({ title_ja: '簡単ヤッサ' }));
  assert.ok(r.hits.length && r.hits[0].rule && r.hits[0].term && r.hits[0].field && r.hits[0].why);
  assert.equal(r.tolerated, undefined, 'there is no tolerated category: a ready-made dish is excluded whoever publishes the recipe');
});

test('official sources get no exemption for ready-made dishes or shortcuts', () => {
  assert.equal(ex({ source_kind: 'official', ingredients: ing('ヤッサの素') }), true);
  assert.equal(ex({ source_kind: 'official', title_fr: 'Quick Yassa' }), true);
});

test('latinText keeps hyphens (low-carb) and removes diacritics (Wolof ë ñ ŋ, French é ç)', () => {
  assert.equal(latinText('Ceebu  jën  bu-xonq!'), ' ceebu jen bu-xonq ');
  assert.equal(latinText('Thiéboudienne à la façon'), ' thieboudienne a la facon ');
});

test('score is clamped 1–5 and uses the Senegalese tradition markers', () => {
  const hi = finalScore({ source_tier: 'reference', text_ja: '伝統の料理。無形文化遺産に登録', source_name: 'UNESCO', ingredients: [{ required: true }], title_ja: 'チェブジェン' }, 'saint-louis-nord');
  assert.ok(hi.score >= 4 && hi.score <= 5, JSON.stringify(hi));
  const hiEn = finalScore({ source_tier: 'official', text_en: 'A traditional Wolof dish with centuries of history, on the UNESCO list.', ingredients: [{ required: true }], title_ja: 'x' }, 'dakar-cap-vert');
  assert.ok(hiEn.parts.some((p) => p.includes('tradition-markers')), JSON.stringify(hiEn));
  const hiFr = finalScore({ source_tier: 'blog', text_en: 'Un plat du patrimoine, préparé à la Tabaski.', ingredients: [{ required: true }], title_ja: 'x' }, 'national');
  assert.ok(hiFr.parts.some((p) => p.includes('tradition-markers')), JSON.stringify(hiFr));
  const lo = finalScore({ source_tier: 'blog', text_ja: '現代風 モダン', ingredients: Array.from({ length: 14 }, () => ({ required: true })), title_ja: 'x' }, 'national');
  assert.equal(lo.score, 1);
  const loEn = finalScore({ source_tier: 'blog', text_en: 'A modern, gourmet take.', ingredients: Array.from({ length: 14 }, () => ({ required: true })), title_ja: 'x' }, 'national');
  assert.ok(loEn.parts.some((p) => p.startsWith('-1 variant-marker')));
  assert.equal(finalScore({ authenticity_score: 2, source_tier: 'reference' }, 'casamance-sud').score, 2); // explicit score overrides
});
