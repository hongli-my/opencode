#!/usr/bin/env bash
set -euo pipefail

# Build the CLI from this checkout and install it over the managed binary.
# Usage: script/install-local.sh [--skip-build]
#
# The build pins OPENCODE_CHANNEL=latest so the installed binary keeps using the
# `latest` channel paths (opencode.db, service.json) instead of a per-branch name.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET_DIR="${OPENCODE_INSTALL_DIR:-$HOME/.opencode/bin}"

if [[ "${1:-}" != "--skip-build" ]]; then
  VERSION="${OPENCODE_VERSION:-$(cd "$ROOT" && bun -e 'console.log((await Bun.file("package.json").json()).version)')}"
  echo "building opencode $VERSION"
  (
    cd "$ROOT/packages/cli"
    OPENCODE_CHANNEL="${OPENCODE_CHANNEL:-latest}" OPENCODE_VERSION="$VERSION" \
      bun run build --single --skip-install
  )
fi

BINARY="$(ls "$ROOT"/packages/cli/dist/cli-*/bin/opencode 2>/dev/null | head -1 || true)"
if [[ -z "$BINARY" ]]; then
  echo "No built binary under packages/cli/dist; rerun without --skip-build" >&2
  exit 1
fi

mkdir -p "$TARGET_DIR"
install -m 755 "$BINARY" "$TARGET_DIR/opencode"
# Copying can invalidate the ad-hoc signature, and macOS then SIGKILLs the binary.
if [[ "$(uname -s)" == "Darwin" ]]; then
  codesign --force --sign - "$TARGET_DIR/opencode" >/dev/null 2>&1 || true
fi
"$TARGET_DIR/opencode" --version
