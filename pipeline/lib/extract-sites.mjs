// Per-site recipe extraction for collected raw HTML (used by `node pipeline/cli.mjs extract`).
// Order: schema.org JSON-LD Recipe → site selectors → heading-based sections (Ingredients / Method …, English, Arabic, French) → generic.
// Sites (see collector/seeds.txt): Wikipedia (dish articles, CC BY-SA), Wikibooks Cookbook (CC BY-SA), and recipe sites that publish schema.org
// JSON-LD (Mama's Lebanese Kitchen). Other layouts fall back to JSON-LD and heading-based sections.
// The result is a *digest for curators* (title, ingredient lines, step lines, intro, images). It never invents content and is not
// a data/collected record: Japanese title, region, category, ingredient normalization and the wording of steps are curation steps.
// Everything in raw/ is untrusted third-party text: it is only ever read as data here.
import * as cheerio from 'cheerio';
import { sourceKindOfHost } from '../../web/src/source-kind.js';

const asArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const clean = (s) => String(s ?? '').replace(/[\s ]+/g, ' ').trim();

function findRecipeNode(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) { for (const n of node) { const f = findRecipeNode(n); if (f) return f; } return null; }
  if (asArray(node['@type']).includes('Recipe')) return node;
  if (node['@graph']) return findRecipeNode(node['@graph']);
  return null;
}

function flattenInstructions(ins) {
  const out = [];
  for (const i of asArray(ins)) {
    if (typeof i === 'string') out.push(...i.split(/\n+/).map(clean));
    else if (i?.itemListElement) out.push(...flattenInstructions(i.itemListElement));
    else if (i?.text) out.push(clean(i.text));
    else if (i?.name) out.push(clean(i.name));
  }
  return out.filter(Boolean);
}

const imgUrl = (i) => (typeof i === 'string' ? i : i?.url);

function fromJsonLd($) {
  let node = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    if (node) return;
    try { node = findRecipeNode(JSON.parse($(el).contents().text())); } catch { /* ignore broken blocks */ }
  });
  if (!node) return null;
  const ingredients = asArray(node.recipeIngredient).map(clean).filter(Boolean);
  const steps = flattenInstructions(node.recipeInstructions);
  if (!ingredients.length || !steps.length) return null;
  return { title: clean(node.name), description: clean(node.description), ingredients, steps, notes: [], images: asArray(node.image).map(imgUrl).filter(Boolean) };
}

const og = ($) => [$('meta[property="og:image"]').attr('content')].filter(Boolean);
const metaDesc = ($) => clean($('meta[name="description"]').attr('content')) || clean($('meta[property="og:description"]').attr('content'));
const firstText = ($, sel) => clean($(sel).first().text());

