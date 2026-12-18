import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      'carbon-subsection-reporter-pushed.trycloudflare.com'
    ],
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5001', changeOrigin: true },
    },
  },
  // `vite preview` serves the production build; keep the API proxy so the
  // built app can be exercised against the local server during QA.
  preview: {
    port: 4173,
    proxy: {
      '/api': { target: 'http://localhost:5001', changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          // Keep the React runtime in one eager chunk; let Rollup place heavy
          // chart and WebGL dependencies in the lazy route chunks that need them.
          if (
            /[\\/]node_modules[\\/](react|react-dom|scheduler|react-is|use-sync-external-store)[\\/]/.test(id)
          ) return 'react-vendor'
          return undefined
        },
      },
    },
  },
})
