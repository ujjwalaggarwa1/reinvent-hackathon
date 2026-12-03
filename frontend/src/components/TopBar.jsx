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

  let dotClass = 'bg-trap-amber shadow-[0_0_8px_var(--accent-amber)]';
  let statusText = 'Example Mode Ready';
  if (isScanning) {
    dotClass = 'bg-trap-red animate-pulse shadow-[0_0_10px_var(--accent-red)]';
    statusText = hasActiveKey ? 'Checking document...' : 'Checking example...';
  } else if (hasActiveKey) {
    dotClass = 'bg-trap-green shadow-[0_0_8px_var(--accent-green)]';
    statusText = 'AI Scanner Ready';
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle bg-panel px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 place-items-center rounded-lg border border-trap-red/40 bg-trap-red-soft text-xl"
            aria-hidden="true"
          >
            🔍
          </div>
          <div>
            <h1 className="m-0 text-lg font-bold tracking-tight text-ink">
              FinePrint BS-Detector
            </h1>
            <p className="m-0 text-xs">
              <ShinyText
                text="Point your camera or drop a contract. We highlight the sneaky traps in plain English."
                speed={5}
              />
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex items-center gap-2 rounded-lg border border-subtle bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-secondary"
            role="status"
            aria-live="polite"
          >
            <span className={`h-2 w-2 rounded-full ${dotClass}`} />
            <span>{statusText}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-lg border border-strong bg-elevated px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-hover"
            title="Switch between Light and Dark theme"
          >
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>

          <button
            type="button"
            aria-expanded={showSettings}
            onClick={onToggleSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-strong bg-elevated px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-hover"
          >
            ⚙️ API Key
          </button>
        </div>
      </header>

      {showSettings && (
        <div className="border-b border-subtle bg-elevated px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="apiKeyInput" className="text-xs text-ink-secondary">
              Use your own free Gemini API key (overrides server if busy or not set in{' '}
              <code className="rounded bg-page px-1.5 py-0.5 text-[11px] text-ink">.env</code>):
            </label>
            <div className="flex items-center rounded-lg border border-strong bg-page px-2.5 py-1 focus-within:border-blue-500">
              <input
                id="apiKeyInput"
                type={revealKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => onApiKeyChange(e.target.value)}
                placeholder={
                  hasServerKey
                    ? 'Using GEMINI_API_KEY from .env (override optional)'
                    : 'Paste your Gemini API key here...'
                }
                autoComplete="off"
                spellCheck={false}
                className="w-64 bg-transparent text-xs text-ink placeholder-ink-muted outline-none"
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
