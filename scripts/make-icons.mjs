// Generates the PWA icons (web/public/icons/*) from SVG with sharp. Re-run: node scripts/make-icons.mjs
// World: 石の壁のアーチと割ったザクロ — a limestone ashlar wall, a round-headed opening in cedar green, and one halved pomegranate (rind, pale
// membrane, six chambers of seeds) framed in it. No lettering (no font dependency).
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web/public/icons');
const CEDAR = '#2a5236', CEDAR_DEEP = '#1f3f29', STONE = '#e6dfcd', STONE_DARK = '#d3c9b0', PARCH = '#f6f1e3', INK = '#26211b', POM = '#a62d3e', POM_DARK = '#7d1f2d';

// A halved pomegranate centred at (cx, cy): rind, membrane, six wedge-shaped chambers filled with seeds.
function pomegranate(cx, cy, r) {
  const parts = [`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${POM_DARK}"/>`, `<circle cx="${cx}" cy="${cy}" r="${r * 0.9}" fill="${PARCH}"/>`];
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + Math.PI / 6; // chamber centre angle
    for (const [d, n] of [[0.28, 1], [0.5, 2], [0.7, 3]]) {
      for (let j = 0; j < n; j++) {
        const spread = n === 1 ? 0 : (j - (n - 1) / 2) * 0.2;
        const x = cx + Math.cos(a + spread) * r * d, y = cy + Math.sin(a + spread) * r * d;
        parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.095).toFixed(1)}" fill="${POM}"/>`);
      }
    }
    const e = a + Math.PI / 6; // membrane between chambers
    parts.push(`<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(e) * r * 0.9).toFixed(1)}" y2="${(cy + Math.sin(e) * r * 0.9).toFixed(1)}" stroke="${STONE_DARK}" stroke-width="${(r * 0.04).toFixed(1)}"/>`);
  }
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.06}" fill="${STONE_DARK}"/>`);
  return parts.join('');
}

// The scene, drawn in a 512 box. `s` scales it around the centre (maskable icons keep it inside the 80% safe zone).
function scene(s = 1) {
  const t = `translate(256 256) scale(${s}) translate(-256 -256)`;
  let wall = '';
  const rowH = 64;
  for (let row = 0; row < 9; row++) {
    const y = row * rowH - 32;
    wall += `<line x1="0" y1="${y}" x2="512" y2="${y}" stroke="${STONE_DARK}" stroke-width="4"/>`;
    for (let x = row % 2 ? -64 : 0; x < 512; x += 128) wall += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + rowH}" stroke="${STONE_DARK}" stroke-width="4"/>`;
  }
  const arch = 'M146 470 V228 A110 110 0 0 1 366 228 V470 Z';
  const lintel = 'M126 470 V228 A130 130 0 0 1 386 228 V470 Z';
  return `<g transform="${t}">
    <rect x="-256" y="-256" width="1024" height="1024" fill="${STONE}"/>${wall}
    <path d="${lintel}" fill="${STONE_DARK}"/>
    <path d="${arch}" fill="${CEDAR}"/>
    <path d="M146 470 V228 A110 110 0 0 1 366 228 V470" fill="none" stroke="${CEDAR_DEEP}" stroke-width="10"/>
    ${pomegranate(256, 306, 100)}
  </g>`;
}
const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${inner}</svg>`;
const anySvg = wrap(scene(1));
const maskSvg = wrap(`<rect width="512" height="512" fill="${STONE}"/>${scene(0.78)}`);
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${STONE}"/><path d="M12 64 V30 A20 20 0 0 1 52 30 V64 Z" fill="${CEDAR}"/><circle cx="32" cy="42" r="11" fill="${POM_DARK}"/><circle cx="32" cy="42" r="9.6" fill="${PARCH}"/><circle cx="28.5" cy="38" r="2.2" fill="${POM}"/><circle cx="35.5" cy="38" r="2.2" fill="${POM}"/><circle cx="32" cy="45" r="2.2" fill="${POM}"/></svg>`;

const png = (svg, size, file) => sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(path.join(OUT, file));
fs.mkdirSync(OUT, { recursive: true });
await Promise.all([
  png(anySvg, 192, 'icon-192.png'), png(anySvg, 512, 'icon-512.png'),
  png(maskSvg, 192, 'maskable-192.png'), png(maskSvg, 512, 'maskable-512.png'),
  png(anySvg, 180, 'apple-touch-icon.png'),
  png(faviconSvg, 32, 'favicon-32.png'),
]);
fs.writeFileSync(path.join(OUT, 'favicon.svg'), faviconSvg);
console.log('icons written to', OUT);
