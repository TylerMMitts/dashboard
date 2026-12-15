import { defineConfig } from 'vite'

/**
 * Builds the Canvas pass-through Worker (src/canvas/worker.ts, through workerEntry.ts) into one plain file, dist-worker/canvas-worker.js,
 * to paste into Cloudflare's editor. Not minified, so it can be read before it's pasted.
 */
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist-worker',
    emptyOutDir: true,
    minify: false,
    lib: { entry: 'src/canvas/workerEntry.ts', formats: ['es'], fileName: () => 'canvas-worker.js' },
  },
})
