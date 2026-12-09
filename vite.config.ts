import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`        -> dist/ (multi-file static site)
// `npm run build:single` -> dist-single/index.html (one self-contained file: JS, CSS, house image inlined)
const single = process.env.SINGLE === '1'

export default defineConfig({
  plugins: [react(), ...(single ? [viteSingleFile()] : [])],
  base: './',
  build: single ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000 } : {},
})
