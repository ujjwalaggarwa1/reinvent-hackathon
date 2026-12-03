import React from 'react';
import SpotlightCard from './SpotlightCard.jsx';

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
  const criticalCount = clauses.filter((c) => c.severity === 'critical').length;
  const warningCount = clauses.filter((c) => c.severity !== 'critical').length;

  return (
    <aside
      className="flex min-h-0 flex-col bg-panel lg:sticky lg:top-0 lg:h-full lg:overflow-hidden"
      aria-label="What We Found"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-subtle px-5 py-4">
        <div>
          <span className="mb-1 block text-[11px] font-bold tracking-wider text-trap-red">
            {verdict || 'PLAIN-ENGLISH SUMMARY'}
          </span>
          <h2 className="m-0 text-lg leading-snug font-semibold text-ink">{docTitle}</h2>
        </div>

        <div
          className="flex shrink-0 flex-col items-center rounded-lg border border-strong bg-page px-3.5 py-1.5"
          title="How sketchy this contract is (0 = safe, 100 = very sketchy)"
        >
          <span className="text-[10px] font-bold tracking-wider text-ink-muted">RISK SCORE</span>
          <span className="text-2xl leading-tight font-bold text-trap-red">
            {typeof bsScore === 'number' ? bsScore : '--'}
          </span>
        </div>
      </div>

      {/* Summary Action Bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-subtle bg-elevated px-5 py-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-trap-red">
          <span className="h-2 w-2 rounded-full bg-trap-red" />
          <span>{criticalCount}</span> Big Traps
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-trap-amber">
          <span className="h-2 w-2 rounded-full bg-trap-amber" />
          <span>{warningCount}</span> Watch Outs
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onExportPng}
            title="Save image with highlights"
            className="rounded-lg border border-strong bg-panel px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-hover"
          >
            💾 Save Image
          </button>
          <button
            type="button"
            onClick={() => onFightBack(null)}
            title="Write an email to push back on these traps"
            className="rounded-lg bg-trap-red px-2.5 py-1 text-[11px] font-semibold text-white transition hover:opacity-90"
          >
            ✉️ Help Me Say No
          </button>
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg px-2 py-1 text-[11px] font-semibold text-ink-secondary transition hover:bg-hover hover:text-ink"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Trap Cards */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 py-4" role="list">
        {clauses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-subtle px-4 py-8 text-center text-sm text-ink-secondary">
            No traps checked yet. Pick an example, upload a photo, or click &quot;Check for
            Traps&quot;.
          </div>
        ) : (
          clauses.map((clause, idx) => {
            const isCritical = clause.severity === 'critical';
            const isActive = idx === activeClauseIndex;
            const badgeLabel = isCritical ? '🚨 BIG TRAP' : '⚠️ WATCH OUT';

            return (
              <SpotlightCard
                key={`${clause.category}-${idx}`}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                tabIndex={0}
                role="listitem"
                spotlightColor={
                  isCritical ? 'rgba(255, 59, 48, 0.14)' : 'rgba(255, 176, 32, 0.14)'
                }
                onClick={() => onSelectClause(idx, false)}
                onMouseEnter={() => onSelectClause(idx, false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectClause(idx, false);
                  }
                }}
                className={`cursor-pointer rounded-lg border border-l-4 bg-page p-4 hover:translate-x-0.5 hover:bg-elevated ${
                  isCritical ? 'border-l-trap-red' : 'border-l-trap-amber'
                } ${
                  isActive
                    ? isCritical
                      ? 'border-trap-red ring-1 ring-trap-red'
                      : 'border-trap-amber ring-1 ring-trap-amber'
                    : 'border-subtle'
                }`}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                      isCritical
                        ? 'bg-trap-red-soft text-trap-red'
                        : 'bg-trap-amber-soft text-trap-amber'
                    }`}
                  >
                    #{idx + 1} {badgeLabel}: {clause.category || 'TRAP'}
                  </span>
                  <span className="text-xs font-semibold text-ink-secondary">
                    {clause.financial_risk || ''}
                  </span>
                </div>

                <p className="mb-2 text-[15px] leading-relaxed font-semibold text-ink">
                  {clause.street_translation}
                </p>

                <p className="m-0 border-t border-subtle pt-2 text-xs leading-relaxed text-ink-secondary">
                  <strong>Fine print:</strong> &quot;{clause.original_snippet}&quot;
                </p>

                {clause.counter_move && (
                  <p className="mt-2 mb-0 text-xs leading-relaxed text-trap-green">
                    <strong>What to do:</strong> {clause.counter_move}
                  </p>
                )}

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-ink-muted">Click to highlight on page</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onFightBack(clause);
                    }}
                    className="rounded px-2 py-1 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink"
                  >
                    ✉️ Write Email for This
                  </button>
                </div>
              </SpotlightCard>
            );
          })
        )}
      </div>

      <footer className="border-t border-subtle px-5 py-3 text-xs text-ink-muted">
        <p className="m-0 leading-relaxed">
          <strong>Note:</strong> This tool translates confusing fine print into everyday English so
          you don&apos;t get tricked. It is not formal legal advice.
        </p>
      </footer>
    </aside>
  );
}
