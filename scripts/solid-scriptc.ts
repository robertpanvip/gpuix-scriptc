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
 * `packages/solid/vendor` (patched TypeScript, no JS), mapped via
 * examples/solid/tsconfig.json.
 */
import { createRequire } from "node:module"
import { mkdirSync, writeFileSync } from "node:fs"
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

/**
 * scriptc 0.6.1's TS mode lowers an indirect `createComponent(Comp, props)`
 * call through a checked `fn_adapt` conversion that eagerly evaluates the
 * reactive `get children()` getter before the component body runs, breaking
 * Solid's context/owner propagation. Calling the statically known component
 * function directly is semantically equivalent (`createComponent` in
 * `#solid` is `untrack(() => Comp(props || {}))`) and keeps the props getter
 * lazy. Dynamic component expressions still go through `_$createComponent`.
 */
function inlineCreateComponents(code: string): string {
  return code
    .replace(/_\$createComponent\(([A-Za-z_$][\w$]*),\s*\{\s*\}\)/g, "$1()")
    .replace(/_\$createComponent\(([A-Za-z_$][\w$]*),\s*/g, "$1(")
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
  writeFileSync(target, inlineCreateComponents(result?.code ?? ""))
  return target
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : ""
if (invokedPath === fileURLToPath(import.meta.url)) {
  const entry = process.argv[2]
  if (!entry) {
    console.error("usage: npx tsx scripts/solid-scriptc.ts <entry.tsx> [out.ts]")
    process.exit(2)
  }
  console.log(compileSolid2Entry(entry, process.argv[3]))
}
