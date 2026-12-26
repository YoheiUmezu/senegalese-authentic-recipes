// Authenticity filter: excludes shortcut / substitute / arrangement / commercial-base dishes (Japanese, English, French and Arabic wording)
// and never mis-excludes traditional ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAuthenticity, finalScore, latinText } from '../pipeline/lib/authenticity.mjs';

const rec = (o = {}) => ({ title_ja: 'テスト', title_orig: 'اختبار', title_translit: 'ikhtibār', text_ja: '', steps: [], ingredients: [], notes_alt: [], source_kind: 'blog', ...o });
const ex = (o) => checkAuthenticity(rec(o)).excluded;
const rules = (o) => checkAuthenticity(rec(o)).hits.map((h) => h.rule);
const ing = (...names) => names.map((name) => ({ name, required: true }));

test('excludes shortcut / appliance / diet / arrangement / creative titles (Japanese)', () => {
  for (const t of ['時短フムス', '簡単タブーレ', 'かんたんファトゥーシュ', '手抜きムジャッダラ', '10分で作るフムス', 'レンジでキッベ', '電子レンジでババガヌーシュ', 'エアフライヤーでファラフェル', 'ダイエットフムス', '低カロリーキッベ', '代用ラブネ', 'アレンジタブーレ', '創作レバノン料理', 'ヘルシーファラフェル', '洋風ファトゥーシュ', '中華風シャワルマ', 'イタリア風フムス', 'ビーガンキッベ', 'ヴィーガンマアムール', 'ベジタリアンシャワルマ', 'インスタントムジャッダラ', 'ケトジェニックタブーレ', 'フュージョンフムス']) {
    assert.equal(ex({ title_ja: t }), true, t);
  }
  assert.equal(ex({ title_ja: 'フムス（簡単アレンジ）' }), true);
});

test('excludes shortcut / variant wording in English, French and Arabic titles (title_translit / source_title / title_orig)', () => {
  for (const t of ['Easy Hummus', 'Quick Tabbouleh in 15 minutes', '30-Minute Kibbeh', 'Simple Fattoush', 'Instant Pot Mujaddara', 'Air Fryer Falafel', 'Microwave Baba Ghanoush', 'Vegan Kibbeh', 'Vegetarian Shawarma', 'Keto Tabbouleh', 'Low-Carb Hummus', 'Westernized Fattoush', 'Lebanese-inspired Hummus', 'Fusion Shawarma', 'Healthy Falafel', 'Copycat Restaurant Hummus', 'Hummus Hack', 'One-Pot Mujaddara', 'Hummus with Canned Chickpeas', 'Store-Bought Phyllo Baklava Shortcut', 'Houmous rapide', 'Taboulé facile', 'Falafels végétaliens']) {
    assert.equal(ex({ title_translit: t }), true, t);
  }
  assert.equal(ex({ source_title: 'Easy Homemade Hummus Recipe' }), true);
  for (const t of ['تبولة سريعة', 'حمص سهل', 'حمص نباتي', 'كبة دايت', 'حمص معلب']) assert.equal(ex({ title_orig: t }), true, t);
});

test('page-title labels “vegan / vegetarian” are not an arrangement by themselves; the dish name and the intro decide', () => {
  assert.equal(ex({ source_title: 'Vegan Lebanese Lentils Mujadara' }), false);
  assert.equal(ex({ source_title: 'Vegetarian Stew of Okra - Bemieh' }), false);
  assert.deepEqual(rules({ title_translit: 'Vegan Mujaddara' }), ['diet-label-title-en']);
  assert.equal(ex({ text_en: 'This is a vegan version of the classic kibbeh.' }), true);
  assert.equal(ex({ text_ja: 'ムジャッダラは肉を使わず、ベジタリアンにも好まれる。' }), false);
  assert.equal(ex({ text_ja: 'ベジタリアン版のキッベとして広まった。' }), true);
});

test('excludes appliance / diet markers in steps (Japanese and English)', () => {
  assert.equal(ex({ steps: ['耐熱容器に入れ、電子レンジで加熱する。'] }), true);
  assert.equal(ex({ steps: ['エアフライヤーで揚げる。'] }), true);
  assert.equal(ex({ steps_en: ['Cook the lentils in the slow cooker for 6 hours.'] }), true);
  assert.equal(ex({ steps_en: ['Microwave for 2 minutes.'] }), true);
  assert.equal(ex({ steps: ['糖質オフにするため油を控える。'] }), true);
  assert.equal(ex({ steps_en: ['Use low-carb pita.'] }), true);
});

test('excludes commercial ready-made bases and canned substitutes in any field', () => {
  for (const name of ['マギーキューブ', 'ブイヨンキューブ', '固形ブイヨン', 'コンソメ', 'ファラフェルの素', 'ケーキミックス', 'bouillon cube', 'Maggi cube', 'ready-made hummus', 'store-bought hummus', 'canned chickpeas', 'tinned tomatoes', 'chickpeas (canned)']) {
    assert.equal(ex({ ingredients: ing('玉ねぎ', name) }), true, name);
  }
  assert.equal(ex({ steps: ['マギーのキューブを溶かして煮る。'] }), true);
  assert.equal(ex({ steps: ['缶詰のひよこ豆を水気を切って使う。'] }), true);
  assert.equal(ex({ title_ja: '缶詰のひよこ豆で作るフムス' }), true);
  assert.equal(ex({ ingredients: ing('フムスの素') }), true);
});

