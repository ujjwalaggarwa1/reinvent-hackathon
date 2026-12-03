import React, { useState } from 'react';
import { Dialog } from './ui/Dialog.jsx';
import { Button } from './ui/Button.jsx';
import LatticeLoader from './LatticeLoader.jsx';
import { CopyIcon, CheckIcon, MailIcon, ScanIcon } from './Icons.jsx';

export function PasteTextModal({ open, onClose, onSubmitText }) {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onSubmitText(cleaned);
    setText('');
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Paste Contract or Terms Text"
      description="We render your text onto a document sheet and scan it for predatory traps."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label htmlFor="paste-contract-text" className="sr-only">
            Contract or Terms of Service text
          </label>
          <textarea
            id="paste-contract-text"
            rows={9}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste Terms of Service, lease, or gym contract text here…"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]"
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="default" size="sm" disabled={!text.trim()}>
            <ScanIcon data-icon="inline-start" />
            <span>Scan Text</span>
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function FightBackModal({ open, onClose, emailText, onChangeEmail, emailStatus }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(emailText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    'Notice of Contract Redline & Opt-Out'
  )}&body=${encodeURIComponent(emailText || '')}`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Push Back & Opt-Out Email"
      description="Review or edit this draft before sending it to legal or customer support."
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col gap-3">
        {emailStatus !== 'idle' ? (
          <LatticeLoader
            status={emailStatus}
            label="Writing email…"
            doneLabel="Draft ready"
            errorLabel="Used offline template"
          />
        ) : null}

        <label htmlFor="fight-back-email-body" className="sr-only">
          Opt-out email draft
        </label>
        <textarea
          id="fight-back-email-body"
          rows={12}
          value={emailText}
          onChange={(e) => onChangeEmail(e.target.value)}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]"
        />

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy} disabled={!emailText}>
            {copied ? (
              <>
                <CheckIcon data-icon="inline-start" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <CopyIcon data-icon="inline-start" />
                <span>Copy Email</span>
              </>
            )}
          </Button>
          <a
            href={mailtoHref}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3 text-xs font-medium text-[var(--btn-primary-text)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]"
          >
            <MailIcon data-icon="inline-start" />
            <span>Open Mail App</span>
          </a>
        </div>
      </div>
    </Dialog>
  );
}
