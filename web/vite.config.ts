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
        name: 'Fat Trainer',
        short_name: 'Trainer',
        description: 'Strength training log that proposes your next Workout.',
        theme_color: '#0d1013',
        background_color: '#0d1013',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2}', 'icon-192.png'], navigateFallbackDenylist: [/^\/api\//, /^\/_\//] },
    }),
  ],
  // Same origin as production, where nginx on the Pi serves dist/ and proxies /api to PocketBase on the VM.
  server: { proxy: { '/api': pocketbase, '/_': pocketbase } },
  build: { outDir: 'dist', emptyOutDir: true },
})
