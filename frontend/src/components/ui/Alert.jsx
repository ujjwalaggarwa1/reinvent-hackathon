import React from 'react';
import { cn } from '../../lib/utils.js';

const ALERT_VARIANTS = {
  default: 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)]',
  destructive: 'bg-[var(--accent-red-soft)] border-[var(--accent-red)]/30 text-[var(--accent-red)]',
  warning: 'bg-[var(--accent-amber-soft)] border-[var(--accent-amber)]/30 text-[var(--accent-amber)]',
  success: 'bg-[var(--accent-green-soft)] border-[var(--accent-green)]/30 text-[var(--accent-green)]'
};

export function Alert({ className, variant = 'default', children, ...props }) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm',
        ALERT_VARIANTS[variant] || ALERT_VARIANTS.default,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Separator({ className, orientation = 'horizontal' }) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        'shrink-0 bg-[var(--border-subtle)]',
        orientation === 'horizontal' ? 'h-px w-full' : 'w-px h-full',
        className
      )}
    />
  );
}
