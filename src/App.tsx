import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackgroundMusic } from './components/BackgroundMusic';
import { BattleArena } from './components/BattleArena';
import { CommunityFeed } from './components/CommunityFeed';
import { DoomPulse } from './components/DoomPulse';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { VerdictForm, type NewReviewInput } from './components/VerdictForm';
import type { BattleStats, Faction, FilterMode, GrantedTitle, PulseItem, Review } from './types';

const STORAGE_KEY_VOTES = 'doomsday_verdict_votes_v1';
const STORAGE_KEY_BATTLE = 'doomsday_verdict_battle_v1';

function loadStoredVotes(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_VOTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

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

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [votedIds, setVotedIds] = useState<string[]>(loadStoredVotes);
  const [battleStats, setBattleStats] = useState<BattleStats>(loadStoredBattle);
  const [filter, setFilter] = useState<FilterMode>('all');
  const inFlightMutationsRef = useRef(0);

  const fetchReviews = useCallback(async (silent = false) => {
    if (silent && inFlightMutationsRef.current > 0) return;
    if (!silent) {
      setIsLoadingReviews(true);
      setLoadError(null);
    }
    try {
      const response = await fetch('/api/reviews', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not load community verdicts.'));
      }
      const data = (await response.json()) as { reviews: Review[] };
      if (inFlightMutationsRef.current === 0 && Array.isArray(data.reviews)) {
        setReviews(data.reviews);
        setLoadError(null);
      }
    } catch (err) {
      if (!silent) {
        const message =
          err instanceof Error ? err.message : 'Could not load community verdicts.';
        setLoadError(message);
      }
    } finally {
      if (!silent) {
        setIsLoadingReviews(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchReviews(false);
  }, [fetchReviews]);

  useEffect(() => {
    const refreshSilently = () => {
      if (!document.hidden) {
        void fetchReviews(true);
      }
    };

    const intervalId = window.setInterval(refreshSilently, 5000);
    window.addEventListener('focus', refreshSilently);
    document.addEventListener('visibilitychange', refreshSilently);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshSilently);
      document.removeEventListener('visibilitychange', refreshSilently);
    };
  }, [fetchReviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_VOTES, JSON.stringify(votedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [votedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_BATTLE, JSON.stringify(battleStats));
    } catch {
      // Ignore storage quota errors
    }
  }, [battleStats]);

  // All headline metrics are derived directly from the live Excel reviews list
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
    inFlightMutationsRef.current += 1;
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not publish your verdict.'));
      }

      const data = (await response.json()) as { review: Review };
      setReviews((prev) => [data.review, ...prev.filter((item) => item.id !== data.review.id)]);
      setFilter('all');
      setLoadError(null);

      // Bring the newly posted verdict card into view in the Community Verdicts feed
      window.requestAnimationFrame(() => {
        document.getElementById('community-feed')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    } finally {
      inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
    }
  };

  const handleToggleCosign = async (id: string) => {
    const alreadyVoted = votedIds.includes(id);
    const delta = alreadyVoted ? -1 : 1;

    setVotedIds((prev) =>
      alreadyVoted ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setReviews((prev) =>
      prev.map((review) =>
        review.id === id
          ? { ...review, cosigns: Math.max(0, review.cosigns + delta) }
          : review
      )
    );

    inFlightMutationsRef.current += 1;
    try {
      const response = await fetch(`/api/reviews/${encodeURIComponent(id)}/cosign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta }),
      });

      if (!response.ok) {
        throw new Error('Failed to update co-sign count.');
      }

      const data = (await response.json()) as { review: Review };
      setReviews((prev) =>
        prev.map((review) => (review.id === id ? data.review : review))
      );
    } catch {
      // Revert optimistic update if Excel write fails
      setVotedIds((prev) =>
        alreadyVoted ? [...prev, id] : prev.filter((item) => item !== id)
      );
      setReviews((prev) =>
        prev.map((review) =>
          review.id === id
            ? { ...review, cosigns: Math.max(0, review.cosigns - delta) }
            : review
        )
      );
    } finally {
      inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
    }
  };

  const handleDeleteReview = async (id: string) => {
    const previousReviews = reviews;
    const previousVotes = votedIds;
    setReviews((prev) => prev.filter((review) => review.id !== id));
    setVotedIds((prev) => prev.filter((item) => item !== id));

    inFlightMutationsRef.current += 1;
    try {
      const response = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Could not delete your verdict.'));
      }
    } catch (err) {
      setReviews(previousReviews);
      setVotedIds(previousVotes);
      setLoadError(
        err instanceof Error ? err.message : 'Could not delete your verdict.'
      );
    } finally {
      inFlightMutationsRef.current = Math.max(0, inFlightMutationsRef.current - 1);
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
          <VerdictForm onAddReview={handleAddReview} />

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
              onToggleCosign={handleToggleCosign}
              onDeleteReview={handleDeleteReview}
              isLoading={isLoadingReviews}
              loadError={loadError}
              onRetryLoad={() => void fetchReviews()}
            />
          </div>
        </section>
      </main>

      <Footer />
      <BackgroundMusic />
    </div>
  );
}
