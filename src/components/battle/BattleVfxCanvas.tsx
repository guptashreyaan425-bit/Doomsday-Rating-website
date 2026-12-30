import { useEffect, useRef } from 'react';
import type { VfxKind } from './battleTypes';

export interface VfxBurstRequest {
  id: number;
  kind: VfxKind;
  xPct: number; // 0..100
  yPct: number; // 0..100
  fromXPct?: number;
  color?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

interface ActiveEffect {
  kind: VfxKind;
  x: number;
  y: number;
  fromX: number;
  elapsed: number;
  duration: number;
  color: string;
}

interface BattleVfxCanvasProps {
  rageMode: boolean;
  burst: VfxBurstRequest | null;
  victoryFaction: 'avengers' | 'doom' | null;
}

/**
 * 60fps HTML5 Canvas layer rendering:
 * - Always-alive floating ash, orange fire embers, blue sparks, and emerald mystic motes
 * - Rage Mode crackling green sky lightning
 * - Signature superhero attack beams, shockwaves, shield arcs, web lines, and explosions
 * - Victory celebration confetti/energy shower
 */
export function BattleVfxCanvas({ rageMode, burst, victoryFaction }: BattleVfxCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rageRef = useRef(rageMode);
  const victoryRef = useRef(victoryFaction);
  const effectsRef = useRef<ActiveEffect[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const lastBurstIdRef = useRef(0);

  rageRef.current = rageMode;
  victoryRef.current = victoryFaction;

  // Spawn requested combat VFX immediately
  useEffect(() => {
    if (!burst || burst.id === lastBurstIdRef.current) return;
    lastBurstIdRef.current = burst.id;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.clientWidth || 960;
    const height = canvas.clientHeight || 480;
    const x = (burst.xPct / 100) * width;
    const y = (burst.yPct / 100) * height;
    const fromX = ((burst.fromXPct ?? (burst.xPct > 50 ? 28 : 72)) / 100) * width;

    const colorMap: Record<VfxKind, string> = {
      spark: burst.color || '#F59E0B',
      repulsor: '#38BDF8',
      lightning: '#7DD3FC',
      shockwave: '#F97316',
      'shield-throw': '#60A5FA',
      'web-strike': '#E0F2FE',
      'mystic-blast': '#22B56B',
      telekinetic: '#4ADE80',
      doomsday: '#22B56B',
      assemble: '#38BDF8',
      'rage-burst': '#22B56B',
      'block-flash': burst.color || '#38BDF8',
    };

    const color = colorMap[burst.kind] || '#F59E0B';
    const duration =
      burst.kind === 'doomsday' || burst.kind === 'assemble' || burst.kind === 'rage-burst'
        ? 780
        : burst.kind === 'spark' || burst.kind === 'block-flash'
          ? 280
          : 460;

    effectsRef.current.push({
      kind: burst.kind,
      x,
      y,
      fromX,
      elapsed: 0,
      duration,
      color,
    });

    const pCount =
      burst.kind === 'doomsday' || burst.kind === 'assemble'
        ? 58
        : burst.kind === 'spark'
          ? 18
          : 34;

    for (let i = 0; i < pCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * (burst.kind === 'doomsday' || burst.kind === 'assemble' ? 9.5 : 6.2);
      particlesRef.current.push({
        x: burst.kind === 'doomsday' || burst.kind === 'assemble' ? (x + fromX) * 0.5 : x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 1.8 + Math.random() * 4.2,
        life: 0,
        maxLife: 24 + Math.floor(Math.random() * 26),
        color:
          i % 3 === 0
            ? '#FFFFFF'
            : i % 3 === 1
              ? color
              : burst.kind === 'repulsor' || burst.kind === 'shockwave'
                ? '#FB923C'
                : color,
        gravity: burst.kind === 'shockwave' || burst.kind === 'spark' ? 0.18 : 0.04,
      });
    }
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let width = 960;
    let height = 480;
    let rafId = 0;
    let lastTime = performance.now();
    let lightningTimer = 0;
    let activeBolt: { pts: { x: number; y: number }[]; alpha: number } | null = null;
    let isVisible = !document.hidden;

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(300, rect.width);
      height = Math.max(240, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    // Persistent ambient floating battlefield motes
    const ambientCount = width < 640 ? 28 : 50;
    const ambients: Particle[] = Array.from({ length: ambientCount }, () => {
      const isRight = Math.random() > 0.48;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.65,
        vy: -(0.35 + Math.random() * 0.9),
        size: 1.1 + Math.random() * 2.5,
        life: Math.random() * 140,
        maxLife: 120 + Math.random() * 100,
        color: isRight
          ? Math.random() < 0.75
            ? '#22B56B'
            : '#86EFAC'
          : Math.random() < 0.6
            ? '#F97316'
            : '#38BDF8',
        gravity: 0,
      };
    });

    const spawnBolt = (xStart: number, yEnd: number) => {
      const pts = [{ x: xStart, y: 0 }];
      const steps = 8;
      for (let i = 1; i <= steps; i++) {
        pts.push({
          x: xStart + (Math.random() - 0.5) * 65,
          y: (yEnd / steps) * i,
        });
      }
      activeBolt = { pts, alpha: 0.95 };
    };

    const draw = (now: number) => {
      const dt = Math.min(48, Math.max(8, now - lastTime));
      lastTime = now;

      if (isVisible) {
        ctx.clearRect(0, 0, width, height);

        // Ambient floating ash / embers / mystic sparks
        for (let i = 0; i < ambients.length; i++) {
          const a = ambients[i];
          a.life += 1;
          a.x += a.vx + Math.sin(a.life * 0.04 + i) * 0.25;
          a.y += a.vy * (rageRef.current ? 1.55 : 1);
          const ratio = a.life / a.maxLife;
          const alpha = (ratio < 0.2 ? ratio / 0.2 : ratio > 0.75 ? (1 - ratio) / 0.25 : 1) * 0.7;
          ctx.fillStyle = victoryRef.current
            ? victoryRef.current === 'doom'
              ? `rgba(34,181,107,${alpha.toFixed(3)})`
              : `rgba(251,146,60,${alpha.toFixed(3)})`
            : a.color;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
          ctx.fill();

          if (a.y < -12 || a.life >= a.maxLife) {
            a.x = Math.random() * width;
            a.y = height + 8;
            a.life = 0;
          }
        }
        ctx.globalAlpha = 1;

        // Ambient green lightning in Doctor Doom Rage Mode
        if (rageRef.current) {
          lightningTimer += dt;
          if (lightningTimer > 950 + Math.random() * 1400) {
            lightningTimer = 0;
            spawnBolt(width * (0.58 + Math.random() * 0.35), height * 0.85);
          }
        }

        if (activeBolt && activeBolt.alpha > 0.02) {
          ctx.save();
          ctx.strokeStyle = `rgba(34, 181, 107, ${(activeBolt.alpha * 0.55).toFixed(3)})`;
          ctx.lineWidth = 10;
          ctx.beginPath();
          activeBolt.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();

          ctx.strokeStyle = `rgba(220, 252, 231, ${activeBolt.alpha.toFixed(3)})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
          activeBolt.alpha *= 0.86;
        }

        // Active superhero attack VFX
        const nextEffects: ActiveEffect[] = [];
        for (const eff of effectsRef.current) {
          eff.elapsed += dt;
          const t = eff.elapsed / eff.duration;
          if (t >= 1) continue;

          const inv = 1 - t;
          ctx.save();

          if (eff.kind === 'repulsor' || eff.kind === 'mystic-blast') {
            const beamEnd = eff.fromX + (eff.x - eff.fromX) * Math.min(1, t * 2.2);
            const grad = ctx.createLinearGradient(eff.fromX, eff.y, beamEnd, eff.y);
            grad.addColorStop(0, eff.color);
            grad.addColorStop(1, '#FFFFFF');
            ctx.strokeStyle = eff.color;
            ctx.globalAlpha = inv * 0.65;
            ctx.lineWidth = 24 * inv + 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(eff.fromX, eff.y);
            ctx.lineTo(beamEnd, eff.y);
            ctx.stroke();

            ctx.strokeStyle = grad;
            ctx.globalAlpha = inv;
            ctx.lineWidth = 7 * inv + 2;
            ctx.beginPath();
            ctx.moveTo(eff.fromX, eff.y);
            ctx.lineTo(beamEnd, eff.y);
            ctx.stroke();

            // Impact orb
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(beamEnd, eff.y, 18 * inv + 6, 0, Math.PI * 2);
            ctx.fill();
          } else if (eff.kind === 'lightning') {
            ctx.strokeStyle = `rgba(56,189,248,${(inv * 0.7).toFixed(3)})`;
            ctx.lineWidth = 18 * inv;
            ctx.beginPath();
            ctx.moveTo(eff.x, 0);
            for (let i = 1; i <= 7; i++) {
              ctx.lineTo(eff.x + (Math.random() - 0.5) * 48, (eff.y / 7) * i);
            }
            ctx.stroke();
            ctx.strokeStyle = `rgba(255,255,255,${inv.toFixed(3)})`;
            ctx.lineWidth = 4 * inv;
            ctx.stroke();
          } else if (eff.kind === 'shockwave' || eff.kind === 'telekinetic' || eff.kind === 'block-flash') {
            const radius = (eff.kind === 'block-flash' ? 85 : 190) * t + 18;
            ctx.strokeStyle = eff.color;
            ctx.globalAlpha = inv;
            ctx.lineWidth = (eff.kind === 'block-flash' ? 6 : 12) * inv + 2;
            ctx.beginPath();
            ctx.arc(eff.x, eff.y, radius, 0, Math.PI * 2);
            ctx.stroke();
          } else if (eff.kind === 'shield-throw') {
            const sx = eff.fromX + (eff.x - eff.fromX) * Math.sin(t * Math.PI);
            ctx.translate(sx, eff.y);
            ctx.rotate(t * Math.PI * 8);
            ctx.fillStyle = '#DC2626';
            ctx.beginPath();
            ctx.arc(0, 0, 22, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#E2E8F0';
            ctx.beginPath();
            ctx.arc(0, 0, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1D4ED8';
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, Math.PI * 2);
            ctx.fill();
          } else if (eff.kind === 'web-strike') {
            ctx.strokeStyle = `rgba(224,242,254,${inv.toFixed(3)})`;
            ctx.lineWidth = 3;
            for (let w = -1; w <= 1; w++) {
              ctx.beginPath();
              ctx.moveTo(eff.fromX, eff.y + w * 10);
              ctx.lineTo(eff.x, eff.y + w * 22);
              ctx.stroke();
            }
          } else if (eff.kind === 'doomsday' || eff.kind === 'assemble' || eff.kind === 'rage-burst') {
            const maxR = Math.max(width, height) * 0.9;
            const r = maxR * t;
            const grad = ctx.createRadialGradient(eff.x, eff.y, 0, eff.x, eff.y, r + 1);
            grad.addColorStop(0, `rgba(255,255,255,${(inv * 0.85).toFixed(3)})`);
            grad.addColorStop(0.35, eff.kind === 'assemble' ? `rgba(56,189,248,${(inv * 0.6).toFixed(3)})` : `rgba(34,181,107,${(inv * 0.68).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, width, height);

            ctx.strokeStyle = eff.color;
            ctx.globalAlpha = inv;
            ctx.lineWidth = 10 * inv + 2;
            ctx.beginPath();
            ctx.arc(eff.x, eff.y, r * 0.55, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.restore();
          nextEffects.push(eff);
        }
        effectsRef.current = nextEffects;

        // Combat explosion particles
        const nextParticles: Particle[] = [];
        for (const p of particlesRef.current) {
          p.life += 1;
          if (p.life >= p.maxLife) continue;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= 0.96;
          const alpha = 1 - p.life / p.maxLife;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
          ctx.fill();
          nextParticles.push(p);
        }
        particlesRef.current = nextParticles;
        ctx.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      isVisible = !document.hidden;
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

    rafId = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-20"
    />
  );
}
