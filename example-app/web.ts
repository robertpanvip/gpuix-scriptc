/**
 * Bundle app.tsx for the browser with esbuild and serve it over node:http.
 *
 * The Wasm renderer uses shared memory, so every response needs the two
 * cross-origin isolation headers. A production host must send the same ones.
 *
 * `@gpuix/native` resolves to its `browser` entry during the browser bundle.
 * That entry imports the Wasm file, so esbuild copies it next to the bundle.
 */

import { existsSync, createReadStream } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildBrowserBundle } from '../scripts/node-compat.ts'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(ROOT, 'web-dist')

const bundle = await buildBrowserBundle({
  entrypoints: [path.join(ROOT, 'app.tsx')],
  outdir: OUT,
  naming: 'app.js',
})
if (!bundle.success) {
  for (const message of bundle.logs) console.error(message)
  console.error(
    '\nweb: if the Wasm renderer is missing and this is the GPUIX repository,' +
      ' run `npm run build:web` in packages/native'
  )
  process.exit(1)
}

const ISOLATION = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

function contentType(pathname: string): string {
  if (pathname.endsWith('.wasm')) return 'application/wasm'
  if (pathname.endsWith('.js') || pathname.endsWith('.mjs')) return 'text/javascript'
  return 'text/html'
}

const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost')
  for (const [key, value] of Object.entries(ISOLATION)) response.setHeader(key, value)
  if (pathname === '/favicon.ico') {
    response.writeHead(204)
    response.end()
    return
  }
  const file =
    pathname === '/' ? path.join(ROOT, 'index.html') : path.join(OUT, pathname.slice(1))
  if (!file.startsWith(ROOT) || !existsSync(file)) {
    response.writeHead(404)
    response.end('Not found')
    return
  }
  response.setHeader('Content-Type', contentType(pathname))
  createReadStream(file).pipe(response)
})

const port = Number(process.env.PORT || 4173)
server.listen(port, () => console.log(`web: http://localhost:${port}`))
