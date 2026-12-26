// Non-photographic placeholder art for レバノン料理辞典: authored SVG rendered by sharp (WebP).
// World: 石のアーケード — a row of round arches cut into limestone, each arch filled with a dye / glaze tone, resting on a masonry course, with a small
// parchment label carrying the name. NOT photographs: real, re-usable photos from media/originals replace these when supplied.
// Fonts are system fonts (Hiragino Mincho / Sans on macOS); the look therefore depends on the machine that renders them.
export const PALETTE = {
  stone: '#e9e3d4', parchment: '#f6f1e3', parchmentDeep: '#e4dcc8', ink: '#25201a', inkSoft: '#5b5348', rule: '#cbc1ab', mortar: '#d3c9b2',
  cedar: '#2f5a3a', cedarDeep: '#1f3f29', sea: '#2b6179', wheat: '#8c6b1f', olive: '#5c6a2b', terracotta: '#b4552f', pomegranate: '#9e2a3a', sumac: '#7d2230', slate: '#5f5b52',
};
const SERIF = "'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP','Noto Serif JP',serif";
const SANS = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans CJK JP','Yu Gothic',sans-serif";

export const REGION_TONE = {
  'beirut-coast': PALETTE.sea, 'mount-lebanon': PALETTE.cedar, bekaa: PALETTE.wheat, north: PALETTE.terracotta, south: PALETTE.pomegranate, national: PALETTE.slate,
};
export const CATEGORY_TONE = {
  // ingredient categories
  vegetable: PALETTE.cedar, herb: PALETTE.olive, legume: PALETTE.wheat, grain: PALETTE.wheat, bread: PALETTE.terracotta, meat: PALETTE.sumac, seafood: PALETTE.sea,
  dairy: PALETTE.slate, 'fruit-nut': PALETTE.pomegranate, spice: PALETTE.terracotta, condiment: PALETTE.olive, sweet: PALETTE.pomegranate, preserved: PALETTE.cedarDeep,
  // dish categories
  meze: PALETTE.terracotta, salad: PALETTE.olive, 'kibbeh-meat': PALETTE.sumac, fish: PALETTE.sea, stew: PALETTE.terracotta, 'rice-bulgur': PALETTE.wheat, flatbread: PALETTE.wheat,
  soup: PALETTE.cedar, sweets: PALETTE.pomegranate, preserve: PALETTE.slate,
  recipe: PALETTE.cedar,
};
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Deterministic PRNG from a string (mulberry32 over an FNV-1a hash). */
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Split `total` into `count` arch bays of unequal width (deterministic). Returns [{x, w}]. */
export function archLayout(total, count, seed) {
  const r = rng(seed);
  const raw = Array.from({ length: count }, () => 0.75 + r() * 0.8);
  const sum = raw.reduce((a, b) => a + b, 0);
  let x = 0;
  return raw.map((v) => { const w = (v / sum) * total; const s = { x, w }; x += w; return s; });
}

/** The arcade: limestone ground, a row of round-headed arches in the given tones (varying height and opacity), and a masonry course along the foot. */
export function arcadeField({ w, h, count, seed, tones, opacityMin = 0.72 }) {
  const r = rng(`${seed}:c`);
  const bays = archLayout(w, count, seed);
  const base = h * 0.84; // top of the masonry course
  const gap = Math.max(3, w * 0.008);
  const body = bays.map((s, i) => {
    const fill = tones[(i + Math.floor(r() * tones.length)) % tones.length];
    const op = (opacityMin + r() * (1 - opacityMin)).toFixed(2);
    const x0 = s.x + gap / 2, x1 = s.x + s.w - gap / 2, rad = (x1 - x0) / 2;
    const top = h * (0.1 + r() * 0.16) + rad; // springline: the arch crown sits between 10% and 26% of the height
    return `<path d="M${x0.toFixed(1)} ${base.toFixed(1)} V ${top.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${top.toFixed(1)} V ${base.toFixed(1)} Z" fill="${fill}" fill-opacity="${op}"/>`;
  }).join('');
  // masonry course: two rows of ashlar blocks with staggered joints
  const rowH = (h - base) / 2;
  let joints = '';
  for (let row = 0; row < 2; row++) {
    const y = base + row * rowH;
    const bw = Math.max(26, w / 9);
    for (let x = row % 2 ? -bw / 2 : 0; x < w; x += bw) joints += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + rowH).toFixed(1)}" stroke="${PALETTE.mortar}" stroke-width="1.5"/>`;
    joints += `<line x1="0" y1="${y.toFixed(1)}" x2="${w}" y2="${y.toFixed(1)}" stroke="${PALETTE.mortar}" stroke-width="1.5"/>`;
  }
  return `<rect width="${w}" height="${h}" fill="${PALETTE.stone}"/>${body}<rect y="${base.toFixed(1)}" width="${w}" height="${(h - base).toFixed(1)}" fill="${PALETTE.parchmentDeep}"/>${joints}`;
}

