#!/usr/bin/env python3
"""Generate per-target scriptc FFI manifests from the single ABI source.

ffi.base.json holds the platform-independent ABI (ffi_format + 35 functions).
targets.json holds only the per-target link inputs (archive, frameworks,
system_libraries). Run this after editing either source file.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
base = json.loads((HERE / "ffi.base.json").read_text())
targets = json.loads((HERE / "targets.json").read_text())

functions = base["functions"]
assert base["ffi_format"] == 7
# 35 C symbols are exported in total; gpuix_ffi_emit_event is Rust->callback
# only, so the TS-bound manifest carries 34 functions.
assert len(functions) == 34, f"expected 34 ABI functions, got {len(functions)}"


def check_unique(items, label):
    assert len(items) == len(set(items)), f"duplicate entry in {label}"


for target, config in targets.items():
    frameworks = config.get("frameworks", [])
    system_libraries = config.get("system_libraries", [])
    archive = config["archive"]
    check_unique(frameworks, f"{target}.frameworks")
    check_unique(system_libraries, f"{target}.system_libraries")
    assert frameworks == [] or target.startswith("macos-"), (
        f"frameworks are only valid on Darwin targets: {target}"
    )

    manifest = {
        "ffi_format": base["ffi_format"],
        "libraries": [f"./{archive}"],
    }
    if frameworks:
        manifest["frameworks"] = frameworks
    manifest["system_libraries"] = system_libraries
    manifest["functions"] = functions

    out = HERE / f"ffi.{target}.json"
    out.write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"{out.name}: {len(functions)} functions, "
          f"{len(frameworks)} frameworks, {len(system_libraries)} system libs")
