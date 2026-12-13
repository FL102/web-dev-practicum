import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base: the built files can be opened from any folder on GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Listen on 127.0.0.1 so the browser reaches the dev server on any Windows setup.
  server: { host: '127.0.0.1', open: true },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/__tests__/setup.js',
  },
})
