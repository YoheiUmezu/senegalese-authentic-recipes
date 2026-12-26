// 出典種別 (source kind): is the recipe from a public body, a community-edited reference work (Wikipedia / Wikibooks), or an individual recipe site?
// Shared by the pipeline (derivation + validation) and the web UI.
// Rules, in order of authority:
//   1. an explicit `source_kind` on the source record (needed for hosts not in the table; checked against the table when it knows the host);
//   2. collected data: the host table below;
//   3. sample data (hand-written, not collected): 'sample'.
// A collected record whose kind cannot be decided is NOT guessed: validation reports SOURCE_KIND_MISSING.

export const SOURCE_KINDS = {
  official: { label_ja: '公的・文化観光機関', note_ja: '政府・観光省・自治体・国際機関・大学など、公的機関が公開している出典' },
  reference: { label_ja: '百科事典・クックブック', note_ja: 'Wikipedia・Wikibooks など、多数の編集者が出典付きで書く共同編集の事典・レシピ集（CC BY-SA）' },
  blog: { label_ja: '料理サイト・個人', note_ja: 'セネガル・西アフリカ料理の情報サイト・個人や家庭のレシピサイト（公的な裏付けはない。出典名と URL を明示）' },
  sample: { label_ja: 'サンプル', note_ja: '自作の見本（収集した出典ではない・未検証）' },
};
export const SOURCE_KIND_ORDER = ['official', 'reference', 'blog', 'sample'];

// Host table. Keep in sync with collector/seeds.txt (every seeded host must be decidable).
const HOST_RULES = [
  ['official', /(^|\.)gouv\.sn$|(^|\.)visitezlesenegal\.com$/],         // Senegalese government and the national tourism board (ASPT)
  ['official', /(^|\.)(unesco\.org|fao\.org|unwto\.org)$/],                // international bodies
  ['official', /(^|\.)edu(\.[a-z]{2})?$|(^|\.)ac\.[a-z]{2}$|(^|\.)ucad\.sn$/], // universities
  ['reference', /(^|\.)(wikipedia|wikibooks|wikimedia|wikisource|wikidata)\.org$/],
  ['reference', /(^|\.)britannica\.com$/],
  ['reference', /(^|\.)inter-reseaux\.org$/],                              // CNCR (farmers' federation) recipe booklet hosted by Inter-réseaux
  ['blog', /(^|\.)(au-senegal\.com|afrifoodnetwork\.com|dumplingsandmore\.fr|whats4eats\.com|theafricangourmet\.com|seggfaye\.com|heritage\.sn)$/],
  ['blog', /(^|\.)(blogspot\.[a-z.]+|wordpress\.com|medium\.com|substack\.com|hatenablog\.com|ameblo\.jp|note\.com|tumblr\.com)$/],
  ['blog', /(^|\.)(cookpad\.com|allrecipes\.com|food\.com|recipetineats\.com|youtube\.com)$/],
];

export function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase(); } catch { return ''; }
}

/** Kind implied by the source host, or null when the host is not in the table. */
export function sourceKindOfHost(host) {
  const h = String(host ?? '').toLowerCase();
  for (const [kind, re] of HOST_RULES) if (re.test(h)) return kind;
  return null;
}

/** Kind for a source record (see header). Returns null when undecidable. */
export function deriveSourceKind(rec) {
  if (rec.source_kind != null) return rec.source_kind;
  if (rec.data_status === 'sample') return 'sample';
  return sourceKindOfHost(hostOf(rec.source_url));
}
