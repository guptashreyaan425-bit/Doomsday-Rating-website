import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ExternalLink, Moon, Play, Star, Sun } from 'lucide-react';
import { TRAILER_QUICK_WISHES, TRAILER_VERDICT_LABELS } from '../data/seed';
import type { FilterMode, Review } from '../types';
import { CommunityFeed } from './CommunityFeed';
import { VerdictForm, type NewReviewInput } from './VerdictForm';

export const TRAILER_URL = 'https://www.youtube.com/watch?v=Wb8Tq_HD4E8';
export const TRAILER_EMBED_URL = 'https://www.youtube.com/embed/Wb8Tq_HD4E8?rel=0';

interface TrailerSectionProps {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  reviews: Review[];
  trailerAvg: string;
  trailerScoreOutOfTen: string;
  trailerHypePct: number;
  filter: FilterMode;
  onFilterChange: (mode: FilterMode) => void;
  votedIds: string[];
  likedIds: string[];
  onAddReview: (review: NewReviewInput) => Promise<void>;
  onToggleCosign: (id: string) => void;
  onToggleLike: (review: Review) => void;
  onAddComment: (review: Review, body: string) => Promise<void>;
  onDeleteComment: (reviewId: string, commentId: string) => Promise<void>;
  onDeleteReview: (id: string) => void;
  isLoading: boolean;
  loadError: string | null;
  actionError: string | null;
  onDismissActionError: () => void;
  onRetryLoad: () => void;
}

