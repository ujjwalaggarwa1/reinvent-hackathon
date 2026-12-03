import sampleResponses from '../data/sampleResponses.json' with { type: 'json' };

const DIRECT_GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function fetchServerConfig() {
  try {
    const res = await fetch('/api/config');
    if (!res.ok) return { hasServerKey: false };
    return await res.json();
  } catch {
    return { hasServerKey: false };
  }
}

function getStaticHardcodedSamples() {
  return Object.entries(sampleResponses || {}).map(([filename, hardcodedAnalysis]) => ({
    id: `custom:${filename}`,
    filename,
    type: filename.toLowerCase().endsWith('.txt') ? 'text' : 'image',
    url: `./samples/${encodeURIComponent(filename)}`,
    hardcodedAnalysis
  }));
}

export async function fetchCustomSamples() {
  try {
    const res = await fetch('/api/samples');
    if (!res.ok) return getStaticHardcodedSamples();
    const data = await res.json();
    return Array.isArray(data.samples) ? data.samples : getStaticHardcodedSamples();
  } catch {
    return getStaticHardcodedSamples();
  }
}

export async function hardcodeSampleResponse(filename, analysis) {
  try {
    const res = await fetch('/api/samples/hardcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, analysis })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function isBackendBusyOrKeyIssue(err) {
  if (!err) return false;
  if ([400, 401, 403, 429, 500, 502, 503, 504].includes(err.status)) return true;
  const msg = String(err.message || '').toLowerCase();
  return /busy|overloaded|quota|rate|limit|unavailable|timeout|failed to fetch|network|api key/.test(
    msg
  );
}

async function callGeminiWithFallback(apiKey, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-Gemini-Api-Key'] = apiKey;

  let res;
  try {
    res = await fetch('/api/gemini', {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
  } catch (networkErr) {
    if (apiKey) {
      res = await fetch(`${DIRECT_GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } else {
      const err = new Error('Backend unreachable. Add your own Gemini API key in ⚙️ API Key.');
      err.status = 503;
      throw err;
    }
  }

  // If proxy returned 404/405 (static host like GitHub Pages) or 502/503/504 and user has a key, retry directly
  if ([404, 405, 502, 503, 504].includes(res.status) && apiKey) {
    res = await fetch(`${DIRECT_GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    const rawMsg = errJson?.error?.message || `HTTP ${res.status}`;
    const err = new Error(
      [429, 500, 502, 503, 504].includes(res.status)
        ? `AI is busy (${rawMsg}). You can paste your own Gemini API key above to continue.`
        : rawMsg
    );
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export function normalizeAnalysisDeterministically(raw) {
  const rawClauses = Array.isArray(raw?.clauses) ? raw.clauses : [];
  const clauses = [...rawClauses].sort((a, b) => {
    const ay = a?.box_2d?.[0] ?? 0;
    const by = b?.box_2d?.[0] ?? 0;
    if (ay !== by) return ay - by;
    return (a?.box_2d?.[1] ?? 0) - (b?.box_2d?.[1] ?? 0);
  });

  const criticalCount = clauses.filter((c) => c.severity === 'critical').length;
  const warningCount = clauses.filter((c) => c.severity !== 'critical').length;

  const overall_bs_score =
    clauses.length === 0 ? 0 : Math.min(98, 18 + criticalCount * 24 + warningCount * 11);

  let overall_verdict = 'LOOKS CLEAN // NO MAJOR TRAPS FOUND';
  if (overall_bs_score >= 75) {
    overall_verdict = 'HIGH RISK // DO NOT SIGN WITHOUT REDLINE';
  } else if (overall_bs_score >= 40) {
    overall_verdict = 'MODERATE RISK // REVIEW TRAPS CAREFULLY';
  } else if (overall_bs_score > 0) {
    overall_verdict = 'LOW RISK // MINOR WATCH-OUTS';
  }

  return {
    document_type: raw?.document_type || 'Scanned Document',
    overall_bs_score,
    overall_verdict,
    clauses
  };
}

export async function scanDocumentImage(apiKey, base64Jpeg) {
  const systemPrompt = [
    'You are "The Predatory Clause Translator", a consumer-rights legal BS-detector.',
    'Inspect the document image and locate predatory, sneaky, or anti-consumer clauses.',
    'Apply this STRICT deterministic severity rubric:',
    '- "critical": auto-renewal lockouts, selling/monetizing/AI-training on user data, forced arbitration/class-action waivers, bodily injury/negligence waivers, deposit theft, unannounced entry.',
    '- "warning": unilateral price/fee hikes, automated card retry billing, minor notice or jurisdiction restrictions.',
    'Return normalized bounding boxes box_2d as [ymin, xmin, ymax, xmax] integers on a 0-1000 scale, ordered top-to-bottom.',
    'For each clause, provide:',
    '- street_translation: one blunt, plain-English sentence explaining what it actually does to the user.',
    '- financial_risk: short tag like "$175 Fee", "Unlimited Liability", or "Data Resale".',
    '- counter_move: one actionable redline or opt-out demand.'
  ].join(' ');

  const body = {
    contents: [
      {
        parts: [
          { text: systemPrompt },
          {
            inline_data: {
              mime_type: 'image/jpeg',
              data: base64Jpeg
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0,
      seed: 42,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          document_type: { type: 'STRING' },
          overall_bs_score: { type: 'INTEGER' },
          overall_verdict: { type: 'STRING' },
          clauses: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                severity: { type: 'STRING', enum: ['critical', 'warning'] },
                category: { type: 'STRING' },
                financial_risk: { type: 'STRING' },
                box_2d: {
                  type: 'ARRAY',
                  items: { type: 'INTEGER' },
                  minItems: 4,
                  maxItems: 4
                },
                original_snippet: { type: 'STRING' },
                street_translation: { type: 'STRING' },
                counter_move: { type: 'STRING' }
              },
              required: [
                'severity',
                'category',
                'financial_risk',
                'box_2d',
                'original_snippet',
                'street_translation',
                'counter_move'
              ]
            }
          }
        },
        required: ['document_type', 'overall_bs_score', 'overall_verdict', 'clauses']
      }
    }
  };

  const data = await callGeminiWithFallback(apiKey, body);
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini');

  return normalizeAnalysisDeterministically(JSON.parse(rawText));
}

export function buildFallbackEmail(docName, clauses) {
  const bullets = clauses
    .map((c, i) => `${i + 1}. [${c.category}] ${c.counter_move || c.street_translation}`)
    .join('\n');

  return [
    `Subject: Notice of Contract Redline & Opt-Out — ${docName}`,
    '',
    'To Legal / Customer Support,',
    '',
    `I am reviewing "${docName}" prior to acceptance/continuation. Before proceeding, I require written confirmation of the following modifications and opt-outs:`,
    '',
    bullets,
    '',
    'Please confirm acceptance of these terms in writing within 5 business days. If you cannot accommodate these consumer-protection terms, please confirm my account/application is closed without penalty or charge.',
    '',
    'Sincerely,',
    '[Your Name]',
    '[Account / Reference ID]'
  ].join('\n');
}

export async function draftFightBackEmail(apiKey, docName, clauses) {
  const prompt = [
    `Write a concise, firm, polite consumer opt-out / contract redline email for "${docName}".`,
    'Include a clear Subject line, bulleted demands for each clause below, and a signature placeholder.',
    'Clauses to challenge:',
    JSON.stringify(
      clauses.map((c) => ({
        category: c.category,
        issue: c.street_translation,
        demanded_change: c.counter_move
      }))
    )
  ].join('\n');

  const data = await callGeminiWithFallback(apiKey, {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.3 }
  });
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || buildFallbackEmail(docName, clauses);
}
