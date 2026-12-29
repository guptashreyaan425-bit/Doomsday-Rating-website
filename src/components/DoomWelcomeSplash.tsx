import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Shield } from 'lucide-react';

const DOOM_LOGO_URL = '/assets/aistudio/images_7616f0e8.jpg';
const AUTO_CLOSE_MS = 3200;

interface DoomWelcomeSplashProps {
  user: User | null;
  visible: boolean;
  onClose: () => void;
}

export function DoomWelcomeSplash({ user, visible, onClose }: DoomWelcomeSplashProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    if (!visible) return;

    const timer = window.setTimeout(() => {
      onClose();
    }, AUTO_CLOSE_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, onClose]);

  if (!visible) return null;

  const firstName = user?.displayName?.trim().split(/\s+/)[0] || '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Doomsday Verdict"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-gutter-md bg-[#040608]/94 backdrop-blur-xl animate-splash-fade cursor-pointer"
    >
      {/* Radiating Emerald Aura Behind Logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full bg-emerald-bright/25 blur-[130px] animate-cinema-aura"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex flex-col items-center text-center gap-gutter-lg max-w-sm w-full cursor-default animate-splash-pop"
      >
        {/* Doctor Doom Registration Logo Frame */}
        <div className="relative p-[2px] rounded-xl bg-gradient-to-b from-armor-silver/70 via-emerald-bright/60 to-doom-green shadow-[0_0_84px_rgba(34,181,107,0.48),0_32px_90px_rgba(0,0,0,0.95)]">
          <div className="relative w-56 sm:w-64 aspect-[4/5] rounded-[10px] overflow-hidden bg-[#cad6c7] cinema-sheen-layer">
            {!imageFailed ? (
              <img
                src={DOOM_LOGO_URL}
                alt="Doctor Doom emblem logo"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-b from-doom-green to-[#051F11] flex flex-col items-center justify-center gap-3 p-gutter-md text-white">
                <Shield className="w-16 h-16 text-emerald-bright" aria-hidden="true" />
                <span className="font-display text-headline-md uppercase tracking-widest">
                  Doctor Doom
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Welcome Message */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="font-label text-[11px] uppercase tracking-[0.26em] text-emerald-bright">
            Registration Complete
          </span>
          <h2 className="font-display text-headline-lg font-black uppercase tracking-tight text-white text-balance drop-shadow-[0_6px_24px_rgba(0,0,0,0.9)]">
            {firstName ? `Welcome, ${firstName}` : 'Welcome to Doom'}
          </h2>
          <p className="font-body text-body-md text-dark-on-surface-variant max-w-xs">
            Signed in with Google. You are ready to vote and publish your verdicts.
          </p>
        </div>

        {/* Auto-Dismiss Progress Hairline */}
        <div className="w-48 h-[3px] rounded-full bg-white/15 overflow-hidden" aria-hidden="true">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-emerald-bright to-leather-gold animate-splash-progress"
            style={{ animationDuration: `${AUTO_CLOSE_MS}ms` }}
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="inline-flex items-center justify-center px-gutter-xl py-gutter-sm rounded-sm bg-gradient-to-r from-emerald-bright to-[#16A34A] hover:brightness-110 text-on-emerald-bright font-label text-label-md uppercase tracking-wider shadow-[0_8px_28px_rgba(34,181,107,0.45)] transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-bright"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
