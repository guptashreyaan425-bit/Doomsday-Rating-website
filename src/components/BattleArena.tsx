import { useEffect, useRef, useState } from 'react';
import { Award, RotateCcw, Shield, Zap } from 'lucide-react';
import type { BattleStats, Faction, GrantedTitle } from '../types';

interface BattleArenaProps {
  battleStats: BattleStats;
  onRecordWin: (winner: Faction, title: GrantedTitle) => void;
}

const WIN_TARGET = 10;
const VICTORY_TITLES: GrantedTitle[] = ['Thor', 'Iron Man'];

function getRandomVictoryTitle(): GrantedTitle {
  return VICTORY_TITLES[Math.floor(Math.random() * VICTORY_TITLES.length)];
}

export function BattleArena({ battleStats, onRecordWin }: BattleArenaProps) {
  const [allegiance, setAllegiance] = useState<Faction | null>(null);
  const [showFactionOverlay, setShowFactionOverlay] = useState(true);
  const [avengersHits, setAvengersHits] = useState(0);
  const [doomHits, setDoomHits] = useState(0);
  const [comboCount, setComboCount] = useState(0);
  const [winner, setWinner] = useState<Faction | null>(null);
  const [grantedTitle, setGrantedTitle] = useState<GrantedTitle | null>(null);
  const [hitFx, setHitFx] = useState<{ type: Faction; key: number } | null>(null);
  const [recoil, setRecoil] = useState<Faction | null>(null);

  const hitTimeoutRef = useRef<number | null>(null);
  const recoilTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hitTimeoutRef.current) window.clearTimeout(hitTimeoutRef.current);
      if (recoilTimeoutRef.current) window.clearTimeout(recoilTimeoutRef.current);
    };
  }, []);

  const chooseAllegiance = (side: Faction) => {
    setAllegiance(side);
    setShowFactionOverlay(false);
  };

  const handleSwitchFaction = () => {
    setWinner(null);
    setShowFactionOverlay(true);
  };

  const handlePlayAgain = () => {
    setAvengersHits(0);
    setDoomHits(0);
    setComboCount(0);
    setWinner(null);
    setGrantedTitle(null);
    setAllegiance(null);
    setHitFx(null);
    setShowFactionOverlay(true);
  };

  const triggerHit = (type: Faction) => {
    if (!allegiance || winner) return;

    const nextCombo = comboCount + 1;
    setComboCount(nextCombo);
    setHitFx({ type, key: Date.now() + nextCombo });
    setRecoil(type);

    if (hitTimeoutRef.current) window.clearTimeout(hitTimeoutRef.current);
    hitTimeoutRef.current = window.setTimeout(() => setHitFx(null), 420);

    if (recoilTimeoutRef.current) window.clearTimeout(recoilTimeoutRef.current);
    recoilTimeoutRef.current = window.setTimeout(() => setRecoil(null), 140);

    if (type === 'doom') {
      const next = doomHits + 1;
      setDoomHits(next);
      if (next >= WIN_TARGET) {
        const title = getRandomVictoryTitle();
        setGrantedTitle(title);
        setWinner('doom');
        onRecordWin('doom', title);
      }
    } else {
      const next = avengersHits + 1;
      setAvengersHits(next);
      if (next >= WIN_TARGET) {
        const title = getRandomVictoryTitle();
        setGrantedTitle(title);
        setWinner('avengers');
        onRecordWin('avengers', title);
      }
    }
  };

  const comboLabel =
    comboCount > 0
      ? `${comboCount}X CLASH COMBO`
      : allegiance === 'doom'
        ? 'TAP DOOM TO PUNCH // FIRST TO 10'
        : allegiance === 'avengers'
          ? 'TAP AVENGERS TO COUNTER // FIRST TO 10'
          : 'TAP EITHER SIDE TO CLASH';

  const allegianceLabel =
    allegiance === 'doom'
      ? 'ALLEGIANCE: DR. DOOM'
      : allegiance === 'avengers'
        ? 'ALLEGIANCE: AVENGERS'
        : 'ALLEGIANCE: UNDECIDED';

  const totalSeriesWins = battleStats.doomWins + battleStats.avengersWins;
  const activeTitle = grantedTitle ?? battleStats.grantedTitle;

  return (
    <section
      id="conflict-banner"
      aria-label="Avengers versus Doctor Doom interactive battle game"
      className="relative border-b-2 border-metallic-border bg-gradient-to-b from-dark-surface-container-lowest via-dark-surface-container-low/60 to-dark-surface-container-lowest overflow-hidden"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,181,107,0.12)_0%,transparent_68%)]"
        aria-hidden="true"
      />
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-xl relative z-10">
        <div className="relative bg-dark-surface-container-lowest border-2 border-armor-silver rounded-md shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_52px_rgba(11,79,46,0.45),10px_10px_0px_#0B4F2E] overflow-hidden">
          {/* Battle HUD Bar */}
          <div className="bg-gradient-to-r from-dark-surface-container-lowest via-metallic-grey/70 to-dark-surface-container-lowest border-b-2 border-metallic-border px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-label text-label-sm bg-leather-brown text-on-leather-brown px-gutter-sm py-gutter-xs rounded-sm uppercase tabular-nums shadow-[0_0_12px_rgba(140,79,35,0.4)]">
                AVENGERS: <span>{avengersHits}</span>
              </span>
              <span className="font-label text-label-sm bg-doom-green text-on-doom-green border border-emerald-bright px-gutter-sm py-gutter-xs rounded-sm uppercase tabular-nums shadow-[0_0_12px_rgba(34,181,107,0.35)]">
                DOOM: <span>{doomHits}</span>
              </span>
              {totalSeriesWins > 0 && (
                <span className="hidden md:inline font-label text-label-sm text-dark-on-surface-variant uppercase tabular-nums">
                  Series: {battleStats.avengersWins} – {battleStats.doomWins}
                </span>
              )}
              {activeTitle && (
                <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm bg-dark-surface-container-high text-dark-secondary border border-leather-gold px-gutter-sm py-gutter-xs rounded-sm uppercase whitespace-nowrap">
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>TITLE: {activeTitle}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm text-emerald-bright uppercase">
                {allegianceLabel}
              </span>
              <button
                type="button"
                onClick={handleSwitchFaction}
                className="font-label text-label-sm bg-metallic-grey text-armor-silver border border-metallic-border px-gutter-sm py-gutter-xs rounded-sm uppercase hover:border-emerald-bright hover:text-emerald-bright transition-colors duration-snap ease-snap cursor-pointer whitespace-nowrap"
              >
                Switch Side
              </button>
            </div>
          </div>

          {/* Interactive Battle Arena */}
          <div className="relative h-[440px] bg-gradient-to-r from-dark-surface-container-lowest via-metallic-grey to-doom-green overflow-hidden select-none">
            <svg
              viewBox="0 0 1200 420"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full block pointer-events-none"
              role="img"
              aria-label="Graphic illustration of the Avengers clashing with Doctor Doom amidst emerald arcane energy and metallic lightning"
            >
              <defs>
                <radialGradient id="clashGlow" cx="50%" cy="50%" r="48%">
                  <stop offset="0%" stopColor="#22B56B" stopOpacity="0.85" />
                  <stop offset="45%" stopColor="#C98A4B" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#121518" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="doomCloakGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0B4F2E" />
                  <stop offset="100%" stopColor="#051F11" />
                </linearGradient>
                <linearGradient id="armorMetalGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#E6EBF0" />
                  <stop offset="50%" stopColor="#C4CBD2" />
                  <stop offset="100%" stopColor="#485058" />
                </linearGradient>
                <pattern id="halftoneGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="4" cy="4" r="1.5" fill="#C4CBD2" fillOpacity="0.14" />
                </pattern>
              </defs>

              {/* Background Halftone & Dramatic Diagonal Split */}
              <rect width="1200" height="420" fill="#121518" />
              <polygon points="0,0 640,0 520,420 0,420" fill="#1A1E22" />
              <polygon points="640,0 1200,0 1200,420 520,420" fill="url(#doomCloakGrad)" />
              <rect width="1200" height="420" fill="url(#halftoneGrid)" />

              {/* Central Clash Shockwave */}
              <circle cx="585" cy="210" r={hitFx ? 265 : 240} fill="url(#clashGlow)" />
              <polygon
                points="585,20 615,155 750,110 635,205 785,260 625,245 660,395 575,265 450,365 535,235 405,180 545,175"
                fill="#22B56B"
                fillOpacity={hitFx ? '0.38' : '0.22'}
                stroke="#22B56B"
                strokeWidth="2"
              />

              {/* Left Side: Avengers Squad Charging */}
              <g
                transform={
                  recoil === 'avengers'
                    ? 'translate(115, 55) scale(1.03)'
                    : 'translate(80, 55)'
                }
                style={{ transition: 'transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1)' }}
              >
                <path
                  d="M 60 110 L 420 145 L 280 165 L 470 185"
                  fill="none"
                  stroke="#C98A4B"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 110 215 L 430 175 L 330 215 L 485 195"
                  fill="none"
                  stroke="#C4CBD2"
                  strokeWidth="3"
                  strokeDasharray="10 6"
                />
                <circle cx="240" cy="180" r="68" fill="#24292E" stroke="#C4CBD2" strokeWidth="6" />
                <circle cx="240" cy="180" r="46" fill="#8C4F23" stroke="#E6EBF0" strokeWidth="4" />
                <circle cx="240" cy="180" r="24" fill="#24292E" stroke="#C4CBD2" strokeWidth="3" />
                <polygon
                  points="240,160 246,174 261,174 249,183 253,198 240,189 227,198 231,183 219,174 234,174"
                  fill="#E6EBF0"
                />
                <polygon
                  points="55,270 120,90 175,110 145,270"
                  fill="#2A3036"
                  stroke="#8C4F23"
                  strokeWidth="3"
                />
                <polygon
                  points="295,295 340,120 400,140 375,295"
                  fill="#20252A"
                  stroke="#C4CBD2"
                  strokeWidth="3"
                />
              </g>

              {/* Right Side: Dr. Doom Towering */}
              <g
                transform={
                  recoil === 'doom' ? 'translate(615, 25) scale(1.03)' : 'translate(650, 25)'
                }
                style={{ transition: 'transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1)' }}
              >
                <path
                  d="M 210 165 Q 70 120 -65 185"
                  fill="none"
                  stroke="#22B56B"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 205 185 Q 60 230 -80 175"
                  fill="none"
                  stroke="#9BE5BC"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M 150 370 L 185 110 Q 270 30 355 110 L 420 370 Z"
                  fill="#0B4F2E"
                  stroke="#22B56B"
                  strokeWidth="4"
                />
                <path
                  d="M 225 90 Q 270 42 315 90 L 305 175 Q 270 198 235 175 Z"
                  fill="url(#armorMetalGrad)"
                  stroke="#121518"
                  strokeWidth="4"
                />
                <polygon points="246,120 264,125 250,130" fill="#22B56B" />
                <polygon points="294,120 276,125 290,130" fill="#22B56B" />
                <line x1="190" y1="200" x2="360" y2="335" stroke="#8C4F23" strokeWidth="14" />
                <line x1="350" y1="200" x2="180" y2="335" stroke="#8C4F23" strokeWidth="14" />
                <circle cx="215" cy="218" r="14" fill="#C98A4B" stroke="#121518" strokeWidth="3" />
                <circle cx="325" cy="218" r="14" fill="#C98A4B" stroke="#121518" strokeWidth="3" />
                <polygon
                  points="110,165 185,145 195,215 115,210"
                  fill="url(#armorMetalGrad)"
                  stroke="#121518"
                  strokeWidth="3"
                />
                <circle
                  cx="112"
                  cy="185"
                  r="22"
                  fill="#22B56B"
                  fillOpacity="0.85"
                  stroke="#9BE5BC"
                  strokeWidth="3"
                />
              </g>

              <line
                x1="640"
                y1="0"
                x2="520"
                y2="420"
                stroke="#C4CBD2"
                strokeWidth="3"
                strokeDasharray="14 8"
              />
            </svg>

            {/* Dark Bottom Scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container-lowest via-dark-surface-container-lowest/75 to-transparent pointer-events-none" />

            {/* Interactive Tap Zones */}
            <div className="absolute inset-0 z-10 grid grid-cols-2">
              <button
                type="button"
                onClick={() => triggerHit('avengers')}
                aria-label="Tap Avengers to trigger a counter-punch"
                className="group relative w-full h-full flex items-start justify-start p-gutter-md bg-transparent hover:bg-leather-brown/15 active:bg-leather-gold/25 focus-visible:outline-2 focus-visible:outline-armor-silver transition-colors duration-snap cursor-pointer"
              >
                <span className="inline-flex items-center gap-gutter-xs bg-leather-brown text-on-leather-brown border-2 border-dark-surface-container-lowest px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm uppercase -rotate-1 shadow-[3px_3px_0px_#C4CBD2] group-hover:scale-105 transition-transform text-left">
                  <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>TAP AVENGERS // COUNTER-PUNCH</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => triggerHit('doom')}
                aria-label="Tap Dr. Doom to trigger a punch"
                className="group relative w-full h-full flex items-start justify-end p-gutter-md bg-transparent hover:bg-emerald-bright/15 active:bg-emerald-bright/25 focus-visible:outline-2 focus-visible:outline-emerald-bright transition-colors duration-snap cursor-pointer"
              >
                <span className="inline-flex items-center gap-gutter-xs bg-doom-green text-on-doom-green border-2 border-emerald-bright px-gutter-sm py-gutter-xs rounded-sm font-label text-label-sm uppercase rotate-1 shadow-[3px_3px_0px_#8C4F23] group-hover:scale-105 transition-transform text-right">
                  <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>TAP DR. DOOM // PUNCH</span>
                </span>
              </button>
            </div>

            {/* Visual Hit Effect Burst */}
            {hitFx && (
              <div
                key={hitFx.key}
                aria-live="polite"
                className={`pointer-events-none absolute left-1/2 top-1/2 z-20 px-gutter-lg py-gutter-sm rounded-sm border-2 border-dark-surface-container-lowest font-display text-headline-lg uppercase tracking-wider shadow-[6px_6px_0px_#121518] whitespace-nowrap ${
                  hitFx.type === 'doom'
                    ? 'bg-emerald-bright text-on-emerald-bright animate-hit-right'
                    : 'bg-leather-brown text-on-leather-brown animate-hit-left'
                }`}
              >
                {hitFx.type === 'doom' ? 'DOOM PUNCH!' : 'COUNTER-PUNCH!'}
              </div>
            )}

            {/* Bottom Overlay Title & Conflict Stakes */}
            <div className="pointer-events-none absolute bottom-gutter-md left-gutter-md right-gutter-md z-10 flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
              <div>
                <p className="inline-block bg-dark-surface-container-lowest/90 px-gutter-sm py-0.5 rounded-sm font-label text-label-sm text-emerald-bright uppercase tracking-wider mb-1">
                  INTERACTIVE BATTLE ARENA
                </p>
                <h2 className="font-display text-display-md-mobile md:text-display-md text-dark-on-surface uppercase text-balance">
                  AVENGERS <span className="text-dark-secondary">VS.</span> DR. DOOM
                </h2>
              </div>
              <span className="shrink-0 font-label text-label-sm bg-dark-surface-container-lowest text-armor-silver border border-metallic-border px-gutter-sm py-gutter-xs rounded-sm uppercase tabular-nums self-start md:self-auto">
                {comboLabel}
              </span>
            </div>

            {/* Faction Selection Overlay */}
            {showFactionOverlay && (
              <div
                role="dialog"
                aria-modal="false"
                aria-label="Choose your faction allegiance"
                className="absolute inset-0 z-30 bg-dark-surface-container-lowest/95 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-md md:p-gutter-lg text-center gap-gutter-md"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-emerald-bright uppercase tracking-widest">
                    MULTIVERSE INCURSION // STEP 01
                  </span>
                  <h3 className="font-display text-headline-lg text-dark-on-surface uppercase">
                    CHOOSE YOUR ALLEGIANCE
                  </h3>
                  <p className="font-body text-body-md text-dark-on-surface-variant max-w-md mx-auto">
                    Select your side to unlock the interactive Battleworld clash (First to 10 hits
                    wins).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md w-full max-w-xl">
                  <button
                    type="button"
                    onClick={() => chooseAllegiance('avengers')}
                    className="flex flex-col items-center justify-center gap-gutter-xs bg-metallic-grey text-on-metallic-grey border-2 border-armor-silver rounded-md p-gutter-md shadow-[4px_4px_0px_#8C4F23] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-leather-gold transition-transform duration-snap ease-snap cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm bg-leather-brown text-on-leather-brown px-gutter-sm py-0.5 rounded-full uppercase">
                      <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                      EARTH-616 HEROES
                    </span>
                    <span className="font-headline text-title-lg text-dark-on-surface uppercase">
                      PLAY AS AVENGERS
                    </span>
                    <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                      Counter-Punch &amp; Defend
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => chooseAllegiance('doom')}
                    className="flex flex-col items-center justify-center gap-gutter-xs bg-doom-green text-on-doom-green border-2 border-emerald-bright rounded-md p-gutter-md shadow-[4px_4px_0px_#C4CBD2] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform duration-snap ease-snap cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm bg-emerald-bright text-on-emerald-bright px-gutter-sm py-0.5 rounded-full uppercase">
                      <Zap className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      LATVERIA SOVEREIGN
                    </span>
                    <span className="font-headline text-title-lg text-on-doom-green uppercase">
                      PLAY AS DR. DOOM
                    </span>
                    <span className="font-label text-label-sm text-dark-on-primary-container uppercase">
                      Arcane Punch &amp; Dominate
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Victory Overlay */}
            {winner && !showFactionOverlay && (
              <div
                role="dialog"
                aria-modal="false"
                aria-label="Battle Victory Announcement"
                className="absolute inset-0 z-30 bg-dark-surface-container-lowest/95 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-md md:p-gutter-lg text-center gap-gutter-md"
              >
                <span
                  className={`inline-flex items-center gap-gutter-xs font-label text-label-sm px-gutter-md py-gutter-xs rounded-full uppercase -rotate-1 ${
                    winner === 'doom'
                      ? 'bg-emerald-bright text-on-emerald-bright'
                      : 'bg-leather-brown text-on-leather-brown'
                  }`}
                >
                  {winner === 'doom'
                    ? 'VICTORY // LATVERIA PREVAILS'
                    : 'VICTORY // EARTH-616 SAVED'}
                </span>
                <h3 className="font-display text-headline-lg text-dark-on-surface uppercase">
                  {winner === 'doom' ? 'DR. DOOM WINS!' : 'AVENGERS WIN!'}
                </h3>
                <p className="font-body text-body-md text-dark-on-surface-variant max-w-md mx-auto">
                  {winner === 'doom'
                    ? `Final Clash: ${doomHits} - ${avengersHits} • All hope lies in Doom.`
                    : `Final Clash: ${avengersHits} - ${doomHits} • Earth's Mightiest Heroes prevail.`}
                </p>
                {grantedTitle && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex flex-col items-center gap-1 px-gutter-lg py-gutter-sm rounded-sm border-2 shadow-[4px_4px_0px_#C4CBD2] ${
                      grantedTitle === 'Thor'
                        ? 'bg-doom-green border-emerald-bright text-on-doom-green'
                        : 'bg-leather-brown border-leather-gold text-on-leather-brown'
                    }`}
                  >
                    <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-widest opacity-90">
                      <Award className="w-4 h-4" aria-hidden="true" />
                      <span>TITLE GRANTED</span>
                    </span>
                    <span className="font-display text-headline-md uppercase tracking-wide">
                      {grantedTitle}
                    </span>
                    <span className="font-label text-label-sm uppercase opacity-90">
                      {grantedTitle === 'Thor' ? 'God of Thunder' : 'Armored Avenger'}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  className="inline-flex items-center justify-center gap-gutter-sm bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-lg py-gutter-sm rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[4px_4px_0px_#8C4F23] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform duration-snap ease-snap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Play Again</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
