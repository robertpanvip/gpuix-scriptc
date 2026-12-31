/**
 * Build @ts-pan/solid's dist as TypeScript only — zero JavaScript files.
 *
 * The package source is strict TypeScript with no JSX: components call the
 * Solid 2.0 runtime primitives directly (`createComponent`, `jsx`, `insert`,
 * ...), so there is no JSX lowering to perform here and no reason to strip
 * types with tsc. ScriptC consumes the TypeScript source directly and keeps
 * every interface, generic and annotation available to the compiler.
 *
 * The vendored Solid 2.0 runtime is shipped as TypeScript alongside its
 * upstream `.d.ts` declarations. Runtime imports go through package.json
 * `"imports"` (#solid -> ./vendor/solid2-core/solid.ts), so every relative
 * import in the shipped package resolves to a `.ts` file, while TypeScript
 * resolves the same `#solid` specifiers to strict declarations via
 * `vendor-ambient.d.ts` and the `@ts-pan/solid-types/*` tsconfig paths.
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { dirname, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

const scriptsDir = dirname(fileURLToPath(import.meta.url))
const root = resolve(scriptsDir, "..")
const pkgDir = resolve(root, "packages/solid")
const srcDir = resolve(pkgDir, "src")
const distDir = resolve(pkgDir, "dist")
const vendorDir = resolve(pkgDir, "vendor")
const distVendorDir = resolve(distDir, "vendor")

function walk(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry)
    if (statSync(full).isDirectory()) {
      if (full.endsWith("__tests__")) continue
      out.push(...walk(full))
    } else if (full.endsWith(".ts") && !full.endsWith(".d.ts")) {
      out.push(full)
    }
  }
  return out.sort()
}

function rewriteSpecifier(specifier: string, sourceFile: string, outFile: string): string {
  if (!specifier.startsWith(".")) return specifier
  const resolved = resolve(dirname(sourceFile), specifier)
  const target = resolve(distDir, relative(srcDir, resolved))
  const rel = relative(dirname(outFile), target).split(sep).join("/")
  const out = specifier.endsWith(".js") ? rel.slice(0, -3) + ".ts" : rel
  return out.startsWith(".") ? out : "./" + out
}

function ambientReference(outFile: string): string {
  const rel = relative(dirname(outFile), resolve(distDir, "vendor-ambient.d.ts"))
    .split(sep)
    .join("/")
  return `/// <reference path="${rel.startsWith(".") ? rel : "./" + rel}" />\n`
}

function emit(sourceFile: string): void {
  const rel = relative(srcDir, sourceFile)
  const target = resolve(distDir, rel)
  const source = readFileSync(sourceFile, "utf8")
  const rewritten = source.replace(
    /(from\s*|import\s*\(\s*)"(\.\.?\/[^"]+)"/g,
    (_match, prefix: string, specifier: string) =>
      `${prefix}"${rewriteSpecifier(specifier, sourceFile, target)}"`
  )
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, ambientReference(target) + rewritten)
}

if (statSync(distDir, { throwIfNoEntry: false })) {
  rmSync(distDir, { recursive: true, force: true })
}
mkdirSync(distDir, { recursive: true })
cpSync(vendorDir, distVendorDir, { recursive: true })
cpSync(resolve(pkgDir, "vendor-ambient.d.ts"), resolve(distDir, "vendor-ambient.d.ts"))

const pkgJson = JSON.parse(readFileSync(resolve(pkgDir, "package.json"), "utf8"))
writeFileSync(
  resolve(distDir, "package.json"),
  JSON.stringify(
    {
      type: "module",
      imports: Object.fromEntries(
        Object.entries(pkgJson.imports as Record<string, string>).map(([key, value]) => [
          key,
          "./" + relative(distDir, resolve(pkgDir, value)).split(sep).join("/"),
        ])
      ),
    },
    null,
    2
  ) + "\n"
)

const files = walk(srcDir)
for (const file of files) emit(file)
console.log(
  `@ts-pan/solid: emitted ${files.length} TypeScript files + ${walk(distVendorDir).length} vendored TypeScript files + ambient declarations to dist/`
)
