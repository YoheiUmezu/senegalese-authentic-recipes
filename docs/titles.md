# 料理名の読みと説明の根拠

このファイルは `node scripts/build-titles-doc.mjs` が `data/title-readings.json` から生成する（手で編集しない）。

## 表記のルール

- `title_ja` は **「カタカナ読み（日本語の説明）」**。例: 「チェブジェン（魚と野菜を炊き込んだセネガル風の米料理）」。ルビ（`<ruby>`）は使わない。
- 原語の料理名は `title_ja` の下に並べて表示する。ウォロフ語表記（`title_wo`。例: 「Ceebu jën」）は `lang="wo"`、フランス語表記（`title_fr`。例: 「Thiéboudienne」）は `lang="fr"`。ウォロフ語名が確認できない料理は `title_wo` を空にし、フランス語名だけを出す。
- `title_aliases` は英語名・綴りの揺れ（例: 「Thieboudienne」「Chicken yassa」）。検索とフィルタの対象で、画面には出さない。
- 検索は、カタカナ・ひらがな・日本語の説明・ウォロフ語・フランス語・英語のどれで入力しても同じ料理・食材に当たる（`web/src/fold.js`: 大文字小文字、é/ë/ñ などの分音記号、ŋ→n、スペースと記号を吸収。長音符「ー」は照合では無視する）。
- 説明は料理の一般的な内容を短くまとめたもの。具体的な作り方や材料は収集した出典ページの記述に従い、説明と食い違う場合は出典側を優先して表を直す。
- ウォロフ語の綴りは、セネガルの公用正書法（CLAD/ISS の表記。ë, ñ, ŋ, x, c を使う）を基本とし、フランス語圏で広く使われる綴り（thiéboudienne, mafé など）は `title_fr` と別名に持つ。

## 根拠の区分

- **established（日本で定着した読み）** — 日本語版 Wikipedia に項目があるなど、日本語での表記がほぼ定まっている料理名（チェブジェン、マフェ、ドモダ、ジョロフライス）。
- **standard（標準的な綴りからの読み）** — ウォロフ語・フランス語の標準的な綴りを、日本語のセネガル料理の書き方（チェブ〜、ヤッサ、ンダンベなど）に沿ってカタカナにしたもの。日本語の定着表記は確認できていない。
- **phonetic（音からの読み）** — 出典に綴りが 1 つしか無い、または現地語（ウォロフ語・セレール語・ジョラ語）の綴りの揺れがある料理名を、採録者が音に寄せて読んだもの。第2段階で収集した本文と照合し、出典に綴りがある料理名（Dugubu jën・Mboxxu jën・Mbaxal jën など）は出典に合わせた。ウォロフ語表記のうち出典の本文で確認できていないものは、第1段階の推定表記のままで、検索の手がかりとして置いている。

## 日本で定着した読み（established・4件）

| slug | ウォロフ語 | フランス語 | 別名 | カタカナ読み | 説明 | 備考 |
| --- | --- | --- | --- | --- | --- | --- |
| ceebu-jen | Ceebu jën | Thiéboudienne | Thieboudienne / Thiebou dieune / Thiéboudiène / Riz au poisson / Ceebu jen | チェブジェン | 魚と野菜を炊き込んだセネガル風の米料理 |  |
| riz-wolof | Benn cin | Riz wolof | Benachin / Benechin / Jollof rice / Riz au gras / Been cin | ジョロフライス | トマト味で一鍋炊きにしたウォロフ風の米料理 |  |
| mafe |  | Mafé | Maafe / Maffe / Peanut stew / Sauce arachide / Ragoût d'arachide | マフェ | ピーナッツのソースで肉と野菜を煮込んだシチュー |  |
| domoda | Domoda | Domoda | Domodah / Domoda au poisson | ドモダ | トマトと酢のソースで魚や肉を煮る、東部の料理 |  |

## 標準的な綴りからの読み（standard・31件）

