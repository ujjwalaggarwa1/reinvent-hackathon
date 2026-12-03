import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

export function loadEnv(envPath = path.join(__dirname, '.env')) {
  const vars = {};
  if (!fs.existsSync(envPath)) return vars;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

export function readJsonBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

export function createAppServer({ rootDir = __dirname, envPath = path.join(__dirname, '.env') } = {}) {
  const fileEnv = loadEnv(envPath);
  const getApiKey = (headerKey) => {
    const k = headerKey || fileEnv.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
    return k.trim();
  };

  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/api/config') {
      const hasServerKey = Boolean(getApiKey(''));
      sendJson(res, 200, { hasServerKey, model: 'gemini-2.5-flash' });
      return;
    }

    if (req.method === 'POST' && urlPath === '/api/gemini') {
      const headerKey = req.headers['x-gemini-api-key'];
      const apiKey = getApiKey(typeof headerKey === 'string' ? headerKey : '');
      if (!apiKey) {
        sendJson(res, 400, {
          error: { message: 'Missing GEMINI_API_KEY in .env or X-Gemini-Api-Key header.' }
        });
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
        sendJson(res, 502, { error: { message: err.message || 'Proxy error' } });
      }
      return;
    }

    // Static file serving
    const safeRel = path.normalize(urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, ''));
    const fullPath = path.resolve(rootDir, safeRel);
    if (!fullPath.startsWith(path.resolve(rootDir))) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  });
}

// Start server when executed directly
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const envVars = loadEnv();
  const port = Number(envVars.PORT || process.env.PORT || 8000);
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    const keyStatus = envVars.GEMINI_API_KEY || process.env.GEMINI_API_KEY ? 'LOADED FROM .env' : 'NOT SET (Demo Mode)';
    console.log(`BS-Detector server running at http://localhost:${port}`);
    console.log(`GEMINI_API_KEY: ${keyStatus}`);
  });
}
