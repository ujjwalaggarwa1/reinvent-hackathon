import React from 'react';
import { cn } from '../../lib/utils.js';

const VARIANT_CLASSES = {
  default:
    'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] border-transparent hover:opacity-90 shadow-xs',
  outline:
    'bg-[var(--bg-panel)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)]',
  secondary:
    'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]',
  destructive:
    'bg-[var(--accent-red)] text-white border-transparent hover:opacity-90',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
};

const SIZE_CLASSES = {
  sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg',
  md: 'h-9 px-3.5 text-sm gap-2 rounded-lg',
  lg: 'h-10 px-4 text-sm gap-2 rounded-xl',
  icon: 'size-9 rounded-lg justify-center'
};

export const Button = React.forwardRef(function Button(
  { className, variant = 'outline', size = 'md', type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-medium border whitespace-nowrap select-none cursor-pointer',
        'transition-[background-color,border-color,color,opacity,transform] duration-150 active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-page)]',
        'disabled:opacity-45 disabled:pointer-events-none touch-manipulation',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.outline,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    />
  );
});
