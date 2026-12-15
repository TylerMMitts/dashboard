import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { canvasProxy, PROXY_PATH } from './src/canvas/proxy.ts'

/** Serves the Canvas pass-through on the dev and preview servers. A static build has none (INTEGRATIONS.md). */
function canvasPassThrough(): Plugin {
  type Req = { method?: string; url?: string; headers: Record<string, string | string[] | undefined> }
  type Res = { statusCode: number; setHeader: (name: string, value: string) => void; end: (body: string) => void }
  const handle = (req: Req, res: Res, next: () => void) => {
    if (!req.url?.startsWith(PROXY_PATH + '/')) return next()
    canvasProxy({ method: req.method ?? 'GET', path: req.url.slice(PROXY_PATH.length), headers: req.headers })
      .then((answer) => {
        res.statusCode = answer.status
        for (const [name, value] of Object.entries(answer.headers)) res.setHeader(name, value)
        res.setHeader('cache-control', 'no-store')
        res.end(answer.body)
      })
      .catch(() => {
        // Never log the request: it carries the token.
        res.statusCode = 500
        res.end('{"proxyError":"The pass-through failed."}')
      })
  }
  return {
    name: 'canvas-pass-through',
    // Node's request types aren't installed (no @types/node), so these are described by hand above.
    configureServer: (server) => void server.middlewares.use((req, res, next) => handle(req as unknown as Req, res as unknown as Res, next)),
    configurePreviewServer: (server) => void server.middlewares.use((req, res, next) => handle(req as unknown as Req, res as unknown as Res, next)),
  }
}

export default defineConfig({
  // Relative asset paths + hash routing = deployable to any static host or subfolder.
  base: './',
  plugins: [react(), tailwindcss(), canvasPassThrough()],
  server: { port: 5173, strictPort: true },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
