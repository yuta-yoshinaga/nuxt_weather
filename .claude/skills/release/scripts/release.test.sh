#!/usr/bin/env bash
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/../../../.." && pwd)
SCRIPT=$ROOT/.claude/skills/release/scripts/release.sh
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
ok=0
fail=0
check() {
  local name=$1 expected=$2 actual=$3 merged=$4 want_merged=$5
  if [[ $actual == "$expected" && $merged == "$want_merged" ]]; then
    echo "ok - $name"; ((ok+=1))
  else echo "FAIL - $name (exit=$actual expected=$expected merge=$merged expected_merge=$want_merged)"; ((fail+=1)); fi
}
setup() {
  CASE=$1
  local dir=$TMP/work-$CASE
  mkdir -p "$dir" "$TMP/bin-$CASE"
  git init --bare -q "$TMP/origin-$CASE.git"
  git clone -q "$TMP/origin-$CASE.git" "$dir" 2>/dev/null
  git -C "$dir" config user.email test@example.invalid
  git -C "$dir" config user.name Test
  mkdir -p "$dir/e2e-site"
  printf 'test\n' >"$dir/e2e-site/spec.ts"
  printf 'export default {}\n' >"$dir/playwright.site.config.ts"
  printf '{"name":"fixture"}\n' >"$dir/package.json"
  printf '{}\n' >"$dir/package-lock.json"
  cat >"$dir/render.yaml" <<'YAML'
services:
  - type: web
    name: nuxt-weather-static
    runtime: static
    repo: https://github.com/example/fixture
    branch: master
    autoDeployTrigger: commit
    buildFilter:
      paths:
        - package.json # コメント
        - "assets/**"
    headers:
      - path: /*
        name: X-Frame-Options
        value: DENY
    buildCommand: build
    staticPublishPath: .output/public
YAML
  if [[ $CASE == m-no-filter ]]; then sed -i '/buildFilter:/,+3d' "$dir/render.yaml"; fi
  if [[ $CASE == m-two-services ]]; then sed -n '/^  - type: web/,$p' "$dir/render.yaml" >"$TMP/service"; cat "$TMP/service" >>"$dir/render.yaml"; fi
  if [[ $CASE == m-no-service ]]; then sed -i '/^  - type: web/,$d' "$dir/render.yaml"; fi
  if [[ $CASE == m-ignored ]]; then sed -i '/paths:/a\      ignoredPaths: []' "$dir/render.yaml"; fi
  git -C "$dir" add .
  git -C "$dir" commit -qm 'chore: fixture'
  BASE=$(git -C "$dir" rev-parse HEAD)
  git -C "$dir" branch -M master
  git -C "$dir" push -q -u origin master
  git -C "$dir" checkout -qb develop
  if [[ $CASE != s-none ]]; then
    printf 'feature\n' >>"$dir/e2e-site/spec.ts"
    if [[ $CASE == s-fix || $CASE == s-none ]]; then git -C "$dir" commit -qam 'fix: sample';
    elif [[ $CASE == s-major ]]; then git -C "$dir" commit -q -am 'feat: sample' -m 'BREAKING CHANGE: test major bump';
    else git -C "$dir" commit -qam 'feat: sample'; fi
  fi
  git -C "$dir" push -q -u origin develop
  git -C "$dir" fetch -q origin
  HEAD=$(git -C "$dir" rev-parse origin/develop)
  export CASE HEAD TEST_TARGET="$(git -C "$dir" rev-parse origin/master)" TEST_SITE_SHA="$BASE" TEST_ORIGIN="$TMP/origin-$CASE.git" TEST_DIR="$dir" TEST_LOG="$TMP/log-$CASE"
  : >"$TEST_LOG"
  mkdir -p "$TMP/bin-$CASE"
  cat >"$TMP/bin-$CASE/gh" <<'GH'
#!/usr/bin/env bash
printf 'gh %s\n' "$*" >>"$TEST_LOG"
  if [[ $1 == pr && $2 == list ]]; then
  if [[ $CASE == m-no-pr || $CASE == s-feat || $CASE == s-fix || $CASE == s-none || $CASE == s-version || $CASE == s-major ]]; then echo '[]';
  elif [[ $CASE == m-stale-head ]]; then echo '[{"number":7,"headRefOid":"0000000000000000000000000000000000000000"}]';
  else printf '[{"number":7,"headRefOid":"%s"}]\n' "$HEAD"; fi
elif [[ $1 == api ]]; then
  case $CASE in m-empty-required) :;; m-push-only) printf 'Build\n';; *) printf 'Build\nLint\n';; esac
elif [[ $1 == pr && $2 == checks ]]; then
  n=0; [[ -f "$TEST_LOG.checks" ]] && n=$(cat "$TEST_LOG.checks"); n=$((n+1)); echo "$n" >"$TEST_LOG.checks"
  case $CASE in
    m-pending) echo '[{"name":"Build","bucket":"pending","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"}]';;
    m-pending-pass) if ((n == 1)); then echo '[{"name":"Build","bucket":"pending","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"}]'; else echo '[{"name":"Build","bucket":"pass","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"}]'; fi;;
    m-fail) echo '[{"name":"Build","bucket":"fail","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"}]';;
    m-optional-fail) echo '[{"name":"Build","bucket":"pass","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"},{"name":"Extra","bucket":"fail","event":"push"}]';;
    m-optional-pending) echo '[{"name":"Build","bucket":"pass","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"},{"name":"Extra","bucket":"pending","event":""}]';;
    m-unreadable-pass) if ((n == 1)); then exit 1; else echo '[{"name":"Build","bucket":"pass","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"}]'; fi;;
    m-push-only) echo '[{"name":"Build","bucket":"pass","event":"push"},{"name":"Lint","bucket":"pass","event":"push"}]';;
    m-missing-required) echo '[{"name":"Build","bucket":"pass","event":"pull_request"}]';;
    *) echo '[{"name":"Build","bucket":"pass","event":"pull_request"},{"name":"Lint","bucket":"pass","event":"pull_request"}]';;
  esac
elif [[ $1 == pr && $2 == merge ]]; then echo yes >"$TEST_LOG.merged"
elif [[ $1 == pr && $2 == view ]]; then
  [[ $* == *mergeCommit* ]] && echo '{"mergeCommit":{"oid":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}}' || echo MERGED
elif [[ $1 == release && $2 == view ]]; then
  [[ $CASE == v-draft ]] && echo '{"isDraft":true}' || echo '{"isDraft":false}'
else exit 1; fi
GH
  cat >"$TMP/bin-$CASE/curl" <<'CURL'
#!/usr/bin/env bash
echo "curl $*" >>"$TEST_LOG"
case $CASE in
  m-wrong-id|v-site-timeout) echo '{"id":"0000000000000000000000000000000000000000"}';;
  v-doc-change|v-non-ancestor|v-nested-site|v-single-site) echo "{\"id\":\"$TEST_SITE_SHA\"}";;
  *) if [[ $* == *127.0.0.1* ]]; then echo "{\"id\":\"$HEAD\"}"; else echo "{\"id\":\"${TEST_TARGET:-$HEAD}\"}"; fi;;
esac
CURL
  cat >"$TMP/bin-$CASE/npm" <<'NPM'
#!/usr/bin/env bash
echo "npm $* SITE_URL=${SITE_URL:-}" >>"$TEST_LOG"
echo "$PWD npm" >>"$TEST_LOG.cwd"
case "$CASE $*" in
  'm-npm-fail ci --include=dev'|*'e2e-fail run e2e:site') exit 1;;
  'm-dirty ci --include=dev') if [[ -e untracked.txt ]] || grep -q dirty e2e-site/spec.ts; then exit 1; fi;;
  'm-advance run e2e:site') echo more >>"$TEST_DIR/e2e-site/spec.ts"; git -C "$TEST_DIR" commit -qam 'feat: more'; git -C "$TEST_DIR" push -q origin develop;;
  'm-term run e2e:site') kill -TERM "$PPID"; kill -TERM "$(ps -o ppid= -p "$PPID" | tr -d ' ')";;
esac
exit 0
NPM
  cat >"$TMP/bin-$CASE/npx" <<'NPX'
#!/usr/bin/env bash
echo "npx $* RENDER_GIT_COMMIT=${RENDER_GIT_COMMIT:-}" >>"$TEST_LOG"
echo "$PWD npx" >>"$TEST_LOG.cwd"
[[ $CASE != m-generate-fail ]]
NPX
  cat >"$TMP/bin-$CASE/node" <<'NODE'
#!/usr/bin/env bash
echo "node $* PORT=${PORT:-}" >>"$TEST_LOG"
echo "$PWD node" >>"$TEST_LOG.cwd"
echo "$$" >"$TEST_LOG.server"
[[ $CASE != m-server-dies ]] || exit 1
exec sleep 20
NODE
  chmod +x "$TMP/bin-$CASE/"*
  PATH="$TMP/bin-$CASE:$PATH"; export PATH
  cd "$dir" || exit 1
}
run_case() {
  # reason は出力に必ず含まれる文。別の理由で止まった場合を合格にしない
  local name=$1 command=$2 expected=$3 want_merged=$4 reason=$5
  shift 5
  setup "$name"
  if [[ $command == verify ]]; then git -C "$TEST_DIR" checkout -q master; fi
  case $name in v-doc-change|v-nested-site|v-single-site)
    case $name in
      v-doc-change) echo docs >"$TEST_DIR/README.md";;
      v-nested-site) mkdir -p "$TEST_DIR/assets/a"; echo x >"$TEST_DIR/assets/a/b.scss";;
      v-single-site) echo '{"name":"fixture","private":true}' >"$TEST_DIR/package.json";;
    esac
    git -C "$TEST_DIR" add .
    git -C "$TEST_DIR" commit -qm 'chore: update'
    git -C "$TEST_DIR" push -q origin master
    TEST_TARGET=$(git -C "$TEST_DIR" rev-parse HEAD); export TEST_TARGET;;
  esac
  if [[ $name == v-non-ancestor ]]; then
    tree=$(git -C "$TEST_DIR" rev-parse "$TEST_TARGET^{tree}")
    TEST_SITE_SHA=$(printf 'unrelated\n' | git -C "$TEST_DIR" commit-tree "$tree")
    export TEST_SITE_SHA
  fi
  for arg in "$@"; do case $arg in tag|oldtag) git -C "$TEST_DIR" tag -a v1.2.3 -m tag "$TEST_TARGET"; git -C "$TEST_DIR" push -q origin v1.2.3;; wrongtag) git -C "$TEST_DIR" tag -a v1.2.3 -m tag "$HEAD"; git -C "$TEST_DIR" push -q origin v1.2.3;; uncommitted) echo dirty >>"$TEST_DIR/e2e-site/spec.ts"; echo x >"$TEST_DIR/untracked.txt";; esac; done
  local output actual merged=no tmpdir=$TMP/tmp-$name
  mkdir -p "$tmpdir"
  local timeout=0
  [[ $name == m-pending-pass || $name == m-unreadable-pass ]] && timeout=5
  output=$(TMPDIR=$tmpdir RELEASE_LOCAL_PORT=4999 RELEASE_LOCAL_WAIT_SECONDS=2 RELEASE_POLL_SECONDS=0 RELEASE_TIMEOUT_SECONDS=$timeout bash "$SCRIPT" "$command" 2>&1); actual=$?
  OUTPUT=$output
  [[ -f "$TEST_LOG.merged" ]] && merged=yes
  if [[ $actual != "$expected" ]]; then echo "$output" >&2; fi
  check "$name" "$expected" "$actual" "$merged" "$want_merged"
  if grep -qF -- "$reason" <<<"$output"; then check "$name の理由" 0 0 no no; else echo "$output"; check "$name の理由" 0 1 no no; fi
  if [[ $command == merge ]]; then
    # 一時の worktree、フォルダ、サーバーを残さず、ビルドと検査はその worktree だけで動かす
    local left=0
    (( $(git -C "$TEST_DIR" worktree list | wc -l) == 1 )) || left=1
    [[ -z $(ls -A "$tmpdir") ]] || left=1
    if [[ -f $TEST_LOG.server ]] && kill -0 "$(cat "$TEST_LOG.server")" 2>/dev/null; then left=1; fi
    if [[ -f $TEST_LOG.cwd ]] && grep -qv "^$tmpdir/.*/worktree " "$TEST_LOG.cwd"; then left=1; fi
    check "$name の片付けと場所" 0 "$left" no no
  fi
  if [[ $name == s-feat ]]; then
    if grep -q '予想の版: v0.1.0' <<<"$output" && grep -q '次: PR 作成' <<<"$output"; then check 'status feat minor' 0 0 no no; else check 'status feat minor' 0 1 no no; fi
  elif [[ $name == s-fix ]]; then
    if grep -q '予想の版: v0.0.1' <<<"$output"; then check 'status patch' 0 0 no no; else check 'status patch' 0 1 no no; fi
  elif [[ $name == s-version ]]; then
    if grep -q '予想の版: v1.3.0' <<<"$output"; then check 'status latest tag baseline' 0 0 no no; else check 'status latest tag baseline' 0 1 no no; fi
  elif [[ $name == s-major ]]; then
    if grep -q '予想の版: v2.0.0' <<<"$output"; then check 'status breaking major' 0 0 no no; else check 'status breaking major' 0 1 no no; fi
  elif [[ $name == s-none ]]; then
    if grep -q '次: verify' <<<"$output"; then check 'status no difference' 0 0 no no; else check 'status no difference' 0 1 no no; fi
  elif [[ $name == s-pr ]]; then
    if grep -q 'PR #7 head' <<<"$output" && grep -q '次: merge' <<<"$output" && grep -q '必須' <<<"$output"; then check 'status open PR' 0 0 no no; else check 'status open PR' 0 1 no no; fi
  fi
}

