// Pure web logic: fold (katakana / Latin folding for Wolof and French), ingredient suggest, dish-name search, matching, sort, filters, source kinds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
import { fold, hasJapanese } from '../web/src/fold.js';
import { buildIndex, suggest, nameMatches, matchRecipes, sortResults, sourceKindCounts, areasFor, imageChain, SORTS } from '../web/src/search.js';
import { sourceKindOfHost, deriveSourceKind, SOURCE_KINDS } from '../web/src/source-kind.js';

const dict = readJson('data/ingredients.dictionary.json');
const ingredients = Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, { ...v }]));
const index = buildIndex(ingredients);
const R = (slug, region, area, ing, extra = {}) => ({ slug, region, area, category: 'rice', source_kind: 'sample', title_ja: slug, title_kana: slug, title_wo: slug, title_fr: slug, title_aliases: [], authenticity_score: 3, ingredients: ing.map(([canonical, required = true]) => ({ canonical, required })), ...extra });

test('fold: hiragana→katakana, long-vowel mark and spaces dropped, Latin diacritics stripped (Wolof ë ñ ŋ, French é è ç)', () => {
  assert.equal(fold('ちぇぶじぇん'), 'チェブジェン');
  assert.equal(fold('チェーブジェン'), 'チェブジェン');
  assert.equal(fold('チェブ・ジェン'), 'チェブジェン');
  assert.equal(fold('Ceebu jën'), 'ceebujen');
  assert.equal(fold('Thiéboudienne'), 'thieboudienne');
  assert.equal(fold('Ndambé'), fold('ndambe'));
  assert.equal(fold('ñebbe'), fold('nebbe'));
  assert.equal(fold('Jaxatu / kànja'), 'jaxatukanja');
  assert.equal(fold('ŋ'), 'n');
  assert.equal(fold("Soupou d'okra"), fold('soupou dokra'));
  assert.equal(fold('ＴＨＩＥＢ'), 'thieb'); // full-width Latin (NFKC)
  assert.ok(hasJapanese('豆') && hasJapanese('ささげ') && !hasJapanese('niébé') && !hasJapanese('ceebu jën'));
});

test('ingredient suggest finds one ingredient by hiragana, katakana, kanji, Wolof, French and English spellings', () => {
  const top = (q) => suggest(index, q, new Set(), 5).map((s) => s.canonical);
  const spellings = ['ササゲ', 'ささげ', '黒目豆', 'ネベ', 'niébé', 'niebe', 'ñebbe', 'nebbe', 'black-eyed peas', 'cowpea', 'haricot niébé'];
  for (const q of spellings) assert.ok(top(q).length > 0, q);
  assert.equal(new Set(spellings.map((q) => top(q)[0])).size, 1, 'all spellings → the same ingredient');
  assert.equal(top('niébé')[0], 'black-eyed-pea');
  for (const [q, want] of [['落花生', 'peanut'], ['らっかせい', 'peanut'], ['gerte', 'peanut'], ['arachide', 'peanut'], ['groundnut', 'peanut'], ['玉ねぎ', 'onion'], ['sooble', 'onion'], ['oignon', 'onion'], ['オクラ', 'okra'], ['kànja', 'okra'], ['kanja', 'okra'], ['gombo', 'okra'], ['タマリンド', 'tamarind'], ['daxaar', 'tamarind'], ['tamarin', 'tamarind'], ['ミレット', 'millet'], ['dugub', 'millet'], ['mil', 'millet'], ['pearl millet', 'millet'], ['ネテトゥ', 'netetu'], ['soumbala', 'netetu'], ['guedj', 'guedj'], ['ゲッジ', 'guedj'], ['bissap', 'hibiscus'], ['ビサップ', 'hibiscus'], ['bisaab', 'hibiscus'], ['ジャール', 'djar'], ['selim pepper', 'djar'], ['poivre de Guinée', 'djar'], ['ピリピリ', 'chili'], ['kaani', 'chili'], ['scotch bonnet', 'chili'], ['lait caillé', 'curdled-milk'], ['soow', 'curdled-milk'], ['砕け米', 'broken-rice'], ['riz brisé', 'broken-rice'], ['ceeb', 'rice']]) assert.equal(top(q)[0], want, q);
  assert.deepEqual(top(''), []);
  const first = top('niébé')[0];
  assert.equal(suggest(index, 'niébé', new Set([first]), 5).some((s) => s.canonical === first), false); // already selected are excluded
});

test('look-alike ingredients stay apart: rice / broken rice, peanut / peanut paste / peanut oil, lemon / lime, millet / millet flour / couscous', () => {
  const one = (q) => suggest(index, q, new Set(), 3)[0]?.canonical;
  assert.notEqual(one('lemon'), one('lime'));
  assert.notEqual(one('peanut oil'), one('peanut'));
  assert.notEqual(one('peanut butter'), one('peanut'));
  assert.notEqual(one('millet flour'), one('millet'));
  assert.notEqual(one('couscous de mil'), one('millet'));
  assert.notEqual(one('riz brisé'), one('riz long'));
  assert.notEqual(one('huile de palme'), one('huile végétale'));
});