const mix = (tone) => [tone, PALETTE.slate, tone, PALETTE.parchmentDeep, PALETTE.stone];
// the parchment label: a plain rectangle with a ruled top edge
const label = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.parchment}"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="${PALETTE.ink}"/><rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" fill="none" stroke="${PALETTE.ink}" stroke-opacity=".3"/>`;
function fit(text, maxChars, base) { const n = [...text].length; return n <= maxChars ? base : Math.max(base * 0.5, base * (maxChars / n)); }

/** 720×540 recipe placeholder: arches in the region's tone and a label with the katakana name, the Latin transcription and the region. */
export function recipeSvg({ title_kana, title_translit, region, regionLabel }, w = 720, h = 540) {
  const tone = REGION_TONE[region] ?? PALETTE.cedar;
  const name = title_kana ?? '';
  const fs = fit(name, 9, 46);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
${arcadeField({ w, h, count: 6, seed: name, tones: mix(tone) })}
${label(36, h - 190, w * 0.66, 150)}
<text x="58" y="${h - 126}" font-family="${SERIF}" font-weight="700" font-size="${fs}" fill="${PALETTE.ink}">${esc(name)}</text>
<text x="58" y="${h - 92}" font-family="${SANS}" font-size="20" fill="${PALETTE.inkSoft}">${esc(title_translit ?? '')}</text>
<text x="58" y="${h - 60}" font-family="${SANS}" font-size="18" letter-spacing="2" fill="${PALETTE.inkSoft}">${esc(regionLabel ?? '')}</text>
</svg>`;
}

/** 192×192 ingredient thumbnail: arches in the category's tone, a label with the Japanese name and its Latin transcription. */
export function ingredientSvg({ label_ja, translit, category, canonical }, size = 192) {
  const tone = CATEGORY_TONE[category] ?? PALETTE.cedar;
  const fs = fit(label_ja, 4, 32);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
${arcadeField({ w: size, h: size, count: 4, seed: canonical ?? label_ja, tones: mix(tone) })}
${label(12, size - 94, size - 24, 80)}
<text x="${size / 2}" y="${size - 54}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${fs}" fill="${PALETTE.ink}">${esc(label_ja)}</text>
<text x="${size / 2}" y="${size - 28}" text-anchor="middle" font-family="${SANS}" font-size="12" fill="${PALETTE.inkSoft}">${esc(translit ?? '')}</text>
</svg>`;
}

/** Category fallback (ingredient category, dish category, or the generic card). */
export function fallbackSvg({ key, label: text, kind }, w, h) {
  const tone = CATEGORY_TONE[key] ?? PALETTE.cedar;
  const big = kind !== 'ingredient';
  const fs = big ? fit(text, 10, 30) : fit(text, 6, 17);
  const ph = big ? 96 : 52;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
${arcadeField({ w, h, count: big ? 7 : 4, seed: `fb-${key}`, tones: mix(tone) })}
${label(big ? 36 : 12, h - ph - (big ? 56 : 28), w - (big ? 72 : 24), ph)}
<text x="${w / 2}" y="${h - (big ? 56 + ph / 2 - 10 : 28 + ph / 2 - 6)}" text-anchor="middle" font-family="${SANS}" font-weight="600" font-size="${fs}" fill="${PALETTE.ink}">${esc(text)}</text>
</svg>`;
}
