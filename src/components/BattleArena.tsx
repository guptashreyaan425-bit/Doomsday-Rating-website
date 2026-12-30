import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Flame,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import battlefieldBg from '../assets/images/doomsday_nyc_battlefield_1798617530313.jpg';
import type { BattleStats, Faction, GrantedTitle } from '../types';
import { battleAudio } from './battle/battleAudio';
import { BattleVfxCanvas, type VfxBurstRequest } from './battle/BattleVfxCanvas';
import { FighterSprite } from './battle/FighterSprite';
import {
  AVENGER_LIST,
  AVENGER_ROSTER,
  DOOM_IMAGE_URL,
  DOOM_POWERS,
  EMPTY_MATCH_STATS,
  MAX_HP,
  RAGE_HP_THRESHOLD,
  WIN_HIT_TARGET,
  getComboBanner,
  type AvengerHeroId,
  type BattleMatchStats,
  type BattlePhase,
  type ComboBanner,
  type FighterAnimState,
  type FloatingCallout,
  type MoveKind,
  type VfxKind,
} from './battle/battleTypes';

interface BattleArenaProps {
  battleStats: BattleStats;
  onRecordWin: (winner: Faction, title: GrantedTitle) => void;
}

const VICTORY_TITLES: GrantedTitle[] = ['Thor', 'Iron Man'];
const DEFAULT_AVENGER_POS = 24;
const DEFAULT_DOOM_POS = 76;

function pickVictoryTitle(allegiance: Faction, heroId: AvengerHeroId): GrantedTitle {
  if (allegiance === 'avengers') {
    if (heroId === 'thor') return 'Thor';
    if (heroId === 'ironman') return 'Iron Man';
  }
  return VICTORY_TITLES[Math.floor(Math.random() * VICTORY_TITLES.length)];
}

