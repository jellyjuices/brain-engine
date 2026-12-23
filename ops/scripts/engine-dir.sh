#!/bin/bash
engine_is_release() { [ -f "$1/release.json" ] && [ ! -e "$1/.git" ]; }

release_base() {
  local parent
  engine_is_release "$1" || return 1
  parent="$(dirname "$1")"
  [ "$(basename "$parent")" = releases ] || return 1
  dirname "$parent"
}
