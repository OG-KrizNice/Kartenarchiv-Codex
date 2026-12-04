import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import release from './package.json'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  plugins: [{
    name: 'archive-build-version',
    transformIndexHtml(html) {
      return html.replace('%ARCHIVE_VERSION%', release.version)
    },
  }, VitePWA({
    injectRegister: false,
    registerType: 'prompt',
    manifest: {
      name: 'Mein Kartenarchiv',
      short_name: 'Kartenarchiv',
      lang: 'de',
      display: 'standalone',
      theme_color: '#10151e',
      background_color: '#10151e',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,png,svg}', 'style.json'],
      navigateFallback: 'index.html',
    },
  })],
})
