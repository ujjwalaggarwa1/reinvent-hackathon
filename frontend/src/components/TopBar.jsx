import React, { useState } from 'react';
import { Button } from './ui/Button.jsx';
import { Badge } from './ui/Badge.jsx';
import { Alert } from './ui/Alert.jsx';
import ShinyText from './ShinyText.jsx';
import {
  ShieldAlertIcon,
  SunIcon,
  MoonIcon,
  KeyIcon,
  CheckIcon,
  AlertTriangleIcon
} from './Icons.jsx';

export default function TopBar({
  theme,
  onToggleTheme,
  hasServerKey,
  userApiKey,
  onSaveApiKey,
  keyDrawerOpen,
  onToggleKeyDrawer,
  keyDrawerNotice
}) {
  const [draftKey, setDraftKey] = useState(userApiKey || '');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const isLiveReady = Boolean(userApiKey || hasServerKey);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-red)]/25 bg-[var(--accent-red-soft)] text-[var(--accent-red)]">
            <ShieldAlertIcon className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="truncate font-['Space_Grotesk'] text-base font-bold tracking-tight sm:text-lg">
                ClauseLens
              </span>
              <Badge variant={isLiveReady ? 'success' : 'warning'} className="hidden sm:inline-flex">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    isLiveReady ? 'bg-[var(--accent-green)]' : 'bg-[var(--accent-amber)]'
                  }`}
                />
                {userApiKey ? 'Personal Key Active' : hasServerKey ? 'AI Scanner Ready' : 'Example Mode'}
              </Badge>
            </div>
            <ShinyText
              text="Predatory clause scanner"
              className="block truncate text-xs font-medium"
              speed={5}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleKeyDrawer}
            aria-expanded={keyDrawerOpen}
            aria-controls="api-key-drawer"
          >
            <KeyIcon data-icon="inline-start" />
            <span>API Key</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <>
                <SunIcon data-icon="inline-start" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <MoonIcon data-icon="inline-start" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {keyDrawerOpen ? (
        <div
          id="api-key-drawer"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
        >
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3.5 sm:px-6">
            {keyDrawerNotice ? (
              <Alert variant="warning">
                <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                <span className="text-xs sm:text-sm">{keyDrawerNotice}</span>
              </Alert>
            ) : null}

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-end"
            >
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="gemini-api-key-input"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Personal Gemini API Key (optional fallback — stored locally in your browser)
                </label>
                <input
                  id="gemini-api-key-input"
                  name="geminiApiKey"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder="AIzaSy…"
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]"
                />
              </div>

              <div className="flex items-center gap-2">
                <Button type="submit" variant="default" size="sm">
                  {savedFeedback ? (
                    <>
                      <CheckIcon data-icon="inline-start" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <span>Save Key</span>
                  )}
                </Button>
                {userApiKey ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDraftKey('');
                      onSaveApiKey('');
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </header>
  );
}
