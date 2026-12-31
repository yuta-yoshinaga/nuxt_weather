# 作業ガイド

## 環境とコマンド

- Node.js の版は `.node-version` に書き、CI と Render はそこから読む。Render の環境変数 `NODE_VERSION` は `.node-version` より優先されるため設定しない。npm 11 を使い、依存関係は `package-lock.json` に合わせ `npm ci` で入れる。
- lock は npm 11 (Node 24 と 26 に付属) で更新する。Renovate にも `renovate.json` の `constraints` で npm 11 を使わせる。npm 10 の `npm ci` はそれを拒否することがある。
- Nuxt 4.7 の SPA (`ssr: false`)、Pinia 4、Vitest 5、`@nuxt/test-utils`、`vue-tsc`、ESLint 10。
- `npm run dev` は開発サーバー、`npm run preview` は生成物のプレビュー。
- `npm run lint`、`npm run typecheck`、`npm run test`、`npm run build` を使う。`npm run build` は本番と同じ静的生成を行い、`.output/public` に出力する。
- `npm run docs` は TSDoc から API ドキュメントを `docs-dist` に作り、`npm run docs:check` は説明の書き忘れだけを調べる (CI の typecheck ジョブでも動く)。`develop` に入るたびに https://yuta-yoshinaga.github.io/nuxt_weather/ へ公開する。
- `npm run e2e` は静的生成後に Playwright のブラウザ試験を実行する。初回は `npx playwright install --only-shell chromium` でブラウザを入れる。
- `SITE_URL=<URL> npm run e2e:site` は公開中のサイトか手元のビルドを本物の API で確かめる。CI では動かさない。画面の構造や文言 (見出し、ボタン名) を変える PR では、出す前に手元のビルド (`npm run build` の後に `PORT=4391 node scripts/serve-static.mjs`) に対して実行する。
- 本番は Render の Static Site (`npx nuxt generate` の `.output/public`)。
- 本番サイトの設定と保護用ヘッダーは `render.yaml` (Render の Blueprint `nuxt-weather`、`develop` を読む) に書く。自動同期は切ってあり、変更は Render で手動同期して反映する。管理画面での変更は、ファイルと食い違うと次の同期で上書きされる。ヘッダーはファイルから消してもサイトには残るので、管理画面でも消す。
- Cloudflare Workers へ移行中で、Render と並行稼働している。設定は `wrangler.jsonc`。Cloudflare の Workers Builds が `master` への push でビルドして公開する (枝とコマンドは Cloudflare の管理画面で設定)。Worker の `name` は URL になり、変えると利用者の登録地域が消えるので変えない。Render を止めるまで、配信ヘッダーの変更は `render.yaml` と `public/_headers` の両方に書く。
- サイトに関係するファイルの変更だけがデプロイされる。一覧は `render.yaml` の `buildFilter` にある。ビルドに使うファイルを追加するとき (Nuxt が自動で読む `plugins/`、`middleware/`、`modules/`、`app.vue` などを新しく作るときも) は、`buildFilter` の一覧に追加する。追加を忘れるとエラーも出ずにデプロイされない。反映には手動同期が要る。

## 構成

- `pages/index.vue` が URL の `?city=` と `?date=` を天気取得状態に合わせて補正し、`components/List.vue` と `components/Detail.vue` を切り替える。
- `stores/` は天気と登録した地域の状態・操作を管理する。
- `composables/useWeather.ts` はコンポーネント共通処理、`types/weather.ts` は天気型、`utils/consts.ts` は定数。
- `components/Parts/` は画面別の小さな部品、`assets/sass/` は Sass、`test/` は Vitest、`e2e/` は Playwright、`e2e-site/` は本物の API を使う Playwright。
- Bulma の部品は `assets/sass/bulma.scss` で必要なものだけを読み込む。新しい部品を使うときは同ファイルにも追加する。
- 天気 API は `https://weather.tsukumijima.net`（livedoor 天気互換、`nuxt.config.ts` の `runtimeConfig` で指定）。取得は store で `$fetch` を使う。試験では `mockNuxtImport` で `$fetch` を差し替えて外部通信を防ぐ。Nuxt 4 の自動 import は読み込み時に固定されるため、`vi.stubGlobal` は効かない。
- 週間予報は公式 API ではない気象庁 JSON を `stores/weekly.ts` で取得するため、データ形式が変わることがある。気温は選択区域ではなく代表観測所の予報値。
- `utils/weeklyTables.ts` は `node scripts/generate-weekly-tables.mjs` で作り直す。

## 試験方針

