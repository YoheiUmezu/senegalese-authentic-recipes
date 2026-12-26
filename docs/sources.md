# 出典と利用条件

調査日: 2026-12-26。各サイトの利用条件・robots.txt は通常の HTTP GET（一般的な接続、VPN なし）で読んだ。リクエスト間隔は同一ホストに 1 秒以上、User-Agent は汎用名（`recipe-dictionary-research/0.1`）、本文の大量取得はしていない。**収集前に条件が変わっていないか再確認する**（[pre-live-checklist.md](pre-live-checklist.md)）。読めなかったものは「未確認」と書く。

## 方針（全出典に共通）

- 文章は**転載しない**。材料・手順・由来の事実を、自分の言葉で要約し、出典名と URL を付ける。工程は書き写さず、曲げずに言い換える。
- 写真は**出典サイトのものを使わない**（どのサイトも画像の再利用を許していない、または記載がない）。再利用できる写真（CC0・PD・CC BY・CC BY-SA）は Wikimedia Commons から、料理が確実に同じものについてだけ使い、作者・ライセンス・出典 URL を `image_credit` に持つ（[photo-candidates.md](photo-candidates.md)）。
- 禁止・403・429・ログイン壁・CAPTCHA・Cloudflare の確認画面は回避しない。条件が合わないサイトは使わない。
- **この辞典は料理の標準を決めるものではない。** ブログは家庭・個人のレシピで、成文化された伝統ではない。Wikipedia の由来の記述には異説が含まれる。画面では出典の種別（公的・文化観光機関／百科事典・クックブック／料理サイト・個人）を示し、地域は出典が明記したときだけ付ける。

## 採用する出典

シード 103 URL の出典別の内訳は [seed-status.md](seed-status.md)。

| 出典 | 種別 | URL 数 | 文章 | 写真 |
| --- | --- | --- | --- | --- |
| Destination Sénégal（visitezlesenegal.com。セネガル観光局 ASPT） | official | 14 | 規約ページなし。フッターは「全権利留保」。事実と由来の要約、リンク | 使わない |
| UNESCO 無形文化遺産（ich.unesco.org。ceebu jën） | official | 2 | 非営利・帰属表示付きなら利用可。スクレイピング・一括取得・AI 学習は禁止。**手で 1 回ずつ開く範囲に限る** | 使わない |
| FAO（fao.org。冊子 PDF 2 冊） | official | 2 | 私的な学習・研究・教育と非営利の用途で、FAO への帰属表示付きなら利用可 | 使わない（写真の権利者は別） |
| Inter-réseaux（inter-reseaux.org。CNCR レシピ集 PDF） | reference | 1 | CC ライセンスなし。ページ・刊行物の全文の複製は事前届出が必要。料理名と自分の要約は可 | 使わない |
| Au Sénégal（au-senegal.com） | blog | 15 | 出典と「© au-senegal.com」の明示があれば転載可。ただし私的・団体・業務での利用に限り、商用・広告は除く | 図版は許可の対象外。使わない |
| African Food Network（afrifoodnetwork.com） | blog | 15 | 編集記事の再掲と、実質的な部分の自動取得を禁止 | 使わない |
| Dumplings & More（dumplingsandmore.fr） | blog | 20 | 文章は保護。「レシピは元のページへのリンクで共有できる」 | 使わない（自前の写真で保護） |
| Whats4eats（whats4eats.com） | blog | 4 | 規約ページなし。「全権利留保」 | 使わない |
| Louma by Seggfaye（seggfaye.com） | blog | 7 | 販売条件のみで、再利用の記載なし。事実のみ、リンク | 使わない |
| Heritage Sénégal（heritage.sn） | blog | 1 | 「全権利留保」。事実のみ、リンク | 使わない |
| Wikipedia（en / fr） | reference | 22 | CC BY-SA 4.0。出典 URL・ライセンス名・改変した旨を表示。自分の言葉で要約する | ファイルごとのライセンス（Commons）。確認したものだけ |

### 1. Destination Sénégal（visitezlesenegal.com）— official

- 運営: セネガル観光促進庁（ASPT。国の観光局）。言語はフランス語。
- 利用条件: **ページなし**（`/mentions-legales`、`/legal-notice`、`/cgu`、`/privacy-policy`、`/terms-and-conditions`、`/copyright` はいずれも 404。フッターのリンクにも無い）。フッターは「© 2026 Tout droit réservé」（原文のまま）。文章・写真とも再利用の許諾は無い。
- robots.txt: `User-agent: *` に `Disallow: /wp-admin/` だけ（admin-ajax は許可）。`/quoi-faire/gastronomie/` は取得可。
- 内容: 料理ごとに 2〜4 文の短い説明と、由来の記述（ヤッサ・カルドゥ＝カザマンス、ドモダ＝東部、チェレ・ンゴルバヌ＝セレール人）。手順は薄い。
- 結論: **事実と地域の根拠として使う**（自分の言葉、リンク付き）。写真は使わない。

