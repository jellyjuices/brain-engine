#!/usr/bin/env bash
# Makes the agent token file that the home server uses on /mcp. Safe to run again.
set -euo pipefail

. "$(dirname "$0")/config-dir.sh"
TOKEN_FILE="${BRAIN_AGENT_TOKEN_FILE:-$(brain_config_dir)/agent-token}"

if [ -f "$TOKEN_FILE" ] && [ -s "$TOKEN_FILE" ]; then
  echo "✓ Agent token already exists"
  exit 0
fi

mkdir -p "$(dirname "$TOKEN_FILE")"
umask 077
TOKEN="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("base64url"))')"
printf '%s\n' "$TOKEN" > "$TOKEN_FILE"
chmod 600 "$TOKEN_FILE"
echo "✓ Agent token made. It is not shown again."
echo "agent token:   $TOKEN"
