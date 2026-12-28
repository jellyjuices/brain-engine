#!/usr/bin/env bash
set -euo pipefail

plugin_tool() {
  BRAIN_HOME="$BRAIN_HOME" "$NODE_BIN" --disable-warning=ExperimentalWarning "$ENGINE/ops/scripts/plugin.mjs" "$@"
}

says_yes() {
  local answer
  read -r -p "$1 [y/N] " answer || return 1
  case "$answer" in y|Y|yes|YES) return 0 ;; *) return 1 ;; esac
}

send_hex_test() {
  local url="$1" queue="${BRAIN_HEX_QUEUE:-$CONFIG/hex-queue.jsonl}" tmp
  if ! printf 'brain setup test entry' | BRAIN_HOME="$BRAIN_HOME" BRAIN_URL="$url" PATH="$NODE_DIR:$PATH" bash "$ENGINE/ops/scripts/hex-to-brain.sh" >/dev/null 2>&1; then
    say "The test entry did not send. The agent token may be missing. Run setup again to retry."
    return 0
  fi
  if [ -f "$queue" ] && grep -q 'setup test entry' "$queue"; then
    tmp="$(mktemp)"
    grep -v 'setup test entry' "$queue" > "$tmp" || true
    mv "$tmp" "$queue"
    say "The test entry did not send. Nothing answered at $url. Start the home server, then run setup again to retry."
    return 0
  fi
  ok "The test entry reached the brain"
}

turn_on_hex() {
  local url fix
  url="$(plugin_tool value hex brain_url)"
  url="${url:-http://127.0.0.1:8787}"
  say "On a device that is not the home server, use the door address."
  read -r -p "Address of the brain [$url]: " answer || answer=""
  fix="$(plugin_tool on hex "brain_url=${answer:-$url}")"
  if [ -n "$fix" ]; then say "The Hex plugin is not ready. $fix Then run setup again."; return 1; fi
  ok "The Hex plugin is on"
}

ask_hex() {
  local answer
  if [ "$(plugin_tool state hex)" = on ]; then
    ok "The Hex plugin is on"
    says_yes "Show the line for Hex again and send a test entry?" || return 0
  else
    says_yes "Turn on the Hex plugin? It sends voice notes from Hex to the brain." || return 0
    turn_on_hex || return 0
  fi
  PATH="$NODE_DIR:$PATH" bash "$ENGINE/ops/scripts/door-token.sh" || { say "The agent token was not made. Run later: ops/scripts/door-token.sh"; return 0; }
  say "Paste this into Hex, in the command that runs after a dictation:"
  printf '  %s\n' "$(plugin_tool value hex script_line)"
  send_hex_test "$(plugin_tool value hex brain_url)"
}
