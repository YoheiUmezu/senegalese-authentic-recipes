# 出典と利用条件

調査日: 2026-12-26。各サイトの利用条件・robots.txt は通常の HTTP GET で読んだ（リクエスト間隔は同一ホストに 1 秒以上、本文の大量取得はしていない）。**収集前に条件が変わっていないか再確認する**（[pre-live-checklist.md](pre-live-checklist.md)）。読めなかったものは「未確認」と書く。

## 採用する出典

| 出典 | 種別（`source_kind`） | 文章の扱い | 写真の扱い |
| --- | --- | --- | --- |
| Wikipedia（en / ar） | reference | CC BY-SA 4.0。出典 URL・ライセンス名・改変した旨を表示。自分の言葉で要約する | ファイルごとのライセンス（Commons）。確認したものだけ |
| Wikibooks Cookbook（en） | reference | CC BY-SA 4.0。同上 | ファイルごとのライセンス（Commons） |
| Mama's Lebanese Kitchen（mamaslebanesekitchen.com） | blog | 利用条件のページなし。サイトの `llms.txt` に引用可・出典明記・当該ページへのリンクの記載。要約と出典リンクにとどめる | **使わない**（権利の記載なし） |

**この辞典は料理の標準を決めるものではない。** Mama's Lebanese Kitchen は家庭のレシピ（北レバノン・クーラの家族）で、成文化された伝統ではない。Wikipedia の「由来」の記述には民間伝承や異説が含まれる。画面では出典の種別（reference / blog）を示し、地域は出典が明記したときだけ付ける。

### 1. Wikipedia / Wikibooks（ウィキメディア財団）

- 利用規約: <https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use>（読了）。
- 文章: 「Creative Commons Attribution-ShareAlike 4.0 International License」。再利用には、ページへのハイパーリンクまたは URL による帰属表示、**改変した旨の明示**、ライセンス表示が必要。改変・追加した部分は CC BY-SA 4.0 以降で公開する。各ページのフッターにも同じ文言がある。
- 画像: 「非テキストのメディアは、それが提供されているライセンスに従う」。**ファイルごとにライセンスが違う**（CC BY-SA・パブリックドメインが多いが例外もある）。Commons のファイルページで作者・ライセンスを確認して記録する。
- robots.txt（en.wikipedia.org / en.wikibooks.org / ar.wikipedia.org は同一内容）: `*` は `/w/`、`/api/`、`/trap/`、`/wiki/Special:` を禁止。記事の `/wiki/<題名>` は禁止されていないので、コレクタは `/wiki/` だけを取得する。`/w/index.php` や API は使わない。
- 結論: **私的な辞典への利用は可。** 自分の言葉の要約を、出典 URL・「CC BY-SA 4.0」・「改変・要約した」旨とともに載せる。要約も CC BY-SA の対象になる。Wikibooks のレシピは、手順の根拠として最もライセンスがきれいな出典。
- 注意: 料理の約 3 分の 1（約 21 件。Wikipedia の説明ページしか見つからなかったもの）は説明と歴史だけで、作り方の手順を持たない。手順が収集できない料理は採用しない。

### 2. Mama's Lebanese Kitchen

