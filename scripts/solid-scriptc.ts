/**
 * Lower a Solid 2.0 TSX entry to TypeScript (TSX -> TS), preserving all type
 * annotations, interfaces and generics for scriptc's static compiler.
 *
 * scriptc lowers JSX with React-style `jsx(type, props)` calls, which evaluate
 * expressions eagerly. Solid 2.0 needs babel-preset-solid's fine-grained
 * lowering (`insert(el, count)`) so expressions become reactive computations.
 * We run only the Solid JSX transform with the TypeScript parser enabled (no
 * @babel/preset-typescript), so the output is still .ts with full type info.
 * Node is only a build-time tool here; the resulting native program links no
 * Node island.
 *
 * The Solid 2.0 runtime and @solidjs/universal are consumed from
 * `packages/solid/vendor` (patched for scriptc), mapped via
 * examples/solid/tsconfig.json.
 */
import { createRequire } from "node:module"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { basename, dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

interface BabelTransformResult {
  code: string | null | undefined
}
interface BabelCore {
  transformFileSync(
    filename: string,
    options: Record<string, unknown>
  ): BabelTransformResult | null
}

const require = createRequire(import.meta.url)
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const babel = require("@babel/core") as BabelCore
// Root workspace still pins babel-preset-solid 1.9 for @ts-pan/solid1; Solid 2.0
// uses the 2.0 preset installed under packages/solid.
const solidPreset: unknown = require(
  resolve(root, "packages/solid/node_modules/babel-preset-solid")
)

const generatedDir = resolve(root, "examples/solid/generated")

/** Materialize the entry-side Solid 2.0 runtime used by examples/solid/tsconfig.json.
 *  It shares the exact same @solidjs/signals instance with @ts-pan/solid's
 *  vendored runtime, and stays a local file so scriptc does not treat bare
 *  `solid-js` as a Node island. */
export function ensureSolid2Runtime(): string {
  mkdirSync(generatedDir, { recursive: true })
  const source = readFileSync(
    resolve(root, "packages/solid/vendor/solid-js/solid.js"),
    "utf8"
  )
  const patched = source.replace(
    "from '../signals/index.js'",
    "from '../../../packages/solid/vendor/signals/index.js'"
  )
  const out = resolve(generatedDir, "solid-runtime.js")
  writeFileSync(out, patched)
  return out
}

export function compileSolid2Entry(entryPath: string, outPath?: string): string {
  mkdirSync(generatedDir, { recursive: true })
  const filename = resolve(entryPath)
  const result = babel.transformFileSync(filename, {
    filename,
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ["typescript", "jsx"] },
    presets: [
      [solidPreset, { generate: "universal", moduleName: "@ts-pan/solid" }],
    ],
  })
  const target = resolve(
    outPath ?? resolve(generatedDir, basename(filename).replace(/\.[jt]sx$/, ".ts"))
  )
  writeFileSync(target, result?.code ?? "")
  return target
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : ""
if (invokedPath === fileURLToPath(import.meta.url)) {
  const entry = process.argv[2]
  if (!entry) {
    console.error("usage: npx tsx scripts/solid-scriptc.ts <entry.tsx> [out.ts]")
    process.exit(2)
  }
  ensureSolid2Runtime()
  console.log(compileSolid2Entry(entry, process.argv[3]))
}
