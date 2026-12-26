# 第2段階（実収集・本番化）チェックリスト

第1段階（実装一式・収集器・シード）では、次のものを**実行していない**: docker、Docker Desktop の起動、VPN、WireGuard 鍵の取得、R2 へのアップロード、wrangler、tailscale、git push、レシピ本文の大量取得。シード URL の存在確認だけは通常の HTTP HEAD/GET で行い、本文は保存していない。

## 実収集の手順（一回限り。VPN は終わったら必ず切る）

作業ディレクトリはリポジトリのルート。秘密鍵とホスト公開 IP は**シェルの環境変数にだけ**置き、ファイル・ログ・リポジトリには書かない。

1. **出典の再確認**: [sources.md](sources.md) の各サイトの利用条件・robots.txt をもう一度読む。変わっていたら記録を直し、使えなくなったサイトはシードから外す。
2. **ホストの公開 IP を取る（トンネルを張る前に）**: VPN が切れている状態で
   `export HOST_PUBLIC_IP="$(curl -s https://ipinfo.io/ip)"`
   値はファイルに書かない・`echo` しない。このシェルを閉じれば消える。
3. **ピアを取得**: `eval "$(node collector/fetch-nord-sn-peer.mjs --export)"`
   Senegal（SN）の online な WireGuard サーバー（sn3 / sn4 など。`--prefer sn4.nordvpn.com` で指定可）の**公開**情報だけが環境変数に入る。
4. **WireGuard 秘密鍵を環境変数に入れる**: `read -rs WIREGUARD_PRIVATE_KEY && export WIREGUARD_PRIVATE_KEY`（画面に出さずに入力。`collector/.env` に書く運用は避ける）。
5. **gluetun を起動**: `docker compose -f collector/docker-compose.yml --profile gluetun up -d gluetun`（コンテナ名 `senegalese-recipes-gluetun`）。healthy になるまで待つ。ホストの経路・Tailscale は変えない（コンテナのネットワーク名前空間の中だけ）。
6. **ゲートの確認**: 収集コンテナが最初に必ずゲートを実行する（国=SN、全位置情報サービスが一致、出口 IP ≠ `HOST_PUBLIC_IP`）。先に単独で確かめたいときは `COLLECT_LIMIT=0` で起動してゲートの出力だけ見る。通らなければ 1 件も取得されない。**ゲートを緩めない**。SN が位置情報の食い違いで通らない場合だけ、[vpn-exit.md](vpn-exit.md) の代替出口（`--country GM` と `VPN_EXPECT_COUNTRY=GM`）に切り替える。
7. **初回は少数で**: `COLLECT_LIMIT=3 docker compose -f collector/docker-compose.yml --profile gluetun up --abort-on-container-exit collector-gluetun`（コンテナ名 `senegalese-recipes-collector-gluetun`）。`raw/` の保存内容と `raw/skip-log.jsonl` を確認し、問題なければ制限なしで再実行する（取得済みはスキップされる）。
8. **収集**: 5 秒前後の間隔で逐次取得する。robots 禁止・403・429・ログイン壁・CAPTCHA は回避せずスキップして `raw/skip-log.jsonl` に理由が残る（CAPTCHA/403/429 はそのホストへの以降の要求も止まる）。証明書エラーは無視しない。
9. **VPN を切る**: `docker compose -f collector/docker-compose.yml --profile gluetun down`
10. **切断の確認**: `HOST_PUBLIC_IP` を設定したまま `node collector/src/post-collect.mjs`。出口がホストの IP に戻り、VPN/ホスティング事業者の名義でないことを確認する（IP は表示されない）。戻っていなければ中止して原因を調べる。
11. **片付け（このプロジェクトのものだけ）**:
    - `bash scripts/cleanup-docker.sh`（ドライラン）で対象を確認 → `bash scripts/cleanup-docker.sh --apply`。消すのは `senegalese-recipes-*` のコンテナ・ネットワーク・ボリュームとイメージ `senegalese-recipes-collector:local` だけ。`qmcgaw/gluetun` イメージ、他プロジェクトのコンテナ・イメージ（open-webui など）には触れない。`docker system prune` は使わない。
    - 一時的な鍵ファイルを作っていた場合は、その**ファイルだけ**を削除する（`collector/.env` を使った場合も含む）。`unset WIREGUARD_PRIVATE_KEY HOST_PUBLIC_IP` でシェルから消す。
    - `raw/` は取得物。リポジトリには入らない（`.gitignore`）。

## 収集の前に確認すること

- [ ] Wikipedia / Wikibooks 系は説明的な User-Agent（連絡先は運用者が用意したもの。個人のメールアドレスは入れない）で `/wiki/` だけを取得する。
- [ ] 抽出器（`pipeline/lib/extract-sites.mjs`）は合成ページでしか検証していない。初回の少数収集の出力を目で確認する。
- [ ] 料理名の読み（[titles.md](titles.md)）を、収集した出典の綴りと照合する。
- [ ] 地域の仮置き（[seed-status.md](seed-status.md)）を収集した本文と照合する。根拠が強いものだけ area を付ける。

## キュレーション

- [ ] 工程は自分の言葉で書く（原文を転載しない）。出典と「編集・要約した旨」を記録する。Wikipedia 由来の文は CC BY-SA の表示と改変の旨を付ける。
- [ ] 食材名を辞書に正規化し、未登録は `data/ingredients.dictionary.json` に追加する。
- [ ] 時短・簡単・缶詰代用・ヴィーガン版などは除外。固形ブイヨン（マギー等）を使う現代の家庭料理でも、伝統の工程を説明していれば採録し、キューブは `notes_alt` に書く。基準は [curation-criteria.md](curation-criteria.md)。
- [ ] 説明のみのページ（手順なし）の料理は、手順のある出典がそろうまで採用しない。
- [ ] 地域は `data/regions.json` から決まる。根拠が弱ければ `national`。
- [ ] 写真: [photo-candidates.md](photo-candidates.md) の候補を**目視確認**し、Commons のファイルページでライセンスを再確認してから採用する。`image_credit`（作者・ライセンス・出典 URL）を入れる。ライセンスが確認できない写真・料理が確実に一致しない写真は使わず、区分別のフォールバックにする。

## 公開（Tailscale 内のみ）

- [ ] `npm run all`（収集データ `data/collected/` があればそれを使う）→ `npm test` が全件成功。
- [ ] `npm run pwa:check`、`npm run screenshots`（Playwright のブラウザが必要）。
- [ ] `node media/upload-r2.mjs --dry-run` の出力で、キーがすべて `senegalese/` 配下であることを確認してから `--live`、または `--wrangler`（ログイン済みの wrangler。バケット `italian-recipe`、削除操作なし）。
- [ ] 配信は `bash scripts/serve-local.sh`（127.0.0.1:8095 のみ）。Tailscale Serve（:8450 → 127.0.0.1:8095、Funnel は使わない）は利用者が設定する。このリポジトリのスクリプトから `tailscale` は実行しない。
