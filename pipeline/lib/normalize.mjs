// Ingredient normalization engine: maps free-form ingredient strings (Japanese / Arabic script / Latin transliteration / English / French) onto canonical keys.
import fs from 'node:fs';
import { fold, stripNoise } from '../../web/src/fold.js';

export { fold as foldKey, stripNoise };

export function loadDictionary(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/**
 * Build the resolver. Returns { resolve(raw) -> canonical|null, index, collisions }.
 * Claimed keys per entry: canonical, label_ja, label_ar, translit and every alias (all folded, see web/src/fold.js), plus the label without its parenthetical as a weak claim.
 * collisions: keys claimed by two different canonicals (a dictionary bug).
 */
export function buildResolver(dictionary) {
  const index = new Map();
  const collisions = [];
  const claim = (key, canonical, source) => {
    if (!key) return;
    const prev = index.get(key);
    if (prev && prev !== canonical) collisions.push({ key, a: prev, b: canonical, source });
    else index.set(key, canonical);
  };
  // Weak claims (the label without its parenthetical, e.g. 「ブルグル（細挽き）」→「ブルグル」) only fill gaps: they never collide with a strong claim, and
  // when two entries would both weakly claim the same key (細挽き / 粗挽き) nobody gets it — the ambiguous short form is left unresolved.
  const weak = new Map();
  for (const canonical of Object.keys(dictionary).sort()) {
    const e = dictionary[canonical];
    claim(fold(canonical), canonical, 'canonical');
    claim(fold(e.label_ja), canonical, 'label_ja');
    claim(fold(e.label_ar), canonical, 'label_ar');
    claim(fold(e.translit), canonical, 'translit');
    for (const a of e.aliases ?? []) claim(fold(a), canonical, 'alias');
    const k = fold(stripNoise(e.label_ja));
    if (k) (weak.get(k) ?? weak.set(k, new Set()).get(k)).add(canonical);
  }
  for (const [k, set] of weak) if (!index.has(k) && set.size === 1) index.set(k, [...set][0]);
  function resolve(raw) {
    if (raw == null) return null;
    const direct = fold(raw);
    if (index.has(direct)) return index.get(direct);
    const cleaned = fold(stripNoise(raw));
    return index.get(cleaned) ?? null;
  }
  return { resolve, index, collisions };
}
