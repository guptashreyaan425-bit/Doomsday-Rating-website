import { useEffect, useRef } from 'react';

const BGM_SRC = '/assets/aistudio/Vailiyaan_De_Sardaar_-_Jasmine_Sandlas_50d549b3.mp3';
const DEFAULT_VOLUME = 0.4;

export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;
    let started = false;
    let pausedByIntro = false;
    audio.volume = DEFAULT_VOLUME;
    audio.muted = false;

    const removeAllListeners = () => {
      audio.removeEventListener('loadeddata', attemptPlay);
      audio.removeEventListener('canplay', attemptPlay);
      audio.removeEventListener('canplaythrough', attemptPlay);
      window.removeEventListener('pageshow', attemptPlay);
      window.removeEventListener('focus', attemptPlay);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointerdown', attemptPlay);
      window.removeEventListener('click', attemptPlay);
      window.removeEventListener('keydown', attemptPlay);
      window.removeEventListener('touchstart', attemptPlay);
      window.removeEventListener('wheel', attemptPlay);
    };

    const attemptPlay = () => {
      if (cancelled || started || pausedByIntro) return;
      if (!audio.paused) {
        started = true;
        removeAllListeners();
        return;
      }

      audio.muted = false;
      audio.volume = DEFAULT_VOLUME;
      audio
        .play()
        .then(() => {
          started = true;
          if (!cancelled) removeAllListeners();
        })
        .catch(() => {
          // Browsers block unmuted autoplay before interaction unless site sound is allowed
        });
    };

    const handleVisibility = () => {
      if (!document.hidden && !pausedByIntro) attemptPlay();
    };

    const handleIntroAudio = (event: Event) => {
      const custom = event as CustomEvent<{ pausedByIntro?: boolean }>;
      const nextPaused = Boolean(custom.detail?.pausedByIntro);
      pausedByIntro = nextPaused;
      if (nextPaused) {
        audio.pause();
      } else {
        started = false;
        attemptPlay();
      }
    };

    // Try playing immediately on load and as soon as audio data is ready
    attemptPlay();
    audio.addEventListener('loadeddata', attemptPlay);
    audio.addEventListener('canplay', attemptPlay);
    audio.addEventListener('canplaythrough', attemptPlay);
    window.addEventListener('pageshow', attemptPlay);
    window.addEventListener('focus', attemptPlay);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('doomsday:intro-audio', handleIntroAudio);

    // Fallback: start immediately on the earliest browser-accepted interaction
    window.addEventListener('pointerdown', attemptPlay, { passive: true });
    window.addEventListener('click', attemptPlay, { passive: true });
    window.addEventListener('keydown', attemptPlay, { passive: true });
    window.addEventListener('touchstart', attemptPlay, { passive: true });
    window.addEventListener('wheel', attemptPlay, { passive: true });

    return () => {
      cancelled = true;
      removeAllListeners();
      window.removeEventListener('doomsday:intro-audio', handleIntroAudio);
      audio.pause();
    };
  }, []);

  return (
    <audio
      ref={audioRef}
      src={BGM_SRC}
      preload="auto"
      autoPlay
      loop
      playsInline
      aria-hidden="true"
    />
  );
}
