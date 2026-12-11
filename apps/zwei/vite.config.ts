import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        silenceDeprecations: ['legacy-js-api'],
      },
    },
  },
  server: {
    port: 17000,
    host: '0.0.0.0',
    open: false,
    allowedHosts: ['zwei.heliannuuthus.com', 'localhost', '127.0.0.1', '.heliannuuthus.com'],
    proxy: {
      '/api': {
        target: process.env.ATLAS_ZWEI_PROXY_TARGET || 'https://zwei.heliannuuthus.com',
        changeOrigin: true,
      },
    },
  },
})
