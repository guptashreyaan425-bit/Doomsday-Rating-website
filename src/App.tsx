import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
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
import { BackgroundMusic } from './components/BackgroundMusic';
import { BattleArena } from './components/BattleArena';
import { CommunityFeed } from './components/CommunityFeed';
import { DoomPulse } from './components/DoomPulse';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { VerdictForm, type NewReviewInput } from './components/VerdictForm';
import {
  auth,
  db,
  getReadableFirestoreError,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  VERDICT_CONSTRAINTS,
} from './lib/firebase';
import type { BattleStats, Faction, FilterMode, GrantedTitle, PulseItem, Review } from './types';

const STORAGE_KEY_BATTLE = 'doomsday_verdict_battle_v1';
const VERDICTS_COLLECTION = 'verdicts';

function loadStoredBattle(): BattleStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_BATTLE);
    if (!raw) return { doomWins: 0, avengersWins: 0 };
    const parsed = JSON.parse(raw) as BattleStats;
    const validTitle: GrantedTitle | undefined =
      parsed.grantedTitle === 'Thor' || parsed.grantedTitle === 'Iron Man'
        ? parsed.grantedTitle
        : undefined;
    return {
      doomWins: Number(parsed.doomWins) || 0,
      avengersWins: Number(parsed.avengersWins) || 0,
      grantedTitle: validTitle,
    };
  } catch {
    return { doomWins: 0, avengersWins: 0 };
  }
}

