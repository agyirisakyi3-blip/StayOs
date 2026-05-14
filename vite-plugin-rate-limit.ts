import type { Plugin, ViteDevServer } from 'vite';
import rateLimit from 'express-rate-limit';

export function viteRateLimitPlugin(): Plugin {
  return {
    name: 'vite-rate-limit',
    configureServer(server: ViteDevServer) {
      const limiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 500,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many requests, please try again later.' },
        statusCode: 429,
        keyGenerator: (req) =>
          (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
          req.socket?.remoteAddress ||
          'unknown',
      });

      server.middlewares.use(limiter);
    },
  };
}
