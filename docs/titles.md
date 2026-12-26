# 料理名の読みと説明の根拠

このファイルは `node scripts/build-titles-doc.mjs` が `data/title-readings.json` から生成する（手で編集しない）。

## 表記のルール

- `title_ja` は **「カタカナ読み（日本語の説明）」**。例: 「フムス（ひよこ豆とタヒニのなめらかなペースト）」。ルビ（`<ruby>`）は使わない。
- 原語の料理名（`title_orig`、アラビア文字。例: 「حمّص بالطحينة」）は `title_ja` の下に `lang="ar" dir="rtl"` で、ラテン文字の転写（`title_translit`。例: 「ḥummuṣ bi-ṭaḥīna」）はその横に並べて表示する。
- 検索は、カタカナ・ひらがな・日本語の説明・アラビア文字（母音記号の有無、أ/ا、ة/ه の揺れを吸収）・ラテン文字（ḥ→h、ʿ は無視）・英語名のどれで入力しても同じ料理・食材に当たる（`web/src/fold.js`）。長音符「ー」は照合では無視する（フムス＝フームス）。
- 説明は料理の一般的な内容を短くまとめたもの。具体的な作り方や材料は収集した出典ページの記述に従い、説明と食い違う場合は出典側を優先して表を直す。
- ラテン文字の転写は、アラビア語の大学式（ALA-LC に近い簡略形: ḥ ṭ ṣ ʿ と長母音 ā ī ū）。レバノン方言の発音に近い一般表記（hummus, tabbouleh など）は食材の別名・料理名の検索語として別に持つ。

## 根拠の区分

- **established（日本で定着した読み）** — 日本語の料理書・レバノン料理店・報道で表記がほぼ定まっている料理名。
- **standard（一般的な表記）** — 日本語の料理書やレストランで見られる表記があるが、揺れがある料理名。最も多い形を採った。
- **phonetic（レバノン方言の発音からの転写）** — 日本語の定まった表記が見つからない料理名。レバノン（シャーム）方言の発音を、ラテン文字転写をもとに採録者が片仮名にした。長母音は「ー」、語頭の定冠詞は「エル」。

## 日本で定着した読み（established・12件）

| slug | 原語（アラビア文字） | 転写 | カタカナ読み | 説明 | 備考 |
| --- | --- | --- | --- | --- | --- |
| hummus | حمّص بالطحينة | ḥummuṣ bi-ṭaḥīna | フムス | ひよこ豆とタヒニのなめらかなペースト |  |
| baba-ghanoush | بابا غنوج | bābā ghanūj | ババガヌーシュ | 焼きなすを使った前菜のペースト |  |
| falafel | فلافل | falāfil | ファラフェル | ひよこ豆と香草の揚げ団子 |  |
| tabbouleh | تبّولة | tabbūle | タブーレ | パセリとブルグルのレモン風味サラダ |  |
| fattoush | فتّوش | fattūsh | ファトゥーシュ | 揚げパンとスマックの野菜サラダ |  |
| shawarma | شاورما | shāwirmā | シャワルマ | 薄切り肉を重ねて焼き、削いで巻いた料理 |  |
| mujaddara | مجدّرة | mujaddara | ムジャッダラ | レンズ豆とブルグルと揚げ玉ねぎの料理 |  |
| manakish-zaatar | مناقيش زعتر | manāqīsh zaʿtar | マナキーシュ・ザータル | ザータルとオリーブ油を塗った平焼きパン |  |
| baklava | بقلاوة | baqlāwa | バクラヴァ | ナッツを重ねたフィロ生地のシロップ菓子 |  |
| knafeh | كنافة | kunāfa | クナーファ | チーズに糸状の生地をのせて焼き、シロップをかけた菓子 |  |
| maamoul | معمول | maʿmūl | マアムール | デーツやナッツを詰めたセモリナの焼き菓子 |  |
| labneh | لبنة | labna | ラブネ | にんにくとミントを混ぜた水切りヨーグルトのディップ |  |

## 一般的な表記（standard・12件）

