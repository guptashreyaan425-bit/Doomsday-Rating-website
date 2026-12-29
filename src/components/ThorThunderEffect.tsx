import { useEffect, useRef } from 'react';

interface Point {
  x: number;
  y: number;
}

interface BoltSegment {
  points: Point[];
  width: number;
  alpha: number;
}

interface ActiveStrike {
  segments: BoltSegment[];
  originX: number;
  originY: number;
  elapsed: number;
  duration: number;
  flashPeak: number;
  restrikeAt: number;
}

export interface ThorThunderEventDetail {
  intensity?: 'normal' | 'heavy' | 'storm';
  originX?: number;
}

/**
 * Helper to trigger an on-demand Thor lightning strike anywhere in the app.
 */
export function triggerThorThunder(detail?: ThorThunderEventDetail) {
  window.dispatchEvent(
    new CustomEvent<ThorThunderEventDetail>('doomsday:thor-thunder', {
      detail: detail ?? { intensity: 'heavy' },
    })
  );
}

function subdivideBolt(
  a: Point,
  b: Point,
  displacement: number,
  depth: number
): Point[] {
  if (depth <= 0) return [a, b];

  const midX = (a.x + b.x) * 0.5 + (Math.random() - 0.5) * displacement;
  const midY = (a.y + b.y) * 0.5 + (Math.random() - 0.5) * displacement * 0.35;
  const mid = { x: midX, y: midY };

  const left = subdivideBolt(a, mid, displacement * 0.56, depth - 1);
  const right = subdivideBolt(mid, b, displacement * 0.56, depth - 1);
  return [...left.slice(0, -1), ...right];
}

function buildStrike(
  width: number,
  height: number,
  options?: { originXRatio?: number; heavy?: boolean }
): ActiveStrike {
  const heavy = options?.heavy ?? false;
  const startRatio =
    typeof options?.originXRatio === 'number'
      ? options.originXRatio
      : Math.random() < 0.65
        ? 0.08 + Math.random() * 0.38 // Bias slightly toward Thor's side
        : 0.54 + Math.random() * 0.38;

  const startX = width * startRatio;
  const startY = -12;
  const targetX = startX + (Math.random() - 0.5) * Math.min(width * 0.34, 340);
  const targetY = height * (heavy ? 0.62 + Math.random() * 0.34 : 0.42 + Math.random() * 0.42);

  const mainDisplacement = Math.min(width * 0.14, heavy ? 175 : 125);
  const mainPoints = subdivideBolt(
    { x: startX, y: startY },
    { x: targetX, y: targetY },
    mainDisplacement,
    6
  );

  const segments: BoltSegment[] = [
    {
      points: mainPoints,
      width: heavy ? 3.2 : 2.1,
      alpha: heavy ? 1 : 0.88,
    },
  ];

  // Forked secondary branches for realistic jagged Stormbreaker electricity
  const branchCount = heavy ? 5 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 3);
  for (let b = 0; b < branchCount; b++) {
    const anchorIndex = 6 + Math.floor(Math.random() * Math.max(1, mainPoints.length - 14));
    const anchor = mainPoints[anchorIndex];
    if (!anchor) continue;

    const dir = Math.random() < 0.5 ? -1 : 1;
    const branchLenX = dir * (45 + Math.random() * (heavy ? 185 : 115));
    const branchLenY = 75 + Math.random() * (heavy ? 220 : 140);
    const branchPoints = subdivideBolt(
      anchor,
      { x: anchor.x + branchLenX, y: anchor.y + branchLenY },
      heavy ? 70 : 48,
      4
    );

    segments.push({
      points: branchPoints,
      width: heavy ? 1.55 : 1.05,
      alpha: heavy ? 0.78 : 0.58,
    });

    // Occasional micro-twig off a primary branch
    if (heavy && Math.random() < 0.6 && branchPoints.length > 6) {
      const subAnchor = branchPoints[Math.floor(branchPoints.length * 0.45)];
      const twigDir = Math.random() < 0.5 ? -1 : 1;
      const twig = subdivideBolt(
        subAnchor,
        {
          x: subAnchor.x + twigDir * (28 + Math.random() * 65),
          y: subAnchor.y + 38 + Math.random() * 85,
        },
        28,
        3
      );
      segments.push({ points: twig, width: 0.85, alpha: 0.48 });
    }
  }

  return {
    segments,
    originX: startX,
    originY: Math.max(0, startY + 24),
    elapsed: 0,
    duration: heavy ? 540 : 390,
    flashPeak: heavy ? 0.34 : 0.16,
    restrikeAt: 0.32 + Math.random() * 0.14,
  };
}

