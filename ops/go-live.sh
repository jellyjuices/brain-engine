#!/usr/bin/env bash
# Puts the phone app on APP_HOST and links it to this Mac. Names come from ~/.config/brain/web.env.
# Safe to run again: each step skips what is already done.
set -euo pipefail

CONFIG_DIR="${BRAIN_CONFIG:-$HOME/.config/brain}"
WEB_ENV="${BRAIN_WEB_ENV:-$CONFIG_DIR/web.env}"
[ -f "$WEB_ENV" ] || { echo "No $WEB_ENV. Add APP_HOST, MAC_HOST and D1_ID to it. See docs/phone-setup.md."; exit 1; }
. "$WEB_ENV"
: "${APP_HOST:?APP_HOST is missing in $WEB_ENV}" "${MAC_HOST:?MAC_HOST is missing in $WEB_ENV}"
CONF="$CONFIG_DIR/cloudflared.yml"
HERE="$(cd "$(dirname "$0")" && pwd)"
LOGS="$HOME/Library/Logs/brain"

say() { printf '\033[32m✓\033[0m %s\n' "$1"; }

# Runs a step in a folder. On a failure, shows its output and where the log is, then stops.
run_logged() {
  local name="$1" dir="$2"
  shift 2
  mkdir -p "$LOGS"
  if ! (cd "$dir" && "$@") >"$LOGS/$name.log" 2>&1; then
    cat "$LOGS/$name.log"
    echo "The $name step failed. Log: $LOGS/$name.log"
    exit 1
  fi
}

tunnel_id() { cloudflared tunnel list 2>/dev/null | awk '$2 == "brain" { print $1; exit }'; }

# 1. The tunnel.
ID="$(tunnel_id)"
if [ -z "$ID" ]; then
  cloudflared tunnel create brain >/dev/null
  ID="$(tunnel_id)"
fi
[ -n "$ID" ] || { echo "Could not find the tunnel id."; exit 1; }
say "Tunnel brain ($ID)"

# 2. The Mac's name points at the tunnel.
cloudflared tunnel route dns --overwrite-dns brain "$MAC_HOST" >/dev/null
say "$MAC_HOST points at the tunnel"
if [ -n "${MCP_HOST:-}" ]; then
  cloudflared tunnel route dns --overwrite-dns brain "$MCP_HOST" >/dev/null
  say "$MCP_HOST points at the tunnel"
fi

# 3. The tunnel settings, read by the launchd job.
umask 077
mkdir -p "$CONFIG_DIR"
ID="$ID" MAC_HOST="$MAC_HOST" MCP_HOST="${MCP_HOST:-}" "$HERE/tunnel-config.sh" > "$CONF"
chmod 600 "$CONF"
say "Tunnel settings in $CONF"

# 4. Build the app and deploy the Worker on its own name.
run_logged build "$HERE/.." npm run -s build
run_logged deploy "$HERE/../worker" npx wrangler deploy
say "Phone app deployed to https://$APP_HOST"

# 5. brain pull uses the new name. Only the RELAY_URL line changes.
RELAY="$CONFIG_DIR/relay.env"
if [ ! -f "$RELAY" ]; then
  cp "$HERE/config/relay.env.example" "$RELAY"
  chmod 600 "$RELAY"
fi
TMP="$(mktemp "$RELAY.XXXXXX")"
URL="https://$APP_HOST" awk '
  /^RELAY_URL=/ { print "RELAY_URL=" ENVIRON["URL"]; found = 1; next }
  { print }
  END { if (!found) print "RELAY_URL=" ENVIRON["URL"] }
' "$RELAY" > "$TMP"
chmod 600 "$TMP"
mv "$TMP" "$RELAY"
say "brain pull uses https://$APP_HOST"

# 6. Keep the tunnel running.
"$HERE/setup.sh" >/dev/null
say "Tunnel kept running"

echo
echo "Done. Open https://$APP_HOST on your phone. The name can take a few minutes to work."
