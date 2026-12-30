import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Escribe lab/archivos.json (nombre y bytes): lo que `sw.js` guarda para usar el laboratorio sin conexión. */
const listaDeArchivos = {
  name: 'lista-de-archivos',
  generateBundle: { order: 'post' as const, handler(this: any, _: unknown, bundle: Record<string, any>) {
    const bytes = (x: any) => new TextEncoder().encode(x).length, archivos: [string, number][] = [];
    for (const [f, x] of Object.entries(bundle)) if (!/\.(?:woff|ttf|map)$/.test(f)) { const s = x.type === 'chunk' ? x.code : x.source; archivos.push([f, typeof s === 'string' ? bytes(s) : s.length]); }
    archivos.sort((a, b) => (a[0] < b[0] ? -1 : 1));
    this.emitFile({ type: 'asset', fileName: 'archivos.json', source: JSON.stringify({ archivos }) + '\n' });
  } },
};

// Se publica como sitio estático en /lab/ dentro de GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react(), listaDeArchivos],
  build: { outDir: '../lab', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 6000 },
  worker: { format: 'es' },
  test: { css: true, environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 60000 },
});
