#!/usr/bin/env bash
# Makes a GitHub release of this engine: gates, build, tarball, SHA256SUMS, gh release create.
# The owner runs it, on main, after the version bump. An AI helper never runs it.
# Usage: ops/release.sh --notes <file> [--dry-run]
# The notes file holds "What's new", in owner words.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
node "$ROOT/ops/scripts/refuse-under-agent.mjs"

stop() {
  echo "$1" >&2
  exit 1
}

DRY_RUN=""
NOTES=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --notes)
      [ $# -gt 1 ] || stop "--notes needs a file."
      NOTES="$2"
      shift
      ;;
    *) stop "Usage: ops/release.sh --notes <file> [--dry-run]" ;;
  esac
  shift
done
[ -n "$NOTES" ] || stop "Usage: ops/release.sh --notes <file> [--dry-run]"
[ -s "$NOTES" ] || stop "No notes in $NOTES. Write what is new first."
NOTES="$(cd "$(dirname "$NOTES")" && pwd)/$(basename "$NOTES")"

cd "$ROOT"

VERSION="$(node -p 'require("./package.json").version')"
TAG="v$VERSION"
NAME="brain-engine-$VERSION"

REMOTE="$(git remote get-url origin)" || stop "No git remote named origin."
REPO="${REMOTE%/}"
REPO="${REPO%.git}"
REPO="$(printf '%s\n' "$REPO" | sed -E 's#^.*[:/]([^/:]+/[^/:]+)$#\1#')"
[[ "$REPO" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || stop "Could not read <owner>/<repo> from the git remote."

[ -z "$(git status --porcelain)" ] || stop "There are changes that are not committed. Commit them first."
if [ -z "$DRY_RUN" ]; then
  [ "$(git branch --show-current)" = "main" ] || stop "Release from main only."
  command -v gh >/dev/null || stop "gh is not installed."
  if gh release view "$TAG" --repo "$REPO" >/dev/null 2>&1; then
    stop "$TAG is already released. Bump the version first."
  fi
fi
COMMIT="$(git rev-parse HEAD)"

npm run gates:full
npm run build

OUT="$(mktemp -d)"
mkdir "$OUT/files"
git archive --format=tar --prefix="$NAME/" "$COMMIT" | tar -xf - -C "$OUT/files"
cp -R app/dist "$OUT/files/$NAME/app/dist"
printf '{\n  "version": "%s",\n  "repo": "%s"\n}\n' "$VERSION" "$REPO" >"$OUT/files/$NAME/release.json"

TARBALL="$NAME.tar.gz"
COPYFILE_DISABLE=1 tar -czf "$OUT/$TARBALL" -C "$OUT/files" "$NAME"
if command -v sha256sum >/dev/null; then
  (cd "$OUT" && sha256sum "$TARBALL" >SHA256SUMS)
else
  (cd "$OUT" && shasum -a 256 "$TARBALL" >SHA256SUMS)
fi

if [ -n "$DRY_RUN" ]; then
  echo
  echo "Dry run. Nothing was published."
  echo "Release: $TAG of $REPO, at commit $COMMIT"
  echo "Files: $OUT/$TARBALL and $OUT/SHA256SUMS"
  cat "$OUT/SHA256SUMS"
  echo "Notes:"
  cat "$NOTES"
  exit 0
fi

gh release create "$TAG" "$OUT/$TARBALL" "$OUT/SHA256SUMS" \
  --repo "$REPO" --target "$COMMIT" --title "$TAG" --notes-file "$NOTES"
echo "Released $TAG."
