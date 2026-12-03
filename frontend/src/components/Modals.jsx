import React, { useState } from 'react';
import LatticeLoader from './LatticeLoader.jsx';

export function PasteTextModal({ isOpen, onClose, onSubmit }) {
  const [text, setText] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-20 grid place-items-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pasteModalTitle"
    >
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-xl flex-col gap-3.5 rounded-xl border border-strong bg-panel p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="mb-1 block text-[11px] font-bold tracking-wider text-trap-red">
              PASTE ANY CONTRACT
            </span>
            <h3 id="pasteModalTitle" className="m-0 text-lg font-semibold text-ink">
              Paste the fine print below
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2.5 py-1 text-xs font-semibold text-ink-secondary hover:bg-hover"
          >
            Close
          </button>
        </div>

        <textarea
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Copy & paste any Terms of Service, lease, or email here..."
          autoFocus
          className="w-full resize-y rounded-lg border border-strong bg-page p-3 text-sm text-ink placeholder-ink-muted outline-none focus:border-blue-500"
        />

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-ink-muted">We&apos;ll highlight the sneaky parts for you</span>
          <button
            type="submit"
            className="rounded-lg bg-trap-red px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            Check This Text
          </button>
        </div>
      </form>
    </div>
  );
}

export function FightBackModal({ isOpen, isDrafting, content, hint, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-20 grid place-items-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fightBackTitle"
    >
      <div className="flex w-full max-w-xl flex-col gap-3.5 rounded-xl border border-strong bg-panel p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="mb-1 block text-[11px] font-bold tracking-wider text-trap-red">
              READY-TO-SEND EMAIL
            </span>
            <h3 id="fightBackTitle" className="m-0 text-lg font-semibold text-ink">
              Email to Push Back or Opt Out
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2.5 py-1 text-xs font-semibold text-ink-secondary hover:bg-hover"
          >
            Close
          </button>
        </div>

        {isDrafting ? (
          <div className="flex min-h-36 items-center justify-center rounded-lg border border-subtle bg-page p-6">
            <LatticeLoader
              status="working"
              label="Writing email"
              pattern="orbit"
              grid={3}
              shape="round"
              cellSize={7}
              gap={3}
              fontSize={14}
              glow
              showTimer
            />
          </div>
        ) : (
          <pre className="m-0 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-subtle bg-page p-3.5 text-xs leading-relaxed text-ink">
            {content}
          </pre>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-ink-muted">{hint}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg bg-btn-primary px-4 py-2 text-xs font-semibold text-btn-primary-ink hover:opacity-90"
          >
            {copied ? '✅ Copied!' : '📋 Copy Email'}
          </button>
        </div>
      </div>
    </div>
  );
}
