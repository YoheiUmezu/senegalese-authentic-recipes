# レバノン料理辞典（lebanese-authentic-recipes）

手持ちの食材から、**レバノンの伝統料理**を引く、個人用の PWA 辞典。食材を入れると、手持ちで作れる度合い（一致率）と不足食材が出る。時短・簡単・缶詰の代用・ヴィーガンへの置き換え・フュージョンなどのアレンジ料理は載せない。

- 公開しない運用（Tailscale 内のみ）を前提にしたローカル配信。**現状は第2段階まで完了（採録 45 料理・写真・R2・本番ビルド）。** 収集は VPN（NordVPN キプロス）経由で一回限り行った。
- 設計の下敷きは、同じ構成の別の料理辞典プロジェクト。技術スタックと運用の枠組みを引き継ぎ、データ・文言・デザイン・アイコン・検索（アラビア文字・転写）はレバノン向けに作り直している。

## 状態（第2段階まで完了）

| 項目 | 状態 |
| --- | --- |
| 採録 | **45 料理**（収集 51 ページから 6 件を除外）。選別の基準・除外理由・伝統度は [docs/curation-report.md](docs/curation-report.md) |
| 地域 | 北部（トリポリ）1・全国／由来不特定 44。出典が由来を明記したものだけ地域を付けた |
| 料理の区分 | メゼ 11 / サラダ 4 / キッベ・肉料理 8 / 魚料理 1 / 煮込み 8 / 米・ブルグル 3 / パン 1 / スープ 2 / 伝統菓子 4 / 保存食 3 |
| 出典 | Mama's Lebanese Kitchen（要約・編集。工程は自分の言葉で書き直し、出典リンクを付与）。Wikipedia・Wikibooks は CAPTCHA のため取得できず。利用条件は [docs/sources.md](docs/sources.md) |
| 食材辞書 | 142 食材（うち 96 を料理が参照）。正規名・別名・アラビア語・転写 |
| 料理名 | 80 件の読みと根拠 [docs/titles.md](docs/titles.md) |
| 写真 | Wikimedia Commons の実写 20 料理（CC0/PD/CC BY/CC BY-SA、`image_credit` 付き）。残り 25 料理は区分ごとの共通イラスト。Mama's の写真は使わない |
| R2 | バケット `italian-recipe` の `lebanese/` に 186 点をアップロード済み（削除操作なし） |
| テスト | `npm test`、`npm run pwa:check`、`npm run screenshots` |

水・塩・氷は「任意」として数える（ほぼ誰の台所にもあるため、一致率を歪めない）。盛り付けや付け合わせも任意。詳細は [docs/curation-report.md](docs/curation-report.md)。

## 地域区分

地域と area（郡・町）の対応は **`data/regions.json` の 1 か所だけ**に定義する（コード・UI・テストはこれを読む）。レシピは area を 1 つ持ち、地域はその area から決まる。

| 地域キー | 地域 | area |
| --- | --- | --- |
| `beirut-coast` | ベイルート・海岸部 | ベイルート・ジュベイル（ビブロス）・ジュニエ |
| `mount-lebanon` | レバノン山脈 | マトン・ケセルワン・バアブダ・アレイ・シューフ・ジュベイル郡の山村 |
| `bekaa` | ベカー高原 | ザフレ・バアルベック・ヘルメル・ラシャイヤ・西ベカー |
| `north` | 北部（トリポリ） | トリポリ・ズガルタ・ブシャッリ・クーラ・バトルーン・アッカール |
| `south` | 南部（サイダ・ティール） | サイダ・ティール・ナバティエ・ジェッジーン・ビント・ジュベイル・マルジャユーン |
| `national` | 全国・由来不特定 | （area なし） |

### 境界の判断

行政区分と、料理の語りで使われる地域のずれがある area は、次のように決め、各 area の `note` に理由を残している（`validateRegions` が「境界の area には理由が必須」を検査する）。

- **ジュベイル（ビブロス）** → ベイルート・海岸部。行政上はレバノン山脈県だが、町そのものは地中海沿岸の港町。山あいの村は `jbeil-mountain`（レバノン山脈）に分ける。
- **ジュニエ** → ベイルート・海岸部。ケセルワン郡の海岸の町。後背の山村（ケセルワン）は山脈。
- **ケセルワン** → レバノン山脈。郡の南西端は海岸だが、大半が山地。
- **バアルベック・ヘルメル** → ベカー高原。行政上はバアルベック・ヘルメル県（ベカー県とは別）だが、地理・食文化ともベカー高原。
- **ブシャッリ** → 北部。山岳地帯（杉の森）だが、行政上は北県で、トリポリ後背の北部として語られる。
- **バトルーン** → 北部。海岸の町だが行政上は北県。ジュベイルより北は北部とする。
- **ジェッジーン** → 南部。標高の高い山地の町だが、行政上は南県。

