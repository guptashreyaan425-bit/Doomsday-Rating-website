import type { Faction } from '../../types';

export type AvengerHeroId = 'ironman' | 'thor' | 'hulk' | 'cap' | 'spiderman';

export type FighterAnimState =
  | 'idle'
  | 'walk-forward'
  | 'walk-back'
  | 'punch-left'
  | 'punch-right'
  | 'heavy'
  | 'block'
  | 'hit'
  | 'knockback'
  | 'dodge'
  | 'special'
  | 'ultimate'
  | 'victory'
  | 'defeat';

export type BattlePhase = 'select' | 'intro' | 'fighting' | 'victory';

export type MoveKind = 'light' | 'heavy' | 'special' | 'ultimate';

export type VfxKind =
  | 'spark'
  | 'repulsor'
  | 'lightning'
  | 'shockwave'
  | 'shield-throw'
  | 'web-strike'
  | 'mystic-blast'
  | 'telekinetic'
  | 'doomsday'
  | 'assemble'
  | 'rage-burst'
  | 'block-flash';

export interface AvengerProfile {
  id: AvengerHeroId;
  name: string;
  title: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  specialName: string;
  specialShort: string;
  ultimateName: string;
  vfx: VfxKind;
  damageBonus: number;
  imageUrl: string;
  avatarUrl: string;
  imageAlt: string;
  /** Optional subtle framing tweak so full body sits naturally on the arena floor */
  frameScale?: number;
  auraOffsetY?: string;
}

export const DOOM_IMAGE_URL = '/assets/fighters/doom.png';

export const AVENGER_ROSTER: Record<AvengerHeroId, AvengerProfile> = {
  ironman: {
    id: 'ironman',
    name: 'Iron Man',
    title: 'Armored Avenger',
    primaryColor: '#DC2626',
    secondaryColor: '#F59E0B',
    accentColor: '#38BDF8',
    specialName: 'Repulsor Blast & Aerial Strike',
    specialShort: 'Repulsor',
    ultimateName: 'Unibeam Overdrive',
    vfx: 'repulsor',
    damageBonus: 2,
    imageUrl: '/assets/fighters/ironman.png',
    avatarUrl: '/assets/fighters/ironman.png',
    imageAlt: 'Iron Man Mark 85 armored suit',
    frameScale: 1.0,
  },
  thor: {
    id: 'thor',
    name: 'Thor',
    title: 'God of Thunder',
    primaryColor: '#1E293B',
    secondaryColor: '#94A3B8',
    accentColor: '#38BDF8',
    specialName: 'Stormbreaker Lightning Strike',
    specialShort: 'Lightning',
    ultimateName: 'Bifrost Thunderclap',
    vfx: 'lightning',
    damageBonus: 3,
    imageUrl: '/assets/fighters/thor.png',
    avatarUrl: '/assets/fighters/thor.png',
    imageAlt: 'Thor holding Mjolnir surrounded by lightning',
    frameScale: 1.08,
  },
  hulk: {
    id: 'hulk',
    name: 'Hulk',
    title: 'World Breaker',
    primaryColor: '#16A34A',
    secondaryColor: '#4D7C0F',
    accentColor: '#F97316',
    specialName: 'Ground-Smashing Shockwave',
    specialShort: 'Smash',
    ultimateName: 'Gamma Quake',
    vfx: 'shockwave',
    damageBonus: 4,
    imageUrl: '/assets/fighters/hulk.png',
    avatarUrl: '/assets/fighters/hulk.png',
    imageAlt: 'Hulk unleashing a smashing punch',
    frameScale: 1.06,
  },
  cap: {
    id: 'cap',
    name: 'Captain America',
    title: 'First Avenger',
    primaryColor: '#1D4ED8',
    secondaryColor: '#DC2626',
    accentColor: '#E2E8F0',
    specialName: 'Vibranium Shield Throw',
    specialShort: 'Shield Throw',
    ultimateName: 'Sentinel Charge',
    vfx: 'shield-throw',
    damageBonus: 1,
    imageUrl: '/assets/fighters/cap.png',
    avatarUrl: '/assets/fighters/cap.png',
    imageAlt: 'Captain America with Vibranium shield in action pose',
    frameScale: 1.04,
  },
  spiderman: {
    id: 'spiderman',
    name: 'Spider-Man',
    title: 'Friendly Neighborhood',
    primaryColor: '#EF4444',
    secondaryColor: '#1E3A8A',
    accentColor: '#E0F2FE',
    specialName: 'Web Strike Flurry',
    specialShort: 'Web Strike',
    ultimateName: 'Iron Spider Barrage',
    vfx: 'web-strike',
    damageBonus: 1,
    imageUrl: '/assets/fighters/spiderman.png',
    avatarUrl: '/assets/fighters/spiderman.png',
    imageAlt: 'Spider-Man in red and blue suit',
    frameScale: 1.0,
    auraOffsetY: '55%',
  },
};

