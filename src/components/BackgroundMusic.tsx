import { useEffect, useRef } from 'react';

const BGM_SRC = '/assets/aistudio/Vailiyaan_De_Sardaar_-_Jasmine_Sandlas_50d549b3.mp3';
const DEFAULT_VOLUME = 0.4;

export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;
    audio.volume = DEFAULT_VOLUME;

    const removeGestureListeners = () => {
      window.removeEventListener('pointerdown', tryPlay);
      window.removeEventListener('click', tryPlay);
      window.removeEventListener('keydown', tryPlay);
      window.removeEventListener('touchstart', tryPlay);
    };

    const tryPlay = () => {
      if (cancelled || !audio.paused) {
        if (!audio.paused) removeGestureListeners();
        return;
      }
      audio
        .play()
        .then(() => {
          removeGestureListeners();
        })
        .catch(() => {
          // Keep listeners attached until a browser-accepted user gesture starts playback
        });
    };

    audio
      .play()
      .then(() => {
        if (!cancelled) removeGestureListeners();
      })
      .catch(() => {
        if (!cancelled) {
          window.addEventListener('pointerdown', tryPlay, { passive: true });
          window.addEventListener('click', tryPlay, { passive: true });
          window.addEventListener('keydown', tryPlay, { passive: true });
          window.addEventListener('touchstart', tryPlay, { passive: true });
        }
      });

    return () => {
      cancelled = true;
      removeGestureListeners();
      audio.pause();
    };
  }, []);

  return <audio ref={audioRef} src={BGM_SRC} preload="auto" autoPlay loop aria-hidden="true" />;
}