| slug | 原語（アラビア文字） | 転写 | カタカナ読み | 説明 | 備考 |
| --- | --- | --- | --- | --- | --- |
| moutabal | متبّل | mutabbal | ムタッバル | 焼きなすとタヒニのなめらかなペースト |  |
| warak-enab | ورق عنب | waraq ʿinab | ワラク・エナブ | 米とひよこ豆と香草をぶどうの葉で巻き、レモンとオリーブ油で煮た料理 |  |
| foul-medames | فول مدمّس | fūl mudammas | フール・ムダンマス | 煮たそら豆のレモンとオリーブ油和え |  |
| kibbeh-nayyeh | كبّة نيّة | kibba nayya | キッベ・ナイエ | 生の羊肉とブルグルの練りもの |  |
| kafta | كفتة مشوية | kafta mashwiyye | カフタ | 香辛料とパセリを混ぜた挽き肉の串焼き |  |
| shish-taouk | شيش طاووق | shīsh ṭāwūq | シーシュ・タウーク | ヨーグルトとにんにくに漬けた鶏の串焼き |  |
| mloukhieh | ملوخيّة | mulūkhiyya | ムルーヒーヤ | モロヘイヤとにんにく・コリアンダーの煮込み |  |
| fatayer-sabanekh | فطاير سبانخ | faṭāyir sabānikh | ファタイヤ・サバーネク | ほうれん草とスマックの三角パイ |  |
| mhalabieh | مهلبيّة | muhallabiyya | ムハッラビーヤ | ミルクと米粉の冷たいプリン |  |
| toum | ثوم | tūm | トゥーム | にんにくと油と酸味のなめらかなソース |  |
| muhammara | محمّرة | muḥammara | ムハンマラ | 焼き赤パプリカとくるみのペースト |  |
| sheikh-el-mahshi | شيخ المحشي | shaykh al-maḥshī | シェイク・エル・マハシー | 肉を詰めたなすの煮込み |  |

## レバノン方言の発音からの転写（phonetic・56件）