export const AVENGER_LIST: AvengerProfile[] = [
  AVENGER_ROSTER.ironman,
  AVENGER_ROSTER.thor,
  AVENGER_ROSTER.hulk,
  AVENGER_ROSTER.cap,
  AVENGER_ROSTER.spiderman,
];

export interface DoomPowerProfile {
  id: 'strike' | 'mystic' | 'shield' | 'crush' | 'doomsday';
  name: string;
  vfx: VfxKind;
  damage: number;
  energyCost: number;
}

export const DOOM_POWERS: Record<DoomPowerProfile['id'], DoomPowerProfile> = {
  strike: { id: 'strike', name: 'Doom Strike', vfx: 'spark', damage: 11, energyCost: 0 },
  mystic: { id: 'mystic', name: 'Mystic Blast', vfx: 'mystic-blast', damage: 18, energyCost: 0 },
  shield: { id: 'shield', name: 'Doom Shield', vfx: 'block-flash', damage: 0, energyCost: 0 },
  crush: { id: 'crush', name: 'Telekinetic Crush', vfx: 'telekinetic', damage: 22, energyCost: 30 },
  doomsday: { id: 'doomsday', name: 'DOOMSDAY', vfx: 'doomsday', damage: 34, energyCost: 100 },
};

export interface FloatingCallout {
  id: number;
  text: string;
  subText?: string;
  xPct: number;
  yPct: number;
  tone: 'light' | 'heavy' | 'crit' | 'block' | 'dodge' | 'special' | 'doom' | 'heal';
}

export interface ComboBanner {
  id: number;
  label: string;
  accent: 'orange' | 'blue' | 'green' | 'gold';
}

export interface BattleMatchStats {
  playerDamageDealt: number;
  playerHitsLanded: number;
  maxCombo: number;
  criticalHits: number;
  perfectCounters: number;
  specialsUsed: number;
  blocksSuccess: number;
}

export const MAX_HP = 100;
export const WIN_HIT_TARGET = 10;
export const RAGE_HP_THRESHOLD = 25;
export const BATTLEFIELD_IMAGE = '/src/assets/images/doomsday_nyc_battlefield_1798617530313.jpg';

export function getComboBanner(combo: number, faction: Faction, isCrit: boolean): ComboBanner | null {
  const id = Date.now() + combo;
  if (combo === 20) return { id, label: 'UNSTOPPABLE!', accent: 'gold' };
  if (combo === 10) {
    return {
      id,
      label: faction === 'doom' ? 'DOOM UNLEASHED!' : 'AVENGERS ASSEMBLE!',
      accent: faction === 'doom' ? 'green' : 'blue',
    };
  }
  if (combo === 5) return { id, label: 'BRUTAL COMBO!', accent: 'orange' };
  if (combo === 2) return { id, label: 'DOUBLE HIT!', accent: faction === 'doom' ? 'green' : 'orange' };
  if (combo > 10 && combo % 5 === 0) return { id, label: 'LEGENDARY!', accent: 'gold' };
  if (isCrit) return { id, label: 'CRITICAL HIT!', accent: 'gold' };
  return null;
}

export const EMPTY_MATCH_STATS: BattleMatchStats = {
  playerDamageDealt: 0,
  playerHitsLanded: 0,
  maxCombo: 0,
  criticalHits: 0,
  perfectCounters: 0,
  specialsUsed: 0,
  blocksSuccess: 0,
};
