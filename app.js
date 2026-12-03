(() => {
  const GEMINI_PROXY_ENDPOINT = '/api/gemini';
  const STORAGE_KEY = 'bs_detector_gemini_api_key';
  const AUTO_SCAN_INTERVAL_MS = 4500;

  // DOM Elements
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsBar = document.getElementById('settingsBar');
  const apiKeyInput = document.getElementById('apiKeyInput');
  const toggleKeyBtn = document.getElementById('toggleKeyBtn');
  const toggleKeyIcon = document.getElementById('toggleKeyIcon');
  const engineStatus = document.getElementById('engineStatus');
  const statusLabel = engineStatus.querySelector('.status-label');

  const btnCamera = document.getElementById('btnCamera');
  const fileInput = document.getElementById('fileInput');
  const btnPasteText = document.getElementById('btnPasteText');
  const demoSelect = document.getElementById('demoSelect');
  const voiceToggle = document.getElementById('voiceToggle');
  const autoScanToggle = document.getElementById('autoScanToggle');
  const scanNowBtn = document.getElementById('scanNowBtn');

  const arStage = document.getElementById('arStage');
  const webcamVideo = document.getElementById('webcamVideo');
  const stillImage = document.getElementById('stillImage');
  const overlayCanvas = document.getElementById('overlayCanvas');
  const captureCanvas = document.getElementById('captureCanvas');
  const stageToast = document.getElementById('stageToast');
  const hudResolution = document.getElementById('hudResolution');
  const hudCoords = document.getElementById('hudCoords');

  const verdictKicker = document.getElementById('verdictKicker');
  const docTypeHeading = document.getElementById('docTypeHeading');
  const bsScoreValue = document.getElementById('bsScoreValue');
  const criticalCount = document.getElementById('criticalCount');
  const warningCount = document.getElementById('warningCount');
  const exportPngBtn = document.getElementById('exportPngBtn');
  const fightBackAllBtn = document.getElementById('fightBackAllBtn');
  const clearBoxesBtn = document.getElementById('clearBoxesBtn');
  const clauseList = document.getElementById('clauseList');

  // Modals
  const pasteModal = document.getElementById('pasteModal');
  const pasteForm = document.getElementById('pasteForm');
  const pasteTextArea = document.getElementById('pasteTextArea');
  const closePasteBtn = document.getElementById('closePasteBtn');

  const fightBackModal = document.getElementById('fightBackModal');
  const fightBackOutput = document.getElementById('fightBackOutput');
  const fightBackHint = document.getElementById('fightBackHint');
  const closeFightBackBtn = document.getElementById('closeFightBackBtn');
  const copyFightBackBtn = document.getElementById('copyFightBackBtn');

  const overlayCtx = overlayCanvas.getContext('2d');

  // State
  const state = {
    sourceMode: 'sample', // 'sample' | 'image' | 'webcam'
    sampleKey: 'saas',
    sampleAnalysis: null,
    hasServerKey: false,
    stream: null,
    clauses: [],
    activeClauseIndex: -1,
    isScanning: false,
    autoScanTimer: null,
    toastTimer: null
  };

  // --- Initialization ---
  async function init() {
    const savedKey = localStorage.getItem(STORAGE_KEY) || '';
    if (savedKey) {
      apiKeyInput.value = savedKey;
    }
    await checkServerConfig();
    updateEngineStatus();
    bindEvents();
    loadSample('saas');
    window.addEventListener('resize', drawOverlay);
  }

  async function checkServerConfig() {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) return;
      const cfg = await res.json();
      state.hasServerKey = Boolean(cfg.hasServerKey);
      if (state.hasServerKey && !apiKeyInput.value.trim()) {
        apiKeyInput.placeholder = 'Using GEMINI_API_KEY from .env (override optional)';
      }
    } catch {
      // Static server fallback
    }
  }

  function hasActiveKey() {
    return Boolean(apiKeyInput.value.trim() || state.hasServerKey);
  }

  function bindEvents() {
    apiKeyInput.addEventListener('input', () => {
      const val = apiKeyInput.value.trim();
      if (val) {
        localStorage.setItem(STORAGE_KEY, val);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      updateEngineStatus();
    });

    toggleKeyBtn.addEventListener('click', () => {
      const isHidden = apiKeyInput.type === 'password';
      apiKeyInput.type = isHidden ? 'text' : 'password';
      toggleKeyIcon.textContent = isHidden ? 'Hide' : 'Show';
    });

    settingsBtn.addEventListener('click', () => {
      const nextHidden = !settingsBar.hidden;
      settingsBar.hidden = nextHidden;
      settingsBtn.setAttribute('aria-expanded', String(!nextHidden));
    });

    btnCamera.addEventListener('click', toggleWebcam);
    fileInput.addEventListener('change', handleFileSelect);
    demoSelect.addEventListener('change', (e) => loadSample(e.target.value));
    scanNowBtn.addEventListener('click', () => runScan());
    autoScanToggle.addEventListener('change', handleAutoScanToggle);
    voiceToggle.addEventListener('change', () => {
      if (!voiceToggle.checked && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    });

    clearBoxesBtn.addEventListener('click', clearResults);
    exportPngBtn.addEventListener('click', exportAnnotatedPng);
    fightBackAllBtn.addEventListener('click', () => openFightBackModal(null));

    // Paste Legalese Modal
    btnPasteText.addEventListener('click', () => {
      pasteModal.showModal();
      pasteTextArea.focus();
    });
    closePasteBtn.addEventListener('click', () => pasteModal.close());
    pasteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = pasteTextArea.value.trim();
      if (!raw) return;
      pasteModal.close();
      loadPastedText(raw);
    });

    // Fight-Back Modal
    closeFightBackBtn.addEventListener('click', () => fightBackModal.close());
    copyFightBackBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(fightBackOutput.textContent);
        copyFightBackBtn.textContent = 'COPIED!';
        setTimeout(() => {
          copyFightBackBtn.textContent = 'COPY EMAIL';
        }, 1800);
      } catch {
        showToast('Clipboard blocked by browser; select text manually.');
      }
    });

    // Drag & Drop on AR Stage
    ['dragenter', 'dragover'].forEach((evt) => {
      arStage.addEventListener(evt, (e) => {
        e.preventDefault();
        arStage.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      arStage.addEventListener(evt, (e) => {
        e.preventDefault();
        arStage.classList.remove('is-dragover');
      });
    });

    arStage.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('image/')) {
        loadUploadedFile(file);
      }
    });

    overlayCanvas.addEventListener('mousemove', handleCanvasPointerMove);
    overlayCanvas.addEventListener('click', handleCanvasClick);
    overlayCanvas.addEventListener('mouseleave', () => {
      overlayCanvas.style.cursor = 'default';
    });
  }

  // --- Status & Toast ---
  function updateEngineStatus() {
    const hasKey = hasActiveKey();
    engineStatus.classList.remove('live', 'scanning');

    if (state.isScanning) {
      engineStatus.classList.add('scanning');
      statusLabel.textContent = hasKey ? 'Checking document...' : 'Checking example...';
      return;
    }

    if (hasKey) {
      engineStatus.classList.add('live');
      statusLabel.textContent = 'AI Scanner Ready';
    } else {
      statusLabel.textContent = 'Example Mode Ready';
    }
  }

  function showToast(msg, durationMs = 4200) {
    clearTimeout(state.toastTimer);
    stageToast.textContent = msg;
    stageToast.hidden = false;
    state.toastTimer = setTimeout(() => {
      stageToast.hidden = true;
    }, durationMs);
  }

  // --- Source Management ---
  function stopWebcam() {
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    webcamVideo.srcObject = null;
    webcamVideo.hidden = true;
    btnCamera.textContent = '📷 Use Camera';
    btnCamera.classList.remove('active');
    stopAutoScan();
  }

  async function toggleWebcam() {
    if (state.stream) {
      stopWebcam();
      loadSample(state.sampleKey);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Webcam API unavailable. Use localhost/HTTPS or drop an image.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      state.stream = stream;
      state.sourceMode = 'webcam';
      stillImage.hidden = true;
      webcamVideo.hidden = false;
      webcamVideo.srcObject = stream;

      btnCamera.textContent = '⏹️ Stop Camera';
      btnCamera.classList.add('active');
      clearResults();
      docTypeHeading.textContent = 'Point your camera at a contract';

      webcamVideo.onloadedmetadata = () => {
        hudResolution.textContent = 'Camera is live — click "Check for Traps"';
        drawOverlay();
      };

      if (!hasActiveKey()) {
        showToast('Camera is on! Add your Gemini API key in ⚙️ API Key (or .env) to scan.', 5000);
      }
    } catch (err) {
      showToast(`Camera error: ${err.message || 'Permission denied'}`);
    }
  }

  function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (file) {
      loadUploadedFile(file);
      fileInput.value = '';
    }
  }

  function loadUploadedFile(file) {
    stopWebcam();
    const reader = new FileReader();
    reader.onload = () => {
      state.sourceMode = 'image';
      state.sampleAnalysis = null;
      webcamVideo.hidden = true;
      stillImage.hidden = false;
      stillImage.onload = () => {
        hudResolution.textContent = `IMAGE: ${stillImage.naturalWidth}x${stillImage.naturalHeight}`;
        clearResults();
        docTypeHeading.textContent = file.name;
        drawOverlay();
        if (hasActiveKey()) {
          runScan();
        } else {
          showToast('Image loaded. Add GEMINI_API_KEY in .env or top bar to analyze.', 4500);
        }
      };
      stillImage.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function loadPastedText(rawText) {
    stopWebcam();
    state.sourceMode = 'image';
    state.sampleAnalysis = null;
    const rendered = window.SampleContracts.renderTextAsDocument(rawText);

    webcamVideo.hidden = true;
    stillImage.hidden = false;
    stillImage.onload = () => {
      hudResolution.textContent = `TEXT SHEET: ${rendered.width}x${rendered.height}`;
      clearResults();
      docTypeHeading.textContent = 'Pasted Legal Document';
      drawOverlay();
      if (hasActiveKey()) {
        runScan();
      } else {
        showToast('Document rendered. Add GEMINI_API_KEY in .env or top bar to scan.', 4500);
      }
    };
    stillImage.src = rendered.dataUrl;
  }

  function loadSample(key) {
    stopWebcam();
    state.sourceMode = 'sample';
    state.sampleKey = key;
    demoSelect.value = key;

    const sample = window.SampleContracts.renderSample(key);
    state.sampleAnalysis = sample.analysis;

    webcamVideo.hidden = true;
    stillImage.hidden = false;
    stillImage.onload = () => {
      hudResolution.textContent = `SAMPLE: ${sample.width}x${sample.height}`;
      applyAnalysis(sample.analysis);
    };
    stillImage.src = sample.dataUrl;
  }

  // --- Auto-Scan ---
  function handleAutoScanToggle() {
    if (autoScanToggle.checked) {
      if (state.sourceMode !== 'webcam') {
        showToast('Auto-Scan works with Live Webcam. Start webcam first.', 3500);
        autoScanToggle.checked = false;
        return;
      }
      if (!hasActiveKey()) {
        showToast('Add GEMINI_API_KEY in .env or paste a key to enable Auto-Scan.', 3500);
        autoScanToggle.checked = false;
        return;
      }
      runScan();
      state.autoScanTimer = setInterval(() => {
        if (!state.isScanning && state.sourceMode === 'webcam') {
          runScan();
        }
      }, AUTO_SCAN_INTERVAL_MS);
    } else {
      stopAutoScan();
    }
  }

  function stopAutoScan() {
    autoScanToggle.checked = false;
    if (state.autoScanTimer) {
      clearInterval(state.autoScanTimer);
      state.autoScanTimer = null;
    }
  }

  // --- Scanning & Gemini 2.5 Flash ---
  async function runScan() {
    if (state.isScanning) return;

    const apiKey = apiKeyInput.value.trim();

    if (!hasActiveKey()) {
      if (state.sourceMode === 'sample' && state.sampleAnalysis) {
        setScanningState(true);
        setTimeout(() => {
          applyAnalysis(state.sampleAnalysis);
          setScanningState(false);
        }, 650);
        return;
      }
      showToast('Add GEMINI_API_KEY in .env or paste a key to scan live frames.');
      return;
    }

    const frameBase64 = captureCurrentFrameBase64();
    if (!frameBase64) {
      showToast('No active video frame or image ready to scan.');
      return;
    }

    setScanningState(true);
    try {
      const analysis = await callGeminiVision(apiKey, frameBase64);
      applyAnalysis(analysis);
    } catch (err) {
      console.error(err);
      showToast(`Gemini API error: ${err.message}`, 5500);
    } finally {
      setScanningState(false);
    }
  }

  function setScanningState(scanning) {
    state.isScanning = scanning;
    scanNowBtn.disabled = scanning;
    arStage.classList.toggle('is-scanning', scanning);
    updateEngineStatus();
  }

  function captureCurrentFrameBase64() {
    let srcEl = null;
    let w = 0;
    let h = 0;

    if (state.sourceMode === 'webcam' && !webcamVideo.hidden && webcamVideo.videoWidth > 0) {
      srcEl = webcamVideo;
      w = webcamVideo.videoWidth;
      h = webcamVideo.videoHeight;
    } else if (!stillImage.hidden && stillImage.naturalWidth > 0) {
      srcEl = stillImage;
      w = stillImage.naturalWidth;
      h = stillImage.naturalHeight;
    }

    if (!srcEl || !w || !h) return null;

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    captureCanvas.width = Math.round(w * scale);
    captureCanvas.height = Math.round(h * scale);

    const ctx = captureCanvas.getContext('2d');
    ctx.drawImage(srcEl, 0, 0, captureCanvas.width, captureCanvas.height);

    const dataUrl = captureCanvas.toDataURL('image/jpeg', 0.88);
    return dataUrl.split(',')[1];
  }

  async function callGeminiVision(apiKey, base64Jpeg) {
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

    const res = await fetch(GEMINI_PROXY_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const msg = errJson?.error?.message || `HTTP ${res.status}`;
      throw new Error(msg);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty response from Gemini');
    }

    return JSON.parse(rawText);
  }

  // --- Fight-Back / Redline Email Generator ---
  async function openFightBackModal(singleClause) {
    const targetClauses = singleClause ? [singleClause] : state.clauses;
    if (targetClauses.length === 0) {
      showToast('Scan a document first to generate a Fight-Back email.');
      return;
    }

    fightBackModal.showModal();
    fightBackOutput.textContent = 'Drafting opt-out & redline notice...';

    const apiKey = apiKeyInput.value.trim();
    const docName = docTypeHeading.textContent;

    if (!hasActiveKey()) {
      fightBackHint.textContent = 'Demo template (add GEMINI_API_KEY in .env for AI drafting)';
      fightBackOutput.textContent = buildFallbackEmail(docName, targetClauses);
      return;
    }

    fightBackHint.textContent = 'Drafting custom legal opt-out via gemini-2.5-flash...';
    try {
      const prompt = [
        `Write a concise, firm, polite consumer opt-out / contract redline email for "${docName}".`,
        'Include a clear Subject line, bulleted demands for each clause below, and a signature placeholder.',
        'Clauses to challenge:',
        JSON.stringify(
          targetClauses.map((c) => ({
            category: c.category,
            issue: c.street_translation,
            demanded_change: c.counter_move
          }))
        )
      ].join('\n');

      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['X-Gemini-Api-Key'] = apiKey;

      const res = await fetch(GEMINI_PROXY_ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 }
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      fightBackOutput.textContent = text || buildFallbackEmail(docName, targetClauses);
      fightBackHint.textContent = 'Generated by gemini-2.5-flash — review before sending';
    } catch (err) {
      fightBackHint.textContent = `Gemini fallback (${err.message})`;
      fightBackOutput.textContent = buildFallbackEmail(docName, targetClauses);
    }
  }

  function buildFallbackEmail(docName, clauses) {
    const bullets = clauses
      .map(
        (c, i) =>
          `${i + 1}. [${c.category}] ${c.counter_move || c.street_translation}`
      )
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

  // --- Export Annotated AR PNG ---
  function exportAnnotatedPng() {
    let srcEl = null;
    let srcW = 0;
    let srcH = 0;

    if (state.sourceMode === 'webcam' && !webcamVideo.hidden && webcamVideo.videoWidth > 0) {
      srcEl = webcamVideo;
      srcW = webcamVideo.videoWidth;
      srcH = webcamVideo.videoHeight;
    } else if (!stillImage.hidden && stillImage.naturalWidth > 0) {
      srcEl = stillImage;
      srcW = stillImage.naturalWidth;
      srcH = stillImage.naturalHeight;
    }

    if (!srcEl || !srcW || !srcH) {
      showToast('Nothing to export yet.');
      return;
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = srcW;
    outCanvas.height = srcH;
    const ctx = outCanvas.getContext('2d');

    ctx.drawImage(srcEl, 0, 0, srcW, srcH);

    const mediaRect = { x: 0, y: 0, width: srcW, height: srcH };
    drawBoxesOnContext(ctx, mediaRect, -1, 1.4);

    const link = document.createElement('a');
    link.download = 'bs-detector-annotated.png';
    link.href = outCanvas.toDataURL('image/png');
    link.click();
    showToast('Downloaded bs-detector-annotated.png', 2600);
  }

  // --- Results, Voice & AR Overlay ---
  function clearResults() {
    state.clauses = [];
    state.activeClauseIndex = -1;
    verdictKicker.textContent = 'PLAIN-ENGLISH SUMMARY';
    bsScoreValue.textContent = '--';
    criticalCount.textContent = '0';
    warningCount.textContent = '0';
    hudCoords.textContent = '0 traps found';
    renderClauseList();
    drawOverlay();
  }

  function applyAnalysis(analysis) {
    docTypeHeading.textContent = analysis.document_type || 'Your Document';
    verdictKicker.textContent = analysis.overall_verdict || 'PLAIN-ENGLISH SUMMARY';
    bsScoreValue.textContent =
      typeof analysis.overall_bs_score === 'number' ? `${analysis.overall_bs_score}` : '--';

    state.clauses = Array.isArray(analysis.clauses) ? analysis.clauses : [];
    state.activeClauseIndex = state.clauses.length > 0 ? 0 : -1;

    const crit = state.clauses.filter((c) => c.severity === 'critical').length;
    const warn = state.clauses.filter((c) => c.severity !== 'critical').length;
    criticalCount.textContent = String(crit);
    warningCount.textContent = String(warn);
    hudCoords.textContent = `${state.clauses.length} trap${state.clauses.length === 1 ? '' : 's'} found`;

    renderClauseList();
    drawOverlay();
    speakCriticalTraps(state.clauses);
  }

  function speakCriticalTraps(clauses) {
    if (!voiceToggle.checked || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const crits = clauses.filter((c) => c.severity === 'critical');
    if (crits.length === 0) return;

    const summary = crits
      .slice(0, 3)
      .map((c, i) => `Trap ${i + 1}: ${c.street_translation}`)
      .join(' ');
    const utter = new SpeechSynthesisUtterance(summary);
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  }

  function renderClauseList() {
    clauseList.innerHTML = '';

    if (state.clauses.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'clause-empty';
      empty.textContent =
        'No traps checked yet. Pick an example, upload a photo, or click "Check for Traps".';
      clauseList.appendChild(empty);
      return;
    }

    state.clauses.forEach((clause, idx) => {
      const isCritical = clause.severity === 'critical';
      const card = document.createElement('article');
      card.className = `clause-card ${isCritical ? 'severity-critical' : 'severity-warning'}${
        idx === state.activeClauseIndex ? ' is-active' : ''
      }`;
      card.tabIndex = 0;
      card.setAttribute('role', 'listitem');

      const badgeLabel = isCritical ? '🚨 BIG TRAP' : '⚠️ WATCH OUT';

      card.innerHTML = `
        <div class="clause-meta">
          <span class="clause-tag">#${idx + 1} ${badgeLabel}: ${escapeHtml(clause.category || 'TRAP')}</span>
          <span class="clause-risk">${escapeHtml(clause.financial_risk || '')}</span>
        </div>
        <p class="clause-translation">${escapeHtml(clause.street_translation || '')}</p>
        <p class="clause-original"><strong>Fine print:</strong> "${escapeHtml(clause.original_snippet || '')}"</p>
        ${
          clause.counter_move
            ? `<p class="clause-action-tip"><strong>What to do:</strong> ${escapeHtml(clause.counter_move)}</p>`
            : ''
        }
        <div class="clause-card-footer">
          <span class="clause-coords">Click to highlight on page</span>
          <button type="button" class="btn btn-ghost btn-xs card-redline-btn">✉️ Write Email for This</button>
        </div>
      `;

      const selectCard = () => {
        state.activeClauseIndex = idx;
        updateActiveCardStyles();
        drawOverlay();
      };

      card.querySelector('.card-redline-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openFightBackModal(clause);
      });

      card.addEventListener('click', selectCard);
      card.addEventListener('mouseenter', () => {
        state.activeClauseIndex = idx;
        updateActiveCardStyles();
        drawOverlay();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectCard();
        }
      });

      clauseList.appendChild(card);
    });
  }

  function updateActiveCardStyles() {
    const cards = clauseList.querySelectorAll('.clause-card');
    cards.forEach((card, idx) => {
      card.classList.toggle('is-active', idx === state.activeClauseIndex);
    });
  }

  function getRenderedMediaRect() {
    const stageW = arStage.clientWidth;
    const stageH = arStage.clientHeight;

    let mediaW = 0;
    let mediaH = 0;

    if (state.sourceMode === 'webcam' && !webcamVideo.hidden) {
      mediaW = webcamVideo.videoWidth;
      mediaH = webcamVideo.videoHeight;
    } else if (!stillImage.hidden) {
      mediaW = stillImage.naturalWidth;
      mediaH = stillImage.naturalHeight;
    }

    if (!mediaW || !mediaH || !stageW || !stageH) {
      return { x: 0, y: 0, width: stageW, height: stageH };
    }

    const scale = Math.min(stageW / mediaW, stageH / mediaH);
    const width = mediaW * scale;
    const height = mediaH * scale;
    const x = (stageW - width) / 2;
    const y = (stageH - height) / 2;

    return { x, y, width, height };
  }

  function boxToPixels(box2d, rect) {
    const [ymin, xmin, ymax, xmax] = box2d;
    const x = rect.x + (xmin / 1000) * rect.width;
    const y = rect.y + (ymin / 1000) * rect.height;
    const w = ((xmax - xmin) / 1000) * rect.width;
    const h = ((ymax - ymin) / 1000) * rect.height;
    return { x, y, w, h };
  }

  function drawOverlay() {
    const dpr = window.devicePixelRatio || 1;
    const stageW = arStage.clientWidth;
    const stageH = arStage.clientHeight;

    overlayCanvas.width = Math.round(stageW * dpr);
    overlayCanvas.height = Math.round(stageH * dpr);
    overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    overlayCtx.clearRect(0, 0, stageW, stageH);

    if (state.clauses.length === 0) return;
    const rect = getRenderedMediaRect();
    drawBoxesOnContext(overlayCtx, rect, state.activeClauseIndex, 1);
  }

  function drawBoxesOnContext(ctx, rect, activeIdx, fontScale) {
    state.clauses.forEach((clause, idx) => {
      if (!Array.isArray(clause.box_2d) || clause.box_2d.length !== 4) return;

      const { x, y, w, h } = boxToPixels(clause.box_2d, rect);
      const isCritical = clause.severity === 'critical';
      const isActive = idx === activeIdx;

      const strokeColor = isCritical ? '#ff3b30' : '#ffb020';
      const fillColor = isCritical
        ? isActive
          ? 'rgba(255, 59, 48, 0.24)'
          : 'rgba(255, 59, 48, 0.12)'
        : isActive
          ? 'rgba(255, 176, 32, 0.24)'
          : 'rgba(255, 176, 32, 0.12)';

      ctx.save();
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = (isActive ? 3 : 1.75) * fontScale;
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = isActive ? 18 : 10;
      ctx.strokeRect(x, y, w, h);

      ctx.shadowBlur = 0;
      ctx.lineWidth = 3 * fontScale;
      const tick = Math.min(14 * fontScale, w * 0.2, h * 0.25);
      drawCornerTicks(ctx, x, y, w, h, tick);

      const label = `#${idx + 1} ${clause.category || 'TRAP'}`;
      const fontSize = Math.round(11 * fontScale);
      ctx.font = `700 ${fontSize}px "IBM Plex Mono", monospace`;
      const textW = ctx.measureText(label).width;
      const pillW = textW + 14 * fontScale;
      const pillH = 20 * fontScale;
      const pillX = Math.max(4, x);
      const pillY = y - pillH - 4 < 4 ? y + 4 : y - pillH - 4;

      ctx.fillStyle = strokeColor;
      ctx.fillRect(pillX, pillY, pillW, pillH);

      ctx.fillStyle = '#08090c';
      ctx.fillText(label, pillX + 7 * fontScale, pillY + 14 * fontScale);
      ctx.restore();
    });
  }

  function drawCornerTicks(ctx, x, y, w, h, tick) {
    ctx.beginPath();
    ctx.moveTo(x, y + tick);
    ctx.lineTo(x, y);
    ctx.lineTo(x + tick, y);
    ctx.moveTo(x + w - tick, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + tick);
    ctx.moveTo(x + w, y + h - tick);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - tick, y + h);
    ctx.moveTo(x + tick, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + h - tick);
    ctx.stroke();
  }

  function findClauseAtPoint(px, py) {
    const rect = getRenderedMediaRect();
    for (let i = state.clauses.length - 1; i >= 0; i--) {
      const box = state.clauses[i].box_2d;
      if (!box) continue;
      const { x, y, w, h } = boxToPixels(box, rect);
      if (px >= x && px <= x + w && py >= y && py <= y + h) {
        return i;
      }
    }
    return -1;
  }

  function handleCanvasPointerMove(e) {
    const bounds = overlayCanvas.getBoundingClientRect();
    const px = e.clientX - bounds.left;
    const py = e.clientY - bounds.top;
    const hit = findClauseAtPoint(px, py);
    overlayCanvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
  }

  function handleCanvasClick(e) {
    const bounds = overlayCanvas.getBoundingClientRect();
    const px = e.clientX - bounds.left;
    const py = e.clientY - bounds.top;
    const hit = findClauseAtPoint(px, py);
    if (hit >= 0) {
      state.activeClauseIndex = hit;
      updateActiveCardStyles();
      drawOverlay();
      const card = clauseList.children[hit];
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  init();
})();
