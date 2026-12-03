export async function fetchServerConfig() {
  try {
    const res = await fetch('/api/config');
    if (!res.ok) return { hasServerKey: false };
    return await res.json();
  } catch {
    return { hasServerKey: false };
  }
}

export async function scanDocumentImage(apiKey, base64Jpeg) {
  const systemPrompt = [
    'You are "The Predatory Clause Translator", a consumer-rights legal BS-detector.',
    'Inspect the document image and locate predatory, sneaky, or anti-consumer clauses',
    '(auto-renewals, data selling/monetization, forced arbitration, liability waivers, hidden fees, cancellation traps).',
    'Return normalized bounding boxes box_2d as [ymin, xmin, ymax, xmax] integers on a 0-1000 scale.',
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
      temperature: 0.2,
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

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-Gemini-Api-Key'] = apiKey;

  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson?.error?.message || `HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini');

  return JSON.parse(rawText);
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

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-Gemini-Api-Key'] = apiKey;

  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3 }
    })
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || buildFallbackEmail(docName, clauses);
}
