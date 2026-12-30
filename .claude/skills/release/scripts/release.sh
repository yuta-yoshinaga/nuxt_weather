#!/usr/bin/env bash
set -uo pipefail

PROD_URL=https://nuxt-weather-static.onrender.com
INSPECT_PATHS=(e2e-site/ playwright.site.config.ts package.json package-lock.json)
SITE_PATHS=()
POLL_SECONDS=${RELEASE_POLL_SECONDS:-10}
TIMEOUT_SECONDS=${RELEASE_TIMEOUT_SECONDS:-900}

usage() {
  echo '使い方: bash .claude/skills/release/scripts/release.sh {status|merge|verify}' >&2
}
stop() { echo "停止: $*" >&2; exit 1; }
command -v git >/dev/null 2>&1 || stop 'git が見つかりません'
case ${1:-} in status|merge|verify) ;; *) usage; exit 2 ;; esac
git fetch origin || stop 'origin の取得に失敗しました'

wait_until() {
  local description=$1 start=$SECONDS
  shift
  while ! "$@"; do
    if (( SECONDS - start >= TIMEOUT_SECONDS )); then
      stop "${description}を待ちましたが、${TIMEOUT_SECONDS} 秒で確認できませんでした"
    fi
    echo "待機中: ${description}"
    sleep "$POLL_SECONDS"
  done
}

open_prs() {
  gh pr list --base master --head develop --state open --json number,headRefOid
}
required_checks() {
  gh api 'repos/{owner}/{repo}/branches/master/protection' -q '.required_status_checks.contexts[]'
}
site_id() {
  local response
  response=$(curl -fsS --max-time 15 "$1/_nuxt/builds/latest.json?t=$(date +%s%N)") || return 1
  jq -er '.id | select(type == "string" and test("^[0-9a-fA-F]{40}$"))' <<<"$response"
}
inspect_matches() { git diff --quiet "$1" -- "${INSPECT_PATHS[@]}"; }

