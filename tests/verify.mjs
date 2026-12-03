import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBackendServer, loadEnvFile } from '../backend/server.mjs';
import { DOCS, wrapLines } from '../frontend/src/utils/samples.js';
import {
  computeContentHash,
  getCachedAnalysis,
  getLastCachedResponse,
  saveCachedAnalysis
} from '../frontend/src/utils/docCache.js';
import { normalizeAnalysisDeterministically } from '../frontend/src/utils/geminiClient.js';

const ROOT = path.resolve(import.meta.dirname, '..');

function testStructureAndNoAws() {
  const requiredFiles = [
    'index.html',
    'backend/server.mjs',
    'backend/package.json',
    'frontend/package.json',
    'frontend/components.json',
    'frontend/vite.config.mjs',
    'frontend/index.html',
    'frontend/src/main.jsx',
    'frontend/src/App.jsx',
    'frontend/src/styles.css',
    'frontend/src/components/TopBar.jsx',
    'frontend/src/components/DocumentStage.jsx',
    'frontend/src/components/ResultsPanel.jsx',
    'frontend/src/components/Modals.jsx',
    'frontend/src/components/LatticeLoader.jsx',
    'frontend/src/components/SpotlightCard.jsx',
    'frontend/src/components/ShinyText.jsx',
    'frontend/src/data/sampleResponses.json',
    'samples/README.md',
    'frontend/src/utils/samples.js',
    'frontend/src/utils/geminiClient.js',
    'frontend/src/utils/canvasOverlay.js',
    'frontend/src/utils/docCache.js'
  ];

  for (const rel of requiredFiles) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing expected file: ${rel}`);
    const content = fs.readFileSync(full, 'utf8');
    assert.ok(!/aws-sdk|amazonaws\.com|amplify/i.test(content), `Unexpected AWS reference in ${rel}`);
  }

  const css = fs.readFileSync(path.join(ROOT, 'frontend/src/styles.css'), 'utf8');
  assert.ok(css.includes(':root') && css.includes('.dark'), 'styles.css must define :root and .dark theme variables');
  assert.ok(css.includes('@import "tailwindcss";'), 'styles.css must import Tailwind CSS');

  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(rootHtml.includes('./assets/'), 'root index.html must reference relative ./assets/ for GitHub Pages');

  console.log(`[PASS] Separate frontend/backend structure, Tailwind CSS, :root/.dark themes, and zero AWS verified`);
}

function testSampleContracts() {
  const keys = Object.keys(DOCS);
  assert.ok(keys.length >= 4, 'Expected at least 4 sample contracts');

  for (const key of keys) {
    const doc = DOCS[key];
    assert.ok(doc.title && doc.verdict, `Sample "${key}" missing title or verdict`);
    assert.ok(doc.bsScore >= 1 && doc.bsScore <= 100, `Sample "${key}" bsScore out of range`);
    const traps = doc.blocks.filter((b) => b.trap);
    assert.ok(traps.length >= 2, `Sample "${key}" should have at least 2 predatory traps`);
    for (const { trap } of traps) {
      assert.ok(['critical', 'warning'].includes(trap.severity), 'Invalid severity');
      assert.ok(trap.category && trap.street && trap.counter_move && trap.financial_risk, 'Incomplete trap fields');
    }
  }

  const mockCtx = { measureText: (s) => ({ width: s.length * 8 }) };
  const lines = wrapLines(mockCtx, 'one two three four five six', 80);
  assert.ok(lines.length >= 2, 'wrapLines should wrap long text');
  console.log(`[PASS] Sample contracts: ${keys.length} contracts & wrapLines verified`);
}

function testLoadEnv() {
  const tmpFile = path.join(os.tmpdir(), `bs-detector-env-${Date.now()}.env`);
  fs.writeFileSync(tmpFile, '# comment\nGEMINI_API_KEY="test-key-123"\nPORT=8000\n', 'utf8');
  try {
    const parsed = loadEnvFile(tmpFile);
    assert.equal(parsed.GEMINI_API_KEY, 'test-key-123');
    assert.equal(parsed.PORT, '8000');
    console.log('[PASS] .env parser verified');
  } finally {
    fs.unlinkSync(tmpFile);
  }
}

async function testBackendEndpoints() {
  const tmpEnv = path.join(os.tmpdir(), `bs-detector-srv-${Date.now()}.env`);
  fs.writeFileSync(tmpEnv, 'GEMINI_API_KEY=demo-test-key\n', 'utf8');

  const srv1 = createBackendServer({ envPath: tmpEnv });
  await new Promise((resolve) => srv1.listen(0, '127.0.0.1', resolve));
  const port1 = srv1.address().port;

  try {
    const health = await (await fetch(`http://127.0.0.1:${port1}/api/health`)).json();
    assert.equal(health.ok, true);

    const cfg = await (await fetch(`http://127.0.0.1:${port1}/api/config`)).json();
    assert.equal(cfg.hasServerKey, true);
    assert.equal(cfg.model, 'gemini-2.5-flash');
  } finally {
    srv1.close();
    fs.unlinkSync(tmpEnv);
  }

  const emptyEnv = path.join(os.tmpdir(), `bs-detector-empty-${Date.now()}.env`);
  fs.writeFileSync(emptyEnv, 'GEMINI_API_KEY=\n', 'utf8');
  const srv2 = createBackendServer({ envPath: emptyEnv });
  await new Promise((resolve) => srv2.listen(0, '127.0.0.1', resolve));
  const port2 = srv2.address().port;

  try {
    const cfg2 = await (await fetch(`http://127.0.0.1:${port2}/api/config`)).json();
    assert.equal(cfg2.hasServerKey, false);

    const apiRes = await fetch(`http://127.0.0.1:${port2}/api/gemini`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.equal(apiRes.status, 400);
    console.log('[PASS] Backend /api/health, /api/config, and /api/gemini proxy verified');
  } finally {
    srv2.close();
    fs.unlinkSync(emptyEnv);
  }
}

