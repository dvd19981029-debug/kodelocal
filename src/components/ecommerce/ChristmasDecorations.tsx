'use client';

import React, { useEffect, useRef } from 'react';
import { isChristmasThemeActive } from '@/lib/christmasTheme';
import { isHalloweenSeasonActive } from '@/lib/halloweenPromo';

interface Flake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  windBias: number;
  alpha: number;
  layer: 0 | 1 | 2; // 0 = fondo lejano, 1 = plano medio, 2 = primer plano bokeh
}

function createSnowSprite(layer: 0 | 1 | 2): HTMLCanvasElement {
  const size = layer === 2 ? 32 : layer === 1 ? 20 : 12;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);

  if (layer === 2) {
    // Primer plano: desenfoque bokeh suave tipo lente de cámara
    g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.35, 'rgba(244, 248, 255, 0.62)');
    g.addColorStop(0.68, 'rgba(176, 194, 218, 0.24)');
    g.addColorStop(1, 'rgba(176, 194, 218, 0)');
  } else if (layer === 1) {
    // Plano medio: copo suave con ligero contraste perlado visible en fondos claros y oscuros
    g.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    g.addColorStop(0.42, 'rgba(232, 240, 252, 0.78)');
    g.addColorStop(0.75, 'rgba(156, 176, 206, 0.34)');
    g.addColorStop(1, 'rgba(156, 176, 206, 0)');
  } else {
    // Fondo lejano: micropartículas nítidas y sutiles
    g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    g.addColorStop(0.5, 'rgba(218, 230, 246, 0.65)');
    g.addColorStop(0.85, 'rgba(148, 168, 198, 0.28)');
    g.addColorStop(1, 'rgba(148, 168, 198, 0)');
  }

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  return off;
}

export function ChristmasHeaderGarland() {
  if (isHalloweenSeasonActive() || !isChristmasThemeActive()) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#c9a24b]/65 to-transparent"
    />
  );
}

export default function ChristmasDecorations() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const active = !isHalloweenSeasonActive() && isChristmasThemeActive();

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    const sprites: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement] = [
      createSnowSprite(0),
      createSnowSprite(1),
      createSnowSprite(2),
    ];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const makeFlake = (randomY: boolean): Flake => {
      const roll = Math.random();
      const layer: 0 | 1 | 2 = roll < 0.48 ? 0 : roll < 0.88 ? 1 : 2;

      if (layer === 0) {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -12,
          radius: 1.4 + Math.random() * 1.4,
          speedY: 16 + Math.random() * 14,
          driftAmp: 6 + Math.random() * 10,
          driftFreq: 0.35 + Math.random() * 0.35,
          phase: Math.random() * Math.PI * 2,
          windBias: 3 + Math.random() * 5,
          alpha: 0.42 + Math.random() * 0.28,
          layer,
        };
      }
      if (layer === 1) {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -18,
          radius: 2.6 + Math.random() * 2.1,
          speedY: 28 + Math.random() * 20,
          driftAmp: 12 + Math.random() * 16,
          driftFreq: 0.45 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2,
          windBias: 6 + Math.random() * 8,
          alpha: 0.62 + Math.random() * 0.28,
          layer,
        };
      }
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -28,
        radius: 5.2 + Math.random() * 3.4,
        speedY: 42 + Math.random() * 26,
        driftAmp: 18 + Math.random() * 22,
        driftFreq: 0.5 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        windBias: 9 + Math.random() * 10,
        alpha: 0.48 + Math.random() * 0.28,
        layer,
      };
    };

    const targetCount = width < 640 ? 44 : width < 1024 ? 64 : 84;
    const flakes: Flake[] = Array.from({ length: targetCount }, () => makeFlake(true));

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Brisa ambiental muy suave que cambia lentamente
      const globalGust = Math.sin(elapsed * 0.22) * 8 + Math.sin(elapsed * 0.07) * 5;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dt;
        const sway = Math.cos(elapsed * f.driftFreq + f.phase) * f.driftAmp;
        f.x += (f.windBias + globalGust * (f.layer * 0.35 + 0.3) + sway) * dt;

        if (f.y - f.radius > height + 10) {
          flakes[i] = makeFlake(false);
          continue;
        }
        if (f.x - f.radius > width + 20) {
          f.x = -f.radius - 10;
        } else if (f.x + f.radius < -20) {
          f.x = width + f.radius + 10;
        }

        const drawSize = f.radius * 2.8;
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(sprites[f.layer], f.x - drawSize / 2, f.y - drawSize / 2, drawSize, drawSize);
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[35] select-none"
    />
  );
}
