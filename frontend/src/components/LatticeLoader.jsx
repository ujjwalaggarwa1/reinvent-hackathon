import React, { useEffect, useState } from 'react';
import { cn } from '../lib/utils.js';

const LATTICE_FRAMES = [
  [0],
  [1, 3],
  [2, 4, 6],
  [5, 7],
  [8],
  [7, 5],
  [6, 4, 2],
  [3, 1]
];

export default function LatticeLoader({
  status = 'idle',
  label = 'Checking document…',
  doneLabel = 'Checked',
  errorLabel = 'Check failed',
  className = ''
}) {
  const [frameIdx, setFrameIdx] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (status !== 'loading') return undefined;
    const start = performance.now();
    setElapsedMs(0);

    const frameTimer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % LATTICE_FRAMES.length);
    }, 110);

    const clockTimer = window.setInterval(() => {
      setElapsedMs(performance.now() - start);
    }, 100);

    return () => {
      window.clearInterval(frameTimer);
      window.clearInterval(clockTimer);
    };
  }, [status]);

  if (status === 'idle') return null;

  const activeCells = status === 'loading' ? LATTICE_FRAMES[frameIdx] : [];
  const seconds = (elapsedMs / 1000).toFixed(1);

  const toneClass =
    status === 'error'
      ? 'border-[var(--accent-red)]/40 bg-[var(--accent-red-soft)] text-[var(--accent-red)]'
      : status === 'done'
        ? 'border-[var(--accent-green)]/40 bg-[var(--accent-green-soft)] text-[var(--accent-green)]'
        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]';

  const cellColor =
    status === 'error'
      ? 'bg-[var(--accent-red)]'
      : status === 'done'
        ? 'bg-[var(--accent-green)]'
        : 'bg-[var(--accent-amber)]';

  const displayLabel =
    status === 'loading'
      ? label
      : status === 'done'
        ? `${doneLabel} in ${seconds}s`
        : `${errorLabel} after ${seconds}s`;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium',
        toneClass,
        className
      )}
    >
      <div className="grid grid-cols-3 gap-0.5 shrink-0" aria-hidden="true">
        {Array.from({ length: 9 }).map((_, idx) => {
          const lit = status === 'done' || status === 'error' || activeCells.includes(idx);
          return (
            <span
              key={idx}
              className={cn(
                'size-1.5 rounded-[2px] transition-opacity duration-150',
                lit ? `${cellColor} opacity-100` : 'bg-[var(--border-strong)] opacity-35'
              )}
            />
          );
        })}
      </div>
      <span className="truncate">{displayLabel}</span>
      {status === 'loading' ? (
        <span className="tabular-nums text-[var(--text-muted)]">{seconds}s</span>
      ) : null}
    </div>
  );
}
