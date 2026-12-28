#!/usr/bin/env bash
set -euo pipefail

BRAIN_URL="${BRAIN_URL:-http://127.0.0.1:8787}"
. "$(dirname "$0")/config-dir.sh"
TOKEN_FILE="${BRAIN_AGENT_TOKEN_FILE:-$(brain_config_dir)/agent-token}"
QUEUE_FILE="${BRAIN_HEX_QUEUE:-$(brain_config_dir)/hex-queue.jsonl}"
PLUGINS_FILE="$(brain_config_dir)/plugins.json"
TOKEN=""
text="$(cat)"

turned_off() {
  [ -f "$PLUGINS_FILE" ] || return 1
  node -e '
    const saved = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"));
    process.exit(saved.hex?.on === false ? 0 : 1);
  ' "$PLUGINS_FILE" 2>/dev/null
}

if turned_off || ! printf '%s' "$text" | grep -qiE '^brain[,:]?[[:space:]]'; then
  printf '%s' "$text"
  exit 0
fi

if [ -f "$TOKEN_FILE" ]; then
  TOKEN="$(head -n 1 "$TOKEN_FILE" | tr -d '\n')"
fi

if [ -z "$TOKEN" ]; then
  echo "error: no agent token found at $TOKEN_FILE" >&2
  exit 1
fi

send_line() {
  local text="$1"
  local client_id="$2"
  local created_at="$3"
  local tmpfile
  tmpfile="$(mktemp)"
  node -e "
    const j={kind:'journal',text:process.argv[1],client_id:process.argv[2],created_at:process.argv[3]};
    process.stdout.write(JSON.stringify(j))
  " "$text" "$client_id" "$created_at" > "$tmpfile"
  curl -sf --max-time 5 -o /dev/null -X POST "$BRAIN_URL/api/add" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    --data-binary "@$tmpfile"
  local rc=$?
  rm -f "$tmpfile"
  return $rc
}

mkdir -p "$(dirname "$QUEUE_FILE")"

if [ -s "$QUEUE_FILE" ]; then
  tmpqueue="$(mktemp)"
  while IFS= read -r line; do
    [ -z "$line" ] && continue
    q_text="$(node -e "process.stdout.write(JSON.parse(process.argv[1]).text)" "$line")"
    q_client="$(node -e "process.stdout.write(JSON.parse(process.argv[1]).client_id)" "$line")"
    q_created="$(node -e "process.stdout.write(JSON.parse(process.argv[1]).created_at)" "$line")"
    if ! send_line "$q_text" "$q_client" "$q_created"; then
      printf '%s\n' "$line" >> "$tmpqueue"
    fi
  done < "$QUEUE_FILE"
  mv "$tmpqueue" "$QUEUE_FILE"
fi

created_at="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
client_id="$(printf '%s%s' "$created_at" "$text" | shasum -a 256 | cut -c1-16)"

if echo "$text" | grep -qiE '^brain[,:][[:space:]]|^brain[[:space:]]'; then
  rest="$(printf '%s' "$text" | sed -E 's/^[Bb][Rr][Aa][Ii][Nn]([, :])?[[:space:]]//')"
  tmpfile="$(mktemp)"
  node -e "
    const j={kind:'journal',text:process.argv[1],client_id:process.argv[2],created_at:process.argv[3]};
    process.stdout.write(JSON.stringify(j))
  " "$rest" "$client_id" "$created_at" > "$tmpfile"
  if curl -sf --max-time 5 -o /dev/null -X POST "$BRAIN_URL/api/add" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    --data-binary "@$tmpfile"; then
    rm -f "$tmpfile"
    exit 0
  else
    printf '{"text":%s,"client_id":%s,"created_at":%s}\n' \
      "$(node -e "process.stdout.write(JSON.stringify(process.argv[1]))" "$rest")" \
      "$(node -e "process.stdout.write(JSON.stringify(process.argv[1]))" "$client_id")" \
      "$(node -e "process.stdout.write(JSON.stringify(process.argv[1]))" "$created_at")" \
      >> "$QUEUE_FILE"
    rm -f "$tmpfile"
    exit 0
  fi
else
  printf '%s' "$text"
  exit 0
fi
