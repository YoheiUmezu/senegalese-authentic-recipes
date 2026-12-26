// Pure web logic: fold (katakana / Arabic / Latin folding), ingredient suggest, dish-name search, matching, sort, filters, source kinds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
import { fold, hasJapanese, hasArabic } from '../web/src/fold.js';
import { buildIndex, suggest, nameMatches, matchRecipes, sortResults, sourceKindCounts, areasFor, imageChain, SORTS } from '../web/src/search.js';
import { sourceKindOfHost, deriveSourceKind, SOURCE_KINDS } from '../web/src/source-kind.js';

const dict = readJson('data/ingredients.dictionary.json');
const ingredients = Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, { ...v }]));
const index = buildIndex(ingredients);
const R = (slug, region, area, ing, extra = {}) => ({ slug, region, area, category: 'meze', source_kind: 'sample', title_ja: slug, title_kana: slug, title_orig: slug, title_translit: slug, authenticity_score: 3, ingredients: ing.map(([canonical, required = true]) => ({ canonical, required })), ...extra });

test('fold: hiragana→katakana, long-vowel mark and spaces dropped, Arabic marks and letter variants unified, Latin diacritics stripped', () => {
  assert.equal(fold('ふむす'), 'フムス');
  assert.equal(fold('フームス'), 'フムス');
  assert.equal(fold('タブ・ーレ'), 'タブレ');
  assert.equal(fold('Ḥummuṣ bi-Ṭaḥīna'), 'hummusbitahina');
  assert.equal(fold("Za'atar"), fold('zaatar'));
  assert.equal(fold('ＨＵＭＭＵＳ'), 'hummus'); // full-width Latin (NFKC)
  assert.equal(fold('حُمُّص'), fold('حمص'));
  assert.equal(fold('أرز'), fold('ارز'));
  assert.equal(fold('طحينة'), fold('طَحِينَة'));
  assert.ok(hasJapanese('豆') && hasJapanese('ひよこ') && !hasJapanese('hummus') && !hasJapanese('حمص'));
  assert.ok(hasArabic('حمص') && !hasArabic('hummus'));
});

test('ingredient suggest finds one ingredient by hiragana, katakana, kanji, Arabic, transliteration, English and French', () => {
  const top = (q) => suggest(index, q, new Set(), 5).map((s) => s.canonical);
  const spellings = ['ひよこ豆', 'ヒヨコマメ', 'ひよこまめ', 'حمص', 'حمّص', 'chickpea', 'chickpeas', 'pois chiches', 'ḥummuṣ', 'hummus'];
  for (const q of spellings) assert.ok(top(q).length > 0, q);
  assert.equal(new Set(spellings.map((q) => top(q)[0])).size, 1, 'all spellings → the same ingredient');
  assert.equal(top('chickpea')[0], 'chickpea');
  for (const [q, want] of [['タヒニ', 'tahini'], ['たひに', 'tahini'], ['طحينة', 'tahini'], ['ṭaḥīna', 'tahini'], ['sesame paste', 'tahini'], ['スマック', 'sumac'], ['سماق', 'sumac'], ['ざくろ糖蜜', 'pomegranate-molasses'], ['dibs rumman', 'pomegranate-molasses'], ['ブルグル', 'bulgur-fine'], ['burghul', 'bulgur-fine'], ['لبنة', 'labneh'], ['ラブネ', 'labneh']]) assert.ok(top(q).includes(want), `${q} → ${want} (got ${top(q)})`);
  assert.deepEqual(top(''), []);
  const first = top('chickpea')[0];
  assert.equal(suggest(index, 'chickpea', new Set([first]), 5).some((s) => s.canonical === first), false); // already selected are excluded
});

test('look-alike ingredients stay apart: fine / coarse bulgur, parsley / mint, olive oil / olives', () => {
  const one = (q) => suggest(index, q, new Set(), 3)[0]?.canonical;
  assert.notEqual(one('parsley'), one('mint'));
  assert.notEqual(one('olive oil'), one('olives'));
});

