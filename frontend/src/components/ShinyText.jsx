import React from 'react';
import { cn } from '../lib/utils.js';

export default function ShinyText({ text, disabled = false, speed = 4, className = '' }) {
  return (
    <span
      className={cn(
        'inline-block bg-clip-text',
        disabled ? '' : 'motion-safe:animate-[shiny-sweep_linear_infinite]',
        className
      )}
      style={{
        backgroundImage:
          'linear-gradient(120deg, var(--text-secondary) 35%, var(--text-primary) 50%, var(--text-secondary) 65%)',
        backgroundSize: '200% 100%',
        WebkitBackgroundClip: 'text',
        color: 'transparent',
        animationDuration: `${speed}s`
      }}
    >
      {text}
    </span>
  );
}
