#!/usr/bin/env node
// Serves a temp copy of web/dist on 127.0.0.1 (images from a second local origin, see local-dist.mjs), captures review screenshots
// with Playwright, and checks console errors, failed requests, horizontal overflow (375 / 390 / 1280), tap targets, every region
// filter (incl. 全国) and the image fallback chain. Non-zero exit on any problem.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startLocalDist } from './local-dist.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'web/dist');
const OUT = path.join(ROOT, 'screenshots');
fs.mkdirSync(OUT, { recursive: true });
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('web/dist missing — run the web build first'); process.exit(1); }

const site = await startLocalDist(DIST);
const base = site.appUrl;
const browser = await chromium.launch();
const problems = [];
const report = [];

async function overflowCheck(page, label) {
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const bad = [...document.querySelectorAll('body *')].filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > vw + 1 || b.left < -1) && !el.closest('.sr-only') && getComputedStyle(el).position !== 'absolute'; }).slice(0, 5).map((el) => `${el.tagName}.${el.className}`);
    return { scrollW: document.documentElement.scrollWidth, vw, bad };
  });
  const ok = r.scrollW <= r.vw && r.bad.length === 0;
  report.push(`${label}: scrollWidth=${r.scrollW} viewport=${r.vw} overflow=${ok ? 'none' : 'YES ' + r.bad.join(',')}`);
  if (!ok) problems.push(`horizontal overflow at ${label}`);
}

async function tapTargets(page, label) {
  const small = await page.evaluate(() => [...document.querySelectorAll('button, select, input, summary, a')].filter((el) => { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 0 && cs.visibility !== 'hidden' && !el.closest('[inert]') && !el.closest('.skip') && (b.height < 32) && !el.closest('.source'); }).map((el) => `${el.tagName}.${el.className}:${Math.round(el.getBoundingClientRect().height)}`).slice(0, 8));
  report.push(`${label}: interactive elements under 32px tall: ${small.length ? small.join(', ') : 'none'}`);
  if (small.length) problems.push(`small tap targets at ${label}`);
}

