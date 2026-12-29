import { useEffect, useState } from 'react';
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { Check, Loader2, Shield, Zap } from 'lucide-react';
import {
  db,
  getReadableFirestoreError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { triggerThorThunder } from './ThorThunderEffect';

const THOR_GIF = '/assets/aistudio/1a003ee3c131295bd950d9116ea0b09a_eeceefa5.gif';
const DOOM_GIF = '/assets/aistudio/showing-off-victor-von-doom_66a31765.gif';
const POLL_COLLECTION = 'polls';
const POLL_ID = 'doom_vs_thor';
const STORAGE_KEY_VOTER_ID = 'doomsday_poll_voter_id_v1';
const VOTER_ID_PATTERN = /^guest_[a-zA-Z0-9_-]{16,64}$/;

type PollChoice = 'thor' | 'doom';

function generateGuestVoterId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `guest_${crypto.randomUUID()}`;
  }
  const rand = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}_${Math.random().toString(36).slice(2, 10)}`;
  return `guest_${rand}`;
}

function getOrCreateVoterId(): string {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY_VOTER_ID);
    if (existing && VOTER_ID_PATTERN.test(existing)) {
      return existing;
    }
    const created = generateGuestVoterId();
    window.localStorage.setItem(STORAGE_KEY_VOTER_ID, created);
    return created;
  } catch {
    return generateGuestVoterId();
  }
}

export function DoomVsThorPoll() {
  const [voterId] = useState<string>(() => getOrCreateVoterId());
  const [thorVotes, setThorVotes] = useState(0);
  const [doomVotes, setDoomVotes] = useState(0);
  const [myChoice, setMyChoice] = useState<PollChoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [votingFor, setVotingFor] = useState<PollChoice | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const pollRef = doc(db, POLL_COLLECTION, POLL_ID);
    const unsubscribe = onSnapshot(
      pollRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { thorVotes?: unknown; doomVotes?: unknown };
          setThorVotes(Math.max(0, Number(data.thorVotes) || 0));
          setDoomVotes(Math.max(0, Number(data.doomVotes) || 0));
        } else {
          setThorVotes(0);
          setDoomVotes(0);
        }
        setIsLoading(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, `${POLL_COLLECTION}/${POLL_ID}`);
        } catch (wrapped) {
          setErrorMsg(getReadableFirestoreError(wrapped, 'Could not load live poll results.'));
        }
        setIsLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!VOTER_ID_PATTERN.test(voterId)) return;

    let cancelled = false;
    getDoc(doc(db, POLL_COLLECTION, POLL_ID, 'votes', voterId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const choice = snap.data().choice;
          if (choice === 'thor' || choice === 'doom') {
            setMyChoice(choice);
          }
        } else {
          setMyChoice(null);
        }
      })
      .catch(() => {
        if (!cancelled) setMyChoice(null);
      });

    return () => {
      cancelled = true;
    };
  }, [voterId]);

  const handleVote = async (choice: PollChoice) => {
    if (votingFor) return;
    setErrorMsg(null);
    setStatusMsg(null);

    if (myChoice === choice) {
      setStatusMsg(
        choice === 'thor' ? 'You already voted for Thor.' : 'You already voted for Dr. Doom.'
      );
      return;
    }

    setVotingFor(choice);

    const pollRef = doc(db, POLL_COLLECTION, POLL_ID);
    const voteRef = doc(db, POLL_COLLECTION, POLL_ID, 'votes', voterId);

    try {
      await runTransaction(db, async (transaction) => {
        const pollSnap = await transaction.get(pollRef);
        const voteSnap = await transaction.get(voteRef);

        if (voteSnap.exists() && voteSnap.data().choice === choice) {
          return;
        }

        if (!pollSnap.exists()) {
          transaction.set(pollRef, {
            thorVotes: choice === 'thor' ? 1 : 0,
            doomVotes: choice === 'doom' ? 1 : 0,
            lastVoterId: voterId,
            updatedAt: serverTimestamp(),
          });
          transaction.set(voteRef, {
            voterId,
            choice,
            updatedAt: serverTimestamp(),
          });
          return;
        }

        const currentThor = Math.max(0, Number(pollSnap.data().thorVotes) || 0);
        const currentDoom = Math.max(0, Number(pollSnap.data().doomVotes) || 0);

        if (!voteSnap.exists()) {
          transaction.update(pollRef, {
            thorVotes: choice === 'thor' ? currentThor + 1 : currentThor,
            doomVotes: choice === 'doom' ? currentDoom + 1 : currentDoom,
            lastVoterId: voterId,
            updatedAt: serverTimestamp(),
          });
          transaction.set(voteRef, {
            voterId,
            choice,
            updatedAt: serverTimestamp(),
          });
          return;
        }

        const prevChoice = voteSnap.data().choice as PollChoice;
        const nextThor = Math.max(
          0,
          currentThor + (choice === 'thor' ? 1 : prevChoice === 'thor' ? -1 : 0)
        );
        const nextDoom = Math.max(
          0,
          currentDoom + (choice === 'doom' ? 1 : prevChoice === 'doom' ? -1 : 0)
        );

        transaction.update(pollRef, {
          thorVotes: nextThor,
          doomVotes: nextDoom,
          lastVoterId: voterId,
          updatedAt: serverTimestamp(),
        });
        transaction.update(voteRef, {
          choice,
          updatedAt: serverTimestamp(),
        });
      });

      setMyChoice(choice);
      if (choice === 'thor') {
        triggerThorThunder({ intensity: 'storm', originX: 0.27 });
      }
      setStatusMsg(
        choice === 'thor'
          ? 'Vote locked in for Thor — God of Thunder.'
          : 'Vote locked in for Dr. Doom — Sovereign of Latveria.'
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, `${POLL_COLLECTION}/${POLL_ID}`);
      } catch (wrapped) {
        setErrorMsg(getReadableFirestoreError(wrapped, 'Could not record your vote. Please try again.'));
      }
    } finally {
      setVotingFor(null);
    }
  };

  const totalVotes = thorVotes + doomVotes;
  const thorPct = totalVotes === 0 ? 50 : Math.round((thorVotes / totalVotes) * 100);
  const doomPct = totalVotes === 0 ? 50 : 100 - thorPct;

  return (
    <section
      id="showdown"
      aria-label="Thor vs Dr. Doom live showdown vote"
      className="relative border-b border-metallic-border/80 bg-[#050709] overflow-hidden cinema-letterbox-border"
    >
      {/* Dual Atmospheric Full-Bleed Blurred Cinema Backdrops */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-2 opacity-28 overflow-hidden"
      >
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={THOR_GIF}
            alt=""
            className="w-full h-full object-cover scale-125 blur-3xl saturate-150"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050709]/40 via-transparent to-[#050709]" />
        </div>
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={DOOM_GIF}
            alt=""
            className="w-full h-full object-cover scale-125 blur-3xl saturate-150"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#050709]/40 via-transparent to-[#050709]" />
        </div>
      </div>

      {/* Volumetric Storm Blue vs Latveria Emerald Auras */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-[560px] h-[560px] rounded-full bg-[#38BDF8]/22 blur-[110px] animate-cinema-aura"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 w-[560px] h-[560px] rounded-full bg-emerald-bright/24 blur-[110px] animate-cinema-aura"
        style={{ animationDelay: '-3s' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050709]/85 via-transparent to-[#050709]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 cinema-scanlines opacity-55"
      />

      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-xl md:py-16 relative z-10 flex flex-col gap-gutter-lg md:gap-gutter-xl">
        {/* Dramatic Theatrical Heading */}
        <div className="text-center flex flex-col items-center gap-gutter-sm animate-cinema-hero-in">
          <div className="flex items-center gap-3 font-label text-label-sm uppercase tracking-[0.26em] text-armor-silver/90">
            <span className="hidden sm:inline-block h-px w-10 bg-gradient-to-r from-transparent to-[#38BDF8]" aria-hidden="true" />
            <span>Multiverse Showdown · Live Poll</span>
            <span className="hidden sm:inline-block h-px w-10 bg-gradient-to-l from-transparent to-emerald-bright" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[clamp(2rem,4.6vw,3.75rem)] leading-[1.02] font-black uppercase tracking-tight text-white text-balance drop-shadow-[0_12px_36px_rgba(0,0,0,0.95)]">
            Who Will Win?{' '}
            <span className="bg-gradient-to-b from-[#E0F2FE] via-[#7DD3FC] to-[#0284C7] bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(56,189,248,0.4)]">
              Thor
            </span>{' '}
            <span className="text-dark-on-surface-variant/80 font-bold text-[0.72em] align-middle mx-1">
              vs
            </span>{' '}
            <span className="bg-gradient-to-b from-[#D1FAE5] via-emerald-bright to-doom-green bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(34,181,107,0.42)]">
              Dr. Doom
            </span>
          </h2>
          <p className="font-body text-body-md md:text-body-lg text-dark-on-surface-variant max-w-2xl text-balance">
            Pick your champion and watch the live battle momentum collide in real time as fans vote across every device.
          </p>
        </div>

        {/* Widescreen Face-Off GIF Arena */}
        <div className="relative grid grid-cols-1 md:grid-cols-2 gap-gutter-md md:gap-3 items-stretch">
          {/* Center Collision Rift Beam & VS Emblem (Desktop) */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute left-1/2 -top-4 -bottom-4 -translate-x-1/2 w-[3px] z-20 bg-gradient-to-b from-transparent via-white/85 to-transparent shadow-[0_0_24px_rgba(56,189,248,0.9),0_0_48px_rgba(34,181,107,0.85)]"
          />
          <div
            aria-hidden="true"
            className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 items-center justify-center"
          >
            <div className="absolute w-28 h-28 rounded-full bg-gradient-to-r from-[#38BDF8]/40 via-white/25 to-emerald-bright/40 blur-2xl animate-cinema-aura" />
            <div className="relative w-16 h-16 rounded-sm bg-[#06080B]/95 border border-armor-silver/90 shadow-[0_0_36px_rgba(0,0,0,0.95),0_0_24px_rgba(56,189,248,0.35),0_0_24px_rgba(34,181,107,0.35)] rotate-45 flex items-center justify-center backdrop-blur-md">
              <span className="-rotate-45 font-display text-xl font-black text-white tracking-tighter">
                VS
              </span>
            </div>
          </div>

          {/* THOR Card */}
          <div
            className={`group relative flex flex-col bg-[#080C12]/90 rounded-md overflow-hidden border transition-all duration-300 animate-thor-arc ${
              myChoice === 'thor'
                ? 'border-[#7DD3FC] shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_48px_rgba(56,189,248,0.42)]'
                : 'border-[#38BDF8]/35 hover:border-[#7DD3FC]/90 shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_28px_rgba(56,189,248,0.16)]'
            }`}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050709] cinema-sheen-layer">
              <img
                src={THOR_GIF}
                alt="Thor channeling lightning in Avengers battle"
                className="w-full h-full object-cover object-center animate-ken-burns transition-transform duration-500 group-hover:scale-[1.06]"
              />
              {/* Theatrical Color Grade & Contrast Scrim */}
              <div className="absolute inset-0 bg-gradient-to-tr from-[#082F49]/65 via-transparent to-[#38BDF8]/15 mix-blend-screen pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06090D] via-[#06090D]/30 to-[#06090D]/35 pointer-events-none" />

              <div className="absolute top-gutter-md left-gutter-md right-gutter-md flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm uppercase tracking-[0.2em] text-[#BAE6FD] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  God of Thunder
                </span>
                {myChoice === 'thor' && (
                  <span className="inline-flex items-center gap-1 font-label text-label-sm uppercase bg-[#38BDF8] text-[#051824] px-gutter-sm py-0.5 rounded-sm shadow-[0_0_16px_rgba(56,189,248,0.6)]">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Your Pick
                  </span>
                )}
              </div>

              <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md flex items-end justify-between gap-gutter-sm">
                <div className="flex flex-col">
                  <span className="font-label text-[11px] uppercase tracking-[0.22em] text-[#7DD3FC]/90">
                    Champion 01
                  </span>
                  <h3 className="font-display text-headline-lg md:text-display-md uppercase text-white leading-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
                    Thor
                  </h3>
                </div>
                <span className="font-display text-display-md-mobile md:text-display-md leading-none text-[#7DD3FC] tabular-nums drop-shadow-[0_0_24px_rgba(56,189,248,0.55)]">
                  {isLoading ? '—' : `${thorPct}%`}
                </span>
              </div>
            </div>

            <div className="p-gutter-md md:px-gutter-lg flex items-center justify-between gap-gutter-md border-t border-[#38BDF8]/25 bg-gradient-to-r from-[#082F49]/70 via-[#080C12] to-[#080C12]">
              <div className="flex flex-col">
                <span className="font-label text-label-lg text-white tabular-nums">
                  {isLoading ? '...' : thorVotes.toLocaleString()} {thorVotes === 1 ? 'VOTE' : 'VOTES'}
                </span>
                <span className="font-label text-label-sm text-[#7DD3FC]/80 uppercase tracking-wider">
                  Team Stormbreaker
                </span>
              </div>

              <button
                type="button"
                disabled={votingFor !== null}
                onClick={() => void handleVote('thor')}
                className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-[#7DD3FC] ${
                  myChoice === 'thor'
                    ? 'bg-[#7DD3FC] text-[#051824] shadow-[0_0_24px_rgba(56,189,248,0.6)]'
                    : 'bg-gradient-to-r from-[#0284C7] to-[#38BDF8] hover:brightness-110 text-[#04121D] shadow-[0_8px_24px_rgba(2,132,199,0.45)] hover:-translate-y-0.5'
                }`}
              >
                {votingFor === 'thor' ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
                )}
                <span>{myChoice === 'thor' ? 'Voted Thor' : 'Vote Thor'}</span>
              </button>
            </div>
          </div>

          {/* Mobile VS Divider */}
          <div className="flex md:hidden items-center justify-center gap-3 -my-1 z-10" aria-hidden="true">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#38BDF8]/70" />
            <span className="font-display text-sm font-black bg-[#06080B] border border-armor-silver text-white px-gutter-md py-1 rounded-sm tracking-[0.25em] shadow-[0_0_18px_rgba(0,0,0,0.9)]">
              VS
            </span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-emerald-bright/70" />
          </div>

          {/* DR. DOOM Card */}
          <div
            className={`group relative flex flex-col bg-[#070B09]/90 rounded-md overflow-hidden border transition-all duration-300 ${
              myChoice === 'doom'
                ? 'border-emerald-bright shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_48px_rgba(34,181,107,0.42)]'
                : 'border-emerald-bright/35 hover:border-emerald-bright/90 shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_28px_rgba(34,181,107,0.16)]'
            }`}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050709] cinema-sheen-layer">
              <img
                src={DOOM_GIF}
                alt="Doctor Doom commanding his army in armored green cloak"
                className="w-full h-full object-cover object-center animate-ken-burns-alt transition-transform duration-500 group-hover:scale-[1.06]"
              />
              {/* Theatrical Color Grade & Contrast Scrim */}
              <div className="absolute inset-0 bg-gradient-to-tl from-doom-green/60 via-transparent to-emerald-bright/15 mix-blend-screen pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060908] via-[#060908]/30 to-[#060908]/35 pointer-events-none" />

              <div className="absolute top-gutter-md left-gutter-md right-gutter-md flex items-center justify-between gap-gutter-xs">
                <div>
                  {myChoice === 'doom' && (
                    <span className="inline-flex items-center gap-1 font-label text-label-sm uppercase bg-emerald-bright text-on-emerald-bright px-gutter-sm py-0.5 rounded-sm shadow-[0_0_16px_rgba(34,181,107,0.6)]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Your Pick
                    </span>
                  )}
                </div>
                <span className="font-label text-label-sm uppercase tracking-[0.2em] text-[#9BE5BC] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  Monarch of Latveria
                </span>
              </div>

              <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md flex items-end justify-between gap-gutter-sm">
                <span className="font-display text-display-md-mobile md:text-display-md leading-none text-emerald-bright tabular-nums drop-shadow-[0_0_24px_rgba(34,181,107,0.55)]">
                  {isLoading ? '—' : `${doomPct}%`}
                </span>
                <div className="flex flex-col text-right">
                  <span className="font-label text-[11px] uppercase tracking-[0.22em] text-[#9BE5BC]/90">
                    Champion 02
                  </span>
                  <h3 className="font-display text-headline-lg md:text-display-md uppercase text-white leading-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
                    Dr. Doom
                  </h3>
                </div>
              </div>
            </div>

            <div className="p-gutter-md md:px-gutter-lg flex items-center justify-between gap-gutter-md border-t border-emerald-bright/25 bg-gradient-to-l from-doom-green/70 via-[#070B09] to-[#070B09]">
              <button
                type="button"
                disabled={votingFor !== null}
                onClick={() => void handleVote('doom')}
                className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-emerald-bright ${
                  myChoice === 'doom'
                    ? 'bg-emerald-bright text-on-emerald-bright shadow-[0_0_24px_rgba(34,181,107,0.6)]'
                    : 'bg-gradient-to-r from-emerald-bright to-[#16A34A] hover:brightness-110 text-on-emerald-bright shadow-[0_8px_24px_rgba(34,181,107,0.4)] hover:-translate-y-0.5'
                }`}
              >
                {votingFor === 'doom' ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Shield className="w-4 h-4 fill-current" aria-hidden="true" />
                )}
                <span>{myChoice === 'doom' ? 'Voted Doom' : 'Vote Dr. Doom'}</span>
              </button>

              <div className="flex flex-col text-right">
                <span className="font-label text-label-lg text-white tabular-nums">
                  {isLoading ? '...' : doomVotes.toLocaleString()} {doomVotes === 1 ? 'VOTE' : 'VOTES'}
                </span>
                <span className="font-label text-label-sm text-[#9BE5BC]/80 uppercase tracking-wider">
                  Team Doom
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Glowing Tug-of-War Clash Bar */}
        <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
          <div className="flex items-center justify-between font-label text-label-sm uppercase tabular-nums">
            <span className="text-[#7DD3FC] font-bold">Thor · {isLoading ? '—' : `${thorPct}%`}</span>
            <span className="text-dark-on-surface-variant tracking-wider">
              {isLoading
                ? 'Loading live votes...'
                : totalVotes === 0
                  ? 'No votes yet — cast the first vote'
                  : `${totalVotes.toLocaleString()} Total ${totalVotes === 1 ? 'Vote' : 'Votes'}`}
            </span>
            <span className="text-emerald-bright font-bold">Dr. Doom · {isLoading ? '—' : `${doomPct}%`}</span>
          </div>
          <div className="relative h-3 w-full rounded-full overflow-visible border border-metallic-border/90 bg-[#0A0E12] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] flex">
            <div
              className="h-full rounded-l-full bg-gradient-to-r from-[#0369A1] via-[#0EA5E9] to-[#7DD3FC] shadow-[0_0_20px_rgba(56,189,248,0.65)] transition-all duration-500 ease-out"
              style={{ width: `${thorPct}%` }}
            />
            <div
              className="h-full rounded-r-full bg-gradient-to-r from-emerald-bright via-[#15803D] to-doom-green shadow-[0_0_20px_rgba(34,181,107,0.65)] transition-all duration-500 ease-out"
              style={{ width: `${doomPct}%` }}
            />
            {/* Colliding Energy Seam Spark */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 w-5 h-5 rounded-full bg-white shadow-[0_0_16px_4px_rgba(255,255,255,0.9),0_0_28px_8px_rgba(56,189,248,0.7),0_0_28px_8px_rgba(34,181,107,0.7)] animate-cinema-seam transition-all duration-500 ease-out"
              style={{ left: `${thorPct}%` }}
            />
          </div>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="mx-auto font-label text-label-sm text-on-leather-brown bg-leather-brown/95 border border-leather-gold px-gutter-md py-gutter-sm rounded-sm uppercase text-center shadow-[0_12px_28px_rgba(0,0,0,0.7)]"
          >
            {errorMsg}
          </p>
        )}

        {statusMsg && (
          <p
            role="status"
            className="mx-auto font-label text-label-sm text-on-emerald-bright bg-emerald-bright border border-white/40 px-gutter-md py-gutter-sm rounded-sm uppercase text-center animate-card-enter shadow-[0_0_28px_rgba(34,181,107,0.45)]"
          >
            {statusMsg}
          </p>
        )}
      </div>
    </section>
  );
}
