#!/bin/bash
set -euo pipefail

usage() {
  cat <<'TXT'
Use: setup.sh [--update] [--helper] [--brain PATH] [--no-jobs] [--no-install] [--no-keys] [--force-agent-files] [--dry-run]

  --update              after you pull a new engine version: install packages, replace the agent files, restart the
                        jobs. It asks nothing and keeps your keys and settings. It needs a brain that is set up
  --helper              only turn on, change or turn off the home helper. It touches nothing else
  --brain PATH         the brain folder (default: BRAIN_HOME, then the one in your config, then ~/brain)
  --no-jobs             skip the launchd jobs and the SwiftBar plugin
  --no-install          skip npm install and the app build
  --no-keys             skip the optional keys (outside tool sign-in values and the Cloudflare token)
  --force-agent-files   replace the agent files (AGENTS.md, .claude/) in the brain folder with the starter ones
  --start               what ops/start.sh runs: ask only for the notes folder, keep the home server awake, and
                        leave each job that already runs as it is
  --dry-run             check and print, but change nothing outside this repo

Keys and settings go to the hidden .config/ folder in the brain. ~/.config/brain/env only says where
Node, the engine and the brain are. When BRAIN_CONFIG is set, everything goes there.
TXT
}

DRY=0 JOBS=1 INSTALL=1 KEYS=1 FORCE_AGENT=0 UPDATE=0 HELPER=0 START=0 BRAIN_ARG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --brain) BRAIN_ARG="${2:?--brain needs a path}"; shift 2 ;;
    --no-jobs) JOBS=0; shift ;;
    --no-install) INSTALL=0; shift ;;
    --no-keys) KEYS=0; shift ;;
    --force-agent-files) FORCE_AGENT=1; shift ;;
    --update) UPDATE=1; FORCE_AGENT=1; shift ;;
    --helper) HELPER=1; shift ;;
    --start) START=1; shift ;;
    --dry-run) DRY=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) usage; exit 1 ;;
  esac
done
[ "$UPDATE" = 0 ] || exec </dev/null

ENGINE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
. "$ENGINE/ops/scripts/say.sh"
. "$ENGINE/ops/scripts/engine-dir.sh"
. "$ENGINE/ops/scripts/fill-job.sh"
RELEASE_BASE="$(release_base "$ENGINE" || true)"
POINTER="${BRAIN_CONFIG:-$HOME/.config/brain}"
CONFIG=""
AGENTS_DIR="$HOME/Library/LaunchAgents"
LOGS="$HOME/Library/Logs/brain"

config_value() {
  local file value=""
  for file in "${CONFIG:-$POINTER}/env" "$POINTER/env"; do
    [ -f "$file" ] || continue
    value="$(set +u; . "$file"; eval "printf '%s' \"\${$1:-}\"")"
    [ -z "$value" ] || break
  done
  printf '%s' "$value"
}

expand_home() { case "$1" in "~"*) printf '%s' "$HOME${1#\~}" ;; *) printf '%s' "$1" ;; esac; }
if [ -n "$BRAIN_ARG" ]; then
  BRAIN_HOME="$(expand_home "$BRAIN_ARG")"
elif [ -n "${BRAIN_HOME:-}" ] || [ -n "$(config_value BRAIN_HOME)" ]; then
  BRAIN_HOME="$(expand_home "${BRAIN_HOME:-$(config_value BRAIN_HOME)}")"
elif [ "$DRY" = 1 ] || [ ! -t 0 ]; then
  BRAIN_HOME="$HOME/brain"
  if [ "$START$DRY" = 11 ]; then would "ask where your notes live [~/brain]"; fi
else
  answer=""
  read -r -p "Where should your notes live? [~/brain] " answer || answer=""
  if [ -z "$answer" ]; then answer="$HOME/brain"; fi
  BRAIN_HOME="$(expand_home "$answer")"
