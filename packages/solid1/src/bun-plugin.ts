// Compiler setup follows @opentui/solid (MIT, anomalyco/opentui).
import { transformAsync } from "@babel/core"
import typescript from "@babel/preset-typescript"
import solid from "babel-preset-solid"
import type { Plugin } from "esbuild"
import { readFile } from "node:fs/promises"

const PLUGIN_STATE = Symbol.for("@ts-pan/solid1/bun-plugin")

function stripQuery(path: string): string {
  return path.split(/[?#]/, 1)[0]!
}

async function transformSource(code: string, filename: string): Promise<string> {
  const presets: NonNullable<Parameters<typeof transformAsync>[1]>["presets"] = []
  if (/\.[cm]?[jt]sx$/.test(filename)) {
    presets.push([solid, { generate: "universal", moduleName: "@ts-pan/solid1" }])
  }
  if (/\.[cm]?tsx?$/.test(filename)) presets.push([typescript])
  const result = await transformAsync(code, {
    filename,
    configFile: false,
    babelrc: false,
    presets,
  })
  return result?.code ?? code
}

export function createSolidPlugin(): Plugin {
  return {
    name: "pan-solid",
    setup(build) {
      build.onLoad(
        { filter: /[/\\]node_modules[/\\]solid-js[/\\]dist[/\\]server\.js(?:[?#].*)?$/ },
        async ({ path }) => ({
          contents: await readFile(stripQuery(path).replace("server.js", "solid.js"), "utf8"),
          loader: "js",
        })
      )
      build.onLoad(
        { filter: /[/\\]node_modules[/\\]solid-js[/\\]store[/\\]dist[/\\]server\.js(?:[?#].*)?$/ },
        async ({ path }) => ({
          contents: await readFile(stripQuery(path).replace("server.js", "store.js"), "utf8"),
          loader: "js",
        })
      )
      build.onLoad(
        { filter: /^(?!.*[/\\]node_modules[/\\]).*\.[cm]?[jt]sx(?:[?#].*)?$/ },
        async ({ path }) => ({
          contents: await transformSource(await readFile(stripQuery(path), "utf8"), stripQuery(path)),
          loader: "js",
        })
      )
    },
  }
}

/**
 * esbuild plugins are passed explicitly to `buildBrowserBundle`, so there is
 * no global preload registration. Kept for API compatibility.
 */
export function ensureSolidPlugin(): boolean {
  return false
}

const solidPlugin = createSolidPlugin()
export default solidPlugin
