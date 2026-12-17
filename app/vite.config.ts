// Vite build config: Svelte, PWA (manifest + service worker) and the GitHub Pages base path.
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the site from /<repository-name>/. The deploy workflow sets VITE_BASE.
const base = process.env.VITE_BASE ?? '/librarie/';

export default defineConfig({
  base,
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'PhilaBooks',
        short_name: 'PhilaBooks',
        description: 'Gestiunea librăriei bisericii',
        lang: 'ro',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#faf3ec',
        theme_color: '#7f2a3c',
        // Drawn by app/scripts/make-icons.mjs.
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,wasm,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            // Cover photos served by the Worker never change (content-addressed).
            urlPattern: /\/img\/[a-f0-9-]+\.jpg$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'covers',
              expiration: { maxEntries: 1000 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
