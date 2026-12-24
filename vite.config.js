import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  base: '/booking-system/',
  server: {
    proxy: {
      '/booking-system-api': {
        target: 'https://dzitalinfo-products.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => '/booking-system' + path,
      },
    },
  },
})