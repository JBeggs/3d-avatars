import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      allow: [
        // Allow serving optimized models from the repo root models directory
        path.resolve(__dirname, '..', 'models')
      ]
    }
  }
})
