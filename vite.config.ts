import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const llmProxy: Record<string, ProxyOptions> = {
    // Optional AI track: lets the browser reach a local OpenAI-compatible
    // gateway (FreeLLMAPI) without CORS. Set FREELLMAPI_URL in `.env.local`.
    '/llm': {
      target: env.FREELLMAPI_URL || 'http://localhost:3001',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/llm/, ''),
      configure: (proxy) => {
        proxy.on('error', (_err, req, res) => {
          if ('writeHead' in res && !res.headersSent && req.url?.includes('/chat/completions')) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ offline: true, choices: [] }));
          }
        });
      },
    },
  };

  return {
    base: './',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      open: false,
      proxy: llmProxy,
    },
    preview: {
      proxy: llmProxy,
    },
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
    },
  };
});