| slug | ウォロフ語 | フランス語 | 別名 | カタカナ読み | 説明 | 備考 |
| --- | --- | --- | --- | --- | --- | --- |
| ceebu-yapp | Ceebu yapp | Thiéboudienne yapp | Thiebou yapp / Thieb yapp / Ceebu yap / Riz à la viande | チェブヤップ | 肉と野菜を炊き込んだセネガル風の米料理 |  |
| ceebu-ginaar | Ceebu ginaar | Thiébou guinar | Thiebou guinar / Riz rouge au poulet / Ceebu ginar | チェブ・ギナール | 鶏肉と野菜を炊き込んだ赤い米料理 |  |
| mbaxal-saloum | Mbaxal saloum | Mbakhal Saloum | Mbakhal / Mbakhalou saloum / Mbaxalu saloum / Mbaxalou Saloum / Riz à la poudre d'arachide | ンバハル・サルーム | ピーナッツ粉と干し魚・貝で炊く、サルーム地方の米料理 |  |
| soupou-kandja | Supu kanja | Soupou kandja | Soupe kandia / Soupou kandia / Supukanja / Okra stew / Soupe de gombo | スプ・カンジャ | オクラと魚介を煮込んだ赤いスープ |  |
| thiou |  | Thiou | Tiou / Thiou viande / Thiou yapp / Sauce thiou | チウ | 野菜と肉や魚をトマトで煮込んだ料理 |  |
| yassa-poisson | Yassa jën | Poisson yassa | Yassa poisson / Fish yassa / Yassa au poisson | ヤッサ・ポワソン | 玉ねぎとレモンで煮込んだ魚 |  |
| caldou | Kaldu | Caldou | Kaldou / Caldou de poisson / Fish caldou | カルドゥ | 魚をレモンと玉ねぎで煮たカザマンスの料理 |  |
| ketiakh | Kejax | Kéthiakh | Ketiakh / Kethiakh / Kejax / Poisson fermenté fumé | ケチャク | 発酵させた干し魚の保存食 |  |
| poisson-braise |  | Poisson braisé | Grilled fish / Poisson grillé / Thiof grillé | ポワソン・ブレゼ | 炭火で焼いた魚の料理 |  |
| yassa-poulet | Yassa ginaar | Poulet yassa | Chicken yassa / Yassa poulet / Yassa au poulet / Yassa | ヤッサ・プレ | 玉ねぎとレモンで煮込んだ鶏肉 |  |
| dibi | Dibi | Dibi | Dibi agneau / Dibiterie / Grilled lamb | ディビ | 炭火で焼いた羊肉などの炙り肉 |  |
| ndambe | Ndambe | Ndambé | Ndambe / Haricots niébé / Black-eyed pea stew | ンダンベ | ササゲをトマトで煮込んだ、パンにつけて食べる料理 |  |
| dakhine | Daxin | Dakhine | Daxin / Dakhin / Dakhine gombo | ダキン | ピーナッツペーストとササゲで炊く米料理 |  |
| thiere | Cere | Thiéré | Thieré / Thiere / Couscous de mil / Ceere | チェレ | ミレットのクスクスを蒸した料理 |  |
| ngalakh | Ngalax | Ngalakh | Ngalax / Ngalakh de Pâques | ンガラック | ミレットとピーナッツペーストの祝祭の甘い料理 |  |
| lakh | Laax | Lakh | Laax / Lakh / Millet porridge | ラック | ミレット粥に発酵乳を合わせた甘い粥 |  |
| bassi-salte | Basi saalte | Bassi salté | Basi salte / Thiéré bassi salté / Thiere bassi salte | バシ・サルテ | ミレットのクスクスに具のソースをのせた料理 |  |
| thiakry | Ceekeri | Thiakry | Chakery / Tiakry / Thiacry / Degue / Dégué | チャクリ | ミレットのクスクスを発酵乳と甘く和えたデザート |  |
| fonde | Fondé | Fondé | Fonde / Araw / Bouillie de mil | フォンデ | ミレットなどで作る薄い粥 |  |
| accara | Accara | Accara | Akara / Accras de niébé / Akkra / Black-eyed pea fritters | アクラ | ササゲの生地を揚げた軽食 |  |
| fataya | Fataya | Fataya | Fatayer / Pastel | ファタヤ | 魚や肉を詰めて揚げた半月形のパイ |  |
| pastel | Pastel | Pastel | Pastels de poisson / Pastel de poisson / Fish pastel | パステル | 魚を詰めて揚げたセネガルの揚げパイ |  |
| tapalapa | Tapalapa | Tapalapa | Pain tapalapa / Senegalese bread | タパラパ | セネガルの伝統的なパン |  |
| bissap | Bisaab | Bissap | Hibiscus juice / Jus de bissap / Wonjo / Bissap rouge | ビサップ | ハイビスカスの花を煮出した赤い冷たい飲み物 |  |
| bouye | Buy | Bouye | Jus de bouye / Jus de pain de singe / Baobab juice | ブイ | バオバブの果肉で作る白い飲み物 |  |
| ataya | Attaya | Ataya | Attaya / Thé à la menthe / Senegalese mint tea | アタヤ | ミントを入れた濃い緑茶の飲み物 |  |
| cafe-touba | Kafe Tuuba | Café Touba | Cafe Touba / Touba coffee / Kafe tuuba | カフェ・トゥーバ | ジャールを加えたスパイス入りのコーヒー |  |
| jus-de-tamarin | Daxaar | Jus de tamarin | Dakhar / Dakhar juice / Tamarind juice | ジュス・ド・タマラン | タマリンドの果肉で作る甘酸っぱい飲み物 |  |
| gnamakoudji | Ñamaakudji | Gnamakoudji | Namakoudji / Jus de gingembre / Ginger juice | ニャマクジ | ショウガで作る辛みのある飲み物 |  |
| kinkeliba | Kinkeliba | Tisane de kinkéliba | Kinkeliba tea / Kinkéliba | キンケリバ | キンケリバの葉を煮出したハーブティー |  |
| sombi | Sombi | Sombi | Sonbi / Riz au lait sénégalais / Senegalese rice pudding | ソンビ | ココナッツミルクと米の甘いデザート |  |

