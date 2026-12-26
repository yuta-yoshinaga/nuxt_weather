---
trigger: always_on
---

# 委譲タスク契約

- commit しない。未コミット変更を保持し、`git reset`、`git checkout --`、`git stash`、`git restore`、`git push` をしない。.agents/hooks.json の hook が機械的にブロックする。
- 一時ファイルを作ったら作業終了時に削除する。
- 実装の追加・変更には単体試験を同じ変更に含める。
- 報告前に lint、typecheck、対象 test、build を実際に実行し、終了コードを報告する。
- 否定対照を入れたら必ず元に戻し、復元後に試験を再実行する。
- コマンドが起動しない問題と、起動した検査の失敗を区別する。
- 最後に `git status --porcelain` と `git log --oneline -1` を報告する。
- 指示条件が誤りだと思ったら条件に合わせて変更せず、理由を報告して停止する。