function clampPos(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function BattleArena({ battleStats, onRecordWin }: BattleArenaProps) {
  // Core selection & phase state
  const [allegiance, setAllegiance] = useState<Faction | null>(null);
  const [heroId, setHeroId] = useState<AvengerHeroId>('ironman');
  const [phase, setPhase] = useState<BattlePhase>('select');
  const [countdownLabel, setCountdownLabel] = useState<string>('');

  // Combat vitals
  const [avengerHp, setAvengerHp] = useState(MAX_HP);
  const [doomHp, setDoomHp] = useState(MAX_HP);
  const [avengerGhostHp, setAvengerGhostHp] = useState(MAX_HP);
  const [doomGhostHp, setDoomGhostHp] = useState(MAX_HP);
  const [avengerEnergy, setAvengerEnergy] = useState(0);
  const [doomEnergy, setDoomEnergy] = useState(0);
  const [avengersHits, setAvengersHits] = useState(0);
  const [doomHits, setDoomHits] = useState(0);

  // Fighter positioning & animation states
  const [avengerPos, setAvengerPos] = useState(DEFAULT_AVENGER_POS);
  const [doomPos, setDoomPos] = useState(DEFAULT_DOOM_POS);
  const [avengerAnim, setAvengerAnim] = useState<FighterAnimState>('idle');
  const [doomAnim, setDoomAnim] = useState<FighterAnimState>('idle');
  const [avengerHitFlash, setAvengerHitFlash] = useState(false);
  const [doomHitFlash, setDoomHitFlash] = useState(false);

  // Statuses & combo
  const [comboCount, setComboCount] = useState(0);
  const [comboOwner, setComboOwner] = useState<Faction | null>(null);
  const [comboBanner, setComboBanner] = useState<ComboBanner | null>(null);
  const [rageMode, setRageMode] = useState(false);
  const [rageBannerVisible, setRageBannerVisible] = useState(false);
  const [isPlayerBlocking, setIsPlayerBlocking] = useState(false);
  const [isAiBlocking, setIsAiBlocking] = useState(false);
  const [isPlayerDodging, setIsPlayerDodging] = useState(false);
  const [isAiDodging, setIsAiDodging] = useState(false);

  // Camera, impact, VFX & callouts
  const [cameraStyle, setCameraStyle] = useState({ scale: 1, xPct: 0 });
  const [shaking, setShaking] = useState(false);
  const [impactFlash, setImpactFlash] = useState<'none' | 'white' | 'green' | 'orange' | 'blue'>('none');
  const [slowMo, setSlowMo] = useState(false);
  const [vfxBurst, setVfxBurst] = useState<VfxBurstRequest | null>(null);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const [actionFeed, setActionFeed] = useState<string>('');

  // Victory & audio
  const [winner, setWinner] = useState<Faction | null>(null);
  const [grantedTitle, setGrantedTitle] = useState<GrantedTitle | null>(null);
  const [matchStats, setMatchStats] = useState<BattleMatchStats>(EMPTY_MATCH_STATS);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.5);

  // Refs for race-free timers & AI callbacks
  const timersRef = useRef<number[]>([]);
  const aiTimerRef = useRef<number | null>(null);
  const actionLockRef = useRef(false);
  const phaseRef = useRef<BattlePhase>(phase);
  const allegianceRef = useRef<Faction | null>(allegiance);
  const heroIdRef = useRef<AvengerHeroId>(heroId);
  const avengerHpRef = useRef(avengerHp);
  const doomHpRef = useRef(doomHp);
  const avengerEnergyRef = useRef(avengerEnergy);
  const doomEnergyRef = useRef(doomEnergy);
  const avengersHitsRef = useRef(avengersHits);
  const doomHitsRef = useRef(doomHits);
  const avengerPosRef = useRef(avengerPos);
  const doomPosRef = useRef(doomPos);
  const comboRef = useRef(0);
  const comboOwnerRef = useRef<Faction | null>(null);
  const rageRef = useRef(false);
  const playerBlockRef = useRef(false);
  const playerBlockAtRef = useRef(0);
  const aiBlockRef = useRef(false);
  const playerDodgeRef = useRef(false);
  const aiDodgeRef = useRef(false);
  const hitStopRef = useRef(false);
  const vfxIdRef = useRef(1);
  const calloutIdRef = useRef(1);
  const matchStatsRef = useRef<BattleMatchStats>({ ...EMPTY_MATCH_STATS });

  // Sync refs
  phaseRef.current = phase;
  allegianceRef.current = allegiance;
  heroIdRef.current = heroId;
  avengerHpRef.current = avengerHp;
  doomHpRef.current = doomHp;
  avengerEnergyRef.current = avengerEnergy;
  doomEnergyRef.current = doomEnergy;
  avengersHitsRef.current = avengersHits;
  doomHitsRef.current = doomHits;
  avengerPosRef.current = avengerPos;
  doomPosRef.current = doomPos;
  rageRef.current = rageMode;

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      battleAudio.stopMusic();
    };
  }, [clearAllTimers]);

  // Smooth delayed HP ghost bars (AAA fighting game damage trail)
  useEffect(() => {
    const t = window.setTimeout(() => setAvengerGhostHp(avengerHp), 280);
    return () => window.clearTimeout(t);
  }, [avengerHp]);

  useEffect(() => {
    const t = window.setTimeout(() => setDoomGhostHp(doomHp), 280);
    return () => window.clearTimeout(t);
  }, [doomHp]);

  // Audio sync
  useEffect(() => {
    battleAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    battleAudio.setVolume(volume);
  }, [volume]);

  const spawnCallout = useCallback(
    (text: string, xPct: number, yPct: number, tone: FloatingCallout['tone'], subText?: string) => {
      const id = calloutIdRef.current++;
      setCallouts((prev) => [...prev.slice(-6), { id, text, subText, xPct, yPct, tone }]);
      schedule(() => {
        setCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 900);
    },
    [schedule]
  );

  const emitVfx = useCallback((kind: VfxKind, xPct: number, yPct: number, fromXPct?: number, color?: string) => {
    const id = vfxIdRef.current++;
    setVfxBurst({ id, kind, xPct, yPct, fromXPct, color });
  }, []);

  const triggerShake = useCallback(
    (heavy: boolean) => {
      setShaking(false);
      window.requestAnimationFrame(() => {
        setShaking(true);
        schedule(() => setShaking(false), heavy ? 300 : 210);
      });
    },
    [schedule]
  );

  const triggerFlash = useCallback(
    (color: 'white' | 'green' | 'orange' | 'blue', ms = 120) => {
      setImpactFlash(color);
      schedule(() => setImpactFlash('none'), ms);
    },
    [schedule]
  );

  const triggerCamera = useCallback(
    (scale: number, xPct: number, durationMs: number) => {
      setCameraStyle({ scale, xPct });
      schedule(() => setCameraStyle({ scale: 1, xPct: 0 }), durationMs);
    },
    [schedule]
  );

  const setBanner = useCallback(
    (banner: ComboBanner | null) => {
      if (!banner) return;
      setComboBanner(banner);
      schedule(() => {
        setComboBanner((curr) => (curr?.id === banner.id ? null : curr));
      }, 1050);
    },
    [schedule]
  );

  const resetFighterAnimsToIdle = useCallback(
    (side?: Faction) => {
      if (phaseRef.current !== 'fighting') return;
      if (!side || side === 'avengers') {
        setAvengerAnim(allegianceRef.current === 'avengers' && playerBlockRef.current ? 'block' : allegianceRef.current === 'doom' && aiBlockRef.current ? 'block' : 'idle');
      }
      if (!side || side === 'doom') {
        setDoomAnim(allegianceRef.current === 'doom' && playerBlockRef.current ? 'block' : allegianceRef.current === 'avengers' && aiBlockRef.current ? 'block' : 'idle');
      }
    },
    []
  );

  const finishMatch = useCallback(
    (winningSide: Faction) => {
      if (phaseRef.current === 'victory') return;
      clearAllTimers();
      battleAudio.stopMusic();
      battleAudio.setRageMode(false);
      phaseRef.current = 'victory';
      actionLockRef.current = true;
      playerBlockRef.current = false;
      aiBlockRef.current = false;
      setIsPlayerBlocking(false);
      setIsAiBlocking(false);

      const playerWon = winningSide === allegianceRef.current;
      const title = pickVictoryTitle(allegianceRef.current || winningSide, heroIdRef.current);
      setWinner(winningSide);
      setGrantedTitle(title);
      setMatchStats({ ...matchStatsRef.current });
      setPhase('victory');
      setAvengerAnim(winningSide === 'avengers' ? 'victory' : 'defeat');
      setDoomAnim(winningSide === 'doom' ? 'victory' : 'defeat');
      setCameraStyle({ scale: 1.07, xPct: winningSide === 'avengers' ? 4 : -4 });
      emitVfx(winningSide === 'doom' ? 'doomsday' : 'assemble', 50, 50);
      battleAudio.playVictory(playerWon);
      onRecordWin(winningSide, title);
    },
    [clearAllTimers, emitVfx, onRecordWin]
  );

  const activateRageMode = useCallback(() => {
    if (rageRef.current) return;
    rageRef.current = true;
    setRageMode(true);
    setRageBannerVisible(true);
    battleAudio.setRageMode(true);
    battleAudio.playRageRoar();
    emitVfx('rage-burst', doomPosRef.current, 54);
    triggerFlash('green', 260);
    triggerShake(true);
    triggerCamera(1.08, -4, 520);
    setActionFeed('DOCTOR DOOM ENTERS RAGE MODE! ATTACKS INTENSIFIED!');
    schedule(() => setRageBannerVisible(false), 1850);
  }, [emitVfx, schedule, triggerCamera, triggerFlash, triggerShake]);

  // Core combat resolution engine used by both player and AI
  const executeAttack = useCallback(
    (attacker: Faction, move: MoveKind) => {
      if (phaseRef.current !== 'fighting') return;
      if (hitStopRef.current) return;

      const isPlayerAttack = attacker === allegianceRef.current;
      const defender: Faction = attacker === 'avengers' ? 'doom' : 'avengers';
      const hero = AVENGER_ROSTER[heroIdRef.current];

      // Energy validation for Ultimate & Doom Crush
      const currentEnergy = attacker === 'avengers' ? avengerEnergyRef.current : doomEnergyRef.current;
      if (move === 'ultimate' && currentEnergy < 100) return;

      if (attacker === 'avengers') {
        const spend = move === 'ultimate' ? 100 : move === 'special' ? 20 : 0;
        const gain = move === 'light' ? 18 : move === 'heavy' ? 26 : move === 'special' ? 16 : 0;
        const nextE = Math.min(100, Math.max(0, currentEnergy - spend + gain));
        avengerEnergyRef.current = nextE;
        setAvengerEnergy(nextE);
      } else {
        const spend = move === 'ultimate' ? 100 : move === 'special' ? 20 : 0;
        const gain = move === 'light' ? 18 : move === 'heavy' ? 26 : move === 'special' ? 16 : 0;
        const nextE = Math.min(100, Math.max(0, currentEnergy - spend + gain));
        doomEnergyRef.current = nextE;
        setDoomEnergy(nextE);
      }

      // Compute attack name & VFX
      let moveName = '';
      let vfx: VfxKind = 'spark';
      if (attacker === 'doom') {
        if (move === 'light') {
          moveName = DOOM_POWERS.strike.name;
          vfx = 'spark';
        } else if (move === 'heavy') {
          moveName = DOOM_POWERS.crush.name;
          vfx = 'telekinetic';
        } else if (move === 'special') {
          moveName = DOOM_POWERS.mystic.name;
          vfx = 'mystic-blast';
        } else {
          moveName = DOOM_POWERS.doomsday.name;
          vfx = 'doomsday';
        }
      } else {
        if (move === 'light') {
          moveName = `${hero.name} Strike`;
          vfx = 'spark';
        } else if (move === 'heavy') {
          moveName = `${hero.name} Heavy Impact`;
          vfx = hero.id === 'hulk' ? 'shockwave' : 'spark';
        } else if (move === 'special') {
          moveName = hero.specialName;
          vfx = hero.vfx;
        } else {
          moveName = hero.ultimateName;
          vfx = 'assemble';
        }
      }

      setActionFeed(moveName.toUpperCase());

      // Attacker lunge position & animation
      const attackerOrig = attacker === 'avengers' ? avengerPosRef.current : doomPosRef.current;
      const defenderOrig = defender === 'avengers' ? avengerPosRef.current : doomPosRef.current;
      const lungeDist = move === 'heavy' || move === 'light' ? 14 : 6;
      const attackerAnim: FighterAnimState =
        move === 'light'
          ? attacker === 'avengers'
            ? 'punch-left'
            : 'punch-right'
          : move === 'heavy'
            ? 'heavy'
            : move === 'special'
              ? 'special'
              : 'ultimate';

      if (attacker === 'avengers') {
        setAvengerAnim(attackerAnim);
        setAvengerPos(clampPos(attackerOrig + lungeDist, 14, defenderOrig - 12));
      } else {
        setDoomAnim(attackerAnim);
        setDoomPos(clampPos(attackerOrig - lungeDist, defenderOrig + 12, 86));
      }

      // Check SFX on launch
      if (move === 'ultimate') battleAudio.playUltimate(attacker === 'doom');
      else if (move === 'special') {
        if (attacker === 'avengers' && hero.id === 'thor') battleAudio.playLightning();
        else battleAudio.playEnergyBlast(attacker === 'doom');
      } else if (move === 'heavy') battleAudio.playPunch('heavy');
      else battleAudio.playPunch(comboRef.current >= 3 ? 'medium' : 'light');

      // Check Dodge / Block state on defender
      const defenderIsPlayer = defender === allegianceRef.current;
      const defenderDodging = defenderIsPlayer ? playerDodgeRef.current : aiDodgeRef.current;
      const defenderBlocking = defenderIsPlayer ? playerBlockRef.current : aiBlockRef.current;
      const targetX = defenderOrig;
      const targetY = 50;

      if (defenderDodging && move !== 'ultimate') {
        spawnCallout('DODGED!', targetX, 32, 'dodge');
        battleAudio.playDodge();
        schedule(() => {
          if (attacker === 'avengers') setAvengerPos(attackerOrig);
          else setDoomPos(attackerOrig);
          resetFighterAnimsToIdle(attacker);
        }, 280);
        return;
      }

      // Base damage calculation
      const isUltimate = move === 'ultimate';
      const baseDmg =
        move === 'light' ? 9 : move === 'heavy' ? 15 : move === 'special' ? 19 : 30;
      const heroBonus = attacker === 'avengers' ? hero.damageBonus : rageRef.current ? 5 : 2;
      const isCrit =
        isUltimate || Math.random() < (move === 'heavy' ? 0.28 : move === 'special' ? 0.22 : 0.12);
      let rawDmg = Math.round((baseDmg + heroBonus) * (isCrit ? 1.45 : 1));

      if (defenderBlocking) {
        const isPerfectCounter =
          defenderIsPlayer && performance.now() - playerBlockAtRef.current <= 320;
        rawDmg = Math.max(2, Math.round(rawDmg * (isUltimate ? 0.45 : 0.22)));
        battleAudio.playShieldBlock();
        emitVfx(
          'block-flash',
          targetX,
          targetY,
          attackerOrig,
          defender === 'doom' ? '#4ADE80' : '#38BDF8'
        );

        if (defenderIsPlayer) {
          matchStatsRef.current.blocksSuccess += 1;
          if (isPerfectCounter) {
            matchStatsRef.current.perfectCounters += 1;
            const bonusE = Math.min(100, (defender === 'avengers' ? avengerEnergyRef.current : doomEnergyRef.current) + 25);
            if (defender === 'avengers') {
              avengerEnergyRef.current = bonusE;
              setAvengerEnergy(bonusE);
            } else {
              doomEnergyRef.current = bonusE;
              setDoomEnergy(bonusE);
            }
            spawnCallout('PERFECT COUNTER!', targetX, 26, 'crit', `-${rawDmg} HP`);
            setBanner({ id: Date.now(), label: 'PERFECT COUNTER!', accent: 'gold' });
          } else {
            spawnCallout(defender === 'doom' ? 'DOOM SHIELD!' : 'BLOCKED!', targetX, 30, 'block', `-${rawDmg}`);
          }
        } else {
          spawnCallout(defender === 'doom' ? 'DOOM SHIELD!' : 'BLOCKED!', targetX, 30, 'block', `-${rawDmg}`);
        }
      } else {
        // Full impact VFX, hit-stop, camera zoom & recoil
        emitVfx(vfx, targetX, targetY, attackerOrig, attacker === 'doom' ? '#22B56B' : hero.accentColor);
        triggerShake(move === 'heavy' || move === 'special' || isUltimate || isCrit);
        triggerFlash(
          isUltimate
            ? attacker === 'doom'
              ? 'green'
              : 'blue'
            : isCrit
              ? 'white'
              : attacker === 'doom'
                ? 'green'
                : 'orange',
          isUltimate ? 240 : 120
        );

        if (move === 'heavy' || move === 'special' || isUltimate || isCrit) {
          triggerCamera(
            isUltimate ? 1.12 : move === 'special' ? 1.07 : 1.045,
            attacker === 'avengers' ? 2.5 : -2.5,
            isUltimate ? 560 : 300
          );
        }

        if (isCrit) {
          setSlowMo(true);
          hitStopRef.current = true;
          schedule(() => {
            hitStopRef.current = false;
            setSlowMo(false);
          }, isUltimate ? 110 : 65);
        }

        // Update combo
        const nextCombo = comboOwnerRef.current === attacker ? comboRef.current + 1 : 1;
        comboRef.current = nextCombo;
        comboOwnerRef.current = attacker;
        setComboCount(nextCombo);
        setComboOwner(attacker);

        if (isPlayerAttack) {
          matchStatsRef.current.maxCombo = Math.max(matchStatsRef.current.maxCombo, nextCombo);
          if (isCrit) matchStatsRef.current.criticalHits += 1;
          if (move === 'special' || isUltimate) matchStatsRef.current.specialsUsed += 1;
        }

        const banner = getComboBanner(nextCombo, attacker, isCrit);
        setBanner(banner);

        spawnCallout(
          `-${rawDmg}`,
          targetX + (Math.random() - 0.5) * 6,
          isCrit ? 28 : 36,
          isUltimate ? 'special' : isCrit ? 'crit' : move === 'heavy' ? 'heavy' : attacker === 'doom' ? 'doom' : 'light',
          isUltimate ? moveName : isCrit ? 'CRITICAL!' : undefined
        );

        // Defender flash & knockback
        const knockbackDist = move === 'heavy' || move === 'special' || move === 'ultimate' ? 10 : 4;
        if (defender === 'doom') {
          setDoomHitFlash(true);
          setDoomAnim(move === 'heavy' || move === 'special' || move === 'ultimate' ? 'knockback' : 'hit');
          setDoomPos(clampPos(defenderOrig + knockbackDist, avengerPosRef.current + 14, 88));
          schedule(() => setDoomHitFlash(false), 120);
        } else {
          setAvengerHitFlash(true);
          setAvengerAnim(move === 'heavy' || move === 'special' || move === 'ultimate' ? 'knockback' : 'hit');
          setAvengerPos(clampPos(defenderOrig - knockbackDist, 12, doomPosRef.current - 14));
          schedule(() => setAvengerHitFlash(false), 120);
        }
      }

      // Apply HP damage & increment preserved first-to-10 hit counters
      const nextAvengerHits = attacker === 'avengers' ? avengersHitsRef.current + 1 : avengersHitsRef.current;
      const nextDoomHits = attacker === 'doom' ? doomHitsRef.current + 1 : doomHitsRef.current;
      const nextAvengerHp = defender === 'avengers' ? Math.max(0, avengerHpRef.current - rawDmg) : avengerHpRef.current;
      const nextDoomHp = defender === 'doom' ? Math.max(0, doomHpRef.current - rawDmg) : doomHpRef.current;

      if (attacker === 'avengers') {
        avengersHitsRef.current = nextAvengerHits;
        setAvengersHits(nextAvengerHits);
        doomHpRef.current = nextDoomHp;
        setDoomHp(nextDoomHp);
      } else {
        doomHitsRef.current = nextDoomHits;
        setDoomHits(nextDoomHits);
        avengerHpRef.current = nextAvengerHp;
        setAvengerHp(nextAvengerHp);
      }

      if (isPlayerAttack) {
        matchStatsRef.current.playerDamageDealt += rawDmg;
        matchStatsRef.current.playerHitsLanded += 1;
      }

      // Restore attacker & defender back into stance
      const animDuration = move === 'ultimate' ? 680 : move === 'special' ? 460 : move === 'heavy' ? 380 : 250;
      schedule(() => {
        if (phaseRef.current !== 'fighting') return;
        if (attacker === 'avengers') setAvengerPos(clampPos(attackerOrig, 14, 42));
        else setDoomPos(clampPos(attackerOrig, 58, 86));
        resetFighterAnimsToIdle();
      }, animDuration);

      // Rage mode trigger when Doctor Doom drops below 25% HP
      if (nextDoomHp > 0 && nextDoomHp <= RAGE_HP_THRESHOLD && !rageRef.current) {
        schedule(() => activateRageMode(), 140);
      }

      // Win condition: preserved First-to-10 hits OR 0 HP knockout
      if (nextDoomHp <= 0 || nextAvengerHits >= WIN_HIT_TARGET) {
        schedule(() => finishMatch('avengers'), 260);
      } else if (nextAvengerHp <= 0 || nextDoomHits >= WIN_HIT_TARGET) {
        schedule(() => finishMatch('doom'), 260);
      }
    },
    [
      activateRageMode,
      emitVfx,
      finishMatch,
      resetFighterAnimsToIdle,
      schedule,
      setBanner,
      spawnCallout,
      triggerCamera,
      triggerFlash,
      triggerShake,
    ]
  );

  // Opponent AI loop (escalating speed & ferocity as HP drops; intense in Rage Mode)
  const scheduleNextAiMove = useCallback(() => {
    if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    if (phaseRef.current !== 'fighting' || !allegianceRef.current) return;

    const aiSide: Faction = allegianceRef.current === 'avengers' ? 'doom' : 'avengers';
    const aiHp = aiSide === 'doom' ? doomHpRef.current : avengerHpRef.current;
    const isDoomRage = aiSide === 'doom' && rageRef.current;

    const baseDelay = isDoomRage ? 920 : aiHp < 50 ? 1280 : 1620;
    const jitter = Math.random() * 520;

    aiTimerRef.current = window.setTimeout(() => {
      if (phaseRef.current !== 'fighting') return;

      const energy = aiSide === 'doom' ? doomEnergyRef.current : avengerEnergyRef.current;
      const roll = Math.random();

      if (energy >= 100 && roll < (isDoomRage ? 0.65 : 0.45)) {
        executeAttack(aiSide, 'ultimate');
      } else if (roll < (isDoomRage ? 0.34 : 0.2)) {
        executeAttack(aiSide, 'special');
      } else if (roll < (isDoomRage ? 0.56 : 0.42)) {
        executeAttack(aiSide, 'heavy');
      } else if (roll < 0.72) {
        executeAttack(aiSide, 'light');
      } else if (roll < 0.87) {
        // AI Block (Doom Shield / Hero guard)
        aiBlockRef.current = true;
        setIsAiBlocking(true);
        if (aiSide === 'doom') setDoomAnim('block');
        else setAvengerAnim('block');
        schedule(() => {
          aiBlockRef.current = false;
          setIsAiBlocking(false);
          resetFighterAnimsToIdle(aiSide);
        }, 620);
      } else {
        // AI Dodge
        aiDodgeRef.current = true;
        setIsAiDodging(true);
        if (aiSide === 'doom') setDoomAnim('dodge');
        else setAvengerAnim('dodge');
        battleAudio.playDodge();
        schedule(() => {
          aiDodgeRef.current = false;
          setIsAiDodging(false);
          resetFighterAnimsToIdle(aiSide);
        }, 380);
      }

      scheduleNextAiMove();
    }, baseDelay + jitter);
  }, [executeAttack, resetFighterAnimsToIdle, schedule]);

  // Start cinematic intro & countdown
  const startBattle = useCallback(
    (side: Faction, selectedHero?: AvengerHeroId) => {
      clearAllTimers();
      battleAudio.unlock();
      battleAudio.stopMusic();
      battleAudio.setRageMode(false);

      const finalHero = selectedHero ?? heroIdRef.current;
      setAllegiance(side);
      allegianceRef.current = side;
      setHeroId(finalHero);
      heroIdRef.current = finalHero;

      // Reset all vitals & flags
      setAvengerHp(MAX_HP);
      setDoomHp(MAX_HP);
      setAvengerGhostHp(MAX_HP);
      setDoomGhostHp(MAX_HP);
      setAvengerEnergy(20);
      setDoomEnergy(20);
      setAvengersHits(0);
      setDoomHits(0);
      avengerHpRef.current = MAX_HP;
      doomHpRef.current = MAX_HP;
      avengerEnergyRef.current = 20;
      doomEnergyRef.current = 20;
      avengersHitsRef.current = 0;
      doomHitsRef.current = 0;

      setAvengerPos(DEFAULT_AVENGER_POS);
      setDoomPos(DEFAULT_DOOM_POS);
      avengerPosRef.current = DEFAULT_AVENGER_POS;
      doomPosRef.current = DEFAULT_DOOM_POS;
      setAvengerAnim('idle');
      setDoomAnim('idle');
      setAvengerHitFlash(false);
      setDoomHitFlash(false);

      setComboCount(0);
      setComboOwner(null);
      comboRef.current = 0;
      comboOwnerRef.current = null;
      setComboBanner(null);
      setRageMode(false);
      rageRef.current = false;
      setRageBannerVisible(false);
      setIsPlayerBlocking(false);
      setIsAiBlocking(false);
      setIsPlayerDodging(false);
      setIsAiDodging(false);
      playerBlockRef.current = false;
      aiBlockRef.current = false;
      playerDodgeRef.current = false;
      aiDodgeRef.current = false;
      hitStopRef.current = false;
      actionLockRef.current = false;
      setCallouts([]);
      setWinner(null);
      setGrantedTitle(null);
      setCameraStyle({ scale: 1.05, xPct: 0 });
      setActionFeed('');
      matchStatsRef.current = { ...EMPTY_MATCH_STATS };
      setMatchStats({ ...EMPTY_MATCH_STATS });

      // Cinematic intro sequence
      setPhase('intro');
      phaseRef.current = 'intro';
      setCountdownLabel('');

      schedule(() => {
        setCountdownLabel('3');
        battleAudio.playCountdown(false);
      }, 950);
      schedule(() => {
        setCountdownLabel('2');
        battleAudio.playCountdown(false);
      }, 1650);
      schedule(() => {
        setCountdownLabel('1');
        battleAudio.playCountdown(false);
      }, 2350);
      schedule(() => {
        setCountdownLabel('FIGHT!');
        battleAudio.playCountdown(true);
        triggerFlash('white', 180);
        setCameraStyle({ scale: 1, xPct: 0 });
      }, 3050);
      schedule(() => {
        setCountdownLabel('');
        setPhase('fighting');
        phaseRef.current = 'fighting';
        battleAudio.startMusic();
        scheduleNextAiMove();
      }, 3550);
    },
    [clearAllTimers, schedule, scheduleNextAiMove, triggerFlash]
  );

  const handleSwitchSide = useCallback(() => {
    clearAllTimers();
    battleAudio.stopMusic();
    battleAudio.setRageMode(false);
    setWinner(null);
    setPhase('select');
    phaseRef.current = 'select';
    setCameraStyle({ scale: 1, xPct: 0 });
  }, [clearAllTimers]);

  // Player actions (with anti-spam lock preventing accidental double registrations)
  const playerAttack = useCallback(
    (move: MoveKind) => {
      if (phaseRef.current !== 'fighting' || !allegianceRef.current || actionLockRef.current) return;
      if (playerBlockRef.current) {
        playerBlockRef.current = false;
        setIsPlayerBlocking(false);
      }

      const side = allegianceRef.current;
      const energy = side === 'avengers' ? avengerEnergyRef.current : doomEnergyRef.current;
      if (move === 'ultimate' && energy < 100) return;

      const lockMs = move === 'ultimate' ? 680 : move === 'special' ? 420 : move === 'heavy' ? 340 : 210;
      actionLockRef.current = true;
      executeAttack(side, move);
      schedule(() => {
        actionLockRef.current = false;
      }, lockMs);
    },
    [executeAttack, schedule]
  );

  const playerBlock = useCallback(() => {
    if (phaseRef.current !== 'fighting' || !allegianceRef.current || playerBlockRef.current) return;
    const side = allegianceRef.current;
    playerBlockRef.current = true;
    playerBlockAtRef.current = performance.now();
    setIsPlayerBlocking(true);
    if (side === 'avengers') setAvengerAnim('block');
    else setDoomAnim('block');
    battleAudio.playShieldBlock();

    schedule(() => {
      playerBlockRef.current = false;
      setIsPlayerBlocking(false);
      resetFighterAnimsToIdle(side);
    }, 680);
  }, [resetFighterAnimsToIdle, schedule]);

  const playerDodge = useCallback(() => {
    if (phaseRef.current !== 'fighting' || !allegianceRef.current || playerDodgeRef.current) return;
    const side = allegianceRef.current;
    playerDodgeRef.current = true;
    setIsPlayerDodging(true);
    if (side === 'avengers') {
      setAvengerAnim('dodge');
      setAvengerPos(clampPos(avengerPosRef.current - 6, 12, 42));
    } else {
      setDoomAnim('dodge');
      setDoomPos(clampPos(doomPosRef.current + 6, 58, 88));
    }
    battleAudio.playDodge();

    schedule(() => {
      playerDodgeRef.current = false;
      setIsPlayerDodging(false);
      resetFighterAnimsToIdle(side);
    }, 380);
  }, [resetFighterAnimsToIdle, schedule]);

  const playerMove = useCallback(
    (dir: 'left' | 'right') => {
      if (phaseRef.current !== 'fighting' || !allegianceRef.current) return;
      const side = allegianceRef.current;
      const delta = dir === 'right' ? 7 : -7;
      if (side === 'avengers') {
        const next = clampPos(avengerPosRef.current + delta, 12, Math.min(44, doomPosRef.current - 16));
        setAvengerPos(next);
        setAvengerAnim(dir === 'right' ? 'walk-forward' : 'walk-back');
      } else {
        const next = clampPos(doomPosRef.current + delta, Math.max(56, avengerPosRef.current + 16), 88);
        setDoomPos(next);
        setDoomAnim(dir === 'left' ? 'walk-forward' : 'walk-back');
      }
      schedule(() => resetFighterAnimsToIdle(side), 260);
    },
    [resetFighterAnimsToIdle, schedule]
  );

  // Desktop keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'fighting') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'j' || key === 'z') {
        e.preventDefault();
        playerAttack('light');
      } else if (key === 'k' || key === 'x') {
        e.preventDefault();
        playerAttack('heavy');
      } else if (key === 'u' || key === 'q') {
        e.preventDefault();
        playerAttack('special');
      } else if (key === 'i' || key === 'e') {
        e.preventDefault();
        playerAttack('ultimate');
      } else if (key === 'l' || key === 'c') {
        e.preventDefault();
        playerBlock();
      } else if (key === ' ' || key === 'shift') {
        e.preventDefault();
        playerDodge();
      } else if (key === 'a' || key === 'arrowleft') {
        e.preventDefault();
        playerMove('left');
      } else if (key === 'd' || key === 'arrowright') {
        e.preventDefault();
        playerMove('right');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playerAttack, playerBlock, playerDodge, playerMove]);

  const currentHero = AVENGER_ROSTER[heroId];
  const playerEnergy = allegiance === 'doom' ? doomEnergy : avengerEnergy;
  const ultimateReady = playerEnergy >= 100;
  const parallaxShift = ((avengerPos - DEFAULT_AVENGER_POS) + (doomPos - DEFAULT_DOOM_POS)) * 0.2;

  return (
    <section
      id="conflict-banner"
      aria-label="Doctor Doom vs Avengers Fighting Arena"
      className="max-w-7xl mx-auto px-4 md:px-6 my-8 md:my-12"
    >
      {/* Top Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#22B56B]">
            Earth-616 Boss Battle Arena
          </p>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold uppercase tracking-tight text-white">
            Doctor Doom <span className="text-[#F97316]">vs</span>{' '}
            <span className="text-[#38BDF8]">{currentHero.name}</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider">
          <div className="px-3 py-1.5 rounded bg-[#0A0E12] border border-[#1E293B] text-[#E2E8F0]">
            Series: <span className="text-[#F97316]">{battleStats.avengersWins}</span>
            <span className="mx-1.5 text-[#64748B]">–</span>
            <span className="text-[#22B56B]">{battleStats.doomWins}</span>
          </div>
          {battleStats.grantedTitle && (
            <div className="px-3 py-1.5 rounded bg-[#141916] border border-[#22B56B]/50 text-[#86EFAC] inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              Title: {battleStats.grantedTitle}
            </div>
          )}
        </div>
      </div>

      {/* Main Arena Frame */}
      <div
        className={`relative rounded-xl overflow-hidden border bg-[#06090C] shadow-[0_28px_80px_rgba(0,0,0,0.92)] transition-colors duration-500 ${
          rageMode ? 'border-[#4ADE80] animate-rage-border' : 'border-[#2B333C]'
        }`}
      >
        {/* === TOP HUD BAR (visible during intro, fighting, victory) === */}
        {phase !== 'select' && (
          <div className="relative z-30 bg-gradient-to-b from-[#070B0F]/95 via-[#070B0F]/85 to-transparent px-3 sm:px-5 pt-3 pb-2 border-b border-white/10">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2 md:gap-4 items-center">
              {/* Avengers HP & Energy */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                  <span className="text-[#FB923C] inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#F97316]" />
                    {currentHero.name}
                    {allegiance === 'avengers' && (
                      <span className="text-[9px] text-[#38BDF8] border border-[#38BDF8]/50 px-1 rounded">
                        YOU
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[#E2E8F0]">
                    {avengerHp}/{MAX_HP} HP • {avengersHits}/{WIN_HIT_TARGET} HITS
                  </span>
                </div>
                <div className="relative h-3.5 sm:h-4 rounded-sm bg-[#121820] border border-[#38BDF8]/40 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#F97316]/50 transition-all duration-300"
                    style={{ width: `${(avengerGhostHp / MAX_HP) * 100}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#38BDF8] transition-all duration-150"
                    style={{ width: `${(avengerHp / MAX_HP) * 100}%` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 h-1.5 rounded-full bg-[#121820] overflow-hidden">
                    <div
                      className={`absolute inset-y-0 left-0 transition-all duration-200 ${
                        avengerEnergy >= 100
                          ? 'bg-gradient-to-r from-[#38BDF8] to-[#FFFFFF] shadow-[0_0_12px_#38BDF8]'
                          : 'bg-[#38BDF8]'
                      }`}
                      style={{ width: `${avengerEnergy}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-[#7DD3FC] w-9 text-right">
                    {avengerEnergy}%
                  </span>
                </div>
              </div>

              {/* Center VS + Combo + Audio Controls */}
              <div className="flex md:flex-col items-center justify-between md:justify-center gap-1.5 px-2">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg sm:text-xl font-black tracking-tighter text-white">
                    VS
                  </span>
                  {comboCount >= 2 && (
                    <span
                      className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded border ${
                        comboOwner === 'doom'
                          ? 'bg-[#052E16] border-[#4ADE80] text-[#86EFAC]'
                          : 'bg-[#431407] border-[#FB923C] text-[#FED7AA]'
                      }`}
                    >
                      {comboCount}x
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? 'Unmute arena audio' : 'Mute arena audio'}
                    className="p-1.5 rounded bg-[#111820] border border-[#334155] text-[#CBD5E1] hover:text-white hover:border-[#38BDF8] transition-colors cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5 text-[#EF4444]" /> : <Volume2 className="w-3.5 h-3.5 text-[#4ADE80]" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setVolume(v);
                      if (v > 0 && muted) setMuted(false);
                    }}
                    aria-label="Arena audio volume"
                    className="w-14 sm:w-16 accent-[#22B56B] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={handleSwitchSide}
                    className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-[#111820] border border-[#334155] text-[#CBD5E1] hover:text-white hover:border-[#F97316] transition-colors cursor-pointer"
                  >
                    Switch
                  </button>
                </div>
              </div>

              {/* Doctor Doom Boss HP & Energy */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                  <span className="font-mono text-[#E2E8F0]">
                    {doomHp}/{MAX_HP} HP • {doomHits}/{WIN_HIT_TARGET} HITS
                  </span>
                  <span className="text-[#4ADE80] inline-flex items-center gap-1.5">
                    {allegiance === 'doom' && (
                      <span className="text-[9px] text-[#4ADE80] border border-[#4ADE80]/50 px-1 rounded">
                        YOU
                      </span>
                    )}
                    {rageMode && <Flame className="w-3.5 h-3.5 text-[#86EFAC] animate-pulse" />}
                    Dr. Doom
                    <span className="w-2 h-2 rounded-full bg-[#22B56B]" />
                  </span>
                </div>
                <div className="relative h-3.5 sm:h-4 rounded-sm bg-[#121820] border border-[#22B56B]/50 overflow-hidden">
                  <div
                    className="absolute inset-y-0 right-0 bg-[#86EFAC]/45 transition-all duration-300"
                    style={{ width: `${(doomGhostHp / MAX_HP) * 100}%` }}
                  />
                  <div
                    className={`absolute inset-y-0 right-0 transition-all duration-150 ${
                      rageMode
                        ? 'bg-gradient-to-l from-[#14532D] via-[#22B56B] to-[#86EFAC]'
                        : 'bg-gradient-to-l from-[#065F46] via-[#10B981] to-[#22B56B]'
                    }`}
                    style={{ width: `${(doomHp / MAX_HP) * 100}%` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono text-[#86EFAC] w-9">{doomEnergy}%</span>
                  <div className="relative flex-1 h-1.5 rounded-full bg-[#121820] overflow-hidden">
                    <div
                      className={`absolute inset-y-0 right-0 transition-all duration-200 ${
                        doomEnergy >= 100
                          ? 'bg-gradient-to-l from-[#22B56B] to-[#DCFCE7] shadow-[0_0_12px_#4ADE80]'
                          : 'bg-[#22B56B]'
                      }`}
                      style={{ width: `${doomEnergy}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === BATTLEFIELD STAGE === */}
        <div
          className={`relative ${
            phase === 'select'
              ? 'min-h-[420px] sm:h-[430px] md:h-[480px]'
              : 'h-[350px] sm:h-[430px] md:h-[480px]'
          } overflow-hidden select-none ${shaking ? 'animate-arena-shake' : ''}`}
        >
          {/* Dynamic Camera Wrapper */}
          <div
            className={`absolute inset-0 transition-transform ease-out ${
              slowMo ? 'duration-500' : 'duration-200'
            }`}
            style={{
              transform: `scale(${cameraStyle.scale}) translate3d(${cameraStyle.xPct}%, 0, 0)`,
            }}
          >
            {/* Destroyed Futuristic NYC Battlefield Backdrop with Parallax */}
            <div
              className="absolute inset-0 -mx-8 bg-cover bg-center transition-transform duration-300 ease-out"
              style={{
                backgroundImage: `linear-gradient(110deg, rgba(249,115,22,0.22) 0%, rgba(10,14,18,0.45) 48%, rgba(34,181,107,0.28) 100%), url(${battlefieldBg})`,
                transform: `translate3d(${parallaxShift}px, 0, 0) scale(1.06)`,
                filter: rageMode ? 'brightness(0.55) saturate(1.35) contrast(1.15)' : 'brightness(0.88)',
              }}
            />

            {/* Split Atmospheric Lighting: Orange/Blue Left vs Emerald Green Right */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_65%,rgba(249,115,22,0.28),transparent_52%),radial-gradient(ellipse_at_22%_30%,rgba(56,189,248,0.22),transparent_48%),radial-gradient(ellipse_at_82%_55%,rgba(34,181,107,0.34),transparent_55%)]" />

            {/* Darkened stormy vignette in Rage Mode */}
            {rageMode && (
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_50%,rgba(34,181,107,0.18),rgba(2,10,6,0.72)_80%)]" />
            )}

            {/* Glowing Battlefield Horizon / Floor Boundaries */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#05080B]/95 via-[#05080B]/45 to-transparent" />
            <div
              className="pointer-events-none absolute inset-x-6 bottom-5 h-[2px]"
              style={{
                background:
                  'linear-gradient(90deg, rgba(249,115,22,0.8) 0%, rgba(56,189,248,0.75) 42%, rgba(226,232,240,0.9) 50%, rgba(34,181,107,0.9) 100%)',
                boxShadow: rageMode ? '0 0 18px rgba(74,222,128,0.85)' : '0 0 12px rgba(56,189,248,0.45)',
              }}
            />

            {/* Live Particle & Attack VFX Canvas */}
            <BattleVfxCanvas
              rageMode={rageMode}
              burst={vfxBurst}
              victoryFaction={phase === 'victory' ? winner : null}
            />

            {/* Direct tap-to-punch opponent area */}
            {phase === 'fighting' && (
              <button
                type="button"
                aria-label="Tap opponent to strike"
                onClick={() => playerAttack('light')}
                className="absolute inset-y-0 z-10 cursor-crosshair bg-transparent"
                style={{
                  left: allegiance === 'avengers' ? '45%' : '0%',
                  right: allegiance === 'avengers' ? '0%' : '45%',
                }}
              />
            )}

            {/* AVENGER FIGHTER */}
            {phase !== 'select' && (
              <div
                className="absolute bottom-5 sm:bottom-7 z-10 w-[150px] h-[228px] sm:w-[208px] sm:h-[304px] md:w-[250px] md:h-[346px] -translate-x-1/2 transition-[left] duration-200 ease-out pointer-events-none"
                style={{
                  left: `${avengerPos}%`,
                  opacity: phase === 'victory' && winner === 'doom' ? 0.35 : 1,
                }}
              >
                <FighterSprite
                  role="avenger"
                  heroId={heroId}
                  anim={avengerAnim}
                  hitFlash={avengerHitFlash}
                />
              </div>
            )}

            {/* DOCTOR DOOM FIGHTER */}
            {phase !== 'select' && (
              <div
                className="absolute bottom-5 sm:bottom-7 z-10 w-[166px] h-[144px] sm:w-[252px] sm:h-[214px] md:w-[310px] md:h-[260px] -translate-x-1/2 transition-[left] duration-200 ease-out pointer-events-none"
                style={{
                  left: `${doomPos}%`,
                  opacity: phase === 'victory' && winner === 'avengers' ? 0.35 : 1,
                }}
              >
                <FighterSprite
                  role="doom"
                  anim={doomAnim}
                  rageMode={rageMode}
                  hitFlash={doomHitFlash}
                />
              </div>
            )}
          </div>

          {/* Impact Screen Flash */}
          {impactFlash !== 'none' && (
            <div
              className={`pointer-events-none absolute inset-0 z-30 ${
                impactFlash === 'white'
                  ? 'bg-white/45'
                  : impactFlash === 'green'
                    ? 'bg-[#22B56B]/35'
                    : impactFlash === 'blue'
                      ? 'bg-[#38BDF8]/35'
                      : 'bg-[#F97316]/30'
              }`}
            />
          )}

          {/* Floating Damage & Status Numbers */}
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
            {callouts.map((c) => (
              <div
                key={c.id}
                className="absolute animate-dmg-float text-center whitespace-nowrap"
                style={{ left: `${c.xPct}%`, top: `${c.yPct}%` }}
              >
                <div
                  className={`font-display font-black tracking-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] ${
                    c.tone === 'crit'
                      ? 'text-3xl sm:text-4xl text-[#FDE047]'
                      : c.tone === 'special'
                        ? 'text-2xl sm:text-3xl text-[#7DD3FC]'
                        : c.tone === 'heavy'
                          ? 'text-2xl sm:text-3xl text-[#FB923C]'
                          : c.tone === 'doom'
                            ? 'text-2xl text-[#4ADE80]'
                            : c.tone === 'block' || c.tone === 'dodge'
                              ? 'text-lg sm:text-xl text-[#E2E8F0]'
                              : 'text-xl sm:text-2xl text-white'
                  }`}
                >
                  {c.text}
                </div>
                {c.subText && (
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/95 drop-shadow">
                    {c.subText}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Epic Combo Slam Banner */}
          {comboBanner && phase === 'fighting' && (
            <div
              key={comboBanner.id}
              className="pointer-events-none absolute left-1/2 top-[34%] z-40 animate-combo-slam text-center"
            >
              <div
                className={`font-display text-3xl sm:text-5xl font-black italic uppercase tracking-tight drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)] ${
                  comboBanner.accent === 'green'
                    ? 'text-[#4ADE80]'
                    : comboBanner.accent === 'blue'
                      ? 'text-[#38BDF8]'
                      : comboBanner.accent === 'gold'
                        ? 'text-[#FDE047]'
                        : 'text-[#FB923C]'
                }`}
              >
                {comboBanner.label}
              </div>
            </div>
          )}

          {/* Rage Mode Alert */}
          {rageBannerVisible && (
            <div className="pointer-events-none absolute inset-x-0 top-14 z-40 flex justify-center px-4">
              <div className="px-5 py-2 rounded border border-[#4ADE80] bg-[#052E16]/90 text-[#DCFCE7] text-xs sm:text-sm font-black uppercase tracking-[0.2em] shadow-[0_0_32px_rgba(74,222,128,0.65)] inline-flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#4ADE80]" />
                Doctor Doom Rage Mode Activated!
              </div>
            </div>
          )}

          {/* Live Attack Feed Chip */}
          {phase === 'fighting' && actionFeed && (
            <div className="pointer-events-none absolute left-1/2 bottom-2.5 -translate-x-1/2 z-30 px-3 py-1 rounded bg-[#070B0F]/80 border border-white/15 text-[10px] font-bold uppercase tracking-[0.18em] text-[#E2E8F0] whitespace-nowrap">
              {actionFeed}
            </div>
          )}

          {/* === PHASE 1: FACTION & HERO SELECT OVERLAY === */}
          {phase === 'select' && (
            <div className="relative z-30 h-full w-full flex flex-col justify-between p-4 sm:p-6 bg-gradient-to-t from-[#05080B]/95 via-[#05080B]/70 to-[#05080B]/80">
              <div className="text-center">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.28em] text-[#94A3B8]">
                  Choose Your Allegiance
                </p>
                <h3 className="font-display text-2xl sm:text-4xl font-black uppercase tracking-tight text-white mt-1">
                  Enter The <span className="text-[#F97316]">Battle</span> For{' '}
                  <span className="text-[#22B56B]">Earth-616</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5 max-w-4xl w-full mx-auto my-auto py-3">
                {/* Play as Avengers Card + 5-Hero Selector */}
                <div className="rounded-lg border border-[#F97316]/50 bg-[#0B1117]/88 p-3 sm:p-4 backdrop-blur-md flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-widest text-[#FB923C]">
                        Earth&apos;s Mightiest Heroes
                      </span>
                      <Swords className="w-4 h-4 text-[#38BDF8]" />
                    </div>
                    <p className="text-[11px] text-[#CBD5E1] mt-1">
                      Select your champion &amp; special attack:
                    </p>
                    <div className="grid grid-cols-5 gap-1.5 mt-2.5">
                      {AVENGER_LIST.map((hero) => {
                        const active = hero.id === heroId;
                        return (
                          <button
                            key={hero.id}
                            type="button"
                            onClick={() => setHeroId(hero.id)}
                            className={`px-1 py-1.5 rounded border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                              active
                                ? 'bg-[#172554] border-[#38BDF8] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                                : 'bg-[#0F172A] border-[#334155] text-[#94A3B8] hover:text-white hover:border-[#64748B]'
                            }`}
                          >
                            <div className="w-10 h-11 sm:w-11 sm:h-12 flex items-center justify-center overflow-hidden rounded-sm bg-[#06090D]/70">
                              <img
                                src={hero.avatarUrl}
                                alt={hero.imageAlt}
                                draggable={false}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="text-[9px] sm:text-[10px] font-bold leading-tight truncate w-full">
                              {hero.id === 'cap'
                                ? 'Cap'
                                : hero.id === 'spiderman'
                                  ? 'Spidey'
                                  : hero.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-2.5 text-[11px] text-[#93C5FD] font-semibold">
                      Special: {currentHero.specialName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startBattle('avengers', heroId)}
                    className="w-full min-h-[44px] rounded bg-gradient-to-r from-[#EA580C] to-[#0284C7] hover:brightness-110 text-white font-display font-black uppercase tracking-wider text-sm transition-all cursor-pointer shadow-[0_8px_24px_rgba(249,115,22,0.35)]"
                  >
                    Play As Avengers ({currentHero.name})
                  </button>
                </div>

                {/* Play as Doctor Doom Card */}
                <div className="rounded-lg border border-[#22B56B]/55 bg-[#07120D]/88 p-3 sm:p-4 backdrop-blur-md flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-widest text-[#4ADE80]">
                        Ruler of Latveria
                      </span>
                      <Sparkles className="w-4 h-4 text-[#4ADE80]" />
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <div className="w-20 h-16 sm:w-24 sm:h-[72px] shrink-0 rounded border border-[#22B56B]/40 bg-[#040B07]/85 overflow-hidden flex items-end justify-center p-1">
                        <img
                          src={DOOM_IMAGE_URL}
                          alt="Doctor Doom in steel mask and green hood"
                          draggable={false}
                          className="w-full h-full object-contain object-bottom drop-shadow-[0_0_10px_rgba(34,181,107,0.5)]"
                        />
                      </div>
                      <ul className="grid grid-cols-2 gap-1.5 flex-1 text-[10px] font-semibold text-[#BBF7D0]">
                        <li className="px-2 py-1 rounded bg-[#052E16]/80 border border-[#22B56B]/30">
                          Doom Strike
                        </li>
                        <li className="px-2 py-1 rounded bg-[#052E16]/80 border border-[#22B56B]/30">
                          Mystic Blast
                        </li>
                        <li className="px-2 py-1 rounded bg-[#052E16]/80 border border-[#22B56B]/30">
                          Doom Shield
                        </li>
                        <li className="px-2 py-1 rounded bg-[#052E16]/80 border border-[#22B56B]/30">
                          Telekinetic Crush
                        </li>
                      </ul>
                    </div>
                    <div className="mt-2 text-[11px] text-[#4ADE80] font-bold">
                      Ultimate: DOOMSDAY (100% Energy)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startBattle('doom', heroId)}
                    className="w-full min-h-[44px] rounded bg-gradient-to-r from-[#065F46] to-[#16A34A] hover:brightness-110 text-white font-display font-black uppercase tracking-wider text-sm transition-all cursor-pointer shadow-[0_8px_24px_rgba(34,181,107,0.35)]"
                  >
                    Play As Dr. Doom
                  </button>
                </div>
              </div>

              <div className="text-center text-[10px] sm:text-xs text-[#94A3B8] uppercase tracking-widest">
                First to 10 Hits or 0 HP Knockout Wins • Keyboard &amp; Touch Ready
              </div>
            </div>
          )}

          {/* === PHASE 2: CINEMATIC INTRO & COUNTDOWN === */}
          {phase === 'intro' && (
            <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#05080B]/35 px-4 text-center">
              {!countdownLabel ? (
                <div className="animate-splash-pop">
                  <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.32em] text-[#4ADE80] mb-2">
                    {currentHero.name} vs Doctor Doom
                  </p>
                  <p className="font-display text-xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)]">
                    One Battle. Two Legacies. One Survivor.
                  </p>
                </div>
              ) : (
                <div
                  key={countdownLabel}
                  className={`font-display font-black italic uppercase animate-combo-slam drop-shadow-[0_8px_32px_rgba(0,0,0,0.98)] ${
                    countdownLabel === 'FIGHT!'
                      ? 'text-5xl sm:text-7xl md:text-8xl text-[#FDE047]'
                      : 'text-6xl sm:text-8xl text-white'
                  }`}
                >
                  {countdownLabel}
                </div>
              )}
            </div>
          )}

          {/* === PHASE 4: EPIC VICTORY OVERLAY === */}
          {phase === 'victory' && winner && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-t from-[#05080B]/95 via-[#05080B]/70 to-[#05080B]/55 text-center backdrop-blur-[2px]">
              <div className="animate-splash-pop max-w-xl w-full">
                <p
                  className={`text-xs font-bold uppercase tracking-[0.28em] mb-1 ${
                    winner === 'doom' ? 'text-[#4ADE80]' : 'text-[#FB923C]'
                  }`}
                >
                  {winner === 'doom' ? 'Doctor Doom Victorious' : `${currentHero.name} Victorious`}
                </p>
                <h3 className="font-display text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
                  {winner === 'doom'
                    ? 'ALL WILL BOW BEFORE DOOM.'
                    : 'EARTH-616 REMAINS UNCONQUERED.'}
                </h3>

                {/* Battle Statistics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-5 text-left">
                  <div className="rounded bg-[#0A0F14]/90 border border-white/10 p-2.5">
                    <div className="text-[9px] uppercase tracking-wider text-[#94A3B8]">Hits Score</div>
                    <div className="font-mono text-sm sm:text-base font-bold text-white">
                      {avengersHits} – {doomHits}
                    </div>
                  </div>
                  <div className="rounded bg-[#0A0F14]/90 border border-white/10 p-2.5">
                    <div className="text-[9px] uppercase tracking-wider text-[#94A3B8]">Damage Dealt</div>
                    <div className="font-mono text-sm sm:text-base font-bold text-[#FB923C]">
                      {matchStats.playerDamageDealt}
                    </div>
                  </div>
                  <div className="rounded bg-[#0A0F14]/90 border border-white/10 p-2.5">
                    <div className="text-[9px] uppercase tracking-wider text-[#94A3B8]">Max Combo</div>
                    <div className="font-mono text-sm sm:text-base font-bold text-[#38BDF8]">
                      {matchStats.maxCombo}x
                    </div>
                  </div>
                  <div className="rounded bg-[#0A0F14]/90 border border-white/10 p-2.5">
                    <div className="text-[9px] uppercase tracking-wider text-[#94A3B8]">Crits / Counters</div>
                    <div className="font-mono text-sm sm:text-base font-bold text-[#4ADE80]">
                      {matchStats.criticalHits} / {matchStats.perfectCounters}
                    </div>
                  </div>
                </div>

                {grantedTitle && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded bg-[#052E16]/80 border border-[#4ADE80]/50 text-[#BBF7D0] text-xs font-bold uppercase tracking-wider">
                    <Award className="w-4 h-4" />
                    Granted Title: {grantedTitle}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => startBattle(allegiance || winner, heroId)}
                    className={`min-h-[46px] px-6 rounded font-display font-black uppercase tracking-wider text-sm text-white inline-flex items-center gap-2 cursor-pointer transition-all hover:brightness-110 ${
                      winner === 'doom'
                        ? 'bg-gradient-to-r from-[#065F46] to-[#16A34A]'
                        : 'bg-gradient-to-r from-[#EA580C] to-[#0284C7]'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    Rematch
                  </button>
                  <button
                    type="button"
                    onClick={handleSwitchSide}
                    className="min-h-[46px] px-6 rounded bg-[#111820] border border-[#334155] hover:border-white text-[#E2E8F0] font-display font-bold uppercase tracking-wider text-sm cursor-pointer transition-colors"
                  >
                    Switch Side
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* === TOUCH & DESKTOP CONTROLS DECK === */}
        {phase === 'fighting' && (
          <div className="bg-[#080C10] border-t border-[#1E293B] p-3 sm:p-4">
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              <button
                type="button"
                onClick={() => playerMove('left')}
                className="min-h-[48px] rounded bg-[#111820] border border-[#334155] hover:border-[#94A3B8] active:scale-95 text-[#E2E8F0] text-xs font-bold uppercase flex flex-col items-center justify-center cursor-pointer transition-transform"
              >
                <span>← Move</span>
                <span className="text-[9px] text-[#64748B] font-mono hidden sm:inline">A</span>
              </button>
              <button
                type="button"
                onClick={() => playerMove('right')}
                className="min-h-[48px] rounded bg-[#111820] border border-[#334155] hover:border-[#94A3B8] active:scale-95 text-[#E2E8F0] text-xs font-bold uppercase flex flex-col items-center justify-center cursor-pointer transition-transform"
              >
                <span>Move →</span>
                <span className="text-[9px] text-[#64748B] font-mono hidden sm:inline">D</span>
              </button>

              <button
                type="button"
                onClick={() => playerAttack('light')}
                className="min-h-[48px] rounded bg-[#1E293B] border border-[#FB923C]/60 hover:bg-[#334155] active:scale-95 text-white text-xs font-black uppercase flex flex-col items-center justify-center cursor-pointer transition-transform"
              >
                <span className="inline-flex items-center gap-1">
                  <Swords className="w-3.5 h-3.5 text-[#FB923C]" />
                  {allegiance === 'doom' ? 'Strike' : 'Punch'}
                </span>
                <span className="text-[9px] text-[#CBD5E1] font-mono hidden sm:inline">J</span>
              </button>

              <button
                type="button"
                onClick={() => playerAttack('heavy')}
                className="min-h-[48px] rounded bg-[#3B1D0A] border border-[#F97316] hover:bg-[#4F250B] active:scale-95 text-[#FFEDD5] text-xs font-black uppercase flex flex-col items-center justify-center cursor-pointer transition-transform"
              >
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[#F97316]" />
                  {allegiance === 'doom' ? 'Crush' : 'Heavy'}
                </span>
                <span className="text-[9px] text-[#FDBA74] font-mono hidden sm:inline">K</span>
              </button>

              <button
                type="button"
                onClick={playerBlock}
                className={`min-h-[48px] rounded border active:scale-95 text-xs font-black uppercase flex flex-col items-center justify-center cursor-pointer transition-all ${
                  isPlayerBlocking
                    ? 'bg-[#0C4A6E] border-[#7DD3FC] text-white'
                    : 'bg-[#0F172A] border-[#38BDF8]/60 hover:bg-[#172554] text-[#BAE6FD]'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" />
                  {allegiance === 'doom' ? 'Shield' : 'Block'}
                </span>
                <span className="text-[9px] opacity-75 font-mono hidden sm:inline">L</span>
              </button>

              <button
                type="button"
                onClick={playerDodge}
                className={`min-h-[48px] rounded border active:scale-95 text-xs font-black uppercase flex flex-col items-center justify-center cursor-pointer transition-all ${
                  isPlayerDodging
                    ? 'bg-[#1E293B] border-white text-white'
                    : 'bg-[#0F172A] border-[#64748B] hover:border-white text-[#CBD5E1]'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5" />
                  Dodge
                </span>
                <span className="text-[9px] opacity-75 font-mono hidden sm:inline">Space</span>
              </button>

              <button
                type="button"
                onClick={() => playerAttack('special')}
                className={`min-h-[48px] rounded border active:scale-95 text-xs font-black uppercase flex flex-col items-center justify-center cursor-pointer transition-transform ${
                  allegiance === 'doom'
                    ? 'bg-[#052E16] border-[#22B56B] hover:bg-[#064E3B] text-[#BBF7D0]'
                    : 'bg-[#0C4A6E] border-[#38BDF8] hover:bg-[#075985] text-[#E0F2FE]'
                }`}
              >
                <span className="inline-flex items-center gap-1 truncate px-1">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  {allegiance === 'doom' ? 'Mystic' : currentHero.specialShort}
                </span>
                <span className="text-[9px] opacity-80 font-mono hidden sm:inline">U</span>
              </button>

              <button
                type="button"
                disabled={!ultimateReady}
                onClick={() => playerAttack('ultimate')}
                className={`min-h-[48px] rounded border text-xs font-black uppercase flex flex-col items-center justify-center transition-all ${
                  ultimateReady
                    ? allegiance === 'doom'
                      ? 'bg-gradient-to-r from-[#065F46] to-[#22B56B] border-[#DCFCE7] text-white shadow-[0_0_20px_rgba(74,222,128,0.65)] animate-pulse cursor-pointer active:scale-95'
                      : 'bg-gradient-to-r from-[#EA580C] to-[#0284C7] border-[#FDE047] text-white shadow-[0_0_20px_rgba(56,189,248,0.65)] animate-pulse cursor-pointer active:scale-95'
                    : 'bg-[#0B0F14] border-[#1E293B] text-[#475569] cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {allegiance === 'doom' ? 'DOOMSDAY' : 'ULTIMATE'}
                </span>
                <span className="text-[9px] font-mono">
                  {ultimateReady ? 'READY (I)' : `${playerEnergy}%`}
                </span>
              </button>
            </div>
            {(isAiBlocking || isAiDodging) && (
              <p className="text-center text-[10px] font-bold uppercase tracking-widest text-[#94A3B8] mt-2">
                {isAiBlocking
                  ? allegiance === 'avengers'
                    ? 'Doctor Doom raised Doom Shield!'
                    : `${currentHero.name} is blocking!`
                  : 'Opponent is dodging!'}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
