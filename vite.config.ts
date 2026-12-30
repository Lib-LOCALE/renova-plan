import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig(({ mode }) => ({
  base: './',
  clearScreen: false,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [svelte(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  resolve: { alias: Object.fromEntries(['html2canvas', 'canvg', 'dompurify'].map((id) => [id, fileURLToPath(new URL('./src/lib/plan/unused.ts', import.meta.url))])) },
  optimizeDeps: { include: ['jspdf', 'svg2pdf.js', 'fflate', 'pdfjs-dist', 'pdfjs-dist/build/pdf.worker.min.mjs', ...['exporters/GLTFExporter', 'loaders/GLTFLoader', 'loaders/OBJLoader', 'libs/meshopt_decoder.module'].map((m) => `three/examples/jsm/${m}.js`)] },
  server: { port: 1420, strictPort: true, host: '127.0.0.1' },
  build: {
    target: 'es2022',
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 1600,
  },
  test: { include: ['tests/**/*.test.ts'] },
}));
