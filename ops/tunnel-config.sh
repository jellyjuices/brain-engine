#!/usr/bin/env bash
# Prints the tunnel YAML to stdout from ID, MAC_HOST and optional MCP_HOST.
set -euo pipefail

: "${ID:?ID is missing. Export ID before running this script.}"
: "${MAC_HOST:?MAC_HOST is missing. Export MAC_HOST before running this script.}"

CONF="$HOME/.config/brain/cloudflared.yml"

cat <<YML
tunnel: $ID
credentials-file: $HOME/.cloudflared/$ID.json

ingress:
YML

if [ -n "${MCP_HOST:-}" ]; then
  cat <<YML
  - hostname: $MCP_HOST
    path: ^/mcp
    service: http://127.0.0.1:8787
  - hostname: $MCP_HOST
    service: http_status:404
YML
fi

cat <<YML
  - hostname: $MAC_HOST
    service: http://127.0.0.1:8787
  - service: http_status:404
YML
