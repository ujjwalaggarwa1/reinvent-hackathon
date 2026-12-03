import React, { useRef, useState } from 'react';
import { cn } from '../lib/utils.js';

export default function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(255, 176, 32, 0.14)',
  onClick,
  onMouseEnter,
  onMouseLeave
}) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={(e) => {
        setOpacity(1);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setOpacity(0);
        onMouseLeave?.(e);
      }}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-xl border transition-[border-color,background-color,box-shadow] duration-150',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 75%)`
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
