import { applyMacCpuThrottleFromEnv } from '@ts-pan/react'
import { defineConfig } from 'vitest/config'

applyMacCpuThrottleFromEnv()

export default defineConfig({})