## 音からの読み（phonetic・41件）

| slug | ウォロフ語 | フランス語 | 別名 | カタカナ読み | 説明 | 備考 |
| --- | --- | --- | --- | --- | --- | --- |
| ceebu-jen-rouge | Ceebu jën bu xonq | Thiéboudienne rouge | Thieboudienne rouge / Riz rouge au poisson | チェブジェン・ルージュ | トマトで赤く炊き上げた魚の米料理 |  |
| ceebu-jen-blanc | Ceebu jën bu weex | Thiéboudienne blanc | Thieb bou tooy / Thiebou toy / Riz blanc au poisson / Céep bou wéex | チェブジェン・ブラン | トマトを使わず白く炊いた魚の米料理 |  |
| thiebou-diola |  | Thiébou diola | Thiebou Diola / Ceebu Diola / Thiebou joola | チェブ・ジョラ | カザマンスのジョラ人の米料理 |  |
| niankatang |  | Niankatang | Nyankatang / Riz de Casamance | ニャンカタン | カザマンスで食べられる白い米の料理 |  |
| thiebou-diagga |  | Thiébou djeun diagga | Thiebou diagga / Thiebou djeun diaga / Thiep aux boulettes de poisson | チェブジェン・ジャガ | 魚のすり身団子を添えた赤い米料理 |  |
| mboroxe | Mboroxe | Mboroxe | Mboroxe riz aux feuilles de manioc / Riz aux feuilles de manioc | ンボロッヘ | キャッサバの葉のソースを添えた米料理 |  |
| etodie |  | Étodié | Etodie / Etodié / Etodi | エトディエ | ジョラ人に好まれるカザマンスの伝統料理 |  |
| sauce-kaani |  | Sauce kaani | Kaani / Kani / Sauce kani | ソース・カーニ | 唐辛子を効かせたセネガルのソース |  |
| nafe | Nafe | Nafe | Nafé / Sauce de viande Nafe | ナフェ | ササゲ粉でとろみをつけた肉と野菜の煮込み |  |
| mboume-nevadaye |  | Mboume névadaye | Mboum nebedaye / Sauce de feuilles de moringa / Moringa leaf sauce | ンブーム・ネバダイ | モリンガの葉を煮たソース |  |
| mulet-saint-louisienne |  | Mulet à la saint-louisienne | Mulet saint-louisien / Grey mullet Saint-Louis style | ミュレ・サンルイジェンヌ | サン＝ルイ風に調理したボラ料理 |  |
| saussou-boulette |  | Saussou boulette | Saussou / Boulettes de poisson / Fish balls | ソウスー・ブレット | 魚のすり身団子の煮込み |  |
| thiou-tiir |  | Thiou tiir | Tiou tiir / Poisson à l'huile de palme rouge | チウ・ティール | 赤いパーム油で魚を煮たカザマンスの料理 |  |
| firire |  | Firire | Fiiriré / Poisson frit mariné | フィリレ | マリネした魚を揚げた料理 |  |
| pepessou | Pepeesu | Pepessou | Pepesoup / Ndiabeu / Soupe de poisson pimentée | ペペッス | 唐辛子を効かせた魚のスープ |  |
| mboxxu-jen | Mboxxu jën | Maïs au poisson | Mboxxu jen / Brisures de maïs au poisson | ンボッシュ・ジェン | 砕いたトウモロコシと魚の料理 |  |
| gneleng |  | Gneleng (Niéleng siff) | Niéleng siff / Nielengue / Niélengué / Nieleng sif | ニエレング | ミレットの挽き割りにピーナッツペーストのソースを添えた料理 |  |
| salade-niebe | Salaat ñebbe | Salade de niébé | Salatu niebe / Niébé salad / Black-eyed pea salad | サラード・ニエベ | ゆでたササゲの冷たいサラダ |  |
| thiere-mboum |  | Thiéré mboum | Thiere mboum / Couscous sauce moringa | チェレ・ンブーム | モリンガかキャベツの葉のソースを添えたクスクス |  |
| ngourbane | Ngurbaan | Ngourbane | Lakhou bissap / Laakhou bissap / Ngurbaan / Ngourbane lakhou bissap / Ngurban / Gourmbane / Gourbane | ンゴルバヌ | ミレットの挽き割りを具だくさんの汁で煮た料理 |  |
| rouy-suuf | Ruy suuf | Rouy suuf | Rui suuf / Bouillie de farine de mil | ルイ・スーフ | ミレット粉の粥 |  |
| laakhou-neuteuri | Laax nëtëri | Laakhou neuteuri | Lakhou neuteuri / Lakh de mil fermenté | ラク・ヌートゥリ | 発酵させたミレットのラック |  |
| dugubu-jen | Dugub jën | Mil au poisson | Dugub dieun / Dugubu jen / Millet and fish | ドゥグブ・ジェン | ミレットと魚を炊き合わせた料理 |  |
| fonio-jen | Fonio jën | Fonio au poisson | Fonio jen / Fonio with fish | フォニオ・ジェン | フォニオと魚を炊き合わせた料理 |  |
| couscous-sale-fadiouth |  | Couscous salé de mil de Fadiouth | Fadiouth millet couscous / Couscous de Fadiouth | クスクス・サレ・ド・ファディウト | ファディウト島の塩味のミレットのクスクス |  |
| beignet-dougoub | Dugub | Beignets dougoub | Dougoub / Beignet de mil | ベニェ・ドゥグブ | ミレット粉で作る揚げ菓子 |  |
| beignet-coco |  | Beignet coco | Coconut fritters / Beignets de noix de coco | ベニェ・ココ | ココナッツを入れた揚げ菓子 |  |
| beignet-banane |  | Beignet banane | Banana fritters / Beignets de banane | ベニェ・バナナ | バナナを使った揚げ菓子 |  |
| galette-de-mil |  | Galette de mil | Beignet grand-mère / Millet galette | ガレット・ド・ミル | ミレットの伝統的な焼き揚げ菓子 |  |
| bounkay |  | Bounkay | Bunkay / Boisson de Casamance | ブンカイ | つる草とミレット粉を発酵させたカザマンスの甘い飲み物 |  |
| mbourou-fass |  | Mbourou fass | Mburu fas / Pain perdu sénégalais | ンブールフォス | パンを使った甘いフレンチトースト風の菓子 |  |
| mbourake |  | Mbouraké | Mburaake / Dessert de mil et pâte d'arachide | ンブーラケ | ミレットとピーナッツペーストの甘い菓子 |  |
| jus-de-ditakh | Ditax | Jus de ditakh | Ditakh juice / Ditax / Jus de ditax | ジュ・ド・ディタク | ディタクの実で作るとろりとした飲み物 |  |
| jus-de-madd | Mad | Jus de madd | Madd juice / Jus de mad | ジュ・ド・マッド | マッドの果実で作る酸味のある飲み物 |  |
| woog-sousal | Woog | Woog ou sousal | Woog / Sousal / Farine de mil et arachide | ウォーグ・スサル | ミレット粉とピーナッツの甘い菓子 |  |
| cinq-centimes |  | Cinq centimes | 5 centimes / Peanut cookies / Biscuits d'arachide | サンクサンティーム | ピーナッツペーストをのせた小さなクッキー |  |
| ceebu-ketiakh |  | Thiébou kéthiakh | Thiebou kethiakh / Thiebou kethiax / Riz au poisson fumé / Ceebu kejax | チェブ・ケチャク | 燻製魚と干し魚、豆を使う米料理 |  |
| fonio-vapeur |  | Fonio à la vapeur | Fonio / Steamed fonio / Couscous de fonio | フォニオ | 蒸して仕上げるフォニオの主食 |  |
| poulet-farci-fonio |  | Poulet farci au fonio | Stuffed chicken with fonio | プレ・ファルシ・オ・フォニオ | 詰め物をした鶏にフォニオを添える料理 |  |
| fataya-huitres |  | Fataya aux huîtres | Pastelles aux huîtres / Oyster fataya | ファタヤ・オ・ユイトル | 牡蠣を詰めた雑穀入りの揚げパイ |  |
| mbaxal-jen | Mbaxal jën | Mbakhal poisson | Mbaxal jen / Mbakhal dieune / Mbaxal diw tiir / Mbakhal au poisson | ンバハル・ジェン | 落花生を使わない魚と干し魚の米料理 |  |
