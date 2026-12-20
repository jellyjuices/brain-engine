#!/bin/bash
set -euo pipefail

usage() {
  cat <<'TXT'
Use: phone.sh [--dry-run]

  --dry-run   check and print, but change nothing

Gets the values for the app on your devices: checks cloudflared and wrangler, logs in to Cloudflare,
and writes web.env and relay.env in the brain's hidden .config/ folder, or in $BRAIN_CONFIG when it is set.
A value that is already set stays as it is. Give APP_HOST=... and MAC_HOST=... to skip the questions.
Then it makes the D1 database brain_inbox, adds its tables, asks the app password once
and sets the four Worker secrets. It never deploys: run ops/go-live.sh yourself after it.
TXT
}

DRY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) usage; exit 1 ;;
  esac
done

ENGINE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
. "$ENGINE/ops/scripts/config-dir.sh"
CONFIG="$(brain_config_dir)"
WEB_ENV="$CONFIG/web.env"
RELAY_ENV="$CONFIG/relay.env"
TOKEN_FILE="${BRAIN_TOKEN_FILE:-$CONFIG/token}"
CERT="${TUNNEL_ORIGIN_CERT:-$HOME/.cloudflared/cert.pem}"
umask 077

say()   { printf '\033[36m›\033[0m %s\n' "$1"; }
ok()    { printf '\033[32m✓\033[0m %s\n' "$1"; }
stop()  { printf '\033[31m✗\033[0m %s\n' "$1"; exit 1; }
would() { printf '\033[33m·\033[0m would: %s\n' "$1"; }

file_value() {
  [ -f "$1" ] || return 0
  (unset "$2"; set +u; . "$1"; eval "printf '%s' \"\${$2:-}\"")
}

check_tools() {
  local missing=0
  command -v cloudflared >/dev/null 2>&1 || { say "cloudflared is missing. Get it with: brew install cloudflared"; missing=1; }
  command -v wrangler >/dev/null 2>&1 || { say "wrangler is missing. Get it with: npm i -g wrangler"; missing=1; }
  command -v openssl >/dev/null 2>&1 || { say "openssl is missing. Get it with: brew install openssl"; missing=1; }
  [ "$missing" = 0 ] || stop "The device setup stopped. Get the tools above, then run ops/phone.sh again."
  ok "cloudflared, wrangler and openssl"
}

read_server_token() {
  [ -s "$TOKEN_FILE" ] || stop "There is no server token at $TOKEN_FILE. Run ops/setup.sh first, then run ops/phone.sh again."
  SERVER_TOKEN="$(tr -d '[:space:]' < "$TOKEN_FILE")"
  [ -n "$SERVER_TOKEN" ] || stop "The server token file $TOKEN_FILE is empty. Delete it, run ops/setup.sh, then run ops/phone.sh again."
  ok "Server token found in $TOKEN_FILE"
}

login_cloudflared() {
  if [ -s "$CERT" ]; then ok "cloudflared is logged in"; return; fi
  if [ "$DRY" = 1 ]; then would "run cloudflared tunnel login"; return; fi
  say "A browser opens. Log in to Cloudflare and pick your domain."
  cloudflared tunnel login && [ -s "$CERT" ] || stop "The cloudflared login did not finish. Run ops/phone.sh again."
  ok "cloudflared is logged in"
}

login_wrangler() {
  local out
  out="$(wrangler whoami 2>&1 || true)"
  case "$out" in *"You are logged in"*) ok "wrangler is logged in"; return ;; esac
  if [ "$DRY" = 1 ]; then would "run wrangler login"; return; fi
  say "A browser opens. Log in to Cloudflare to let wrangler work."
  wrangler login || stop "The wrangler login did not finish. Run ops/phone.sh again."
  ok "wrangler is logged in"
}

ensure_file() {
  if [ -f "$1" ]; then
    [ "$DRY" = 1 ] || chmod 600 "$1"
    return
  fi
  if [ "$DRY" = 1 ]; then would "write $1"; return; fi
  mkdir -p "$CONFIG"
  cp "$2" "$1"
  chmod 600 "$1"
}