### 2. UNESCO 無形文化遺産（ich.unesco.org）— official

- 項目: 「Ceebu jën, art culinaire du Sénégal」（2021 年記載。フランス語・英語）。料理のページはこの 1 件だけ。
- 利用条件（<https://www.unesco.org/en/terms-use>、読了）: 個別の資料は、UNESCO への帰属表示を付けて、私的・非営利の教育・研究のために参照・引用・翻訳・時々の複製ができる。スクレイピング、体系的・一括の抽出、AI 学習は禁止。特定の問い合わせに答えるための単発の取得は、帰属表示とリンクを付ければ可。第三者の写真は権利者のもの。
- robots.txt: `*` に `Content-Signal: search=yes,ai-input=yes,ai-train=no`。クエリ文字列・`download.php`・管理系のパスだけを禁止し、記録ページは取得可。ClaudeBot・GPTBot・CCBot などの学習クローラは `Disallow: /`。
- 結論: **ceebu jën の由来（サン＝ルイの漁村）の根拠として、手で 1 回ずつ開く範囲に限る**（コレクタには載せるが、1 件ずつ・間隔を空けて、取得できなければ回避しない）。写真は使わない。

### 3. FAO（fao.org）— official

- 「Sénégal : Éducation nutritionnelle aux producteurs agricoles — Manuel du facilitateur」（2020、`ca5719fr.pdf`。巻末の料理編 91〜110 頁）と、Slow Food 財団の「Produits et plats traditionnels Sénégal」（`Senegal_libretto.pdf`）。どちらも HTTP 200・application/pdf を確認した。
- 利用条件（<https://www.fao.org/contact-us/terms>、読了）: FAO の帰属表示を付けて、私的な学習・研究・教育と、非営利の製品・サービスでの利用のためにコピー・印刷・ダウンロードできる。知識リポジトリの刊行物は FAO のオープンアクセス方針の対象（多くは CC BY-NC-SA 3.0 IGO）。ただし **ライセンスの行は PDF から確認できなかった**ため、引用する前にリポジトリの項目ページで確認する。
- 写真: 冊子の写真は別の権利者（権利情報に「Paola Viesi」）。使わない。
- robots.txt: `/3/`・`fileadmin/templates` は禁止されていない。
- 結論: 料理名と材料の事実を、自分の言葉で要約する。**PDF はコレクタが取得せず**（`pdf-manual-read`）、第2段階の整理で人が 1 回だけ開く。ウォロフ語・セレール語・ジョラ語の現地名が付くのが利点。

### 4. Inter-réseaux（inter-reseaux.org）— reference

- CNCR（セネガル農民団体連合）の「Livret de recettes」（2020 年 11 月）を Inter-réseaux が掲載。HTTP 200・application/pdf。
- 利用条件（mentions légales、読了）: 利用を促すが、ページ・刊行物の**全文を複製するときは事前に届け出る**。CC ライセンスは無い。
- robots.txt: `wp-admin` 以外は許可。
- 結論: 料理名と自分の要約のみ（全文の複製はしない）。PDF は手で 1 回だけ読む。

### 5. Au Sénégal（au-senegal.com）— blog（長く続くセネガルのポータル）

- 利用条件（<https://www.au-senegal.com/auteurs-et-mentions-legales,1101.html>、読了）: 著作権を主張するが、出典と「© au-senegal.com - droits réservés」を明示すれば、サイトの内容の複製を認める。ただし**私的・団体・業務での利用に限り、商用・広告は除く**。**ロゴと図版（iconographie）は許可の対象外**。
- robots.txt: `*` は `/ecrire/`、`/lib/`、`/prive/`、SPIP のログイン・アクション、`/*.api/` を禁止。`Crawl-delay: 1`。料理のページは取得可。
- 結論: **辞典が商用でない（個人用・Tailscale 内）限り、出典明記つきで利用できる。**ただし転載はせず、要約と出典リンクにとどめる。公開・収益化する場合は事実の言い換えのみに限る。写真は使わない。

### 6. African Food Network（afrifoodnetwork.com）— blog

- ナイジェリアの料理文書化プロジェクト。言語は英語。
- 利用条件（<https://afrifoodnetwork.com/terms/>、読了）: 投稿者はレシピの所有権を保つ。サイトの名称・ロゴ・デザイン・編集記事は運営者のもので、「AFN の編集記事を許可なく再掲」することと、サイトの実質的な部分の自動取得を禁じる。画像の再利用は許していない。
- robots.txt: `Allow: /`。`/api/`、`/admin`、`/search`、`/account/`、`/recipes/?` を禁止。
- 品質の注意: thiebou yapp のページの導入文は「魚の代わりに」と誤っている。ndambé などの量は、別の出典で確認する。
- 結論: 事実のみ・自分の言葉・単一ページを手で取得し、一括取得はしない。

