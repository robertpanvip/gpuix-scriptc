import { fileURLToPath } from "node:url"
import * as esbuild from "esbuild"
import solidPlugin from "@ts-pan/solid2/bun-plugin"

const result = await esbuild.build({
  entryPoints: [fileURLToPath(new URL("./build-entry.tsx", import.meta.url))],
  bundle: true,
  platform: "node",
  format: "esm",
  plugins: [solidPlugin],
  write: false,
})

const output = new TextDecoder().decode(result.outputFiles[0]!.contents)
if (!output.includes("createElement")) throw new Error("Solid JSX was not transformed")
console.log("build plugin ok")
