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

owner_runs_this() {
  "$NODE_BIN" "$ENGINE/ops/scripts/refuse-under-agent.mjs" >/dev/null 2>&1
}

owner_wrangler() {
  owner_runs_this || return 1
  PATH="$NODE_DIR:$PATH" wrangler "$@"
}

has_calendar_token() { [ -f "$1" ] && grep -q -E '^CAL_TOKEN=.{32,}' "$1"; }

may_replace_worker_token() {
  case "$(owner_wrangler secret list --name brain </dev/null 2>/dev/null || true)" in
    *'"CAL_TOKEN"'*) says_yes "The Worker has a calendar link that this home server does not know. A new link stops the old one. Make a new link?" ;;
  esac
}

make_calendar_token() {
  local web="$1" token
  if has_calendar_token "$web"; then return 0; fi
  may_replace_worker_token || return 1
  token="$(openssl rand -hex 32 2>/dev/null || true)"
  if ! [[ "$token" =~ ^[0-9a-f]{64}$ ]]; then say "openssl did not make the calendar token. Run setup again to retry."; return 1; fi
  plugin_tool off calendar
  save_key "$web" CAL_TOKEN "$token"
}

send_calendar_token() {
  (. "$1"; printf '%s' "$CAL_TOKEN") | owner_wrangler secret put CAL_TOKEN --name brain >/dev/null 2>&1
}

show_calendar_link() {
  local link
  link="$(plugin_tool value calendar feed_url)"
  if [ -z "$link" ]; then say "There is no link to copy yet. Set APP_HOST, the address of your app, in $1."; return 0; fi
  says_yes "Show the calendar link now, so you can copy it? Anyone with it can read your to-do titles." || return 0
  say "Paste this into your calendar app, where it adds a calendar from a URL:"
  printf '  %s\n' "$link"
}

ask_calendar() {
  local web="${BRAIN_WEB_ENV:-$CONFIG/web.env}"
  if has_calendar_token "$web" && [ "$(plugin_tool state calendar)" != off ]; then ok "The calendar plugin is on"; return 0; fi
  if ! key_is_set "$web" D1_ID; then say "The calendar plugin needs the app on your devices first. Run ops/phone.sh, then run setup again."; return 0; fi
  says_yes "Turn on the calendar? It shows your dated to-dos and events in your calendar app." || return 0
  if ! owner_runs_this; then say "An AI helper is running this. Only the owner can turn on the calendar here."; return 0; fi
  if ! command -v wrangler >/dev/null 2>&1; then say "wrangler is missing. Get it with: npm i -g wrangler   Then run setup again."; return 0; fi
  make_calendar_token "$web" || return 0
  if ! send_calendar_token "$web"; then
    plugin_tool off calendar
    say "wrangler could not set the Worker secret CAL_TOKEN. The calendar stays off. Run wrangler login, then run setup again."
    return 0
  fi
  plugin_tool on calendar >/dev/null
  ok "The calendar plugin is on"
  show_calendar_link "$web"
}
