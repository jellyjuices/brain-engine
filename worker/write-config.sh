#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
. "$HERE/../ops/scripts/config-dir.sh"
ENV_FILE="${BRAIN_WEB_ENV:-$(brain_config_dir)/web.env}"
OUT="${BRAIN_WRANGLER_OUT:-$HERE/wrangler.toml}"
[ -f "$ENV_FILE" ] || { echo "No $ENV_FILE. Add D1_ID and VPC_SERVICE_ID (or MAC_HOST) to it. APP_HOST is only for your own domain. See docs/phone-setup.md."; exit 1; }
APP_HOST="" MAC_HOST="" VPC_SERVICE_ID=""
. "$ENV_FILE"
: "${D1_ID:?D1_ID is missing in $ENV_FILE}"
[ -n "$MAC_HOST" ] || [ -n "$VPC_SERVICE_ID" ] || { echo "Add VPC_SERVICE_ID or MAC_HOST to $ENV_FILE."; exit 1; }
sed -e "s|__APP_HOST__|$APP_HOST|g" -e "s|__MAC_HOST__|$MAC_HOST|g" \
  -e "s|__VPC_SERVICE_ID__|$VPC_SERVICE_ID|g" -e "s|__D1_ID__|$D1_ID|g" \
  "$HERE/wrangler.example.toml" > "$OUT.part"
for name in APP_HOST MAC_HOST VPC_SERVICE_ID; do
  if [ -n "${!name}" ]; then sed -i.bak "s|^#@$name ||" "$OUT.part"; else sed -i.bak "/^#@$name /d" "$OUT.part"; fi
done
rm -f "$OUT.part.bak"
mv "$OUT.part" "$OUT"