/** Section headings in English / Arabic / French. Sub-groups ("For the dough", "For the syrup") keep the ingredient mode. */
const ING_H = /^(?:ingredients?(?:\s+list)?|what you(?:'|’)ll need|you(?:'|’)ll need|you will need|for the [a-z' -]{2,40}|for (?:the )?(?:filling|dough|syrup|sauce|garnish|marinade|topping|stuffing|broth)|المكونات|المقادير|مقادير|المواد|الحشوة|للعجين|ingr[ée]dients?)\s*[:：]?$/i;
const STEP_H = /^(?:method|directions?|instructions?|preparation|procedure|how to make(?: [a-z' -]{2,40})?|steps?|طريقة(?: التحضير| العمل)?|التحضير|الطريقة|pr[ée]paration|m[ée]thode)\s*[:：]?$/i;
const NOTE_H = /^(?:notes?|tips?|variations?|variants?|history|origin|etymology|serving|storage|ملاحظات|نصائح|remarques?|histoire|variantes?)\s*[:：]?$/i;
const END_LINE = /^(?:related (?:posts|recipes)|references|see also|external links|sources?|copyright|leave a comment|reviews?|nutrition|more recipes|you may also like|share this|مراجع|وصلات خارجية|voir aussi|notes et r[ée]f[ée]rences)/i;

/** Line-oriented section split for prose pages ("材料" / "作り方" lines). */
export function textSections(lines) {
  const out = { ingredients: [], steps: [], notes: [] };
  let mode = null;
  for (const raw of lines) {
    const t = clean(raw);
    if (!t) continue;
    if (ING_H.test(t)) { mode = 'ingredients'; continue; }
    if (STEP_H.test(t)) { mode = 'steps'; continue; }
    if (NOTE_H.test(t)) { mode = 'notes'; continue; }
    if (END_LINE.test(t)) { mode = null; continue; }
    if (mode) out[mode].push(t);
  }
  return out;
}

/** Heading-based extraction over h1–h5 followed by p, li, dd, dt, tr. */
function sections($, root, selector = 'h1, h2, h3, h4, h5, p, li, dd, dt, tr') {
  const out = { ingredients: [], steps: [], notes: [], other: [] };
  let mode = 'other';
  root.find(selector).each((_, e) => {
    const el = $(e);
    if (el.parents('li, tr, dd, p').length && !el.is('li')) return;
    const t = clean(el.text());
    if (!t) return;
    if (el.is('h1, h2, h3, h4, h5')) {
      const h = t.replace(/\[[^\]]*\]/g, '').trim();
      mode = ING_H.test(h) ? 'ingredients' : STEP_H.test(h) ? 'steps' : NOTE_H.test(h) ? 'notes' : 'other';
      return;
    }
    if (el.is('tr')) {
      if (mode === 'ingredients') out.ingredients.push(clean(el.find('td, th').map((__, c) => clean($(c).text())).get().join(' ')));
      return;
    }
    if (el.is('li') && el.find('ul, ol').length) return;
    out[mode].push(t);
  });
  return out;
}

/** Text of an element with <br> turned into line breaks (paragraph breaks survive). */
const textWithBreaks = ($, el) => {
  const c = $(el).clone();
  c.find('br').replaceWith('\n');
  return c.text().split('\n').map(clean).filter(Boolean).join('\n');
};

const textOf = ($, el) => clean($(el).clone().find('sup, .mw-editsection, style, script, .reference, .noprint').remove().end().text());
const SECTION_KEYS = [
  [/^(?:origin|history|etymology|name|origins?|history and origin|تاريخ|أصل|الأصل|التسمية|histoire|origine)/i, 'history'],
  [/^(?:preparation|method|procedure|making|how to make|ingredients and preparation|طريقة|التحضير|المكونات|pr[ée]paration)/i, 'preparation'],
  [/^(?:variations?|variants?|types|regional|أنواع|variantes)/i, 'variations'],
  [/^(?:serving|service|consumption|presentation|تقديم|service)/i, 'serving'],
];

/** Wikipedia / Wikibooks (MediaWiki) article: lead paragraphs, infobox facts, and the sections worth summarising. Returns null when there is no article body. */
function mediawiki($) {
  const body = $('#mw-content-text .mw-parser-output').first();
  if (!body.length) return null;
  body.find('.mw-editsection, sup.reference, style, script, .navbox, .metadata, .noprint, .hatnote, .thumb, figure, table.sidebar').remove();
  const infobox = {};
  body.find('table.infobox tr').each((_, tr) => {
    const k = clean($(tr).children('th').first().text());
    const v = clean($(tr).children('td').first().text());
    if (k && v) infobox[k] = v;
  });
  const intro = [];
  const sections = {};
  const steps = [];
  const ingredients = [];
  let mode = 'intro', key = null;
  body.children().each((_, e) => {
    const el = $(e);
    const heading = el.is('h2, h3, h4') ? el : el.is('.mw-heading') ? el.find('h2, h3, h4').first() : null;
    if (heading && heading.length) {
      const h = clean(heading.text()).replace(/\[[^\]]*\]/g, '').trim();
      key = null;
      if (END_LINE.test(h)) mode = 'end';
      else if (ING_H.test(h)) mode = 'ingredients';
      else if (STEP_H.test(h)) mode = 'steps';
      else { mode = 'other'; key = (SECTION_KEYS.find(([re]) => re.test(h)) ?? [])[1] ?? null; }
      return;
    }
    if (mode === 'end') return;
    if (el.is('p')) {
      const t = textOf($, el);
      if (!t) return;
      if (mode === 'intro') intro.push(t);
      else if (mode === 'steps') steps.push(t);
      else if (key) (sections[key] ??= []).push(t);
      return;
    }
    if (el.is('ul, ol')) {
      const items = el.children('li').map((__, li) => textOf($, li)).get().filter(Boolean);
      if (mode === 'ingredients') ingredients.push(...items);
      else if (mode === 'steps') steps.push(...items);
      else if (key) (sections[key] ??= []).push(...items);
    }
  });
  const mainIng = infobox['Main ingredients'] ?? infobox['المكونات الرئيسية'] ?? '';
  return {
    kind: 'mediawiki', title: clean($('h1').first().text()), description: intro.slice(0, 2).join(' '),
    sections: Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, v.join('\n')])), infobox,
    ingredients: ingredients.length ? ingredients : mainIng.split(/,|;|·|\n/).map(clean).filter(Boolean),
    steps, notes: [], images: og($),
  };
}

