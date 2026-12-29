import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { db, INTERACTION_CONSTRAINTS } from '../lib/firebase';
import type { VerdictCollectionName } from '../hooks/useVerdictCollection';
import type { Review, VerdictComment } from '../types';

function formatCommentTime(createdAt: number): string {
  const diffSeconds = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
  if (diffSeconds < 60) return 'just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

interface VerdictCommentsProps {
  collectionName: VerdictCollectionName;
  review: Review;
  user: User | null;
  onSignIn: () => Promise<void>;
  onAddComment: (review: Review, body: string) => Promise<void>;
  onDeleteComment: (reviewId: string, commentId: string) => Promise<void>;
}

export function VerdictComments({
  collectionName,
  review,
  user,
  onSignIn,
  onAddComment,
  onDeleteComment,
}: VerdictCommentsProps) {
  const [comments, setComments] = useState<VerdictComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const q = query(
      collection(db, collectionName, review.id, 'comments'),
      orderBy('createdAt', 'asc'),
      limit(INTERACTION_CONSTRAINTS.commentListLimit)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const next: VerdictComment[] = snapshot.docs.map((snap) => {
          const data = snap.data() as Record<string, unknown>;
          const rawTs = data.createdAt;
          const createdAt =
            rawTs instanceof Timestamp
              ? rawTs.toMillis()
              : typeof rawTs === 'number'
                ? rawTs
                : Date.now();
          return {
            id: snap.id,
            verdictId: typeof data.verdictId === 'string' ? data.verdictId : review.id,
            authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
            handle: typeof data.handle === 'string' ? data.handle : '@viewer',
            body: typeof data.body === 'string' ? data.body : '',
            createdAt,
          };
        });
        setComments(next);
        setIsLoading(false);
      },
      () => {
        setErrorMsg('Could not load comments right now.');
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [collectionName, review.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isSending) return;

    setIsSending(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onAddComment(review, draft);
      setDraft('');
      setSuccessMsg(
        review.authorUid && user && review.authorUid !== user.uid
          ? `Sent to ${review.handle}`
          : 'Comment posted'
      );
      window.setTimeout(() => setSuccessMsg(null), 2600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="pt-gutter-md border-t border-white/10 flex flex-col gap-gutter-sm">
      {isLoading ? (
        <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
          Loading replies...
        </p>
      ) : comments.length === 0 ? (
        <p className="font-body text-body-md text-dark-on-surface-variant text-sm">
          No comments yet — reply to {review.handle} below.
        </p>
      ) : (
        <ul className="flex flex-col gap-gutter-xs max-h-64 overflow-y-auto pr-1">
          {comments.map((comment) => {
            const isOwn = Boolean(user && comment.authorUid === user.uid);
            return (
              <li
                key={comment.id}
                className="bg-dark-surface-container-lowest/90 border border-white/10 rounded-sm px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-label text-label-sm text-emerald-bright">
                      {comment.handle}
                    </span>
                    <span className="font-label text-[11px] text-dark-on-surface-variant">
                      {formatCommentTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="font-body text-sm text-dark-on-surface mt-0.5 break-words">
                    {comment.body}
                  </p>
                </div>

                {isOwn && (
                  <button
                    type="button"
                    onClick={() => void onDeleteComment(review.id, comment.id)}
                    aria-label="Delete your comment"
                    className="text-dark-on-surface-variant hover:text-leather-gold transition-colors cursor-pointer shrink-0 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {user ? (
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-1.5">
          <div className="flex items-center gap-gutter-xs">
            <input
              type="text"
              value={draft}
              maxLength={INTERACTION_CONSTRAINTS.commentMaxLength}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Reply to ${review.handle}...`}
              aria-label={`Comment on verdict by ${review.handle}`}
              className="flex-1 min-w-0 bg-dark-surface-container-lowest border border-metallic-border focus:border-emerald-bright rounded-sm px-gutter-sm py-2 font-body text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/70 outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={!draft.trim() || isSending}
              className="inline-flex items-center gap-1.5 bg-emerald-bright hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed text-on-emerald-bright px-gutter-md py-2 rounded-sm font-label text-label-sm uppercase tracking-wider cursor-pointer transition-all shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Send</span>
            </button>
          </div>
          {successMsg && (
            <p role="status" className="font-label text-[11px] text-emerald-bright uppercase">
              {successMsg}
            </p>
          )}
          {errorMsg && (
            <p role="alert" className="font-label text-[11px] text-leather-gold uppercase">
              {errorMsg}
            </p>
          )}
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm bg-dark-surface-container-lowest/80 border border-white/10 rounded-sm px-gutter-md py-gutter-sm">
          <p className="font-body text-sm text-dark-on-surface-variant">
            Sign in with Google to comment and notify {review.handle}.
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="font-label text-label-sm uppercase bg-emerald-bright text-on-emerald-bright px-gutter-md py-1.5 rounded-sm hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
          >
            Sign In
          </button>
        </div>
      )}
    </div>
  );
}
