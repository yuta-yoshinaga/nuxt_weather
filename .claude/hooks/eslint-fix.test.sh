#!/usr/bin/env bash
set -uo pipefail
HOOK="$(dirname "$0")/eslint-fix.sh"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; git init -q "$T/repo"; mkdir -p "$T/repo/node_modules" "$T/bin"; touch "$T/repo/a.ts"; cat > "$T/bin/npx" <<'N'
#!/usr/bin/env bash
echo "$*" >> "$CALL_LOG"
N
chmod +x "$T/bin/npx"; export CALL_LOG="$T/log"; PATH="$T/bin:$PATH"; export PATH
run(){ printf '{"tool_input":{"file_path":%s}}' "$(printf %s "$1"|jq -Rs .)"|CLAUDE_PROJECT_DIR="$T/repo" bash "$HOOK" >/dev/null; }
run "$T/repo/a.ts"; [ -s "$CALL_LOG" ] || { echo 'FAIL eslint not run'; exit 1; }; grep -q -- '--no-install eslint --fix' "$CALL_LOG" || { echo 'FAIL wrong eslint args'; exit 1; }; : > "$CALL_LOG"; run /tmp/outside.ts; [ ! -s "$CALL_LOG" ] || { echo 'FAIL outside file ran eslint'; exit 1; }; echo 'eslint-fix: 2 cases'
