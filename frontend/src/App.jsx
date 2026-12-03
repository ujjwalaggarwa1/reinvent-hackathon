import React, { useCallback, useEffect, useRef, useState } from 'react';
import TopBar from './components/TopBar.jsx';
import DocumentStage from './components/DocumentStage.jsx';
import ResultsPanel from './components/ResultsPanel.jsx';
import { FightBackModal, PasteTextModal } from './components/Modals.jsx';
import { renderSample, renderTextAsDocument } from './utils/samples.js';
import { drawBoxesOnContext } from './utils/canvasOverlay.js';
import {
  computeContentHash,
  getCachedAnalysis,
  saveCachedAnalysis
} from './utils/docCache.js';
import {
  buildFallbackEmail,
  draftFightBackEmail,
  fetchCustomSamples,
  fetchServerConfig,
  hardcodeSampleResponse,
  isBackendBusyOrKeyIssue,
  scanDocumentImage
} from './utils/geminiClient.js';

const THEME_STORAGE_KEY = 'bs_detector_theme';
const API_KEY_STORAGE_KEY = 'bs_detector_gemini_key';

function encodeCanvasToJpegBase64(source, srcW, srcH) {
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(srcW || 1, srcH || 1));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(source, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  return {
    dataUrl,
    base64: dataUrl.split(',')[1],
    width: w,
    height: h
  };
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load document image'));
    img.src = src;
  });
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [hasServerKey, setHasServerKey] = useState(false);
  const [userApiKey, setUserApiKey] = useState(() => {
    try {
      return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [keyDrawerOpen, setKeyDrawerOpen] = useState(false);
  const [keyDrawerNotice, setKeyDrawerNotice] = useState('');

  const [customSamples, setCustomSamples] = useState([]);
  const [selectedSampleId, setSelectedSampleId] = useState('saas');
  const [imageSrc, setImageSrc] = useState('');
  const [imageDims, setImageDims] = useState({ width: 900, height: 1160 });
  const [analysis, setAnalysis] = useState(null);
  const [activeClauseIdx, setActiveClauseIdx] = useState(-1);
  const [scanStatus, setScanStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const [cameraActive, setCameraActive] = useState(false);
  const [autoCheck, setAutoCheck] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [fightBackOpen, setFightBackOpen] = useState(false);
  const [emailText, setEmailText] = useState('');
  const [emailStatus, setEmailStatus] = useState('idle');

  const [speechState, setSpeechState] = useState('idle');

  // Synchronize theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-transitioning');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    const timer = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 260);
    return () => window.clearTimeout(timer);
  }, [theme]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechState('idle');
  }, []);

  const loadBuiltInSample = useCallback(
    (key) => {
      stopSpeech();
      const rendered = renderSample(key);
      setImageSrc(rendered.dataUrl);
      setImageDims({ width: rendered.width, height: rendered.height });
      setAnalysis(rendered.analysis);
      setActiveClauseIdx(rendered.analysis.clauses.length > 0 ? 0 : -1);
      setScanStatus('idle');
      setErrorMsg('');
    },
    [stopSpeech]
  );

  // Initial config, custom samples & default contract
  useEffect(() => {
    let mounted = true;
    loadBuiltInSample('saas');

    Promise.all([fetchServerConfig(), fetchCustomSamples()]).then(([cfg, samples]) => {
      if (!mounted) return;
      setHasServerKey(Boolean(cfg?.hasServerKey));
      setCustomSamples(samples);
    });

    return () => {
      mounted = false;
    };
  }, [loadBuiltInSample]);

  const runVisionScan = useCallback(
    async (base64Jpeg, cacheKeyInput, docTitleHint = 'Scanned Document', onFreshResult) => {
      setErrorMsg('');
      setScanStatus('loading');

      try {
        const hash = await computeContentHash(cacheKeyInput || base64Jpeg);
        const cached = getCachedAnalysis(hash);
        if (cached) {
          setAnalysis(cached);
          setActiveClauseIdx(cached.clauses?.length > 0 ? 0 : -1);
          setScanStatus('done');
          return;
        }

        const fresh = await scanDocumentImage(userApiKey, base64Jpeg);
        saveCachedAnalysis(hash, fresh, { docTitle: fresh.document_type || docTitleHint });
        setAnalysis(fresh);
        setActiveClauseIdx(fresh.clauses?.length > 0 ? 0 : -1);
        setScanStatus('done');
        if (onFreshResult) await onFreshResult(fresh);
      } catch (err) {
        setScanStatus('error');
        setErrorMsg(err?.message || 'Unable to scan this document.');
        if (isBackendBusyOrKeyIssue(err)) {
          setKeyDrawerNotice(err.message);
          setKeyDrawerOpen(true);
        }
      }
    },
    [userApiKey]
  );

  const handleSelectSample = useCallback(
    async (sampleId) => {
      setSelectedSampleId(sampleId);
      if (cameraActive) {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setCameraActive(false);
        setAutoCheck(false);
      }

      if (!sampleId.startsWith('custom:')) {
        loadBuiltInSample(sampleId);
        return;
      }

      const custom = customSamples.find((s) => s.id === sampleId);
      if (!custom) return;
      stopSpeech();
      setErrorMsg('');

      try {
        let imgUrl = custom.url;
        let width = 900;
        let height = 1160;
        let base64 = '';
        let hashSeed = custom.filename;

        if (custom.type === 'text') {
          const textRes = await fetch(custom.url);
          const rawText = await textRes.text();
          const rendered = renderTextAsDocument(rawText);
          imgUrl = rendered.dataUrl;
          width = rendered.width;
          height = rendered.height;
          hashSeed = rawText;
          const img = await loadImageElement(imgUrl);
          base64 = encodeCanvasToJpegBase64(img, width, height).base64;
        } else {
          const img = await loadImageElement(custom.url);
          const encoded = encodeCanvasToJpegBase64(img, img.naturalWidth, img.naturalHeight);
          width = encoded.width;
          height = encoded.height;
          base64 = encoded.base64;
          hashSeed = base64;
        }

        setImageSrc(imgUrl);
        setImageDims({ width, height });

        if (custom.hardcodedAnalysis) {
          setAnalysis(custom.hardcodedAnalysis);
          setActiveClauseIdx(custom.hardcodedAnalysis.clauses?.length > 0 ? 0 : -1);
          setScanStatus('done');
          return;
        }

        await runVisionScan(base64, hashSeed, custom.filename, async (fresh) => {
          const saved = await hardcodeSampleResponse(custom.filename, fresh);
          if (saved) {
            setCustomSamples((prev) =>
              prev.map((item) =>
                item.id === custom.id ? { ...item, hardcodedAnalysis: fresh } : item
              )
            );
          }
        });
      } catch (err) {
        setScanStatus('error');
        setErrorMsg(err?.message || 'Could not load custom sample.');
      }
    },
    [cameraActive, customSamples, loadBuiltInSample, runVisionScan, stopSpeech]
  );

  const handleUploadFile = useCallback(
    async (file) => {
      if (!file) return;
      stopSpeech();
      if (cameraActive) {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setCameraActive(false);
        setAutoCheck(false);
      }

      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageElement(objectUrl);
        const encoded = encodeCanvasToJpegBase64(img, img.naturalWidth, img.naturalHeight);
        setImageSrc(encoded.dataUrl);
        setImageDims({ width: encoded.width, height: encoded.height });
        setAnalysis(null);
        setActiveClauseIdx(-1);
        await runVisionScan(encoded.base64, encoded.base64, file.name);
      } catch (err) {
        setScanStatus('error');
        setErrorMsg(err?.message || 'Could not read the uploaded image.');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    },
    [cameraActive, runVisionScan, stopSpeech]
  );

  const handlePasteTextSubmit = useCallback(
    async (rawText) => {
      stopSpeech();
      const rendered = renderTextAsDocument(rawText);
      setImageSrc(rendered.dataUrl);
      setImageDims({ width: rendered.width, height: rendered.height });
      setAnalysis(null);
      setActiveClauseIdx(-1);

      const img = await loadImageElement(rendered.dataUrl);
      const encoded = encodeCanvasToJpegBase64(img, rendered.width, rendered.height);
      await runVisionScan(encoded.base64, rawText, 'Pasted Contract');
    },
    [runVisionScan, stopSpeech]
  );

  const handleRescan = useCallback(async () => {
    if (!imageSrc) return;
    const img = await loadImageElement(imageSrc);
    const encoded = encodeCanvasToJpegBase64(img, img.naturalWidth, img.naturalHeight);
    await runVisionScan(encoded.base64, `${encoded.base64}:${Date.now()}`, 'Rescanned Document');
  }, [imageSrc, runVisionScan]);

  const handleToggleCamera = useCallback(async () => {
    if (cameraActive) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
      setAutoCheck(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraActive(true);
      setErrorMsg('');
    } catch {
      setErrorMsg('Camera access was denied or no webcam was found.');
    }
  }, [cameraActive]);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  const handleCaptureFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const encoded = encodeCanvasToJpegBase64(video, video.videoWidth, video.videoHeight);
    await runVisionScan(encoded.base64, encoded.base64, 'Live Camera Capture');
  }, [runVisionScan]);

  useEffect(() => {
    if (!cameraActive || !autoCheck) return undefined;
    const timer = window.setInterval(() => {
      if (scanStatus !== 'loading') {
        handleCaptureFrame();
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoCheck, cameraActive, handleCaptureFrame, scanStatus]);

  const handlePlaySpeech = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;

    if (speechState === 'paused') {
      synth.resume();
      setSpeechState('playing');
      return;
    }

    const clauses = analysis?.clauses || [];
    if (!clauses.length) return;

    synth.cancel();
    const script = clauses
      .map((c, i) => `Trap ${i + 1}, ${c.category}. ${c.street_translation}. Quick fix: ${c.counter_move}`)
      .join(' ');
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.rate = 1.02;
    utterance.onend = () => setSpeechState('idle');
    utterance.onerror = () => setSpeechState('idle');
    setSpeechState('playing');
    synth.speak(utterance);
  }, [analysis, speechState]);

  const handlePauseSpeech = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.pause();
    setSpeechState('paused');
  }, []);

  const handleOpenFightBack = useCallback(async () => {
    const clauses = analysis?.clauses || [];
    if (!clauses.length) return;
    const docName = analysis?.document_type || 'Contract';

    setFightBackOpen(true);
    setEmailText(buildFallbackEmail(docName, clauses));

    if (!hasServerKey && !userApiKey) {
      setEmailStatus('done');
      return;
    }

    setEmailStatus('loading');
    try {
      const draft = await draftFightBackEmail(userApiKey, docName, clauses);
      setEmailText(draft);
      setEmailStatus('done');
    } catch {
      setEmailStatus('error');
    }
  }, [analysis, hasServerKey, userApiKey]);

  const handleSaveAnnotatedImage = useCallback(async () => {
    if (!imageSrc) return;
    const img = await loadImageElement(imageSrc);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 900;
    canvas.height = img.naturalHeight || 1160;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const rect = { x: 0, y: 0, width: canvas.width, height: canvas.height };
    drawBoxesOnContext(ctx, analysis?.clauses || [], rect, activeClauseIdx, canvas.width / 900);

    const link = document.createElement('a');
    link.download = 'bs-detector-annotated.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [activeClauseIdx, analysis, imageSrc]);

  const handleSaveApiKey = (key) => {
    setUserApiKey(key);
    setKeyDrawerNotice('');
    try {
      if (key) {
        localStorage.setItem(API_KEY_STORAGE_KEY, key);
      } else {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--btn-primary-bg)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--btn-primary-ink)]"
      >
        Skip to scanner
      </a>

      <TopBar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        hasServerKey={hasServerKey}
        userApiKey={userApiKey}
        onSaveApiKey={handleSaveApiKey}
        keyDrawerOpen={keyDrawerOpen}
        onToggleKeyDrawer={() => setKeyDrawerOpen((o) => !o)}
        keyDrawerNotice={keyDrawerNotice}
      />

      <main
        id="main-content"
        data-enter
        className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6"
      >
        <section className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Spot predatory fine print in seconds.
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Gemini 2.5 Flash maps hidden traps onto any contract photo, webcam feed, or pasted text.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {[
              { id: 'saas', label: 'SaaS Terms' },
              { id: 'gym', label: 'Gym Contract' },
              { id: 'medical', label: 'Medical Waiver' },
              { id: 'lease', label: 'Apartment Lease' }
            ].map((item) => {
              const active = selectedSampleId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSample(item.id)}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer ${
                    active
                      ? 'border-[var(--text-primary)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(350px,0.88fr)]">
          <DocumentStage
            imageSrc={imageSrc}
            imageDims={imageDims}
            cameraActive={cameraActive}
            autoCheck={autoCheck}
            onToggleCamera={handleToggleCamera}
            onToggleAutoCheck={setAutoCheck}
            onCaptureFrame={handleCaptureFrame}
            onUploadFile={handleUploadFile}
            onOpenPasteModal={() => setPasteModalOpen(true)}
            selectedSampleId={selectedSampleId}
            onSelectSample={handleSelectSample}
            customSamples={customSamples}
            onRescan={handleRescan}
            scanStatus={scanStatus}
            clauses={analysis?.clauses || []}
            activeClauseIdx={activeClauseIdx}
            onSelectClause={setActiveClauseIdx}
            speechState={speechState}
            onPlaySpeech={handlePlaySpeech}
            onPauseSpeech={handlePauseSpeech}
            onStopSpeech={stopSpeech}
            videoRef={videoRef}
          />

          <ResultsPanel
            analysis={analysis}
            errorMsg={errorMsg}
            activeClauseIdx={activeClauseIdx}
            onSelectClause={setActiveClauseIdx}
            onOpenFightBack={handleOpenFightBack}
            onSaveAnnotatedImage={handleSaveAnnotatedImage}
          />
        </div>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-panel)]/60">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-[var(--text-muted)] sm:px-6">
          <span>ClauseLens · Gemini 2.5 Flash Spatial OCR</span>
          <span>Local SHA-256 caching · Zero AWS dependencies</span>
        </div>
      </footer>

      <PasteTextModal
        open={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        onSubmitText={handlePasteTextSubmit}
      />

      <FightBackModal
        open={fightBackOpen}
        onClose={() => setFightBackOpen(false)}
        emailText={emailText}
        onChangeEmail={setEmailText}
        emailStatus={emailStatus}
      />
    </div>
  );
}