export function TrailerSection({
  user,
  authReady,
  isSigningIn,
  authError,
  onSignIn,
  onSignOut,
  reviews,
  trailerAvg,
  trailerScoreOutOfTen,
  trailerHypePct,
  filter,
  onFilterChange,
  votedIds,
  likedIds,
  onAddReview,
  onToggleCosign,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onDeleteReview,
  isLoading,
  loadError,
  actionError,
  onDismissActionError,
  onRetryLoad,
}: TrailerSectionProps) {
  const [theaterMode, setTheaterMode] = useState(false);

  useEffect(() => {
    if (!theaterMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTheaterMode(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [theaterMode]);

  return (
    <section
      id="trailer"
      aria-label="Avengers: Doomsday official trailer and trailer verdicts"
      className="relative border-b border-metallic-border/80 bg-gradient-to-b from-[#050708] via-[#0B0F12]/95 to-[#050708]"
    >
      {/* Ambient Screening Room Light (clipped independently so Theater Mode floats cleanly) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-28 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-emerald-bright/12 blur-[130px]" />
      </div>

      {/* Full-Screen Dimmer Overlay when Theater Mode is active */}
      {theaterMode && (
        <div
          aria-hidden="true"
          onClick={() => setTheaterMode(false)}
          className="fixed inset-0 z-[60] bg-black/92 backdrop-blur-md transition-opacity duration-300 cursor-pointer"
        />
      )}

      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-14 md:py-20 flex flex-col gap-gutter-xl relative">
        {/* Header & Direct YouTube Link */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md border-b border-white/12 pb-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase tracking-[0.24em] text-emerald-bright inline-flex items-center gap-2">
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              Official Screening Room
            </span>
            <h2 className="font-display text-[clamp(1.75rem,3.5vw,2.75rem)] leading-[1.06] font-black text-white uppercase tracking-tight text-balance">
              Watch &amp; Rate The Trailer
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant max-w-prose">
              Separate from movie reviews—watch the Avengers: Doomsday trailer below and drop your dedicated trailer rating.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => setTheaterMode((prev) => !prev)}
              aria-pressed={theaterMode}
              className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider border transition-all duration-200 cursor-pointer whitespace-nowrap ${
                theaterMode
                  ? 'bg-leather-gold text-on-leather-gold border-leather-gold shadow-[0_0_24px_rgba(201,138,75,0.45)]'
                  : 'bg-white/6 hover:bg-white/12 text-white border-white/25 hover:border-leather-gold/80'
              }`}
            >
              {theaterMode ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{theaterMode ? 'Lights On' : 'Lights Off'}</span>
            </button>

            <a
              href={TRAILER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-gutter-xs bg-white/6 hover:bg-white/12 text-armor-silver hover:text-white border border-white/25 hover:border-armor-silver/70 px-gutter-md py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider transition-all duration-200 whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              <span>Open on YouTube</span>
            </a>

            <a
              href="#trailer-rate-form"
              className="inline-flex items-center justify-center gap-gutter-xs bg-gradient-to-r from-emerald-bright to-[#16A34A] hover:brightness-110 text-on-emerald-bright px-gutter-md py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider shadow-[0_8px_24px_rgba(34,181,107,0.35)] hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap"
            >
              <Star className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Rate Trailer</span>
            </a>
          </div>
        </div>

        {/* Dedicated Live Trailer Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md bg-[#0A0E11]/85 cinema-panel-glass border border-white/12 rounded-md p-gutter-md md:p-gutter-lg">
          <div>
            <p className="font-display text-headline-lg text-emerald-bright tabular-nums">
              {trailerAvg} ★
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wider">
              Trailer Avg
            </p>
          </div>
          <div>
            <p className="font-display text-headline-lg text-white tabular-nums">
              {trailerScoreOutOfTen} / 10
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wider">
              Trailer Score
            </p>
          </div>
          <div>
            <p className="font-display text-headline-lg text-leather-gold tabular-nums">
              {trailerHypePct}%
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wider">
              Trailer Hype
            </p>
          </div>
          <div>
            <p className="font-display text-headline-lg text-armor-silver tabular-nums">
              {reviews.length.toLocaleString()}
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wider">
              Trailer Verdicts
            </p>
          </div>
        </div>

        {/* Widescreen Projection Screen with Ambient Wall-Bounce Glow */}
        <div
          className={`relative transition-all duration-300 ${
            theaterMode ? 'z-[70] scale-[1.01]' : 'z-10'
          }`}
        >
          {/* Ambient Screen Bleed Glow */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-4 md:-inset-6 rounded-xl blur-3xl transition-opacity duration-500 ${
              theaterMode
                ? 'bg-gradient-to-r from-[#38BDF8]/30 via-emerald-bright/35 to-leather-gold/25 opacity-95'
                : 'bg-gradient-to-r from-doom-green/45 via-emerald-bright/25 to-leather-gold/20 opacity-65'
            }`}
          />

          <div className="relative bg-gradient-to-b from-armor-silver/28 via-[#14191D] to-[#080A0C] p-[2px] rounded-md shadow-[0_32px_96px_rgba(0,0,0,0.95)]">
            <div className="relative w-full aspect-video rounded-[5px] overflow-hidden bg-black">
              <iframe
                src={TRAILER_EMBED_URL}
                title="Avengers: Doomsday Trailer"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="absolute inset-0 w-full h-full border-0"
              />
            </div>
          </div>

          {theaterMode && (
            <div className="mt-gutter-md flex items-center justify-center">
              <button
                type="button"
                onClick={() => setTheaterMode(false)}
                className="inline-flex items-center gap-gutter-xs bg-white/10 hover:bg-white/18 text-white border border-white/30 px-gutter-md py-gutter-xs rounded-sm font-label text-label-sm uppercase tracking-wider cursor-pointer transition-colors"
              >
                <Sun className="w-4 h-4 text-leather-gold" aria-hidden="true" />
                <span>Exit Theater Mode (Esc)</span>
              </button>
            </div>
          )}
        </div>

        {/* Dedicated Trailer Verdict Form & Feed (Separate from Movie Verdicts) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start pt-gutter-md">
          <VerdictForm
            id="trailer-rate-form"
            title="Rate The Trailer"
            subtitle="Drop your separate star rating, reaction, and what you want in trailer 2."
            badgeText="TRAILER FEED"
            ratingHeading="Your Trailer Rating"
            verdictLabels={TRAILER_VERDICT_LABELS}
            feedbackLabel="Trailer Reaction"
            feedbackPlaceholder="How did that shot reveal and score hit in the trailer?"
            wishLabel="Next Trailer Wish"
            wishPlaceholder="e.g. More Doctor Doom dialogue in trailer 2"
            wishHint="Tap a sticker below or write what you want shown next"
            quickWishes={TRAILER_QUICK_WISHES}
            submitLabel="Post Trailer Verdict"
            submittingLabel="Posting Trailer Verdict..."
            successMessage="Trailer verdict published live!"
            user={user}
            authReady={authReady}
            isSigningIn={isSigningIn}
            authError={authError}
            onSignIn={onSignIn}
            onSignOut={onSignOut}
            onAddReview={onAddReview}
          />

          <div id="trailer-feed" className="lg:col-span-7 flex flex-col gap-gutter-lg scroll-mt-24">
            <CommunityFeed
              collectionName="trailerVerdicts"
              heading="Trailer Verdicts"
              subtitle="Dedicated reactions and hype scores just for the official trailer."
              loadingText="Loading trailer verdicts..."
              emptyTitle="No trailer verdicts published yet"
              emptySubtitle="Be the first to rate the Avengers: Doomsday trailer."
              wishPrefix="TRAILER WISH"
              reviews={reviews}
              filter={filter}
              onFilterChange={onFilterChange}
              votedIds={votedIds}
              likedIds={likedIds}
              user={user}
              currentUserUid={user?.uid ?? null}
              onSignIn={onSignIn}
              onToggleCosign={onToggleCosign}
              onToggleLike={onToggleLike}
              onAddComment={onAddComment}
              onDeleteComment={onDeleteComment}
              onDeleteReview={onDeleteReview}
              isLoading={isLoading}
              loadError={loadError}
              actionError={actionError}
              onDismissActionError={onDismissActionError}
              onRetryLoad={onRetryLoad}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
