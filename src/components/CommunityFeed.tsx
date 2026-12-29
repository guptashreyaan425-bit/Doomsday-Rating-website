import { useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { Eye, EyeOff, Heart, MessageSquare, RotateCw, Sparkles, Trash2, User, Zap } from 'lucide-react';
import type { VerdictCollectionName } from '../hooks/useVerdictCollection';
import type { FilterMode, Review } from '../types';
import { VerdictComments } from './VerdictComments';

interface CommunityFeedProps {
  collectionName: VerdictCollectionName;
  heading?: string;
  subtitle?: string;
  loadingText?: string;
  emptyTitle?: string;
  emptySubtitle?: string;
  wishPrefix?: string;
  reviews: Review[];
  filter: FilterMode;
  onFilterChange: (mode: FilterMode) => void;
  votedIds: string[];
  likedIds: string[];
  user: FirebaseUser | null;
  currentUserUid: string | null;
  onSignIn: () => Promise<void>;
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

const FILTERS: { mode: FilterMode; label: string; hoverClass: string }[] = [
  { mode: 'all', label: 'All', hoverClass: 'hover:border-emerald-bright' },
  { mode: '5star', label: '5★ Only', hoverClass: 'hover:border-emerald-bright' },
  { mode: 'wishlist', label: 'Wishlists', hoverClass: 'hover:border-leather-gold' },
  { mode: 'clean', label: 'Spoiler-Free', hoverClass: 'hover:border-emerald-bright' },
];

export function CommunityFeed({
  collectionName,
  heading = 'Movie Verdicts',
  subtitle = 'Live theater takes, star ratings, and multiverse wishlists for the movie.',
  loadingText = 'Loading movie verdicts...',
  emptyTitle = 'No movie verdicts published yet',
  emptySubtitle = 'Be the first to drop a rating and wish for Avengers: Doomsday.',
  wishPrefix = 'WISHLIST',
  reviews,
  filter,
  onFilterChange,
  votedIds,
  likedIds,
  user,
  currentUserUid,
  onSignIn,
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
}: CommunityFeedProps) {
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});

  const filteredReviews = reviews.filter((review) => {
    if (filter === '5star') return review.rating === 5;
    if (filter === 'wishlist') return Boolean(review.wishlist.trim());
    if (filter === 'clean') return !review.spoiler;
    return true;
  });

  const counts: Record<FilterMode, number> = {
    all: reviews.length,
    '5star': reviews.filter((r) => r.rating === 5).length,
    wishlist: reviews.filter((r) => Boolean(r.wishlist.trim())).length,
    clean: reviews.filter((r) => !r.spoiler).length,
  };

  const toggleSpoilerReveal = (id: string) => {
    setRevealedSpoilers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b-2 border-metallic-border pb-gutter-md">
        <div>
          <h2 className="font-headline text-headline-lg text-dark-on-surface uppercase">
            {heading}
          </h2>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            {subtitle}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="Filter community reviews">
          {FILTERS.map((item) => {
            const isActive = filter === item.mode;
            return (
              <button
                key={item.mode}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(item.mode)}
                className={`font-label text-label-sm uppercase px-gutter-md py-gutter-xs rounded-full border-2 transition-colors duration-snap ease-snap cursor-pointer whitespace-nowrap tabular-nums ${
                  isActive
                    ? 'border-emerald-bright bg-emerald-bright text-on-emerald-bright'
                    : `border-metallic-border bg-metallic-grey text-on-metallic-grey ${item.hoverClass}`
                }`}
              >
                {item.label} ({counts[item.mode]})
              </button>
            );
          })}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="bg-leather-brown/20 border-2 border-leather-brown rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <p className="font-body text-body-md text-dark-on-surface">{loadError}</p>
          <button
            type="button"
            onClick={onRetryLoad}
            className="inline-flex items-center gap-gutter-xs font-label text-label-sm bg-leather-brown text-on-leather-brown px-gutter-md py-gutter-xs rounded-sm uppercase cursor-pointer whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="bg-leather-brown/20 border-2 border-leather-brown rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <p className="font-body text-body-md text-dark-on-surface">{actionError}</p>
          <button
            type="button"
            onClick={onDismissActionError}
            className="font-label text-label-sm bg-leather-brown text-on-leather-brown px-gutter-md py-gutter-xs rounded-sm uppercase cursor-pointer whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Feed List */}
      <div className="flex flex-col gap-gutter-lg">
        {isLoading ? (
          <div className="bg-metallic-grey border-2 border-metallic-border rounded-md p-gutter-xl text-center">
            <p className="font-label text-label-md text-emerald-bright uppercase">
              {loadingText}
            </p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-[#0D1115]/90 cinema-panel-glass border border-white/12 rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-display font-black text-title-lg text-white uppercase tracking-wide">
              {reviews.length === 0 ? emptyTitle : 'No verdicts match this filter'}
            </p>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              {reviews.length === 0
                ? emptySubtitle
                : 'Switch filters or drop your own take to start the thread.'}
            </p>
            {reviews.length > 0 && (
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className="mt-gutter-xs font-label text-label-sm bg-emerald-bright text-on-emerald-bright px-gutter-md py-gutter-xs rounded-sm uppercase cursor-pointer hover:brightness-110 transition-all"
              >
                Show All Verdicts
              </button>
            )}
          </div>
        ) : (
          filteredReviews.map((review) => {
            const isVoted = votedIds.includes(review.id);
            const isLiked = likedIds.includes(review.id);
            const isCommentsOpen = Boolean(openComments[review.id]);
            const isSpoilerHidden = review.spoiler && !revealedSpoilers[review.id];
            const showAvatarImg = review.avatarUrl && !brokenAvatars[review.id];
            const cardSurface = review.isUserPost
              ? 'bg-[#12181B]/95 cinema-panel-glass text-on-metallic-grey border-emerald-bright/70 animate-card-enter'
              : review.surface === 'container'
                ? 'bg-[#0F1317]/92 cinema-panel-glass text-dark-on-surface border-white/12 hover:border-leather-gold/50 transition-colors'
                : 'bg-[#11161A]/92 cinema-panel-glass text-on-metallic-grey border-white/12 hover:border-emerald-bright/50 transition-colors';

            const ratingPillClass =
              review.rating <= 4 && !review.isUserPost
                ? 'bg-leather-brown text-on-leather-brown'
                : 'bg-emerald-bright text-on-emerald-bright';

            return (
              <article
                key={review.id}
                id={`verdict-${review.id}`}
                className={`border-2 rounded-md p-gutter-lg flex flex-col gap-gutter-md scroll-mt-28 ${cardSurface}`}
              >
                <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-md min-w-0">
                    {showAvatarImg ? (
                      <img
                        src={review.avatarUrl}
                        alt={review.avatarAlt ?? `${review.handle} avatar`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenAvatars((prev) => ({ ...prev, [review.id]: true }))
                        }
                        className={`w-12 h-12 rounded-sm object-cover border-2 shrink-0 ${
                          review.accent === 'gold' ? 'border-leather-gold' : 'border-emerald-bright'
                        }`}
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-sm bg-doom-green border-2 border-emerald-bright flex items-center justify-center shrink-0">
                        <User className="w-6 h-6 text-emerald-bright" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-headline text-title-lg text-on-metallic-grey truncate">
                        {review.handle}
                      </h3>
                      <p className="font-label text-label-md text-dark-on-surface-variant">
                        {review.meta}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <span
                      className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm uppercase whitespace-nowrap ${
                        review.spoiler
                          ? 'bg-leather-brown text-on-leather-brown'
                          : 'bg-doom-green text-on-doom-green border border-emerald-bright'
                      }`}
                    >
                      {review.spoiler ? 'SPOILER TAG' : 'NO SPOILERS'}
                    </span>
                    <span
                      className={`font-label text-label-md px-gutter-sm py-gutter-xs rounded-full tabular-nums whitespace-nowrap ${ratingPillClass}`}
                    >
                      {review.rating.toFixed(1)} / 5.0
                    </span>
                  </div>
                </header>

                {isSpoilerHidden ? (
                  <div className="bg-dark-surface-container-lowest/90 border border-leather-brown rounded-sm p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
                    <p className="font-body text-body-md text-dark-on-surface-variant">
                      Spoiler-tagged verdict hidden to protect your viewing experience.
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleSpoilerReveal(review.id)}
                      className="inline-flex items-center gap-gutter-xs font-label text-label-sm bg-leather-brown text-on-leather-brown px-gutter-sm py-gutter-xs rounded-sm uppercase hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reveal Spoiler</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-gutter-sm">
                    <p className="font-body text-body-md text-on-metallic-grey text-pretty">
                      {review.body}
                    </p>
                    {review.spoiler && (
                      <button
                        type="button"
                        onClick={() => toggleSpoilerReveal(review.id)}
                        className="self-start inline-flex items-center gap-gutter-xs font-label text-label-sm text-dark-on-surface-variant hover:text-dark-secondary uppercase cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hide Spoiler</span>
                      </button>
                    )}
                  </div>
                )}

                {review.wishlist && (
                  <div className="bg-dark-surface-container-lowest border border-leather-gold rounded-sm px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
                    <Sparkles className="w-4 h-4 text-dark-secondary shrink-0" aria-hidden="true" />
                    <p className="font-label text-label-sm text-dark-secondary uppercase">
                      {wishPrefix}: {review.wishlist}
                    </p>
                  </div>
                )}

                <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-metallic-border">
                  <div className="flex flex-wrap items-center gap-gutter-md">
                    <button
                      type="button"
                      aria-pressed={isLiked}
                      onClick={() => onToggleLike(review)}
                      className={`inline-flex items-center gap-gutter-xs font-label text-label-md hover:underline cursor-pointer transition-colors ${
                        isLiked ? 'text-rose-400' : 'text-dark-on-surface-variant hover:text-rose-400'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        {review.likesCount} {review.likesCount === 1 ? 'Like' : 'Likes'}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-expanded={isCommentsOpen}
                      onClick={() =>
                        setOpenComments((prev) => ({
                          ...prev,
                          [review.id]: !prev[review.id],
                        }))
                      }
                      className={`inline-flex items-center gap-gutter-xs font-label text-label-md hover:underline cursor-pointer transition-colors ${
                        isCommentsOpen ? 'text-[#7DD3FC]' : 'text-dark-on-surface-variant hover:text-[#7DD3FC]'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      <span className="tabular-nums">
                        {review.commentsCount} {review.commentsCount === 1 ? 'Comment' : 'Comments'}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isVoted}
                      onClick={() => onToggleCosign(review.id)}
                      className={`inline-flex items-center gap-gutter-xs font-label text-label-md hover:underline cursor-pointer transition-colors ${
                        isVoted ? 'text-dark-secondary' : 'text-emerald-bright'
                      }`}
                    >
                      <Zap
                        className={`w-4 h-4 ${isVoted ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">
                        {review.cosigns} {review.cosigns === 1 ? 'Co-sign' : 'Co-signs'}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`font-label text-label-sm uppercase ${
                        review.isUserPost ? 'text-emerald-bright' : 'text-dark-on-surface-variant'
                      }`}
                    >
                      {review.tag}
                    </span>
                    {Boolean(currentUserUid && review.authorUid === currentUserUid) && (
                      <button
                        type="button"
                        onClick={() => onDeleteReview(review.id)}
                        aria-label={`Delete review by ${review.handle}`}
                        className="inline-flex items-center justify-center text-dark-on-surface-variant hover:text-leather-gold transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </footer>

                {isCommentsOpen && (
                  <VerdictComments
                    collectionName={collectionName}
                    review={review}
                    user={user}
                    onSignIn={onSignIn}
                    onAddComment={onAddComment}
                    onDeleteComment={onDeleteComment}
                  />
                )}
              </article>
            );
          })
        )}
      </div>
    </>
  );
}
