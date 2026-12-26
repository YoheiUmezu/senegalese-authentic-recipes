# セネガル料理辞典（senegalese-authentic-recipes）

手持ちの食材から、**セネガルの伝統料理**を引く、個人用の PWA 辞典。食材を入れると、手持ちで作れる度合い（一致率）と不足食材が出る。時短・簡単・缶詰の代用・ヴィーガンへの置き換え・フュージョンなどのアレンジ料理は載せない。

- 公開しない運用（Tailscale 内のみ）を前提にしたローカル配信。**現状は第2段階まで完了（52 料理を採録、画像は R2 に配置済み）。** 収集は一回限りで実施済み（[docs/vpn-exit.md](docs/vpn-exit.md)）。採録の結果は [docs/curation-report.md](docs/curation-report.md)。水・塩は必須材料に数えない（任意）。実写真は 12 料理だけで、残りは区分別のフォールバック画像。
- 設計の下敷きは、同じ構成の別の料理辞典プロジェクト。技術スタックと運用の枠組みを引き継ぎ、データ・文言・デザイン・アイコン・検索（ウォロフ語・フランス語の分音記号）はセネガル向けに作り直している。

## 状態（第1段階）

| 項目 | 状態 |
| --- | --- |
| シード | **71 料理 / 103 URL**（Wikipedia 22 URL＝約 2 割、残りは Wikipedia 以外 11 出典中 10）。区分・出典の内訳は [docs/seed-status.md](docs/seed-status.md) |
| 出典と利用条件 | 実際に読んだ利用条件を [docs/sources.md](docs/sources.md) に記録（文章と画像を分けて） |
| 食材辞書 | 85 食材（正規名・日本語・フランス語・ウォロフ語・別名） |
| 料理名 | 71 件の読みと根拠 [docs/titles.md](docs/titles.md) |
| 写真 | 第1段階では取り込まない。再利用できる Wikimedia Commons の候補を [docs/photo-candidates.md](docs/photo-candidates.md) に整理 |
| 画面に出るデータ | `data/collected/` が無い間は、テスト用の自作サンプル（10 料理）で動き、画面に「サンプル」の表示を出す。収集後は収集データだけを配信する |
| R2 | バケット `italian-recipe` の `senegalese/` のみ。第1段階では実行しない |
| テスト | `npm test`、`npm run pwa:check`、`npm run screenshots` |

水・塩は「任意」として数える（ほぼ誰の台所にもあるため、一致率を歪めない）。盛り付けや付け合わせも任意。固形ブイヨン（マギーなど）は工程とは別枠（`notes_alt`）に書き、料理を除外する理由にはしない（[docs/curation-criteria.md](docs/curation-criteria.md)）。

## 地域区分

地域と area の対応は **`data/regions.json` の 1 か所だけ**に定義する（コード・UI・テストはこれを読む）。レシピは area を 1 つ持ち、地域はその area から決まる。表示順は `order` 配列。

| 地域キー | 地域 | area |
| --- | --- | --- |
| `dakar-cap-vert` | ダカール・キャップヴェール | ダカール・リュフィスク・ゴレ島 |
| `saint-louis-nord` | サン＝ルイ・北部 | サン＝ルイ・ルーガ・ポドール・マタム |
| `casamance-sud` | カザマンス・南部 | ジガンショール・ウッスイ・コルダ・セジウ |
| `sine-saloum-centre` | シヌ・サルーム・中部 | カオラック・ファティック・ジョアル＝ファディウト・ティエス・トゥーバ |
| `est-interieur` | 東部・内陸部 | タンバクンダ・ケドゥグ |
| `national` | 全国・由来不特定 | （area なし） |

### 境界の判断

行政区分と、料理の語りで使われる地域のずれがある area は、次のように決め、各 area の `note` に理由を残している（`validateRegions` が「境界の area には理由が必須」を検査する）。

- **マタム** → サン＝ルイ・北部。行政上は東寄りの州だが、セネガル川の谷（フータ・トロ）のプル人の食文化として北部の語りに入る。
- **ジョアル＝ファディウト** → シヌ・サルーム・中部。行政上はティエス州の海岸だが、セレール人の町で、料理の語りはシヌ（セレール）に結びつく。
- **ティエス** → シヌ・サルーム・中部。ダカールに隣接するが、キャップヴェール半島の外にあり、ウォロフ人のカヨール地方・ピーナッツ盆地の一部として語られる。
- **トゥーバ** → シヌ・サルーム・中部。行政上はジュルベル州。ピーナッツ盆地の内陸にあり、ムリッド教団の聖地。ダカールとも東部とも離れているため中部に置く。

### 「全国」の扱い

由来を特定の地域に絞れない料理、または全国で広く親しまれている料理は `region: national`（全国・由来不特定）とし、**area は持たせない**。根拠が弱いときは全国にする（地域は推測で割り当てない）。各料理は `region_basis`（地域を決めた根拠、または全国扱いの理由）を必ず持ち、詳細表示に出る。

