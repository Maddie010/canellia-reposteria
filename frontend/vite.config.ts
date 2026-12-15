import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En desarrollo, /api se redirige al backend NestJS (npm run start:dev en ../backend).
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: process.env.VITE_PROXY_TARGET || 'http://localhost:3000', changeOrigin: true } } },
})
