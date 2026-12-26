// Authenticity filter + traditional-ness score (1..5) for traditional Lebanese / Levantine dishes.
//
// Exclusion rules. Scope:
//   'title' → title_ja / title_orig / title_translit / source_title only   (weak words that can legitimately appear in an intro or a step: easy, simple, light …)
//   'meta'  → titles + intro text (text_ja / text_en)                      (unambiguous shortcut / light / substitute markers)
//   'steps' → additionally the step lines                                   (only unambiguous appliance / diet markers; these also apply to titles and intros)
//   'any'   → every field, including the ingredient names                   (commercial bouillon cubes / ready-made mixes, canned substitutes)
//   'ing'   → the ingredient names only
// notes_alt is intentionally NOT scanned: that is where substitutions legitimately live.
//
// Languages. The curated record is Japanese (title_ja, text_ja, steps) with the Arabic name (title_orig), the Latin transliteration (title_translit)
// and the source's own page title (source_title, English / French / Arabic) next to it, so the rules come in four families:
//   'ja'  matched on fold()ed text (NFKC, lowercase, hiragana → katakana, spaces / ・ / punctuation removed; web/src/fold.js)
//   'ar'  matched on fold()ed text as well (Arabic vowel marks removed, ة → ه, أ/إ/آ → ا, ى → ي: write the patterns in that folded form)
//   'lat' matched on a word-spaced Latin text (English + French; \b works there; diacritics removed)
//
// 誤除外を避ける設計（tests/filter.test.mjs が保証する）:
//   * 簡単 / 手軽 / 代用 / 創作 / アレンジ / ヘルシー / easy / simple / light / modern は「題名」だけに適用する。導入文の「簡単に言えば」や
//     「地域ごとにアレンジがある」、工程の「手軽に」は対象外。
//   * ○○風 は洋風・西洋風・中華風・日本風など「レバノン以外の料理への寄せ方」だけ。「ベイルート風」「バアルベック風」のような土地の様式名は除外しない。
//   * 「ビーガン」「ベジタリアン」は題名の“版・向け・風”だけ。ムジャッダラのように本来肉を使わない料理の導入文での説明は除外しない。
//   * レンジ は (?<!オ) で オレンジ を避け、電子レンジ・レンジで・レンチンなど調理の語に限る。
//   * fast は Ramadan の fast-breaking / break the fast を除く。diet は \bdiet\b だけ（dietary は対象外）。
//   * 圧力鍋・フードプロセッサー・缶に入ったトマトペーストは除外しない（家庭の伝統調理で一般的）。缶詰の豆・缶詰代用は除外。
import { fold } from '../../web/src/fold.js';

