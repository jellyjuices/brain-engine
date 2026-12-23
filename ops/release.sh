#!/usr/bin/env bash
# Publishes this version as a GitHub release. The owner runs it on main, after the merge that bumps the version.
set -euo pipefail

stop() { printf '✗ %s\n' "$1" >&2; exit 1; }

NOTES="${1:-}"
[ -f "$NOTES" ] && [ -s "$NOTES" ] || NOTES_MISSING=1
[ -n "${NOTES_MISSING:-}" ] || NOTES="$(cd "$(dirname "$NOTES")" && pwd -P)/$(basename "$NOTES")"

cd "$(dirname "$0")/.."
node ops/scripts/refuse-under-agent.mjs
[ -z "${NOTES_MISSING:-}" ] || stop "Use: ops/release.sh <notes file>. Write what is new in that file."
. ops/scripts/engine-dir.sh

check_checkout() {
  [ "$(git rev-parse --abbrev-ref HEAD)" = main ] || stop "Release from the main branch only."
  [ -z "$(git status --porcelain)" ] || stop "There are changes that are not committed. Commit them first."
}

check_tag_is_free() {
  local found=0
  git rev-parse -q --verify "refs/tags/$TAG" >/dev/null && stop "The tag $TAG already exists. Bump the version first."
  git ls-remote --exit-code --tags origin "refs/tags/$TAG" >/dev/null || found=$?
  [ "$found" != 0 ] || stop "The tag $TAG already exists on the remote. Bump the version first."
  [ "$found" = 2 ] || stop "Could not ask the remote about the tag $TAG."
}

check_checkout
VERSION="$(node -p 'require("./package.json").version')"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || stop "The version $VERSION in package.json is not valid."
TAG="v$VERSION"
REPO="$(repo_from_url "$(git remote get-url origin)")" || stop "The remote origin is not a GitHub repository."
check_tag_is_free
HEAD_ID="$(git rev-parse HEAD)"
REMOTE_MAIN="$(git ls-remote origin refs/heads/main)" || stop "Could not reach the remote."
[ "${REMOTE_MAIN%%[[:space:]]*}" = "$HEAD_ID" ] || stop "main on the remote is not the same as main here. Push or pull first."

npm run gates:full
npm run build
check_checkout
[ "$(git rev-parse HEAD)" = "$HEAD_ID" ] || stop "main changed while the gates ran. Run this again."
[ -f app/dist/index.html ] || stop "The app build is missing."

OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
STAGE="$OUT/stage"
NAME="brain-engine-$VERSION.tar.gz"
mkdir -p "$STAGE/app"
git archive --format=tar "$HEAD_ID" | tar -xf - -C "$STAGE"
cp -R app/dist "$STAGE/app/dist"
printf '{ "version": "%s", "repo": "%s" }\n' "$VERSION" "$REPO" > "$STAGE/release.json"

PRIVATE="$(cd "$STAGE" && find . \( -name '.env' -o -name '.env.*' -o -name '*.env' -o -name '.dev.vars' -o -name '.config' -o -name '*.local.*' -o -name 'wrangler.toml' \))"
[ -z "$PRIVATE" ] || stop "The release would hold private files: $PRIVATE"
node ops/scripts/privacy-check.mjs "$STAGE"

COPYFILE_DISABLE=1 tar -czf "$OUT/$NAME" -C "$STAGE" .
(cd "$OUT" && shasum -a 256 "$NAME" > SHA256SUMS)
cp "$STAGE/release.json" "$OUT/release.json"
gh release create "$TAG" "$OUT/$NAME" "$OUT/SHA256SUMS" "$OUT/release.json" \
  --repo "$REPO" --target "$HEAD_ID" --title "$VERSION" --notes-file "$NOTES"
printf '✓ Released %s\n' "$TAG"
