import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Loader2, Send, Sparkles, Star } from 'lucide-react';
import { QUICK_WISHES, VERDICT_LABELS } from '../data/seed';

export interface NewReviewInput {
  handle: string;
  rating: number;
  body: string;
  wishlist: string;
  spoiler: boolean;
}

interface VerdictFormProps {
  onAddReview: (review: NewReviewInput) => Promise<void>;
}

export function VerdictForm({ onAddReview }: VerdictFormProps) {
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
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const displayedRating = hoverRating ?? selectedRating;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedFeedback = feedback.trim();
    if (!trimmedFeedback || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await onAddReview({
        handle: handle.trim() || '@doom_enjoyer',
        rating: selectedRating,
        body: trimmedFeedback,
        wishlist: wishlist.trim(),
        spoiler,
      });

      setHandle('');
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
        err instanceof Error ? err.message : 'Could not publish your verdict. Please try again.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="rate-form" className="lg:col-span-5 lg:sticky lg:top-24">
      <div className="bg-gradient-to-b from-metallic-grey via-dark-surface-container to-dark-surface-container-lowest text-on-metallic-grey border-2 border-metallic-border rounded-md p-gutter-lg shadow-[0_20px_48px_rgba(0,0,0,0.85),6px_6px_0px_#0B4F2E] flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md border-b border-metallic-border pb-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-on-metallic-grey uppercase">
              Drop Your Verdict
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Lock in your star rating, hot take, and Doomsday wishlist.
            </p>
          </div>
          <span className="bg-leather-brown text-on-leather-brown border-2 border-dark-surface-container-lowest px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm uppercase -rotate-2 shrink-0 whitespace-nowrap">
            LIVE FEED
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          {/* Interactive 5-Star Rating Component */}
          <div className="bg-dark-surface-container-lowest border-2 border-emerald-bright rounded-sm p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-emerald-bright uppercase">
                Your Doom Rating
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
              {VERDICT_LABELS[selectedRating]}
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
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@doom_enjoyer"
              aria-describedby="input-handle-hint"
              className="w-full bg-dark-surface-container-lowest text-dark-on-surface placeholder-dark-on-surface-variant border-2 border-metallic-border rounded-sm px-gutter-md py-gutter-sm font-body text-body-md focus:border-emerald-bright focus:ring-0 focus:outline-none transition-colors duration-snap ease-snap"
            />
            <span id="input-handle-hint" className="font-label text-label-sm text-dark-on-surface-variant">
              Displayed on your community verdict card
            </span>
          </label>

          {/* Movie Feedback Textarea */}
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-emerald-bright uppercase">
              Movie Feedback
            </span>
            <textarea
              rows={3}
              required
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="How did RDJ as Doctor Doom hit? Drop your honest theater reaction..."
              className="w-full bg-dark-surface-container-lowest text-dark-on-surface placeholder-dark-on-surface-variant border-2 border-metallic-border rounded-sm px-gutter-md py-gutter-sm font-body text-body-md focus:border-emerald-bright focus:ring-0 focus:outline-none transition-colors duration-snap ease-snap resize-y"
            />
          </label>

          {/* Doomsday Wishlist Input */}
          <div className="flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-dark-secondary uppercase">
                Doomsday Wishlist
              </span>
              <div className="relative flex items-center">
                <Sparkles
                  className="w-4 h-4 absolute left-gutter-md text-dark-secondary pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={wishlistInputRef}
                  type="text"
                  value={wishlist}
                  onChange={(e) => setWishlist(e.target.value)}
                  placeholder="e.g. God Emperor Doom white suit reveal"
                  aria-describedby="input-wishlist-hint"
                  className="w-full bg-dark-surface-container-lowest text-dark-on-surface placeholder-dark-on-surface-variant border-2 border-metallic-border rounded-sm pl-10 pr-gutter-md py-gutter-sm font-body text-body-md focus:border-leather-gold focus:ring-0 focus:outline-none transition-colors duration-snap ease-snap"
                />
              </div>
              <span
                id="input-wishlist-hint"
                className="font-label text-label-sm text-dark-on-surface-variant"
              >
                Tap a sticker below or write your own scene wish
              </span>
            </label>

            {/* Quick Wishlist Chips */}
            <div className="flex flex-wrap gap-gutter-xs">
              {QUICK_WISHES.map((chip) => (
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
            <span>{isSubmitting ? 'Posting Verdict...' : 'Post Verdict'}</span>
          </button>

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
              Verdict locked &amp; posted to the feed!
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
