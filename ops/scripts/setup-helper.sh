#!/usr/bin/env bash
set -euo pipefail

HELPER_LINES='^BRAIN_HELPER_(URL|MODEL|TOKEN)='
HELPER_JOB_LINES='^BRAIN_HELPER_MODEL_[A-Z_]+='

helper_is_set() { [ -n "$(config_value BRAIN_HELPER_URL)" ] && [ -n "$(config_value BRAIN_HELPER_MODEL)" ]; }

is_yes() { case "$1" in y|Y|yes|YES) return 0 ;; *) return 1 ;; esac; }

on_this_server() {
  local loopback='^https?://(127\.0\.0\.1|localhost|\[::1\])(:[0-9]+)?(/.*)?$'
  [[ "$1" =~ $loopback ]]
}

drop_lines() {
  local pattern="$1" file tmp
  for file in "$CONFIG/env" "$POINTER/env"; do
    [ -f "$file" ] && grep -q -E "$pattern" "$file" || continue
    tmp="$(umask 077; mktemp "$file.XXXXXX")"
    grep -v -E "$pattern" "$file" > "$tmp" || true
    mv "$tmp" "$file"
  done
}

save_helper() {
  local url="$1" model="$2" token="$3" file="$CONFIG/env" tmp
  mkdir -p "$CONFIG"
  drop_lines "$HELPER_LINES"
  tmp="$(umask 077; mktemp "$file.XXXXXX")"
  {
    [ ! -f "$file" ] || grep '' "$file" || true
    printf 'BRAIN_HELPER_URL=%q\nBRAIN_HELPER_MODEL=%q\n' "$url" "$model"
    [ -z "$token" ] || printf 'BRAIN_HELPER_TOKEN=%q\n' "$token"
  } > "$tmp"
  mv "$tmp" "$file"
}

ask_token() {
  local old="$1" prompt="Token, only if your model server needs one (Enter for none): "
  [ -z "$old" ] || prompt="Token (Enter keeps the one you have, - removes it): "
  read -r -s -p "$prompt" HELPER_TOKEN || HELPER_TOKEN=""
  printf '\n'
  case "$HELPER_TOKEN" in "") HELPER_TOKEN="$old" ;; -) HELPER_TOKEN="" ;; esac
}

ask_job_models() {
  local model="$1" answer
  grep -q -E "$HELPER_JOB_LINES" "$CONFIG/env" || return 0
  say "Some jobs have their own model:"
  grep -E "$HELPER_JOB_LINES" "$CONFIG/env" | sed 's/^/  /'
  read -r -p "Use $model for every job? It deletes these lines. [y/N] " answer || return 0
  if is_yes "$answer"; then drop_lines "$HELPER_JOB_LINES"; fi
}

want_helper() {
  local answer
  if helper_is_set; then
    ok "The home helper is on: $(config_value BRAIN_HELPER_MODEL) at $(config_value BRAIN_HELPER_URL)"
    read -r -p "Change it? [y/N, or off to turn it off] " answer || return 1
    case "$answer" in off|OFF)
      drop_lines '^BRAIN_HELPER_URL='
      ok "Home helper is off. Its model name and token stay for next time."
      return 1 ;;
    esac
  else
    say "The home helper is optional. It works with any local model server on this home server that speaks the OpenAI chat format."
    read -r -p "Turn on the home helper? [y/N] " answer || return 1
  fi
  is_yes "$answer"
}

helper_questions() {
  local url model old_url old_model hint
  want_helper || return 0
  old_url="$(config_value BRAIN_HELPER_URL)"
  old_model="$(config_value BRAIN_HELPER_MODEL)"
  hint="(for example http://127.0.0.1:8080)"
  [ -z "$old_url" ] || hint="[$old_url]"
  read -r -p "Address of your model server $hint: " url || url=""
  read -r -p "Model name, as your model server knows it${old_model:+ [$old_model]}: " model || model=""
  url="${url:-$old_url}"
  model="${model:-$old_model}"
  if [ -z "$url" ] || [ -z "$model" ]; then say "The home helper stays off. It needs an address and a model name."; return 0; fi
  if ! on_this_server "$url"; then say "Nothing changed. The address must be on this home server, like http://127.0.0.1:8080."; return 0; fi
  ask_token "$(config_value BRAIN_HELPER_TOKEN)"
  save_helper "$url" "$model" "$HELPER_TOKEN"
  ask_job_models "$model"
  ok "Home helper is on. Start your model server before you use it."
}

ask_helper() {
  if [ "$DRY" = 1 ] || [ ! -t 0 ]; then
    if helper_is_set; then ok "Home helper is already set"
    elif [ "$DRY" = 1 ]; then would "ask about the home helper"; fi
    return 0
  fi
  helper_questions
}
