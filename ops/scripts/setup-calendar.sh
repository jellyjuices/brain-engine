#!/usr/bin/env bash
set -euo pipefail

ask_calendar() {
  local web="${BRAIN_WEB_ENV:-$CONFIG/web.env}" answer token
  if key_is_set "$web" CAL_TOKEN; then
    if doctor_text | plugin_line_changed calendar; then
      say "The calendar feed link changed. Copy the new link from Settings and paste it into your calendar app."
    else
      ok "The calendar is already set up"
    fi
    return 0
  fi
  if [ "$DRY" = 1 ]; then would "ask to turn on the calendar"; return 0; fi
  say "The calendar plugin is optional. It shows your to-dos with a date, and your events, in your calendar app."
  read -r -p "Turn on the calendar? [y/N] " answer || return 0
  case "$answer" in y|Y|yes|YES) ;; *) return 0 ;; esac
  token="$(openssl rand -hex 32 2>/dev/null || true)"
  case "$token" in
    *[!0-9a-f]*|"") say "openssl did not make the calendar token. The calendar stays off."; return 0 ;;
  esac
  save_key "$web" CAL_TOKEN "$token"
  ok "Made the calendar token in $web"
  if ! wrangler secret list --name brain </dev/null >/dev/null 2>&1; then
    say "The app on your devices is not set up yet. ops/phone.sh sends the token to it later."
    return 0
  fi
  WORKER_SECRETS=""
  (put_secret CAL_TOKEN "$token") || return 0
  say "Run ops/go-live.sh yourself to put the calendar online. Then copy the calendar Feed URL from Settings."
}
