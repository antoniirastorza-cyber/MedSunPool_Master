import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, '.', '');
  const isBuild = command === 'build';
  const useGeminiProxy = isBuild || env.VITE_USE_GEMINI_PROXY === 'true';
  const rawBasePath = process.env.VITE_BASE_PATH || env.VITE_BASE_PATH || '/';
  const basePath = rawBasePath.endsWith('/') ? rawBasePath : `${rawBasePath}/`;

  // En build de producción jamás se incrusta GEMINI_API_KEY en el bundle cliente (dist/).
  const defineMap: Record<string, string> = {
    'process.env.USE_GEMINI_PROXY': JSON.stringify(useGeminiProxy ? 'true' : 'false'),
    'process.env.VITE_USE_GEMINI_PROXY': JSON.stringify(env.VITE_USE_GEMINI_PROXY || ''),
    'process.env.API_KEY': isBuild || useGeminiProxy ? JSON.stringify('') : JSON.stringify(env.GEMINI_API_KEY || ''),
    'process.env.GEMINI_API_KEY': isBuild || useGeminiProxy ? JSON.stringify('') : JSON.stringify(env.GEMINI_API_KEY || ''),
  };

  return {
    base: basePath,
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    preview: {
      port: 4173,
      host: '0.0.0.0',
    },
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'favicon-16x16.png',
          'favicon-32x32.png',
          'favicon-48x48.png',
          'apple-touch-icon.png',
          'apple-touch-icon-180x180.png',
          'logo.png',
        ],
        manifest: {
          name: 'MedSunPool - Gestión de Presupuestos',
          short_name: 'MedSunPool',
          description: 'Sistema completo de gestión de presupuestos para instalación de piscinas',
          start_url: basePath,
          scope: basePath,
          display: 'standalone',
          orientation: 'portrait-primary',
          background_color: '#1B3A5F',
          theme_color: '#1B3A5F',
          lang: 'es-ES',
          icons: [
            { src: `${basePath}icon-72x72.png`, sizes: '72x72', type: 'image/png' },
            { src: `${basePath}icon-96x96.png`, sizes: '96x96', type: 'image/png' },
            { src: `${basePath}icon-128x128.png`, sizes: '128x128', type: 'image/png' },
            { src: `${basePath}icon-144x144.png`, sizes: '144x144', type: 'image/png' },
            { src: `${basePath}icon-152x152.png`, sizes: '152x152', type: 'image/png' },
            { src: `${basePath}icon-192x192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${basePath}icon-maskable-192x192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
            { src: `${basePath}icon-384x384.png`, sizes: '384x384', type: 'image/png' },
            { src: `${basePath}icon-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: `${basePath}icon-maskable-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,json,webmanifest}'],
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/^\/__/, /\/api\//],
          runtimeCaching: [
            {
              urlPattern:
                /^https:\/\/(firestore|identitytoolkit|securetoken|firebasestorage|generativelanguage|us-central1-[^/]+\.cloudfunctions\.net|europe-[^/]+\.cloudfunctions\.net).*$/i,
              handler: 'NetworkOnly',
            },
          ],
        },
      }),
    ],
    define: defineMap,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  };
});
