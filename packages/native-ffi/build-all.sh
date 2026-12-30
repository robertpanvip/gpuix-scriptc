#!/usr/bin/env bash
# Build the native FFI archive for the current host, regenerate all manifests,
# and verify the @ts-pan/react scriptc entry compiles against this target.
set -euo pipefail
cd "$(dirname "$0")"

REFERENCE="${1:-}"
TARGET="${2:-}"
if [ -z "$TARGET" ]; then
  case "$(uname -s):$(uname -m)" in
    Linux:x86_64)   TARGET=linux-x64-gnu ;;
    Linux:aarch64)  TARGET=linux-arm64-gnu ;;
    Darwin:arm64)   TARGET=macos-arm64 ;;
    Darwin:x86_64)  TARGET=macos-x64 ;;
    MINGW*:x86_64|MSYS*:x86_64|CYGWIN*:x86_64) TARGET=windows-x64-msvc ;;
    *) echo "Unknown host target; pass it explicitly: $0 [target]" >&2; exit 1 ;;
  esac
fi

python3 generate-manifests.py
# shellcheck disable=SC2086
./build.sh $REFERENCE

ENTRY=../../packages/react/scriptc/index.ts
scriptc coverage --ffi "ffi.${TARGET}.json" --fail-on=blockers "$ENTRY"
scriptc build --emit=obj --ffi "ffi.${TARGET}.json" "$ENTRY"
echo "OK ${TARGET}"
