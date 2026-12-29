import type { User } from 'firebase/auth';
import { ExternalLink, Play, Star } from 'lucide-react';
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
  onAddReview: (review: NewReviewInput) => Promise<void>;
  onToggleCosign: (id: string) => void;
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
  onAddReview,
  onToggleCosign,
  onDeleteReview,
  isLoading,
  loadError,
  actionError,
  onDismissActionError,
  onRetryLoad,
}: TrailerSectionProps) {
  return (
    <section
      id="trailer"
      aria-label="Avengers: Doomsday official trailer and trailer verdicts"
      className="border-b-2 border-metallic-border bg-gradient-to-b from-dark-surface-container-lowest via-dark-surface-container-low/80 to-dark-surface-container-lowest"
    >
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-xl md:py-section flex flex-col gap-gutter-xl">
        {/* Header & Direct YouTube Link */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md border-b-2 border-metallic-border pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="self-start inline-flex items-center gap-1.5 bg-doom-green text-on-doom-green border border-emerald-bright px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase tracking-wider">
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              OFFICIAL TRAILER
            </span>
            <h2 className="font-headline text-headline-lg text-dark-on-surface uppercase">
              Watch &amp; Rate The Trailer
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant max-w-prose">
              Separate from movie reviews—watch the Avengers: Doomsday trailer below and drop your dedicated trailer rating.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <a
              href={TRAILER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-gutter-xs bg-leather-brown text-on-leather-brown border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider shadow-[3px_3px_0px_#22B56B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#22B56B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-snap ease-snap whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              <span>Open on YouTube</span>
            </a>

            <a
              href="#trailer-rate-form"
              className="inline-flex items-center justify-center gap-gutter-xs bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider shadow-[3px_3px_0px_#C4CBD2] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#C4CBD2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-snap ease-snap whitespace-nowrap"
            >
              <Star className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Rate Trailer</span>
            </a>
          </div>
        </div>

        {/* Dedicated Live Trailer Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md bg-dark-surface-container-lowest border-2 border-metallic-border rounded-md p-gutter-md shadow-[4px_4px_0px_#0B4F2E]">
          <div>
            <p className="font-headline text-headline-md text-emerald-bright tabular-nums">
              {trailerAvg} ★
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
              Trailer Avg
            </p>
          </div>
          <div>
            <p className="font-headline text-headline-md text-armor-silver tabular-nums">
              {trailerScoreOutOfTen} / 10
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
              Trailer Score
            </p>
          </div>
          <div>
            <p className="font-headline text-headline-md text-dark-secondary tabular-nums">
              {trailerHypePct}%
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
              Trailer Hype
            </p>
          </div>
          <div>
            <p className="font-headline text-headline-md text-dark-on-surface tabular-nums">
              {reviews.length.toLocaleString()}
            </p>
            <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
              Trailer Verdicts
            </p>
          </div>
        </div>

        {/* Trailer Embed */}
        <div className="bg-metallic-grey border-2 border-armor-silver rounded-md p-gutter-sm shadow-[0_20px_48px_rgba(0,0,0,0.85),8px_8px_0px_#0B4F2E]">
          <div className="relative w-full aspect-video rounded-sm overflow-hidden bg-dark-surface-container-lowest">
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
              currentUserUid={user?.uid ?? null}
              onToggleCosign={onToggleCosign}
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
