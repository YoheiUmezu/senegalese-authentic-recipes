// Media: everything under senegalese/, sizes, per-category fallbacks; uploader safety (prefix gate, no delete, dry-run default); photo credit gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, tmpDir, rm, read, readJson } from './helpers.mjs';
import { listMedia, offendingKeys, KEY_RE, KEY_PREFIX, DEFAULT_BUCKET, DEFAULT_PUBLIC_URL, main as uploadMain, needsUpload } from '../media/upload-r2.mjs';

const MEDIA = path.join(ROOT, 'web/public/media');

test('generated media: only under senegalese/, fallbacks for every category, valid keys', () => {
  assert.deepEqual(fs.readdirSync(MEDIA), ['senegalese']);
  const items = listMedia(MEDIA);
  assert.ok(items.length > 100);
  assert.deepEqual(offendingKeys(items), []);
  assert.ok(items.every((i) => KEY_RE.test(i.key)));
  const keys = new Set(items.map((i) => i.key));
  const cats = readJson('data/categories.json');
  for (const k of [...Object.keys(cats.recipe_categories), ...Object.keys(cats.ingredient_categories)]) assert.ok(keys.has(`senegalese/fallbacks/${k}.webp`), `fallback ${k}`);
  assert.ok(keys.has('senegalese/fallbacks/recipe.webp'));
  const dict = readJson('data/ingredients.dictionary.json');
  for (const k of Object.keys(dict)) assert.ok(keys.has(`senegalese/ingredients/${k}.webp`), `ingredient image ${k}`);
});

test('image sizes: dishes 600–800px wide, ingredients 128–256px', async () => {
  const dish = await sharp(path.join(MEDIA, 'senegalese/fallbacks/recipe.webp')).metadata();
  assert.ok(dish.width >= 600 && dish.width <= 800, `recipe fallback ${dish.width}`);
  const ing = await sharp(path.join(MEDIA, `senegalese/ingredients/${Object.keys(readJson('data/ingredients.dictionary.json'))[0]}.webp`)).metadata();
  assert.ok(ing.width >= 128 && ing.width <= 256, `ingredient ${ing.width}`);
  assert.equal(ing.format, 'webp');
});

test('uploader: key regex only accepts senegalese/(recipes|ingredients|fallbacks)/<kebab>.webp', () => {
  assert.equal(KEY_PREFIX, 'senegalese/');
  for (const ok of ['senegalese/recipes/ceebu-jen.webp', 'senegalese/ingredients/peanut.webp', 'senegalese/fallbacks/stew.webp']) assert.match(ok, KEY_RE);
  for (const bad of ['korean/recipes/a.webp', 'chinese/recipes/a.webp', 'italian/x.webp', 'recipes/a.webp', 'senegalese/other/a.webp', 'senegalese/recipes/A.webp', 'senegalese/recipes/a.png', 'senegalese/../x.webp', '/senegalese/recipes/a.webp', 'senegalese/recipes/a/b.webp']) assert.doesNotMatch(bad, KEY_RE, bad);
  assert.deepEqual(offendingKeys([{ key: 'senegalese/recipes/a.webp' }, { key: 'italian/pasta.webp' }]), ['italian/pasta.webp']);
});

test('uploader refuses (exit 3) any media dir containing a key outside senegalese/, even with --live', async () => {
  const d = tmpDir();
  try {
    fs.mkdirSync(path.join(d, 'senegalese/recipes'), { recursive: true }); fs.mkdirSync(path.join(d, 'italian/recipes'), { recursive: true });
    fs.writeFileSync(path.join(d, 'senegalese/recipes/ok.webp'), 'x'); fs.writeFileSync(path.join(d, 'italian/recipes/no.webp'), 'x');
    const logs = [];
    assert.equal(await uploadMain(['--dir', d], {}, (m) => logs.push(m)), 3);
    assert.equal(await uploadMain(['--dir', d, '--live'], { R2_ACCOUNT_ID: 'a', R2_ACCESS_KEY_ID: 'b', R2_SECRET_ACCESS_KEY: 'c', R2_BUCKET: 'italian-recipe' }, (m) => logs.push(m)), 3);
    assert.ok(logs.join('\n').includes('REFUSED'));
  } finally { rm(d); }
});

test('uploader defaults to dry-run (no env needed, no network) and --live without credentials is refused', async () => {
  const logs = [];
  assert.equal(await uploadMain([], {}, (m) => logs.push(m)), 0);
  const out = logs.join('\n');
  assert.match(out, /DRY RUN \(no network calls\)/);
  assert.ok(out.includes(DEFAULT_BUCKET) && out.includes(DEFAULT_PUBLIC_URL));
  assert.equal(DEFAULT_BUCKET, 'italian-recipe');
  assert.equal(DEFAULT_PUBLIC_URL, 'https://pub-620dfbea37484e3db86c6b716f7f07d8.r2.dev');
  assert.equal(await uploadMain(['--live'], {}, () => {}), 2);
});

test('uploader source: no delete operation, wrangler mode keeps --bucket, only put/head commands', () => {
  const src = read('media/upload-r2.mjs');
  assert.ok(!/delete/i.test(src), 'no delete anywhere');
  assert.ok(!/DeleteObject|object\s+delete|rmObject/i.test(src));
  assert.match(src, /--wrangler/); assert.match(src, /--bucket|'--bucket'|bucket/);
  assert.match(src, /italian-recipe/);
});

test('needsUpload skips identical objects', () => {
  const item = { sha256: 'abc', size: 3 };
  assert.equal(needsUpload(item, null), 'new');
  assert.equal(needsUpload(item, { metadata: { sha256: 'abc' } }), null);
  assert.equal(needsUpload(item, { metadata: { sha256: 'zzz' } }), 'changed');
});

test('photo policy: a recipe with a photo must carry image_credit (media/generate refuses otherwise); no photo is committed', () => {
  const gen = read('media/generate.mjs');
  assert.match(gen, /photosWithoutCredit/);
  assert.match(gen, /image_credit/);
  const photosDir = path.join(MEDIA, 'senegalese/recipes');
  const photos = fs.existsSync(photosDir) ? fs.readdirSync(photosDir) : [];
  const recipes = readJson('web/public/data/recipes.json');
  for (const f of photos) {
    const r = recipes.find((x) => `${x.slug}.webp` === f);
    assert.ok(r && r.image_credit, `${f} has a photo but no image_credit`);
  }
});

test('recipes.json image keys all start with senegalese/', () => {
  for (const r of readJson('web/public/data/recipes.json')) assert.ok(r.image_key.startsWith('senegalese/'), r.slug);
  for (const i of Object.values(readJson('web/public/data/ingredients.json'))) assert.ok(i.image_key.startsWith('senegalese/'));
});