test('does NOT mis-exclude traditional dishes: pressure cooker, food processor, tomato paste, phyllo, オレンジ, 風味', () => {
  assert.equal(ex({ steps: ['圧力鍋でひよこ豆を煮る。', 'フードプロセッサー（またはすり鉢）で潰す。'] }), false);
  assert.equal(ex({ steps_en: ['Boil the beans in a pressure cooker, then blend in a food processor.'] }), false);
  assert.equal(ex({ ingredients: ing('トマトペースト', 'フィロ生地', 'オレンジフラワーウォーター', 'オレンジ', 'セモリナ粉', 'ざくろの濃縮シロップ') }), false);
  assert.equal(ex({ steps: ['オレンジの皮を飾る。'], text_ja: '風味豊かな土地の料理。風土に根ざす。' }), false);
  assert.equal(ex({ title_ja: 'ベイルート風ファトゥーシュ（揚げパンのサラダ）' }), false); // a regional style name is not a westernisation
  assert.equal(ex({ title_ja: 'バアルベック風スフィーハ' }), false);
  assert.equal(ex({ title_translit: 'Tabbouleh bi-l-ʿadas', source_title: 'Dietary notes on bulgur' }), false); // “dietary” ≠ “diet”
  assert.equal(ex({ source_title: 'Ramadan fast-breaking soups', text_en: 'Traditionally served to break the fast.' }), false);
});

test('does NOT mis-exclude incidental 簡単 / 手軽 / アレンジ / 代用 / easy / simple in the intro or steps', () => {
  assert.equal(ex({ text_ja: '簡単に言えば、羊の挽き肉とブルグルの料理である。家庭ごとにアレンジがある。' }), false);
  assert.equal(ex({ text_ja: '手軽な保存食として広まった。昔は代用品として麦を混ぜた。' }), false);
  assert.equal(ex({ steps: ['手軽に洗って水気を切る。', '好みでシナモンを足す。'] }), false);
  assert.equal(ex({ title_ja: 'キッベ', text_ja: '簡単には作れない伝統の料理。' }), false);
  assert.equal(ex({ text_en: 'The method is simple but the dough needs patience; each family has its own variation.' }), false);
  assert.equal(ex({ steps_en: ['Rinse the bulgur easily by hand.'] }), false);
});

test('notes_alt is never scanned', () => {
  assert.equal(ex({ notes_alt: ['電子レンジで簡単に代用できる。缶詰のひよこ豆でも可。', '時短アレンジ', 'Vegan version: skip the meat; microwave works too.'] }), false);
});

test('hits explain themselves', () => {
  const r = checkAuthenticity(rec({ title_ja: '簡単フムス' }));
  assert.ok(r.hits.length && r.hits[0].rule && r.hits[0].term && r.hits[0].field && r.hits[0].why);
  assert.equal(r.tolerated, undefined, 'there is no tolerated category: a commercial base is excluded whoever publishes the recipe');
});

test('official sources get no exemption for commercial bases', () => {
  assert.equal(ex({ source_kind: 'official', ingredients: ing('マギーキューブ') }), true);
  assert.equal(ex({ source_kind: 'official', title_translit: 'Quick Hummus' }), true);
});

test('latinText keeps hyphens (low-carb) and removes diacritics', () => {
  assert.equal(latinText('Ḥummuṣ  bi-ṭaḥīna!'), ' hummus bi-tahina ');
});

test('score is clamped 1–5 and uses the Lebanese tradition markers', () => {
  const hi = finalScore({ source_tier: 'reference', text_ja: '伝統の料理。無形文化遺産に登録', source_name: 'Wikipedia', ingredients: [{ required: true }], title_ja: 'フムス' }, 'north');
  assert.ok(hi.score >= 4 && hi.score <= 5, JSON.stringify(hi));
  const hiEn = finalScore({ source_tier: 'official', text_en: 'A traditional dish with centuries of history, on the UNESCO list.', ingredients: [{ required: true }], title_ja: 'x' }, 'bekaa');
  assert.ok(hiEn.parts.some((p) => p.includes('tradition-markers')), JSON.stringify(hiEn));
  const lo = finalScore({ source_tier: 'blog', text_ja: '現代風 モダン', ingredients: Array.from({ length: 14 }, () => ({ required: true })), title_ja: 'x' }, 'national');
  assert.equal(lo.score, 1);
  const loEn = finalScore({ source_tier: 'blog', text_en: 'A modern, gourmet take.', ingredients: Array.from({ length: 14 }, () => ({ required: true })), title_ja: 'x' }, 'national');
  assert.ok(loEn.parts.some((p) => p.startsWith('-1 variant-marker')));
  assert.equal(finalScore({ authenticity_score: 2, source_tier: 'reference' }, 'south').score, 2); // explicit score overrides
});
