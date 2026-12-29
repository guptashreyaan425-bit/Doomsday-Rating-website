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
  db,
  getReadableFirestoreError,
  handleFirestoreError,
  OperationType,
  VERDICT_CONSTRAINTS,
} from '../lib/firebase';
import type { NewReviewInput } from '../components/VerdictForm';
import type { FilterMode, Review } from '../types';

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

  return {
    id,
    handle: typeof data.handle === 'string' ? data.handle : '@anon',
    meta: typeof data.meta === 'string' ? data.meta : 'LIVE VERDICT',
    rating: Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, Math.round(ratingNum))) : 5,
    body: typeof data.body === 'string' ? data.body : '',
    wishlist: typeof data.wishlist === 'string' ? data.wishlist : '',
    spoiler: Boolean(data.spoiler),
    cosigns: Number.isFinite(cosignsNum) ? Math.max(0, Math.round(cosignsNum)) : 0,
    tag: typeof data.tag === 'string' ? data.tag : 'NEW POST',
    accent: data.accent === 'gold' ? 'gold' : 'green',
    surface: data.surface === 'container' ? 'container' : 'metallic',
    authorUid,
    isUserPost: Boolean(currentUid && authorUid && authorUid === currentUid),
    createdAt,
  };
}

interface UseVerdictCollectionOptions {
  collectionName: string;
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
      return;
    }

    let cancelled = false;
    const ids = reviewIdsKey.split(',').filter(Boolean);

    Promise.all(
      ids.map(async (id) => {
        try {
          const snap = await getDoc(doc(db, collectionName, id, 'cosigns', currentUserUid));
          return snap.exists() ? id : null;
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (!cancelled) {
        setVotedIds(results.filter((id): id is string => Boolean(id)));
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
    filter,
    setFilter,
    stats,
    addReview,
    toggleCosign,
    deleteReview,
    retryLoad,
    dismissActionError,
  };
}
