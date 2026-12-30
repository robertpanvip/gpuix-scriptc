import { afterAll, describe, expect, it } from "vitest"
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import * as esbuild from "esbuild"
import solidPlugin from "../bun-plugin.js"
import { hasNativeTestRenderer } from "../testing.js"

const here = dirname(fileURLToPath(import.meta.url))
const fixture = join(here, "../../fixtures/consumer")
const workspace = resolve(here, "../../../..")
const temp = mkdtempSync(join(tmpdir(), "gpuix-solid-consumer-"))

afterAll(() => rmSync(temp, { recursive: true, force: true }))

function run(command: string[], cwd: string, env?: Record<string, string>) {
  return spawnSync(command[0]!, command.slice(1), {
    cwd,
    env: { ...process.env, ...env },
    encoding: "utf8",
  })
}

function nativeBindingPath(): string {
  const suffix = process.platform === "darwin"
    ? `darwin-${process.arch}`
    : process.platform === "win32"
      ? `win32-${process.arch}-msvc`
      : `linux-${process.arch}-gnu`
  return join(workspace, `packages/native/gpuix-native.${suffix}.node`)
}

describe("Solid package consumer", () => {
  it.skipIf(!hasNativeTestRenderer)("runs imported TSX through the esbuild plugin", () => {
    const result = run(["node", "--import", "tsx", "main.tsx"], fixture)
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout).toContain("consumer 2")
  })

  it("builds TSX with the exported esbuild plugin", async () => {
    const result = await esbuild.build({
      entryPoints: [join(fixture, "build-entry.tsx")],
      bundle: true,
      platform: "node",
      format: "esm",
      plugins: [solidPlugin],
      write: false,
    })
    const output = new TextDecoder().decode(result.outputFiles[0]!.contents)
    expect(output).toContain("built with plugin")
  })

  it.skipIf(!hasNativeTestRenderer)("runs the build plugin from installed tarballs", () => {
    const nativeTarball = "gpuix-native.tgz"
    const solidTarball = "gpuix-solid.tgz"
    for (const [packageDirectory, filename] of [
      [join(workspace, "packages/native"), nativeTarball],
      [join(workspace, "packages/solid"), solidTarball],
    ]) {
      const packed = run([
        "npm", "pack", "--pack-destination", temp, "--ignore-scripts", "--silent",
      ], packageDirectory)
      expect(packed.status, packed.stderr).toBe(0)
      const produced = packed.stdout.trim().split("\n").pop()!.trim()
      if (produced !== join(temp, filename)) cpSync(produced, join(temp, filename))
    }

    writeFileSync(join(temp, "package.json"), JSON.stringify({
      private: true,
      type: "module",
      dependencies: {
        "@gpuix/native": `file:./${nativeTarball}`,
        "@gpuix/solid": `file:./${solidTarball}`,
        "solid-js": "1.9.15",
      },
      overrides: {
        "@gpuix/native": `file:./${nativeTarball}`,
      },
    }))
    for (const filename of [
      "build-entry.tsx", "build.ts", "main.tsx", "tsconfig.json", "view.tsx",
    ]) {
      cpSync(join(fixture, filename), join(temp, filename))
    }

    const installed = run(["npm", "install", "--ignore-scripts"], temp)
    expect(installed.status, installed.stderr).toBe(0)
    const env = { NAPI_RS_NATIVE_LIBRARY_PATH: nativeBindingPath() }
    const executed = run(["node", "--import", "tsx", "main.tsx"], temp, env)
    expect(executed.status, executed.stderr).toBe(0)
    expect(executed.stdout).toContain("consumer 2")

    const built = run(["node", "--import", "tsx", "build.ts"], temp, env)
    expect(built.status, built.stderr).toBe(0)
    expect(built.stdout).toContain("build plugin ok")
  }, 30_000)
})
