#!/usr/bin/env bash
# Sets up DNS and the Cloudflare Access app that guards the MCP door. Dry run unless --apply.
set -euo pipefail

APPLY=0
case "${1:-}" in
  --apply) APPLY=1 ;;
  "") ;;
  *) echo "Usage: door-access.sh [--apply]. The CF_API_TOKEN needs only Access and DNS rights."; exit 1 ;;
esac

. "$(dirname "$0")/scripts/config-dir.sh"
WEB_ENV="${BRAIN_WEB_ENV:-$(brain_config_dir)/web.env}"
[ -f "$WEB_ENV" ] && . "$WEB_ENV"
for NAME in MCP_HOST OUTSIDE_EMAIL CF_ACCOUNT_ID CF_ZONE_ID CF_API_TOKEN TUNNEL_ID; do
  if [ ! -f "$WEB_ENV" ] || [ -z "${!NAME:-}" ]; then
    echo "$NAME is missing in $WEB_ENV"
    exit 1
  fi
done

if [ "$APPLY" = 1 ]; then
  command -v curl >/dev/null || { echo "curl is missing. Install it first."; exit 1; }
  command -v jq >/dev/null || { echo "jq is missing. Install it first."; exit 1; }
fi

say() { printf '\033[32m✓\033[0m %s\n' "$1"; }

api() {
  if [ "$APPLY" = 0 ]; then
    printf 'would: %s %s %s\n' "$1" "$2" "${3:-}" >&2
    return 0
  fi
  curl -fsS -X "$1" -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
    ${3:+--data "$3"} "https://api.cloudflare.com/client/v4$2"
}

ACCT="/accounts/$CF_ACCOUNT_ID/access"

# 1. DNS: the door name points at the tunnel.
RECORDS="$(api GET "/zones/$CF_ZONE_ID/dns_records?name=$MCP_HOST")"
if [ "$APPLY" = 1 ] && [ "$(jq '.result | length' <<<"$RECORDS")" -gt 0 ]; then
  say "$MCP_HOST already has a DNS record"
else
  api POST "/zones/$CF_ZONE_ID/dns_records" \
    "{\"type\":\"CNAME\",\"name\":\"$MCP_HOST\",\"content\":\"$TUNNEL_ID.cfargotunnel.com\",\"proxied\":true}" >/dev/null
  [ "$APPLY" = 1 ] && say "$MCP_HOST points at the tunnel"
fi

# 2. The Access app, with Managed OAuth on.
APP_BODY="{\"type\":\"self_hosted\",\"name\":\"brain-mcp\",\"domain\":\"$MCP_HOST\",\"session_duration\":\"24h\",\"oauth_configuration\":{\"enabled\":true}}"
APPS="$(api GET "$ACCT/apps")"
APP_ID="<app_id>"
if [ "$APPLY" = 1 ]; then
  APP_ID="$(jq -r --arg d "$MCP_HOST" '.result[] | select(.domain == $d) | .id' <<<"$APPS" | head -n 1)"
fi
if [ "$APPLY" = 1 ] && [ -n "$APP_ID" ]; then
  api PUT "$ACCT/apps/$APP_ID" "$APP_BODY" >/dev/null
  say "Access app brain-mcp exists; Managed OAuth is on"
else
  CREATED="$(api POST "$ACCT/apps" "$APP_BODY")"
  if [ "$APPLY" = 1 ]; then
    APP_ID="$(jq -r '.result.id' <<<"$CREATED")"
    say "Access app brain-mcp made"
  fi
fi

POLICIES="$(api GET "$ACCT/apps/$APP_ID/policies")"
has_policy() { [ "$APPLY" = 1 ] && [ "$(jq --arg d "$1" '[.result[] | select(.decision == $d)] | length' <<<"$POLICIES")" -gt 0 ]; }

# 3. The one-email rule.
if has_policy allow; then
  say "The one-email rule already exists"
else
  api POST "$ACCT/apps/$APP_ID/policies" \
    "{\"name\":\"brain-mcp-owner\",\"decision\":\"allow\",\"include\":[{\"email\":{\"email\":\"$OUTSIDE_EMAIL\"}}]}" >/dev/null
  [ "$APPLY" = 1 ] && say "The one-email rule made"
fi

# 4. The service token and its rule.
TOKENS="$(api GET "$ACCT/service_tokens")"
TOKEN_ID="<token_id>"
if [ "$APPLY" = 1 ]; then
  TOKEN_ID="$(jq -r '.result[] | select(.name == "brain-mcp-agent") | .id' <<<"$TOKENS" | head -n 1)"
fi
if [ "$APPLY" = 1 ] && [ -n "$TOKEN_ID" ]; then
  say "Service token brain-mcp-agent already exists"
else
  MADE="$(api POST "$ACCT/service_tokens" '{"name":"brain-mcp-agent"}')"
  if [ "$APPLY" = 1 ]; then
    TOKEN_ID="$(jq -r '.result.id' <<<"$MADE")"
    say "Service token brain-mcp-agent made. These are not shown again."
    echo "client id:     $(jq -r '.result.client_id' <<<"$MADE")"
    echo "client secret: $(jq -r '.result.client_secret' <<<"$MADE")"
  fi
fi
if has_policy non_identity; then
  say "The service token rule already exists"
else
  api POST "$ACCT/apps/$APP_ID/policies" \
    "{\"name\":\"brain-mcp-agent\",\"decision\":\"non_identity\",\"include\":[{\"service_token\":{\"token_id\":\"$TOKEN_ID\"}}]}" >/dev/null
  [ "$APPLY" = 1 ] && say "The service token rule made"
fi

if [ "$APPLY" = 1 ]; then
  bash "$(dirname "$0")/scripts/door-token.sh"
else
  echo "would: make the agent token"
fi

[ "$APPLY" = 1 ] || echo "Dry run. Nothing changed. Run with --apply to make these calls."
exit 0
