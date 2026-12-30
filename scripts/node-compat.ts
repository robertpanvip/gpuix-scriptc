/**
 * Node + scriptc replacements for the Bun-specific APIs previously used by
 * GPUIX build/dev scripts.
 *
 * - `buildBrowserBundle` uses esbuild (Node-native bundler) instead of Bun.build.
 * - `serveHttp` uses node:http instead of Bun.serve.
 * - `compileNative` invokes `scriptc build --release --strip` instead of
 *   `bun build --compile`.
 */
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import * as esbuild from "esbuild";

export interface BrowserBundleOptions {
  entrypoints: string[];
  outdir: string;
  plugins?: esbuild.Plugin[];
  minify?: boolean;
  naming?: string;
  write?: boolean;
}

export interface BuildResult {
  success: boolean;
  logs: string[];
  outputs: { path: string; text: () => Promise<string> }[];
}

export async function buildBrowserBundle(options: BrowserBundleOptions): Promise<BuildResult> {
  try {
    const result = await esbuild.build({
      entryPoints: options.entrypoints,
      outdir: options.outdir,
      bundle: true,
      format: "esm",
      platform: "browser",
      minify: options.minify ?? false,
      entryNames: options.naming?.replace(/\.js$/, "") ?? "[name]",
      plugins: options.plugins,
      write: options.write ?? true,
      logLevel: "silent",
    });
    return {
      success: true,
      logs: [],
      outputs: (result.outputFiles ?? []).map((f) => ({
        path: f.path,
        text: async () => new TextDecoder().decode(f.contents),
      })),
    };
  } catch (err) {
    return { success: false, logs: [String(err)], outputs: [] };
  }
}

export interface HttpRoute {
  path: string;
  headers?: Record<string, string>;
  handler: (req: http.IncomingMessage, res: http.ServerResponse) => void | Promise<void>;
}

export function serveHttp(port: number, routes: HttpRoute[]): Promise<{ port: number; url: string; close: () => void }> {
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    const route = routes.find((r) => r.path === pathname);
    if (!route) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    for (const [k, v] of Object.entries(route.headers ?? {})) res.setHeader(k, v);
    await route.handler(req, res);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, () => {
      const addr = server.address();
      const actual = typeof addr === "object" && addr ? addr.port : port;
      resolve({ port: actual, url: `http://localhost:${actual}`, close: () => server.close() });
    });
  });
}

export function compileNative(entry: string, out: string): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn("scriptc", ["build", "--release", "--strip", entry, "-o", out], {
      stdio: "inherit",
    });
    child.on("exit", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(1));
  });
}

export const readFile = fs.promises.readFile;
export const writeFile = fs.promises.writeFile;