fi
case "$BRAIN_HOME" in "${RELEASE_BASE:-$ENGINE}"|"${RELEASE_BASE:-$ENGINE}"/*) stop "The brain folder cannot be inside the engine." ;; esac
if [ "$UPDATE$HELPER" != 00 ] && [ ! -f "$BRAIN_HOME/AGENTS.md" ]; then stop "No brain is set up at $BRAIN_HOME yet. Run ops/setup.sh first."; fi
if [ -n "${BRAIN_CONFIG:-}" ]; then
  CONFIG="$BRAIN_CONFIG"
elif [ ! -d "$BRAIN_HOME/.config" ] && [ -n "$(ls -A "$POINTER" 2>/dev/null | grep -v -x env || true)" ]; then
  CONFIG="$POINTER"
  say "Your keys are still in $POINTER. Move them into the brain: brain migrate config --write"
else
  CONFIG="$BRAIN_HOME/.config"
fi
use_current() {
  [ -n "$RELEASE_BASE" ] || return 0
  if [ ! -e "$RELEASE_BASE/current" ]; then
    if [ "$DRY" = 1 ]; then would "point $RELEASE_BASE/current at this version"; return 0; fi
    ln -sfn "releases/$(basename "$ENGINE")" "$RELEASE_BASE/current"
  fi
  ENGINE="$RELEASE_BASE/current"
}

check_tools() {
  if ! command -v git >/dev/null 2>&1; then
    stop "git is missing. Run: xcode-select --install   Then run this again."
  fi
  ok "git"
  [ "$START" = 0 ] || return 0
  if ! command -v brew >/dev/null 2>&1; then
    say "Install Homebrew from https://brew.sh to add more tools."
    return 0
  fi
  ok "Homebrew"
  [ -n "${NODE:-}" ] || command -v node >/dev/null 2>&1 && return 0
  [ "$DRY" = 1 ] && { would "ask to install Node"; return 0; }
  [ -t 0 ] || return 0
  local answer
  read -r -p "Install Node now? [y/N] " answer || return 0
  case "$answer" in y|Y|yes|YES) brew install node || stop "brew install node failed." ;; esac
}

check_node() {
  local found="${NODE:-$(command -v node || true)}"
  if [ -z "$found" ] && [ "$START$DRY" = 11 ]; then NODE_BIN=node NODE_DIR=/usr/bin; would "check the new Node"; return 0; fi
  [ -n "$found" ] || stop "Node is not installed. Run: brew install node   Then run this again."
  NODE_BIN="$(cd "$(dirname "$found")" && pwd -P)/$(basename "$found")"
  NODE_BIN="$(readlink -f "$NODE_BIN" 2>/dev/null || printf '%s' "$NODE_BIN")"
  case "$NODE_BIN" in *fnm_multishells*) stop "Node resolves to a temporary fnm path. Set NODE to a fixed node path." ;; esac
  "$NODE_BIN" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)' \
    || stop "Node $("$NODE_BIN" -v) is too old. You need 22.18 or later."
  "$NODE_BIN" --disable-warning=ExperimentalWarning -e "new (require('node:sqlite').DatabaseSync)(':memory:').exec('create virtual table t using fts5(a)')" \
    || stop "This Node has no SQLite full-text search. Run: brew install node"
  NODE_DIR="$(dirname "$NODE_BIN")"
  ok "Node $("$NODE_BIN" -v) at $NODE_BIN"
}

install_packages() {
  if [ "$START$DRY" = 11 ]; then would "install the packages and build the app"; return 0; fi
  mkdir -p "$HOME/Library/Logs/brain"
  local log="$HOME/Library/Logs/brain/setup.log"
  if [ "$INSTALL" = 1 ]; then
    say "Installing packages"
    (cd "$ENGINE" && PATH="$NODE_DIR:$PATH" npm install --silent 2>&1 | tee -a "$log") || {
      stop "$(tail -n 10 "$log") $log"
    }
  fi
  chmod +x "$ENGINE/engine/bin/brain.ts" "$ENGINE/ops/daily.sh" "$ENGINE/ops/launchd/status.sh" "$ENGINE/ops/swiftbar/brain.5m.sh"
  if [ "$INSTALL" = 0 ]; then
    say "Skipped npm install and the build (--no-install)"
    return 0
  fi
  if [ ! -f "$ENGINE/app/dist/index.html" ]; then
    if [ "$DRY" = 1 ]; then would "build the app"; else
      say "Building the app"
      (cd "$ENGINE" && PATH="$NODE_DIR:$PATH" npm run -s build 2>&1 | tee -a "$log") || {
        stop "$(tail -n 10 "$log") $log"
      }
    fi
  fi
  ok "Packages installed"
}

is_agent_file() {
  case "$1" in AGENTS.md|.claude/*) return 0 ;; *) return 1 ;; esac
}

open_first_setup() {
  local rel file="$BRAIN_HOME/.brain/settings.json"
  for rel in AGENTS.md .brain/settings.json me/settings.yaml; do
    [ ! -e "$BRAIN_HOME/$rel" ] || return 0
  done
  if [ "$DRY" = 1 ]; then would "write $file, so the app opens the first setup"; return; fi
  mkdir -p "$(dirname "$file")"
  printf '{\n  "setup": { "state": "open" }\n}\n' > "$file"
}

copy_starter() {
  local added=0 replaced=0 rel target
  [ "$DRY" = 1 ] || mkdir -p "$BRAIN_HOME"
  while IFS= read -r rel; do
    target="$BRAIN_HOME/$rel"
    [ "$rel" = gitignore ] && target="$BRAIN_HOME/.gitignore"
    if [ "$(basename "$rel")" = .gitkeep ]; then
      [ -d "$(dirname "$target")" ] && continue
    elif [ -e "$target" ]; then
      is_agent_file "$rel" && [ "$FORCE_AGENT" = 1 ] || continue
      replaced=$((replaced + 1))
    else
      added=$((added + 1))
    fi
    if [ "$DRY" = 1 ]; then would "write $target"; continue; fi
    mkdir -p "$(dirname "$target")"
    cp -p "$ENGINE/starter/$rel" "$target"
  done < <(cd "$ENGINE/starter" && find . -type f ! -name .DS_Store | sed 's|^\./||' | sort)
  ok "Brain folder $BRAIN_HOME: $added starter files added, $replaced agent files replaced"
}

write_config() {
  if [ "$DRY" = 1 ]; then would "write $POINTER/env and make $CONFIG"; return; fi
  mkdir -p "$POINTER" "$CONFIG"
  chmod 700 "$CONFIG"
  if [ "$CONFIG" = "$BRAIN_HOME/.config" ] && ! grep -qx '.config/' "$BRAIN_HOME/.gitignore" 2>/dev/null; then
    printf '.config/\n' >> "$BRAIN_HOME/.gitignore"
  fi
  local kept=""
  [ -f "$POINTER/env" ] && kept="$(grep -v -E '^(NODE|BRAIN_HOME|BRAIN_ENGINE)=' "$POINTER/env" || true)"
  { printf 'NODE=%q\nBRAIN_HOME=%q\nBRAIN_ENGINE=%q\n' "$NODE_BIN" "$BRAIN_HOME" "$ENGINE"; [ -z "$kept" ] || printf '%s\n' "$kept"; } > "$POINTER/env"
  ok "Paths in $POINTER/env, keys in $CONFIG"
}

write_updates_from() {
  [ -z "$(config_value BRAIN_UPDATES_FROM)" ] || return 0
  local repo
  repo="$(engine_repo "$ENGINE" "$NODE_BIN" 2>/dev/null || true)"
  [ -n "$repo" ] || return 0
  if [ "$DRY" = 1 ]; then would "save where releases come from in $CONFIG/env"; return; fi
  [ ! -s "$CONFIG/env" ] || [ -z "$(tail -c 1 "$CONFIG/env")" ] || printf '\n' >> "$CONFIG/env"
  printf 'BRAIN_UPDATES_FROM=%q\n' "$repo" >> "$CONFIG/env"
}

send_hex_test() {
  local url="$1" queue="${BRAIN_HEX_QUEUE:-$CONFIG/hex-queue.jsonl}" tmp
  if ! printf 'brain setup test entry' | BRAIN_URL="$url" PATH="$NODE_DIR:$PATH" bash "$ENGINE/ops/scripts/hex-to-brain.sh" >/dev/null 2>&1; then
    say "The test entry did not send. The agent token may be missing. Run setup again to retry."
    return 0
  fi
  if [ -f "$queue" ] && grep -q 'setup test entry' "$queue"; then
    tmp="$(mktemp)"
    grep -v 'setup test entry' "$queue" > "$tmp" || true
    mv "$tmp" "$queue"
    say "The test entry did not send. Nothing answered at $url. Start the home server, then run setup again to retry."
    return 0
  fi
  ok "The test entry reached the brain"
}

ask_hex() {
  if [ "$DRY" = 1 ]; then would "ask about the Hex plugin, which sends voice notes from Hex to the brain"; return; fi
  [ -t 0 ] || return 0
  local state
  state="$(doctor_text)"
  if printf '%s\n' "$state" | plugin_line_changed hex; then
    say "The Hex line changed. Copy the new line from Settings and paste it into Hex."
    return 0
  fi
  if printf '%s\n' "$state" | plugin_on hex; then
    ok "The Hex plugin is on"
    url="$(config_value BRAIN_URL)"
    say "Paste this into Hex, in the command that runs after a dictation:"
    printf '  BRAIN_URL=%s bash %s\n' "$url" "$ENGINE/ops/scripts/hex-to-brain.sh"
    return 0
  fi
  local answer url
  read -r -p "Turn on the Hex plugin? It sends voice notes from Hex to the brain. [y/N] " answer || return 0
  case "$answer" in y|Y|yes|YES) ;; *) return 0 ;; esac
  PATH="$NODE_DIR:$PATH" bash "$ENGINE/ops/scripts/door-token.sh" || { say "The agent token was not made. Run later: ops/scripts/door-token.sh"; return 0; }
  url="$(config_value BRAIN_URL)"
  if [ -n "$url" ]; then
    ok "Hex plugin address is already set: $url"
  else
    say "On a device that is not the home server, use the door address."
    read -r -p "Address of the brain [http://127.0.0.1:8787]: " url || url=""
    url="${url:-http://127.0.0.1:8787}"
    local kept
    kept="$(grep -v -E '^BRAIN_URL=' "$CONFIG/env" || true)"
    { [ -z "$kept" ] || printf '%s\n' "$kept"; printf 'BRAIN_URL=%q\n' "$url"; } > "$CONFIG/env"
    ok "Hex plugin address saved in $CONFIG/env"
  fi
  if doctor_text | plugin_on hex; then
    say "Paste this into Hex, in the command that runs after a dictation:"
    printf '  BRAIN_URL=%s bash %s\n' "$url" "$ENGINE/ops/scripts/hex-to-brain.sh"
    send_hex_test "$url"
  else
    say "Hex is off in Settings. Connect it there."
  fi
}

link_command() {
  if [ "$DRY" = 1 ]; then would "link brain to ~/.local/bin/brain and the global npm bin"; return; fi
  mkdir -p "$HOME/.local/bin"
  ln -sfn "$ENGINE/engine/bin/brain.ts" "$HOME/.local/bin/brain"
  [ -n "$RELEASE_BASE" ] || (cd "$ENGINE/engine" && PATH="$NODE_DIR:$PATH" npm link --silent >/dev/null 2>&1) || true
  case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *)
    grep -q '.local/bin' "$HOME/.zshrc" 2>/dev/null || echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.zshrc"
    say "Open a new terminal tab to use brain" ;;
  esac
  ok "brain command linked to ~/.local/bin/brain"
}

init_git() {
  if [ -d "$BRAIN_HOME/.git" ]; then ok "Brain folder is already a git repo"; return; fi
  if [ "$DRY" = 1 ]; then would "git init $BRAIN_HOME with a first commit"; return; fi
  (cd "$BRAIN_HOME" && git init -q)
  if [ -z "$(cd "$BRAIN_HOME" && git config user.name)" ]; then
    (cd "$BRAIN_HOME" && git config user.name "Brain owner")
  fi
  if [ -z "$(cd "$BRAIN_HOME" && git config user.email)" ]; then
    (cd "$BRAIN_HOME" && git config user.email "owner@brain.local")
  fi
  (cd "$BRAIN_HOME" && git add -A && git commit -q -m "Start the second brain")
  ok "Git repo created with a first commit"
}

script_runs() {
  local jobs
  [ -n "$JOB_SCRIPT" ] || return 1
  jobs="$("$JOB_SCRIPT" jobs)" || stop "$JOB_SCRIPT did not list its jobs. See docs/service-setup.md."
  printf '%s\n' $jobs | grep -qx "$1"
}

restart_with_script() {
  local label="$1" name="${1##*.}"
  if [ "$START" = 1 ]; then
    case "$("$JOB_SCRIPT" state "$name" 2>/dev/null || true)" in running|waiting) ok "Job $name already runs with your own script"; return ;; esac
  fi
  if [ "$DRY" = 1 ]; then would "restart $name with $JOB_SCRIPT"; return; fi
  if command -v launchctl >/dev/null 2>&1; then
    launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
    launchctl disable "gui/$(id -u)/$label" 2>/dev/null || true
  fi
  "$JOB_SCRIPT" stop "$name" >/dev/null || stop "$JOB_SCRIPT did not stop $name."
  "$JOB_SCRIPT" start "$name" >/dev/null || stop "$JOB_SCRIPT did not start $name."
  ok "Job $name started with your own script"
}

job_text() {
  local cf="${CLOUDFLARED:-/usr/bin/true}"
  fill_job "$NODE_BIN" "$ENGINE" "$1" \
    "NODE=$NODE_BIN" "NODE_DIR=$NODE_DIR" "GIT_DIR=$(dirname "$(command -v git)")" "ENGINE=$ENGINE" "BRAIN_HOME=$BRAIN_HOME" \
    "LOGS=$LOGS" "HOME=$HOME" "CONFIG=$CONFIG" "CLOUDFLARED=$cf" "CLOUDFLARED_DIR=$(dirname "$cf")"
}

job_is_current() {
  [ -f "$AGENTS_DIR/$1.plist" ] && launchctl print "gui/$(id -u)/$1" >/dev/null 2>&1 \
    && [ "$(job_text "$1" 2>/dev/null)" = "$(cat "$AGENTS_DIR/$1.plist")" ]
}

load_job() {
  local label="$1" plist="$AGENTS_DIR/$1.plist" i
  if script_runs "${label##*.}"; then restart_with_script "$label"; return; fi
  if [ "$START" = 1 ] && job_is_current "$label"; then ok "Job $label is already loaded"; return; fi
  if [ "$DRY" = 1 ]; then would "write $plist and load it"; return; fi
  job_text "$label" > "$plist" || stop "$plist could not be written."
  plutil -lint "$plist" >/dev/null || stop "$plist is not a valid plist."
  launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
  for i in 1 2 3 4 5 6 7 8 9 10; do
    launchctl print "gui/$(id -u)/$label" >/dev/null 2>&1 || break
    sleep 0.5
  done
  launchctl bootstrap "gui/$(id -u)" "$plist" || {
    sleep 2
    if ! err=$(launchctl bootstrap "gui/$(id -u)" "$plist" 2>&1); then
      mkdir -p "$LOGS"
      printf '%s\n' "$err" >> "$LOGS/setup.log"
      stop "Job $label did not load. See $LOGS/setup.log"
    fi
  }
  ok "Job $label loaded"
}

install_jobs() {
  JOB_SCRIPT="$(config_value BRAIN_JOB_CONTROL)"
  [ "$DRY" = 1 ] || mkdir -p "$LOGS" "$AGENTS_DIR"
  load_job com.brain.daily
  load_job com.brain.serve
  [ "$START" = 0 ] || load_job com.brain.awake
  [ -z "$RELEASE_BASE" ] || load_job com.brain.update
  if [ -f "$CONFIG/relay.env" ]; then load_job com.brain.pull
  else say "No $CONFIG/relay.env, so the phone pull is not set. See docs/phone-setup.md."; fi
  if CLOUDFLARED="$(command -v cloudflared)" && [ -f "$CONFIG/cloudflared.yml" ]; then load_job com.brain.tunnel
  else say "Tunnel not set. It needs cloudflared and $CONFIG/cloudflared.yml. See docs/phone-setup.md."; fi
}

link_swiftbar() {
  local dir
  dir="$(defaults read com.ameba.SwiftBar PluginDirectory 2>/dev/null || true)"
  dir="$(expand_home "$dir")"
  if [ -z "$dir" ] || [ ! -d "$dir" ]; then say "SwiftBar not found. It is optional and shows your to-dos in the menu bar. Get it with: brew install --cask swiftbar   Then run setup again."; return; fi
  if [ "$DRY" = 1 ]; then would "link the SwiftBar plugin into $dir"; return; fi
  ln -sfn "$ENGINE/ops/swiftbar/brain.5m.sh" "$dir/brain.5m.sh"
  open -g "swiftbar://refreshallplugins" 2>/dev/null || true
  ok "SwiftBar plugin linked into $dir"
}

first_run() {
  if [ "$DRY" = 1 ]; then would "run brain index and brain check in $BRAIN_HOME"; return; fi
  BRAIN_HOME="$BRAIN_HOME" "$NODE_BIN" --disable-warning=ExperimentalWarning "$ENGINE/engine/bin/brain.ts" index
  [ "$UPDATE" = 0 ] || return 0
  BRAIN_HOME="$BRAIN_HOME" "$NODE_BIN" --disable-warning=ExperimentalWarning "$ENGINE/engine/bin/brain.ts" check || true
}
. "$ENGINE/ops/scripts/setup-helper.sh"
if [ "$HELPER" = 1 ]; then ask_helper; exit 0; fi
use_current
check_tools
check_node
install_packages
open_first_setup
copy_starter
write_config
write_updates_from
if [ "$START" = 1 ]; then
  link_command
  init_git
  install_jobs
  first_run
  exit 0
fi
ask_helper
. "$ENGINE/ops/scripts/setup-voice.sh"
ask_voice
link_command
init_git
if [ "$JOBS" = 1 ]; then install_jobs; link_swiftbar; else say "Skipped jobs and SwiftBar (--no-jobs)"; fi
first_run
. "$ENGINE/ops/scripts/setup-plugins.sh"
ask_hex
. "$ENGINE/ops/scripts/setup-keys.sh"
. "$ENGINE/ops/scripts/worker-secrets.sh"
. "$ENGINE/ops/scripts/setup-calendar.sh"
if [ "$DRY" = 1 ] || [ -t 0 ]; then ask_calendar; fi
if [ "$KEYS" = 0 ]; then say "Skipped the optional keys (--no-keys)"
elif [ "$DRY" = 1 ]; then would "ask for the optional keys"
elif [ -t 0 ]; then ask_keys; fi
if [ "$DRY" != 1 ] && [ -t 0 ]; then
  answer=""
  read -r -p "Set up the phone app now? [y/N] " answer || answer=""
  case "$answer" in
    y|Y|yes|YES)
      if [ -f "$ENGINE/ops/phone.sh" ]; then
        bash "$ENGINE/ops/phone.sh" || say "The phone setup stopped. Run it again: ops/phone.sh"
      else
        say "The phone setup is not in this version yet. See docs/phone-setup.md."
      fi
      ;;
  esac
fi
echo
say "Claude Code in your notes folder obeys AI off and locked notes. Other programs on the home server can still read the files."
if [ "$DRY" = 1 ]; then
  ok "Dry run finished."
elif [ "$UPDATE" = 1 ]; then
  ok "Update complete. Your notes, keys and settings did not change."
  say "To add a key, voice, a plugin or the phone app: ops/setup.sh"
else
  ok "All set. Type: brain"
  say "Your app: http://127.0.0.1:8787"
  say "The app holds your to-dos and notes. The menu bar shows what is due today."
  [ "$JOBS" = 1 ] && open "http://127.0.0.1:8787" 2>/dev/null || true
fi
