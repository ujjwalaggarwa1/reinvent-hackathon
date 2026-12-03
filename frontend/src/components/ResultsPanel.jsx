import React, { useState } from 'react';
import SpotlightCard from './SpotlightCard.jsx';

function getQuickVerdict(score, criticalCount, warningCount) {
  if (criticalCount === 0 && warningCount === 0) {
    return {
      tone: 'bg-elevated border-subtle text-ink-secondary',
      emoji: '📄',
      headline: 'Ready to scan',
      sub: 'Pick an example, upload a photo, or paste text.'
    };
  }
  if (score >= 75 || criticalCount >= 2) {
    return {
      tone: 'bg-trap-red-soft border-trap-red/40 text-trap-red',
      emoji: '🛑',
      headline: "Don't sign this yet",
      sub: `${criticalCount} big trap${criticalCount === 1 ? '' : 's'} can cost you money or privacy.`
    };
  }
  if (score >= 40 || criticalCount === 1 || warningCount > 0) {
    return {
      tone: 'bg-trap-amber-soft border-trap-amber/40 text-trap-amber',
      emoji: '⚠️',
      headline: 'Read these catches first',
      sub: 'A few sneaky terms worth pushing back on.'
    };
  }
  return {
    tone: 'bg-trap-green-soft border-trap-green/40 text-trap-green',
    emoji: '✅',
    headline: 'Looks mostly fair',
    sub: 'No major predatory traps detected.'
  };
}

export default function ResultsPanel({
  docTitle,
  verdict,
  bsScore,
  clauses,
  activeClauseIndex,
  cardRefs,
  onSelectClause,
  onExportPng,
  onFightBack,
  onClear
}) {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const criticalCount = clauses.filter((c) => c.severity === 'critical').length;
  const warningCount = clauses.filter((c) => c.severity !== 'critical').length;
  const quick = getQuickVerdict(bsScore || 0, criticalCount, warningCount);

  return (
    <aside
      className="flex min-h-0 flex-col bg-panel lg:sticky lg:top-0 lg:h-full lg:overflow-hidden"
      aria-label="TL;DR Verdict and Traps"
    >
      {/* 3-Second TL;DR Verdict Header */}
      <div className="flex flex-col gap-3 border-b border-subtle px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="mb-0.5 block truncate text-[11px] font-bold tracking-wider text-ink-muted uppercase">
              {verdict || 'INSTANT SUMMARY'}
            </span>
            <h2 className="m-0 truncate text-base font-bold text-ink" title={docTitle}>
              {docTitle}
            </h2>
          </div>

          <div
            className="flex shrink-0 items-baseline gap-1 rounded-lg border border-subtle bg-elevated px-3 py-1"
            title="Risk Score (0 = safe, 100 = very sketchy)"
          >
            <span className="text-xl font-bold text-trap-red">
              {typeof bsScore === 'number' ? bsScore : '--'}
            </span>
            <span className="text-[10px] font-semibold text-ink-muted">/100</span>
          </div>
        </div>

        {/* One-Glance Decision Banner */}
        <div className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${quick.tone}`}>
          <div className="flex items-center gap-2.5">
            <span className="text-xl" aria-hidden="true">
              {quick.emoji}
            </span>
            <div>
              <div className="text-sm font-bold leading-tight">{quick.headline}</div>
              <div className="text-xs opacity-90">{quick.sub}</div>
            </div>
          </div>

          {clauses.length > 0 && (
            <button
              type="button"
              onClick={() => onFightBack(null)}
              className="shrink-0 rounded-lg bg-trap-red px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-90"
            >
              ✉️ Say No
            </button>
          )}
        </div>
      </div>

      {/* Compact Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-elevated px-5 py-2">
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-trap-red">
            <span className="size-2 rounded-full bg-trap-red" />
            {criticalCount} Big Trap{criticalCount === 1 ? '' : 's'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-trap-amber">
            <span className="size-2 rounded-full bg-trap-amber" />
            {warningCount} Watch Out{warningCount === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onExportPng}
            disabled={clauses.length === 0}
            className="rounded-lg border border-subtle bg-panel px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            💾 Save Image
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={clauses.length === 0}
            className="rounded-lg px-2 py-1 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Scrollable Trap List */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4" role="list">
        {clauses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-subtle px-4 py-10 text-center text-sm text-ink-secondary">
            Nothing scanned yet. Drop a photo, paste text, or click <strong>Check for Traps</strong>.
          </div>
        ) : (
          clauses.map((clause, idx) => {
            const isCritical = clause.severity === 'critical';
            const isActive = idx === activeClauseIndex;
            const isExpanded = expandedIndex === idx;

            return (
              <SpotlightCard
                key={`${clause.category}-${idx}`}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                tabIndex={0}
                role="listitem"
                spotlightColor={
                  isCritical ? 'rgba(255, 69, 58, 0.14)' : 'rgba(255, 176, 32, 0.14)'
                }
                onClick={() => onSelectClause(idx, false)}
                onMouseEnter={() => onSelectClause(idx, false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectClause(idx, false);
                  }
                }}
                className={`cursor-pointer rounded-xl border border-l-4 bg-page p-4 shadow-[var(--card-shadow)] hover:bg-elevated ${
                  isCritical ? 'border-l-trap-red' : 'border-l-trap-amber'
                } ${
                  isActive
                    ? isCritical
                      ? 'border-trap-red ring-1 ring-trap-red'
                      : 'border-trap-amber ring-1 ring-trap-amber'
                    : 'border-subtle'
                }`}
              >
                {/* Top Pill + Money Risk */}
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                      isCritical
                        ? 'bg-trap-red-soft text-trap-red'
                        : 'bg-trap-amber-soft text-trap-amber'
                    }`}
                  >
                    {isCritical ? '🚨 Big Trap' : '⚠️ Watch Out'} · {clause.category || 'TRAP'}
                  </span>
                  {clause.financial_risk && (
                    <span className="text-xs font-semibold text-ink-secondary">
                      {clause.financial_risk}
                    </span>
                  )}
                </div>

                {/* Plain-English TL;DR (the main thing lazy users read!) */}
                <p className="m-0 text-[15px] leading-snug font-semibold text-ink">
                  {clause.street_translation}
                </p>

                {/* Actionable Fix */}
                {clause.counter_move && (
                  <p className="mt-2 mb-0 text-xs leading-relaxed text-trap-green">
                    <strong>Quick fix:</strong> {clause.counter_move}
                  </p>
                )}

                {/* Collapsible Fine Print Quote (keeps cards clean!) */}
                {isExpanded && clause.original_snippet && (
                  <p className="mt-2.5 mb-0 rounded-lg border border-subtle bg-elevated p-2.5 text-xs leading-relaxed text-ink-secondary">
                    &quot;{clause.original_snippet}&quot;
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-subtle pt-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedIndex(isExpanded ? null : idx);
                    }}
                    className="text-[11px] font-semibold text-ink-muted hover:text-ink"
                  >
                    {isExpanded ? 'Hide fine print ▲' : 'Show fine print ▼'}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onFightBack(clause);
                    }}
                    className="rounded-md bg-elevated px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-hover"
                  >
                    ✉️ Write Email
                  </button>
                </div>
              </SpotlightCard>
            );
          })
        )}
      </div>

      <footer className="border-t border-subtle px-5 py-2.5 text-[11px] text-ink-muted">
        Plain-English AI summary for fast reading — not formal legal advice.
      </footer>
    </aside>
  );
}