export const EXCLUDE_RULES = [
  // ---- title only ----
  { id: 'quick-title', scope: 'title', lang: 'ja', re: /簡単|かんたん|簡易|簡便|手軽|お手軽|手抜き|ズボラ|ずぼら|時短|スピード|クイック|ワンパン|即席|インスタント|\d{1,2}分(?:で|完成|レシピ|クッキング)/, why: '題名の簡単・手軽・時短 (簡単/手抜き/時短/10分で)。導入文・工程中の「簡単に」「手軽に」は対象外' },
  { id: 'quick-title-en', scope: 'title', lang: 'lat', re: /\b(?:quick|easy|easiest|simple|simplest|simplified|fast|faster|speedy|instant|express|rapid|shortcuts?|hacks?|lazy|effortless|foolproof|no[- ]fuss|one[- ]pot|one[- ]pan|weeknight|\d+[- ]?min(?:ute)?s?|in minutes|\d+[- ]ingredients?|rapide|facile|facilement|express|simplifi[ée]e?)\b/, why: 'English/French title: quick / easy / simple / instant / 30-minute / one-pot / rapide / facile', except: /\bfast(?:er)?[- ]?breaking\b|\bbreak(?:ing)? (?:the |your )?fast\b/ },
  { id: 'quick-title-ar', scope: 'title', lang: 'ar', re: /سريع|سهل|بسيط|ببساطه|فوري|بدقايق|في دقائق/, why: 'アラビア語の題名: 速い・簡単・簡素 (سريع / سهل / بسيط)' },
  { id: 'variant-title', scope: 'title', lang: 'ja', re: /アレンジ|創作|フュージョン|ヘルシー|ライト|ダイエット|低カロリー|糖質(?:オフ|カット)|ロカボ|ケトジェニック|ビーガン|ヴィーガン|ベジタリアン|菜食|なんちゃって|新感覚|進化系|現代風|モダン|コピーキャット|ウェスタナイズ|グルテンフリー/, why: '題名のアレンジ・創作・ヘルシー版・ビーガン／ベジタリアン版 (アレンジ/創作/ライト/ビーガン)' },
  { id: 'variant-title-en', scope: 'title', lang: 'lat', re: /\b(?:fusion|westernized|westernised|western|american[- ]style|italian[- ]style|mexican[- ]style|low[- ]?carb|keto|ketogenic|paleo|whole30|diet|healthy|healthier|light|lightened|lighter|skinny|guilt[- ]free|gluten[- ]free|sugar[- ]free|dairy[- ]free|copycat|restaurant[- ]style|modern|modernized|twist|twisted|inspired|reimagined|deconstructed|sheet[- ]pan|air[- ]fryer|instant pot|microwave|slow[- ]cooker|crock[- ]?pot|no[- ]bake|cheater'?s?|all[ée]g[ée]e?|revisit[ée]e?|sans gluten)\b/, why: 'English/French title: fusion / westernized / low-carb / keto / diet / copycat / inspired …' },
  // vegan / vegetarian in the dish's own name = an arrangement. In the source's PAGE title it is only a label (many recipe sites tag naturally meatless
  // dishes such as mujaddara or hummus that way), so source_title is skipped; the intro rule below still catches a “vegan version”.
  { id: 'diet-label-title-en', scope: 'title', lang: 'lat', skipFields: ['source_title'], re: /\b(?:vegan|vegetarian|veggie|plant[- ]based|v[ée]g[ée]talien(?:ne)?s?|v[ée]g[ée]tarien(?:ne)?s?)\b/, why: 'English/French dish name: vegan / vegetarian / plant-based version' },
  { id: 'variant-title-ar', scope: 'title', lang: 'ar', re: /دايت|رجيم|صحي(?!ح)|معلب|ميكروويف|فيوجن|محسن/, why: 'アラビア語の題名: ダイエット・缶詰・電子レンジ・フュージョン' },
  { id: 'diet-label-title-ar', scope: 'title', lang: 'ar', skipFields: ['source_title'], re: /نباتي/, why: 'アラビア語の料理名: 菜食版 (نباتي)' },
  { id: 'fu-title', scope: 'title', lang: 'ja', re: /(?:洋|西洋|欧米|アメリカ|イタリア|イタリアン|フランス|フレンチ|中華|日本|和|アジア|メキシコ|カリフォルニア|ウェスタン|モダン|エスニック|カフェ)風/, why: '○○風（洋風・西洋風・中華風・和風など、レバノン以外の料理への寄せ方）。「ベイルート風」のような土地の様式名は対象外' },
  { id: 'substitute-title', scope: 'title', lang: 'ja', re: /代用|代替|代わりに|冷凍|(?<!オ)レンジ|缶詰|缶入り|市販品|既製品/, why: '題名の代用・冷凍・レンジ・缶詰・市販品' },
  { id: 'substitute-title-en', scope: 'title', lang: 'lat', re: /\b(?:substitut\w*|replacement|canned|tinned|store[- ]bought|shop[- ]bought|ready[- ]made|ready[- ]to[- ]use|frozen|jarred|pre[- ]?made|from a can|en conserve)\b/, why: 'English/French title: canned / store-bought / ready-made / frozen / substitute' },
  // ---- title + intro ----
  { id: 'quick-meta', scope: 'meta', lang: 'ja', re: /時短|手抜き|ズボラ|ずぼら|レンチン|ワンパンレシピ|ミールキット|お手軽(?:レシピ|版)|簡単(?:レシピ|版)/, why: '時短・手抜き・ミールキット' },
  { id: 'variant-meta', scope: 'meta', lang: 'ja', re: /アレンジ(?:レシピ|版|料理)|アレンジした|創作(?:料理|レシピ|版)(?!ではな|でなく)|現代風|洋風アレンジ|フュージョン|(?:ビーガン|ヴィーガン|ベジタリアン|菜食)(?:版|レシピ|向け|仕様|アレンジ)|コピーキャット|低糖質版|グルテンフリー版/, why: 'アレンジ・創作料理・ビーガン／ベジタリアン版（導入文では名詞の形のときだけ）' },
  { id: 'substitute-meta', scope: 'meta', lang: 'ja', re: /代用(?:版|レシピ)|代替(?:版|レシピ)|代用して(?:作る|作った|も)|缶詰(?:を使|で代用|代用|で作)/, why: '代用版（「代用品として麦を混ぜた」のような歴史の説明は対象外）' },
  { id: 'variant-meta-en', scope: 'meta', lang: 'lat', re: /\b(?:vegan|vegetarian|plant[- ]based|gluten[- ]free|low[- ]?carb|keto) (?:version|variation|variant|adaptation|recipe|option|twist|friendly)\b|\b(?:westernized|westernised|fusion|copycat|restaurant[- ]style|shortcut|quick(?:er)? version|easy version|healthier version|lightened[- ]up|air[- ]fryer version)\b/, why: 'English intro: vegan/vegetarian version, fusion, westernized, copycat, shortcut' },
  // ---- steps / ingredients (unambiguous appliance / diet markers) ----
  { id: 'appliance', scope: 'steps', lang: 'ja', re: /電子レンジ|(?<!オ)レンジ(?:で|に(?:かけ|入れ)|加熱|調理|対応|用)|レンチン|エアフライヤー|ノンフライヤー|エアーフライヤー|ホットクック|インスタントポット|スロークッカー|オーブントースターで/, why: '家電調理 (電子レンジ/エアフライヤー/スロークッカー)' },
  { id: 'appliance-en', scope: 'steps', lang: 'lat', re: /\b(?:microwave|microwaved|air[- ]?fryer|air[- ]fry(?:ing)?|instant pot|slow[- ]cooker|crock[- ]?pot|multi[- ]?cooker|thermomix|rice cooker|toaster oven|micro[- ]?ondes|friteuse (?:a|à) air|mijoteuse)\b/, why: 'English/French: microwave / air fryer / slow cooker / instant pot' },
  { id: 'diet', scope: 'steps', lang: 'ja', re: /ダイエット|低カロリー|ローカロリー|カロリー(?:オフ|カット|控えめ|ゼロ)|糖質(?:オフ|制限|カット)|ノンオイル|ケトジェニック|ローカーボ|低糖質|低炭水化物/, why: 'ダイエット・低カロリー版' },
  { id: 'diet-en', scope: 'steps', lang: 'lat', re: /\b(?:low[- ]?calorie|low[- ]?fat|low[- ]?carb|keto|ketogenic|zero[- ]calorie|calorie[- ]?(?:free|conscious|controlled)|diet|skinny|guilt[- ]free|sugar[- ]free|fat[- ]free|oil[- ]free)\b/, why: 'English: low-calorie / low-carb / keto / diet' },
  // ---- commercial ready-made bases and canned substitutes (any field) ----
  { id: 'commercial-base', scope: 'any', lang: 'ja', re: /マギー|ブイヨンキューブ|固形(?:ブイヨン|スープ)|キューブ(?:ブイヨン|スープ)|コンソメ|顆粒(?:だし|ブイヨン|スープ)|鶏がらスープの素|スープの素|(?:ホットケーキ|パンケーキ|ケーキ)ミックス|ミールキット|既製の(?:フムス|タヒニソース|ミックス)|市販の(?:フムス|ペースト|ミックス|シャワルマ|シーズニング)|クナーファミックス|(?:フムス|ファラフェル|タブーレ|ババガヌーシュ)の素/, why: '市販の素・合わせ調味料・缶詰の既製品 (マギー/ブイヨンキューブ/ファラフェルの素 …)' },
  { id: 'commercial-base-ing', scope: 'ing', lang: 'ja', re: /の素$|キューブ$|ミックス$/, why: '材料名が「〜の素」「〜キューブ」「〜ミックス」(市販の素)' },
  { id: 'commercial-base-en', scope: 'any', lang: 'lat', re: /\b(?:bouillon cubes?|stock cubes?|maggi|knorr|ready[- ]made (?:hummus|sauce|mix|paste)|store[- ]bought (?:hummus|tahini sauce|mix|paste|dough)|packet mix|mix from a packet|boxed mix|cake mix|falafel mix|shawarma seasoning (?:packet|mix)|premade (?:hummus|mix))\b/, why: 'English: bouillon cube / Maggi / ready-made hummus / packet or boxed mix' },
  { id: 'canned', scope: 'any', lang: 'lat', re: /\b(?:canned|tinned|from (?:a|the) can|drained? (?:and rinsed? )?(?:a )?(?:can|tin) of|(?:can|tin) of (?:chickpeas|garbanzo|fava|beans|lentils)|boîtes? de|en conserve)\b/, why: 'canned / tinned (缶詰の豆などによる代用)' },
  { id: 'canned-ja', scope: 'any', lang: 'ja', re: /缶詰|缶入り|(?:ひよこ豆|そら豆|豆)の缶|ツナ缶|水煮缶/, why: '缶詰（缶詰の豆・缶詰代用）' },
];

// fold() turns hiragana into katakana and drops the long-vowel mark ー, so Japanese patterns are normalised the same way.
const toKata = (src) => src.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/ー/g, '');
for (const r of EXCLUDE_RULES) {
  if (r.lang === 'ja') r.re = new RegExp(toKata(r.re.source), r.re.flags);
}

/** Word-spaced Latin text for \b rules: lowercase, accents removed, everything but letters / digits / hyphen / apostrophe → one space. */
export function latinText(s) {
  return ` ${String(s ?? '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}'’-]+/gu, ' ').trim()} `;
}

const TITLE_FIELDS = ['title_ja', 'title_orig', 'title_translit', 'source_title'];
const FIELD_SCOPES = {
  title_ja: ['title', 'meta', 'steps', 'any'], title_orig: ['title', 'meta', 'steps', 'any'], title_translit: ['title', 'meta', 'steps', 'any'], source_title: ['title', 'meta', 'steps', 'any'],
  text_ja: ['meta', 'steps', 'any'], text_en: ['meta', 'steps', 'any'],
  steps: ['steps', 'any'], steps_en: ['steps', 'any'],
  ingredients: ['ing', 'any'],
};

/** Returns { excluded, hits:[{rule,why,term,field}] }. (There is no “tolerated” category: a commercial base is excluded whoever publishes the recipe.) */
export function checkAuthenticity(record) {
  const hits = [];
  const stepText = (arr) => (arr ?? []).map((x) => (typeof x === 'string' ? x : x?.ja ?? '')).join(' ');
  const values = {
    title_ja: record.title_ja, title_orig: record.title_orig, title_translit: record.title_translit, source_title: record.source_title,
    text_ja: record.text_ja, text_en: record.text_en,
    steps: stepText(record.steps), steps_en: stepText(record.steps_en),
    ingredients: (record.ingredients ?? []).map((i) => i.name ?? '').join(' / '),
  };
  for (const [field, scopes] of Object.entries(FIELD_SCOPES)) {
    const raw = values[field] ?? '';
    if (!raw) continue;
    const folded = fold(raw);
    const lat = latinText(raw);
    const ingNames = field === 'ingredients' ? (record.ingredients ?? []).map((i) => i.name ?? '') : null;
    for (const r of EXCLUDE_RULES) {
      if (!scopes.includes(r.scope) || r.skipFields?.includes(field)) continue;
      let m = null;
      if (r.scope === 'ing') {
        // fold() removes spaces, so for the ingredient list each name is folded alone (the $ anchor must see each name end)
        m = ingNames.map((n) => (r.lang === 'lat' ? latinText(n) : fold(n)).match(r.re)).find(Boolean);
      } else if (r.lang === 'lat') {
        m = lat.match(r.re);
        if (m && r.except && r.except.test(lat)) m = null;
      } else m = folded.match(r.re);
      if (!m) continue;
      hits.push({ rule: r.id, why: r.why, term: m[0].trim(), field });
    }
  }
  return { excluded: hits.length > 0, hits };
}

/** Fields whose text decides whether a dish is flagged as a quick/variant version (used by the page extractor). */
export const FILTER_TITLE_FIELDS = TITLE_FIELDS;

const TRADITION_RE = /伝統|古来|古くから|代々|由来|発祥|伝承|行事食|祝い|ハレの日|郷土|オスマン|フェニキア|ラマダン|イフタール|断食明け|復活祭|クリスマス|ご先祖|祖母|家庭の味|無形文化|ユネスコ/;
const TRADITION_LAT_RE = /\b(?:traditional(?:ly)?|tradition|heritage|ancestral|ancient|centuries|century|ottoman|phoenician|granny|grandmother|teta|sitt|village|mountain villages?|ramadan|iftar|easter|christmas|intangible|unesco|traditionnel(?:le)?s?|traditionnellement|patrimoine|ancestral|ancestrale|ramadan)\b/;
const TRADITION_AR_RE = /تقليد|تراث|عريق|قديم|رمضان|افطار|اجداد/;
const MODERN_RE = /現代風|今風|変わり種|モダン|おしゃれ/;
const MODERN_LAT_RE = /\b(?:modern|contemporary|trendy|gourmet|reinvented|elevated|fancy)\b/;
const CODIFIED_RE = /無形文化|ユネスコ|地理的表示|原産地呼称|\b(?:unesco|intangible cultural heritage|protected designation|geographical indication|pdo|pgi)\b/i;

/**
 * Authenticity score heuristic (documented in README):
 *   base 1
 *   +1  a concrete area is assigned; 'national' gives 0 — the origin is not established
 *   +1  source tier is 'official' (public / cultural / tourism body) or 'reference' (encyclopaedia, established author)
 *   +1  tradition markers in the intro or source name (伝統・由来・オスマン・ラマダン・traditional · heritage · تراث …)
 *   +1  ≤ 10 required ingredients (classic dishes are compact)
 *   -1  variant markers that survive the exclusion filter (現代風・モダン・modern · contemporary · gourmet …)
 *   +1  codified: tier official/reference and score ≥ 4 and (UNESCO · 無形文化遺産 · geographical indication …)
 * Clamped to 1..5. A curator may set `authenticity_score` explicitly; then that integer is used verbatim (validated 1..5)
 * and the heuristic result is kept alongside in raw_sources.
 */
export function computeAuthenticityScore(record, region) {
  let score = 1;
  const parts = [];
  if (region && region !== 'national') { score += 1; parts.push('+1 region'); } else parts.push('+0 region-not-established');
  const tier = record.source_tier ?? 'blog';
  if (tier === 'official' || tier === 'reference') { score += 1; parts.push(`+1 ${tier}-source`); } else parts.push(`+0 ${tier}-source`);
  const hay = String([record.title_ja, record.text_ja, record.text_en, record.source_name, record.source_title].join(' ')).normalize('NFKC');
  const latin = latinText(hay);
  const ar = fold(hay);
  if (TRADITION_RE.test(hay) || TRADITION_LAT_RE.test(latin) || TRADITION_AR_RE.test(ar)) { score += 1; parts.push('+1 tradition-markers'); }
  const required = (record.ingredients ?? []).filter((i) => i.required !== false).length;
  if (required > 0 && required <= 10) { score += 1; parts.push('+1 compact-ingredient-list'); }
  const penalty = MODERN_RE.exec(hay) ?? MODERN_LAT_RE.exec(latin);
  if (penalty) { score -= 1; parts.push(`-1 variant-marker(${penalty[0].trim()})`); }
  if ((tier === 'official' || tier === 'reference') && score >= 4 && CODIFIED_RE.test(hay)) { score += 1; parts.push('+1 codified'); }
  score = Math.max(1, Math.min(5, score));
  return { score, parts };
}

export function finalScore(record, region) {
  const h = computeAuthenticityScore(record, region);
  if (record.authenticity_score !== undefined && record.authenticity_score !== null) {
    return { score: record.authenticity_score, computed: h.score, parts: h.parts, override: true };
  }
  return { score: h.score, computed: h.score, parts: h.parts, override: false };
}
