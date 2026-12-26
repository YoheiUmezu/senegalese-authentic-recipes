// Shared text folding (used by the pipeline resolver, the authenticity filter AND the browser search — one definition).
// A dish or an ingredient is written in up to five spellings (katakana, Japanese gloss, Wolof, French, English), so one key has to survive all of them:
//   NFKC → lowercase → strip Latin diacritics and modifier letters (é è ê ë à ç ñ ó ô ï ü → e e e e a c n o o i u; ŋ → n; ʼ dropped)
//   → hiragana → katakana, long-vowel mark ー dropped (チェブジェン = チェーブジェン)
//   → drop spaces, hyphens, dots, apostrophes, middle dots.
// Kanji and Wolof/French words are kept as written: a name is matched through its own entry (title_wo / title_fr / label_fr / label_wo / aliases),
// never by guessing a reading from the script. (Wolof "ceebu jën", French "thiéboudienne" and "Thieboudienne" are different spellings and live in aliases.)

export const KANA_ONLY_RE = /^[ぁ-ゖァ-ヶー・]+$/;
export const KATAKANA_ONLY_RE = /^[ァ-ヶー・]+$/;
export const HAS_JA_RE = /[ぁ-ゖァ-ヶ一-龥々]/;
/** Latin-script names (Wolof / French): letters with diacritics, ŋ ɲ, digits, space, apostrophes, hyphen, slash and the comma of a list. */
export const LATIN_NAME_RE = /^[\p{Script=Latin}0-9 '’ʼ,/·.()-]+$/u;
export const hasJapanese = (s) => HAS_JA_RE.test(String(s ?? ''));

const LATIN_EXTRA = { 'ŋ': 'n', 'ɲ': 'n', 'ƞ': 'n', 'œ': 'oe', 'æ': 'ae', 'ß': 'ss', 'ø': 'o', 'đ': 'd', 'ł': 'l' };

/** Fold for matching (ingredient names, dish names, search input). */
export function fold(input) {
  let s = String(input ?? '').normalize('NFKC').toLowerCase();
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); // Latin diacritics; NFC recomposes voiced kana (が, ぱ …)
  s = s.replace(/[ŋɲƞœæßøđł]/g, (c) => LATIN_EXTRA[c]);
  s = s.replace(/[\u02b0-\u02ff]/g, ''); // modifier letters ʼ …
  s = s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)); // hiragana → katakana
  s = s.replace(/ー/g, '');
  s = s.replace(/[’'`´‘\-_・･·.、,/]/g, '').replace(/[\s　]+/g, '');
  return s;
}

const UNITS = 'g|kg|ml|l|cc|cm|mm|個|本|枚|片|かけ|束|適量|大さじ|小さじ|カップ|丁|尾|匹|玉|切れ|切|杯|袋|缶|株|房|粒|把|頭|羽|cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|lbs?|pounds?|cloves?|bunch(?:es)?|pieces?|slices?|cuill[èe]res?|gousses?|tranches?';
/** Remove parentheticals / quantity noise: "ひよこ豆（乾燥）200g" → "ひよこ豆", "2 cups cooked chickpeas" → "cooked chickpeas". */
export function stripNoise(raw) {
  let s = String(raw ?? '').normalize('NFKC');
  s = s.replace(/[（(][^）)]*[）)]/g, ' ');
  s = s.replace(new RegExp(`[\\d.,/]+\\s?(${UNITS})\\b`, 'gi'), ' ');
  s = s.replace(/少々|適量|適宜|お好みで|ひとつまみ|ひとにぎり|少量|to taste|a pinch of|pinch of|as needed/gi, ' ');
  s = s.replace(/^[\d\s./½¼¾⅓⅔-]+/, '').replace(/,.*$/, ''); // leading quantity ("1 1/2 cups dried chickpeas") and a trailing preparation note (", soaked overnight")
  return s.replace(/\s+/g, ' ').trim();
}
