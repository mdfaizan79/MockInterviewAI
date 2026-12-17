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
          if (!id.includes('node_modules')) return undefined
          // Keep the React runtime in its own eager chunk so heavy chart and
          // WebGL vendor chunks are only fetched when their lazy views mount.
          if (
            /[\\/]node_modules[\\/](react|react-dom|scheduler|react-is|use-sync-external-store)[\\/]/.test(id)
          ) return 'react-vendor'
          if (id.includes('node_modules/three') || id.includes('@react-three') || id.includes('three-stdlib')) return 'three-vendor'
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-') || id.includes('victory-vendor')) return 'charts'
          if (id.includes('node_modules/framer-motion') || id.includes('node_modules/motion-dom') || id.includes('node_modules/motion-utils')) return 'motion'
          return undefined
        },
      },
    },
  },
})
