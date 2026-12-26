// Design: palette contrast is computed from the real CSS variables (DESIGN.md quotes these numbers); craft-floor "never" list is grepped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers.mjs';

const css = read('web/src/styles.css');
const vars = Object.fromEntries([...css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(vars[a]), lum(vars[b])].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('text pairs reach WCAG AA (4.5:1)', () => {
  for (const [fg, bg] of [['ink', 'ground'], ['ink', 'surface'], ['ink-2', 'ground'], ['ink-2', 'surface'], ['ink-2', 'surface-2'], ['indigo', 'surface'], ['indigo', 'indigo-wash'], ['indigo-ink', 'indigo-wash'], ['surface', 'indigo-ink'], ['surface', 'indigo'], ['hibiscus', 'surface'], ['hibiscus-ink', 'hibiscus-wash'], ['ink', 'indigo-wash'], ['hibiscus-ink', 'surface']]) {
    assert.ok(ratio(fg, bg) >= 4.5, `${fg} on ${bg}: ${ratio(fg, bg).toFixed(2)}`);
  }
});

test('region tones (non-text marks) reach 3:1 against ground and surface; they are never used as text colour', () => {
  for (const k of Object.keys(vars).filter((x) => x.startsWith('tone-'))) {
    assert.ok(ratio(k, 'ground') >= 3 && ratio(k, 'surface') >= 3, k);
    assert.ok(!new RegExp(`color:\\s*var\\(--${k}\\)`).test(css.replace(/background:[^;]*;/g, '')), `${k} used as text colour`);
  }
  assert.equal(Object.keys(vars).filter((x) => x.startsWith('tone-')).length, 6);
});

test('craft floor: no gradients, glass, one-sided border bars, hard offset shadows; reduced motion honoured; no external fonts', () => {
  assert.ok(!/gradient\(/.test(css));
  assert.ok(!/backdrop-filter/.test(css));
  assert.ok(!/border-(left|right):\s*[2-9]px/.test(css));
  assert.ok(!/box-shadow:\s*-?\d+px\s+-?\d+px\s+0\s/.test(css));
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.ok(!/https?:\/\//.test(css.replace(/\/\*[\s\S]*?\*\//g, '').replaceAll('http://www.w3.org/2000/svg', '')), 'no external URLs in CSS (the SVG namespace of an inline data URI is not a request)');
  const html = read('web/index.html');
  assert.ok(!/fonts\.googleapis|fonts\.gstatic/.test(html + css));
  assert.ok(!/class="kicker"|eyebrow/.test(html));
});

test('world: Senegal palette (sand ground, indigo, hibiscus, laterite), self-hosted Fraunces, woven-strip rule; nothing left of the sister projects', () => {
  for (const k of ['ground', 'indigo', 'hibiscus', 'laterite']) assert.ok(vars[k], k);
  assert.ok(!vars.cedar && !vars.pomegranate, 'sister-project colour names are gone');
  assert.match(css, /font-family: "Fraunces"/);
  assert.match(css, /\.strip i/);
  assert.ok(!/Amiri|\.ar\b|rtl|arcade/i.test(css));
  assert.ok(!/arcade|dir="rtl"|lang="ar"/.test(read('web/index.html') + read('web/src/main.js')));
});