function formatRelativeTime(createdAt: number): string {
  const diffSeconds = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
  if (diffSeconds < 60) return 'JUST NOW';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}M AGO`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}H AGO`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}D AGO`;
}

function mapDocToReview(id: string, data: Record<string, unknown>, currentUid: string | null): Review {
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

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [battleStats, setBattleStats] = useState<BattleStats>(loadStoredBattle);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setVotedIds([]);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    setIsLoadingReviews(true);
    setLoadError(null);

    const verdictsQuery = query(
      collection(db, VERDICTS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(VERDICT_CONSTRAINTS.listLimit)
    );

    const unsubscribe = onSnapshot(
      verdictsQuery,
      (snapshot) => {
        const nextReviews = snapshot.docs.map((snap) =>
          mapDocToReview(snap.id, snap.data() as Record<string, unknown>, auth.currentUser?.uid ?? null)
        );
        setReviews(nextReviews);
        setLoadError(null);
        setIsLoadingReviews(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, VERDICTS_COLLECTION);
        } catch (wrapped) {
          setLoadError(
            getReadableFirestoreError(wrapped, 'Could not load community verdicts.')
          );
        }
        setIsLoadingReviews(false);
      }
    );

    return unsubscribe;
  }, [retryNonce]);

  // Sync the signed-in user's co-sign vote markers (one getDoc per loaded verdict; zero index required)
  const reviewIdsKey = useMemo(() => reviews.map((r) => r.id).join(','), [reviews]);
  const currentUserUid = user?.uid ?? null;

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
          const snap = await getDoc(doc(db, VERDICTS_COLLECTION, id, 'cosigns', currentUserUid));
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
  }, [currentUserUid, reviewIdsKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_BATTLE, JSON.stringify(battleStats));
    } catch {
      // Ignore storage quota errors
    }
  }, [battleStats]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setActionError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        getReadableFirestoreError(err, 'Google sign-in failed. Please allow pop-ups and try again.')
      );
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setActionError(null);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(getReadableFirestoreError(err, 'Could not sign out cleanly.'));
    }
  }, []);

  // All headline metrics are calculated strictly from real persisted Firestore documents
  const totalReviews = reviews.length;

  const totalCosigns = useMemo(
    () => reviews.reduce((sum, r) => sum + (Number(r.cosigns) || 0), 0),
    [reviews]
  );

  const wishlistEntries = useMemo(() => {
    const seen = new Set<string>();
    const items: { id: string; text: string; handle: string }[] = [];
    for (const review of reviews) {
      const cleaned = review.wishlist.trim();
      if (!cleaned) continue;
      const key = cleaned.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({ id: review.id, text: cleaned, handle: review.handle });
    }
    return items;
  }, [reviews]);

  const wishlistCount = useMemo(
    () => reviews.filter((r) => Boolean(r.wishlist.trim())).length,
    [reviews]
  );

  const { communityAvg, heroScoreOutOfTen, doomHypePct } = useMemo(() => {
    if (reviews.length === 0) {
      return {
        communityAvg: '0.0',
        heroScoreOutOfTen: '0.0',
        doomHypePct: 0,
      };
    }
    const ratingSum = reviews.reduce((sum, r) => sum + r.rating, 0);
    const avg = ratingSum / reviews.length;
    return {
      communityAvg: avg.toFixed(1),
      heroScoreOutOfTen: (avg * 2).toFixed(1),
      doomHypePct: Math.round((ratingSum / (reviews.length * 5)) * 100),
    };
  }, [reviews]);

  const pulseItems: PulseItem[] = useMemo(() => {
    return reviews.map((post) => {
      const quoteText = post.body.length > 68 ? `${post.body.slice(0, 68)}...` : post.body;
      return {
        id: `pulse-${post.id}`,
        handle: post.handle,
        rating: `${post.rating.toFixed(1)} ★`,
        quote: `"${quoteText}"`,
        time: formatRelativeTime(post.createdAt),
        rate: `${totalReviews} ${totalReviews === 1 ? 'VERDICT' : 'VERDICTS'} // ${totalCosigns} CO-SIGNS`,
      };
    });
  }, [reviews, totalReviews, totalCosigns]);

  const handleAddReview = async (input: NewReviewInput): Promise<void> => {
    const activeUser = auth.currentUser;
    if (!activeUser) {
      throw new Error('Sign in with Google before publishing a verdict.');
    }
    if (!activeUser.emailVerified) {
      throw new Error('Your Google account email must be verified to publish verdicts.');
    }

    const payload = {
      handle: input.handle.slice(0, VERDICT_CONSTRAINTS.handleMaxLength),
      meta: 'LIVE VERDICT',
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      body: input.body.slice(0, VERDICT_CONSTRAINTS.bodyMaxLength),
      wishlist: input.wishlist.toUpperCase().slice(0, VERDICT_CONSTRAINTS.wishlistMaxLength),
      spoiler: Boolean(input.spoiler),
      cosigns: 0,
      tag: 'NEW POST',
      accent: 'green' as const,
      surface: 'metallic' as const,
      authorUid: activeUser.uid,
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, VERDICTS_COLLECTION), payload);
      setFilter('all');
      setLoadError(null);
      setActionError(null);

      window.requestAnimationFrame(() => {
        document.getElementById('community-feed')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, VERDICTS_COLLECTION);
      } catch (wrapped) {
        throw new Error(
          getReadableFirestoreError(wrapped, 'Verdict not published. Please try again.')
        );
      }
    }
  };

  const handleToggleCosign = async (id: string) => {
    const activeUser = auth.currentUser;
    if (!activeUser) {
      setActionError('Sign in with Google in the verdict form to co-sign reviews.');
      document.getElementById('rate-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setActionError(null);
    const alreadyVoted = votedIds.includes(id);
    const verdictRef = doc(db, VERDICTS_COLLECTION, id);
    const cosignRef = doc(db, VERDICTS_COLLECTION, id, 'cosigns', activeUser.uid);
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
        handleFirestoreError(error, OperationType.WRITE, `${VERDICTS_COLLECTION}/${id}`);
      } catch (wrapped) {
        setActionError(
          getReadableFirestoreError(wrapped, 'Could not update co-sign vote. Please try again.')
        );
      }
    }
  };

  const handleDeleteReview = async (id: string) => {
    const activeUser = auth.currentUser;
    if (!activeUser) {
      setActionError('Sign in with Google to delete your verdict.');
      return;
    }

    setActionError(null);
    try {
      await deleteDoc(doc(db, VERDICTS_COLLECTION, id));
      setVotedIds((prev) => prev.filter((item) => item !== id));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `${VERDICTS_COLLECTION}/${id}`);
      } catch (wrapped) {
        setActionError(
          getReadableFirestoreError(wrapped, 'Could not delete your verdict. Please try again.')
        );
      }
    }
  };

  const handleRecordWin = (winner: Faction, title: GrantedTitle) => {
    setBattleStats((prev) => ({
      doomWins: winner === 'doom' ? prev.doomWins + 1 : prev.doomWins,
      avengersWins: winner === 'avengers' ? prev.avengersWins + 1 : prev.avengersWins,
      grantedTitle: title,
    }));
  };

  const handleFilterWishlists = () => {
    setFilter('wishlist');
    document.getElementById('community-feed')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div id="top" className="min-h-screen flex flex-col text-dark-on-surface font-body selection:bg-emerald-bright selection:text-on-emerald-bright">
      <Navbar totalReviews={totalReviews} />

      <main className="flex-1">
        <HeroSection
          communityAvg={communityAvg}
          heroScoreOutOfTen={heroScoreOutOfTen}
          doomHypePct={doomHypePct}
          wishlistCount={wishlistCount}
          totalReviews={totalReviews}
        />

        <BattleArena battleStats={battleStats} onRecordWin={handleRecordWin} />

        {/* Main Interactive Workspace: Submission Form + Community Feed */}
        <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-xl md:py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <VerdictForm
            user={user}
            authReady={authReady}
            isSigningIn={isSigningIn}
            authError={authError}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onAddReview={handleAddReview}
          />

          <div id="community-feed" className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <DoomPulse
              items={pulseItems}
              latestWishlists={wishlistEntries.slice(0, 4)}
              onSelectWishlistFilter={handleFilterWishlists}
            />
            <CommunityFeed
              reviews={reviews}
              filter={filter}
              onFilterChange={setFilter}
              votedIds={votedIds}
              currentUserUid={currentUserUid}
              onToggleCosign={(id) => void handleToggleCosign(id)}
              onDeleteReview={(id) => void handleDeleteReview(id)}
              isLoading={isLoadingReviews}
              loadError={loadError}
              actionError={actionError}
              onDismissActionError={() => setActionError(null)}
              onRetryLoad={() => setRetryNonce((prev) => prev + 1)}
            />
          </div>
        </section>
      </main>

      <Footer />
      <BackgroundMusic />
    </div>
  );
}