### 「全国」の扱い

由来を特定の地域に絞れない料理、または全国で広く親しまれている料理は `region: national`（全国・由来不特定）とし、**area は持たせない**。根拠が弱いときは全国にする（地域は推測で割り当てない）。各料理は `region_basis`（地域を決めた根拠、または全国扱いの理由）を必ず持ち、詳細表示に出る。

シードでは、出典が由来を明記した 3 料理（サムケ・ハッラ＝北部・トリポリ、スフィーハ・バアルバキーヤ＝ベカー高原・バアルベック、ハラーウェト・エル・ジブン＝北部・トリポリ〈起源には異説あり〉）以外はすべて全国にしている。「〜で人気」程度の弱い記述は採っていない。このため、ベイルート・海岸部、レバノン山脈、南部の根拠付きの料理は、第2段階で本文を確認するまで 0 件。

## 構成

```
collector/   一回限りの収集バッチ（Docker + Playwright + gluetun / NordVPN キプロス）。seeds.txt、fixtures、VPN ゲート
pipeline/    出典 JSON → 真正性フィルタ → 食材の正規化 → 検証 → SQLite → recipes.json / ingredients.json
media/       WebP 変換（代替イラスト→ WebP、写真は出典確認済みのものだけ）、R2 アップローダ
web/         静的 UI（Vite）。食材逆引き、地域・area・区分・出典の種別での絞り込み、PWA
data/        regions.json / categories.json / ingredients.dictionary.json / title-readings.json、source/（テスト用サンプル）、collected/（収集後・Git 管理外）
scripts/     run-all / serve-local / cleanup-docker / check-seeds / apply-titles / pwa-check / screenshots / make-icons
docs/        sources.md（出典と利用条件）、titles.md、seed-status.md、pre-live-checklist.md ほか
tests/       node --test
```

## 使い方

```bash
npm install
npm run all                 # data/collected があればそれを、無ければ data/source のサンプルを使って、パイプライン→メディア→ビルド
bash scripts/serve-local.sh # http://127.0.0.1:8094/ （127.0.0.1 のみ。0.0.0.0 には待ち受けない）
npm test
```

- `data/collected/*.json` があると、そちらが優先される。収集データが有るのにサンプルを配信用の出力へ書き出そうとすると、CLI は拒否する。
- 個別の手順: `npm run pipeline`（検証・DB・JSON 書き出し）、`npm run media`、`npm run web:build`、`npm run pwa:check`、`npm run screenshots`、`npm run seeds:check`。

## データの流れと検証

`data/source/*.json`（または収集後の `data/collected/*.json`）→ 真正性フィルタ → 正規化 → 検証 → SQLite（`build/`）→ `web/public/data/*.json`。

検証で止まる条件: slug の重複、必須項目の欠落、辞書に無い食材（canonical 未登録）、area と地域の不一致、`title_ja` の形式違反、原語名がアラビア文字でない、転写がラテン文字でない、工程に代替・補足が混ざる、写真があるのに `image_credit` が無い、画像キーが `lebanese/` 外、など。書き出しは決定的（キー順固定）で、何度実行しても同じ JSON になる（冪等）。

### 料理名と検索

`title_ja` は **「カタカナ読み（日本語の説明）」**（例: 「フムス（ひよこ豆とタヒニのなめらかなペースト）」）。その下に、アラビア文字の原語（例: 「حمّص بالطحينة」、`lang="ar" dir="rtl"`）とラテン文字の転写（例: 「ḥummuṣ bi-ṭaḥīna」）を出す。ルビは使わない。検索は、カタカナ・ひらがな・日本語の説明・アラビア文字（母音記号の有無、أ/ا、ة/ه の揺れを吸収）・転写（ḥ→h）・英語・フランス語のどれでも、同じ料理・食材に当たる（`web/src/fold.js`）。読みと説明の根拠は [docs/titles.md](docs/titles.md)。

### 真正性フィルタと「伝統度」

**除外**: 時短・簡単・インスタント・電子レンジ・エアフライヤー・缶詰の代用・ヴィーガン／ベジタリアン向けの置き換え・フュージョン・欧米風・低糖質・ダイエット・コピーキャットの類を、日本語・アラビア語・英語／フランス語の 3 系統の語で判定する。出典ページの題名の「vegan」だけでは除外しない（元々肉を使わない伝統料理があるため）。

**誤除外を避ける**: 弱い語は題名にだけ適用し、導入文の「簡単に言えば」や工程の「手軽に」は除外しない。`notes_alt` は走査しない。`tests/filter.test.mjs` が保証する。

**伝統度（1〜5）**: 基本 1 点に、(+1) area が特定できる、(+1) 出典が公的・百科事典・クックブック、(+1) 伝統・由来などの語が出典にある、(+1) 必須食材が 10 種以内、(+1) 成文化された出典がある、(−1) 現代風・モダンなどの語、を加減して 1〜5 に丸める。キュレーターが `authenticity_score` を明示すればそれを優先する。