interface ThorThunderEffectProps {
  enabled: boolean;
}

/**
 * Full-viewport ambient & interactive Thor lightning overlay.
 * Renders procedural Stormbreaker blue-white forked lightning bolts and sky flashes
 * without blocking pointer events or layout flow.
 */
export function ThorThunderEffect({ enabled }: ThorThunderEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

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
    let lastTime = performance.now();
    let ambientTimer = 0;
    let nextAmbientDelay = 2800 + Math.random() * 2600;
    let strikes: ActiveStrike[] = [];
    let isVisible = !document.hidden;
    const queuedTimers: number[] = [];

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

    const spawnStrike = (originXRatio?: number, heavy = false) => {
      if (!isVisible) return;
      strikes.push(buildStrike(width, height, { originXRatio, heavy }));
    };

    const drawBoltPath = (points: Point[]) => {
      if (points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (enabledRef.current && isVisible) {
        ambientTimer += dt;
        if (ambientTimer >= nextAmbientDelay) {
          ambientTimer = 0;
          nextAmbientDelay = 3800 + Math.random() * 3800;
          spawnStrike(undefined, Math.random() < 0.28);
        }
      }

      if (strikes.length > 0) {
        const nextStrikes: ActiveStrike[] = [];

        for (let s = 0; s < strikes.length; s++) {
          const strike = strikes[s];
          strike.elapsed += dt;
          const t = strike.elapsed / strike.duration;
          if (t >= 1) continue;

          // Realistic double-flicker thunder envelope
          let envelope = Math.pow(1 - t, 1.8);
          if (t > strike.restrikeAt && t < strike.restrikeAt + 0.16) {
            const subT = (t - strike.restrikeAt) / 0.16;
            envelope = Math.max(envelope, Math.sin(subT * Math.PI) * 0.92);
          }

          // Sky glow flash emanating from strike origin
          const flashAlpha = strike.flashPeak * envelope;
          if (flashAlpha > 0.006) {
            const grad = ctx.createRadialGradient(
              strike.originX,
              strike.originY,
              0,
              strike.originX,
              strike.originY,
              Math.max(width, height) * 0.85
            );
            grad.addColorStop(0, `rgba(186, 230, 253, ${(flashAlpha * 0.9).toFixed(3)})`);
            grad.addColorStop(0.32, `rgba(56, 189, 248, ${(flashAlpha * 0.45).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, width, height);
          }

          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          for (let i = 0; i < strike.segments.length; i++) {
            const seg = strike.segments[i];
            const a = seg.alpha * envelope;
            if (a <= 0.01) continue;

            // Pass 1: wide storm-blue halo
            ctx.strokeStyle = `rgba(56, 189, 248, ${(a * 0.38).toFixed(3)})`;
            ctx.lineWidth = seg.width * 7.5;
            drawBoltPath(seg.points);

            // Pass 2: electric cyan glow
            ctx.strokeStyle = `rgba(125, 211, 252, ${(a * 0.72).toFixed(3)})`;
            ctx.lineWidth = seg.width * 3.0;
            drawBoltPath(seg.points);

            // Pass 3: white-hot lightning core
            ctx.strokeStyle = `rgba(240, 249, 255, ${(a * 0.98).toFixed(3)})`;
            ctx.lineWidth = seg.width;
            drawBoltPath(seg.points);
          }

          ctx.restore();
          nextStrikes.push(strike);
        }

        strikes = nextStrikes;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const onThunderEvent = (event: Event) => {
      const custom = event as CustomEvent<ThorThunderEventDetail>;
      const intensity = custom.detail?.intensity ?? 'heavy';
      const originX = custom.detail?.originX;

      if (intensity === 'storm') {
        spawnStrike(originX ?? 0.24, true);
        queuedTimers.push(
          window.setTimeout(() => spawnStrike(originX ? originX + 0.14 : 0.42, true), 150),
          window.setTimeout(() => spawnStrike(0.76, false), 320)
        );
      } else if (intensity === 'heavy') {
        spawnStrike(originX, true);
      } else {
        spawnStrike(originX, false);
      }
    };

    const onVisibility = () => {
      isVisible = !document.hidden;
      if (!isVisible) {
        strikes = [];
      } else {
        lastTime = performance.now();
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('doomsday:thor-thunder', onThunderEvent);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      queuedTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', resize);
      window.removeEventListener('doomsday:thor-thunder', onThunderEvent);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[3] mix-blend-screen"
    />
  );
}
