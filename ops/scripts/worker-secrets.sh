#!/usr/bin/env bash
set -euo pipefail

load_worker_secrets() {
  WORKER_SECRETS="$(wrangler secret list --name brain </dev/null 2>/dev/null || true)"
}

has_secret() {
  case "$WORKER_SECRETS" in *"\"$1\""*) return 0 ;; esac
  return 1
}

put_secret() {
  if has_secret "$1"; then ok "$1 is already set on the Worker"; return; fi
  if [ "$DRY" = 1 ]; then would "set the Worker secret $1 with wrangler secret put"; return; fi
  printf '%s' "$2" | wrangler secret put "$1" --name brain >/dev/null 2>&1 \
    || stop "wrangler could not set the Worker secret $1. Run ops/phone.sh again."
  ok "Set the Worker secret $1"
}
