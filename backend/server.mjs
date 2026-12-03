import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_SAMPLES_DIR = path.join(ROOT_DIR, 'samples');
const DEFAULT_HARDCODED_PATH = path.join(ROOT_DIR, 'frontend', 'src', 'data', 'sampleResponses.json');

const SAMPLE_MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8'
};

export const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export function loadEnvFile(envPath) {
  const vars = {};
  if (!envPath || !fs.existsSync(envPath)) return vars;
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

export function loadCombinedEnv(customEnvPath) {
  if (customEnvPath) {
    return loadEnvFile(customEnvPath);
  }
  return {
    ...loadEnvFile(path.join(ROOT_DIR, '.env')),
    ...loadEnvFile(path.join(__dirname, '.env'))
  };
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
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Gemini-Api-Key'
  });
  res.end(body);
}

function readHardcodedSamples(hardcodedPath) {
  if (!fs.existsSync(hardcodedPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(hardcodedPath, 'utf8'));
  } catch {
    return {};
  }
}

export function createBackendServer({
  envPath,
  samplesDir = DEFAULT_SAMPLES_DIR,
  hardcodedPath = DEFAULT_HARDCODED_PATH
} = {}) {
  const getApiKey = (headerKey) => {
    const fileEnv = loadCombinedEnv(envPath);
    return (headerKey || fileEnv.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim();
  };

  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Gemini-Api-Key'
      });
      res.end();
      return;
    }

    if (req.method === 'GET' && urlPath === '/api/health') {
      sendJson(res, 200, { ok: true, service: 'bs-detector-backend' });
      return;
    }

    if (req.method === 'GET' && urlPath === '/api/samples') {
      const hardcoded = readHardcodedSamples(hardcodedPath);
      const files = fs.existsSync(samplesDir)
        ? fs.readdirSync(samplesDir).filter((name) => {
            const ext = path.extname(name).toLowerCase();
            return Boolean(SAMPLE_MIME_TYPES[ext]) && name.toLowerCase() !== 'readme.md';
          })
        : [];

      const samples = files.map((filename) => {
        const ext = path.extname(filename).toLowerCase();
        return {
          id: `custom:${filename}`,
          filename,
          type: ext === '.txt' ? 'text' : 'image',
          url: `/samples/${encodeURIComponent(filename)}`,
          hardcodedAnalysis: hardcoded[filename] || null
        };
      });
      sendJson(res, 200, { samples });
      return;
    }

    if (req.method === 'POST' && urlPath === '/api/samples/hardcode') {
      try {
        const { filename, analysis } = await readJsonBody(req);
        if (!filename || !analysis || typeof filename !== 'string') {
          sendJson(res, 400, { error: { message: 'Missing filename or analysis' } });
          return;
        }
        const safeName = path.basename(filename);
        const current = readHardcodedSamples(hardcodedPath);
        current[safeName] = analysis;
        fs.mkdirSync(path.dirname(hardcodedPath), { recursive: true });
        fs.writeFileSync(hardcodedPath, JSON.stringify(current, null, 2) + '\n', 'utf8');
        sendJson(res, 200, { ok: true, filename: safeName });
      } catch (err) {
        sendJson(res, 500, { error: { message: err.message || 'Failed to save sample' } });
      }
      return;
    }

    if (req.method === 'GET' && urlPath.startsWith('/samples/')) {
      const requested = decodeURIComponent(urlPath.slice('/samples/'.length));
      const safeName = path.basename(requested);
      const fullPath = path.join(samplesDir, safeName);
      const ext = path.extname(safeName).toLowerCase();
      if (!SAMPLE_MIME_TYPES[ext] || !fs.existsSync(fullPath)) {
        sendJson(res, 404, { error: { message: 'Sample file not found' } });
        return;
      }
      res.writeHead(200, {
        'Content-Type': SAMPLE_MIME_TYPES[ext],
        'Access-Control-Allow-Origin': '*'
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    if (req.method === 'GET' && urlPath === '/api/config') {
      sendJson(res, 200, {
        hasServerKey: Boolean(getApiKey('')),
        model: 'gemini-2.5-flash'
      });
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
        res.writeHead(upstream.status, {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*'
        });
        res.end(text);
      } catch (err) {
        sendJson(res, 502, { error: { message: err.message || 'Proxy error' } });
      }
      return;
    }

    sendJson(res, 404, { error: { message: 'Not Found' } });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const envVars = loadCombinedEnv();
  const port = Number(envVars.BACKEND_PORT || process.env.BACKEND_PORT || 8001);
  const server = createBackendServer();
  server.listen(port, '127.0.0.1', () => {
    const keyStatus =
      envVars.GEMINI_API_KEY || process.env.GEMINI_API_KEY
        ? 'LOADED FROM .env'
        : 'NOT SET (Example Mode)';
    console.log(`BS-Detector backend running at http://127.0.0.1:${port}`);
    console.log(`GEMINI_API_KEY: ${keyStatus}`);
  });
}