load_site_paths() {
  local yaml service_count build_count ignored
  yaml=$(git show origin/develop:render.yaml) || stop 'origin/develop の render.yaml を読めません'
  local parsed
  parsed=$(awk '
    function unquoted_comment(value,    i, quote, ch) {
      quote=""
      for (i=1; i<=length(value); i++) {
        ch=substr(value, i, 1)
        if (quote != "") { if (ch == quote) quote=""; continue }
        if (ch == "\047" || ch == "\042") { quote=ch; continue }
        if (ch == "#" && (i == 1 || substr(value, i-1, 1) ~ /[[:space:]]/)) return substr(value, 1, i-1)
      }
      return value
    }
    function scalar(value) {
      value=unquoted_comment(value)
      sub(/^[[:space:]]+/, "", value); sub(/[[:space:]]+$/, "", value)
      if (value ~ /^".*"$/ || value ~ /^\047.*\047$/) value=substr(value, 2, length(value)-2)
      return value
    }
    /^  - type:/ { service++; build=0; paths=0; print "SERVICE"; next }
    service && /^    buildFilter:[[:space:]]*(#.*)?$/ { build++; print "BUILDFILTER"; paths=0; next }
    build && /^      ignoredPaths:/ { print "IGNORED"; next }
    build && /^      paths:[[:space:]]*(#.*)?$/ { paths=1; next }
    paths && /^        -[[:space:]]+/ { value=substr($0, index($0, "-")+1); value=scalar(value); if (value != "") print value; next }
    paths && /^      [^[:space:]#]/ { paths=0 }
  ' <<<"$yaml")
  local -a lines=() current=()
  mapfile -t lines <<<"$parsed"
  service_count=0; build_count=0; ignored=0
  for path in "${lines[@]}"; do
    if [[ $path == SERVICE ]]; then
      current=(); ((service_count+=1)); continue
    elif [[ $path == BUILDFILTER ]]; then
      ((build_count+=1)); continue
    elif [[ $path == IGNORED ]]; then ignored=1; continue
    fi
    current+=("$path")
  done
  (( service_count == 1 && build_count == 1 )) || stop 'render.yaml のサービスと buildFilter が 1 つ必要です'
  ((${#current[@]} > 0)) || stop 'render.yaml の buildFilter.paths が空です'
  (( ignored == 0 )) || stop 'render.yaml に ignoredPaths があります'
  SITE_PATHS=("${current[@]}")
}

site_deployment_matches() {
  local url=$1 target=$2 deployed pattern
  deployed=$(site_id "$url" 2>/dev/null) || return 1
  [[ $deployed == "$target" ]] && return 0
  git cat-file -e "$deployed^{commit}" 2>/dev/null || return 1
  git merge-base --is-ancestor "$deployed" "$target" || return 1
  local -a patterns=()
  for pattern in "${SITE_PATHS[@]}"; do patterns+=(":(glob)$pattern"); done
  git diff --quiet "$deployed" "$target" -- "${patterns[@]}" || return 1
  echo "サイトの変更がないので、公開中は ${deployed:0:7} のまま"
}

pr_data() {
  local data
  data=$(open_prs) || stop 'PR 一覧を GitHub から読めません'
  jq -e 'type == "array"' >/dev/null <<<"$data" || stop 'PR 一覧の JSON を読めません'
  PR_JSON=$data
  PR_COUNT=$(jq 'length' <<<"$data")
}

check_state() {
  local pr=$1 required_json checks name found
  required_json=$(required_checks 2>/dev/null) || stop '必須 check の一覧を GitHub から読めません'
  mapfile -t REQUIRED < <(printf '%s\n' "$required_json" | sed '/^[[:space:]]*$/d')
  ((${#REQUIRED[@]} > 0)) || stop '必須 check の一覧が空です'
  checks=$(gh pr checks "$pr" --json name,bucket,event 2>/dev/null || true)
  # 一時的に読めないときは、通ったことにせず待つ
  [[ -n $checks ]] && jq -e 'type == "array"' >/dev/null 2>&1 <<<"$checks" || return 1
  if jq -e 'any(.[]; .bucket == "fail" or .bucket == "cancel")' >/dev/null <<<"$checks"; then
    stop '失敗またはキャンセルされた check があります'
  fi
  # 必須でない check も、終わるまで待つ
  jq -e 'all(.[]; .bucket == "pass" or .bucket == "skipping")' >/dev/null <<<"$checks" || return 1
  for name in "${REQUIRED[@]}"; do
    found=$(jq --arg n "$name" '[.[] | select(.name == $n and .event == "pull_request" and .bucket == "pass")] | length' <<<"$checks")
    (( found > 0 )) || return 1
  done
}

predict_version() {
  local latest major minor patch commits candidate
  while IFS= read -r candidate; do
    if [[ $candidate =~ ^v([0-9]+)\.([0-9]+)\.([0-9]+)$ ]]; then latest=$candidate; break; fi
  done < <(git tag --list 'v[0-9]*.[0-9]*.[0-9]*' --sort=-v:refname)
  if [[ ${latest:-} =~ ^v([0-9]+)\.([0-9]+)\.([0-9]+)$ ]]; then
    major=${BASH_REMATCH[1]}; minor=${BASH_REMATCH[2]}; patch=${BASH_REMATCH[3]}
  else major=0; minor=0; patch=0; fi
  commits=$(git log --no-merges --format=%B origin/master..origin/develop)
  if grep -Eq '^[a-z]+(\([^)]*\))?!:|BREAKING CHANGE:' <<<"$commits"; then
    echo "v$((major+1)).0.0"
  elif grep -Eq '^feat(\([^)]*\))?:' <<<"$commits"; then
    echo "v${major}.$((minor+1)).0"
  else
    echo "v${major}.${minor}.$((patch+1))"
  fi
}

status_cmd() {
  pr_data
  if (( PR_COUNT > 0 )); then
    (( PR_COUNT == 1 )) || stop '開いている develop → master の PR が複数あります'
    local pr head checks
    pr=$(jq -r '.[0].number' <<<"$PR_JSON")
    head=$(jq -r '.[0].headRefOid' <<<"$PR_JSON")
    echo "PR #${pr} head ${head}"
    local required_json
    required_json=$(required_checks 2>/dev/null) || stop '必須 check の一覧を GitHub から読めません'
    mapfile -t REQUIRED < <(printf '%s\n' "$required_json" | sed '/^[[:space:]]*$/d')
    ((${#REQUIRED[@]} > 0)) || stop '必須 check の一覧が空です'
    checks=$(gh pr checks "$pr" --json name,bucket,event 2>/dev/null || true)
    if jq -e 'type == "array"' >/dev/null <<<"$checks"; then
      jq -r --argjson names "$(printf '%s\n' "${REQUIRED[@]}" | jq -R . | jq -s .)" '.[] as $row | "check: \($row.name) [\($row.event // "event不明")] \($row.bucket)\(if ($names | index($row.name)) then " 必須" else "" end)"' <<<"$checks"
    else echo 'check 状況: 読み取り不可'; fi
    echo '次: merge'
  elif [[ $(git rev-list --no-merges origin/master..origin/develop | wc -l) -gt 0 ]]; then
    git log --no-merges --oneline origin/master..origin/develop
    echo "予想の版: $(predict_version)"
    echo '次: PR 作成'
  else
    echo '次: verify (origin/master の先頭が公開済みか確認)'
  fi
}

merge_cmd() {
  pr_data
  (( PR_COUNT == 1 )) || stop "開いている develop → master の PR は ${PR_COUNT} 件です (1 件必要)"
  local pr head origin_head
  pr=$(jq -r '.[0].number' <<<"$PR_JSON")
  head=$(jq -r '.[0].headRefOid' <<<"$PR_JSON")
  origin_head=$(git rev-parse origin/develop) || stop 'origin/develop を読めません'
  [[ $head == "$origin_head" ]] || stop "PR head ${head} が origin/develop ${origin_head} と一致しません"
  load_site_paths
  wait_until '全部の check' check_state "$pr"
  check_build "$head"
  git fetch origin || stop 'マージ前の origin 取得に失敗しました'
  origin_head=$(git rev-parse origin/develop) || stop 'マージ前の origin/develop を読めません'
  [[ $origin_head == "$head" ]] || stop "試験後に origin/develop が進みました (${head} → ${origin_head})"
  gh pr merge "$pr" --merge --match-head-commit "$head" || stop 'PR の merge に失敗しました'
  local state merge_sha
  state=$(gh pr view "$pr" --json state -q .state) || stop 'merge 後の PR 状態を読めません'
  [[ $state == MERGED ]] || stop "PR が MERGED ではありません (state=${state})"
  merge_sha=$(gh pr view "$pr" --json mergeCommit -q .mergeCommit.oid) || stop 'merge commit を読めません'
  echo "merge commit: ${merge_sha}"
  echo '次: verify'
}

# Render の buildCommand と同じ手順で head をビルドし、手元で配信して検査する。
# 手元の未コミットのファイルが混ざらないように、別の worktree を使う。
check_build() {
  local head=$1 worktree='' server_pid='' local_port=${RELEASE_LOCAL_PORT:-4391} base='' actual_id=''
  base=$(mktemp -d) || stop '一時フォルダを作れません'
  worktree=$base/worktree
  cleanup_build() {
    local status=$?
    trap - EXIT INT TERM
    if [[ -n $server_pid ]]; then kill "$server_pid" 2>/dev/null || true; wait "$server_pid" 2>/dev/null || true; fi
    if [[ -n $worktree && -d $worktree ]]; then git worktree remove --force "$worktree" >/dev/null 2>&1 || true; fi
    [[ -z $base ]] || rm -rf "$base"
    return "$status"
  }
  trap cleanup_build EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM
  git worktree add --detach "$worktree" "$head" || stop '試験用 worktree を作れません'
  (cd "$worktree" && npm ci --include=dev) || stop '試験用 worktree の npm ci が失敗しました'
  (cd "$worktree" && RENDER_GIT_COMMIT="$head" npx nuxt generate) || stop '試験用 worktree の nuxt generate が失敗しました'
  (cd "$worktree" && export PORT="$local_port" && exec node scripts/serve-static.mjs) >"$base/server.log" 2>&1 &
  server_pid=$!
  local deadline=$((SECONDS + ${RELEASE_LOCAL_WAIT_SECONDS:-30}))
  while (( SECONDS < deadline )); do
    local process_state
    process_state=$(ps -o stat= -p "$server_pid" 2>/dev/null || true)
    [[ -n $process_state && $process_state != Z* ]] || stop '試験用の静的サーバーが起動直後に終了しました'
    actual_id=$(site_id "http://127.0.0.1:$local_port" 2>/dev/null || true)
    [[ $actual_id == "$head" ]] && break
    sleep 1
  done
  [[ $actual_id == "$head" ]] || stop '試験用サーバーのコミット id が一致しません'
  (cd "$worktree" && SITE_URL="http://127.0.0.1:$local_port" npm run e2e:site) || stop '試験用 worktree の e2e:site が失敗しました'
  cleanup_build
  trap - EXIT INT TERM
}

remote_tag_for() {
  local sha=$1 rows tag ref candidate
  rows=$(git ls-remote --tags origin) || return 1
  while read -r tag ref; do
    [[ $tag == "$sha" ]] || continue
    [[ $ref =~ ^refs/tags/(v[0-9]+\.[0-9]+\.[0-9]+)(\^\{\})?$ ]] || continue
    candidate=${BASH_REMATCH[1]}
    echo "$candidate"
    return 0
  done <<<"$rows"
  return 1
}
tag_exists_for() { TAG=$(remote_tag_for "$1") && [[ -n $TAG ]]; }
release_is_ready() {
  local data
  data=$(gh release view "$TAG" --json isDraft 2>/dev/null) || return 1
  jq -e '.isDraft == false' >/dev/null <<<"$data"
}
prod_id_matches() { site_deployment_matches "$PROD_URL" "$1"; }
verify_cmd() {
  local target
  target=$(git rev-parse origin/master) || stop 'origin/master を読めません'
  inspect_matches "$target" || stop "検査ファイルが origin/master ${target} と一致しません"
  load_site_paths
  wait_until 'origin/master を指す vX.Y.Z タグ' tag_exists_for "$target"
  wait_until "${TAG} の draft でない GitHub Release" release_is_ready
  wait_until '本番サイトのコミット id' prod_id_matches "$target"
  SITE_URL=$PROD_URL npm run e2e:site || stop '本番サイトの e2e:site が失敗しました'
  echo "リリース完了: ${TAG} ${target} ${PROD_URL}"
}

case ${1:-} in
  status) status_cmd ;;
  merge) merge_cmd ;;
  verify) verify_cmd ;;
  *) usage; exit 2 ;;
esac