async function testDocCache() {
  const h1 = await computeContentHash('contract-v1');
  const h2 = await computeContentHash('contract-v1');
  const h3 = await computeContentHash('contract-v2');
  assert.equal(h1, h2, 'Identical documents must produce identical hashes');
  assert.notEqual(h1, h3, 'Different documents must produce different hashes');

  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  const samplePayload = { document_type: 'Test Contract', overall_bs_score: 75, clauses: [] };
  saveCachedAnalysis(h1, samplePayload, { docTitle: 'Test Contract' }, mockStorage);

  const recovered = getCachedAnalysis(h1, mockStorage);
  assert.deepEqual(recovered, samplePayload);
  assert.equal(getCachedAnalysis(h3, mockStorage), null);

  const last = getLastCachedResponse(mockStorage);
  assert.equal(last.hash, h1);
  assert.deepEqual(last.analysis, samplePayload);
  console.log('[PASS] SHA-256 document hashing and browser cache recovery verified');
}

async function testCustomSamplesHardcoding() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-samples-'));
  const tmpHardcoded = path.join(tmpDir, 'sampleResponses.json');
  fs.writeFileSync(path.join(tmpDir, 'demo.png'), Buffer.from([137, 80, 78, 71]));
  fs.writeFileSync(path.join(tmpDir, 'terms.txt'), 'Auto-renewal trap clause.', 'utf8');

  const srv = createBackendServer({ samplesDir: tmpDir, hardcodedPath: tmpHardcoded });
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();

  try {
    const list1 = await (await fetch(`http://127.0.0.1:${port}/api/samples`)).json();
    assert.equal(list1.samples.length, 2);
    const pngSample = list1.samples.find((s) => s.filename === 'demo.png');
    const txtSample = list1.samples.find((s) => s.filename === 'terms.txt');
    assert.equal(pngSample.type, 'image');
    assert.equal(txtSample.type, 'text');
    assert.equal(pngSample.hardcodedAnalysis, null);

    const imgRes = await fetch(`http://127.0.0.1:${port}/samples/demo.png`);
    assert.equal(imgRes.status, 200);
    const txtRes = await fetch(`http://127.0.0.1:${port}/samples/terms.txt`);
    assert.equal(txtRes.status, 200);
    assert.equal(await txtRes.text(), 'Auto-renewal trap clause.');

    const analysis = { document_type: 'Demo', overall_bs_score: 77, clauses: [] };
    const saveRes = await fetch(`http://127.0.0.1:${port}/api/samples/hardcode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: 'demo.png', analysis })
    });
    assert.equal(saveRes.status, 200);

    const list2 = await (await fetch(`http://127.0.0.1:${port}/api/samples`)).json();
    assert.deepEqual(list2.samples[0].hardcodedAnalysis, analysis);
    console.log('[PASS] Custom samples/ folder & one-time hardcoding endpoints verified');
  } finally {
    srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function testDeterministicScoring() {
  const unordered = {
    document_type: 'Test ToS',
    overall_bs_score: 41,
    overall_verdict: 'RANDOM',
    clauses: [
      { severity: 'warning', box_2d: [500, 100, 600, 900], category: 'FEES' },
      { severity: 'critical', box_2d: [200, 100, 300, 900], category: 'DATA' },
      { severity: 'critical', box_2d: [350, 100, 450, 900], category: 'RENEWAL' }
    ]
  };
  const reordered = {
    ...unordered,
    overall_bs_score: 99,
    clauses: [unordered.clauses[2], unordered.clauses[0], unordered.clauses[1]]
  };

  const a = normalizeAnalysisDeterministically(unordered);
  const b = normalizeAnalysisDeterministically(reordered);

  assert.equal(a.overall_bs_score, b.overall_bs_score);
  assert.equal(a.overall_bs_score, 77); // 18 + 2*24 + 1*11
  assert.equal(a.overall_verdict, 'HIGH RISK // DO NOT SIGN WITHOUT REDLINE');
  assert.deepEqual(
    a.clauses.map((c) => c.category),
    ['DATA', 'RENEWAL', 'FEES']
  );
  assert.deepEqual(a.clauses, b.clauses);
  console.log('[PASS] Deterministic scoring & clause ordering verified');
}

testStructureAndNoAws();
testSampleContracts();
testLoadEnv();
testDeterministicScoring();
await testDocCache();
await testBackendEndpoints();
await testCustomSamplesHardcoding();
console.log('\nALL TESTS PASSED');
