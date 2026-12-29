#!/usr/bin/env bash
set -euo pipefail

key_is_set() { [ -f "$1" ] && grep -q -E "^$2=." "$1"; }

save_key() {
  local file="$1" name="$2" value="$3" tmp
  mkdir -p "$(dirname "$file")"
  tmp="$(umask 077; mktemp "$file.XXXXXX")"
  { [ ! -f "$file" ] || grep -v -E "^$name=" "$file" || true; printf '%s=%q\n' "$name" "$value"; } > "$tmp"
  chmod 600 "$tmp"
  mv "$tmp" "$file"
}

ask_key() {
  local file="$1" name="$2" label="$3" unlock="$4" value=""
  if key_is_set "$file" "$name"; then ok "$label is already set"; return 0; fi
  read -r -s -p "$label, $unlock. Press Enter to skip: " value || value=""
  printf '\n'
  [ -n "$value" ] || return 0
  save_key "$file" "$name" "$value"
  ok "$label saved in $file"
}

ask_keys() {
  local outside="${BRAIN_OUTSIDE_ENV:-$CONFIG/outside.env}" web="${BRAIN_WEB_ENV:-$CONFIG/web.env}"
  say "Optional keys. Nothing you type is shown. Press Enter to skip any of them."
  say "Figma, Slack and Google need no key here. Connect each one in Settings, Plugins, on this home server."
  ask_key "$outside" SLACK_CLIENT_ID "Slack app client id" "lets this home server sign in to Slack"
  ask_key "$outside" SLACK_CLIENT_SECRET "Slack app client secret" "goes with the Slack app client id"
  ask_key "$outside" GOOGLE_MCP_URL "Google MCP server address" "lets the home helper read Google calls and calendar events"
  ask_key "$web" CF_API_TOKEN "Cloudflare token with only Access and DNS rights" "lets ops/door-access.sh set up the private door for your agents"
}
