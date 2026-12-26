# 作業ガイド

## 環境とコマンド

- Node.js 22 と npm を使う。依存関係は `package-lock.json` に合わせ `npm ci` で入れる。
- 依存を変えたら `npx npm@10 install --package-lock-only` で lock を整える。新しい npm だけで作った lock は、Node 22 付属の npm 10 の `npm ci` (CI と Docker) が拒否することがある。
- Nuxt 3.18 の SPA (`ssr: false`)、Pinia、Vitest 3、`@nuxt/test-utils`、`vue-tsc`、ESLint 8。
- `npm run dev` は開発サーバー、`npm run preview` は生成物のプレビュー、`npm run start` は本番サーバー。
- `npm run lint`、`npm run typecheck`、`npm run test`、`npm run build` を使う。
- Docker の起動手順は `README.md` を参照。

## 構成

- `pages/index.vue` が Pinia の `stores/weather.ts` にある表示状態を使い、`components/List.vue` と `components/Detail.vue` を切り替える。
- `composables/useWeather.ts` はコンポーネント共通処理、`types/weather.ts` は天気型、`utils/consts.ts` は定数。
- `components/Parts/` は画面別の小さな部品、`assets/sass/` は Sass、`test/` は Vitest。
- 天気 API は `https://weather.tsukumijima.net`（livedoor 天気互換、`nuxt.config.ts` の `runtimeConfig` で指定）。取得は store で `$fetch` を使う。試験では `$fetch` を必ず stub し、外部通信を発生させない。

## 試験方針

- 変更前に失敗する試験を追加し、実装後に通す TDD で進める。実装変更には同じ変更で単体試験を追加・更新する。
- 天気 fixture は `test/fixtures/weather.ts` の `makeWeather` を使う。
- 分岐カバレッジ 80% 以上を目標にする。
- コミット前に lint、typecheck、test、build を実行する。差分に応じて該当する対象試験も実行する。

## Git と hooks

- 統合ブランチは `develop`。そこから `feature/` ブランチを作る。
- Conventional Commits を使う。commit、push、merge はユーザーが指示した場合だけ行う。
- `.claude/hooks/` の PreToolUse(Bash): `bulk-add-guard` (広範囲 add 拒否)、`git-restore-guard` (未コミット変更を捨てる復元拒否)、`proc-kill-guard`、`unquoted-heredoc-backtick-guard`、`worktree-branch-guard`、`commit-sanity`、`npm-gate` (commit 時に lint/typecheck/test を並列実行)。PostToolUse: `eslint-fix`。
- hook は `jq` と `python3` を必要とする。自己試験: `for t in .claude/hooks/*.test.sh; do bash "$t" || exit 1; done`。
- `master` への push は `.github/workflows/release-tag.yml` が版上げとリリースを行う。

## 既知の負債

- `components/Parts/Common/Box.vue` に `v-html` があり、外部 API 値を HTML として表示する (lint warning 1 件)。新たに `v-html` を追加しない。
- README は都道府県変更後に地域が未選択と記載する一方、実装は先頭の地域を自動選択する。どちらが正しいか未決定。勝手に変更しない。