async function session(name, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: viewport.width < 700, locale: 'ja-JP' });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(`console.${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => logs.push(`requestfailed: ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400) logs.push(`http ${r.status()}: ${r.url()}`); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-ready="true"]');
  await page.evaluate(() => document.fonts.ready);

  const suffix = `${viewport.width}x${viewport.height}`;
  const shot = (n) => page.screenshot({ path: path.join(OUT, `${name}-${n}-${suffix}.png`) });
  await page.mouse.move(0, 0);

  // 1) list (initial)
  await shot('list');
  await overflowCheck(page, `${name} list`);
  await tapTargets(page, `${name} list`);

  // 2) ingredient reverse lookup: hiragana, katakana and English input paths
  const input = page.locator('#ing-input');
  for (const q of ['ササゲ', '玉ねぎ', 'peanut']) { await input.fill(q); await page.waitForSelector('#ing-list .opt[data-add]'); await input.press('Enter'); }
  await page.waitForTimeout(900);
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('search');
  await overflowCheck(page, `${name} search`);
  await tapTargets(page, `${name} search`);

  // 3) expanded detail of the top result
  const first = page.locator('.card').first();
  const slug = await first.getAttribute('data-slug');
  await first.locator('[data-toggle]').click();
  await page.waitForTimeout(700);
  await page.evaluate((s) => { const el = document.querySelector(`[data-slug="${s}"]`); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 12); }, slug);
  await page.waitForTimeout(150);
  await shot('detail');
  await overflowCheck(page, `${name} detail`);
  report.push(`${name}: expanded recipe = ${slug}`);

  // 4) dish-name search in katakana / hiragana / Wolof / French / English spellings all find チェブジェン
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('#clear-all').click().catch(() => {});
  if (viewport.width < 700) await page.locator('#filters summary').click().catch(() => {});
  for (const q of ['チェブジェン', 'ちぇぶじぇん', 'ceebu jën', 'Thiéboudienne', 'thieboudienne']) {
    await page.locator('#f-name').fill(q);
    await page.waitForTimeout(250);
    const hit = await page.locator('.card[data-slug="ceebu-jen"]').count();
    report.push(`${name}: name search "${q}" → ceebu-jen ${hit ? 'found' : 'MISSING'}`);
    if (!hit) problems.push(`name search "${q}" at ${name}`);
  }
  await page.locator('#f-name').fill('');
  await page.waitForTimeout(250);

  // 5) every region (incl. 全国): card count, leakage, screenshot
  const regions = await page.$$eval('.patch[data-region]:not([data-region=""])', (els) => els.map((e) => e.dataset.region));
  report.push(`${name}: region tabs = ${regions.join(', ')}`);
  for (const k of regions) {
    await page.locator(`.patch[data-region="${k}"]`).click();
    await page.waitForTimeout(450);
    await page.evaluate(() => document.querySelector('.regions').scrollIntoView());
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400);
    if (['casamance-sud', 'national'].includes(k)) await shot(`region-${k}`);
    const n = await page.locator('.card').count();
    const leak = await page.locator(`.card:not([data-region="${k}"])`).count();
    report.push(`${name}: region=${k} cards=${n} other-region=${leak}`);
    if (leak) problems.push(`region filter ${k} leaks at ${name}`);
  }
  for (const k of ['dakar-cap-vert', 'saint-louis-nord', 'casamance-sud', 'sine-saloum-centre', 'est-interieur', 'national']) if (!regions.includes(k)) problems.push(`region tab ${k} missing`);

  // 6) 区分（category）filter: every category option narrows the list to that category only; one screenshot
  await page.locator('.patch[data-region=""]').click().catch(() => {});
  await page.waitForTimeout(300);
  if (viewport.width < 700) await page.locator('#filters[open]').count().then(async (o) => { if (!o) await page.locator('#filters summary').click().catch(() => {}); });
  const courses = await page.$$eval('#f-category option:not([value=""])', (os) => os.map((o) => o.value));
  report.push(`${name}: category options = ${courses.join(', ')}`);
  for (const c of courses) {
    await page.locator('#f-category').selectOption(c);
    await page.waitForTimeout(250);
    const n = await page.locator('.card').count();
    const tags = await page.$$eval('.card .tag--plain', (els) => [...new Set(els.map((e) => e.textContent.trim()))]);
    report.push(`${name}: category=${c} cards=${n} tags=${tags.join('/')}`);
    if (n === 0 || tags.length !== 1) problems.push(`category filter ${c} at ${name}`);
    if (c === 'rice') { await page.evaluate(() => document.querySelector('.toolbar').scrollIntoView()); await page.waitForTimeout(200); await shot('category-rice'); await overflowCheck(page, `${name} category`); }
  }
  await page.locator('#f-category').selectOption('');

  // 7) the dish with the longest title: expanded detail (checks wrapping of long names, chips and the source block)
  const longest = await page.evaluate(async () => { const r = await (await fetch('./data/recipes.json')).json(); return r.sort((a, b) => (b.title_ja + b.title_wo).length - (a.title_ja + a.title_wo).length)[0].slug; });
  await page.locator('#f-name').fill('');
  await page.evaluate((s) => { const q = document.querySelector(`.card[data-slug="${s}"]`); return q; }, longest);
  const card = page.locator(`.card[data-slug="${longest}"]`);
  if (await card.locator('[data-toggle][aria-expanded="false"]').count()) await card.locator('[data-toggle]').click();
  await page.waitForTimeout(600);
  await page.evaluate((s) => { const el = document.querySelector(`[data-slug="${s}"]`); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 12); }, longest);
  await page.waitForTimeout(200);
  await shot('detail-long-title');
  await overflowCheck(page, `${name} long-title detail (${longest})`);
  report.push(`${name}: longest-title recipe = ${longest}`);

  // image fallback chain
  if (name === 'desktop') {
    // fresh context: photos already loaded by the pages above would otherwise come from the browser cache and bypass the route
    const ctx2 = await browser.newContext({ viewport, locale: 'ja-JP' });
    const p2 = await ctx2.newPage();
    await p2.route('**/senegalese/recipes/**', (r) => r.abort());
    await p2.goto(base, { waitUntil: 'networkidle' });
    await p2.waitForSelector('html[data-ready="true"]');
    // images are lazy: bring the first three into view so their (blocked) request fires and the fallback swap happens
    await p2.evaluate(() => document.querySelectorAll('.card__media img')[2]?.scrollIntoView());
    await p2.waitForFunction(() => [...document.querySelectorAll('.card__media img')].slice(0, 3).every((i) => /\/senegalese\/fallbacks\//.test(i.currentSrc)), null, { timeout: 4000 }).catch(() => {});
    const srcs = await p2.evaluate(() => [...document.querySelectorAll('.card__media img')].slice(0, 3).map((i) => i.currentSrc));
    const okFb = srcs.length > 0 && srcs.every((s) => /\/senegalese\/fallbacks\/[a-z-]+\.webp$/.test(s));
    report.push(`fallback check (recipe images blocked): ${okFb ? 'OK ' : 'FAILED '}${srcs.join(', ')}`);
    if (!okFb) problems.push('image fallback chain failed');
    await ctx2.close();
  }
  for (const l of logs.filter((x) => !/senegalese\/recipes\//.test(x))) problems.push(`${name}: ${l}`);
  report.push(`${name}: console/network problems: ${logs.filter((x) => !/senegalese\/recipes\//.test(x)).length}`);
  await ctx.close();
}

try {
  await session('desktop', { width: 1280, height: 800 });
  await session('mobile', { width: 390, height: 844 });
  await session('narrow', { width: 375, height: 760 });
} finally {
  await browser.close();
  await site.close();
}
console.log(report.join('\n'));
console.log(`screenshots → ${path.relative(process.cwd(), OUT)}/ (${fs.readdirSync(OUT).filter((f) => f.endsWith('.png')).join(', ')})`);
if (problems.length) { console.error(`\n✖ ${problems.length} problem(s):\n - ${problems.join('\n - ')}`); process.exit(1); }
console.log('✔ no console errors, no horizontal overflow');
