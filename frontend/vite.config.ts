import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// `npm run build:streamlit` makes a relative-path build with hash routing and no service worker
const streamlit = Boolean(process.env.VITE_HASH_ROUTER)

export default defineConfig({
  base: streamlit ? './' : '/',
  plugins: [
    react(),
    !streamlit && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'HelperBot',
        short_name: 'HelperBot',
        description: 'A warm companion for elders living alone, with a dashboard for family and doctor.',
        start_url: '/app',
        display: 'standalone',
        background_color: '#F6F1E7',
        theme_color: '#1F5C52',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
      },
    }),
  ],
})
