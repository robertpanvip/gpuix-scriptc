// Static FFI binding, source preparation and argument passthrough for
// `pan build` / `pan run` / `pan coverage`.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

export const FFI_COMMANDS = new Set(['build', 'run', 'coverage'])
const DEFAULT_NPM_STATIC = 'react,react-reconciler'

interface FfiManifest {
  libraries: string[]
}

interface TsConfig {
  compilerOptions?: {
    jsx?: string
    jsxImportSource?: string
    types?: string[]
    paths?: Record<string, string[]>
    [key: string]: unknown
  }
  include?: string[]
  [key: string]: unknown
}

const FORWARDED_SIGNALS: NodeJS.Signals[] =
  process.platform === 'win32' ? ['SIGINT', 'SIGTERM'] : ['SIGINT', 'SIGTERM', 'SIGHUP']

export function ffiManifestName(platform: NodeJS.Platform, arch: string): string {
  if (platform === 'linux' && arch === 'x64') return 'ffi.linux-x64-gnu.json'
  if (platform === 'darwin' && arch === 'arm64') return 'ffi.macos-arm64.json'
  if (platform === 'win32' && arch === 'x64') return 'ffi.windows-x64-msvc.json'
  throw new Error(`PAN does not ship a static FFI archive for ${platform}-${arch}`)
}

export function resolveFfiManifest(): string {
  const ffiRoot = path.dirname(require.resolve('@ts-pan/native-ffi/package.json'))
  const manifestPath = path.join(
    ffiRoot,
    ffiManifestName(process.platform, process.arch),
  )
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`PAN FFI manifest not found: ${manifestPath}`)
  }

  const manifest: FfiManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as FfiManifest
  for (const library of manifest.libraries) {
    const libraryPath = path.resolve(ffiRoot, library)
    if (!fs.existsSync(libraryPath)) {
      throw new Error(
        `PAN native static library not found: ${libraryPath}\n` +
          `Rebuild it with "npm run build:native" in the PAN repository.`,
      )
    }
  }
  return manifestPath
}

export function resolveScriptcLauncher(): string {
  const scriptcRoot = path.dirname(require.resolve('scriptc/package.json'))
  const launcher = path.join(scriptcRoot, 'launcher.mjs')
  if (!fs.existsSync(launcher)) {
    throw new Error(`scriptc launcher not found: ${launcher}`)
  }
  return launcher
}

