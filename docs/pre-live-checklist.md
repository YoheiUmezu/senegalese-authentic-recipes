# 第2段階（収集・本番化）チェックリスト

> 第2段階は実施済み（採録 45・写真 20・R2 186 点）。以下は再実行時の手順として残す。

第1段階では、次のものを**実行していない**: docker、Docker Desktop の起動、VPN、WireGuard 鍵の取得、R2 へのアップロード、wrangler、tailscale、git push、レシピ本文の大量取得。シード URL の存在確認だけは通常の HTTP HEAD/GET で行い、本文は保存していない。

## 収集の前

- [ ] [sources.md](sources.md) の各サイトの条件を再確認する（特に Mama's Lebanese Kitchen: 利用条件のページが無い。公開する前に運営者へ問い合わせる）。
- [ ] Wikipedia / Wikibooks は説明的な User-Agent（Wikimedia は連絡先の明記を求める。個人のメールアドレスは入れず、運用者が用意した連絡先を使う）で、`/wiki/` だけを取得する（`/w/`・`/api/` は robots で禁止）。
- [ ] `collector/.env` に NordVPN の WireGuard 秘密鍵を入れる（`.env.example` はプレースホルダのみ。**値はコミットしない・ログに出さない**）。
- [ ] ピアを取得: `eval "$(node collector/fetch-nord-cy-peer.mjs --export)"`（公開 API・公開鍵のみ。キプロス（CY）の国 ID は公開 API から実行時に引く）。
- [ ] **トンネルを張る前に** ホストの公開 IP を `HOST_PUBLIC_IP` に入れる（値はファイル・ログに残さない）。
- [ ] ゲート（国=CY かつ出口 IP ≠ `HOST_PUBLIC_IP`）が通る。通らなければ 1 件も取得されない。
- [ ] 初回は `COLLECT_LIMIT=3` で実行し、`raw/` の保存内容と `skip-log.jsonl` を確認する。
- [ ] 抽出器（`pipeline/lib/extract-sites.mjs`）の出力を目で確認する。**セレクタは合成ページでしか検証していない。**
- [ ] 料理名の読み（[titles.md](titles.md)）を、収集した出典の転写と照合する。
- [ ] 地域の仮置き（[seed-status.md](seed-status.md)）を収集した本文と照合する。根拠が強いものだけ area を付ける。

## キュレーション

- [ ] 工程は自分の言葉で書く（原文を転載しない）。出典と「編集・要約した旨」を記録する。Wikipedia/Wikibooks 由来の文は CC BY-SA 4.0 の表示と改変の旨を付ける。
- [ ] 食材名を辞書に正規化し、未登録は `data/ingredients.dictionary.json` に追加する。
- [ ] 説明のみのページ（手順なし）の料理は、手順のある出典がそろうまで採用しない。
- [ ] 地域は `data/regions.json` から決まる。根拠が弱ければ `national`。
- [ ] 写真: [photo-candidates.md](photo-candidates.md) の候補を**目視確認**し、Commons のファイルページでライセンスを再確認してから採用する。`image_credit`（作者・ライセンス・出典 URL）を入れる。Mama's Lebanese Kitchen の写真は使わない。

## 公開（Tailscale 内）

- [ ] `npm run all`（収集データがあればそれを使う）→ `npm test` が全件成功。
- [ ] `npm run pwa:check`、`npm run screenshots`（Playwright のブラウザが必要）。
- [ ] `node media/upload-r2.mjs --dry-run` の出力で、キーがすべて `lebanese/` 配下であることを確認してから `--live`（`R2_*` 環境変数が必要）。
- [ ] 配信は `bash scripts/serve-local.sh`（127.0.0.1:8094）。Tailscale Serve（:8448 → 127.0.0.1:8094、Funnel は使わない）は利用者が設定する。
- [ ] 後片付け: `bash scripts/cleanup-docker.sh`（このプロジェクトのリソースだけ）。
