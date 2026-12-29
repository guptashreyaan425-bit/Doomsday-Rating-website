import { useEffect, useRef } from 'react';

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

/**
 * Full-viewport cinematic atmosphere layer:
 * - Subtle film grain overlay (inline SVG turbulence, zero external assets)
 * - Drifting storm-blue / emerald / gold ambient ember particles on canvas
 * - Razor-thin top scroll progress ribbon
 */
export function CinematicBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  // Scroll progress ribbon (direct DOM transform for 60fps zero re-renders)
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const el = progressRef.current;
      if (!el) return;
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      el.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Ambient floating embers canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let isRunning = true;

    const palette = [
      'rgba(34, 181, 107,', // emerald
      'rgba(155, 229, 188,', // pale emerald
      'rgba(56, 189, 248,', // storm blue
      'rgba(201, 138, 75,', // warm gold
    ];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = width < 768 ? 22 : 42;
    const createEmber = (randomY: boolean): Ember => {
      const isLeft = Math.random() < 0.38;
      const color = isLeft && Math.random() < 0.45 ? palette[2] : palette[Math.random() < 0.72 ? 0 : Math.random() < 0.5 ? 1 : 3];
      const maxLife = 260 + Math.random() * 280;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 12,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -(0.22 + Math.random() * 0.45),
        size: 1.0 + Math.random() * 2.1,
        alpha: 0.16 + Math.random() * 0.34,
        color,
        life: randomY ? Math.random() * maxLife : 0,
        maxLife,
      };
    };

    const embers: Ember[] = Array.from({ length: count }, () => createEmber(true));

    const draw = () => {
      if (!isRunning) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.life += 1;
        e.x += e.vx + Math.sin(e.life * 0.02 + i) * 0.16;
        e.y += e.vy;

        const lifeRatio = e.life / e.maxLife;
        const fade = lifeRatio < 0.15 ? lifeRatio / 0.15 : lifeRatio > 0.8 ? (1 - lifeRatio) / 0.2 : 1;
        const opacity = Math.max(0, e.alpha * fade);

        ctx.beginPath();
        ctx.fillStyle = `${e.color}${opacity.toFixed(3)})`;
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();

        if (e.life >= e.maxLife || e.y < -16) {
          embers[i] = createEmber(false);
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (document.hidden) {
        isRunning = false;
        if (rafId) window.cancelAnimationFrame(rafId);
      } else {
        isRunning = true;
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      isRunning = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <>
      {/* Top Cinematic Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent"
      >
        <div
          ref={progressRef}
          className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#38BDF8] via-emerald-bright to-leather-gold shadow-[0_0_12px_rgba(34,181,107,0.85)]"
        />
      </div>

      {/* Subtle Ambient Floating Embers */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] opacity-75"
      />

      {/* Theatrical 35mm Film Grain Texture */}
      <div
        aria-hidden="true"
        className="cinema-grain pointer-events-none fixed inset-0 z-[2]"
      />

      {/* Edge Theatrical Vignette */}
      <div
        aria-hidden="true"
        className="cinema-page-vignette pointer-events-none fixed inset-0 z-[2]"
      />
    </>
  );
}
