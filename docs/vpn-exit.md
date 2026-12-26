# 収集用 VPN 出口: レバノン（LB）ではなくキプロス（CY）

収集の出口は NordVPN の **キプロス（CY）**。レバノンの出口は使わない。

## LB を使えなかった理由

- NordVPN の Lebanon WireGuard サーバー lb3 / lb4 には接続でき、トンネルも張れた（gluetun healthy）。
- しかし VPN ゲートが中止した。ゲートは、応答した複数の位置情報サービスが**同じ国**を返すことを要求する。LB 出口では ipinfo.io = FR、ipapi.co = LB で食い違い、コンテナ内の ipwho.is は応答を解釈できなかった。
- 公開 API で lb3 / lb4 のサーバー IP を調べても、ipinfo = FR（マルセイユ）、ipwho = Lebanon、ipapi = LB、ip-api = Lebanon と割れた。位置情報データベース間で国が一致しないため、LB 出口はゲートを通せない。
- どちらの試行でも、1 件も取得していない（ゲートが想定どおり働いた）。

## CY にした理由

- キプロスの cy30 / cy31 / cy35 / cy36 / cy49 などは ipinfo = CY、ip-api = Cyprus で一致していた。
- 当初の方針（LB 出口を確認できない場合は最も近いレバント圏を使う）に従った。

## ゲートは緩めていない

- 応答した全エンドポイントが期待国（CY）で一致すること。不一致は失敗。
- 出口 IP が一致し、`HOST_PUBLIC_IP` と異なること。`HOST_PUBLIC_IP` 未指定なら中止。
- ピアは `node collector/fetch-nord-cy-peer.mjs --export`（`--prefer cyNN.nordvpn.com` で指定可）が公開 API から実行時に取得する。
- ゲートの国と実際の出口が一致するかは、収集の直前にゲート自身が確認する（サーバーごとに位置情報が割れる場合は `--prefer` で別のサーバーを試す）。
