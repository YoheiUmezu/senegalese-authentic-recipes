// Non-photographic placeholder art for セネガル料理辞典: authored SVG rendered by sharp (WebP).
// World: 織り帯 — stacked bands of hand-woven strip cloth in the dye / earth tones, with a small paper label carrying the name.
// NOT photographs: real, re-usable photos from media/originals replace these when supplied.
// Fonts are system fonts (Hiragino Mincho / Sans on macOS); the look therefore depends on the machine that renders them.
export const PALETTE = {
  stone: '#efe3cc', parchment: '#faf3e2', parchmentDeep: '#e3d3ae', ink: '#2b2118', inkSoft: '#5d4b39', rule: '#d8c6a3', mortar: '#d8c6a3',
  indigo: '#24366b', indigoDeep: '#172450', atlantic: '#1f4e79', laterite: '#b0562c', gold: '#946a1a', forest: '#3d6b44', hibiscus: '#8c2358', bark: '#5a4636', slate: '#70695c',
};
const SERIF = "'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP','Noto Serif JP',serif";
const SANS = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans CJK JP','Yu Gothic',sans-serif";

export const REGION_TONE = {
  'dakar-cap-vert': PALETTE.atlantic, 'saint-louis-nord': PALETTE.laterite, 'casamance-sud': PALETTE.forest, 'sine-saloum-centre': PALETTE.gold, 'est-interieur': PALETTE.bark, national: PALETTE.slate,
};
export const CATEGORY_TONE = {
  // ingredient categories
  vegetable: PALETTE.forest, herb: PALETTE.forest, legume: PALETTE.gold, grain: PALETTE.gold, bread: PALETTE.laterite, meat: PALETTE.hibiscus, seafood: PALETTE.atlantic,
  dairy: PALETTE.slate, 'fruit-nut': PALETTE.hibiscus, spice: PALETTE.laterite, condiment: PALETTE.bark, sweet: PALETTE.hibiscus, preserved: PALETTE.indigo,
  // dish categories
  rice: PALETTE.laterite, stew: PALETTE.laterite, fish: PALETTE.atlantic, 'meat-poultry': PALETTE.hibiscus, 'legume-veg': PALETTE.forest, porridge: PALETTE.gold, 'fried-snack': PALETTE.bark,
  'sweets-drinks': PALETTE.hibiscus,
  recipe: PALETTE.indigo,
};
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Deterministic PRNG from a string (mulberry32 over an FNV-1a hash). */
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * The strip field: sand ground and a stack of woven bands (手織りの細い帯 — each band a different height, filled in one of the tones with small
 * cuts like the joins of a strip-woven cloth), ending in a darker foot band. Deterministic per seed.
 */
export function stripField({ w, h, seed, tones, opacityMin = 0.72 }) {
  const r = rng(`${seed}:s`);
  const foot = h * 0.16;
  const top = h - foot;
  let y = 0;
  let body = '';
  let i = 0;
  while (y < top - 8) {
    const bh = Math.min(top - y, Math.max(10, h * (0.07 + r() * 0.1)));
    const fill = tones[(i + Math.floor(r() * tones.length)) % tones.length];
    const op = (opacityMin + r() * (1 - opacityMin)).toFixed(2);
    body += `<rect x="0" y="${y.toFixed(1)}" width="${w}" height="${(bh - 2).toFixed(1)}" fill="${fill}" fill-opacity="${op}"/>`;
    const step = Math.max(14, w * (0.03 + r() * 0.03));
    for (let x = r() * step; x < w; x += step) body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, w * 0.006).toFixed(1)}" height="${(bh - 2).toFixed(1)}" fill="${PALETTE.stone}"/>`;
    y += bh;
    i++;
  }
  return `<rect width="${w}" height="${h}" fill="${PALETTE.stone}"/>${body}<rect y="${top.toFixed(1)}" width="${w}" height="${foot.toFixed(1)}" fill="${PALETTE.parchmentDeep}"/><rect y="${top.toFixed(1)}" width="${w}" height="3" fill="${PALETTE.bark}"/>`;
}

const mix = (tone) => [tone, PALETTE.indigo, tone, PALETTE.parchmentDeep, PALETTE.gold];
// the parchment label: a plain rectangle with a ruled top edge
const label = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.parchment}"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="${PALETTE.ink}"/><rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" fill="none" stroke="${PALETTE.ink}" stroke-opacity=".3"/>`;
function fit(text, maxChars, base) { const n = [...text].length; return n <= maxChars ? base : Math.max(base * 0.5, base * (maxChars / n)); }

/** 720×540 recipe placeholder: woven bands in the region tone and a label with the katakana name, the French name and the region. */
export function recipeSvg({ title_kana, title_fr, region, regionLabel }, w = 720, h = 540) {
  const tone = REGION_TONE[region] ?? PALETTE.indigo;
  const name = title_kana ?? '';
  const fs = fit(name, 9, 46);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
${stripField({ w, h, seed: name, tones: mix(tone) })}
${label(36, h - 190, w * 0.66, 150)}
<text x="58" y="${h - 126}" font-family="${SERIF}" font-weight="700" font-size="${fs}" fill="${PALETTE.ink}">${esc(name)}</text>
<text x="58" y="${h - 92}" font-family="${SANS}" font-size="20" fill="${PALETTE.inkSoft}">${esc(title_fr ?? '')}</text>
<text x="58" y="${h - 60}" font-family="${SANS}" font-size="18" letter-spacing="2" fill="${PALETTE.inkSoft}">${esc(regionLabel ?? '')}</text>
</svg>`;
}

/** 192×192 ingredient thumbnail: woven bands in the category tone, a label with the Japanese name and its French name. */
export function ingredientSvg({ label_ja, label_fr, category, canonical }, size = 192) {
  const tone = CATEGORY_TONE[category] ?? PALETTE.indigo;
  const fs = fit(label_ja, 4, 32);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
${stripField({ w: size, h: size, seed: canonical ?? label_ja, tones: mix(tone) })}
${label(12, size - 94, size - 24, 80)}
<text x="${size / 2}" y="${size - 54}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${fs}" fill="${PALETTE.ink}">${esc(label_ja)}</text>
<text x="${size / 2}" y="${size - 28}" text-anchor="middle" font-family="${SANS}" font-size="12" fill="${PALETTE.inkSoft}">${esc(label_fr ?? '')}</text>
</svg>`;
}

/** Category fallback (ingredient category, dish category, or the generic card). */
export function fallbackSvg({ key, label: text, kind }, w, h) {
  const tone = CATEGORY_TONE[key] ?? PALETTE.indigo;
  const big = kind !== 'ingredient';
  const fs = big ? fit(text, 10, 30) : fit(text, 6, 17);
  const ph = big ? 96 : 52;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
${stripField({ w, h, seed: `fb-${key}`, tones: mix(tone) })}
${label(big ? 36 : 12, h - ph - (big ? 56 : 28), w - (big ? 72 : 24), ph)}
<text x="${w / 2}" y="${h - (big ? 56 + ph / 2 - 10 : 28 + ph / 2 - 6)}" text-anchor="middle" font-family="${SANS}" font-weight="600" font-size="${fs}" fill="${PALETTE.ink}">${esc(text)}</text>
</svg>`;
}