シードでは、出典が由来を明記した料理だけに地域を付けている（14 料理）。ダカール・キャップヴェールは、出典が由来として明記した料理が 1 つも無く、シードでは 0 件（テスト用サンプルにだけ有る）。

## 構成

```
collector/   一回限りの収集バッチ（Docker + Playwright + gluetun / NordVPN セネガル）。seeds.txt、fixtures、VPN ゲート
pipeline/    出典 JSON → 真正性フィルタ → 食材の正規化 → 検証 → SQLite → recipes.json / ingredients.json
media/       WebP 変換（代替イラスト→ WebP、写真は出典確認済みのものだけ）、R2 アップローダ
web/         静的 UI（Vite）。食材逆引き、地域・area・区分・出典の種別での絞り込み、PWA
data/        regions.json / categories.json / ingredients.dictionary.json / title-readings.json、source/（テスト用サンプル）、collected/（収集後・Git 管理外）
scripts/     run-all / serve-local / cleanup-docker / check-seeds / apply-titles / pwa-check / screenshots / make-icons
docs/        sources.md（出典と利用条件）、titles.md、seed-status.md、curation-criteria.md、pre-live-checklist.md ほか
tests/       node --test
```

## 使い方

```bash
npm install
npm run all                 # data/collected があればそれを、無ければ data/source のサンプルを使って、パイプライン→メディア→テスト→ビルド
bash scripts/serve-local.sh # http://127.0.0.1:8095/ （127.0.0.1 のみ。0.0.0.0 には待ち受けない）
npm test
```

- `data/collected/*.json` があると、そちらが優先される。収集データが有るのにサンプルを配信用の出力へ書き出そうとすると、CLI は拒否する。
- 個別の手順: `npm run pipeline`（検証・DB・JSON 書き出し）、`npm run media`、`npm run web:build`、`npm run pwa:check`、`npm run screenshots`、`npm run seeds:check`。

## データの流れと検証

`data/source/*.json`（または収集後の `data/collected/*.json`）→ 真正性フィルタ → 正規化 → 検証 → SQLite（`build/`）→ `web/public/data/*.json`。

検証で止まる条件: slug の重複、必須項目の欠落、辞書に無い食材（canonical 未登録）、area と地域の不一致、`title_ja` の形式違反、ウォロフ語名・フランス語名がラテン文字でない（ウォロフ語名は空でもよい）、工程に代替・補足が混ざる、写真があるのに `image_credit` が無い、画像キーが `senegalese/` 外、など。書き出しは決定的（キー順固定）で、何度実行しても同じ JSON になる（冪等）。

### 料理名と検索

`title_ja` は **「カタカナ読み（日本語の説明）」**（例: 「チェブジェン（魚と野菜を炊き込んだセネガル風の米料理）」）。その下に、ウォロフ語（例: 「Ceebu jën」、`lang="wo"`）とフランス語（例: 「Thiéboudienne」、`lang="fr"`）の原語名を出す。ルビは使わない。英語名・綴りの揺れは `title_aliases` に持ち、検索の対象にする。検索は、カタカナ・ひらがな・日本語の説明・ウォロフ語・フランス語・英語のどれでも、同じ料理・食材に当たる（`web/src/fold.js`: 大文字小文字、é/ë/ñ などの分音記号、ŋ→n、スペースや記号を吸収）。読みと説明の根拠は [docs/titles.md](docs/titles.md)。

### 真正性フィルタと「伝統度」

**除外**: 時短・簡単・インスタント・電子レンジ・エアフライヤー・缶詰の代用・ヴィーガン／ベジタリアン向けの置き換え・フュージョン・欧米風・低糖質・ダイエット・コピーキャットの類を、日本語・フランス語・英語の 3 系統の語で判定する。出典ページの題名の「vegan」だけでは除外しない。

**誤除外を避ける**: 弱い語は題名にだけ適用し、導入文の「簡単に言えば」や工程の「手軽に」は除外しない。固形ブイヨンを使う現代の家庭料理は、伝統の工程を説明していれば除外しない（「固形ブイヨンで時短」を題名・導入に掲げたものと、〜の素・ミックス・キットは除外）。`notes_alt` は走査しない。`tests/filter.test.mjs` が保証する。判断基準は [docs/curation-criteria.md](docs/curation-criteria.md)。

**伝統度（1〜5）**: 基本 1 点に、(+1) area が特定できる、(+1) 出典が公的・百科事典・クックブック、(+1) 伝統・由来などの語が出典にある、(+1) 必須食材が 10 種以内、(+1) 成文化された出典がある、(−1) 現代風・モダンなどの語、を加減して 1〜5 に丸める。キュレーターが `authenticity_score` を明示すればそれを優先する。

## 出典と利用条件

[docs/sources.md](docs/sources.md) に、各サイトの利用条件（文章と画像を分けて）と、採用しなかった出典の理由を記録している。要点: 公的・文化観光機関（セネガル観光局 ASPT、UNESCO、FAO）と、セネガル・西アフリカ料理の情報サイト、Wikipedia。**どの出典も文章は転載せず、自分の言葉の要約と出典リンクにとどめる。写真は出典サイトのものを使わず**、再利用できるもの（CC0・PD・CC BY・CC BY-SA）の Wikimedia Commons を、料理が確実に同じものについてだけ使い、画面に作者・ライセンス・出典 URL（`image_credit`）を出す。公開する場合は、各サイトの条件を再確認する。

