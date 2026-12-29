import { type ReactNode, useEffect, useRef, useState } from 'react';

interface CinematicRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Scroll-choreographed reveal using compositor-only transform + opacity.
 * Content remains accessible in the DOM and immediately visible if reduced motion is preferred.
 */
export function CinematicReveal({
  children,
  className = '',
  delayMs = 0,
}: CinematicRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    if (!('IntersectionObserver' in window)) return true;
    return false;
  });

  useEffect(() => {
    if (revealed) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [revealed]);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`cinema-reveal ${revealed ? 'is-revealed' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