| slug | 原語（アラビア文字） | 転写 | カタカナ読み | 説明 | 備考 |
| --- | --- | --- | --- | --- | --- |
| batata-harra | بطاطا حرّة | baṭāṭā ḥarra | バターター・ハッラ | じゃがいものにんにくと唐辛子炒め |  |
| fattet-hummus | فتّة حمّص | fattit ḥummuṣ | ファッテ・フムス | 揚げパンとひよこ豆にヨーグルトソースをかけた料理 |  |
| hindbeh | هندباء بزيت | hindbā bi-zayt | ヒンダベ | ゆでたタンポポの葉と玉ねぎのオリーブ油炒め |  |
| salatet-raheb | سلطة الراهب | salaṭat al-rāhib | サラタ・ラーヘブ | 僧侶のサラダと呼ばれる焼きなすのサラダ |  |
| khiyar-bi-laban | خيار بلبن | khiyār bi-laban | キヤール・ビ・ラバン | きゅうりのヨーグルトサラダ |  |
| kibbeh-maqliyeh | كبّة مقليّة | kibba maqliyya | キッベ・マクリエ | 羊肉の詰めものを入れた揚げキッベ |  |
| kibbeh-bil-sanieh | كبّة بالصينيّة | kibba bi-l-ṣaniyya | キッベ・ビル・サニエ | 天板で焼く層状のキッベ |  |
| kibbeh-labanieh | كبّة لبنيّة | kibba labaniyya | キッベ・ラバニエ | キッベ団子のヨーグルト煮 |  |
| farouj-mishwi | فرّوج مشوي | farrūj mashwī | ファルージュ・ミシュウィ | にんにくソースを添えた焼き鶏 |  |
| makanek | مقانق | maqāniq | マカーニク | レモンで和えた羊の小さなソーセージ |  |
| shish-barak | شيش برك | shīsh barak | シーシュ・バラク | 肉入りの小さな餃子のヨーグルト煮 |  |
| yakhnet-bamia | يخنة بامية | yakhnat bāmya | ヤフネット・バミヤ | オクラとトマトの煮込み |  |
| malfouf-mahshi | ملفوف محشي | malfūf maḥshī | マルフーフ・マフシー | キャベツに米と挽き肉を巻いて煮た料理 |  |
| mdardara | مدرّدرة | mdardara | ムダルダラ | レンズ豆と米の炊き込みご飯 |  |
| sayyadiyeh | صيّاديّة | ṣayyādiyya | サイヤーディーヤ | 白身魚と玉ねぎ風味の炊き込みご飯 |  |
| samke-harra | سمكة حرّة | samaka ḥarra | サムケ・ハッラ | 焼き魚にタヒニと松の実の辛いソースをかけた料理 |  |
| manakish-jibneh | مناقيش جبنة | manāqīsh jibna | マナキーシュ・ジブネ | チーズをのせた平焼きパン |  |
| lahm-bi-ajeen | لحم بعجين | laḥm bi-ʿajīn | ラハム・ビ・アジーン | 味つけ挽き肉をのせた小さな平焼きパン |  |
| sfiha-baalbakiyeh | صفيحة بعلبكيّة | ṣfīḥa baʿlabakkiyya | スフィーハ・バアルバキーヤ | 羊肉と玉ねぎをのせたバアルベックの肉パイ |  |
| kaak-asrouni | كعك عصروني | kaʿk ʿaṣrūnī | カアク・アスルーニ | ごまをまぶした輪形のパン |  |
| markouk | خبز مرقوق | khubz marqūq | マルクーク | 鉄板で焼く極薄のパン |  |
| shorbet-adas | شوربة عدس | shūrbat ʿadas | ショルバット・アダス | レンズ豆とフダンソウのレモンとにんにくのスープ |  |
| shorbet-kishk | شوربة كشك | shūrbat kishk | ショルバット・キシュク | 発酵ブルグルとヨーグルトの粉のスープ |  |
| sfouf | سفوف | sfūf | スフーフ | ターメリック色のセモリナのケーキ |  |
| halawet-el-jibn | حلاوة الجبن | ḥalāwat al-jibn | ハラーウェット・ジブン | チーズ生地にアシュタとシロップを添えた菓子 |  |
| znoud-el-sitt | زنود الست | zunūd al-sitt | ズヌード・エル・シット | アシュタを巻いて揚げた薄いパイ菓子 |  |
| riz-bi-haleeb | رز بحليب | ruzz bi-ḥalīb | リズ・ビ・ハリーブ | ミルクと米のライスプディング |  |
| meghli | مغلي | mughlī | ムグリ | 香辛料入りの米粉プディング |  |
| makdous | مكدوس | makdūs | マクドゥース | なすにくるみと唐辛子を詰めた油漬け |  |
| kishk | كشك | kishk | キシュク | 発酵させたブルグルとヨーグルトの乾燥粉 |  |
| shankleesh | شنكليش | shanklīsh | シャンクリーシュ | 丸く固めて熟成させたチーズ |  |
| samak-bil-summaq | سمك بالسماق | samak bi-s-summāq | サマク・ビッスンマーク | スマックで味付けして焼く魚料理 |  |
| kibbeh-mishwiyyeh | كبة مشوية | kibbe mashwiyye | キッベ・マシュウィーエ | 炭火で焼くキッベ |  |
| kibbet-rahib | كبة الراهب | kibbet ar-rāhib | キッベト・ラヒブ | 肉を使わない修道士のキッベの煮込み |  |
| makhlouta | مخلوطة | makhlūṭa | マフルータ | 豆と穀物をあわせた煮込み |  |
| loubieh-bi-zait | لوبياء بزيت | lūbiyā bi-zayt | ルービエ・ビ・ザイト | さやいんげんのオリーブ油煮 |  |
| shakriyeh | شاكرية | shākriyya | シャーキリーヤ | ヨーグルトで煮る羊肉の料理 |  |
| layali-lubnan | ليالي لبنان | layālī lubnān | ラヤーリー・ルブナーン | セモリナのプディングにクリームを重ねた菓子 |  |
| bayd-ala-toum | بيض على توم | bayḍ ʿala tūm | ベイド・アラ・トゥーム | にんにくの葉を炒めて卵でとじた朝食 | 出典の綴り “Bayd ala Toum” |
| zaatar-mix | زعتر | zaʿtar | ザータル | 乾燥タイムとスマックとごまの混合香辛料 |  |
| musaqqaa-batinjan | مسقّعة باذنجان | musaqqaʿat bātinjān | ムサッカア・バティンジャーン | なすとトマトの冷たい煮込み | 出典の綴り “Musakka3at Batinjan” |
| marshousheh | مرشوشة | marshūshe | マルシューシェ | キャベツとブルグルの唐辛子炒め煮 | 出典の綴り “Marshoosheh”（発音 mur-shoo-she） |
| batata-bi-kizbara | بطاطا بالكزبرة | baṭāṭa bi-kizbara | バターター・ビ・キズバラ | じゃがいものにんにくとパクチー炒め | 出典 URL の綴り “batata kizbra”（kizbara＝コリアンダー） |
| salatet-zaatar | سلطة زعتر | salaṭat zaʿtar | サラタット・ザータル | 生の野生タイムのサラダ |  |
| shawarma-lahm | شاورما لحمة | shāwirma laḥme | シャワルマ・ラフメ | 漬けた牛肉を焼いてほぐし、ピタで巻いた料理 | 牛肉版。鶏肉版は shawarma-djej |
| shawarma-djej | شاورما دجاج | shāwirma djēj | シャワルマ・ジャージュ | 漬けた鶏肉を焼いてほぐし、ピタで巻いた料理 | 鶏肉版。牛肉版は shawarma-lahm |
| djej-mishwi | دجاج مشوي | djēj mishwī | ジャージュ・ミシュウィ | レモンと酢とにんにくに漬けた焼き鶏 | 出典の綴り “Djej Mishweh” に従う（旧シードの farouj-mishwi と同じ料理） |
| yakhnet-batata | يخنة بطاطا | yakhnet baṭāṭa | ヤフネット・バターター | 牛肉とじゃがいものトマト煮込み | 出典は英語題のみ。アラビア語名は採録者が付けた（ヤフネ＝煮込み） |
| fasolia-bi-lahme | فاصوليا بلحمة | fāṣūliya bi-laḥme | ファソリア・ビ・ラフメ | 牛肉と赤いんげん豆の煮込み、米を添えて |  |
| fasolia-bi-zait | فاصوليا بزيت | fāṣūliya bi-zayt | ファソリア・ビ・ザイト | 赤いんげん豆のオリーブ油煮込み |  |
| ashta | قشطة | qishṭa | アシュタ | 牛乳から作る濃厚なクロテッドクリーム | 出典の説明：クラシカル・アラビア語の kashta、口語で ashta |
| maacaron-bi-toum | معكرون بثوم | maʿkarōn bi-thūm | マアクローン・ビ・トゥーム | 手でつくる麺とじゃがいものにんにくレモン和え | 出典の綴り “Maacaron / Maacroun bi Toum” |
| kibbet-batata | كبة بطاطا | kibbet baṭāṭa | キッベト・バターター | 四旬節に作る、じゃがいもとひよこ豆の焼きキッベ | 出典の英語題は “Kibbeh Aat’aa”（四旬節のじゃがいものキッベ） |
| mujaddara-bi-fasolia | مجدّرة بالفاصوليا | mujaddara bi-l-fāṣūliya | ムジャッダラ・ビ・ファソリア | 赤いんげん豆とブルグルの煮込み |  |
| batata-mleayeh | بطاطا مقلاية | baṭāṭa mleʾāye | バターター・ムレアーイェ | じゃがいもと玉ねぎの唐辛子入りトマト煮 | 出典のローマ字 “Mle’aayeh” からの推定（アラビア文字は採録者が補った） |
| kishk-el-foukara | كشك الفقراء | kishk al-fuqarāʾ | キシュク・エル・フカラ | オレンジフラワーウォーターのミルクプディングにナッツを重ねた菓子 | 出典の綴り “Kishk el Foukara”。発酵ブルグルのキシュクとは別物（ミルクプディング） |
