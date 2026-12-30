#!/usr/bin/env node

// Exposes `pan new` and forwards `pan build` / `pan run` / `pan coverage` to scriptc
// with the PAN static FFI manifest bound by default.

import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { goke } from 'goke'
import JSZip from 'jszip'
import { FFI_COMMANDS, ensurePanTsconfig, runScriptc } from './scriptc.ts'

const require = createRequire(import.meta.url)
const packageJson = require('../package.json') as { version: string }
const archiveUrl = 'https://github.com/robertpanvip/gpuix-scriptc/archive/refs/heads/main.zip'

interface TemplatePackage {
  name: string
  dependencies: Record<string, string>
  scripts?: Record<string, string>
  [key: string]: unknown
}

export async function createPanApp({
  targetDirectory,
  githubToken,
}: {
  targetDirectory: string
  githubToken?: string
}) {
  try {
    await fs.stat(targetDirectory)
    throw new Error(`Directory "${targetDirectory}" already exists`)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }

  const headers = githubToken
    ? { Authorization: `Bearer ${githubToken}` }
    : undefined
  const archiveResponse = await fetch(archiveUrl, { headers })
  if (!archiveResponse.ok) {
    throw new Error(`Failed to download template: ${archiveResponse.status}`)
  }

  const zip = await JSZip.loadAsync(await archiveResponse.arrayBuffer())
  const appEntry = Object.values(zip.files).find(
    (entry) => !entry.dir && entry.name.endsWith('/example-app/package.json'),
  )
  if (!appEntry) {
    throw new Error('example-app was not found in the downloaded archive')
  }
  const templatePrefix = appEntry.name.slice(0, -'package.json'.length)
  const templateFiles = Object.values(zip.files).filter(
    (entry) => entry.name.startsWith(templatePrefix) && !entry.dir,
  )

  const version = `^${packageJson.version}`
  await fs.mkdir(targetDirectory, { recursive: true })
  try {
    await Promise.all(
      templateFiles.map(async (entry) => {
        const relativePath = entry.name.slice(templatePrefix.length)
        const targetPath = path.join(targetDirectory, relativePath)
        await fs.mkdir(path.dirname(targetPath), { recursive: true })
        await fs.writeFile(targetPath, await entry.async('uint8array'))
      }),
    )

    const targetPackagePath = path.join(targetDirectory, 'package.json')
    const targetPackage = JSON.parse(
      await fs.readFile(targetPackagePath, 'utf8'),
    ) as TemplatePackage
    targetPackage.name = path.basename(targetDirectory)
    targetPackage.dependencies = {
      ...targetPackage.dependencies,
      '@ts-pan/react': version,
      '@ts-pan/native': version,
      '@ts-pan/cli': version,
      react: '^19.2.4',
    }
    targetPackage.scripts = {
      ...targetPackage.scripts,
      dev: 'pan run app.tsx',
      build: 'pan build --release --strip app.tsx -o dist/app',
    }
    await fs.writeFile(
      targetPackagePath,
      `${JSON.stringify(targetPackage, null, 2)}\n`,
    )
  } catch (error) {
    await fs.rm(targetDirectory, { recursive: true, force: true })
    throw error
  }
}

async function installDependencies(targetDirectory: string) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn('npm', ['install'], {
      cwd: targetDirectory,
      stdio: 'inherit',
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`npm install exited with code ${code}`))
    })
  })
}

export const cli = goke('pan')

cli
  .command('new <name>', 'Create a PAN app from the official example')
  .option('--no-install', 'Skip `npm install`')
  .example('pan new my-app')
  .action(async (name, options, { console, process }) => {
    const targetDirectory = path.resolve(process.cwd, name)
    console.log(`Creating ${name}...`)
    await createPanApp({
      targetDirectory,
      githubToken: process.env.GITHUB_TOKEN,
    })

    if (!options.noInstall) {
      console.log('Installing dependencies...')
      await installDependencies(targetDirectory)
      ensurePanTsconfig(targetDirectory)
    }

    console.log(`Created ${name}`)
    console.log(`\nNext steps:\n  cd ${name}\n  npm run dev`)
  })

cli.help()
cli.completions()
cli.version(packageJson.version)

export async function isEntryPoint(entryPath?: string) {
  if (!entryPath) return false
  const realEntryPath = await fs.realpath(entryPath).catch(() => entryPath)
  return pathToFileURL(realEntryPath).href === import.meta.url
}

if (await isEntryPoint(process.argv[1])) {
  if (FFI_COMMANDS.has(process.argv[2] ?? '')) {
    process.exitCode = await runScriptc(process.argv)
  } else {
    await cli.parse()
  }
}
