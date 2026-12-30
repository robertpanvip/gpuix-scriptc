import { applyMacCpuThrottleFromEnv } from '@pan/react'
import { defineConfig } from 'vitest/config'

applyMacCpuThrottleFromEnv()

export default defineConfig({})
