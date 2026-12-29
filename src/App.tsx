import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BackgroundMusic } from './components/BackgroundMusic';
import { BattleArena } from './components/BattleArena';
import { CinematicBackdrop } from './components/CinematicBackdrop';
import { CinematicReveal } from './components/CinematicReveal';
import { CommunityFeed } from './components/CommunityFeed';
import { DoomArrivalIntro } from './components/DoomArrivalIntro';
import { DoomPulse } from './components/DoomPulse';
import { DoomVsThorPoll } from './components/DoomVsThorPoll';
import { DoomWelcomeSplash } from './components/DoomWelcomeSplash';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ThorThunderEffect, triggerThorThunder } from './components/ThorThunderEffect';
import { TrailerSection } from './components/TrailerSection';
import { VerdictForm } from './components/VerdictForm';
import { useNotifications } from './hooks/useNotifications';
import { useVerdictCollection } from './hooks/useVerdictCollection';
import {
  auth,
  getReadableFirestoreError,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import type { BattleStats, Faction, GrantedTitle, PulseItem } from './types';

const STORAGE_KEY_BATTLE = 'doomsday_verdict_battle_v1';
const STORAGE_KEY_BGM_MUTED = 'doomsday_bgm_muted_v1';

function loadStoredMusicMuted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY_BGM_MUTED) === 'true';
  } catch {
    return false;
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

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showDoomSplash, setShowDoomSplash] = useState(false);
  const [showArrivalIntro, setShowArrivalIntro] = useState(true);
  const [stormEnabled, setStormEnabled] = useState(true);
  const [musicMuted, setMusicMuted] = useState<boolean>(loadStoredMusicMuted);
  const [battleStats, setBattleStats] = useState<BattleStats>(loadStoredBattle);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_BATTLE, JSON.stringify(battleStats));
    } catch {
      // Ignore storage quota errors
    }
  }, [battleStats]);

  const currentUserUid = user?.uid ?? null;
  const inbox = useNotifications(currentUserUid);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_BGM_MUTED, String(musicMuted));
    } catch {
      // Ignore storage quota errors
    }
  }, [musicMuted]);

  // Separate Firestore collection: Movie Verdicts (/verdicts)
  const movie = useVerdictCollection({
    collectionName: 'verdicts',
    metaLabel: 'MOVIE VERDICT',
    tagLabel: 'MOVIE POST',
    accent: 'green',
    surface: 'metallic',
    feedElementId: 'community-feed',
    formElementId: 'rate-form',
    currentUserUid,
    loadErrorFallback: 'Could not load movie verdicts.',
    publishErrorFallback: 'Movie verdict not published. Please try again.',
  });

  // Separate Firestore collection: Trailer Verdicts (/trailerVerdicts)
  const trailer = useVerdictCollection({
    collectionName: 'trailerVerdicts',
    metaLabel: 'TRAILER VERDICT',
    tagLabel: 'TRAILER POST',
    accent: 'gold',
    surface: 'container',
    feedElementId: 'trailer-feed',
    formElementId: 'trailer-rate-form',
    currentUserUid,
    loadErrorFallback: 'Could not load trailer verdicts.',
    publishErrorFallback: 'Trailer verdict not published. Please try again.',
  });

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
      setShowDoomSplash(true);
    } catch (err) {
      setAuthError(
        getReadableFirestoreError(err, 'Google sign-in failed. Please allow pop-ups and try again.')
      );
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleCloseSplash = useCallback(() => {
    setShowDoomSplash(false);
  }, []);

  const handleCloseIntro = useCallback(() => {
    setShowArrivalIntro(false);
    if (stormEnabled) {
      window.setTimeout(() => {
        triggerThorThunder({ intensity: 'storm', originX: 0.25 });
      }, 120);
    }
  }, [stormEnabled]);

  const handleToggleStorm = useCallback(() => {
    setStormEnabled((prev) => {
      const next = !prev;
      if (next) {
        triggerThorThunder({ intensity: 'heavy', originX: 0.28 });
      }
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicMuted((prev) => !prev);
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(getReadableFirestoreError(err, 'Could not sign out cleanly.'));
    }
  }, []);

  const wishlistEntries = useMemo(() => {
    const seen = new Set<string>();
    const items: { id: string; text: string; handle: string }[] = [];
    for (const review of movie.reviews) {
      const cleaned = review.wishlist.trim();
      if (!cleaned) continue;
      const key = cleaned.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({ id: review.id, text: cleaned, handle: review.handle });
    }
    return items;
  }, [movie.reviews]);

  const pulseItems: PulseItem[] = useMemo(() => {
    return movie.reviews.map((post) => {
      const quoteText = post.body.length > 68 ? `${post.body.slice(0, 68)}...` : post.body;
      return {
        id: `pulse-${post.id}`,
        handle: post.handle,
        rating: `${post.rating.toFixed(1)} ★`,
        quote: `"${quoteText}"`,
        time: formatRelativeTime(post.createdAt),
        rate: `${movie.reviews.length} ${movie.reviews.length === 1 ? 'VERDICT' : 'VERDICTS'} // ${movie.stats.totalCosigns} CO-SIGNS`,
      };
    });
  }, [movie.reviews, movie.stats.totalCosigns]);

  const handleRecordWin = (winner: Faction, title: GrantedTitle) => {
    setBattleStats((prev) => ({
      doomWins: winner === 'doom' ? prev.doomWins + 1 : prev.doomWins,
      avengersWins: winner === 'avengers' ? prev.avengersWins + 1 : prev.avengersWins,
      grantedTitle: title,
    }));
  };

  const handleFilterWishlists = () => {
    movie.setFilter('wishlist');
    document.getElementById('community-feed')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div id="top" className="relative min-h-screen flex flex-col text-dark-on-surface font-body selection:bg-emerald-bright selection:text-on-emerald-bright">
      <CinematicBackdrop />
      <ThorThunderEffect enabled={stormEnabled && !showArrivalIntro} />
      <Navbar
        totalReviews={movie.reviews.length + trailer.reviews.length}
        stormEnabled={stormEnabled}
        onToggleStorm={handleToggleStorm}
        musicMuted={musicMuted}
        onToggleMusic={handleToggleMusic}
        isSignedIn={Boolean(user)}
        notifications={inbox.notifications}
        unreadCount={inbox.unreadCount}
        notificationsLoading={inbox.isLoading}
        onMarkNotificationRead={(id) => void inbox.markAsRead(id)}
        onMarkAllNotificationsRead={() => void inbox.markAllRead()}
        onDeleteNotification={(id) => void inbox.deleteNotification(id)}
      />

      <main className="relative flex-1">
        <DoomVsThorPoll />

        <CinematicReveal>
          <HeroSection
            communityAvg={movie.stats.avg}
            heroScoreOutOfTen={movie.stats.scoreOutOfTen}
            doomHypePct={movie.stats.hypePct}
            wishlistCount={movie.stats.wishlistCount}
            totalReviews={movie.reviews.length}
          />
        </CinematicReveal>

        {/* Dedicated Official Trailer & Trailer Verdict Section (/trailerVerdicts) */}
        <CinematicReveal>
          <TrailerSection
            user={user}
            authReady={authReady}
            isSigningIn={isSigningIn}
            authError={authError}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            reviews={trailer.reviews}
            trailerAvg={trailer.stats.avg}
            trailerScoreOutOfTen={trailer.stats.scoreOutOfTen}
            trailerHypePct={trailer.stats.hypePct}
            filter={trailer.filter}
            onFilterChange={trailer.setFilter}
            votedIds={trailer.votedIds}
            likedIds={trailer.likedIds}
            onAddReview={trailer.addReview}
            onToggleCosign={(id) => void trailer.toggleCosign(id)}
            onToggleLike={(review) => void trailer.toggleLike(review)}
            onAddComment={trailer.addComment}
            onDeleteComment={trailer.deleteComment}
            onDeleteReview={(id) => void trailer.deleteReview(id)}
            isLoading={trailer.isLoading}
            loadError={trailer.loadError}
            actionError={trailer.actionError}
            onDismissActionError={trailer.dismissActionError}
            onRetryLoad={trailer.retryLoad}
          />
        </CinematicReveal>

        <CinematicReveal>
          <BattleArena battleStats={battleStats} onRecordWin={handleRecordWin} />
        </CinematicReveal>

        {/* Separate Movie Verdict Section (/verdicts) */}
        <CinematicReveal>
          <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <VerdictForm
              user={user}
              authReady={authReady}
              isSigningIn={isSigningIn}
              authError={authError}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onAddReview={movie.addReview}
            />

            <div id="community-feed" className="lg:col-span-7 flex flex-col gap-gutter-lg scroll-mt-24">
              <DoomPulse
                items={pulseItems}
                latestWishlists={wishlistEntries.slice(0, 4)}
                onSelectWishlistFilter={handleFilterWishlists}
              />
              <CommunityFeed
                collectionName="verdicts"
                reviews={movie.reviews}
                filter={movie.filter}
                onFilterChange={movie.setFilter}
                votedIds={movie.votedIds}
                likedIds={movie.likedIds}
                user={user}
                currentUserUid={currentUserUid}
                onSignIn={handleSignIn}
                onToggleCosign={(id) => void movie.toggleCosign(id)}
                onToggleLike={(review) => void movie.toggleLike(review)}
                onAddComment={movie.addComment}
                onDeleteComment={movie.deleteComment}
                onDeleteReview={(id) => void movie.deleteReview(id)}
                isLoading={movie.isLoading}
                loadError={movie.loadError}
                actionError={movie.actionError}
                onDismissActionError={movie.dismissActionError}
                onRetryLoad={movie.retryLoad}
              />
            </div>
          </section>
        </CinematicReveal>
      </main>

      <Footer />
      <BackgroundMusic muted={musicMuted} />
      {showArrivalIntro && <DoomArrivalIntro onClose={handleCloseIntro} />}
      <DoomWelcomeSplash
        user={user}
        visible={showDoomSplash}
        onClose={handleCloseSplash}
      />
    </div>
  );
}
