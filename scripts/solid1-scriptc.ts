/**
 * Precompile a Solid 1.9 JSX entry for scriptc's static compiler.
 *
 * scriptc lowers JSX with React-style `jsx(type, props)` calls, which evaluate
 * `{count()}` eagerly. Solid needs babel-preset-solid's fine-grained lowering
 * (`insert(el, count)`) so expressions become reactive computations. This
 * script runs Babel at build time (Node is only a build tool, never linked into
 * the native program) and prints the generated .js path for `scriptc build/run`.
 *
 * It also materializes a patched copy of solid-js's client runtime at
 * examples/.scriptc/generated/solid-scriptc.js, which examples/tsconfig.json
 * maps `solid-js` to. The patch avoids scriptc's SC9001 TDZ error on the
 * top-level `const [transPending, setTransPending] = createSignal(false)`
 * destructuring, and avoids the SSR `dist/server.js` export condition (which
 * has no reactive computations).
 */
import { createRequire } from "node:module"
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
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
const babel = require("@babel/core") as BabelCore
const solidPreset: unknown = require("babel-preset-solid")
const typescriptPreset: unknown = require("@babel/preset-typescript")

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const examplesDir = resolve(root, "examples")
const generatedDir = resolve(examplesDir, ".scriptc/generated")

export function ensureScriptcSolidRuntime(): string {
  mkdirSync(generatedDir, { recursive: true })
  const source = readFileSync(resolve(root, "node_modules/solid-js/dist/solid.js"), "utf8")
  const tdz = "const [transPending, setTransPending] = /*@__PURE__*/createSignal(false);"
  const patched = "const transPendingSignal = /*@__PURE__*/createSignal(false);\n" +
    "const transPending = transPendingSignal[0];\n" +
    "const setTransPending = transPendingSignal[1];"
  if (!source.includes(tdz)) {
    throw new Error("solid-js runtime patch no longer matches upstream; update scripts/solid1-scriptc.ts")
  }
  const out = resolve(generatedDir, "solid-scriptc.js")
  const content = source.replace(tdz, patched)
  writeFileSync(out, content)
  return out
}

export function compileSolidEntry(entryPath: string, outPath?: string): string {
  mkdirSync(generatedDir, { recursive: true })
  const filename = resolve(entryPath)
  const result = babel.transformFileSync(filename, {
    filename,
    configFile: false,
    babelrc: false,
    presets: [
      [solidPreset, { generate: "universal", moduleName: "@ts-pan/solid1" }],
      [typescriptPreset],
    ],
  })
  // Emit .js: babel-preset-solid inserts spread cache slots (`_p$.e = ...`)
  // whose TypeScript inference collapses to `undefined` in a .ts file.
  const target = resolve(outPath ?? resolve(generatedDir, basename(filename).replace(/\.[jt]sx$/, ".js")))
  writeFileSync(target, result?.code ?? "")
  return target
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : ""
if (invokedPath === fileURLToPath(import.meta.url)) {
  const entry = process.argv[2]
  if (!entry) {
    console.error("usage: npx tsx scripts/solid1-scriptc.ts <entry.tsx> [out.js]")
    process.exit(2)
  }
  ensureScriptcSolidRuntime()
  console.log(compileSolidEntry(entry, process.argv[3]))
}
