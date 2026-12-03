import React from 'react';
import { Button } from './ui/Button.jsx';
import { Badge } from './ui/Badge.jsx';
import { Alert, Separator } from './ui/Alert.jsx';
import SpotlightCard from './SpotlightCard.jsx';
import {
  MailIcon,
  DownloadIcon,
  AlertTriangleIcon,
  CheckIcon,
  ChevronDownIcon
} from './Icons.jsx';

function getFriendlyVerdict(score) {
  if (score >= 75) return "Don't sign this yet";
  if (score >= 40) return 'Read these catches first';
  if (score > 0) return 'Mostly fair, minor catches';
  return 'Looks mostly fair';
}

function getScoreTone(score) {
  if (score >= 75) return 'text-[var(--accent-red)]';
  if (score >= 40) return 'text-[var(--accent-amber)]';
  return 'text-[var(--accent-green)]';
}

export default function ResultsPanel({
  analysis,
  errorMsg,
  activeClauseIdx,
  onSelectClause,
  onOpenFightBack,
  onSaveAnnotatedImage
}) {
  const clauses = analysis?.clauses || [];
  const score = analysis?.overall_bs_score ?? 0;
  const criticalCount = clauses.filter((c) => c.severity === 'critical').length;
  const warningCount = clauses.filter((c) => c.severity !== 'critical').length;

  return (
    <aside
      aria-label="Analysis Results"
      className="flex flex-col gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]"
    >
      {/* 3-Second Verdict Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-4 shadow-[var(--card-shadow)]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              {analysis ? getFriendlyVerdict(score) : 'Ready to scan'}
            </h2>
            <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
              {analysis?.document_type || 'Select an example or upload a contract'}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <div className={`text-2xl font-bold tabular-nums leading-none ${getScoreTone(score)}`}>
              {analysis ? score : '—'}
              <span className="text-xs font-medium text-[var(--text-muted)]">/100</span>
            </div>
            <span className="mt-1 block text-[11px] font-medium text-[var(--text-muted)]">
              Risk Score
            </span>
          </div>
        </div>

        {analysis ? (
          <>
            <Separator className="my-3" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="critical">
                  {criticalCount} {criticalCount === 1 ? 'Big Trap' : 'Big Traps'}
                </Badge>
                <Badge variant="warning">
                  {warningCount} {warningCount === 1 ? 'Watch Out' : 'Watch Outs'}
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={onSaveAnnotatedImage}>
                  <DownloadIcon data-icon="inline-start" />
                  <span>Save Image</span>
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={onOpenFightBack}
                  disabled={clauses.length === 0}
                >
                  <MailIcon data-icon="inline-start" />
                  <span>Say No</span>
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </div>

      {errorMsg ? (
        <Alert variant="destructive">
          <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
          <span className="text-xs sm:text-sm">{errorMsg}</span>
        </Alert>
      ) : null}

      {/* Scrollable Trap Feed */}
      <div className="custom-scrollbar flex flex-col gap-3 lg:overflow-y-auto lg:pr-1">
        {analysis && clauses.length === 0 ? (
          <Alert variant="success">
            <CheckIcon className="mt-0.5 size-4 shrink-0" />
            <span>No predatory clauses detected in this document.</span>
          </Alert>
        ) : null}

        {clauses.map((clause, idx) => {
          const isCritical = clause.severity === 'critical';
          const isActive = idx === activeClauseIdx;
          const spotlight = isCritical
            ? 'rgba(255, 69, 58, 0.14)'
            : 'rgba(255, 176, 32, 0.14)';

          return (
            <SpotlightCard
              key={`${clause.category}-${idx}`}
              spotlightColor={spotlight}
              onClick={() => onSelectClause(idx)}
              onMouseEnter={() => onSelectClause(idx)}
              className={`cursor-pointer bg-[var(--bg-panel)] p-3.5 shadow-[var(--card-shadow)] ${
                isActive
                  ? isCritical
                    ? 'border-[var(--accent-red)] ring-1 ring-[var(--accent-red)]/35'
                    : 'border-[var(--accent-amber)] ring-1 ring-[var(--accent-amber)]/35'
                  : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
                    #{idx + 1}
                  </span>
                  <Badge variant={isCritical ? 'critical' : 'warning'}>
                    {isCritical ? 'Big Trap' : 'Watch Out'}
                  </Badge>
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {clause.category}
                  </span>
                </div>

                {clause.financial_risk ? (
                  <span className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                    {clause.financial_risk}
                  </span>
                ) : null}
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-primary)]">
                {clause.street_translation}
              </p>

              <div className="mt-2.5 rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">Quick fix: </span>
                {clause.counter_move}
              </div>

              {clause.original_snippet ? (
                <details
                  className="mt-2.5 group"
                  onClick={(e) => e.stopPropagation()}
                >
                  <summary className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer select-none list-none">
                    <ChevronDownIcon className="size-3.5 transition-transform group-open:rotate-180" />
                    <span>Show fine print</span>
                  </summary>
                  <blockquote className="mt-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    “{clause.original_snippet}”
                  </blockquote>
                </details>
              ) : null}
            </SpotlightCard>
          );
        })}
      </div>
    </aside>
  );
}