const SITE_EXTRACTORS = [
  [/(^|\.)(wikipedia|wikibooks)\.org$/, 'mediawiki', mediawiki],
];

export function extractPage(html, { url = '' } = {}) {
  const $ = cheerio.load(html);
  const host = (() => { try { return new URL(url).hostname; } catch { return ''; } })();
  const ld = fromJsonLd($);
  let r = ld ? { ...ld, method: 'jsonld' } : null;
  if (!r) {
    const site = SITE_EXTRACTORS.find(([re]) => re.test(host));
    if (site) {
      r = { ...site[2]($), method: site[1] };
      if (r.kind) r.method = `${site[1]}:${r.kind}`;
      else if (!(r.ingredients ?? []).length || !(r.steps ?? []).length) { // layout changed or prose page: fill the gaps from heading-based sections
        const root = $('main, article, #content, .content, body').first();
        root.find('script, style').remove();
        const s = sections($, root);
        r = { ...r, ingredients: r.ingredients?.length ? r.ingredients : s.ingredients, steps: r.steps?.length ? r.steps : s.steps, method: `${site[1]}+sections` };
      }
    } else {
      const root = $('main, article, #content, body').first();
      root.find('script, style').remove();
      const s = sections($, root);
      r = { title: clean($('h1').first().text()), description: metaDesc($), ingredients: s.ingredients, steps: s.steps, notes: s.notes, images: og($), method: s.ingredients.length || s.steps.length ? 'sections' : 'generic' };
    }
  }
  r.ingredients = (r.ingredients ?? []).map(clean).filter(Boolean);
  r.steps = (r.steps ?? []).map(clean).filter(Boolean);
  r.source_kind = sourceKindOfHost(host); // hint for the curator (null = host not in the table → set "source_kind" by hand)
  return r;
}

/** A curator draft for one page. title_ja / title_kana / title_orig / steps / region / category are left empty on purpose: validation stops an unreviewed draft. */
export function draftFromPage(page, meta = {}) {
  const pairs = page.ingredient_pairs ?? page.ingredients.map((l) => ({ name: l, amount: '' }));
  const tier = meta.source_tier ?? 'blog';
  return {
    slug: '', title_orig: '', title_translit: '', title_ja: '', title_kana: '',
    region: '', area: '', region_basis: '', category: '',
    source_kind: page.source_kind, data_status: 'collected', source_url: meta.url ?? '', source_name: meta.source_name ?? '', source_tier: tier,
    source_title: page.title ?? '',
    text_ja: '',
    ingredients: pairs.map((p) => ({ name: p.name, required: true, amount_label: p.amount })),
    steps: [],
    source_digest: { intro: page.description ?? '', step_lines: page.steps, sections: page.sections ?? {}, infobox: page.infobox ?? {}, page_notes: page.notes ?? [] },
    notes_alt: [], needs_review: true, extraction: page.method, image_urls: page.images ?? [],
  };
}
