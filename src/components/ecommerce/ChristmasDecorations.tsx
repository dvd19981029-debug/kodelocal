'use client';

import React from 'react';
import { isChristmasThemeActive } from '@/lib/christmasTheme';

interface SnowParticle {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  sway: number;
  kind: 'star' | 'frost';
  desktopOnly?: boolean;
}

const PARTICLES: SnowParticle[] = [
  { id: 1, left: '6%', size: 9, duration: 18, delay: -2, opacity: 0.32, sway: 12, kind: 'star' },
  { id: 2, left: '14%', size: 10, duration: 22, delay: -11, opacity: 0.28, sway: -10, kind: 'frost', desktopOnly: true },
  { id: 3, left: '23%', size: 8, duration: 19, delay: -6, opacity: 0.3, sway: 14, kind: 'star' },
  { id: 4, left: '34%', size: 11, duration: 23, delay: -15, opacity: 0.25, sway: -12, kind: 'frost', desktopOnly: true },
  { id: 5, left: '46%', size: 8, duration: 20, delay: -4, opacity: 0.28, sway: 10, kind: 'star', desktopOnly: true },
  { id: 6, left: '58%', size: 10, duration: 21, delay: -13, opacity: 0.26, sway: -12, kind: 'frost' },
  { id: 7, left: '69%', size: 9, duration: 18, delay: -8, opacity: 0.32, sway: 14, kind: 'star', desktopOnly: true },
  { id: 8, left: '79%', size: 10, duration: 22, delay: -3, opacity: 0.26, sway: -10, kind: 'frost' },
  { id: 9, left: '89%', size: 9, duration: 19, delay: -10, opacity: 0.32, sway: 12, kind: 'star' },
  { id: 10, left: '95%', size: 8, duration: 24, delay: -17, opacity: 0.24, sway: -8, kind: 'frost', desktopOnly: true },
];

export function ChristmasHeaderGarland() {
  if (!isChristmasThemeActive()) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#c9a24b]/65 to-transparent"
    />
  );
}

export default function ChristmasDecorations() {
  if (!isChristmasThemeActive()) return null;

  return (
    <div
      aria-hidden="true"
      className="xmas-snow-layer fixed inset-0 pointer-events-none z-[35] overflow-hidden select-none"
    >
      {PARTICLES.map((p) => (
        <span
          key={p.id}
          className={`xmas-particle absolute -top-6 ${p.desktopOnly ? 'hidden sm:block' : 'block'}`}
          style={
            {
              left: p.left,
              opacity: p.opacity,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              '--sway': `${p.sway}px`,
            } as React.CSSProperties
          }
        >
          {p.kind === 'star' ? (
            <svg
              width={p.size}
              height={p.size}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-[#c9a24b]"
            >
              <path
                d="M12 2L13.9 10.1L22 12L13.9 13.9L12 22L10.1 13.9L2 12L10.1 10.1L12 2Z"
                fill="currentColor"
              />
            </svg>
          ) : (
            <svg
              width={p.size}
              height={p.size}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-slate-400/80"
            >
              <path
                d="M12 3V21M3 12H21M5.64 5.64L18.36 18.36M18.36 5.64L5.64 18.36"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
          )}
        </span>
      ))}

      <style jsx>{`
        .xmas-particle {
          will-change: transform;
          animation-name: xmasSnowFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @keyframes xmasSnowFall {
          0% {
            transform: translate3d(0, -5vh, 0) rotate(0deg);
          }
          50% {
            transform: translate3d(var(--sway), 50vh, 0) rotate(90deg);
          }
          100% {
            transform: translate3d(0, 105vh, 0) rotate(180deg);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .xmas-snow-layer {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
