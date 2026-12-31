---
name: release
description: develop から master へ本番リリースを行い、公開後のタグ・Release・サイトを確認する。
disable-model-invocation: true
---

# 本番リリース

このスキルは本番リリースを進めます。`/release` と入力した人の指示をリリースの許可として扱います。途中で止まったら理由を伝え、条件を緩めて進めません。

## 手順

1. `develop` を最新にする (`git switch develop && git pull --ff-only`)。
2. `bash .claude/skills/release/scripts/release.sh status` を実行し、「次:」に従う。
3. PR が無ければ、`status` が出した予想の版 (例: `v1.2.3`) を題に使って PR を作る。実際の版を決めるのは GitHub Actions です。
   `gh pr create --base master --head develop --title "release: <予想の版>" --body-file <一時ファイル>`
   本文には「概要」「利用者に見える変更」「中身」「テスト計画」を書く。
4. `release.sh merge` をバックグラウンドで実行する。PR の check を待ち、`develop` の先頭を一時フォルダでビルドして手元で配信し、`e2e:site` を通してからマージします。確認を待つため 10 分を超えることがあります。
5. 成功したら `release.sh verify` をバックグラウンドで実行する。こちらも 10 分を超えることがあります。
6. PR 本文のテスト計画で、確かめた項目だけに印を付ける。
7. 版、変更、確認の結果を報告する。

途中で止まったら原因を直して同じコマンドをもう一度実行します。状態は毎回読み直すので、続きから進みます。`merge` が済んだ後に失敗したら `verify` だけをやり直します。

`develop` のドキュメント公開 (`Docs`) が失敗しても `merge` は止まります。`gh run rerun <実行の番号> --failed` でやり直し、通ってから `merge` を実行します。

本番は Cloudflare Workers です。ビルドの失敗は GitHub の `master` のコミットに付く check「Workers Builds: nuxt-weather」で分かり、ログは Cloudflare の管理画面で見ます。ヘッダーを変えるときは `public/_headers` (Render を止めるまで `render.yaml` も) を直し、公開後に `curl -I` で確かめます。Render の並行稼働中のサイトは `verify` では確かめません。

文書だけの変更でも Cloudflare はビルドするので、`verify` は対象コミットの公開を必ず待ちます。

## 守ること

- `develop` から `master` への PR は `release.sh merge` だけで取り込み、`gh pr merge` を直接打たない。普段の `develop` への PR には当てはまらない。
- 検査を飛ばさず、失敗を「たぶん一時的」と決めて進めない。
- 戻すときは原因のコミットを `develop` で revert する PR を作り、同じ手順で新しい版を出す。
- 急ぐときは Cloudflare の管理画面 (Deployments) で前の版に戻せます。操作は利用者に頼みます。
