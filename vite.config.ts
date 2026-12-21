import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vitest/config'

const stub = fileURLToPath(new URL('./src/lib/empty.ts', import.meta.url))

// `vite build` makes the normal site. `vite build --mode single` packs everything into one HTML file.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  // jsPDF's optional HTML and SVG plugins are not used here, so they stay out of the bundle.
  resolve: { alias: { html2canvas: stub, dompurify: stub, canvg: stub } },
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 900 },
}))
