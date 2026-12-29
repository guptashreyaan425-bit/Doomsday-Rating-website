import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, FastForward, Play, Volume2, VolumeX } from 'lucide-react';

const INTRO_VIDEO_SRC =
  '/assets/aistudio/WhatsApp_Video_2026-12-29_at_3.14.44_PM_ddcc6b21.mp4';

interface DoomArrivalIntroProps {
  onClose: () => void;
}

export function DoomArrivalIntro({ onClose }: DoomArrivalIntroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ambientRef = useRef<HTMLVideoElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const exitingRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const [exiting, setExiting] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const notifyMusic = useCallback((pausedByIntro: boolean) => {
    window.dispatchEvent(
      new CustomEvent('doomsday:intro-audio', { detail: { pausedByIntro } })
    );
  }, []);

  const handleClose = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);

    // Pause intro playback smoothly and release background music
    videoRef.current?.pause();
    ambientRef.current?.pause();
    notifyMusic(false);

    timerRef.current = window.setTimeout(() => {
      onClose();
    }, 420);
  }, [notifyMusic, onClose]);

  const toggleSound = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);

    if (!nextMuted) {
      video.volume = 1;
      notifyMusic(true);
      void video.play().catch(() => {
        // Ignore playback rejection
      });
    } else {
      notifyMusic(false);
    }
  }, [isMuted, notifyMusic]);

  const handleManualPlay = useCallback(() => {
    const video = videoRef.current;
    const ambient = ambientRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = 1;
    setIsMuted(false);
    setNeedsTapToPlay(false);
    notifyMusic(true);
    void video.play().catch(() => {
      video.muted = true;
      setIsMuted(true);
      notifyMusic(false);
      void video.play();
    });
    if (ambient) {
      ambient.currentTime = video.currentTime;
      void ambient.play().catch(() => {});
    }
  }, [notifyMusic]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const video = videoRef.current;
    const ambient = ambientRef.current;
    const isDesktop = window.matchMedia('(min-width: 768px)').matches;

    if (video) {
      // Attempt unmuted autoplay first; gracefully fall back to muted autoplay so frame 1 always plays
      video.muted = false;
      video.volume = 1;
      video
        .play()
        .then(() => {
          setIsMuted(false);
          setNeedsTapToPlay(false);
          notifyMusic(true);
        })
        .catch(() => {
          video.muted = true;
          setIsMuted(true);
          notifyMusic(false);
          video
            .play()
            .then(() => setNeedsTapToPlay(false))
            .catch(() => setNeedsTapToPlay(true));
        });
    }

    if (ambient && isDesktop) {
      ambient.muted = true;
      void ambient.play().catch(() => {});
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (e.key.toLowerCase() === 'm') {
        toggleSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      notifyMusic(false);
    };
  }, [handleClose, notifyMusic, toggleSound]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    const ambient = ambientRef.current;
    if (!video) return;

    setCurrentTime(video.currentTime);
    if (video.duration && Number.isFinite(video.duration)) {
      const ratio = Math.min(1, Math.max(0, video.currentTime / video.duration));
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
    }

    // Keep soft blurred ambient backdrop synchronized on desktop
    if (
      ambient &&
      window.matchMedia('(min-width: 768px)').matches &&
      Math.abs(ambient.currentTime - video.currentTime) > 0.35
    ) {
      ambient.currentTime = video.currentTime;
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video && Number.isFinite(video.duration)) {
      setDuration(video.duration);
    }
  };

  const remainingSeconds = duration > 0 ? Math.max(0, Math.ceil(duration - currentTime)) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dr. Doom Has Arrived opening teaser video"
      className={`fixed inset-0 z-[110] h-[100dvh] w-full flex flex-col items-center justify-center bg-[#020404] overflow-hidden transition-opacity duration-[420ms] ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100 animate-splash-fade'
      }`}
    >
      {/* Desktop-only Full-Viewport Synchronized Blurred Ambient Projection */}
      <video
        ref={ambientRef}
        src={INTRO_VIDEO_SRC}
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="hidden md:block pointer-events-none fixed inset-0 w-full h-full object-cover scale-125 blur-[76px] opacity-42 saturate-150"
      />

      {/* Desktop Atmospheric Depth, Scanlines, Film Grain & Edge Vignette */}
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none fixed inset-0 bg-gradient-to-b from-[#020404]/85 via-transparent to-[#020404]/92"
      />
      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_32%,rgba(2,4,4,0.88)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 cinema-scanlines opacity-20 md:opacity-35 z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 cinema-grain opacity-35 md:opacity-60 z-10"
      />

      {/* Top Theatrical Control Bar (safe-area aware on notched phones) */}
      <div className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-gutter-sm md:gap-gutter-md px-gutter-md md:px-page-margin pt-[max(0.875rem,env(safe-area-inset-top))] pb-gutter-sm md:py-gutter-md">
        <div className="flex items-center gap-3 min-w-0">
          <span className="hidden sm:inline-block h-px w-8 bg-emerald-bright/80" aria-hidden="true" />
          <span className="font-label text-[10px] sm:text-[11px] uppercase tracking-[0.24em] sm:tracking-[0.28em] text-armor-silver/95 truncate drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Avengers: Doomsday
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={isMuted ? 'Unmute intro video' : 'Mute intro video'}
            className={`inline-flex items-center gap-1.5 px-gutter-sm md:px-gutter-md py-gutter-xs rounded-sm border font-label text-label-sm uppercase tracking-wider backdrop-blur-md transition-all duration-200 cursor-pointer whitespace-nowrap ${
              isMuted
                ? 'bg-[#070D0B]/75 hover:bg-emerald-bright/20 text-white border-emerald-bright/70 animate-pulse'
                : 'bg-emerald-bright/25 hover:bg-emerald-bright/35 text-emerald-bright border-emerald-bright/70'
            }`}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isMuted ? 'Unmute' : 'Sound On'}</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-1.5 px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-sm bg-black/50 md:bg-white/10 hover:bg-emerald-bright text-white hover:text-on-emerald-bright border border-white/35 hover:border-emerald-bright font-label text-label-sm uppercase tracking-wider backdrop-blur-md transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-bright"
          >
            <span>Skip Video</span>
            <FastForward className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Video Stage: Edge-to-Edge Fullscreen on Mobile, Framed IMAX Vertical Theater on Desktop */}
      <div className="relative z-20 flex flex-col items-center justify-center w-full h-full md:px-gutter-md md:pt-16 md:pb-12 md:gap-gutter-md">
        <div className="relative w-full h-full md:flex md:items-center md:justify-center md:max-w-[440px] md:h-full md:max-h-[76vh]">
          {/* Desktop-only Ambient Screen Backlight Halo */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute -inset-6 rounded-2xl bg-gradient-to-b from-emerald-bright/30 via-[#38BDF8]/18 to-doom-green/35 blur-3xl animate-cinema-aura"
          />

          <div className="relative w-full h-full md:w-auto md:h-full md:aspect-[9/16] md:max-w-full md:p-[1.5px] md:rounded-md md:bg-gradient-to-b md:from-armor-silver/60 md:via-emerald-bright/65 md:to-doom-green/80 md:shadow-[0_32px_110px_rgba(0,0,0,0.98),0_0_64px_rgba(34,181,107,0.28)]">
            <div className="relative w-full h-full md:rounded-[5px] overflow-hidden bg-black">
              <video
                ref={videoRef}
                src={INTRO_VIDEO_SRC}
                autoPlay
                playsInline
                preload="auto"
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleClose}
                onClick={needsTapToPlay ? handleManualPlay : toggleSound}
                className="w-full h-full object-cover cursor-pointer"
              />

              {/* Top & Bottom Contrast Scrims for legible overlay controls and title */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75 md:from-black/35 md:to-black/55"
              />

              {/* Fallback Play Button only if browser blocked even muted autoplay */}
              {needsTapToPlay && (
                <button
                  type="button"
                  onClick={handleManualPlay}
                  aria-label="Play Dr. Doom intro video"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 backdrop-blur-xs text-white cursor-pointer"
                >
                  <span className="w-16 h-16 rounded-full bg-emerald-bright text-on-emerald-bright flex items-center justify-center shadow-[0_0_36px_rgba(34,181,107,0.6)]">
                    <Play className="w-7 h-7 fill-current ml-0.5" aria-hidden="true" />
                  </span>
                  <span className="font-label text-label-sm uppercase tracking-[0.22em]">
                    Play With Sound
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Iconic Theatrical Arrival Title & Timer (overlaid at bottom on mobile, below frame on desktop) */}
        <div className="fixed bottom-0 left-0 right-0 z-30 md:static flex flex-col items-center text-center gap-1.5 px-gutter-md pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-0 pointer-events-none animate-cinema-hero-in">
          <h1 className="font-display text-[clamp(1.65rem,6.5vw,3rem)] md:text-[clamp(1.85rem,3.6vw,3rem)] leading-none font-black uppercase tracking-[0.06em] text-white text-balance drop-shadow-[0_0_32px_rgba(34,181,107,0.55),0_6px_22px_rgba(0,0,0,0.98)]">
            Dr. Doom{' '}
            <span className="bg-gradient-to-b from-[#D1FAE5] via-emerald-bright to-doom-green bg-clip-text text-transparent">
              Has Arrived
            </span>
          </h1>
          <div className="pointer-events-auto flex items-center gap-3 font-label text-[11px] uppercase tracking-[0.22em] text-armor-silver/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            {remainingSeconds !== null && (
              <span className="tabular-nums text-white/95">
                0:{remainingSeconds.toString().padStart(2, '0')} remaining
              </span>
            )}
            <span aria-hidden="true" className="opacity-60">·</span>
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center gap-1 text-emerald-bright hover:text-white transition-colors cursor-pointer"
            >
              <span>Enter Site</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Razor-Thin Live Playback Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-0 right-0 z-40 h-[3px] bg-white/15"
      >
        <div
          ref={progressRef}
          className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#38BDF8] via-emerald-bright to-leather-gold shadow-[0_0_16px_rgba(34,181,107,0.9)]"
        />
      </div>
    </div>
  );
}
