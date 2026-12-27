#!/bin/bash
set -euo pipefail

usage() {
  cat <<'TXT'
Use: start.sh [--dry-run]

Sets up the home server with one command. It installs Homebrew, Node and cloudflared when they are missing, asks
where your notes live, starts the server, keeps this computer awake and opens the app.
A second run changes nothing that is there already.

  --dry-run   print each step, but change nothing
TXT
}

DRY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) usage; exit 1 ;;
  esac
done

ENGINE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
. "$ENGINE/ops/scripts/say.sh"
APP="http://127.0.0.1:8787"
BREW_INSTALLER="https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh"

find_brew() {
  local dir
  command -v brew >/dev/null 2>&1 && return 0
  for dir in ${HOMEBREW_PREFIX:-/opt/homebrew /usr/local}; do
    [ -x "$dir/bin/brew" ] || continue
    export PATH="$dir/bin:$PATH"
    return 0
  done
  return 1
}

install_brew() {
  local installer
  say "Installing Homebrew. It can ask for the password of this computer."
  installer="$(curl -fsSL "$BREW_INSTALLER")" || stop "Homebrew could not be downloaded. Check the internet connection. Then run ops/start.sh again."
  /bin/bash -c "$installer" || stop "Homebrew was not installed. Install it from https://brew.sh. Then run ops/start.sh again."
  find_brew || stop "Homebrew was not found. Install it from https://brew.sh. Then run ops/start.sh again."
}

install_tools() {
  local tools="" names="" has_brew=1 answer=""
  find_brew || has_brew=0
  if [ -z "${NODE:-}" ] && ! command -v node >/dev/null 2>&1; then tools="node" names="Node"; fi
  if ! command -v cloudflared >/dev/null 2>&1; then tools="${tools:+$tools }cloudflared" names="${names:+$names, }cloudflared"; fi
  if [ -z "$tools" ]; then ok "Node and cloudflared are installed"; return 0; fi
  [ "$has_brew" = 1 ] || names="Homebrew, $names"
  if [ "$DRY" = 1 ]; then would "ask to install: $names"; return 0; fi
  read -r -p "Install what is missing ($names)? [y/N] " answer || true
  case "$answer" in
    y|Y|yes|YES) ;;
    *) stop "Nothing was installed. The brain needs: $names. Run ops/start.sh again and type y, or install them yourself first." ;;
  esac
  [ "$has_brew" = 1 ] || install_brew
  brew install $tools || stop "brew install $tools failed. Read the lines above. Then run ops/start.sh again."
  ok "Installed: $names"
}

run_setup() {
  if [ "$DRY" = 1 ]; then bash "$ENGINE/ops/setup.sh" --start --dry-run; else bash "$ENGINE/ops/setup.sh" --start; fi
}

wait_for_server() {
  local tries=30
  until curl -fsS -o /dev/null --max-time 2 "$APP/api/health" 2>/dev/null; do
    tries=$((tries - 1))
    [ "$tries" -gt 0 ] || stop "The home server did not answer. See $HOME/Library/Logs/brain/serve.log. Then run ops/start.sh again."
    sleep 1
  done
}

install_tools
run_setup
if [ "$DRY" = 1 ]; then
  would "wait until the home server answers at $APP/api/health"
  would "open $APP"
  ok "Dry run finished."
  exit 0
fi
wait_for_server
ok "The home server is on. Your app: $APP"
open "$APP" 2>/dev/null || say "Open $APP in your browser."