set_value() {
  if [ "$DRY" = 1 ]; then would "set $2 in $1"; return; fi
  local tmp
  tmp="$(mktemp "$1.XXXXXX")"
  KEY="$2" VALUE="$3" awk '
    BEGIN { k = ENVIRON["KEY"]; v = ENVIRON["VALUE"] }
    index($0, k "=") == 1 { if (!done) print k "=" v; done = 1; next }
    { print }
    END { if (!done) print k "=" v }
  ' "$1" > "$tmp"
  chmod 600 "$tmp"
  mv "$tmp" "$1"
}

ask_host() {
  local key="$1" question="$2" value
  value="$(file_value "$WEB_ENV" "$key")"
  if [ -n "$value" ]; then
    ok "$key is already set: $value"
    printf -v "$key" '%s' "$value"
    return
  fi
  value="$(printenv "$key" || true)"
  if [ -z "$value" ] && [ "$DRY" = 1 ]; then would "ask for $key"; printf -v "$key" '%s' ""; return; fi
  if [ -z "$value" ] && [ -t 0 ]; then read -r -p "$question " value || value=""; fi
  value="${value#https://}"
  value="${value%/}"
  [ -n "$value" ] || stop "$key is not set. Run ops/phone.sh in a terminal, or give it like this: $key=brain.example.com ops/phone.sh"
  case "$value" in
    *[!A-Za-z0-9.-]*|*..*|.*|*.) stop "$key must be a name like brain.example.com, not \"$value\"." ;;
    *.*) ;;
    *) stop "$key must be a name like brain.example.com, not \"$value\"." ;;
  esac
  set_value "$WEB_ENV" "$key" "$value"
  printf -v "$key" '%s' "$value"
  ok "$key is $value"
}

make_secret() {
  if [ -n "$(file_value "$1" "$2")" ]; then ok "$2 is already set"; return; fi
  if [ "$DRY" = 1 ]; then would "make $2 with openssl rand -hex 32 and save it in $1"; return; fi
  local value
  value="$(openssl rand -hex 32 2>/dev/null || true)"
  case "$value" in *[!0-9a-f]*|"") stop "openssl did not make $2. Run ops/phone.sh again." ;; esac
  set_value "$1" "$2" "$value"
  ok "Made $2 in $1"
}

set_relay_url() {
  if [ -n "$(file_value "$RELAY_ENV" RELAY_URL)" ]; then ok "RELAY_URL is already set"; return; fi
  if [ -z "$APP_HOST" ]; then would "set RELAY_URL from APP_HOST in $RELAY_ENV"; return; fi
  set_value "$RELAY_ENV" RELAY_URL "https://$APP_HOST"
  [ "$DRY" = 1 ] || ok "RELAY_URL is https://$APP_HOST"
}

load_worker_secrets() {
  WORKER_SECRETS="$(wrangler secret list --name brain </dev/null 2>/dev/null || true)"
}

has_secret() {
  case "$WORKER_SECRETS" in *"\"$1\""*) return 0 ;; esac
  return 1
}

ask_password() {
  if has_secret PASSWORD; then ok "The app password is already set"; return; fi
  if [ "$DRY" = 1 ]; then would "ask for the app password"; return; fi
  local again=""
  if [ -t 0 ]; then
    read -r -s -p "App password for your devices (hidden): " PASSWORD || PASSWORD=""
    echo
    read -r -s -p "Type it again: " again || again=""
    echo
    [ "$PASSWORD" = "$again" ] || stop "The two passwords are not the same. Run ops/phone.sh again."
  else
    read -r -s PASSWORD || true
  fi
  [ -n "$PASSWORD" ] || stop "The app password is not set. Run ops/phone.sh in a terminal, or send it on stdin: ops/phone.sh < password-file"
}

