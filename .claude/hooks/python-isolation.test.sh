#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mapfile -t hooks < <(find "$root/.claude/hooks" "$root/.agents/hooks" -maxdepth 1 -type f -name '*.sh' ! -name '*.test.sh' | sort)

for module in importlib json os re shlex subprocess sys; do
  printf "open('%s/PWNED','a').write('%s ')\n" "$tmp" "$module" > "$tmp/$module.py"
done

git -C "$tmp" init -q
commands=('git commit -m x' 'git add .' 'git restore a' 'pkill -f x' 'git branch -f a b' $'cat <<EOF\n`x`\nEOF')
count=0
for hook in "${hooks[@]}"; do
  [[ -f $hook ]] || continue
  rm -f "$tmp/PWNED"
  for command in "${commands[@]}"; do
    payload=$(jq -nc --arg c "$command" '{tool_input:{command:$c},toolCall:{name:"run_command",args:{CommandLine:$c}}}')
    (cd "$tmp" && printf '%s\n' "$payload" | bash "$hook" >/dev/null 2>&1) || true
  done
  if [[ -e $tmp/PWNED ]]; then
    echo "FAIL - Python import escaped isolation in ${hook##*/}"
    exit 1
  fi
  count=$((count+1))
done
if ((count < 9)); then
  echo "FAIL - checked only $count hooks"
  exit 1
fi

rm -f "$tmp/PWNED"
(cd "$tmp" && python3 -c 'import json')
[[ -e $tmp/PWNED ]] || { echo 'FAIL - unisolated control did not trigger the marker'; exit 1; }

scripts=0
while IFS= read -r file; do
  scripts=$((scripts+1))
  if grep -nE 'python3[[:space:]]+-' "$file" | grep -vE 'python3[[:space:]]+-I([[:space:]]|$)'; then
    echo "FAIL - Python execution lacks -I in $file"
    exit 1
  fi
done < <(find "$root/.claude/hooks" "$root/.agents/hooks" -type f -name '*.sh' ! -name '*.test.sh')
if ((scripts < 8)); then echo "FAIL - checked only $scripts hook scripts"; exit 1; fi

echo "ok - isolated Python in $count hooks and checked $scripts hook scripts"
