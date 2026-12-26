# 収集用 VPN 出口: セネガル（SN）

収集の出口は NordVPN の **セネガル（SN）**。WireGuard（NordLynx）のピアを gluetun に与える。

## 確認済みのこと（第1段階。接続はしていない）

- NordVPN の公開 API（認証なし）で、Senegal（SN）に WireGuard（`wireguard_udp`）が `online` のサーバーが **sn3.nordvpn.com / sn4.nordvpn.com**（ダカール）あることを確認した。
- ピアの取得は `collector/fetch-nord-sn-peer.mjs`。国 ID は公開 API の国一覧から実行時に引く（番号を埋め込まない）。`--prefer sn3.nordvpn.com` のように指定でき、公開情報（エンドポイント IP と**サーバーの公開鍵**）だけを出す。秘密鍵は扱わない。
- 実際の出口の位置情報は、収集の直前にゲート自身が確認する。第1段階ではトンネルを張っていない。

## ゲートは緩めない

ゲート（`collector/src/vpn-check.mjs`）は、1 件でもリクエストを送る前に次の**両方**を要求する。満たさなければ中止し、1 件も取得しない。

1. 出口の国が期待国（既定 **SN**）であること。応答した**複数の位置情報サービスが同じ国**を返さなければ失敗（1 つでも食い違えば失敗）。
2. 出口の公開 IP が、ホストの公開 IP（実行時に環境変数 `HOST_PUBLIC_IP` で渡す）と**異なる**こと（トンネル経由の証明）。`HOST_PUBLIC_IP` 未指定・不正なら中止。値はファイルにもログにも残さない。

`tests/collector.test.mjs` がこの挙動（SN 以外・食い違い・IP 一致・未指定の中止）を保証している。

## 代替出口（既定では使わない。第1段階では切り替えない）

SN の出口が、位置情報データベース間の国判定の食い違いでゲートを通らないことが実収集で起きた場合に備え、**期待国を設定で切り替えられる**ようにしてある。

- 候補は近隣の **Gambia（GM）/ Mauritania（MR）/ Morocco（MA）** など。NordVPN に WireGuard の online サーバーがある国だけ。
- 切り替えは意図的に 2 か所そろえる（片方だけでは、ピアと期待国が合わずゲートが止める）:
  - ピア: `node collector/fetch-nord-sn-peer.mjs --country GM --export`（`VPN_EXPECT_COUNTRY='GM'` も一緒に出る）
  - 期待国: 環境変数 `VPN_EXPECT_COUNTRY=GM`（compose がコンテナへ渡す。ゲートの `--expect GM` でも同じ）
- 切り替えてもゲートの条件（全サービスが同じ国・トンネル経由・`HOST_PUBLIC_IP`）は同じ。国コードは 2 文字の英字だけ受け付ける。
- 代替出口にした場合は、出典サイトのアクセス条件（地域制限など）を再確認し、理由をこのファイルに追記する。

## 使わなかった/使えなかった場合の記録

実収集でゲートが中止したときは、どの出口（サーバー名）で、どのサービスがどの国を返したか（IP は書かない）をここに追記する。

### 第2段階の実収集（一回限り。SBG の Docker + gluetun）

- **SN の出口（sn4.nordvpn.com）はゲートが中止した。** ipinfo.io は GB、ipwho.is と ip-api は SN を返し、サービス間で食い違った。
- 近隣の出口（ガンビア・モーリタニア・モロッコ・カーボベルデ・ガーナ・ケニア）も、いずれも ipinfo だけが食い違って割れた。
- ナイジェリア（ng13 / ng14）は 3 サービスすべてが一致したため、**ナイジェリア NG（ng14.nordvpn.com）** を使った。
- **ゲートは緩めていない。** 確認したのは「出口の国が NG」「出口 IP ≠ ホストの公開 IP」。実行時に応答したのは ipinfo.io（NG）のみで、ipwho.is は解釈不能、ipapi.co は HTTP 429 だった。
- 収集後に gluetun を停止し、出口が JP に戻ったことを確認した。コンテナ・イメージ・一時鍵ファイルは削除した。
- 結果（103 URL）: 取得 58 ／ ホストの遮断でスキップ 39（dumplingsandmore.fr 20、en.wikipedia 11、fr.wikipedia 9。403/CAPTCHA。回避していない）／ 壁でスキップ 2（Wikipedia のチェブジェン、CAPTCHA）／ 手動読み 3（PDF）／ エラー 1。
- 取得できたホスト: afrifoodnetwork.com 15、www.au-senegal.com 15、www.visitezlesenegal.com 14、seggfaye.com 7、www.whats4eats.com 4、ich.unesco.org 2、www.heritage.sn 1。
- PDF 3 冊（FAO ×2、CNCR ×1）は、通常の接続で各 1 回だけ取得して読んだ（VPN なし）。
