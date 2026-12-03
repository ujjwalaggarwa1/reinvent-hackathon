import { defineConfig } from 'vite';
import { loadEnv, readJsonBody, GEMINI_ENDPOINT } from './server.mjs';

function geminiProxyPlugin() {
  const attachMiddleware = (middlewares) => {
    middlewares.use(async (req, res, next) => {
      const urlPath = (req.url || '/').split('?')[0];
      const fileEnv = loadEnv();
      const getApiKey = (headerKey) =>
        (headerKey || fileEnv.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim();

      if (req.method === 'GET' && urlPath === '/api/config') {
        const body = JSON.stringify({
          hasServerKey: Boolean(getApiKey('')),
          model: 'gemini-2.5-flash'
        });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(body);
        return;
      }

      if (req.method === 'POST' && urlPath === '/api/gemini') {
        const headerKey = req.headers['x-gemini-api-key'];
        const apiKey = getApiKey(typeof headerKey === 'string' ? headerKey : '');
        if (!apiKey) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              error: { message: 'Missing GEMINI_API_KEY in .env or X-Gemini-Api-Key header.' }
            })
          );
          return;
        }

        try {
          const payload = await readJsonBody(req);
          const upstream = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const text = await upstream.text();
          res.writeHead(upstream.status, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(text);
        } catch (err) {
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: { message: err.message || 'Proxy error' } }));
        }
        return;
      }

      next();
    });
  };

  return {
    name: 'gemini-api-proxy',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    }
  };
}

const envVars = loadEnv();
const port = Number(envVars.PORT || process.env.PORT || 8000);

export default defineConfig({
  plugins: [geminiProxyPlugin()],
  server: {
    host: '127.0.0.1',
    port,
    strictPort: true
  },
  preview: {
    host: '127.0.0.1',
    port,
    strictPort: true
  }
});
