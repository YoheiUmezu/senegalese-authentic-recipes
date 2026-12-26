#!/usr/bin/env node
// Regenerates the two tiny synthetic JPEGs used by collector/fixtures (flat colour; no real photo is involved).
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../collector/fixtures/images');
fs.mkdirSync(dir, { recursive: true });
for (const [name, bg] of [['mafe', '#b88a52'], ['yassa', '#d6b24a']]) {
  await sharp({ create: { width: 640, height: 480, channels: 3, background: bg } }).jpeg().toFile(path.join(dir, `${name}.jpg`));
}
console.log('fixture images written');
