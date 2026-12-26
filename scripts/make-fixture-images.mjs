#!/usr/bin/env node
// Regenerates the two tiny synthetic JPEGs used by collector/fixtures (flat colour; no real photo is involved).
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../collector/fixtures/images');
fs.mkdirSync(dir, { recursive: true });
for (const [name, bg] of [['hummus', '#d9c7a1'], ['tabbouleh', '#8fa66f']]) {
  await sharp({ create: { width: 640, height: 480, channels: 3, background: bg } }).jpeg().toFile(path.join(dir, `${name}.jpg`));
}
console.log('fixture images written');
