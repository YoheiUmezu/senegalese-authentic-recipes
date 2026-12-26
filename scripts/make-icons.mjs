// Generates the PWA icons (web/public/icons/*) from SVG with sharp. Re-run: node scripts/make-icons.mjs
// World: バオバブと夕日 — a sand-coloured baobab (swollen trunk, sparse crown) against a hibiscus-red sun on an indigo sky, standing on laterite earth
// with one row of woven-strip dashes. No lettering (no font dependency). Flat colours only.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web/public/icons');
const INDIGO = '#24366b', SAND = '#f3e6c6', HIBISCUS = '#8c2358', LATERITE = '#b0562c', BARK = '#5a4636', GOLD = '#c19331';

// The scene, drawn in a 512 box. `s` scales it around the centre (maskable icons keep it inside the 80% safe zone).
function scene(s = 1) {
  const t = `translate(256 256) scale(${s}) translate(-256 -256)`;
  const trunk = 'M138 430 C128 384 168 330 208 292 L216 244 L296 244 L304 292 C344 330 384 384 374 430 Z';
  const limbs = ['M226 250 C200 226 160 222 120 236', 'M236 248 C226 212 196 186 164 178', 'M250 246 C248 204 238 176 226 150', 'M262 246 C264 204 274 176 286 150', 'M276 248 C286 212 316 186 348 178', 'M286 250 C312 226 352 222 392 236', 'M164 178 C150 160 146 146 148 130', 'M348 178 C362 160 366 146 364 130'];
  const tufts = [[120, 236], [164, 176], [226, 148], [286, 148], [348, 176], [392, 236], [148, 128], [364, 128]];
  let strip = '';
  for (let x = 26; x < 512; x += 36) strip += `<rect x="${x}" y="456" width="22" height="10" fill="${x % 72 === 26 ? SAND : GOLD}"/>`;
  return `<g transform="${t}">
    <rect x="-256" y="-256" width="1024" height="1024" fill="${INDIGO}"/>
    <circle cx="256" cy="212" r="104" fill="${HIBISCUS}"/>
    <rect x="-256" y="430" width="1024" height="400" fill="${LATERITE}"/>
    <rect x="-256" y="430" width="1024" height="6" fill="${BARK}"/>
    ${strip}
    <g fill="none" stroke="${SAND}" stroke-width="12" stroke-linecap="round">${limbs.map((d) => `<path d="${d}"/>`).join('')}</g>
    <g fill="${SAND}">${tufts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17"/>`).join('')}<path d="${trunk}"/></g>
  </g>`;
}
const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${inner}</svg>`;
const anySvg = wrap(scene(1));
const maskSvg = wrap(`<rect width="512" height="512" fill="${INDIGO}"/>${scene(0.78)}`);
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${INDIGO}"/><circle cx="32" cy="27" r="13" fill="${HIBISCUS}"/><rect y="52" width="64" height="12" fill="${LATERITE}"/><path d="M24 55 C21 50 22 43 27 38 L27 34 L37 34 L37 38 C42 43 43 50 40 55 Z" fill="${SAND}"/><g stroke="${SAND}" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M29 35 C26 31 22 30 18 31"/><path d="M32 34 L32 20"/><path d="M35 35 C38 31 42 30 46 31"/></g><g fill="${SAND}"><circle cx="18" cy="31" r="3"/><circle cx="32" cy="19" r="3"/><circle cx="46" cy="31" r="3"/></g></svg>`;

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
