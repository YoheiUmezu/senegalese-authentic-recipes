// Shared text folding (used by the pipeline resolver, the authenticity filter AND the browser search — one definition).
// A dish or an ingredient is written in up to five scripts/spellings (katakana, Japanese gloss, Arabic script, Latin transliteration, English/French
// names), so one key has to survive all of them:
//   NFKC → lowercase → strip Latin diacritics and modifier letters (ḥ ṭ ṣ ā ū → h t s a u; ʿ ʾ dropped)
//   → strip Arabic vowel marks / tatweel and unify letter variants (أ إ آ → ا, ى → ي, ة → ه, ؤ → و, ئ → ي)
//   → hiragana → katakana, long-vowel mark ー dropped (フムス = フームス)
//   → drop spaces, hyphens, dots, apostrophes, middle dots.
// Kanji and Arabic words are kept as written: a name is matched through its own entry (title_orig / label_ar / aliases), never by guessing a
// reading from the script.

export const KANA_ONLY_RE = /^[ぁ-ゖァ-ヶー・]+$/;
export const KATAKANA_ONLY_RE = /^[ァ-ヶー・]+$/;
export const HAS_JA_RE = /[ぁ-ゖァ-ヶ一-龥々]/;
export const HAS_AR_RE = /[؀-ۿݐ-ݿ]/;
export const LATIN_TRANSLIT_RE = /^[\p{Script=Latin}0-9 '’ʿʾ-]+$/u;
export const hasJapanese = (s) => HAS_JA_RE.test(String(s ?? ''));
export const hasArabic = (s) => HAS_AR_RE.test(String(s ?? ''));

const ARABIC_MARKS = /[ً-ٰٟۖ-ۭـ]/g; // harakat, dagger alef, Quranic marks, tatweel
const ARABIC_LETTERS = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي', 'ی': 'ي', 'ک': 'ك' };

/** Fold for matching (ingredient names, dish names, search input). */
export function fold(input) {
  let s = String(input ?? '').normalize('NFKC').toLowerCase();
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC'); // Latin diacritics; NFC recomposes voiced kana (が, ぱ …)
  s = s.replace(/[ʰ-˿]/g, ''); // modifier letters ʿ ʾ ʼ …
  s = s.replace(ARABIC_MARKS, '').replace(/[أإآٱىةؤئیک]/g, (c) => ARABIC_LETTERS[c]);
  s = s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)); // hiragana → katakana
  s = s.replace(/ー/g, '');
  s = s.replace(/[’'`´‘\-_・･·.、,،/]/g, '').replace(/[\s　]+/g, '');
  return s;
}

const UNITS = 'g|kg|ml|l|cc|cm|mm|個|本|枚|片|かけ|束|適量|大さじ|小さじ|カップ|丁|尾|匹|玉|切れ|切|杯|袋|缶|株|房|粒|把|頭|羽|cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|lbs?|pounds?|cloves?|bunch(?:es)?|pieces?|slices?';
/** Remove parentheticals / quantity noise: "ひよこ豆（乾燥）200g" → "ひよこ豆", "2 cups cooked chickpeas" → "cooked chickpeas". */
export function stripNoise(raw) {
  let s = String(raw ?? '').normalize('NFKC');
  s = s.replace(/[（(][^）)]*[）)]/g, ' ');
  s = s.replace(new RegExp(`[\\d.,/]+\\s?(${UNITS})\\b`, 'gi'), ' ');
  s = s.replace(/少々|適量|適宜|お好みで|ひとつまみ|ひとにぎり|少量|to taste|a pinch of|pinch of|as needed/gi, ' ');
  s = s.replace(/^[\d\s./½¼¾⅓⅔-]+/, '').replace(/,.*$/, ''); // leading quantity ("1 1/2 cups dried chickpeas") and a trailing preparation note (", soaked overnight")
  return s.replace(/\s+/g, ' ').trim();
}