## 出典と利用条件

[docs/sources.md](docs/sources.md) に、各サイトの利用条件（文章と画像を分けて）と、採用しなかった出典の理由を記録している。要点: Wikipedia / Wikibooks は CC BY-SA 4.0（出典・ライセンス・改変の旨を表示）。Mama's Lebanese Kitchen は利用条件のページが無く、サイトの `llms.txt` の引用可の記載だけが根拠なので、要約と出典リンクにとどめ、**公開する場合は事前に運営者へ確認する**。写真は権利を確認できたものだけ（Wikimedia Commons を優先）を使い、画面に作者・ライセンス・出典 URL（`image_credit`）を出す。

## 収集（第2段階。一回限りのバッチ）

`collector/` の Docker + Playwright を gluetun（NordVPN キプロス、WireGuard/NordLynx）の内側で走らせる。ピアは `collector/fetch-nord-cy-peer.mjs` が公開 API から実行時に取得する（国 ID も公開 API から引く）。

**VPN ゲート（ホスト自身が出口国の外にあるので、国の確認だけでは足りない）**: 各シードへ最初のリクエストを送る前に、次の**両方**を確認し、どちらかが満たされなければ 1 件も取得せずに終了する。

1. 出口の国がキプロス（CY）である（レバノン出口は位置情報データベース間で食い違い通せないため。[docs/vpn-exit.md](docs/vpn-exit.md)）。応答した全エンドポイントが CY で一致することを要求する。
2. 通信がトンネル経由である（出口の公開 IP が、ホスト自身の公開 IP と**異なる**）。

ホストの公開 IP は実行時に環境変数 `HOST_PUBLIC_IP` で渡す（トンネルを張る**前**に取得する）。値はメモリ上で比較するだけで、ファイルにもログにも残さない（ログに出るのは国コードと合否だけ）。`HOST_PUBLIC_IP` が未設定・不正なら、ネットワークに触れる前に中止する。`--skip-vpn` は `--dry-run`（フィクスチャのみ・ネットワークなし）のときだけ許可される。`tests/collector.test.mjs` が、未設定で中止・CY でも IP が同じなら中止・IP がログに出ない、を保証する。

礼儀: robots.txt を守り、禁止・403・429・ログイン壁・CAPTCHA は**回避せず**スキップして理由を `skip-log.jsonl` に残す。証明書エラーは無視しない（`ignoreHTTPSErrors: false`）。CAPTCHA は解かない。取得済み URL は再取得しない。定期クロールはしない。

## 配信・R2

- 配信: `bash scripts/serve-local.sh` は `127.0.0.1:8094` のみ。公開は Tailscale 内に限る（Tailscale Serve :8448 → 127.0.0.1:8094、Funnel は使わない。`tailscale` コマンドはこのリポジトリのスクリプトから実行しない）。
- 画像: R2 バケット `italian-recipe`（共用）の `lebanese/(recipes|ingredients|fallbacks)/` だけ。アップローダは `lebanese/` 以外のキーが 1 つでもあれば全体を拒否し（終了コード 3）、削除操作を持たず、既定は dry-run。`--wrangler` モードを残している。第2段階で 186 点をアップロード済み。
- Docker: プロジェクト名・コンテナ・イメージはすべて `lebanese-recipes`（イメージ `lebanese-recipes-collector:local`）。`scripts/cleanup-docker.sh` はこのプロジェクトのリソースだけを消し、gluetun のイメージや他プロジェクトには触れない。`docker system prune` は使わない。

## デザイン

[PRODUCT.md](PRODUCT.md) / [DESIGN.md](DESIGN.md)。コンセプトは「石灰岩のアーケード」。石灰岩色の地、羊皮紙色の面、杉の緑、ザクロの赤。アラビア文字とラテン文字の分音記号には Amiri（SIL OFL）を自前で配信する。外部フォント・外部画像なし。

## 既知の注意点

- 抽出器は合成ページでしか検証していない。実ページでの確認は第2段階の初回に行う（[docs/pre-live-checklist.md](docs/pre-live-checklist.md)）。
- 料理の約 3 分の 1（約 21 件）は、Wikipedia の説明しか見つからず、手順が無い。手順の出典がそろうまで採用できない。
- 地域の根拠付きは 3 料理だけ（上記）。
- 料理名の読みは、日本語の定着した表記があるもの以外は、ラテン文字の転写からレバノン方言の発音に寄せて採録者が決めた（[docs/titles.md](docs/titles.md)）。
- Mama's Lebanese Kitchen は利用条件のページが無い。私的利用の範囲の判断であり、許諾ではない。
- Impeccable のスキル一式（`.claude/`）はこのリポジトリに取り込んでいない。規則を読んで適用し、[DESIGN.md](DESIGN.md) に記録した。
