import { fileURLToPath, URL } from 'node:url';

import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_API_BASE_URL');
  const apiTarget = env.VITE_API_BASE_URL?.replace(/\/api\/?$/, '');

  return {
    build: { sourcemap: process.env.NPD_SOURCE_MAPS === 'true' ? 'hidden' : false },
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
        routesDirectory: './src/routes',
        generatedRouteTree: './src/routeTree.gen.ts',
      }),
      react(),
    ],
    resolve: {
      alias: {
        'highcharts/es-modules/masters/highcharts.src.js': fileURLToPath(
          new URL('./node_modules/highcharts/esm/highcharts.js', import.meta.url),
        ),
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: apiTarget ? { '/api': { target: apiTarget, changeOrigin: true } } : undefined,
    },
  };
});
