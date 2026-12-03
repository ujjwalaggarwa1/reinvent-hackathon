import React, { useEffect, useRef, useState } from 'react';
import LatticeLoader from './LatticeLoader.jsx';
import {
  drawBoxesOnContext,
  findClauseAtPoint,
  getRenderedMediaRect
} from '../utils/canvasOverlay.js';

export default function DocumentStage({
  sourceMode,
  sampleKey,
  customSamples,
  stillSrc,
  isWebcamActive,
  videoRef,
  imgRef,
  clauses,
  activeClauseIndex,
  onSelectClause,
  isScanning,
  loaderStatus,
  autoScan,
  onToggleAutoScan,
  onToggleCamera,
  onUploadFile,
  onOpenPaste,
  onSelectSample,
  onScanNow,
  speechState,
  onSpeechPlayPause,
  onSpeechStop,
  toastMessage
}) {
  const stageRef = useRef(null);
  const overlayRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [cursorPointer, setCursorPointer] = useState(false);

  const drawOverlay = () => {
    const canvas = overlayRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const dpr = window.devicePixelRatio || 1;
    const stageW = stage.clientWidth;
    const stageH = stage.clientHeight;

    canvas.width = Math.round(stageW * dpr);
    canvas.height = Math.round(stageH * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stageW, stageH);

    if (clauses.length === 0) return;

    const mediaEl = isWebcamActive ? videoRef.current : imgRef.current;
    const mediaW = isWebcamActive ? mediaEl?.videoWidth : mediaEl?.naturalWidth;
    const mediaH = isWebcamActive ? mediaEl?.videoHeight : mediaEl?.naturalHeight;
    const rect = getRenderedMediaRect(stage, mediaEl, mediaW, mediaH);

    drawBoxesOnContext(ctx, clauses, rect, activeClauseIndex, 1);
  };

  useEffect(() => {
    drawOverlay();
  }, [clauses, activeClauseIndex, stillSrc, isWebcamActive]);

  useEffect(() => {
    window.addEventListener('resize', drawOverlay);
    return () => window.removeEventListener('resize', drawOverlay);
  }, [clauses, activeClauseIndex, isWebcamActive]);

  const getMediaRect = () => {
    const mediaEl = isWebcamActive ? videoRef.current : imgRef.current;
    const mediaW = isWebcamActive ? mediaEl?.videoWidth : mediaEl?.naturalWidth;
    const mediaH = isWebcamActive ? mediaEl?.videoHeight : mediaEl?.naturalHeight;
    return getRenderedMediaRect(stageRef.current, mediaEl, mediaW, mediaH);
  };

  const handleCanvasMove = (e) => {
    const bounds = overlayRef.current.getBoundingClientRect();
    const hit = findClauseAtPoint(
      clauses,
      getMediaRect(),
      e.clientX - bounds.left,
      e.clientY - bounds.top
    );
    setCursorPointer(hit >= 0);
  };

  const handleCanvasClick = (e) => {
    const bounds = overlayRef.current.getBoundingClientRect();
    const hit = findClauseAtPoint(
      clauses,
      getMediaRect(),
      e.clientX - bounds.left,
      e.clientY - bounds.top
    );
    if (hit >= 0) {
      onSelectClause(hit, true);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUploadFile(file);
    }
  };

  const playPauseLabel =
    speechState === 'playing'
      ? '⏸️ Pause'
      : speechState === 'paused'
        ? '▶️ Resume'
        : '🔊 Listen';

  return (
    <section
      className="flex min-h-0 flex-col gap-3 border-b border-subtle bg-page p-4 lg:h-full lg:border-r lg:border-b-0 lg:p-5"
      aria-label="Document Viewer"
    >
      {/* Streamlined Action Bar for Busy Users */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-subtle bg-panel p-2.5 shadow-[var(--card-shadow)]">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Input source">
          <button
            type="button"
            onClick={onToggleCamera}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isWebcamActive
                ? 'bg-trap-green text-slate-950'
                : 'bg-btn-primary text-btn-primary-ink hover:opacity-90'
            }`}
          >
            {isWebcamActive ? '⏹️ Stop Camera' : '📷 Camera'}
          </button>

          <label
            tabIndex={0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:bg-hover"
          >
            🖼️ Upload
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
                e.target.value = '';
              }}
            />
          </label>

          <button
            type="button"
            onClick={onOpenPaste}
            className="inline-flex items-center gap-1.5 rounded-lg bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:bg-hover"
          >
            📝 Paste
          </button>

          <select
            aria-label="Try an example"
            value={sampleKey}
            onChange={(e) => onSelectSample(e.target.value)}
            className="cursor-pointer rounded-lg border border-subtle bg-elevated px-2.5 py-1.5 text-xs font-medium text-ink"
          >
            <optgroup label="Quick Examples">
              <option value="saas">Software Terms</option>
              <option value="gym">Gym Contract</option>
              <option value="medical">Medical Form</option>
              <option value="lease">Apartment Lease</option>
            </optgroup>
            {customSamples.length > 0 && (
              <optgroup label="Saved Samples (samples/)">
                {customSamples.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.hardcodedAnalysis ? '📌 ' : '🆕 '}
                    {s.filename}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1" role="group" aria-label="Read Aloud Controls">
            <button
              type="button"
              onClick={onSpeechPlayPause}
              disabled={clauses.length === 0}
              title="Listen to a quick summary of the traps"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                speechState !== 'idle'
                  ? 'border-trap-green bg-trap-green-soft text-trap-green'
                  : 'border-subtle bg-elevated text-ink hover:bg-hover'
              }`}
            >
              {playPauseLabel}
            </button>

            {speechState !== 'idle' && (
              <button
                type="button"
                onClick={onSpeechStop}
                title="Stop reading aloud"
                className="inline-flex items-center rounded-lg border border-subtle bg-elevated px-2 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-hover hover:text-ink"
              >
                ⏹️
              </button>
            )}
          </div>

          {isWebcamActive && (
            <label
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-subtle bg-elevated px-2.5 py-1.5"
              title="Auto-scan camera every 4.5s"
            >
              <input
                type="checkbox"
                className="peer sr-only"
                checked={autoScan}
                onChange={(e) => onToggleAutoScan(e.target.checked)}
              />
              <span className="relative h-3.5 w-6 rounded-full bg-strong transition peer-checked:bg-trap-red">
                <span className="absolute top-0.5 left-0.5 size-2.5 rounded-full bg-white transition-transform peer-checked:translate-x-2.5" />
              </span>
              <span className="text-[11px] font-semibold text-ink-secondary">Auto</span>
            </label>
          )}

          <button
            type="button"
            disabled={isScanning}
            onClick={onScanNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-trap-red px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isScanning ? 'Scanning...' : '🔍 Check for Traps'}
          </button>
        </div>
      </div>

      {/* Document Viewport */}
      <div
        ref={stageRef}
        className="relative grid min-h-[420px] flex-1 place-items-center overflow-hidden rounded-xl border border-subtle bg-stage shadow-[var(--card-shadow)]"
        onDragEnter={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragOver(false);
        }}
        onDrop={handleDrop}
      >
        <video
          ref={videoRef}
          className="block h-full w-full object-contain"
          autoPlay
          playsInline
          muted
          hidden={!isWebcamActive}
          onLoadedMetadata={drawOverlay}
        />
        <img
          ref={imgRef}
          className="block h-full w-full object-contain"
          src={stillSrc || undefined}
          alt="Contract or document preview"
          hidden={isWebcamActive || !stillSrc}
          onLoad={drawOverlay}
        />
        <canvas
          ref={overlayRef}
          className="pointer-events-auto absolute inset-0 h-full w-full"
          style={{ cursor: cursorPointer ? 'pointer' : 'default' }}
          onMouseMove={handleCanvasMove}
          onClick={handleCanvasClick}
          onMouseLeave={() => setCursorPointer(false)}
          aria-label="Highlighted contract traps"
        />

        {isScanning && (
          <div
            className="scan-sweep pointer-events-none absolute right-0 left-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_20px_4px_rgba(239,68,68,0.45)]"
            aria-hidden="true"
          />
        )}

        {loaderStatus && loaderStatus !== 'idle' && (
          <div className="absolute top-3.5 left-3.5 z-10 rounded-xl border border-strong bg-panel/95 px-3.5 py-2 text-ink shadow-lg backdrop-blur-xs">
            <LatticeLoader
              status={loaderStatus}
              label="Checking document"
              doneLabel="Checked in"
              errorLabel="Failed after"
              pattern="orbit"
              grid={3}
              shape="round"
              doneColor="#22c55e"
              errorColor="#ef4444"
              cellSize={6}
              gap={2}
              fontSize={13}
              step={90}
              idleOpacity={0.18}
              glow
              showTimer
            />
          </div>
        )}

        {isDragOver && (
          <div
            className="pointer-events-none absolute inset-0 grid place-items-center bg-slate-950/85 backdrop-blur-xs"
            aria-hidden="true"
          >
            <div className="flex flex-col gap-1.5 rounded-xl border-2 border-dashed border-red-500 px-9 py-7 text-center text-white">
              <span className="text-[11px] font-bold tracking-widest text-red-400">
                DROP TO SCAN
              </span>
              <strong>Let go to check this document</strong>
            </div>
          </div>
        )}

        {toastMessage && (
          <div
            className="absolute top-4 left-1/2 z-10 max-w-[90%] -translate-x-1/2 rounded-lg border border-strong bg-panel/95 px-4 py-2 text-xs font-medium text-ink shadow-lg backdrop-blur-xs"
            role="alert"
          >
            {toastMessage}
          </div>
        )}

        <div className="pointer-events-none absolute right-0 bottom-0 left-0 flex justify-between border-t border-white/10 bg-slate-950/80 px-4 py-2 text-xs text-slate-300 backdrop-blur-xs">
          <span>
            {sourceMode === 'webcam'
              ? 'Aim at any page and click Check for Traps'
              : 'Click any box on the page (or card on the right) to inspect'}
          </span>
          <span className="font-semibold text-white">
            {clauses.length} trap{clauses.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </section>
  );
}