test('dish-name search: katakana, hiragana, Japanese gloss, Arabic (with/without vowels) and transliteration find the same dish; unrelated does not', () => {
  const r = { title_kana: 'フムス', title_ja: 'フムス（ひよこ豆とタヒニのなめらかなペースト）', title_orig: 'حمّص بالطحينة', title_translit: 'ḥummuṣ bi-ṭaḥīna' };
  for (const q of ['フムス', 'ふむす', 'フームス', 'ひよこ豆', 'タヒニ', 'なめらか', 'حمص', 'حمّص بالطحينة', 'بالطحينة', 'hummus', 'Hummus bi tahina', 'ḥummuṣ', 'tahina']) assert.equal(nameMatches(r, q), true, q);
  for (const q of ['タブーレ', 'تبولة', 'tabbouleh', '', '  ']) assert.equal(nameMatches(r, q), false, q);
});

test('matchRecipes: rate, missing, region / area / category / source-kind / name filters, national is its own region', () => {
  const recipes = [
    R('a', 'bekaa', 'baalbek', [['rice'], ['egg'], ['garlic', false]], { source_kind: 'reference' }),
    R('b', 'national', null, [['rice'], ['egg'], ['garlic']], { source_kind: 'blog', category: 'stew' }),
    R('c', 'north', 'tripoli', [['beef']]),
  ];
  const sel = new Set(['rice']);
  const m = matchRecipes(recipes, sel);
  assert.deepEqual(m.map((x) => x.recipe.slug), ['a', 'b']); // c shares nothing
  assert.equal(m[0].rate, 0.5); assert.deepEqual(m[0].missing, ['egg']);
  assert.equal(m[0].totalRequired, 2); assert.equal(m[0].totalOptional, 1);
  assert.equal(matchRecipes(recipes, new Set()).length, 3);
  assert.deepEqual(matchRecipes(recipes, new Set(), { region: 'national' }).map((x) => x.recipe.slug), ['b']);
  assert.deepEqual(matchRecipes(recipes, new Set(), { region: 'north' }).map((x) => x.recipe.slug), ['c']);
  assert.deepEqual(matchRecipes(recipes, new Set(), { area: 'baalbek' }).map((x) => x.recipe.slug), ['a']);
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
  const recipes = [R('a', 'bekaa', 'baalbek', [], { source_kind: 'reference' }), R('b', 'north', 'tripoli', [], { source_kind: 'blog' }), R('c', 'national', null, [], { source_kind: 'blog' })];
  assert.deepEqual(sourceKindCounts(recipes), [['reference', 1], ['blog', 2]]);
  assert.deepEqual(sourceKindCounts(recipes, 'north'), [['reference', 0], ['blog', 1]]);
  const regions = readJson('data/regions.json');
  assert.deepEqual(areasFor(regions, recipes, 'bekaa').map(([k]) => k), ['baalbek']);
  assert.deepEqual(areasFor(regions, recipes, 'national'), []); // national has no area
  const [a, b, c] = imageChain('https://x.example/', 'lebanese/recipes/a.webp', 'stew');
  assert.equal(a, 'https://x.example/lebanese/recipes/a.webp'); assert.equal(b, 'https://x.example/lebanese/fallbacks/stew.webp'); assert.equal(c, 'https://x.example/lebanese/fallbacks/recipe.webp');
});

test('source kinds: host table and derivation', () => {
  assert.equal(sourceKindOfHost('en.wikipedia.org'), 'reference');
  assert.equal(sourceKindOfHost('ar.wikipedia.org'), 'reference');
  assert.equal(sourceKindOfHost('en.wikibooks.org'), 'reference');
  assert.equal(sourceKindOfHost('mamaslebanesekitchen.com'), 'blog');
  assert.equal(sourceKindOfHost('www.economy.gov.lb'), 'official');
  assert.equal(sourceKindOfHost('unknown.example'), null);
  assert.deepEqual(Object.keys(SOURCE_KINDS), ['official', 'reference', 'blog', 'sample']);
  assert.equal(deriveSourceKind({ source_url: 'https://en.wikipedia.org/wiki/Hummus', data_status: 'collected' }), 'reference');
  assert.equal(deriveSourceKind({ source_url: 'https://mamaslebanesekitchen.com/x/', data_status: 'collected' }), 'blog');
  assert.equal(deriveSourceKind({ source_url: 'https://unknown.example/x', data_status: 'collected' }), null); // never guessed
  assert.equal(deriveSourceKind({ source_url: null, data_status: 'sample' }), 'sample');
});
