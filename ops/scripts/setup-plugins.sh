#!/usr/bin/env bash
set -euo pipefail

doctor_text() {
  BRAIN_CONFIG="$CONFIG" "$NODE_BIN" --disable-warning=ExperimentalWarning "$ENGINE/engine/bin/brain.ts" doctor 2>/dev/null || true
}

plugin_on() {
  local name="$1"
  local text
  text="$(cat)"
  if printf '%s\n' "$text" | grep -qE "^set *plugin ${name}( |$)"; then
    return 0
  fi
  return 1
}

plugin_line_changed() {
  local name="$1"
  local text
  text="$(cat)"
  printf '%s\n' "$text" | grep -A1 -E "^broken +plugin ${name}( |$)" | grep -qE 'Fix: .* changed\. Copy it again\.$'
}
