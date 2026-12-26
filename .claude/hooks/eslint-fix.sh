#!/usr/bin/env bash
# Format edited frontend files after Write and Edit tool calls.
# Restrict the formatter to files inside this repository with dependencies installed.
set -uo pipefail

payload=$(cat)
file=$(printf '%s' "$payload" | jq -r '.tool_input.file_path // ""')
case "$file" in
  *.ts|*.js|*.vue) ;;
  *) echo '{}'; exit 0 ;;
esac

ROOT=${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null)}
if [ -z "$ROOT" ]; then
  echo '{}'
  exit 0
fi
case "$file" in
  /*) abs=$file ;;
  *) abs="$PWD/$file" ;;
esac
case "$abs" in
  "$ROOT"/*) ;;
  *) echo '{}'; exit 0 ;;
esac
if [ ! -d "$ROOT/node_modules" ]; then
  echo '{}'
  exit 0
fi

cd "$ROOT" && npx --no-install eslint --fix "$abs" >/dev/null 2>&1 || true
echo '{}'
