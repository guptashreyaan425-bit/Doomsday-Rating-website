import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { PulseItem } from '../types';

interface WishlistChip {
  id: string;
  text: string;
  handle: string;
}

interface DoomPulseProps {
  items: PulseItem[];
  latestWishlists: WishlistChip[];
  onSelectWishlistFilter: () => void;
}

export function DoomPulse({
  items,
  latestWishlists,
  onSelectWishlistFilter,
}: DoomPulseProps) {
  const [index, setIndex] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const newestId = items[0]?.id ?? '';

  // Jump immediately to the newest verdict whenever a fresh post arrives
  useEffect(() => {
    setIndex(0);
  }, [newestId]);

  useEffect(() => {
    if (items.length <= 1) return;
    const interval = window.setInterval(() => {
      setTransitioning(true);
      window.setTimeout(() => {
        setIndex((prev) => (prev + 1) % items.length);
        setTransitioning(false);
      }, 160);
    }, 3200);

    return () => window.clearInterval(interval);
  }, [items.length]);

  const current = items.length > 0 ? items[index % items.length] : null;

  return (
    <section
      aria-label="Doom Pulse live review ticker"
      className="bg-gradient-to-r from-[#080C0E]/95 via-[#0F1714]/95 to-[#080C0E]/95 cinema-panel-glass border border-emerald-bright/45 rounded-md p-gutter-md flex flex-col gap-gutter-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-white/10 pb-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-bright opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-bright" />
          </span>
          <h2 className="font-display font-black text-title-lg text-emerald-bright uppercase tracking-wider">
            Doom Pulse
          </h2>
          <span className="font-label text-[11px] text-dark-on-surface-variant uppercase tracking-[0.18em] whitespace-nowrap">
            Live Feed
          </span>
        </div>
        <span className="font-label text-label-sm text-leather-gold uppercase tabular-nums">
          {current ? current.rate : '0 VERDICTS · 0 CO-SIGNS'}
        </span>
      </div>

      {current ? (
        <div
          aria-live="polite"
          style={{
            transform: transitioning ? 'translateY(-3px)' : 'translateY(0)',
            opacity: transitioning ? 0.65 : 1,
          }}
          className="bg-metallic-grey border border-metallic-border rounded-sm px-gutter-md py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm transition-all duration-card-enter ease-card-enter"
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="shrink-0 font-label text-label-sm bg-emerald-bright text-on-emerald-bright px-gutter-sm py-gutter-xs rounded-full tabular-nums whitespace-nowrap">
              {current.rating}
            </span>
            <p className="font-body text-body-md text-on-metallic-grey truncate">
              <strong className="font-headline text-armor-silver">{current.handle}</strong>
              <span className="text-dark-on-surface-variant mx-1">//</span>
              <span>{current.quote}</span>
            </p>
          </div>
          <span className="shrink-0 font-label text-label-sm text-emerald-bright uppercase tabular-nums whitespace-nowrap">
            {current.time}
          </span>
        </div>
      ) : (
        <div className="bg-metallic-grey border border-metallic-border rounded-sm px-gutter-md py-gutter-sm">
          <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
            Waiting for the first verdict...
          </p>
        </div>
      )}

      {latestWishlists.length > 0 && (
        <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs border-t border-metallic-border/70">
          <span className="inline-flex items-center gap-1 font-label text-label-sm text-dark-secondary uppercase mr-1 shrink-0">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Live Wishlists:
          </span>
          {latestWishlists.map((wish) => (
            <button
              key={wish.id}
              type="button"
              onClick={onSelectWishlistFilter}
              title={`Posted by ${wish.handle}`}
              className="font-label text-[11px] leading-tight uppercase bg-dark-surface-container-lowest text-dark-on-surface border border-leather-gold/70 hover:border-leather-gold hover:text-dark-secondary px-gutter-sm py-1 rounded-sm transition-colors cursor-pointer max-w-[240px] truncate"
            >
              {wish.text}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
