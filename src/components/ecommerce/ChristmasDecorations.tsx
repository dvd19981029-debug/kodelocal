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
  kind: 'flake' | 'gold';
  desktopOnly?: boolean;
}

const PARTICLES: SnowParticle[] = [
  { id: 1, left: '4%', size: 12, duration: 15, delay: -2, opacity: 0.42, sway: 18, kind: 'flake' },
  { id: 2, left: '11%', size: 6, duration: 18, delay: -9, opacity: 0.38, sway: -14, kind: 'gold', desktopOnly: true },
  { id: 3, left: '18%', size: 14, duration: 17, delay: -5, opacity: 0.36, sway: 20, kind: 'flake' },
  { id: 4, left: '25%', size: 7, duration: 14, delay: -11, opacity: 0.44, sway: -16, kind: 'gold' },
  { id: 5, left: '33%', size: 11, duration: 19, delay: -3, opacity: 0.34, sway: 14, kind: 'flake', desktopOnly: true },
  { id: 6, left: '41%', size: 13, duration: 16, delay: -12, opacity: 0.38, sway: -18, kind: 'flake' },
  { id: 7, left: '49%', size: 6, duration: 20, delay: -6, opacity: 0.36, sway: 12, kind: 'gold', desktopOnly: true },
  { id: 8, left: '56%', size: 12, duration: 15, delay: -14, opacity: 0.4, sway: -15, kind: 'flake' },
  { id: 9, left: '64%', size: 7, duration: 18, delay: -4, opacity: 0.42, sway: 16, kind: 'gold', desktopOnly: true },
  { id: 10, left: '72%', size: 14, duration: 16, delay: -10, opacity: 0.36, sway: -20, kind: 'flake' },
  { id: 11, left: '79%', size: 11, duration: 19, delay: -1, opacity: 0.38, sway: 14, kind: 'flake', desktopOnly: true },
  { id: 12, left: '86%', size: 7, duration: 15, delay: -8, opacity: 0.44, sway: -12, kind: 'gold' },
  { id: 13, left: '93%', size: 13, duration: 17, delay: -13, opacity: 0.4, sway: 16, kind: 'flake' },
  { id: 14, left: '29%', size: 10, duration: 21, delay: -16, opacity: 0.3, sway: -12, kind: 'flake', desktopOnly: true },
  { id: 15, left: '68%', size: 10, duration: 20, delay: -7, opacity: 0.32, sway: 15, kind: 'flake', desktopOnly: true },
];

export function ChristmasHeaderGarland() {
  if (!isChristmasThemeActive()) return null;

  const bulbs = [
    { x: 55, y: 12, color: '#fbbf24', glow: '#f59e0b', delay: '0s' },
    { x: 145, y: 16, color: '#dc2626', glow: '#ef4444', delay: '0.6s' },
    { x: 235, y: 11, color: '#fef08a', glow: '#facc15', delay: '1.2s' },
    { x: 325, y: 16, color: '#16a34a', glow: '#22c55e', delay: '0.3s' },
    { x: 415, y: 12, color: '#fbbf24', glow: '#f59e0b', delay: '0.9s' },
    { x: 505, y: 16, color: '#dc2626', glow: '#ef4444', delay: '1.5s' },
    { x: 595, y: 11, color: '#fef08a', glow: '#facc15', delay: '0.4s' },
    { x: 685, y: 16, color: '#16a34a', glow: '#22c55e', delay: '1.1s' },
    { x: 775, y: 12, color: '#fbbf24', glow: '#f59e0b', delay: '0.7s' },
    { x: 865, y: 16, color: '#dc2626', glow: '#ef4444', delay: '1.4s' },
    { x: 955, y: 11, color: '#fef08a', glow: '#facc15', delay: '0.2s' },
    { x: 1045, y: 16, color: '#16a34a', glow: '#22c55e', delay: '0.8s' },
    { x: 1135, y: 12, color: '#fbbf24', glow: '#f59e0b', delay: '1.3s' },
  ];

  return (
    <>
      {/* Guirnalda sutil de luces cálidas en el borde superior del header */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-5 overflow-hidden z-10"
      >
        <svg
          viewBox="0 0 1200 24"
          preserveAspectRatio="none"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0 3 Q 75 17 150 6 Q 225 17 300 6 Q 375 17 450 6 Q 525 17 600 6 Q 675 17 750 6 Q 825 17 900 6 Q 975 17 1050 6 Q 1125 17 1200 3"
            stroke="#166534"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
          {bulbs.map((b, idx) => (
            <g key={idx}>
              <circle
                cx={b.x}
                cy={b.y}
                r="5.5"
                fill={b.glow}
                className="xmas-bulb-glow"
                style={{ animationDelay: b.delay }}
              />
              <circle
                cx={b.x}
                cy={b.y}
                r="2.4"
                fill={b.color}
                className="xmas-bulb-core"
                style={{ animationDelay: b.delay }}
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Línea dorada/navideña sutil en el borde inferior del header */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#7f1d1d]/65 via-[#d4af37]/80 to-[#14532d]/65"
      />

      <style jsx>{`
        .xmas-bulb-glow {
          opacity: 0.22;
          animation: xmasTwinkleGlow 2.8s ease-in-out infinite;
        }
        .xmas-bulb-core {
          opacity: 0.85;
          animation: xmasTwinkleCore 2.8s ease-in-out infinite;
        }
        @keyframes xmasTwinkleGlow {
          0%, 100% {
            opacity: 0.14;
          }
          50% {
            opacity: 0.42;
          }
        }
        @keyframes xmasTwinkleCore {
          0%, 100% {
            opacity: 0.65;
          }
          50% {
            opacity: 1;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .xmas-bulb-glow,
          .xmas-bulb-core {
            animation: none;
          }
        }
      `}</style>
    </>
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
          {p.kind === 'flake' ? (
            <svg
              width={p.size}
              height={p.size}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-sky-300/90 drop-shadow-[0_0_3px_rgba(148,163,184,0.35)]"
            >
              <path
                d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            </svg>
          ) : (
            <span
              className="block rounded-full bg-amber-300/85 shadow-[0_0_6px_rgba(245,158,11,0.55)]"
              style={{ width: p.size, height: p.size }}
            />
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
            transform: translate3d(var(--sway), 50vh, 0) rotate(180deg);
          }
          100% {
            transform: translate3d(0, 105vh, 0) rotate(360deg);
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
