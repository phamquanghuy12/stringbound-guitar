import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Serves a self-unregistering Service Worker on /sw.js during `vite dev` so that
 * any browser tab previously running `vite preview` on the same port immediately
 * evicts stale Workbox precaches instead of hiding live dev changes.
 */
function devSwCleanupPlugin(): Plugin {
  return {
    name: 'dev-sw-cleanup',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const reqUrl = (req as { url?: string }).url;
        if (reqUrl === '/sw.js' || reqUrl?.startsWith('/sw.js?')) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store, max-age=0');
          res.end(`
            self.addEventListener('install', () => self.skipWaiting());
            self.addEventListener('activate', (event) => {
              event.waitUntil(
                caches.keys()
                  .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
                  .then(() => self.registration.unregister())
                  .then(() => self.clients.matchAll({ type: 'window' }))
                  .then((clients) => clients.forEach((c) => c.navigate(c.url)))
              );
            });
          `);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [
    devSwCleanupPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'maskable-icon.svg'],
      manifest: {
        name: 'Stringbound — Học & Luyện tập Guitar',
        short_name: 'Stringbound',
        description:
          'Ứng dụng học và luyện tập guitar theo lộ trình Grade 1–3, Play-Along Chord Highway, Practice Assistant và bộ công cụ Tuner/Metronome chạy offline.',
        theme_color: '#FAF6F0',
        background_color: '#FAF6F0',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        lang: 'vi',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'maskable-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,woff2,woff,json}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/dexie') || id.includes('node_modules/zustand')) {
            return 'vendor-state';
          }
          if (id.includes('node_modules/@phosphor-icons')) {
            return 'vendor-icons';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 4173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