### 7. Dumplings & More（dumplingsandmore.fr）— blog

- フランスの料理ブログ（約 2000 の世界の料理、セネガルの節が厚い）。レシピは「試して調整した」もので、セネガル人の運営ではない。
- 利用条件（<https://dumplingsandmore.fr/mentions-legales/>、読了）: 文章とレシピは保護され、事前の書面許可なしの複製は禁止。ただし「**レシピは、元のページへのリンクで共有できる**」。写真はすべて運営者のもので保護。
- robots.txt: `/wp-admin/`、`/wp-includes/`、`/wp-content/plugins/`、`/?s=` を禁止。料理のページは取得可。
- 結論: 事実のみ・リンク付き。au-senegal と ASPT の次に位置づける第 2 の出典。モダン・アレンジ（カニのグラタン、フォニオのマンゴーサラダなど）は seed に入れていない。

### 8. Whats4eats（whats4eats.com）— blog

- 規約ページなし（`/terms`、`/terms-of-use`、`/copyright` は 404。`/privacy` に再利用の記載なし）。フッターは「All rights reserved」。robots.txt は `/wp-admin/` だけを禁止。
- 結論: 事実のみ。セネガルの料理は 4 件と少ない。

### 9. Louma by Seggfaye（seggfaye.com）— blog（商用）

- サルーム産の干し魚を売る個人店のレシピブログ。規約は販売条件（`/conditions-de-vente.html`）だけで、文章・画像の再利用の記載は無い（`mentions légales` は 404）。robots.txt は `Allow: /`。
- 商用で単一の運営者のため、**地域などの主張には第 2 の出典を求める**。「paella sénégalaise」は自サイトが近年の創作と書いているため入れていない。

### 10. Heritage Sénégal（heritage.sn）— blog（文化遺産ポータル）

- 「© Heritage Sénégal. Tous droits réservés.」。個別の法的ページなし。robots.txt は `/admin/`、`/api/`、`/profil/` などだけを禁止し、`/gastronomie/` は取得可。事実のみ・リンク。

### 11. Wikipedia（ウィキメディア財団）— reference

- 利用規約: <https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use>（読了）。
- 文章: 「Creative Commons Attribution-ShareAlike 4.0 International License」。再利用には、ページへのハイパーリンクまたは URL による帰属表示、**改変した旨の明示**、ライセンス表示が必要。要約も CC BY-SA の対象になる。
- 画像: 非テキストのメディアは、それが提供されているライセンスに従う。**ファイルごとにライセンスが違う**。Commons のファイルページで作者・ライセンスを確認して記録する。
- robots.txt: 記事の `/wiki/<題名>` は禁止されていない（`/w/`、`/api/`、`/wiki/Special:` は禁止）。コレクタは `/wiki/` だけを取得する。fr.wikipedia.org の robots.txt は第2段階の前に再確認する。
- 注意: Wikipedia に項目があるのは 22 ページ。fataya・accara・fondé・thiou・ndambé・pastel・ngalakh などの項目は無い（Wikipedia 以外を厚くした理由）。

## 検討して採用しなかった出典

| サイト | 理由 |
| --- | --- |
| afrik.com・saveur.com・tasteatlas.com | Cloudflare の確認画面／403。回避しない。使えない |
| countryreports.org・coordinationsud.org・fondazioneslowfood.com | 403。回避しない |
| cndn.sn | robots.txt が全面禁止（さらに TLS 証明書が不一致） |
| senego.com | 規約が、短い引用と出典リンク以外の複製を禁じる。料理の個別ページが無く、UNESCO の記載年も誤っている |
| theafricangourmet.com | 規約が、同意のない複製・再掲・**翻訳**を禁じる。日本語化できないため seed に入れていない（ソンビとドモダのページは別の出典がある） |
| kelianfood.com | 規約がない。「トップ 10」の一覧と、簡易のヤッサだけで、伝統の根拠が薄い |
| yolele.com・pierrethiam.com | 店の規約が複製を禁じる。伝統料理は現代風のアレンジ。robots が AI クローラを禁止 |
| sbs.com.au・ethnicfoodsrus.com・thecortezkitchen.com | robots.txt が AI 学習を許さない。セネガルの料理も既出のものだけ |
| recettesafricaine.com | 規約なし。汎アフリカのサイトで、「セネガル」の分類にギニア・シエラレオネ・コートジボワールの料理が混ざる。thiebou diagga の 1 ページを予備の出典として確認したが、seed には入れていない |
| informationsanitaire.sec.gouv.sn（保健省の地場産品レシピ集 PDF） | 接続がリセットされ、確認できなかった。第2段階の前に再試行する |
| infomed.sn（上の冊子の再掲） | 「全権利留保」で、PDF のリンクが 404 |
| 他（internationalcuisine.com、nkosiagro.com、unmondesenegal.com など） | 既出の料理の繰り返しで、新しい料理が無い |