- 変更前に失敗する試験を追加し、実装後に通す TDD で進める。実装変更には同じ変更で単体試験を追加・更新する。
- 天気 fixture は `test/fixtures/weather.ts` の `makeWeather` を使う。
- 画面の目印は見出しなどの文言ではなく、`data-*` 属性か試験データの値にする。
- store に値を入れて `mountSuspended` するときは、同じ pinia を `global: { plugins: [pinia] }` で渡す。渡さないと別の store を見て、値を確かめないまま通る。
- 部品を作り直すときは、空の値、欠けた項目、切れ目のない長い文字の試験を足す。
- 分岐カバレッジは 80% 以上を保つ。`npm run coverage` で測り、CI の test ジョブは下回ると失敗する。
- コミット前に lint、typecheck、test、build を実行する。差分に応じて該当する対象試験も実行する。

## TSDoc

- `composables`、`stores`、`types`、`utils` で export するものと、その項目に日本語で書く。
- 名前と型で分かることは書かず、似たものとの違い、null や空になる場面、失敗したときの動きを書く。動きを変えたら同じ変更で説明も直す。
- 検査が見るのは書き忘れだけで、内容の古さは分からない。`.vue` は TypeDoc が読めないので対象外。

## Git と hooks

- 統合ブランチは `develop`。そこから `feature/` ブランチを作る。
- Conventional Commits を使う。commit、push、merge はユーザーが指示した場合だけ行う。
- 共通 hook は `go_trumpcards` の写し。直接直さず、同リポジトリで修正して `bash scripts/shared-hooks.sh sync <develop の SHA>` で取り込む。一覧は `.claude/hooks/shared-hooks.manifest`。`npm-gate`、`eslint-fix`、`lib/commit-scope.py` はこのリポジトリ独自。
- 共通 hook は `git commit -a`、`git commit <パス>`、`git add -A <パス>` も止めるため、先に `git add <ファイル>` する。`npm-gate` は衝突マーカーも調べる。
- `.claude/hooks/` の PreToolUse(Bash): `bulk-add-guard` (広範囲 add 拒否)、`git-restore-guard` (未コミット変更を捨てる復元拒否)、`proc-kill-guard`、`unquoted-heredoc-backtick-guard`、`worktree-branch-guard`、`commit-sanity`、`npm-gate` (commit 時に lint/typecheck/test を並列実行)。PostToolUse: `eslint-fix`。
- hook は `jq` と `python3` を必要とする。自己試験: `for t in .claude/hooks/*.test.sh .agents/hooks/*.test.sh .claude/skills/*/scripts/*.test.sh; do bash "$t" || exit 1; done`。
- `master` への push は `.github/workflows/release-tag.yml` が版上げとリリースを行う。
- 本番へのリリースは `/release` (`.claude/skills/release/`) の手順で行う。

## 更新の自動化

- npm、GitHub Actions、Node は Renovate (`renovate.json`) が毎週月曜の 0 時から 9 時に `develop` へ PR を作る。公開から 7 日待ち、自動では取り込まない。Node は `.node-version` を見て、新しい版が LTS になったら PR が出る。
- 脆弱性の修正は Dependabot が PR を作る。リポジトリの設定なので `dependabot.yml` は無くてよい。定期更新が二重になるため、`dependabot.yml` は足さない。
- 予定と保留は Issue「Dependency Dashboard」に一覧がある。閉じずに残す。
- リリースのときだけ動く Actions は PR の CI で試せないため、別の PR になる。

## 既知の負債

- `typedoc` 0.28 は `minimatch` 10 に頼り、脆弱性の報告が 2 件 (中程度) 出る。修正版の 11 では `matchOne` が無くなっていて TypeDoc が落ちるため、`overrides` では消せない。使うのはドキュメントを作るときだけで、サイトには入らない。対応した TypeDoc (TypeStrong/typedoc#3150) が出たら上げる。
- `package.json` の `overrides` で `@vercel/nft` 配下の `tar` を 8 系に上げ、脆弱性の報告を消している。`node-pre-gyp` は `tar` 7 までが前提で、8 では展開処理が動かないが、nft はその処理を使わない。`node-pre-gyp` が `tar` 8 に対応したら外す。
- 同じ `overrides` で `js-beautify` の `glob` を 14 系に、`editorconfig` と `readdir-glob` の `minimatch` を 11 系に上げ、脆弱性の報告を消している。それぞれの親パッケージが修正版 (`glob` 14.0.6 以降、`minimatch` 11.0.8 以降) に対応したら外す。
- 上げられずに保留しているメジャー更新 (2026-12-27 に試した結果)。条件がそろったら上げる。
  - TypeScript 7: `vue-tsc` と `typescript-eslint` が起動時に落ちる。`typescript-eslint` と `typedoc` の peer が 7 を含み、`vue-tsc` が 7 で動くようになったら上げる。上げるときは `renovate.json` の `packageRules` からも外す。
  - sass 2: ビルドは通るが、Vite の peer が `sass ^1.70.0` で範囲外になる。Vite の peer が 2 を含んだら上げる。上げるときは `renovate.json` の `packageRules` からも外す。
  - Nuxt 5: alpha のみ。安定版が出たら上げる。
