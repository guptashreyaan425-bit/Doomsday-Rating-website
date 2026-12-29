import { useEffect, useRef } from 'react';

const BGM_SRC = '/assets/aistudio/Vailiyaan_De_Sardaar_-_Jasmine_Sandlas_50d549b3.mp3';
const DEFAULT_VOLUME = 0.4;

interface BackgroundMusicProps {
  muted: boolean;
}

export function BackgroundMusic({ muted }: BackgroundMusicProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(muted);
  const pausedByIntroRef = useRef(false);
  mutedRef.current = muted;

  // Respond immediately whenever the user toggles the navbar mute button
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.muted = muted;
    if (muted) {
      audio.pause();
    } else if (!pausedByIntroRef.current) {
      audio.volume = DEFAULT_VOLUME;
      void audio.play().catch(() => {
        // Browser will start playback on the next gesture if still blocked
      });
    }
  }, [muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;
    let started = false;
    audio.volume = DEFAULT_VOLUME;
    audio.muted = mutedRef.current;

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
      if (cancelled || started || pausedByIntroRef.current || mutedRef.current) return;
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
      if (!document.hidden && !pausedByIntroRef.current && !mutedRef.current) attemptPlay();
    };

    const handleIntroAudio = (event: Event) => {
      const custom = event as CustomEvent<{ pausedByIntro?: boolean }>;
      const nextPaused = Boolean(custom.detail?.pausedByIntro);
      pausedByIntroRef.current = nextPaused;
      if (nextPaused) {
        audio.pause();
      } else if (!mutedRef.current) {
        started = false;
        attemptPlay();
      }
    };

    attemptPlay();
    audio.addEventListener('loadeddata', attemptPlay);
    audio.addEventListener('canplay', attemptPlay);
    audio.addEventListener('canplaythrough', attemptPlay);
    window.addEventListener('pageshow', attemptPlay);
    window.addEventListener('focus', attemptPlay);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('doomsday:intro-audio', handleIntroAudio);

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
