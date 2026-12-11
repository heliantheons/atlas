import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    dedupe: ['react', 'react-dom', 'react-router-dom'],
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
    port: 16000,
    host: '0.0.0.0',
    open: false,
    allowedHosts: ['hermes.heliannuuthus.com', 'localhost', '127.0.0.1', '.heliannuuthus.com'],
    proxy: {
      '/api': {
        target: process.env.ATLAS_HERMES_PROXY_TARGET || 'https://hermes.heliannuuthus.com',
        changeOrigin: true,
      },
    },
  },
})
