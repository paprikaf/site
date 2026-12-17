import { once } from 'node:events';
import type { Plugin } from 'vite';
import { MAX_REQUEST_BODY_BYTES } from './server/role-fit/validation';

/**
 * Serve the `api/` Vercel Functions during `vite dev`.
 *
 * Vite only serves the SPA, so without this the role-fit, role-source, and MCP
 * endpoints exist in production and nowhere else, and the only way to exercise
 * them locally is `vercel dev` or a hand-rolled server. Dev only — production
 * is served by Vercel, which routes `api/` itself.
 */
export function devApiPlugin(): Plugin {
  const routes: Record<string, string> = {
    '/api/fit': './api/fit.ts',
    '/api/mcp': './api/mcp.ts',
    '/api/role-source': './api/role-source.ts',
  };

  return {
    name: 'paprikaf-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0];
        const modulePath = routes[path];

        if (!modulePath) {
          next();
          return;
        }

        const controller = new AbortController();
        res.once('close', () => {
          if (!res.writableEnded) controller.abort();
        });

        try {
          const module = (await server.ssrLoadModule(modulePath)) as Record<
            string,
            ((request: Request) => Promise<Response>) | undefined
          >;
          const handler = module[req.method ?? 'GET'];

          if (!handler) {
            res.statusCode = 405;
            res.end(JSON.stringify({ error: 'method not allowed' }));
            return;
          }

          const tooLarge = () => {
            res.writeHead(413, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Request body too large.' }));
          };
          if (Number(req.headers['content-length']) > MAX_REQUEST_BODY_BYTES) {
            tooLarge();
            return;
          }
          const chunks: Buffer[] = [];
          let bytes = 0;
          // Allow the 413 to reach the client even on an early iterator exit.
          for await (const chunk of req.iterator({ destroyOnReturn: false })) {
            bytes += chunk.byteLength;
            if (bytes > MAX_REQUEST_BODY_BYTES) {
              tooLarge();
              req.resume();
              return;
            }
            chunks.push(chunk);
          }
          const body = Buffer.concat(chunks, bytes);
          const host = req.headers.host ?? 'localhost';

          const request = new Request(`http://${host}${req.url ?? '/'}`, {
            method: req.method,
            headers: Object.entries(req.headers).flatMap(([key, value]) =>
              typeof value === 'string'
                ? [[key, value] as [string, string]]
                : []
            ),
            signal: controller.signal,
            ...(body.length > 0 ? { body } : {}),
          });

          const response = await handler(request);
          if (res.destroyed) {
            await response.body?.cancel();
            return;
          }
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));

          if (!response.body) {
            res.end();
            return;
          }

          const reader = response.body.getReader();
          const { signal } = controller;
          const cancel = () => void reader.cancel().catch(() => undefined);
          signal.addEventListener('abort', cancel, { once: true });
          try {
            while (!signal.aborted) {
              const { done, value } = await reader.read();
              if (done || signal.aborted) break;
              if (!res.write(value)) await once(res, 'drain', { signal });
            }
            if (!res.destroyed && !res.writableEnded) res.end();
          } finally {
            signal.removeEventListener('abort', cancel);
            reader.releaseLock();
          }
        } catch (error) {
          if (res.destroyed || res.writableEnded) return;
          if (res.headersSent) {
            res.destroy();
            return;
          }
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: {
                code: 'dev-handler-failed',
                message: error instanceof Error ? error.message : 'unknown',
              },
            })
          );
        }
      });
    },
  };
}
