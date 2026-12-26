// Pure search / match / sort logic (no DOM) — unit-tested in tests/web-search.test.mjs.
import { fold } from './fold.js';
import { SOURCE_KIND_ORDER } from './source-kind.js';

export { fold };

/** Build the autocomplete index from ingredients.json (label_ja, label_fr, label_wo, canonical, every alias). */
export function buildIndex(ingredients) {
  return Object.entries(ingredients).map(([canonical, i]) => ({
    canonical,
    fields: [
      { text: fold(i.label_ja), raw: i.label_ja, kind: 'ja' },
      { text: fold(i.label_fr), raw: i.label_fr, kind: 'fr' },
      { text: fold(i.label_wo), raw: i.label_wo, kind: 'wo' },
      { text: fold(canonical), raw: canonical, kind: 'canonical' },
      ...i.aliases.map((a) => ({ text: fold(a), raw: a, kind: 'alias' })),
    ],
  }));
}

/** Ranked suggestions: exact (0) < prefix (1) < substring (2). Returns [{canonical, hit, rank}]. */
export function suggest(index, query, exclude = new Set(), limit = 8) {
  const q = fold(query);
  if (!q) return [];
  const nonAscii = /[^\x00-\x7f]/.test(q);
  const out = [];
  for (const entry of index) {
    if (exclude.has(entry.canonical)) continue;
    let best = null;
    for (const f of entry.fields) {
      let rank = null;
      if (f.text === q) rank = 0;
      else if (f.text.startsWith(q)) rank = 1;
      else if (nonAscii ? [...q].length >= 2 && f.text.includes(q) : q.length >= 3 && f.text.includes(q)) rank = 2; // Latin needs 3 chars; a single kana/kanji letter is too loose as a substring
      if (rank !== null && (!best || rank < best.rank)) best = { rank, hit: f };
    }
    if (best) out.push({ canonical: entry.canonical, rank: best.rank, hit: best.hit });
  }
  out.sort((a, b) => a.rank - b.rank || (a.canonical < b.canonical ? -1 : 1));
  return out.slice(0, limit);
}

/**
 * Dish-name search: katakana reading (title_kana), the whole Japanese title incl. its description (title_ja), the Wolof name (title_wo), the
 * French name (title_fr) and the English / spelling variants (title_aliases). Input is folded like the ingredient search (hiragana → katakana, ー / spaces / ・ ignored,
 * Latin diacritics removed), so "ちぇぶじぇん", "チェブジェン", "ceebu jën", "ceebu jen", "thieboudienne" and "Thiéboudienne" all find チェブジェン. Several words (space separated) must all match.
 */
export function nameMatches(recipe, query) {
  const hay = fold([recipe.title_kana ?? '', recipe.title_ja, recipe.title_wo ?? '', recipe.title_fr ?? '', ...(recipe.title_aliases ?? [])].join(' '));
  const words = String(query ?? '').normalize('NFKC').split(/[\s　]+/).map(fold).filter(Boolean);
  return words.length > 0 && words.every((w) => hay.includes(w));
}

/**
 * Match every recipe against the selected ingredient set.
 * rate = matchedRequired / totalRequired ; missing = required ingredients not selected.
 * Filters: region (key incl. national), area (key), category (dish category), sourceKind. All combine (AND).
 */
export function matchRecipes(recipes, selected, { region = '', area = '', category = '', sourceKind = '', name = '' } = {}) {
  const out = [];
  for (const recipe of recipes) {
    if (name && !nameMatches(recipe, name)) continue;
    if (region && recipe.region !== region) continue;
    if (area && recipe.area !== area) continue;
    if (sourceKind && recipe.source_kind !== sourceKind) continue;
    if (category && recipe.category !== category) continue;
    const required = recipe.ingredients.filter((i) => i.required);
    const optional = recipe.ingredients.filter((i) => !i.required);
    const missing = required.filter((i) => !selected.has(i.canonical)).map((i) => i.canonical);
    const matchedRequired = required.length - missing.length;
    const matchedOptional = optional.filter((i) => selected.has(i.canonical)).length;
    const touches = recipe.ingredients.some((i) => selected.has(i.canonical));
    out.push({
      recipe, matchedRequired, totalRequired: required.length, missing, matchedOptional, totalOptional: optional.length,
      rate: required.length ? matchedRequired / required.length : 0, touches,
    });
  }
  // With a selection, hide dishes sharing no ingredient at all.
  return selected.size ? out.filter((m) => m.touches) : out;
}

export const SORTS = {
  match: '一致率が高い順',
  missing: '不足が少ない順',
  authenticity: '伝統度が高い順',
  name: '料理名（カタカナ）順',
};

export function sortResults(list, sort) {
  const key = (m) => fold(m.recipe.title_kana ?? m.recipe.title_ja);
  const byName = (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0) || (a.recipe.slug < b.recipe.slug ? -1 : 1);
  const cmp = {
    match: (a, b) => b.rate - a.rate || a.missing.length - b.missing.length || b.recipe.authenticity_score - a.recipe.authenticity_score || byName(a, b),
    missing: (a, b) => a.missing.length - b.missing.length || b.rate - a.rate || b.recipe.authenticity_score - a.recipe.authenticity_score || byName(a, b),
    authenticity: (a, b) => b.recipe.authenticity_score - a.recipe.authenticity_score || b.rate - a.rate || a.missing.length - b.missing.length || byName(a, b),
    name: byName,
  }[sort] ?? byName;
  return [...list].sort(cmp);
}

/** Source kinds present in the data (display order) with recipe counts, optionally restricted to a region: [[key, n], …]. */
export function sourceKindCounts(recipes, region = '') {
  const n = {};
  for (const r of recipes) if (!region || r.region === region) n[r.source_kind] = (n[r.source_kind] ?? 0) + 1;
  return SOURCE_KIND_ORDER.filter((k) => recipes.some((r) => r.source_kind === k)).map((k) => [k, n[k] ?? 0]);
}

/** Areas selectable for a region ('' = every area that occurs in the data), as [key, entry] pairs in table order. */
export function areasFor(regions, recipes, region = '') {
  const used = new Set(recipes.filter((r) => !region || r.region === region).map((r) => r.area).filter(Boolean));
  return Object.entries(regions.areas).filter(([k]) => used.has(k));
}

/** Image URL resolution: R2_BASE_URL + "/" + image_key, plus the ordered fallback chain (all under senegalese/). */
export function imageChain(base, key, category) {
  const b = String(base ?? '').replace(/\/+$/, '');
  return [`${b}/${key}`, `${b}/senegalese/fallbacks/${category}.webp`, `${b}/senegalese/fallbacks/recipe.webp`];
}
