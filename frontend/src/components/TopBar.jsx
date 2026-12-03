import React, { useState } from 'react';
import ShinyText from './ShinyText.jsx';

export default function TopBar({
  apiKey,
  onApiKeyChange,
  hasServerKey,
  isScanning,
  theme,
  onToggleTheme,
  showSettings,
  onToggleSettings
}) {
  const [revealKey, setRevealKey] = useState(false);
  const hasActiveKey = Boolean(apiKey.trim() || hasServerKey);

  let dotClass = 'bg-trap-amber';
  let statusText = 'Demo Ready';
  if (isScanning) {
    dotClass = 'bg-trap-red animate-pulse';
    statusText = 'Scanning...';
  } else if (hasActiveKey) {
    dotClass = 'bg-trap-green';
    statusText = 'AI Ready';
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle bg-panel px-5 py-3">
        <div className="flex items-center gap-3">
          <div
            className="grid size-9 place-items-center rounded-xl bg-trap-red-soft text-lg"
            aria-hidden="true"
          >
            🛡️
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="m-0 text-base font-bold tracking-tight text-ink">
                FinePrint BS-Detector
              </h1>
              <span className="hidden rounded-full bg-elevated px-2 py-0.5 text-[10px] font-semibold text-ink-secondary sm:inline-block">
                3-Second Contract Check
              </span>
            </div>
            <p className="m-0 text-xs">
              <ShinyText
                text="Skip the 15-page legalese. Spot traps & get an opt-out email in one click."
                speed={5}
              />
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center gap-2 rounded-full border border-subtle bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-secondary"
            role="status"
            aria-live="polite"
          >
            <span className={`size-2 rounded-full ${dotClass}`} />
            <span>{statusText}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:bg-hover"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>

          <button
            type="button"
            aria-expanded={showSettings}
            onClick={onToggleSettings}
            className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3 py-1.5 text-xs font-semibold text-ink hover:bg-hover"
          >
            ⚙️ Key
          </button>
        </div>
      </header>

      {showSettings && (
        <div className="border-b border-subtle bg-elevated px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="apiKeyInput" className="text-xs font-medium text-ink-secondary">
              Personal Gemini API Key (used if server is busy or{' '}
              <code className="rounded bg-panel px-1.5 py-0.5 text-[11px] text-ink">.env</code> is
              empty):
            </label>
            <div className="flex items-center rounded-lg border border-strong bg-panel px-2.5 py-1 focus-within:border-blue-500">
              <input
                id="apiKeyInput"
                type={revealKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => onApiKeyChange(e.target.value)}
                placeholder={
                  hasServerKey
                    ? 'Using .env key (paste here to override)'
                    : 'Paste Gemini API key (AIza...)'
                }
                autoComplete="off"
                spellCheck={false}
                className="w-60 bg-transparent text-xs text-ink placeholder-ink-muted outline-none"
              />
              <button
                type="button"
                onClick={() => setRevealKey((prev) => !prev)}
                aria-label="Show or hide API key"
                className="rounded px-2 py-0.5 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink"
              >
                {revealKey ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
