import { defineConfig } from 'vite'

/**
 * Builds the Canvas pass-through for Vercel (src/canvas/vercel.ts, through vercelEntry.ts) into api/canvas-proxy.js,
 * the folder Vercel turns into server functions. The built file is committed, so Vercel needs no build of its own for it;
 * `npm run check` rebuilds it, so commit it whenever it changes.
 */
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'api',
    emptyOutDir: false,
    minify: false,
    lib: { entry: 'src/canvas/vercelEntry.ts', formats: ['es'], fileName: () => 'canvas-proxy.js' },
  },
})
