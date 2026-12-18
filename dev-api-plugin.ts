import { once } from 'node:events';
import { Readable } from 'node:stream';
import type { Plugin } from 'vite';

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
          const method = (req.method ?? 'GET').toUpperCase();
          const handler = module[method];

          if (!handler) {
            const allowed = Object.keys(module)
              .filter(
                (key) =>
                  typeof module[key] === 'function' && /^[A-Z]+$/.test(key)
              )
              .join(', ');
            res.writeHead(405, {
              'Content-Type': 'application/json; charset=utf-8',
              ...(allowed ? { Allow: allowed } : {}),
            });
            res.end(
              JSON.stringify({
                error: {
                  code: 'method-not-allowed',
                  message: 'Method not allowed.',
                },
              })
            );
            return;
          }

          const forwardedProto = req.headers['x-forwarded-proto'];
          const proto =
            typeof forwardedProto === 'string' && forwardedProto
              ? forwardedProto.split(',')[0]?.trim() || 'http'
              : 'encrypted' in req.socket && req.socket.encrypted
                ? 'https'
                : 'http';
          const host = req.headers.host ?? 'localhost';

          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') {
              headers.append(key, value);
            } else if (Array.isArray(value)) {
              for (const item of value) {
                headers.append(key, item);
              }
            }
          }

          const hasBody = method !== 'GET' && method !== 'HEAD';
          const init: RequestInit & { duplex?: 'half' } = {
            method,
            headers,
            signal: controller.signal,
          };
          if (hasBody) {
            init.body = Readable.toWeb(req) as unknown as BodyInit;
            init.duplex = 'half';
          }

          const request = new Request(
            `${proto}://${host}${req.url ?? '/'}`,
            init
          );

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
