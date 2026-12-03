import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createAppServer, loadEnv } from '../server.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

function testDomWiring() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

  const idMatches = [...appJs.matchAll(/document\.getElementById\(['"]([^'"]+)['"]\)/g)];
  assert.ok(idMatches.length >= 20, 'Expected at least 20 getElementById references in app.js');

  for (const [, id] of idMatches) {
    assert.ok(
      html.includes(`id="${id}"`),
      `Missing DOM element with id="${id}" in index.html`
    );
  }
  console.log(`[PASS] DOM wiring: all ${idMatches.length} getElementById IDs exist in index.html`);
}

function testSampleContracts() {
  const { DOCS, wrapLines } = require(path.join(ROOT, 'samples.js'));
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

function testNoAwsDependencies() {
  const files = ['index.html', 'styles.css', 'samples.js', 'app.js', 'server.mjs'];
  for (const f of files) {
    const content = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(!/aws-sdk|amazonaws\.com|amplify/i.test(content), `Unexpected AWS reference in ${f}`);
  }
  assert.ok(
    fs.readFileSync(path.join(ROOT, 'server.mjs'), 'utf8').includes('generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash'),
    'server.mjs must target gemini-2.5-flash endpoint'
  );
  console.log('[PASS] Gemini-only stack verified (zero AWS dependencies)');
}

function testLoadEnv() {
  const tmpFile = path.join(os.tmpdir(), `bs-detector-env-${Date.now()}.env`);
  fs.writeFileSync(tmpFile, '# comment\nGEMINI_API_KEY="test-key-123"\nPORT=8000\n', 'utf8');
  try {
    const parsed = loadEnv(tmpFile);
    assert.equal(parsed.GEMINI_API_KEY, 'test-key-123');
    assert.equal(parsed.PORT, '8000');
    console.log('[PASS] .env parser verified');
  } finally {
    fs.unlinkSync(tmpFile);
  }
}

async function testServerEndpoints() {
  const tmpEnv = path.join(os.tmpdir(), `bs-detector-srv-${Date.now()}.env`);
  fs.writeFileSync(tmpEnv, 'GEMINI_API_KEY=demo-test-key\nPORT=8000\n', 'utf8');

  const serverWithKey = createAppServer({ rootDir: ROOT, envPath: tmpEnv });
  await new Promise((resolve) => serverWithKey.listen(0, '127.0.0.1', resolve));
  const { port } = serverWithKey.address();

  try {
    for (const route of ['/', '/styles.css', '/samples.js', '/app.js']) {
      const res = await fetch(`http://127.0.0.1:${port}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
      const text = await res.text();
      assert.ok(text.length > 100, `Expected non-empty body for ${route}`);
    }

    const cfgRes = await fetch(`http://127.0.0.1:${port}/api/config`);
    assert.equal(cfgRes.status, 200);
    const cfg = await cfgRes.json();
    assert.equal(cfg.hasServerKey, true);
    assert.equal(cfg.model, 'gemini-2.5-flash');
  } finally {
    serverWithKey.close();
    fs.unlinkSync(tmpEnv);
  }

  // Test server without key returns 400 on /api/gemini
  const emptyEnv = path.join(os.tmpdir(), `bs-detector-empty-${Date.now()}.env`);
  fs.writeFileSync(emptyEnv, 'GEMINI_API_KEY=\n', 'utf8');
  const serverNoKey = createAppServer({ rootDir: ROOT, envPath: emptyEnv });
  await new Promise((resolve) => serverNoKey.listen(0, '127.0.0.1', resolve));
  const port2 = serverNoKey.address().port;

  try {
    const cfgRes2 = await fetch(`http://127.0.0.1:${port2}/api/config`);
    const cfg2 = await cfgRes2.json();
    assert.equal(cfg2.hasServerKey, false);

    const apiRes = await fetch(`http://127.0.0.1:${port2}/api/gemini`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.equal(apiRes.status, 400);
    console.log('[PASS] Server static assets, /api/config, and /api/gemini proxy verified');
  } finally {
    serverNoKey.close();
    fs.unlinkSync(emptyEnv);
  }
}

testDomWiring();
testSampleContracts();
testNoAwsDependencies();
testLoadEnv();
await testServerEndpoints();
console.log('\nALL TESTS PASSED');
