import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 8192,
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
  },
  server: { host: '0.0.0.0', port: 3002 },
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
  },
})
