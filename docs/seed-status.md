# シード状況（第1段階）

`collector/seeds.txt` には **71** 料理・**121** 行（重複を除いた URL は **103**）を載せた。各 URL は第1段階で通常の HTTP HEAD/GET により **HTTP 200 を確認済み**（本文は保存していない。PDF は content-type が application/pdf であることも確認）。

Wikipedia の URL は 22 件（21%）で、過半数は Wikipedia 以外。VPN 経由では Wikipedia や大手サイトが CAPTCHA を返しやすいため、Wikipedia 以外を厚くした。収集はまだ行っていない（第2段階）。

## 地域別（料理数）

| 地域キー | 地域 | 料理数 |
| --- | --- | --- |
| `dakar-cap-vert` | ダカール・キャップヴェール | 0 |
| `saint-louis-nord` | サン＝ルイ・北部 | 2 |
| `casamance-sud` | カザマンス・南部 | 8 |
| `sine-saloum-centre` | シヌ・サルーム・中部 | 3 |
| `est-interieur` | 東部・内陸部 | 1 |
| `national` | 全国・由来不特定 | 57 |

### 地域の読み方（正直な注意）

- 地域は **出典に由来が明記されている料理だけ** に付けた。確認できないものは `national`（全国・由来不特定）。地域を推測で付けていない。
- 根拠付きは次の料理。サン＝ルイ: ceebu jën（UNESCO・ASPT がサン＝ルイの漁村・料理人の由来を述べる）、ミュレ・サンルイジェンヌ。カザマンス: ヤッサ（ASPT がカザマンスの料理とする。ヤッサ・ポワソンも同じ由来のソースとして付けた）、カルドゥ（ASPT）、チェブ・ジョラ・エトディエ（ジョラ人。au-senegal と Dumplings & More）、ブンカイ（au-senegal）、チウ・ティール、ニャンカタン（カザマンスと明記）。東部: ドモダ（ASPT が東部の料理とする）。シヌ・サルーム・中部: ンバハル（サルーム）、ファディウト島のクスクス（FAO 冊子が島を明記）、カフェ・トゥーバ（トゥーバのムリッド教団）。
- 「〜に多い」程度の弱い記述（チェレ・ンゴルバヌ＝セレール人の料理とされるが地域を絞れない、ンガラック＝タンバクンダの記述が au-senegal の 1 件だけ、など）は採用せず `national` とした。第2段階で収集した本文と照合して、根拠が強まれば area を付ける。
- **ダカール・キャップヴェールは 0 件**。由来をダカールと明記した出典が見つからなかった。UI の地域フィルタには出るが、収集データでは該当件数が 0 件になりうる（テスト用サンプルにだけ有る）。

## カテゴリ別（料理数）

| カテゴリキー | カテゴリ | 料理数 |
| --- | --- | --- |
| `rice` | undefined | 11 |
| `stew` | undefined | 8 |
| `fish` | undefined | 10 |
| `meat-poultry` | undefined | 3 |
| `legume-veg` | undefined | 3 |
| `porridge` | undefined | 13 |
| `fried-snack` | undefined | 8 |
| `sweets-drinks` | undefined | 15 |

## ドメイン別（URL 数）

| ドメイン | URL数 | 種別 |
| --- | --- | --- |
| dumplingsandmore.fr | 20 | blog |
| www.au-senegal.com | 15 | blog |
| afrifoodnetwork.com | 15 | blog |
| www.visitezlesenegal.com | 14 | official |
| en.wikipedia.org | 12 | reference |
| fr.wikipedia.org | 10 | reference |
| seggfaye.com | 7 | blog |
| www.whats4eats.com | 4 | blog |
| ich.unesco.org | 2 | official |
| www.fao.org | 2 | official |
| www.heritage.sn | 1 | blog |
| www.inter-reseaux.org | 1 | reference |

## 共有ページと説明のみのページ

- FAO の 2 冊（`ca5719fr.pdf` の 11 料理、`Senegal_libretto.pdf` の 7 料理）と CNCR の冊子（2 料理）は、1 つの PDF が複数の料理を扱う。料理ごとに 1 行ずつ載せ、コレクタは同じ URL を 1 回だけ扱う。**PDF はコレクタが取得しない**（`skipped-manual` / `pdf-manual-read`）。第2段階の整理で、人が 1 回だけ開いて該当ページを読む。PDF にしか載らない料理は 16 件（チェブジェン・ブラン、フォンデ、キンケリバ、ジュ・ド・ディタクは別のページにもある）。
- Wikipedia の Thieboudienne（英語）は ceebu jën と赤（ルージュ）を、同じページに 2 行で載せた。
- UNESCO は ceebu jën の 1 件（フランス語・英語）だけが料理のページ。UNESCO の利用条件はスクレイピングを禁じるため、手で 1 回ずつ開く範囲にとどめる（[sources.md](sources.md)）。
- 出典がブログ 1 件だけの料理（例: チェブジェン・ジャガ、フィリレ、サウスー・ブレット、ンブーラケ）は、収集後の本文で伝統料理としての裏付けを見てから採否を決める。

## 外した候補（存在確認で良いページが無かった／条件に合わなかった）

- 取得を拒まれた・規約が合わない: afrik.com・saveur.com・tasteatlas.com・countryreports.org・coordinationsud.org・fondazioneslowfood.com（403／Cloudflare。回避していない）、cndn.sn（robots が全面禁止）、senego.com・yolele.com・pierrethiam.com（規約・robots）、theafricangourmet.com（翻訳を禁じる条項があるため日本語化に使えない。ドモダ・ソンビのページは seed に入れていない）。
- 料理として不適: ピントン（イワシ缶の加工品）、AFN の akara（ナイジェリアの料理）、ディタクの実のページ（果実）、vermicelle poulet・banana glacé・paella sénégalaise（近年の創作・現代の軽食）、ンジャンバン・ダカール、サラトゥ・ニエベの AFN ページ。
- 手順の出典が見つからなかった: ソウプ・ジョウン（soupou joune）、ブロシェット、ダカールのサンドイッチ、ムトン（タバスキの羊料理）。依頼の候補に挙がっていたが、実在を確認できる単独ページが無かったため seed に入れていない。
