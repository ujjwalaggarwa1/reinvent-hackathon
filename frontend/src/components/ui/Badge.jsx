import React from 'react';
import { cn } from '../../lib/utils.js';

const BADGE_VARIANTS = {
  default: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  critical: 'bg-[var(--accent-red-soft)] text-[var(--accent-red)] border-transparent',
  warning: 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border-transparent',
  success: 'bg-[var(--accent-green-soft)] text-[var(--accent-green)] border-transparent'
};

export function Badge({ className, variant = 'default', children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.default,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
