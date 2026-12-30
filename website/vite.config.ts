import { defineConfig } from 'vite'

import { holocron } from '@holocron.so/vite'
import { cloudflare } from '@cloudflare/vite-plugin'

export default defineConfig({
  plugins: [
    holocron({
      entry: './src/server.tsx',
      pagesDir: './src',
      // Routes list both pan.dev and www.pan.dev, so pick one for prerendered pages.
      prerenderOrigin: 'https://pan.dev',
    }),
    cloudflare({
      viteEnvironment: {
        name: 'rsc',
        childEnvironments: ['ssr'],
      },
    }),
  ],
})
