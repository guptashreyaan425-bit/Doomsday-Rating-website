import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { Check, Loader2, Shield, Zap } from 'lucide-react';
import {
  auth,
  db,
  getReadableFirestoreError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

const THOR_GIF = '/assets/aistudio/1a003ee3c131295bd950d9116ea0b09a_eeceefa5.gif';
const DOOM_GIF = '/assets/aistudio/showing-off-victor-von-doom_66a31765.gif';
const POLL_COLLECTION = 'polls';
const POLL_ID = 'doom_vs_thor';

type PollChoice = 'thor' | 'doom';

interface DoomVsThorPollProps {
  user: User | null;
  onSignIn: () => Promise<void>;
}

export function DoomVsThorPoll({ user, onSignIn }: DoomVsThorPollProps) {
  const [thorVotes, setThorVotes] = useState(0);
  const [doomVotes, setDoomVotes] = useState(0);
  const [myChoice, setMyChoice] = useState<PollChoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [votingFor, setVotingFor] = useState<PollChoice | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const currentUid = user?.uid ?? null;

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
    if (!currentUid) {
      setMyChoice(null);
      return;
    }

    let cancelled = false;
    getDoc(doc(db, POLL_COLLECTION, POLL_ID, 'votes', currentUid))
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
  }, [currentUid]);

  const handleVote = async (choice: PollChoice) => {
    if (votingFor) return;
    setErrorMsg(null);
    setStatusMsg(null);

    let activeUser = auth.currentUser;
    if (!activeUser) {
      try {
        await onSignIn();
      } catch {
        return;
      }
      activeUser = auth.currentUser;
      if (!activeUser) return;
    }

    if (!activeUser.emailVerified) {
      setErrorMsg('Please sign in with a verified Google account to cast your vote.');
      return;
    }

    if (myChoice === choice) {
      setStatusMsg(
        choice === 'thor' ? 'You already voted for Thor.' : 'You already voted for Dr. Doom.'
      );
      return;
    }

    setVotingFor(choice);

    const pollRef = doc(db, POLL_COLLECTION, POLL_ID);
    const voteRef = doc(db, POLL_COLLECTION, POLL_ID, 'votes', activeUser.uid);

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
            updatedAt: serverTimestamp(),
          });
          transaction.set(voteRef, {
            userId: activeUser.uid,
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
            updatedAt: serverTimestamp(),
          });
          transaction.set(voteRef, {
            userId: activeUser.uid,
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
          updatedAt: serverTimestamp(),
        });
        transaction.update(voteRef, {
          choice,
          updatedAt: serverTimestamp(),
        });
      });

      setMyChoice(choice);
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
      className="relative border-b-2 border-metallic-border bg-dark-surface-container-lowest overflow-hidden"
    >
      {/* Split Cinematic Atmosphere: Storm Blue (Left) vs Latveria Emerald (Right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-[#38BDF8]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-[480px] h-[480px] rounded-full bg-emerald-bright/20 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-xl md:py-section relative z-10 flex flex-col gap-gutter-lg">
        {/* Dramatic Heading */}
        <div className="text-center flex flex-col items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-1.5 bg-dark-surface-container border-2 border-armor-silver/70 text-armor-silver px-gutter-md py-gutter-xs rounded-full font-label text-label-sm uppercase tracking-widest">
            <Zap className="w-3.5 h-3.5 text-emerald-bright fill-current" aria-hidden="true" />
            Multiverse Showdown // Live Poll
          </span>
          <h2 className="font-display text-display-md-mobile md:text-display-md uppercase tracking-tight text-dark-on-surface text-balance drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
            Who Will Win?{' '}
            <span className="text-[#7DD3FC]">Thor</span>{' '}
            <span className="text-dark-on-surface-variant">vs</span>{' '}
            <span className="text-emerald-bright">Dr. Doom</span>
          </h2>
          <p className="font-body text-body-md text-dark-on-surface-variant max-w-xl">
            Pick your champion and watch the live battle momentum shift as fans vote across every device.
          </p>
        </div>

        {/* Face-Off GIF Arena */}
        <div className="relative grid grid-cols-1 md:grid-cols-2 gap-gutter-md md:gap-gutter-lg items-stretch">
          {/* Center VS Emblem on Desktop */}
          <div
            aria-hidden="true"
            className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-16 h-16 rounded-sm bg-dark-surface-container-lowest border-2 border-armor-silver shadow-[0_0_32px_rgba(0,0,0,0.9),4px_4px_0px_#0B4F2E] rotate-45 items-center justify-center"
          >
            <span className="-rotate-45 font-display text-xl font-black text-dark-on-surface tracking-tighter">
              VS
            </span>
          </div>

          {/* THOR Card */}
          <div
            className={`group relative flex flex-col bg-dark-surface-container-low rounded-md overflow-hidden border-2 transition-all duration-150 ${
              myChoice === 'thor'
                ? 'border-[#38BDF8] shadow-[0_0_36px_rgba(56,189,248,0.45),6px_6px_0px_#0C4A6E]'
                : 'border-metallic-border hover:border-[#38BDF8] shadow-[0_18px_40px_rgba(0,0,0,0.8),4px_4px_0px_#0C4A6E]'
            }`}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-dark-surface-container-lowest">
              <img
                src={THOR_GIF}
                alt="Thor channeling lightning in Avengers battle"
                className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container-lowest via-dark-surface-container-lowest/25 to-transparent pointer-events-none" />
              <div className="absolute top-gutter-sm left-gutter-sm flex items-center gap-gutter-xs">
                <span className="font-label text-label-sm uppercase bg-dark-surface-container-lowest/90 text-[#7DD3FC] border border-[#38BDF8]/80 px-gutter-sm py-0.5 rounded-sm">
                  God of Thunder
                </span>
                {myChoice === 'thor' && (
                  <span className="inline-flex items-center gap-1 font-label text-label-sm uppercase bg-[#38BDF8] text-[#082F49] px-gutter-sm py-0.5 rounded-sm">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Your Pick
                  </span>
                )}
              </div>
              <div className="absolute bottom-gutter-sm left-gutter-md right-gutter-md flex items-end justify-between gap-gutter-sm">
                <h3 className="font-display text-headline-lg uppercase text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                  Thor
                </h3>
                <span className="font-headline text-headline-md text-[#7DD3FC] tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  {isLoading ? '—' : `${thorPct}%`}
                </span>
              </div>
            </div>

            <div className="p-gutter-md flex items-center justify-between gap-gutter-md border-t border-metallic-border bg-gradient-to-r from-[#082F49]/60 to-dark-surface-container-lowest">
              <div className="flex flex-col">
                <span className="font-label text-label-lg text-white tabular-nums">
                  {isLoading ? '...' : thorVotes.toLocaleString()} {thorVotes === 1 ? 'VOTE' : 'VOTES'}
                </span>
                <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                  Team Stormbreaker
                </span>
              </div>

              <button
                type="button"
                disabled={votingFor !== null}
                onClick={() => void handleVote('thor')}
                className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider border-2 border-dark-surface-container-lowest transition-transform duration-snap ease-snap cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-wait ${
                  myChoice === 'thor'
                    ? 'bg-[#38BDF8] text-[#082F49] shadow-[3px_3px_0px_#E6EBF0]'
                    : 'bg-[#0EA5E9] hover:bg-[#38BDF8] text-[#051824] shadow-[3px_3px_0px_#C4CBD2] hover:-translate-x-0.5 hover:-translate-y-0.5'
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

          {/* Mobile VS Pill */}
          <div className="flex md:hidden items-center justify-center -my-2 z-10" aria-hidden="true">
            <span className="font-display text-sm font-black bg-dark-surface-container-lowest border-2 border-armor-silver text-dark-on-surface px-gutter-md py-1 rounded-full tracking-widest">
              VS
            </span>
          </div>

          {/* DR. DOOM Card */}
          <div
            className={`group relative flex flex-col bg-dark-surface-container-low rounded-md overflow-hidden border-2 transition-all duration-150 ${
              myChoice === 'doom'
                ? 'border-emerald-bright shadow-[0_0_36px_rgba(34,181,107,0.45),6px_6px_0px_#0B4F2E]'
                : 'border-metallic-border hover:border-emerald-bright shadow-[0_18px_40px_rgba(0,0,0,0.8),4px_4px_0px_#0B4F2E]'
            }`}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-dark-surface-container-lowest">
              <img
                src={DOOM_GIF}
                alt="Doctor Doom commanding his army in armored green cloak"
                className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container-lowest via-dark-surface-container-lowest/25 to-transparent pointer-events-none" />
              <div className="absolute top-gutter-sm right-gutter-sm flex items-center gap-gutter-xs">
                {myChoice === 'doom' && (
                  <span className="inline-flex items-center gap-1 font-label text-label-sm uppercase bg-emerald-bright text-on-emerald-bright px-gutter-sm py-0.5 rounded-sm">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Your Pick
                  </span>
                )}
                <span className="font-label text-label-sm uppercase bg-dark-surface-container-lowest/90 text-emerald-bright border border-emerald-bright/80 px-gutter-sm py-0.5 rounded-sm">
                  Monarch of Latveria
                </span>
              </div>
              <div className="absolute bottom-gutter-sm left-gutter-md right-gutter-md flex items-end justify-between gap-gutter-sm">
                <span className="font-headline text-headline-md text-emerald-bright tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  {isLoading ? '—' : `${doomPct}%`}
                </span>
                <h3 className="font-display text-headline-lg uppercase text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                  Dr. Doom
                </h3>
              </div>
            </div>

            <div className="p-gutter-md flex items-center justify-between gap-gutter-md border-t border-metallic-border bg-gradient-to-l from-doom-green/60 to-dark-surface-container-lowest">
              <button
                type="button"
                disabled={votingFor !== null}
                onClick={() => void handleVote('doom')}
                className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider border-2 border-dark-surface-container-lowest transition-transform duration-snap ease-snap cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-wait ${
                  myChoice === 'doom'
                    ? 'bg-emerald-bright text-on-emerald-bright shadow-[3px_3px_0px_#E6EBF0]'
                    : 'bg-emerald-bright/95 hover:bg-emerald-bright text-on-emerald-bright shadow-[3px_3px_0px_#C4CBD2] hover:-translate-x-0.5 hover:-translate-y-0.5'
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
                <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                  Team Doom
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Tug-of-War Clash Bar */}
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between font-label text-label-sm uppercase tabular-nums">
            <span className="text-[#7DD3FC]">Thor {isLoading ? '—' : `${thorPct}%`}</span>
            <span className="text-dark-on-surface-variant">
              {isLoading
                ? 'Loading live votes...'
                : totalVotes === 0
                  ? 'No votes yet — cast the first vote'
                  : `${totalVotes.toLocaleString()} Total ${totalVotes === 1 ? 'Vote' : 'Votes'}`}
            </span>
            <span className="text-emerald-bright">Dr. Doom {isLoading ? '—' : `${doomPct}%`}</span>
          </div>
          <div className="h-3.5 w-full rounded-sm overflow-hidden border-2 border-metallic-border bg-dark-surface-container flex">
            <div
              className="h-full bg-gradient-to-r from-[#0284C7] to-[#7DD3FC] transition-all duration-300"
              style={{ width: `${thorPct}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-emerald-bright to-doom-green transition-all duration-300"
              style={{ width: `${doomPct}%` }}
            />
          </div>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="mx-auto font-label text-label-sm text-on-leather-brown bg-leather-brown border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-sm rounded-sm uppercase text-center"
          >
            {errorMsg}
          </p>
        )}

        {statusMsg && (
          <p
            role="status"
            className="mx-auto font-label text-label-sm text-on-emerald-bright bg-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-sm rounded-sm uppercase text-center animate-card-enter"
          >
            {statusMsg}
          </p>
        )}
      </div>
    </section>
  );
}
