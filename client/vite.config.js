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
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            // Keep the React runtime in one eager chunk.
            if (
              /[\\/]node_modules[\\/](react|react-dom|scheduler|react-is|use-sync-external-store)[\\/]/.test(id)
            ) return 'react-vendor'
            // WebGL / three.js is only used by lazy decorative scenes.
            if (/[\\/]node_modules[\\/](three|@react-three)[\\/]/.test(id)) return 'three-vendor'
            // Recharts and its d3/victory dependencies are only used by charts.
            if (/[\\/]node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|internmap|vite-vendor)[\\/]/.test(id)) {
              return 'charts-vendor'
            }
            // PDF export is dynamically imported on download.
            if (/[\\/]node_modules[\\/](jspdf|html2canvas|canvg|dompurify|fflate|iobuffer|core-js|svg-pathdata|performance-now|raf|rgbcolor|stackblur-canvas|utrie|base64-arraybuffer|text-segmentation)[\\/]/.test(id)) {
              return 'pdf-vendor'
            }
            return undefined
          },
        },
      },
    },
  }
})
