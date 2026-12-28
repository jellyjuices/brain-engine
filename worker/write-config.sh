#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
. "$HERE/../ops/scripts/config-dir.sh"
ENV_FILE="${BRAIN_WEB_ENV:-$(brain_config_dir)/web.env}"
[ -f "$ENV_FILE" ] || { echo "No $ENV_FILE. Add D1_ID and MAC_HOST or VPC_SERVICE_ID to it. See docs/phone-setup.md."; exit 1; }
. "$ENV_FILE"
: "${D1_ID:?D1_ID is missing in $ENV_FILE}"
# The Worker needs one way to the home server.
[ -n "${VPC_SERVICE_ID:-}" ] || : "${MAC_HOST:?MAC_HOST is missing in $ENV_FILE}"

# The app always answers on its workers.dev address. A domain is an extra, only with APP_HOST.
if [ -n "${APP_HOST:-}" ]; then app=(-e "s|__APP_HOST__|$APP_HOST|g")
else app=(-e "/__APP_HOST__/d"); fi
if [ -n "${MAC_HOST:-}" ]; then mac=(-e "s|__MAC_HOST__|$MAC_HOST|g")
else mac=(-e "/__MAC_HOST__/d"); fi
if [ -n "${VPC_SERVICE_ID:-}" ]; then vpc=(-e "s|__VPC_SERVICE_ID__|$VPC_SERVICE_ID|g")
else vpc=(-e '/^# VPC:/,/^$/d'); fi

sed "${app[@]}" "${mac[@]}" "${vpc[@]}" -e "s|__D1_ID__|$D1_ID|g" \
  "$HERE/wrangler.example.toml" > "$HERE/wrangler.toml"
