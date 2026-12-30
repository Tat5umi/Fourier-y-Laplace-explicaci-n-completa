import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Se publica como sitio estático en /lab/ dentro de GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: '../lab', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 6000 },
  worker: { format: 'es' },
  test: { css: true, environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 60000 },
});