make_d1() {
  D1_ID="$(file_value "$WEB_ENV" D1_ID)"
  if [ -n "$D1_ID" ]; then ok "D1_ID is already set: $D1_ID"; return; fi
  if [ "$DRY" = 1 ]; then would "run wrangler d1 create brain_inbox and save D1_ID in $WEB_ENV"; return; fi
  local out
  out="$(wrangler d1 create brain_inbox </dev/null 2>&1)" \
    || stop "wrangler could not make the D1 database brain_inbox. If it is there already, put its id from wrangler d1 list in D1_ID in $WEB_ENV, then run ops/phone.sh again."
  D1_ID="$(printf '%s\n' "$out" | grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' | head -n 1 || true)"
  [ -n "$D1_ID" ] || stop "wrangler made brain_inbox but gave no id. Put its id from wrangler d1 list in D1_ID in $WEB_ENV, then run ops/phone.sh again."
  set_value "$WEB_ENV" D1_ID "$D1_ID"
  ok "Made the D1 database brain_inbox ($D1_ID)"
}

apply_schema() {
  local schema="$ENGINE/worker/schema.sql" out
  if [ "$DRY" = 1 ]; then would "apply $schema to brain_inbox"; return; fi
  TMP_DIR="$(mktemp -d)"
  printf 'name = "brain"\n\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "brain_inbox"\ndatabase_id = "%s"\n' "$D1_ID" > "$TMP_DIR/wrangler.toml"
  if ! out="$(wrangler d1 execute brain_inbox --remote --config "$TMP_DIR/wrangler.toml" --file "$schema" </dev/null 2>&1)"; then
    printf '%s\n' "$out" | tail -n 5
    stop "wrangler could not apply worker/schema.sql to brain_inbox. Run ops/phone.sh again."
  fi
  ok "The tables in brain_inbox are ready"
}

add_from_column() {
  if [ "$DRY" = 1 ]; then would "add from_path column to inbox in brain_inbox"; return; fi
  local out
  if ! out="$(wrangler d1 execute brain_inbox --remote --config "$TMP_DIR/wrangler.toml" --command "ALTER TABLE inbox ADD COLUMN from_path TEXT" </dev/null 2>&1)"; then
    case "$out" in
      *duplicate\ column*) ok "from_path column already exists in inbox" ;;
      *) printf '%s\n' "$out" | tail -n 5; stop "wrangler could not add the from_path column to brain_inbox. Run ops/phone.sh again." ;;
    esac
  fi
}

put_secret() {
  if has_secret "$1"; then ok "$1 is already set on the Worker"; return; fi
  if [ "$DRY" = 1 ]; then would "set the Worker secret $1 with wrangler secret put"; return; fi
  printf '%s' "$2" | wrangler secret put "$1" --name brain >/dev/null 2>&1 \
    || stop "wrangler could not set the Worker secret $1. Run ops/phone.sh again."
  ok "Set the Worker secret $1"
}

PASSWORD=""
TMP_DIR=""
trap '[ -z "$TMP_DIR" ] || rm -rf "$TMP_DIR"' EXIT

check_tools
read_server_token
login_cloudflared
login_wrangler
ensure_file "$WEB_ENV" "$ENGINE/ops/config/web.env.example"
ensure_file "$RELAY_ENV" "$ENGINE/ops/config/relay.env.example"
ask_host APP_HOST "Web address your devices open for the app, for example brain.example.com:"
ask_host MAC_HOST "Web address that reaches the home server, for example brain-home.example.com:"
make_secret "$WEB_ENV" SESSION_SECRET
make_secret "$RELAY_ENV" RELAY_TOKEN
set_relay_url
load_worker_secrets
ask_password
make_d1
apply_schema
add_from_column
put_secret PASSWORD "$PASSWORD"
put_secret SESSION_SECRET "$(file_value "$WEB_ENV" SESSION_SECRET)"
put_secret RELAY_TOKEN "$(file_value "$RELAY_ENV" RELAY_TOKEN)"
put_secret SERVER_TOKEN "$SERVER_TOKEN"
CAL_TOKEN="$(file_value "$WEB_ENV" CAL_TOKEN)"
if [ -z "$CAL_TOKEN" ]; then
  :
elif [ "${#CAL_TOKEN}" -ge 32 ]; then
  put_secret CAL_TOKEN "$CAL_TOKEN"
else
  say "CAL_TOKEN in web.env needs 32 characters or more. The calendar stays off."
fi
echo
if [ "$DRY" = 1 ]; then
  ok "Dry run finished."
else
  ok "Your values are in $WEB_ENV and $RELAY_ENV."
fi
say "Run ops/go-live.sh yourself to put the app online."
