import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  buildPublicHandle,
  db,
  getReadableFirestoreError,
  handleFirestoreError,
  INTERACTION_CONSTRAINTS,
  OperationType,
  VERDICT_CONSTRAINTS,
} from '../lib/firebase';
import type { NewReviewInput } from '../components/VerdictForm';
import type { FilterMode, Review } from '../types';

export type VerdictCollectionName = 'verdicts' | 'trailerVerdicts';

function mapDocToReview(
  id: string,
  data: Record<string, unknown>,
  currentUid: string | null
): Review {
  const rawCreatedAt = data.createdAt;
  const createdAt =
    rawCreatedAt instanceof Timestamp
      ? rawCreatedAt.toMillis()
      : typeof rawCreatedAt === 'number'
        ? rawCreatedAt
        : Date.now();
  const authorUid = typeof data.authorUid === 'string' ? data.authorUid : undefined;
  const ratingNum = Number(data.rating);
  const cosignsNum = Number(data.cosigns);
  const likesNum = Number(data.likesCount);
  const commentsNum = Number(data.commentsCount);

  return {
    id,
    handle: typeof data.handle === 'string' ? data.handle : '@anon',
    meta: typeof data.meta === 'string' ? data.meta : 'LIVE VERDICT',
    rating: Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, Math.round(ratingNum))) : 5,
    body: typeof data.body === 'string' ? data.body : '',
    wishlist: typeof data.wishlist === 'string' ? data.wishlist : '',
    spoiler: Boolean(data.spoiler),
    cosigns: Number.isFinite(cosignsNum) ? Math.max(0, Math.round(cosignsNum)) : 0,
    likesCount: Number.isFinite(likesNum) ? Math.max(0, Math.round(likesNum)) : 0,
    commentsCount: Number.isFinite(commentsNum) ? Math.max(0, Math.round(commentsNum)) : 0,
    tag: typeof data.tag === 'string' ? data.tag : 'NEW POST',
    accent: data.accent === 'gold' ? 'gold' : 'green',
    surface: data.surface === 'container' ? 'container' : 'metallic',
    authorUid,
    isUserPost: Boolean(currentUid && authorUid && authorUid === currentUid),
    createdAt,
  };
}

function makeSnippet(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return 'Verdict';
  if (trimmed.length <= INTERACTION_CONSTRAINTS.notificationSnippetMaxLength) return trimmed;
  return `${trimmed.slice(0, INTERACTION_CONSTRAINTS.notificationSnippetMaxLength - 1).trimEnd()}…`;
}

interface UseVerdictCollectionOptions {
  collectionName: VerdictCollectionName;
  metaLabel: string;
  tagLabel: string;
  accent: 'green' | 'gold';
  surface: 'metallic' | 'container';
  feedElementId: string;
  formElementId: string;
  currentUserUid: string | null;
  loadErrorFallback: string;
  publishErrorFallback: string;
}

