#!/usr/bin/env bash
# Build the GPUIX native FFI static archive.
#
# Default: real standalone GPUI from crates.io (gpui + gpui_platform 0.3.0),
# compiled to a C ABI staticlib. No zed/ submodule, no Node-API, no dlopen.
# Requires Rust >= 1.101.0 (pinned by ../../rust-toolchain.toml) and the
# platform development libraries for gpui_platform (X11/Wayland/EGL/font-kit
# on Linux, Xcode on macOS, MSVC + Windows SDK on Windows).
#
# Optional offline ABI reference (no GPUI, for CI without display toolchains):
#   ./build.sh --reference
set -euo pipefail
cd "$(dirname "$0")"

if [ "${1:-}" = "--reference" ]; then
  CC="${CC:-clang}"
  "$CC" -std=c99 -O2 -c gpuix_ffi.c -o gpuix_ffi.o
  ar rcs libgpuix_ffi.a gpuix_ffi.o
  echo "built reference $(pwd)/libgpuix_ffi.a"
else
  cargo build --release -p gpuix-native-ffi
  case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*)
      cp ./target/release/gpuix_native_ffi.lib ./libgpuix_ffi.lib
      echo "built GPUI $(pwd)/libgpuix_ffi.lib"
      ;;
    *)
      cp ./target/release/libgpuix_native_ffi.a ./libgpuix_ffi.a
      echo "built GPUI $(pwd)/libgpuix_ffi.a"
      ;;
  esac
fi