- 利用条件のページ: **なし**（`/terms`、`/terms-of-use`、`/terms-and-conditions`、`/copyright`、`/disclaimer`、`/affiliate-disclosure` はいずれも 404）。`/privacy-policy/` は個人情報の扱いだけで、コンテンツの再利用に触れていない。フッターは「© 2026 Mama's Lebanese Kitchen」。
- 最も近い記載: サイト自身の `https://mamaslebanesekitchen.com/llms.txt` に、内容は AI クローラに開かれていて引用してよいこと、出典として Mama's Lebanese Kitchen を示し、**当該レシピページへリンクする**ことの記載がある。これは正式な使用許諾ではなく、全文の複製を許すものではない（全文を載せた `llms-full.txt` は取得していない）。
- 写真: 記載なし。すべての権利が留保されているものとして**使わない**（ホットリンクもキャッシュもしない）。第三者撮影のレストラン写真も含まれる。
- robots.txt: `*` は `/wp-admin/`（admin-ajax を除く）、`?replytocom=`、`?s=`、`?ref=` だけを禁止。レシピのパスは許可。Crawl-delay の指定なし。
- 結論: **個人用・Tailscale 内だけの参照用として、短い抜粋と自分の言葉の要約を、出典名とレシピページへのリンク付きで保存することは、`llms.txt` の記載と矛盾しない。ただしこれは許諾ではなく判断である。** 画像は使わない。**公開する場合は、事前に運営者（サイトの問い合わせ先）へ確認する。**
- 家庭向けの簡略版が混ざる（Easy、vegan、vegetarian と題名に出るページ）。簡略版は真正性フィルタ（題名・導入文）で落とす。元々肉を使わない料理（ぶどうの葉の包み、ムダルダラ、レンズ豆スープ、キッベト・ラヒブ）は、出典ページの題名に vegan とあっても除外しない（`source_title` は走査の対象外。導入文の「vegan version」の類は除外する）。
- シードから外した Mama's のページ: Easy Homemade Hummus（フムスは Wikibooks の Hummus I を使う）、Easy to Make Baklava Rolls（簡略版。バクラヴァは Wikipedia のみ）、Batata w Toum（バタタ・ハッラとは別の料理）。

## 検討して採用しなかった出典

| サイト | 理由 |
| --- | --- |
| Taste of Beirut（tasteofbeirut.com） | robots.txt は `Disallow: /404` だけだが、サイトは「Launching Soon」の仮ページで、規約・プライバシーのページが 404。使えない |
| Anissa Helou（anissas.com） | robots.txt の URL が保守中ページを返し、規約も robots も読めない。**未確認**のため使わない |
| Serious Eats | robots.txt のコメントが、事前の書面許可なしのスクレイピング・データ収集を禁じている |
| Saveur | robots.txt に、アクセスの条件として従うべき content-signal の条項がある。規約は未確認のため使わない |
| Lebanon Traveler（lebanontraveler.com） | robots.txt が AI クローラを遮断し、「All rights reserved」 |
| lebanon.travel（観光省） | robots.txt の取得が接続エラー。規約・robots とも**未確認**のため使わない |
| 196flavors などの個人サイト | 再利用の条件の記載がなく、クロール間隔の指定もあるため、追っていない |

## 書体

アラビア文字とラテン文字の分音記号を含む表示のため、**Amiri**（SIL Open Font License 1.1、作者 Khaled Hosny）を `web/public/fonts/` に同梱する（Google Fonts の配信サブセットを自前で配信。外部へ読みに行かない）。OFL は、ライセンス文を添えれば再配布・組み込み・商用利用を許す。単独での販売は許さない。

## 写真

ライセンスは **CC0・パブリックドメイン・CC BY・CC BY-SA** のものだけを使い、Wikimedia Commons を優先する。採用した写真には `image_credit`（作者・ライセンス・出典 URL）を必須とし、詳細に表示する。料理との一致が確実でないときは、区分ごとの共通イラスト（`lebanese/fallbacks/`）にする。**第2段階の結果**: Commons の実写 20 料理を採用（ファイルページでライセンスと内容を目視確認。作者・ライセンス・URL は各料理の `image_credit`）。残り 25 料理は区分の共通イラスト。取得は通常回線・控えめな頻度・汎用 User-Agent。


## 第2段階での Mama's の扱い

51 ページを取得し、45 料理を採録、6 件を除外した（理由は [curation-report.md](curation-report.md)）。本文は転載せず、工程は自分の言葉で要約し、各料理に出典名・ページ題名・URL と「要約・編集」の旨を記録している。写真は使わない。公開する前に運営者へ問い合わせること。en/ar Wikipedia と en Wikibooks は CAPTCHA のため取得できず、回避していない。
