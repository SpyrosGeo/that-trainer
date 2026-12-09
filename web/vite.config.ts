import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const pocketbase = 'http://127.0.0.1:8090'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'That Trainer',
        short_name: 'Trainer',
        description: 'Strength training log that proposes your next Workout.',
        theme_color: '#111111',
        background_color: '#111111',
        display: 'standalone',
        // shortcut: SVG only, so iOS shows no home-screen icon; add PNG sizes before deploy
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: { navigateFallbackDenylist: [/^\/api\//, /^\/_\//] },
    }),
  ],
  // Same origin as production, where PocketBase serves the built app from pb_public/.
  server: { proxy: { '/api': pocketbase, '/_': pocketbase } },
  build: { outDir: '../pb/pb_public', emptyOutDir: true },
})
