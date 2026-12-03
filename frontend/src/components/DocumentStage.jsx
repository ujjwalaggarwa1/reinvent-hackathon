import React, { useEffect, useRef, useState } from 'react';
import { Button } from './ui/Button.jsx';
import LatticeLoader from './LatticeLoader.jsx';
import {
  drawBoxesOnContext,
  findClauseAtPoint,
  getRenderedMediaRect
} from '../utils/canvasOverlay.js';
import {
  CameraIcon,
  UploadIcon,
  FileTextIcon,
  ScanIcon,
  VolumeIcon,
  PlayIcon,
  PauseIcon,
  SquareIcon
} from './Icons.jsx';

export default function DocumentStage({
  imageSrc,
  imageDims,
  cameraActive,
  autoCheck,
  onToggleCamera,
  onToggleAutoCheck,
  onCaptureFrame,
  onUploadFile,
  onOpenPasteModal,
  selectedSampleId,
  onSelectSample,
  customSamples,
  onRescan,
  scanStatus,
  clauses,
  activeClauseIdx,
  onSelectClause,
  speechState,
  onPlaySpeech,
  onPauseSpeech,
  onStopSpeech,
  videoRef
}) {
  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const getMediaMetrics = () => {
    if (cameraActive && videoRef?.current) {
      const v = videoRef.current;
      return {
        mediaEl: v,
        w: v.videoWidth || 1280,
        h: v.videoHeight || 720
      };
    }
    return {
      mediaEl: imgRef.current,
      w: imageDims?.width || imgRef.current?.naturalWidth || 900,
      h: imageDims?.height || imgRef.current?.naturalHeight || 1160
    };
  };

  useEffect(() => {
    const redraw = () => {
      const stageEl = stageRef.current;
      const canvasEl = canvasRef.current;
      if (!stageEl || !canvasEl) return;

      const dpr = window.devicePixelRatio || 1;
      const w = stageEl.clientWidth;
      const h = stageEl.clientHeight;
      if (!w || !h) return;

      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
      const ctx = canvasEl.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (!clauses?.length) return;
      const { mediaEl, w: mediaW, h: mediaH } = getMediaMetrics();
      const rect = getRenderedMediaRect(stageEl, mediaEl, mediaW, mediaH);
      drawBoxesOnContext(ctx, clauses, rect, activeClauseIdx, 1);
    };

    redraw();
    const ro = new ResizeObserver(redraw);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('resize', redraw);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', redraw);
    };
  }, [clauses, activeClauseIdx, imageSrc, imageDims, cameraActive]);

  const handleCanvasPointer = (e, isClick = false) => {
    if (!clauses?.length || !stageRef.current || !canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const px = e.clientX - bounds.left;
    const py = e.clientY - bounds.top;
    const { mediaEl, w: mediaW, h: mediaH } = getMediaMetrics();
    const rect = getRenderedMediaRect(stageRef.current, mediaEl, mediaW, mediaH);
    const hitIdx = findClauseAtPoint(clauses, rect, px, py);
    if (hitIdx !== -1 || isClick) {
      onSelectClause(hitIdx);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) onUploadFile(file);
  };

  return (
    <section
      aria-label="Document Scanner"
      className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-3.5 sm:p-4 shadow-[var(--card-shadow)]"
    >
      {/* Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={cameraActive ? 'destructive' : 'outline'}
            size="sm"
            onClick={onToggleCamera}
          >
            <CameraIcon data-icon="inline-start" />
            <span>{cameraActive ? 'Stop Camera' : 'Camera'}</span>
          </Button>

          {cameraActive ? (
            <>
              <Button variant="default" size="sm" onClick={onCaptureFrame}>
                <ScanIcon data-icon="inline-start" />
                <span>Capture &amp; Scan</span>
              </Button>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 h-8 text-xs font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoCheck}
                  onChange={(e) => onToggleAutoCheck(e.target.checked)}
                  className="accent-[var(--accent-amber)]"
                />
                <span>Auto-Check</span>
              </label>
            </>
          ) : null}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadFile(file);
              e.target.value = '';
            }}
          />
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
            <UploadIcon data-icon="inline-start" />
            <span>Upload</span>
          </Button>

          <Button variant="outline" size="sm" onClick={onOpenPasteModal}>
            <FileTextIcon data-icon="inline-start" />
            <span>Paste Text</span>
          </Button>

          <select
            aria-label="Choose example contract"
            value={selectedSampleId}
            onChange={(e) => onSelectSample(e.target.value)}
            className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)] cursor-pointer"
          >
            <option value="saas">Software Terms (Example)</option>
            <option value="gym">Gym Membership (Example)</option>
            <option value="medical">Medical Consent (Example)</option>
            <option value="lease">Apartment Lease (Example)</option>
            {customSamples.map((s) => (
              <option key={s.id} value={s.id}>
                {s.filename} {s.hardcodedAnalysis ? '(saved)' : '(AI scan)'}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {imageSrc && !cameraActive ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRescan}
              disabled={scanStatus === 'loading'}
            >
              <ScanIcon data-icon="inline-start" />
              <span>Scan Again</span>
            </Button>
          ) : null}

          {clauses?.length > 0 ? (
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              <span className="px-1.5 text-[var(--text-secondary)]" aria-hidden="true">
                <VolumeIcon className="size-3.5" />
              </span>
              {speechState === 'playing' ? (
                <Button variant="ghost" size="sm" className="h-7 px-2" onClick={onPauseSpeech}>
                  <PauseIcon data-icon="inline-start" />
                  <span>Pause</span>
                </Button>
              ) : (
                <Button variant="ghost" size="sm" className="h-7 px-2" onClick={onPlaySpeech}>
                  <PlayIcon data-icon="inline-start" />
                  <span>{speechState === 'paused' ? 'Resume' : 'Read Aloud'}</span>
                </Button>
              )}
              {speechState !== 'idle' ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={onStopSpeech}
                  aria-label="Stop reading aloud"
                >
                  <SquareIcon className="size-3.5" />
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Document Viewport */}
      <div
        ref={stageRef}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`relative flex min-h-[420px] lg:min-h-[600px] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-[var(--bg-stage)] border transition-colors ${
          dragOver ? 'border-[var(--accent-amber)] ring-2 ring-[var(--accent-amber)]/30' : 'border-[var(--border-subtle)]'
        }`}
      >
        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 border-b border-white/10 bg-[#0a0c10]/80 px-3.5 py-2 text-[11px] font-medium text-slate-300 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${
                cameraActive
                  ? 'bg-[var(--accent-red)] animate-pulse'
                  : clauses?.length > 0
                    ? 'bg-[var(--accent-amber)]'
                    : 'bg-slate-400'
              }`}
            />
            <span>{cameraActive ? 'Live Camera AR' : 'Document Inspector'}</span>
          </div>
          <span className="tabular-nums text-slate-400">
            {clauses?.length > 0
              ? `${clauses.length} ${clauses.length === 1 ? 'trap' : 'traps'} mapped`
              : 'Drop image or choose example'}
          </span>
        </div>
        {cameraActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="max-h-[680px] w-full object-contain"
          />
        ) : imageSrc ? (
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Contract document under inspection"
            width={imageDims?.width || 900}
            height={imageDims?.height || 1160}
            className="max-h-[680px] w-full object-contain select-none"
          />
        ) : (
          <div className="flex max-w-sm flex-col items-center gap-2 px-6 text-center text-slate-300">
            <UploadIcon className="size-8 text-slate-400" />
            <p className="text-sm font-medium">Drop a contract photo here</p>
            <p className="text-xs text-slate-400">
              Or use Camera, Paste Text, or choose an example contract above.
            </p>
          </div>
        )}

        <canvas
          ref={canvasRef}
          onMouseMove={(e) => handleCanvasPointer(e, false)}
          onClick={(e) => handleCanvasPointer(e, true)}
          className="absolute inset-0 size-full cursor-crosshair"
        />

        {scanStatus === 'loading' ? (
          <div
            aria-hidden="true"
            className="scan-sweep pointer-events-none absolute inset-x-0 h-0.5 bg-[var(--accent-amber)] shadow-[0_0_16px_var(--accent-amber)]"
          />
        ) : null}

        {scanStatus !== 'idle' ? (
          <div className="absolute bottom-3 left-3 z-20">
            <LatticeLoader
              status={scanStatus}
              label="Checking document…"
              doneLabel="Checked"
              errorLabel="Scan failed"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
