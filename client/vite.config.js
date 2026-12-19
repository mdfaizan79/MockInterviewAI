import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production'
  const devApiTarget = process.env.VITE_DEV_API_TARGET || 'http://localhost:5001'

  return {
    plugins: [react()],
    server: {
      port: 5173,
      // Local development only: proxy /api to the local Express server.
      proxy: {
        '/api': { target: devApiTarget, changeOrigin: true },
      },
    },
    preview: {
      port: 4173,
    },
    esbuild: {
      // Strip console/debugger statements from the production bundle.
      drop: isProd ? ['console', 'debugger'] : [],
    },
    build: {
      sourcemap: false,
      // Heavy WebGL/chart libraries live in lazy route chunks; those chunks
      // are intentionally large and only downloaded when that route opens.
      chunkSizeWarningLimit: 1100,
      // Let Rollup split on actual dynamic-import boundaries so heavy
      // libraries (three.js, recharts, jsPDF) load only with their lazy route.
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            // Keep the React runtime in one chunk shared by entry and lazy routes.
            if (
              /[\\/]node_modules[\\/](react|react-dom|scheduler|react-is|use-sync-external-store)[\\/]/.test(id)
            ) return 'react-vendor'
            return undefined
          },
        },
      },
    },
  }
})
