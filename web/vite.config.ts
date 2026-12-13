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
      // The manifest is fetched without cookies by default, so the upstream bot check would 302 it
      // even after the browser passed the challenge.
      useCredentials: true,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}', 'icon-192.png'],
        // Navigations hit the network first: serving the cached shell would hide the bot-check page,
        // and every /api call would then get its 302. The cache only answers offline.
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) => request.mode === 'navigate' && !url.pathname.startsWith('/api') && !url.pathname.startsWith('/_'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'pages',
              // Only real pages: never store the redirect to the bot check.
              cacheableResponse: { statuses: [200] },
              precacheFallback: { fallbackURL: 'index.html' },
            },
          },
        ],
      },
    }),
  ],
  // Same origin as production, where nginx on the Pi serves dist/ and proxies /api to PocketBase on the VM.
  server: { proxy: { '/api': pocketbase, '/_': pocketbase } },
  build: { outDir: 'dist', emptyOutDir: true },
})
