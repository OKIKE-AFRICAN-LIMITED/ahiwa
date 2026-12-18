import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // three.js is big; it's loaded once and cached.
    chunkSizeWarningLimit: 1500,
  },
})
