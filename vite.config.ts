/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // A new version waits until the user taps «Update» (no reload in the middle of a form)
      registerType: 'prompt',
      // Registered from src/lib/registerPwa.ts
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'badge-96.png', 'push-sw.js'],
      manifest: {
        id: '/',
        name: 'Lifecycle · Método Billings',
        short_name: 'Lifecycle',
        description: 'Registra tu ciclo con el Método de la Ovulación Billings y compártelo con tu instructor.',
        lang: 'es',
        dir: 'ltr',
        theme_color: '#1e536e',
        background_color: '#f4f7f8',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        start_url: '/',
        scope: '/',
        categories: ['health', 'medical', 'lifestyle'],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Registrar hoy', short_name: 'Registrar', url: '/log', icons: [{ src: 'pwa-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Mi gráfica', short_name: 'Gráfica', url: '/chart', icons: [{ src: 'pwa-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Mensajes', url: '/messages', icons: [{ src: 'pwa-192.png', sizes: '192x192', type: 'image/png' }] },
        ],
        screenshots: [
          { src: 'screenshots/today-mobile.webp', sizes: '780x1688', type: 'image/webp', form_factor: 'narrow', label: 'Hoy: sello del día y próxima cita' },
          { src: 'screenshots/chart-mobile.webp', sizes: '780x1688', type: 'image/webp', form_factor: 'narrow', label: 'Gráfica del ciclo' },
          { src: 'screenshots/chart-desktop.webp', sizes: '2560x1600', type: 'image/webp', form_factor: 'wide', label: 'Gráfica del ciclo en el ordenador' },
        ],
      },
      workbox: {
        // Push / notification-click handlers live in public/push-sw.js
        importScripts: ['push-sw.js'],
        navigateFallbackDenylist: [/^\/api/],
        cleanupOutdatedCaches: true,
        // Screenshots are only for the install dialog
        globIgnores: ['screenshots/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router'],
          data: ['@tanstack/react-query', 'i18next', 'react-i18next', 'i18next-browser-languagedetector', 'date-fns'],
          motion: ['motion'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': { target: process.env.VITE_PROXY_TARGET ?? 'http://localhost:4000', changeOrigin: true } },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/test/setup.ts'],
    css: false,
    restoreMocks: true,
  },
});