test('dish-name search: katakana, hiragana, Japanese gloss, Wolof, French and English spellings find the same dish; unrelated does not', () => {
  const r = { title_kana: 'チェブジェン', title_ja: 'チェブジェン（魚と野菜を炊き込んだセネガル風の米料理）', title_wo: 'Ceebu jën', title_fr: 'Thiéboudienne', title_aliases: ['Thieboudienne', 'Thiebou dieune', 'Thieb', 'Fish and rice'] };
  for (const q of ['チェブジェン', 'ちぇぶじぇん', 'チェーブジェン', '米料理', '炊き込んだ', 'ceebu jën', 'ceebu jen', 'Ceebu', 'Thiéboudienne', 'thieboudienne', 'thiebou dieune', 'thieb', 'fish and rice', 'ceebu 米']) assert.equal(nameMatches(r, q), true, q);
  for (const q of ['ヤッサ', 'yassa', 'mafé', '', '  ']) assert.equal(nameMatches(r, q), false, q);
  assert.equal(nameMatches({ title_kana: 'ンダンベ', title_ja: 'ンダンベ（ササゲの煮込み）', title_wo: '', title_fr: 'Ndambé' }, 'ndambe'), true); // a dish without a Wolof name
});

test('matchRecipes: rate, missing, region / area / category / source-kind / name filters, national is its own region', () => {
  const recipes = [
    R('a', 'casamance-sud', 'ziguinchor', [['rice'], ['egg'], ['garlic', false]], { source_kind: 'reference' }),
    R('b', 'national', null, [['rice'], ['egg'], ['garlic']], { source_kind: 'blog', category: 'stew' }),
    R('c', 'saint-louis-nord', 'saint-louis', [['beef']]),
  ];
  const sel = new Set(['rice']);
  const m = matchRecipes(recipes, sel);
  assert.deepEqual(m.map((x) => x.recipe.slug), ['a', 'b']); // c shares nothing
  assert.equal(m[0].rate, 0.5); assert.deepEqual(m[0].missing, ['egg']);
  assert.equal(m[0].totalRequired, 2); assert.equal(m[0].totalOptional, 1);
  assert.equal(matchRecipes(recipes, new Set()).length, 3);
  assert.deepEqual(matchRecipes(recipes, new Set(), { region: 'national' }).map((x) => x.recipe.slug), ['b']);
  assert.deepEqual(matchRecipes(recipes, new Set(), { region: 'saint-louis-nord' }).map((x) => x.recipe.slug), ['c']);
  assert.deepEqual(matchRecipes(recipes, new Set(), { area: 'ziguinchor' }).map((x) => x.recipe.slug), ['a']);
  assert.deepEqual(matchRecipes(recipes, new Set(), { sourceKind: 'blog' }).map((x) => x.recipe.slug), ['b']);
  assert.deepEqual(matchRecipes(recipes, new Set(), { category: 'stew' }).map((x) => x.recipe.slug), ['b']);
  assert.deepEqual(matchRecipes(recipes, new Set(), { name: 'b' }).map((x) => x.recipe.slug), ['b']);
});

test('sorting: match / missing / authenticity / name are deterministic', () => {
  const recipes = [R('x', 'national', null, [['rice'], ['egg']], { authenticity_score: 5 }), R('y', 'national', null, [['rice']], { authenticity_score: 2 })];
  const list = matchRecipes(recipes, new Set(['rice']));
  assert.equal(sortResults(list, 'match')[0].recipe.slug, 'y');
  assert.equal(sortResults(list, 'missing')[0].recipe.slug, 'y');
  assert.equal(sortResults(list, 'authenticity')[0].recipe.slug, 'x');
  assert.deepEqual(Object.keys(SORTS), ['match', 'missing', 'authenticity', 'name']);
});

test('sourceKindCounts / areasFor / imageChain', () => {
  const recipes = [R('a', 'casamance-sud', 'ziguinchor', [], { source_kind: 'reference' }), R('b', 'saint-louis-nord', 'saint-louis', [], { source_kind: 'blog' }), R('c', 'national', null, [], { source_kind: 'blog' })];
  assert.deepEqual(sourceKindCounts(recipes), [['reference', 1], ['blog', 2]]);
  assert.deepEqual(sourceKindCounts(recipes, 'saint-louis-nord'), [['reference', 0], ['blog', 1]]);
  const regions = readJson('data/regions.json');
  assert.deepEqual(areasFor(regions, recipes, 'casamance-sud').map(([k]) => k), ['ziguinchor']);
  assert.deepEqual(areasFor(regions, recipes, 'national'), []); // national has no area
  const [a, b, c] = imageChain('https://x.example/', 'senegalese/recipes/a.webp', 'stew');
  assert.equal(a, 'https://x.example/senegalese/recipes/a.webp'); assert.equal(b, 'https://x.example/senegalese/fallbacks/stew.webp'); assert.equal(c, 'https://x.example/senegalese/fallbacks/recipe.webp');
});

test('source kinds: host table and derivation', () => {
  assert.equal(sourceKindOfHost('en.wikipedia.org'), 'reference');
  assert.equal(sourceKindOfHost('fr.wikipedia.org'), 'reference');
  assert.equal(sourceKindOfHost('en.wikibooks.org'), 'reference');
  assert.equal(sourceKindOfHost('www.au-senegal.com'), 'blog');
  assert.equal(sourceKindOfHost('www.visitezlesenegal.com'), 'official');
  assert.equal(sourceKindOfHost('unknown.example'), null);
  assert.deepEqual(Object.keys(SOURCE_KINDS), ['official', 'reference', 'blog', 'sample']);
  assert.equal(deriveSourceKind({ source_url: 'https://en.wikipedia.org/wiki/Hummus', data_status: 'collected' }), 'reference');
  assert.equal(deriveSourceKind({ source_url: 'https://www.au-senegal.com/x/', data_status: 'collected' }), 'blog');
  assert.equal(deriveSourceKind({ source_url: 'https://unknown.example/x', data_status: 'collected' }), null); // never guessed
  assert.equal(deriveSourceKind({ source_url: null, data_status: 'sample' }), 'sample');
});