function resolvePackageDir(packageName: string, projectRoot: string): string {
  try {
    return path.dirname(
      require.resolve(`${packageName}/package.json`, { paths: [projectRoot, process.cwd()] }),
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Cannot resolve ${packageName}: ${message}\n` +
        `Install it with "npm install ${packageName}".`,
    )
  }
}

function isInsideNodeModules(target: string): boolean {
  return target.split(path.sep).includes('node_modules')
}

function sourcePackageLinked(projectRoot: string, packageName: string): boolean {
  const link = path.join(projectRoot, 'node_modules', ...packageName.split('/'))
  const stat = fs.lstatSync(link, { throwIfNoEntry: false })
  if (stat === undefined || !stat.isSymbolicLink()) return false
  return !isInsideNodeModules(fs.realpathSync(link))
}

const VENDOR_ITEMS: Record<string, string[]> = {
  '@ts-pan/react': [
    'scriptc',
    'src',
    'dist',
    'jsx-runtime.d.ts',
    'jsx-runtime.js',
    'jsx-dev-runtime.d.ts',
    'jsx-dev-runtime.js',
    'package.json',
    'LICENSE',
  ],
  '@ts-pan/native': [
    'js',
    'dist',
    'ffi-declarations.d.ts',
    'index.d.ts',
    'index.js',
    'index.cjs',
    'package.json',
    'LICENSE',
  ],
}

/**
 * scriptc compiles a package as project source only when its realpath lives
 * outside node_modules. npm-installed PAN packages are copied into
 * `<project>/.pan/vendor` and linked from node_modules so the static React
 * port and FFI backend compile without Node.js islands.
 */
export function preparePanSource(projectRoot: string): void {
  if (sourcePackageLinked(projectRoot, '@ts-pan/react') &&
      sourcePackageLinked(projectRoot, '@ts-pan/native')) {
    return
  }

  const vendorRoot = path.join(projectRoot, '.pan', 'vendor')
  fs.mkdirSync(vendorRoot, { recursive: true })
  fs.writeFileSync(path.join(projectRoot, '.pan', '.gitignore'), 'vendor/\n')

  const stampParts: string[] = []
  for (const [name, items] of Object.entries(VENDOR_ITEMS)) {
    const sourceDir = resolvePackageDir(name, projectRoot)
    const targetDir = path.join(vendorRoot, ...name.split('/'))
    const pkg = JSON.parse(fs.readFileSync(path.join(sourceDir, 'package.json'), 'utf8')) as {
      version: string
    }
    stampParts.push(`${name}@${pkg.version}`)

    for (const item of items) {
      const from = path.join(sourceDir, item)
      const to = path.join(targetDir, item)
      if (fs.existsSync(from)) {
        fs.mkdirSync(path.dirname(to), { recursive: true })
        fs.cpSync(from, to, { recursive: true, force: true })
      }
    }

    const link = path.join(projectRoot, 'node_modules', ...name.split('/'))
    if (sourcePackageLinked(projectRoot, name)) continue
    if (fs.lstatSync(link, { throwIfNoEntry: false }) !== undefined) {
      fs.rmSync(link, { recursive: true, force: true })
    }
    fs.mkdirSync(path.dirname(link), { recursive: true })
    const relativeTarget = path.relative(path.dirname(link), targetDir)
    fs.symlinkSync(relativeTarget, link, process.platform === 'win32' ? 'junction' : 'dir')
  }
  fs.writeFileSync(path.join(vendorRoot, '.stamp'), `${stampParts.join('\n')}\n`)
}

const VENDOR_REL = './.pan/vendor/@ts-pan'

export function panStaticPaths(): Record<string, string[]> {
  const native = `${VENDOR_REL}/native`
  const reactTs = `${VENDOR_REL}/react/scriptc/vendor/react-ts`
  return {
    '@ts-pan/native': [`${native}/js/ffi.ts`],
    '@ts-pan/native/runtime': [`${native}/js/scriptc-runtime.ts`],
    '@ts-pan/native/automation': [`${native}/js/scriptc-automation.ts`],
    react: [`${reactTs}/react/index.ts`],
    'react/jsx-runtime': [`${reactTs}/react/jsx-runtime.ts`],
    'react-reconciler': [`${reactTs}/react-reconciler/src/ReactFiberReconciler.ts`],
    'react-reconciler/constants.js': [
      `${reactTs}/react-reconciler/src/ReactReconcilerConstants.ts`,
    ],
    'shared/*': [`${reactTs}/shared/*`],
    'react/*': [`${reactTs}/react/*`],
    'react-reconciler/*': [`${reactTs}/react-reconciler/*`],
    'scheduler/*': [`${reactTs}/scheduler/*`],
    scheduler: [`${reactTs}/scheduler/src/forks/Scheduler.ts`],
  }
}

const GLOBALS_REL = `${VENDOR_REL}/react/scriptc/vendor/react-ts/globals.d.ts`

export function panTsconfig(): TsConfig {
  return {
    compilerOptions: {
      target: 'ES2020',
      module: 'ESNext',
      moduleResolution: 'bundler',
      jsx: 'react-jsx',
      jsxImportSource: '@ts-pan/react',
      strict: true,
      noImplicitAny: false,
      esModuleInterop: true,
      skipLibCheck: true,
      types: ['node'],
      paths: panStaticPaths(),
      noEmit: true,
    },
    include: ['./**/*.ts', './**/*.tsx', GLOBALS_REL],
  }
}

function hasPanPaths(paths: Record<string, string[]>): boolean {
  return paths['react']?.some((entry) => entry.includes('react-ts')) ?? false
}

export function ensurePanTsconfig(projectRoot: string): boolean {
  const tsconfigPath = path.join(projectRoot, 'tsconfig.json')
  const desiredPaths = panStaticPaths()

  if (!fs.existsSync(tsconfigPath)) {
    preparePanSource(projectRoot)
    fs.writeFileSync(tsconfigPath, `${JSON.stringify(panTsconfig(), null, 2)}\n`)
    process.stderr.write(`pan: created ${tsconfigPath} with PAN static paths\n`)
    return true
  }

  let existing: TsConfig
  try {
    existing = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8')) as TsConfig
  } catch {
    process.stderr.write(
      `pan: ${tsconfigPath} is not plain JSON; add PAN static paths manually to compile with scriptc\n`,
    )
    return false
  }

  const options = existing.compilerOptions ?? {}
  const paths = options.paths ?? {}
  if (hasPanPaths(paths)) return false

  preparePanSource(projectRoot)
  const missing: string[] = []
  for (const [key, value] of Object.entries(desiredPaths)) {
    if (paths[key] === undefined) {
      paths[key] = value
      missing.push(key)
    }
  }
  if (options.jsxImportSource === undefined) options.jsxImportSource = '@ts-pan/react'
  if (options.types === undefined) options.types = ['node']
  existing.compilerOptions = { ...options, paths }

  const include = existing.include ?? ['./**/*.ts', './**/*.tsx']
  if (!include.includes(GLOBALS_REL)) {
    include.push(GLOBALS_REL)
    missing.push('globals.d.ts')
  }
  existing.include = include

  fs.writeFileSync(tsconfigPath, `${JSON.stringify(existing, null, 2)}\n`)
  process.stderr.write(
    `pan: added ${missing.length} PAN static paths to ${tsconfigPath}\n`,
  )
  return true
}

function findProjectRoot(args: string[]): string {
  const entry = args.find((arg) => !arg.startsWith('-') && fs.existsSync(arg))
  let directory = entry ? path.dirname(path.resolve(entry)) : process.cwd()
  while (true) {
    if (fs.existsSync(path.join(directory, 'package.json'))) return directory
    const parent = path.dirname(directory)
    if (parent === directory) return process.cwd()
    directory = parent
  }
}

export async function runScriptc(argv: string[]): Promise<number> {
  const command = argv[2] ?? ''
  if (!FFI_COMMANDS.has(command)) return 1
  const args = argv.slice(3)
  const projectRoot = findProjectRoot(args)
  const usesVendorSource = ensurePanTsconfig(projectRoot)

  const injected: string[] = []
  if (!args.some((arg) => arg === '--ffi' || arg.startsWith('--ffi='))) {
    injected.push('--ffi', resolveFfiManifest())
  }
  if (usesVendorSource &&
      !args.some((arg) => arg === '--npm-static' || arg.startsWith('--npm-static='))) {
    injected.push('--npm-static', DEFAULT_NPM_STATIC)
  }

  const launcher = resolveScriptcLauncher()
  const child = spawn(process.execPath, [launcher, command, ...injected, ...args], {
    stdio: 'inherit',
  })

  const forward = (signal: NodeJS.Signals) => {
    try {
      child.kill(signal)
    } catch {
      // The child has already exited.
    }
  }
  for (const signal of FORWARDED_SIGNALS) process.on(signal, forward)

  return new Promise<number>((resolve, reject) => {
    child.on('error', reject)
    child.on('exit', (code, signal) => {
      for (const signalName of FORWARDED_SIGNALS) process.removeListener(signalName, forward)
      if (signal !== null) {
        process.kill(process.pid, signal)
      } else {
        resolve(code ?? 1)
      }
    })
  })
}
