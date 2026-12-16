import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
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
          if (id.includes('node_modules/three') || id.includes('@react-three')) return 'three-vendor'
          if (id.includes('node_modules/recharts') || id.includes('d3-')) return 'charts'
          if (id.includes('node_modules/framer-motion')) return 'motion'
        },
      },
    },
  },
})
