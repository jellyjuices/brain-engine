#!/usr/bin/env bash
set -euo pipefail

ask_voice() {
  if [ -n "$(config_value BRAIN_WHISPER_BIN)" ] && [ -n "$(config_value BRAIN_WHISPER_MODEL)" ]; then ok "Voice is already set"; return; fi
  if [ "$DRY" = 1 ]; then would "ask about voice"; return; fi
  [ -t 0 ] || return 0
  local answer
  read -r -p "Turn on voice? It installs whisper.cpp and a speech model (about 150 MB) on this home server. [y/N] " answer || return 0
  case "$answer" in y|Y|yes|YES) ;; *) return 0 ;; esac
  local model
  read -r -p "Model (base.en or small.en) [base.en]: " model || model=""
  model="${model:-base.en}"
  if ! command -v brew >/dev/null 2>&1; then
    say "Install Homebrew from https://brew.sh to add more tools."
    return 0
  fi
  if ! command -v whisper-cli >/dev/null 2>&1; then
    brew install whisper-cpp || stop "brew install whisper-cpp failed."
  fi
  local whisper_bin
  whisper_bin="$(command -v whisper-cli)"
  mkdir -p "$CONFIG/whisper"
  local model_file="$CONFIG/whisper/ggml-${model}.bin"
  if [ ! -f "$model_file" ]; then
    curl -fL "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-${model}.bin" -o "$model_file" || stop "Download of ggml-${model}.bin failed."
  fi
  local kept
  kept="$(grep -v -E '^(BRAIN_WHISPER_BIN|BRAIN_WHISPER_MODEL)=' "$CONFIG/env" || true)"
  { [ -z "$kept" ] || printf '%s\n' "$kept"; printf 'BRAIN_WHISPER_BIN=%q\nBRAIN_WHISPER_MODEL=%q\n' "$whisper_bin" "$model_file"; } > "$CONFIG/env"
  ok "Voice is on"
}