logged() { if grep -qF -- "$2" "$TEST_LOG"; then check "$1" 0 0 no no; else cat "$TEST_LOG"; check "$1" 0 1 no no; fi; }

run_case m-success merge 0 yes '次: verify'
logged 'merge の引数' "pr merge 7 --merge --match-head-commit $HEAD"
logged '依存を入れる' 'npm ci --include=dev'
logged 'head の id でビルドする' "npx nuxt generate RENDER_GIT_COMMIT=$HEAD"
logged '指定のポートで配信する' 'node scripts/serve-static.mjs PORT=4999'
logged 'merge は手元の配信を検査する' 'npm run e2e:site SITE_URL=http://127.0.0.1:4999'
logged 'CDN を避けて読む' '/_nuxt/builds/latest.json?t='
run_case m-no-pr merge 1 no 'PR は 0 件です'
run_case m-stale-head merge 1 no 'origin/develop'
run_case m-npm-fail merge 1 no 'npm ci が失敗しました'
run_case m-generate-fail merge 1 no 'nuxt generate が失敗しました'
run_case m-server-dies merge 1 no '静的サーバーが起動直後に終了しました'
run_case m-wrong-id merge 1 no 'コミット id が一致しません'
run_case m-advance merge 1 no '試験後に origin/develop が進みました'
run_case m-term merge 143 no 'Preparing worktree'
run_case m-no-filter merge 1 no 'buildFilter が 1 つ必要です'
run_case m-no-service merge 1 no 'buildFilter が 1 つ必要です'
run_case m-two-services merge 1 no 'buildFilter が 1 つ必要です'
run_case m-ignored merge 1 no 'ignoredPaths があります'
run_case m-pending merge 1 no '全部の checkを待ちましたが'
run_case m-optional-pending merge 1 no '全部の checkを待ちましたが'
run_case m-fail merge 1 no '失敗またはキャンセルされた check'
run_case m-optional-fail merge 1 no '失敗またはキャンセルされた check'
run_case m-missing-required merge 1 no '全部の checkを待ちましたが'
run_case m-push-only merge 1 no '全部の checkを待ちましたが'
run_case m-empty-required merge 1 no '必須 check の一覧が空です'
run_case m-e2e-fail merge 1 no '試験用 worktree の e2e:site が失敗しました'
run_case m-dirty merge 0 yes '次: verify' uncommitted
run_case m-pending-pass merge 0 yes '次: verify'
run_case m-unreadable-pass merge 0 yes '次: verify'
run_case v-success verify 0 no 'リリース完了: v1.2.3' tag
logged 'verify は本番を検査する' 'npm run e2e:site SITE_URL=https://nuxt-weather-static.onrender.com'
logged 'verify も CDN を避けて読む' 'https://nuxt-weather-static.onrender.com/_nuxt/builds/latest.json?t='
if grep -qF 'サイトの変更がない' <<<"$OUTPUT"; then check '同じコミットなら知らせない' 0 1 no no; else check '同じコミットなら知らせない' 0 0 no no; fi
run_case v-dirty verify 1 no '検査ファイルが origin/master' tag uncommitted
run_case v-non-ancestor verify 1 no '本番サイトのコミット idを待ちましたが' tag
run_case v-single-site verify 1 no '本番サイトのコミット idを待ちましたが' tag
run_case v-no-tag verify 1 no 'vX.Y.Z タグを待ちましたが'
run_case v-wrong-tag verify 1 no 'vX.Y.Z タグを待ちましたが' wrongtag
run_case v-draft verify 1 no 'GitHub Releaseを待ちましたが' tag
run_case v-site-timeout verify 1 no '本番サイトのコミット idを待ちましたが' tag
run_case v-doc-change verify 0 no 'サイトの変更がないので' tag
run_case v-nested-site verify 1 no '本番サイトのコミット idを待ちましたが' tag
run_case v-e2e-fail verify 1 no '本番サイトの e2e:site が失敗しました' tag
run_case s-pr status 0 no '次: merge'
run_case s-feat status 0 no '次: PR 作成'
run_case s-fix status 0 no '次: PR 作成'
run_case s-version status 0 no '次: PR 作成' oldtag
run_case s-major status 0 no '次: PR 作成' oldtag
run_case s-none status 0 no '次: verify'

actual_paths=$(awk '/^    buildFilter:/{in_filter=1; next} in_filter && /^      paths:/{in_paths=1; next} in_paths && /^        - /{sub(/^        - /, ""); print; next} in_paths && /^      [^ ]/{in_paths=0} in_filter && /^    [^ ]/{in_filter=0}' "$ROOT/render.yaml")
[[ -n $actual_paths && $(grep -c '^    buildFilter:' "$ROOT/render.yaml") == 1 ]]; check '本物の buildFilter 一覧' 0 $? no no
while IFS= read -r path; do
  [[ -n $path ]] || continue
  if git -C "$ROOT" ls-files -z ":(glob)$path" | grep -q .; then :; else check "buildFilter の実在パス $path" 0 1 no no; fi
done <<<"$actual_paths"
echo "$ok ok, $fail FAIL"
(( fail == 0 ))