export function useVerdictCollection({
  collectionName,
  metaLabel,
  tagLabel,
  accent,
  surface,
  feedElementId,
  formElementId,
  currentUserUid,
  loadErrorFallback,
  publishErrorFallback,
}: UseVerdictCollectionOptions) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    setIsLoading(true);
    setLoadError(null);

    const verdictsQuery = query(
      collection(db, collectionName),
      orderBy('createdAt', 'desc'),
      limit(VERDICT_CONSTRAINTS.listLimit)
    );

    const unsubscribe = onSnapshot(
      verdictsQuery,
      (snapshot) => {
        const nextReviews = snapshot.docs.map((snap) =>
          mapDocToReview(
            snap.id,
            snap.data() as Record<string, unknown>,
            auth.currentUser?.uid ?? null
          )
        );
        setReviews(nextReviews);
        setLoadError(null);
        setIsLoading(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, collectionName);
        } catch (wrapped) {
          setLoadError(getReadableFirestoreError(wrapped, loadErrorFallback));
        }
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [collectionName, loadErrorFallback, retryNonce]);

  const reviewIdsKey = useMemo(() => reviews.map((r) => r.id).join(','), [reviews]);

  useEffect(() => {
    if (!currentUserUid || !reviewIdsKey) {
      setVotedIds([]);
      setLikedIds([]);
      return;
    }

    let cancelled = false;
    const ids = reviewIdsKey.split(',').filter(Boolean);

    Promise.all([
      Promise.all(
        ids.map(async (id) => {
          try {
            const snap = await getDoc(doc(db, collectionName, id, 'cosigns', currentUserUid));
            return snap.exists() ? id : null;
          } catch {
            return null;
          }
        })
      ),
      Promise.all(
        ids.map(async (id) => {
          try {
            const snap = await getDoc(doc(db, collectionName, id, 'likes', currentUserUid));
            return snap.exists() ? id : null;
          } catch {
            return null;
          }
        })
      ),
    ]).then(([cosignResults, likeResults]) => {
      if (!cancelled) {
        setVotedIds(cosignResults.filter((id): id is string => Boolean(id)));
        setLikedIds(likeResults.filter((id): id is string => Boolean(id)));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [collectionName, currentUserUid, reviewIdsKey]);

  const stats = useMemo(() => {
    if (reviews.length === 0) {
      return {
        avg: '0.0',
        scoreOutOfTen: '0.0',
        hypePct: 0,
        totalCosigns: 0,
        wishlistCount: 0,
      };
    }
    const ratingSum = reviews.reduce((sum, r) => sum + r.rating, 0);
    const avg = ratingSum / reviews.length;
    return {
      avg: avg.toFixed(1),
      scoreOutOfTen: (avg * 2).toFixed(1),
      hypePct: Math.round((ratingSum / (reviews.length * 5)) * 100),
      totalCosigns: reviews.reduce((sum, r) => sum + (Number(r.cosigns) || 0), 0),
      wishlistCount: reviews.filter((r) => Boolean(r.wishlist.trim())).length,
    };
  }, [reviews]);

  const addReview = useCallback(
    async (input: NewReviewInput): Promise<void> => {
      const activeUser = auth.currentUser;
      if (!activeUser) {
        throw new Error('Sign in with Google before publishing a verdict.');
      }
      if (!activeUser.emailVerified) {
        throw new Error('Your Google account email must be verified to publish verdicts.');
      }

      const payload = {
        handle: input.handle.slice(0, VERDICT_CONSTRAINTS.handleMaxLength),
        meta: metaLabel.slice(0, VERDICT_CONSTRAINTS.metaMaxLength),
        rating: Math.min(5, Math.max(1, Math.round(input.rating))),
        body: input.body.slice(0, VERDICT_CONSTRAINTS.bodyMaxLength),
        wishlist: input.wishlist.toUpperCase().slice(0, VERDICT_CONSTRAINTS.wishlistMaxLength),
        spoiler: Boolean(input.spoiler),
        cosigns: 0,
        likesCount: 0,
        commentsCount: 0,
        tag: tagLabel.slice(0, VERDICT_CONSTRAINTS.tagMaxLength),
        accent,
        surface,
        authorUid: activeUser.uid,
        createdAt: serverTimestamp(),
      };

      try {
        await addDoc(collection(db, collectionName), payload);
        setFilter('all');
        setLoadError(null);
        setActionError(null);

        window.requestAnimationFrame(() => {
          document.getElementById(feedElementId)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, collectionName);
        } catch (wrapped) {
          throw new Error(getReadableFirestoreError(wrapped, publishErrorFallback));
        }
      }
    },
    [accent, collectionName, feedElementId, metaLabel, publishErrorFallback, surface, tagLabel]
  );

  const toggleCosign = useCallback(
    async (id: string) => {
      const activeUser = auth.currentUser;
      if (!activeUser) {
        setActionError('Sign in with Google in the verdict form to co-sign reviews.');
        document.getElementById(formElementId)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        return;
      }

      setActionError(null);
      const alreadyVoted = votedIds.includes(id);
      const verdictRef = doc(db, collectionName, id);
      const cosignRef = doc(db, collectionName, id, 'cosigns', activeUser.uid);
      const batch = writeBatch(db);

      if (alreadyVoted) {
        batch.update(verdictRef, { cosigns: increment(-1) });
        batch.delete(cosignRef);
      } else {
        batch.update(verdictRef, { cosigns: increment(1) });
        batch.set(cosignRef, {
          userId: activeUser.uid,
          verdictId: id,
          createdAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        setVotedIds((prev) =>
          alreadyVoted ? prev.filter((item) => item !== id) : [...prev, id]
        );
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${collectionName}/${id}`);
        } catch (wrapped) {
          setActionError(
            getReadableFirestoreError(wrapped, 'Could not update co-sign vote. Please try again.')
          );
        }
      }
    },
    [collectionName, formElementId, votedIds]
  );

  const toggleLike = useCallback(
    async (review: Review) => {
      const activeUser = auth.currentUser;
      if (!activeUser) {
        setActionError('Sign in with Google to like verdicts and notify the author.');
        document.getElementById(formElementId)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        return;
      }
      if (!activeUser.emailVerified) {
        setActionError('Your Google account email must be verified to like verdicts.');
        return;
      }

      setActionError(null);
      const alreadyLiked = likedIds.includes(review.id);
      const verdictRef = doc(db, collectionName, review.id);
      const likeRef = doc(db, collectionName, review.id, 'likes', activeUser.uid);
      const batch = writeBatch(db);

      if (alreadyLiked) {
        batch.update(verdictRef, { likesCount: increment(-1) });
        batch.delete(likeRef);
      } else {
        batch.update(verdictRef, { likesCount: increment(1) });
        batch.set(likeRef, {
          userId: activeUser.uid,
          verdictId: review.id,
          createdAt: serverTimestamp(),
        });

        // Notify the verdict author atomically when liking someone else's verdict
        if (review.authorUid && review.authorUid !== activeUser.uid) {
          const notifRef = doc(collection(db, 'notifications'));
          batch.set(notifRef, {
            recipientUid: review.authorUid,
            senderUid: activeUser.uid,
            senderHandle: buildPublicHandle(activeUser),
            type: 'like',
            verdictCollection: collectionName,
            verdictId: review.id,
            verdictSnippet: makeSnippet(review.body),
            commentText: '',
            read: false,
            createdAt: serverTimestamp(),
          });
        }
      }

      try {
        await batch.commit();
        setLikedIds((prev) =>
          alreadyLiked ? prev.filter((item) => item !== review.id) : [...prev, review.id]
        );
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, `${collectionName}/${review.id}/likes`);
        } catch (wrapped) {
          setActionError(
            getReadableFirestoreError(wrapped, 'Could not update like. Please try again.')
          );
        }
      }
    },
    [collectionName, formElementId, likedIds]
  );

  const addComment = useCallback(
    async (review: Review, rawBody: string): Promise<void> => {
      const activeUser = auth.currentUser;
      if (!activeUser) {
        throw new Error('Sign in with Google to comment on this verdict.');
      }
      if (!activeUser.emailVerified) {
        throw new Error('Your Google account email must be verified to post comments.');
      }

      const body = rawBody.trim().slice(0, INTERACTION_CONSTRAINTS.commentMaxLength);
      if (!body) {
        throw new Error('Write a short comment before sending.');
      }

      const senderHandle = buildPublicHandle(activeUser);
      const verdictRef = doc(db, collectionName, review.id);
      const commentRef = doc(collection(db, collectionName, review.id, 'comments'));
      const batch = writeBatch(db);

      batch.update(verdictRef, { commentsCount: increment(1) });
      batch.set(commentRef, {
        verdictId: review.id,
        authorUid: activeUser.uid,
        handle: senderHandle,
        body,
        createdAt: serverTimestamp(),
      });

      // Deliver comment straight to the verdict author's inbox atomically
      if (review.authorUid && review.authorUid !== activeUser.uid) {
        const notifRef = doc(collection(db, 'notifications'));
        batch.set(notifRef, {
          recipientUid: review.authorUid,
          senderUid: activeUser.uid,
          senderHandle,
          type: 'comment',
          verdictCollection: collectionName,
          verdictId: review.id,
          verdictSnippet: makeSnippet(review.body),
          commentText: body.slice(0, INTERACTION_CONSTRAINTS.notificationCommentMaxLength),
          read: false,
          createdAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, `${collectionName}/${review.id}/comments`);
        } catch (wrapped) {
          throw new Error(getReadableFirestoreError(wrapped, 'Could not post comment. Please try again.'));
        }
      }
    },
    [collectionName]
  );

  const deleteComment = useCallback(
    async (reviewId: string, commentId: string) => {
      const activeUser = auth.currentUser;
      if (!activeUser) {
        setActionError('Sign in with Google to delete your comment.');
        return;
      }

      setActionError(null);
      const verdictRef = doc(db, collectionName, reviewId);
      const commentRef = doc(db, collectionName, reviewId, 'comments', commentId);
      const batch = writeBatch(db);

      batch.update(verdictRef, { commentsCount: increment(-1) });
      batch.delete(commentRef);

      try {
        await batch.commit();
      } catch (error) {
        try {
          handleFirestoreError(
            error,
            OperationType.DELETE,
            `${collectionName}/${reviewId}/comments/${commentId}`
          );
        } catch (wrapped) {
          setActionError(
            getReadableFirestoreError(wrapped, 'Could not delete comment. Please try again.')
          );
        }
      }
    },
    [collectionName]
  );

  const deleteReview = useCallback(
    async (id: string) => {
      const activeUser = auth.currentUser;
      if (!activeUser) {
        setActionError('Sign in with Google to delete your verdict.');
        return;
      }

      setActionError(null);
      try {
        await deleteDoc(doc(db, collectionName, id));
        setVotedIds((prev) => prev.filter((item) => item !== id));
        setLikedIds((prev) => prev.filter((item) => item !== id));
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${id}`);
        } catch (wrapped) {
          setActionError(
            getReadableFirestoreError(wrapped, 'Could not delete your verdict. Please try again.')
          );
        }
      }
    },
    [collectionName]
  );

  const retryLoad = useCallback(() => setRetryNonce((prev) => prev + 1), []);
  const dismissActionError = useCallback(() => setActionError(null), []);

  return {
    reviews,
    isLoading,
    loadError,
    actionError,
    votedIds,
    likedIds,
    filter,
    setFilter,
    stats,
    addReview,
    toggleCosign,
    toggleLike,
    addComment,
    deleteComment,
    deleteReview,
    retryLoad,
    dismissActionError,
  };
}
