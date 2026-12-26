// Step handling: every step is one Japanese string (the traditional procedure in the curator's own words, with the Arabic / transliterated term of a technique or tool in
// parentheses; a short quotation only where the source's terms allow it, with the source named in the record). Notes/alternatives live ONLY in notes_alt (never in the steps).

// Substitution / arrangement commentary that must not sit inside a step.
const NOTE_LEAK = /代用|代替|アレンジ|※|お好みで.*(?:代わり|置き換え)|でも可|でもよい|でも良い|でもOK|を使っても/;

/** Normalize steps: NFC + trim. Idempotent. Accepts strings (or legacy {ja} objects). */
export function formatSteps(steps) {
  return (steps ?? []).map((s) => String(typeof s === 'string' ? s : s?.ja ?? '').normalize('NFC').trim());
}

/** True when a step looks like it carries substitution/alternative commentary. */
export function leaksAlternative(step) {
  return NOTE_LEAK.test(String(step ?? '').normalize('NFKC'));
}
