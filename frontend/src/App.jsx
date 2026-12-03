import React, { useCallback, useEffect, useRef, useState } from 'react';
import TopBar from './components/TopBar.jsx';
import DocumentStage from './components/DocumentStage.jsx';
import ResultsPanel from './components/ResultsPanel.jsx';
import { FightBackModal, PasteTextModal } from './components/Modals.jsx';
import { drawBoxesOnContext } from './utils/canvasOverlay.js';
import {
  buildFallbackEmail,
  draftFightBackEmail,
  fetchCustomSamples,
  fetchServerConfig,
  hardcodeSampleResponse,
  isBackendBusyOrKeyIssue,
  scanDocumentImage
} from './utils/geminiClient.js';
import hardcodedSampleMap from './data/sampleResponses.json';
import {
  computeContentHash,
  getCachedAnalysis,
  saveCachedAnalysis
} from './utils/docCache.js';
import { renderSample, renderTextAsDocument } from './utils/samples.js';

const STORAGE_KEY = 'bs_detector_gemini_api_key';
const THEME_KEY = 'bs_detector_theme';
const AUTO_SCAN_INTERVAL_MS = 4500;

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'dark');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(STORAGE_KEY) || '');
  const [hasServerKey, setHasServerKey] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [sourceMode, setSourceMode] = useState('sample');
  const [sampleKey, setSampleKey] = useState('saas');
  const [customSamples, setCustomSamples] = useState([]);
  const [stillSrc, setStillSrc] = useState('');
  const [currentDocHash, setCurrentDocHash] = useState('');
  const [sampleAnalysis, setSampleAnalysis] = useState(null);
  const [isWebcamActive, setIsWebcamActive] = useState(false);

  const [docTitle, setDocTitle] = useState('CloudSync Enterprise SaaS Terms of Service');
  const [verdict, setVerdict] = useState('PLAIN-ENGLISH SUMMARY');
  const [bsScore, setBsScore] = useState(null);
  const [clauses, setClauses] = useState([]);
  const [activeClauseIndex, setActiveClauseIndex] = useState(-1);

  const [isScanning, setIsScanning] = useState(false);
  const [loaderStatus, setLoaderStatus] = useState('idle'); // 'idle' | 'working' | 'done' | 'error'
  const [autoScan, setAutoScan] = useState(false);
  const [speechState, setSpeechState] = useState('idle'); // 'idle' | 'playing' | 'paused'
  const [toastMessage, setToastMessage] = useState('');

  const [pasteOpen, setPasteOpen] = useState(false);
  const [fightBack, setFightBack] = useState({
    open: false,
    isDrafting: false,
    content: '',
    hint: ''
  });

  const videoRef = useRef(null);
  const imgRef = useRef(null);
  const streamRef = useRef(null);
  const cardRefs = useRef([]);
  const toastTimerRef = useRef(null);
  const loaderTimerRef = useRef(null);

  const hasActiveKey = Boolean(apiKey.trim() || hasServerKey);

  const showToast = useCallback((msg, durationMs = 4200) => {
    clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), durationMs);
  }, []);

  const stopSpeech = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechState('idle');
  }, []);

  const applyAnalysis = useCallback(
    (analysis) => {
      stopSpeech();
      setDocTitle(analysis.document_type || 'Your Document');
      setVerdict(analysis.overall_verdict || 'PLAIN-ENGLISH SUMMARY');
      setBsScore(typeof analysis.overall_bs_score === 'number' ? analysis.overall_bs_score : null);
      const nextClauses = Array.isArray(analysis.clauses) ? analysis.clauses : [];
      setClauses(nextClauses);
      setActiveClauseIndex(nextClauses.length > 0 ? 0 : -1);
    },
    [stopSpeech]
  );

  const clearResults = useCallback(() => {
    stopSpeech();
    setVerdict('PLAIN-ENGLISH SUMMARY');
    setBsScore(null);
    setClauses([]);
    setActiveClauseIndex(-1);
  }, [stopSpeech]);

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsWebcamActive(false);
    setAutoScan(false);
  }, []);

  const loadSample = useCallback(
    async (key, overrideList = null) => {
      stopWebcam();
      setSourceMode('sample');
      setSampleKey(key);

      if (key.startsWith('custom:')) {
        const filename = key.slice('custom:'.length);
        const list = overrideList || customSamples;
        const found = list.find((s) => s.filename === filename);
        if (!found) return;

        if (found.type === 'text' || filename.toLowerCase().endsWith('.txt')) {
          try {
            const rawText = await (await fetch(found.url)).text();
            const rendered = renderTextAsDocument(rawText);
            setStillSrc(rendered.dataUrl);
          } catch {
            showToast('Failed to load sample text file.');
            return;
          }
        } else {
          setStillSrc(found.url);
        }

        setCurrentDocHash(`custom-sample:${filename}`);
        const baked =
          hardcodedSampleMap[filename] ||
          found.hardcodedAnalysis ||
          getCachedAnalysis(`custom-sample:${filename}`);
        if (baked) {
          setSampleAnalysis(baked);
          applyAnalysis(baked);
          showToast('📌 Loaded hardcoded sample result (0 API calls)', 2800);
        } else {
          setSampleAnalysis(null);
          clearResults();
          setDocTitle(filename);
          showToast(
            'New sample loaded — click "Check for Traps" once to scan & hardcode it.',
            4500
          );
        }
        return;
      }

      setCurrentDocHash(`sample:${key}`);
      const sample = renderSample(key);
      setStillSrc(sample.dataUrl);
      setSampleAnalysis(sample.analysis);
      applyAnalysis(sample.analysis);
    },
    [applyAnalysis, clearResults, customSamples, showToast, stopWebcam]
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    fetchServerConfig().then((cfg) => {
      setHasServerKey(Boolean(cfg.hasServerKey));
    });
    fetchCustomSamples().then((list) => {
      if (list.length > 0) setCustomSamples(list);
    });
    loadSample('saas');
    return () => {
      stopWebcam();
      stopSpeech();
    };
  }, []);

  const handleApiKeyChange = (val) => {
    setApiKey(val);
    const trimmed = val.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const captureCurrentFrameBase64 = () => {
    const srcEl = isWebcamActive ? videoRef.current : imgRef.current;
    const w = isWebcamActive ? srcEl?.videoWidth : srcEl?.naturalWidth;
    const h = isWebcamActive ? srcEl?.videoHeight : srcEl?.naturalHeight;
    if (!srcEl || !w || !h) return null;

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.getContext('2d').drawImage(srcEl, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg', 0.88).split(',')[1];
  };

  const runScan = useCallback(async () => {
    if (isScanning) return;

    if (sourceMode === 'sample' && sampleAnalysis) {
      applyAnalysis(sampleAnalysis);
      return;
    }

    if (!hasActiveKey) {
      showToast('Add GEMINI_API_KEY in .env or ⚙️ API Key to scan live documents.');
      return;
    }

    const base64Jpeg = captureCurrentFrameBase64();
    if (!base64Jpeg) {
      showToast('No active camera frame or image ready to scan.');
      return;
    }

    const hash = currentDocHash || (await computeContentHash(base64Jpeg));
    setCurrentDocHash(hash);

    const cached = getCachedAnalysis(hash);
    if (cached) {
      applyAnalysis(cached);
      showToast('⚡ Loaded from browser cache (document unchanged — no API call)', 3200);
      return;
    }

    clearTimeout(loaderTimerRef.current);
    setIsScanning(true);
    setLoaderStatus('working');
    try {
      const analysis = await scanDocumentImage(apiKey.trim(), base64Jpeg);
      saveCachedAnalysis(hash, analysis, { docTitle });

      if (sourceMode === 'sample' && sampleKey.startsWith('custom:')) {
        const filename = sampleKey.slice('custom:'.length);
        const saved = await hardcodeSampleResponse(filename, analysis);
        setSampleAnalysis(analysis);
        setCustomSamples((prev) =>
          prev.map((s) => (s.filename === filename ? { ...s, hardcodedAnalysis: analysis } : s))
        );
        if (saved) {
          showToast('📌 Sample scanned once & hardcoded to frontend!', 4000);
        }
      }

      applyAnalysis(analysis);
      setLoaderStatus('done');
    } catch (err) {
      if (isBackendBusyOrKeyIssue(err)) {
        setShowSettings(true);
      }
      setLoaderStatus('error');
      showToast(`Scan error: ${err.message}`, 6000);
    } finally {
      setIsScanning(false);
      loaderTimerRef.current = setTimeout(() => setLoaderStatus('idle'), 4000);
    }
  }, [apiKey, applyAnalysis, currentDocHash, docTitle, hasActiveKey, isScanning, sampleAnalysis, showToast, sourceMode, isWebcamActive]);

  useEffect(() => {
    if (!autoScan) return undefined;
    const id = setInterval(() => {
      if (!isScanning && isWebcamActive) {
        runScan();
      }
    }, AUTO_SCAN_INTERVAL_MS);
    return () => clearInterval(id);
  }, [autoScan, isScanning, isWebcamActive, runScan]);

  const handleToggleCamera = async () => {
    if (isWebcamActive) {
      stopWebcam();
      loadSample(sampleKey);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Camera API unavailable. Use localhost or upload a photo.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setSourceMode('webcam');
      setCurrentDocHash('');
      setStillSrc('');
      setIsWebcamActive(true);
      clearResults();
      setDocTitle('Point your camera at a contract');

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      if (!hasActiveKey) {
        showToast('Camera is on! Add your Gemini API key in ⚙️ API Key (or .env) to scan.', 5000);
      }
    } catch (err) {
      showToast(`Camera error: ${err.message || 'Permission denied'}`);
    }
  };

  const handleUploadFile = (file) => {
    stopWebcam();
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      const hash = await computeContentHash(dataUrl);
      setSourceMode('image');
      setSampleAnalysis(null);
      setCurrentDocHash(hash);
      setStillSrc(dataUrl);

      const cached = getCachedAnalysis(hash);
      if (cached) {
        applyAnalysis(cached);
        showToast('⚡ Recovered previous scan from browser cache (no API call)', 3500);
        return;
      }

      clearResults();
      setDocTitle(file.name);
      if (!hasActiveKey) {
        showToast('Photo loaded. Add GEMINI_API_KEY in .env or ⚙️ API Key to scan.', 4500);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasteSubmit = async (rawText) => {
    setPasteOpen(false);
    stopWebcam();
    const hash = await computeContentHash(`text:${rawText}`);
    const rendered = renderTextAsDocument(rawText);
    setSourceMode('image');
    setSampleAnalysis(null);
    setCurrentDocHash(hash);
    setStillSrc(rendered.dataUrl);

    const cached = getCachedAnalysis(hash);
    if (cached) {
      applyAnalysis(cached);
      showToast('⚡ Recovered previous scan from browser cache (no API call)', 3500);
      return;
    }

    clearResults();
    setDocTitle('Pasted Contract Text');
    if (!hasActiveKey) {
      showToast('Text ready. Add GEMINI_API_KEY in .env or ⚙️ API Key to scan.', 4500);
    }
  };

  const handleToggleAutoScan = (checked) => {
    if (checked) {
      if (!isWebcamActive) {
        showToast('Turn on Camera first to use Auto-Check.', 3500);
        return;
      }
      if (!hasActiveKey) {
        showToast('Add GEMINI_API_KEY in .env or ⚙️ API Key to enable Auto-Check.', 3500);
        return;
      }
      setAutoScan(true);
      runScan();
    } else {
      setAutoScan(false);
    }
  };

  const handleSpeechPlayPause = () => {
    if (!('speechSynthesis' in window)) {
      showToast('Read Aloud is not supported in this browser.');
      return;
    }

    if (speechState === 'playing') {
      window.speechSynthesis.pause();
      setSpeechState('paused');
      return;
    }

    if (speechState === 'paused') {
      window.speechSynthesis.resume();
      setSpeechState('playing');
      return;
    }

    if (clauses.length === 0) return;

    window.speechSynthesis.cancel();
    const text = clauses
      .map((c, i) => `Trap ${i + 1}, ${c.category}: ${c.street_translation}`)
      .join(' ');
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    utter.onend = () => setSpeechState('idle');
    utter.onerror = () => setSpeechState('idle');
    setSpeechState('playing');
    window.speechSynthesis.speak(utter);
  };

  const handleSelectClause = (idx, scrollIntoView) => {
    setActiveClauseIndex(idx);
    if (scrollIntoView && cardRefs.current[idx]) {
      cardRefs.current[idx].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleExportPng = () => {
    const srcEl = isWebcamActive ? videoRef.current : imgRef.current;
    const srcW = isWebcamActive ? srcEl?.videoWidth : srcEl?.naturalWidth;
    const srcH = isWebcamActive ? srcEl?.videoHeight : srcEl?.naturalHeight;
    if (!srcEl || !srcW || !srcH) {
      showToast('Nothing to save yet.');
      return;
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = srcW;
    outCanvas.height = srcH;
    const ctx = outCanvas.getContext('2d');
    ctx.drawImage(srcEl, 0, 0, srcW, srcH);
    drawBoxesOnContext(ctx, clauses, { x: 0, y: 0, width: srcW, height: srcH }, -1, 1.4);

    const link = document.createElement('a');
    link.download = 'bs-detector-annotated.png';
    link.href = outCanvas.toDataURL('image/png');
    link.click();
    showToast('Saved bs-detector-annotated.png', 2600);
  };

  const handleFightBack = async (singleClause) => {
    const targetClauses = singleClause ? [singleClause] : clauses;
    if (targetClauses.length === 0) {
      showToast('Check a document first to write an opt-out email.');
      return;
    }

    if (!hasActiveKey) {
      setFightBack({
        open: true,
        isDrafting: false,
        content: buildFallbackEmail(docTitle, targetClauses),
        hint: 'Example template — copy and customize before sending'
      });
      return;
    }

    setFightBack({
      open: true,
      isDrafting: true,
      content: '',
      hint: 'Drafting with Gemini 2.5 Flash...'
    });

    try {
      const email = await draftFightBackEmail(apiKey.trim(), docTitle, targetClauses);
      setFightBack({
        open: true,
        isDrafting: false,
        content: email,
        hint: 'Written by Gemini 2.5 Flash — review before sending'
      });
    } catch (err) {
      if (isBackendBusyOrKeyIssue(err)) {
        setShowSettings(true);
      }
      setFightBack({
        open: true,
        isDrafting: false,
        content: buildFallbackEmail(docTitle, targetClauses),
        hint: `Using fallback template (${err.message})`
      });
    }
  };

  const handleToggleTheme = () => {
    const root = document.documentElement;
    root.classList.add('theme-transitioning');
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
    setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 260);
  };

  return (
    <div className="flex min-h-screen flex-col bg-page text-ink">
      <TopBar
        apiKey={apiKey}
        onApiKeyChange={handleApiKeyChange}
        hasServerKey={hasServerKey}
        isScanning={isScanning}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        showSettings={showSettings}
        onToggleSettings={() => setShowSettings((prev) => !prev)}
      />

      <main className="grid min-h-0 flex-1 grid-cols-1 lg:h-[calc(100vh-69px)] lg:grid-cols-[minmax(0,1.4fr)_minmax(360px,0.9fr)] lg:overflow-hidden">
        <DocumentStage
          sourceMode={sourceMode}
          sampleKey={sampleKey}
          customSamples={customSamples}
          stillSrc={stillSrc}
          isWebcamActive={isWebcamActive}
          videoRef={videoRef}
          imgRef={imgRef}
          clauses={clauses}
          activeClauseIndex={activeClauseIndex}
          onSelectClause={handleSelectClause}
          isScanning={isScanning}
          loaderStatus={loaderStatus}
          autoScan={autoScan}
          onToggleAutoScan={handleToggleAutoScan}
          onToggleCamera={handleToggleCamera}
          onUploadFile={handleUploadFile}
          onOpenPaste={() => setPasteOpen(true)}
          onSelectSample={loadSample}
          onScanNow={runScan}
          speechState={speechState}
          onSpeechPlayPause={handleSpeechPlayPause}
          onSpeechStop={stopSpeech}
          toastMessage={toastMessage}
        />

        <ResultsPanel
          docTitle={docTitle}
          verdict={verdict}
          bsScore={bsScore}
          clauses={clauses}
          activeClauseIndex={activeClauseIndex}
          cardRefs={cardRefs}
          onSelectClause={handleSelectClause}
          onExportPng={handleExportPng}
          onFightBack={handleFightBack}
          onClear={clearResults}
        />
      </main>

      <PasteTextModal
        isOpen={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onSubmit={handlePasteSubmit}
      />

      <FightBackModal
        isOpen={fightBack.open}
        isDrafting={fightBack.isDrafting}
        content={fightBack.content}
        hint={fightBack.hint}
        onClose={() => setFightBack((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
