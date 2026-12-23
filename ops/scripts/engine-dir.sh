#!/bin/bash
engine_is_release() { [ -f "$1/release.json" ] && [ ! -e "$1/.git" ]; }

release_base() {
  local parent
  engine_is_release "$1" || return 1
  parent="$(dirname "$1")"
  [ "$(basename "$parent")" = releases ] || return 1
  dirname "$parent"
}

repo_from_url() {
  local path="" url='^(https://([^/@]+@)?github\.com/|ssh://git@github\.com/|git@github\.com:)(.+)$'
  [[ "$1" =~ $url ]] || return 1
  path="${BASH_REMATCH[3]}"
  path="${path%/}"
  path="${path%.git}"
  [[ "$path" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || return 1
  printf '%s' "$path"
}

engine_repo() {
  if engine_is_release "$1"; then
    "$2" -e 'const {repo}=JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8"));if(repo)process.stdout.write(repo)' "$1/release.json"
  elif [ -e "$1/.git" ]; then
    repo_from_url "$(git -C "$1" remote get-url origin 2>/dev/null || true)"
  fi
}
