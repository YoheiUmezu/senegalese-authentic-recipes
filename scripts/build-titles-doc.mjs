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
L.push('- `title_ja` は **「カタカナ読み（日本語の説明）」**。例: 「フムス（ひよこ豆とタヒニのなめらかなペースト）」。ルビ（`<ruby>`）は使わない。');
L.push('- 原語の料理名（`title_orig`、アラビア文字。例: 「حمّص بالطحينة」）は `title_ja` の下に `lang="ar" dir="rtl"` で、ラテン文字の転写（`title_translit`。例: 「ḥummuṣ bi-ṭaḥīna」）はその横に並べて表示する。');
L.push('- 検索は、カタカナ・ひらがな・日本語の説明・アラビア文字（母音記号の有無、أ/ا、ة/ه の揺れを吸収）・ラテン文字（ḥ→h、ʿ は無視）・英語名のどれで入力しても同じ料理・食材に当たる（`web/src/fold.js`）。長音符「ー」は照合では無視する（フムス＝フームス）。');
L.push('- 説明は料理の一般的な内容を短くまとめたもの。具体的な作り方や材料は収集した出典ページの記述に従い、説明と食い違う場合は出典側を優先して表を直す。');
L.push('- ラテン文字の転写は、アラビア語の大学式（ALA-LC に近い簡略形: ḥ ṭ ṣ ʿ と長母音 ā ī ū）。レバノン方言の発音に近い一般表記（hummus, tabbouleh など）は食材の別名・料理名の検索語として別に持つ。', '');
L.push('## 根拠の区分', '');
for (const g of table.groups) L.push(`- **${g.basis}（${g.label}）** — ${g.note}`);
L.push('');
for (const g of table.groups) {
  L.push(`## ${g.label}（${g.basis}・${g.items.length}件）`, '');
  L.push('| slug | 原語（アラビア文字） | 転写 | カタカナ読み | 説明 | 備考 |', '| --- | --- | --- | --- | --- | --- |');
  for (const i of g.items) L.push(`| ${i.slug} | ${i.orig} | ${i.translit} | ${i.kana} | ${i.desc} | ${i.note ?? ''} |`);
  L.push('');
}
fs.writeFileSync(path.join(ROOT, 'docs/titles.md'), L.join('\n'));
console.log('docs/titles.md written');
