#!/usr/bin/env bash
# Runs the pinned PocketBase binary, downloading it on first use (checksum-verified).
# PB_DATA overrides the data folder (tests use a scratch one).
# Usage: pb/pocketbase.sh serve | pb/pocketbase.sh superuser upsert EMAIL PASS | ...
set -euo pipefail

VERSION=0.40.6
DIR="$(cd "$(dirname "$0")" && pwd)"
BIN="$DIR/.bin/pocketbase-$VERSION"

if [[ ! -x "$BIN" ]]; then
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64) PLATFORM=linux_amd64 ;;
    Linux-aarch64) PLATFORM=linux_arm64 ;;
    Darwin-arm64) PLATFORM=darwin_arm64 ;;
    Darwin-x86_64) PLATFORM=darwin_amd64 ;;
    *) echo "Unsupported platform: $(uname -s)-$(uname -m)" >&2; exit 1 ;;
  esac
  ZIP="pocketbase_${VERSION}_${PLATFORM}.zip"
  URL="https://github.com/pocketbase/pocketbase/releases/download/v$VERSION"
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  curl -fsSL -o "$TMP/$ZIP" "$URL/$ZIP"
  curl -fsSL -o "$TMP/checksums.txt" "$URL/checksums.txt"
  (cd "$TMP" && grep " $ZIP\$" checksums.txt | sha256sum -c --quiet -)
  unzip -q "$TMP/$ZIP" pocketbase -d "$TMP"
  mkdir -p "$DIR/.bin"
  mv "$TMP/pocketbase" "$BIN"
  chmod +x "$BIN"
  # The EXIT trap still cleans up after a failed download, but `exec` below would skip it on success.
  rm -rf "$TMP"
  trap - EXIT
fi

# PocketBase defaults these to the binary's folder (.bin/), so point them next to this script.
exec "$BIN" "$@" --dir="${PB_DATA:-$DIR/pb_data}" --migrationsDir="$DIR/pb_migrations" --hooksDir="$DIR/pb_hooks" --publicDir="$DIR/pb_public"
