import React from 'react';

export default function ShinyText({ text, disabled = false, speed = 4, className = '' }) {
  return (
    <span
      className={`inline-block bg-clip-text ${
        disabled ? '' : 'animate-[shiny-sweep_var(--shiny-speed)_linear_infinite]'
      } ${className}`}
      style={{
        '--shiny-speed': `${speed}s`,
        backgroundImage:
          'linear-gradient(120deg, var(--text-secondary) 35%, var(--text-primary) 50%, var(--text-secondary) 65%)',
        backgroundSize: '220% 100%',
        WebkitBackgroundClip: 'text',
        color: 'transparent'
      }}
    >
      {text}
    </span>
  );
}
