#!/bin/bash
brain_config_dir() {
  if [ -n "${BRAIN_CONFIG:-}" ]; then printf '%s' "$BRAIN_CONFIG"; return; fi
  local home="${BRAIN_HOME:-}" pointer="$HOME/.config/brain/env"
  if [ -z "$home" ] && [ -f "$pointer" ]; then
    home="$(set +u; . "$pointer"; printf '%s' "${BRAIN_HOME:-}")"
  fi
  case "$home" in "~"*) home="$HOME${home#\~}" ;; esac
  if [ -n "$home" ] && [ -d "$home/.config" ]; then printf '%s' "$home/.config"; else printf '%s' "$HOME/.config/brain"; fi
}
