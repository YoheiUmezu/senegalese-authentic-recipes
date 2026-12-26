#!/usr/bin/env node
// Generates docs/titles.md from data/title-readings.json (the basis for every dish-name reading).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const table = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/title-readings.json'), 'utf8'));

const L = [];
L.push('# 料理名の読みと説明の根拠', '');
L.push('このファイルは `node scripts/build-titles-doc.mjs` が `data/title-readings.json` から生成する（手で編集しない）。', '');
L.push('## 表記のルール', '');
L.push('- `title_ja` は **「カタカナ読み（日本語の説明）」**。例: 「チェブジェン（魚と野菜を炊き込んだセネガル風の米料理）」。ルビ（`<ruby>`）は使わない。');
L.push('- 原語の料理名は `title_ja` の下に並べて表示する。ウォロフ語表記（`title_wo`。例: 「Ceebu jën」）は `lang="wo"`、フランス語表記（`title_fr`。例: 「Thiéboudienne」）は `lang="fr"`。ウォロフ語名が確認できない料理は `title_wo` を空にし、フランス語名だけを出す。');
L.push('- `title_aliases` は英語名・綴りの揺れ（例: 「Thieboudienne」「Chicken yassa」）。検索とフィルタの対象で、画面には出さない。');
L.push('- 検索は、カタカナ・ひらがな・日本語の説明・ウォロフ語・フランス語・英語のどれで入力しても同じ料理・食材に当たる（`web/src/fold.js`: 大文字小文字、é/ë/ñ などの分音記号、ŋ→n、スペースと記号を吸収。長音符「ー」は照合では無視する）。');
L.push('- 説明は料理の一般的な内容を短くまとめたもの。具体的な作り方や材料は収集した出典ページの記述に従い、説明と食い違う場合は出典側を優先して表を直す。');
L.push('- ウォロフ語の綴りは、セネガルの公用正書法（CLAD/ISS の表記。ë, ñ, ŋ, x, c を使う）を基本とし、フランス語圏で広く使われる綴り（thiéboudienne, mafé など）は `title_fr` と別名に持つ。', '');
L.push('## 根拠の区分', '');
for (const g of table.groups) L.push(`- **${g.basis}（${g.label}）** — ${g.note}`);
L.push('');
for (const g of table.groups) {
  L.push(`## ${g.label}（${g.basis}・${g.items.length}件）`, '');
  L.push('| slug | ウォロフ語 | フランス語 | 別名 | カタカナ読み | 説明 | 備考 |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const i of g.items) L.push(`| ${i.slug} | ${i.wo ?? ''} | ${i.fr} | ${(i.aliases ?? []).join(' / ')} | ${i.kana} | ${i.desc} | ${i.note ?? ''} |`);
  L.push('');
}
fs.writeFileSync(path.join(ROOT, 'docs/titles.md'), L.join('\n'));
console.log('docs/titles.md written');
