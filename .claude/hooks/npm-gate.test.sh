#!/usr/bin/env bash
set -uo pipefail

HOOK="$(cd "$(dirname "$0")" && pwd)/npm-gate.sh"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
PROJECT="$T/project"
OTHER="$T/other"
git init -q "$PROJECT"
git init -q "$OTHER"
for repo in "$PROJECT" "$OTHER"; do
  git -C "$repo" config user.email t@e
  git -C "$repo" config user.name test
done
mkdir -p "$PROJECT/node_modules" "$OTHER/node_modules" "$T/bin"
cat > "$T/bin/npm" <<'NPM'
#!/usr/bin/env bash
printf '%s %s\n' "$PWD" "$2" >> "$CALL_LOG"
if [ "${FAIL_NPM:-}" = "$2" ]; then
  echo "failure-$2"
  exit 7
fi
echo "ok-$2"
NPM
chmod +x "$T/bin/npm"
export CALL_LOG="$T/log"
PATH="$T/bin:$PATH"
export PATH
cd "$PROJECT" || exit 1
fail=0
n=0
run() {
  local want=$1 name=$2 command=$3 start=${4:-$PROJECT} out got=pass
  out=$(cd "$start" && printf '{"tool_input":{"command":%s}}' "$(printf '%s' "$command" | jq -Rs .)" | CLAUDE_PROJECT_DIR="$PROJECT" bash "$HOOK")
  [[ "$out" == *'"permissionDecision":"deny"'* ]] && got=block
  n=$((n + 1))
  if [ "$want" = "$got" ]; then
    echo "  ok $name ($got)"
  else
    echo "  FAIL $name expected=$want got=$got :: $out"
    fail=1
  fi
}

conflict_run() {
  local label=$1 command=$2 file=$3 out
  out=$(cd "$PROJECT" && printf '{"tool_input":{"command":%s}}' "$(printf '%s' "$command" | jq -Rs .)" | CLAUDE_PROJECT_DIR="$PROJECT" bash "$HOOK")
  n=$((n + 1))
  if [[ "$out" == *'"permissionDecision":"deny"'* && "$out" == *"$file"* ]]; then
    echo "  ok $label (deny: $file)"
  else
    echo "  FAIL $label expected deny mentioning $file :: $out"
    fail=1
  fi
}

echo npm-gate
run pass irrelevant 'git status'
printf 'notes\n' > notes.md
git add notes.md
run pass non_code 'git commit -m x'
git rm -q --cached notes.md
rm notes.md
printf '<<<<<<< HEAD\nleft\n=======\nright\n>>>>>>> branch\n' > notes.md
conflict_run conflict_untracked 'git add notes.md && git commit -m x' notes.md
rm notes.md
printf 'clean markdown\n=======\n' > clean.md
git add clean.md
run pass clean_markdown 'git commit -m x'
git rm -q --cached clean.md
rm clean.md
printf 'const tracked = 1\n' > tracked.ts
git add tracked.ts
git commit -qm initial
printf '<<<<<<< HEAD\nconflict\n' >> tracked.ts
conflict_run conflict_unstaged 'git add tracked.ts && git commit -m x' tracked.ts
printf 'const tracked = 1\n' > tracked.ts
git rm -q --cached tracked.ts
rm tracked.ts
git read-tree --empty
printf 'const x = 1\n' > x.ts
git add x.ts
run pass npm_success 'git commit -m x'
run pass dynamic_cd_success 'cd "$PWD" && git commit -am x'
FAIL_NPM=lint
export FAIL_NPM
run block npm_failure 'git commit -m x'
run block dynamic_cd_failure 'cd "$PWD" && git commit -am x'
unset FAIL_NPM

# Same repository through cd and git -C must run npm at the resolved root.
git read-tree --empty
printf 'const y = 2\n' > "$PROJECT/cd.ts"
git -C "$PROJECT" add cd.ts
run pass cd_target "cd '$PROJECT' && git commit -m x" "$T"
grep -q "^$PROJECT lint$" "$CALL_LOG" || { echo 'FAIL npm did not run at resolved project root'; fail=1; }
git read-tree --empty
printf 'const z = 3\n' > "$PROJECT/c-option.ts"
git -C "$PROJECT" add c-option.ts
run pass git_c_target "git -C '$PROJECT' commit -m x" "$T"

# A second disposable repository is outside this project's common Git dir.
cat > "$T/fsmonitor" <<'FS'
#!/usr/bin/env bash
touch "$FS_MARKER"
exit 0
FS
chmod +x "$T/fsmonitor"
export FS_MARKER="$T/fsmonitor-ran"
printf 'const outside = 1\n' > "$OTHER/outside.ts"
git -C "$OTHER" add outside.ts
git -C "$OTHER" config core.fsmonitor "$T/fsmonitor"
: > "$FS_MARKER"
rm "$FS_MARKER"
: > "$CALL_LOG"
run pass foreign_cd "cd '$OTHER' && git commit -am x"
run pass foreign_git_c "git -C '$OTHER' commit -am x"
[ ! -s "$CALL_LOG" ] || { echo 'FAIL npm ran for a different repository'; fail=1; }
[ ! -e "$FS_MARKER" ] || { echo 'FAIL hook triggered foreign fsmonitor'; fail=1; }
git -C "$OTHER" status >/dev/null
[ -e "$FS_MARKER" ] || { echo 'FAIL direct git status did not trigger fsmonitor'; fail=1; }

git read-tree --empty
printf 'const missing = 1\n' > "$PROJECT/missing.ts"
git -C "$PROJECT" add missing.ts
rm -rf "$PROJECT/node_modules"
run block missing_modules 'git commit -am x'
[ "$fail" -eq 0 ] || exit 1
echo "npm-gate: $n cases"