## 収集（第2段階。一回限りのバッチ）

`collector/` の Docker + Playwright を gluetun（NordVPN セネガル、WireGuard/NordLynx）の内側で走らせる。ピアは `collector/fetch-nord-sn-peer.mjs` が公開 API から実行時に取得する（国 ID も公開 API から引く）。手順は [docs/pre-live-checklist.md](docs/pre-live-checklist.md)。

**VPN ゲート（ホスト自身が出口国の外にあるので、国の確認だけでは足りない）**: 各シードへ最初のリクエストを送る前に、次の**両方**を確認し、どちらかが満たされなければ 1 件も取得せずに終了する。

1. 出口の国が期待する国である（既定はセネガル SN。`--expect` または `VPN_EXPECT_COUNTRY` で変更できる。候補はガンビア GM・モーリタニア MR・モロッコ MA。第1段階では切り替えない。[docs/vpn-exit.md](docs/vpn-exit.md)）。複数の位置情報サービスが同じ国で一致することを要求する。
2. 通信がトンネル経由である（出口の公開 IP が、ホスト自身の公開 IP と**異なる**）。

ホストの公開 IP は実行時に環境変数 `HOST_PUBLIC_IP` で渡す（トンネルを張る**前**に取得する）。値はメモリ上で比較するだけで、ファイルにもログにも残さない（ログに出るのは国コードと合否だけ）。`HOST_PUBLIC_IP` が未設定・不正なら、ネットワークに触れる前に中止する。WireGuard の秘密鍵はシェルの環境変数だけから渡し、ファイル・ログ・リポジトリには書かない。`--skip-vpn` は `--dry-run`（フィクスチャのみ・ネットワークなし）のときだけ許可される。`tests/collector.test.mjs` が、未設定で中止・期待国でも IP が同じなら中止・IP がログに出ない、を保証する。

礼儀: robots.txt を守り、禁止・403・429・ログイン壁・CAPTCHA は**回避せず**スキップして理由を `skip-log.jsonl` に残す。証明書エラーは無視しない（`ignoreHTTPSErrors: false`）。CAPTCHA は解かない。取得済み URL は再取得しない。リクエストの間隔を空ける。定期クロールはしない。PDF（FAO・CNCR の冊子）はコレクタが取得せず、第2段階の整理で人が 1 回だけ読む。

## 配信・R2

- 配信: `bash scripts/serve-local.sh` は `127.0.0.1:8095` のみ。公開は Tailscale 内に限る（Tailscale 側は :8450 → 127.0.0.1:8095 を想定。Funnel は使わない。`tailscale` コマンドはこのリポジトリのスクリプトから実行しない）。
- 画像: R2 バケット `italian-recipe`（共用）の `senegalese/(recipes|ingredients|fallbacks)/` だけ。アップローダは `senegalese/` 以外のキーが 1 つでもあれば全体を拒否し（終了コード 3）、削除操作を持たず、既定は dry-run。`--wrangler` モードを残している。第1段階ではアップロードしていない。
- Docker: プロジェクト名・コンテナ・イメージはすべて `senegalese-recipes`（イメージ `senegalese-recipes-collector:local`）。`scripts/cleanup-docker.sh` はこのプロジェクトのリソースだけを消し、gluetun のイメージや他プロジェクトには触れない。`docker system prune` は使わない。

## デザイン

[PRODUCT.md](PRODUCT.md) / [DESIGN.md](DESIGN.md)。コンセプトは「サヘルの料理帖」。砂の地、紙色の面、藍、ビサップの赤紫、ラテライトの黄土、織り帯。ウォロフ語・フランス語の原語には Fraunces（SIL OFL）を自前で配信する。外部フォント・外部画像なし。

## 既知の注意点

- 抽出器は合成ページでしか検証していない。実ページでの確認は第2段階の初回に行う（[docs/pre-live-checklist.md](docs/pre-live-checklist.md)）。
- 71 料理のうち、PDF（FAO・CNCR）にだけ載る 16 料理はコレクタで取得できず、手で読む必要がある。出典がブログ 1 件だけの料理も多く、最終採録は 45〜65 料理を目標に、収集後の本文を見て決める。
- ダカール・キャップヴェールは、由来を明記した出典が見つからず、シードに 0 件。
- 料理名の読みは、日本語の定着した表記があるもの（4 件）以外は、ウォロフ語・フランス語の綴りから採録者が決めた（[docs/titles.md](docs/titles.md)）。ウォロフ語名は確信のあるものだけを入れ、残りは空にした。
- ドモダは、ガンビア・セネガルで食べられるピーナッツのシチューとして記述している（パーム油の煮込みではない）。
- 各サイトの利用条件は私的利用の範囲の判断であり、許諾ではない（[docs/sources.md](docs/sources.md)）。
