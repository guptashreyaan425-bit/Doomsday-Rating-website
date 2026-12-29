import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Loader2, LogOut, Send, Sparkles, Star } from 'lucide-react';
import { QUICK_WISHES, VERDICT_LABELS } from '../data/seed';
import { VERDICT_CONSTRAINTS } from '../lib/firebase';

export interface NewReviewInput {
  handle: string;
  rating: number;
  body: string;
  wishlist: string;
  spoiler: boolean;
}

interface VerdictFormProps {
  id?: string;
  title?: string;
  subtitle?: string;
  badgeText?: string;
  ratingHeading?: string;
  verdictLabels?: Record<number, string>;
  feedbackLabel?: string;
  feedbackPlaceholder?: string;
  wishLabel?: string;
  wishPlaceholder?: string;
  wishHint?: string;
  quickWishes?: { label: string; value: string }[];
  submitLabel?: string;
  submittingLabel?: string;
  successMessage?: string;
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAddReview: (review: NewReviewInput) => Promise<void>;
}

function suggestHandle(user: User | null): string {
  const base = (user?.displayName || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  const trimmed = base.slice(0, VERDICT_CONSTRAINTS.handleMaxLength - 1);
  return trimmed ? `@${trimmed}` : '';
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function VerdictForm({
  id = 'rate-form',
  title = 'Drop Your Movie Verdict',
  subtitle = 'Lock in your star rating, hot take, and Doomsday wishlist.',
  badgeText = 'MOVIE FEED',
  ratingHeading = 'Your Doom Rating',
  verdictLabels = VERDICT_LABELS,
  feedbackLabel = 'Movie Feedback',
  feedbackPlaceholder = 'How did RDJ as Doctor Doom hit? Drop your honest theater reaction...',
  wishLabel = 'Doomsday Wishlist',
  wishPlaceholder = 'e.g. God Emperor Doom white suit reveal',
  wishHint = 'Tap a sticker below or write your own scene wish',
  quickWishes = QUICK_WISHES,
  submitLabel = 'Post Movie Verdict',
  submittingLabel = 'Posting Verdict...',
  successMessage = 'Movie verdict published live!',
  user,
  authReady,
  isSigningIn,
  authError,
  onSignIn,
  onSignOut,
  onAddReview,
}: VerdictFormProps) {
  const [selectedRating, setSelectedRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [handle, setHandle] = useState('');
  const [feedback, setFeedback] = useState('');
  const [wishlist, setWishlist] = useState('');
  const [spoiler, setSpoiler] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);

  const wishlistInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (user && !handle.trim()) {
      const suggested = suggestHandle(user);
      if (suggested) setHandle(suggested);
    }
  }, [user, handle]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const displayedRating = hoverRating ?? selectedRating;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!user) {
      setSubmitError('Sign in with Google first to publish your verdict.');
      return;
    }

    const rawHandle = handle.trim();
    const formattedHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    if (
      formattedHandle.length < VERDICT_CONSTRAINTS.handleMinLength ||
      formattedHandle.length > VERDICT_CONSTRAINTS.handleMaxLength ||
      !VERDICT_CONSTRAINTS.handlePattern.test(formattedHandle)
    ) {
      setSubmitError(
        'Handle must be 1–31 characters using only letters, numbers, dots, underscores, or hyphens.'
      );
      return;
    }

    const trimmedFeedback = feedback.trim();
    if (
      trimmedFeedback.length < VERDICT_CONSTRAINTS.bodyMinLength ||
      trimmedFeedback.length > VERDICT_CONSTRAINTS.bodyMaxLength
    ) {
      setSubmitError('Review feedback must be between 1 and 1,000 characters.');
      return;
    }

    const trimmedWishlist = wishlist.trim();
    if (trimmedWishlist.length > VERDICT_CONSTRAINTS.wishlistMaxLength) {
      setSubmitError('Wishlist must be 240 characters or fewer.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setToastVisible(false);

    try {
      await onAddReview({
        handle: formattedHandle,
        rating: selectedRating,
        body: trimmedFeedback,
        wishlist: trimmedWishlist,
        spoiler,
      });

      setFeedback('');
      setWishlist('');
      setSpoiler(false);
      setSelectedRating(5);
      setHoverRating(null);
      setToastVisible(true);

      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToastVisible(false), 3600);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Verdict not published. Please try again.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHintId = `${id}-handle-hint`;
  const wishHintId = `${id}-wishlist-hint`;

  return (
    <div id={id} className="lg:col-span-5 lg:sticky lg:top-24 scroll-mt-24">
      <div className="bg-gradient-to-b from-metallic-grey via-dark-surface-container to-dark-surface-container-lowest text-on-metallic-grey border-2 border-metallic-border rounded-md p-gutter-lg shadow-[0_20px_48px_rgba(0,0,0,0.85),6px_6px_0px_#0B4F2E] flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md border-b border-metallic-border pb-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-on-metallic-grey uppercase">
              {title}
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              {subtitle}
            </p>
          </div>
          <span className="bg-leather-brown text-on-leather-brown border-2 border-dark-surface-container-lowest px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm uppercase -rotate-2 shrink-0 whitespace-nowrap">
            {badgeText}
          </span>
        </div>

        {/* Auth bar inside form (does not hide the public website) */}
        {authReady && (
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm bg-dark-surface-container-lowest border border-metallic-border rounded-sm px-gutter-md py-gutter-sm">
            {user ? (
              <>
                <span className="font-label text-label-sm text-emerald-bright uppercase truncate">
                  Ready to publish
                </span>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center gap-1 font-label text-label-sm text-dark-on-surface-variant hover:text-dark-secondary uppercase cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                  Sign in to post &amp; co-sign
                </span>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => {
                    setSubmitError(null);
                    void onSignIn();
                  }}
                  className="inline-flex items-center gap-gutter-xs bg-white text-[#1f1f1f] border border-[#dadce0] hover:bg-[#f7f8f8] px-gutter-md py-1.5 rounded-sm font-label text-label-sm uppercase transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap"
                >
                  {isSigningIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <GoogleIcon />
                  )}
                  <span>Sign in with Google</span>
                </button>
              </>
            )}
          </div>
        )}

        {authError && (
          <p
            role="alert"
            className="font-label text-label-sm text-on-leather-brown bg-leather-brown border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-sm rounded-sm uppercase"
          >
            {authError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          {/* Interactive 5-Star Rating Component */}
          <div className="bg-dark-surface-container-lowest border-2 border-emerald-bright rounded-sm p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-emerald-bright uppercase">
                {ratingHeading}
              </span>
              <span className="font-label text-label-md bg-doom-green text-on-doom-green border border-emerald-bright px-gutter-sm py-gutter-xs rounded-full tabular-nums">
                {selectedRating.toFixed(1)} / 5.0
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Movie rating from 1 to 5 stars"
              onMouseLeave={() => setHoverRating(null)}
              className="flex items-center justify-between gap-gutter-xs py-gutter-xs"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= displayedRating;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={selectedRating === star}
                    aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    onMouseEnter={() => setHoverRating(star)}
                    onClick={() => setSelectedRating(star)}
                    className="group p-gutter-xs rounded-sm border-2 border-transparent hover:border-emerald-bright focus-visible:outline-2 focus-visible:outline-emerald-bright transition-transform duration-snap ease-snap active:scale-95 cursor-pointer"
                  >
                    <Star
                      className={`w-8 h-8 transition-colors ${
                        active
                          ? 'text-emerald-bright fill-emerald-bright'
                          : 'text-metallic-border fill-transparent'
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <p className="font-label text-label-sm text-dark-secondary uppercase tracking-wider">
              {verdictLabels[selectedRating]}
            </p>
          </div>

          {/* Handle Input */}
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-emerald-bright uppercase">
              Your Handle
            </span>
            <input
              type="text"
              required
              maxLength={VERDICT_CONSTRAINTS.handleMaxLength}
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@doom_enjoyer"
              aria-describedby={handleHintId}
              className="w-full bg-dark-surface-container-lowest text-dark-on-surface placeholder-dark-on-surface-variant border-2 border-metallic-border rounded-sm px-gutter-md py-gutter-sm font-body text-body-md focus:border-emerald-bright focus:ring-0 focus:outline-none transition-colors duration-snap ease-snap"
            />
            <span id={handleHintId} className="font-label text-label-sm text-dark-on-surface-variant">
              Displayed on your verdict card
            </span>
          </label>

          {/* Feedback Textarea */}
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-emerald-bright uppercase">
              {feedbackLabel}
            </span>
            <textarea
              rows={3}
              required
              maxLength={VERDICT_CONSTRAINTS.bodyMaxLength}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={feedbackPlaceholder}
              className="w-full bg-dark-surface-container-lowest text-dark-on-surface placeholder-dark-on-surface-variant border-2 border-metallic-border rounded-sm px-gutter-md py-gutter-sm font-body text-body-md focus:border-emerald-bright focus:ring-0 focus:outline-none transition-colors duration-snap ease-snap resize-y"
            />
          </label>

          {/* Doomsday Wishlist Input */}
          <div className="flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-secondary uppercase">
                {wishLabel}
              </span>
              <div className="relative flex items-center">
                <Sparkles
                  className="w-4 h-4 absolute left-gutter-md text-dark-secondary pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={wishlistInputRef}
                  type="text"
                  maxLength={VERDICT_CONSTRAINTS.wishlistMaxLength}
                  value={wishlist}
                  onChange={(e) => setWishlist(e.target.value)}
                  placeholder={wishPlaceholder}
                  aria-describedby={wishHintId}
                  className="w-full bg-dark-surface-container-lowest text-dark-on-surface placeholder-dark-on-surface-variant border-2 border-metallic-border rounded-sm pl-10 pr-gutter-md py-gutter-sm font-body text-body-md focus:border-leather-gold focus:ring-0 focus:outline-none transition-colors duration-snap ease-snap"
                />
              </div>
              <span
                id={wishHintId}
                className="font-label text-label-sm text-dark-on-surface-variant"
              >
                {wishHint}
              </span>
            </label>

            {/* Quick Wishlist Chips */}
            <div className="flex flex-wrap gap-gutter-xs">
              {quickWishes.map((chip) => (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    setWishlist(chip.value);
                    wishlistInputRef.current?.focus();
                  }}
                  className="font-label text-label-sm bg-dark-surface-container-high text-dark-on-surface border border-metallic-border px-gutter-sm py-gutter-xs rounded-full hover:border-leather-gold hover:text-dark-secondary transition-colors duration-snap ease-snap cursor-pointer whitespace-nowrap"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Spoiler Checkbox */}
          <div className="flex items-center justify-between gap-gutter-md pt-gutter-xs">
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={spoiler}
                onChange={(e) => setSpoiler(e.target.checked)}
                className="w-4 h-4 rounded-sm bg-dark-surface-container-lowest border-2 border-metallic-border accent-leather-brown focus:ring-emerald-bright cursor-pointer"
              />
              <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                Contains Spoilers
              </span>
            </label>
          </div>

          {/* Submit Button */}
          {user ? (
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-gutter-sm bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-lg py-gutter-md rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[4px_4px_0px_#8C4F23] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#8C4F23] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bright transition-transform duration-snap ease-snap cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isSubmitting ? submittingLabel : submitLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isSigningIn || !authReady}
              onClick={() => {
                setSubmitError(null);
                void onSignIn();
              }}
              className="w-full inline-flex items-center justify-center gap-gutter-sm bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-lg py-gutter-md rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[4px_4px_0px_#8C4F23] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#8C4F23] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bright transition-transform duration-snap ease-snap cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {isSigningIn ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <GoogleIcon />
              )}
              <span>{isSigningIn ? 'Signing In...' : 'Sign in with Google to Post'}</span>
            </button>
          )}

          {submitError && (
            <p
              role="alert"
              className="font-label text-label-sm text-on-leather-brown bg-leather-brown border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-sm rounded-sm text-center uppercase"
            >
              {submitError}
            </p>
          )}

          {toastVisible && (
            <p
              role="status"
              className="font-label text-label-md text-on-emerald-bright bg-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-sm rounded-sm text-center uppercase animate-card-enter"
            >
              {successMessage}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
