import {
  AVENGER_ROSTER,
  DOOM_IMAGE_URL,
  type AvengerHeroId,
  type FighterAnimState,
} from './battleTypes';

interface FighterSpriteProps {
  role: 'doom' | 'avenger';
  heroId?: AvengerHeroId;
  anim: FighterAnimState;
  rageMode?: boolean;
  hitFlash?: boolean;
}

const ANIM_CLASS_MAP: Record<FighterAnimState, string> = {
  idle: 'fighter-idle',
  'walk-forward': 'fighter-walk-fwd',
  'walk-back': 'fighter-walk-back',
  'punch-left': 'fighter-punch-left',
  'punch-right': 'fighter-punch-right',
  heavy: 'fighter-heavy',
  block: 'fighter-block',
  hit: 'fighter-hit',
  knockback: 'fighter-knockback',
  dodge: 'fighter-dodge',
  special: 'fighter-special',
  ultimate: 'fighter-ultimate',
  victory: 'fighter-victory',
  defeat: 'fighter-defeat',
};

const DOOM_ANIM_CLASS_MAP: Record<FighterAnimState, string> = {
  ...ANIM_CLASS_MAP,
  'walk-forward': 'fighter-walk-fwd-doom',
  'walk-back': 'fighter-walk-back-doom',
  heavy: 'fighter-heavy-doom',
  hit: 'fighter-hit-doom',
  knockback: 'fighter-knockback-doom',
  dodge: 'fighter-dodge-doom',
  special: 'fighter-special-doom',
  defeat: 'fighter-defeat-doom',
};

/**
 * Renders the exact user-provided high-resolution character cutouts with:
 * - Zero stretching or distortion (strict object-contain + uniform transforms)
 * - Grounded layered contact shadows & ambient faction energy glow
 * - Cinematic rim lighting & Rage Mode mystic aura behind Doctor Doom
 * - Directional energy slash trails on attacks & translucent energy shield domes on block
 */
export function FighterSprite({
  role,
  heroId = 'ironman',
  anim,
  rageMode = false,
  hitFlash = false,
}: FighterSpriteProps) {
  const isDoom = role === 'doom';
  const hero = AVENGER_ROSTER[heroId];
  const imgSrc = isDoom ? DOOM_IMAGE_URL : hero.imageUrl;
  const imgAlt = isDoom ? 'Doctor Doom in armored mask and green hood' : hero.imageAlt;

  const isAttacking =
    anim === 'punch-left' ||
    anim === 'punch-right' ||
    anim === 'heavy' ||
    anim === 'special' ||
    anim === 'ultimate';
  const isHeavyOrSpecial = anim === 'heavy' || anim === 'special' || anim === 'ultimate';
  const isBlocking = anim === 'block';
  const isVictory = anim === 'victory';

  const animClass = (isDoom ? DOOM_ANIM_CLASS_MAP[anim] : ANIM_CLASS_MAP[anim]) || 'fighter-idle';

  const glowColor = isDoom
    ? rageMode
      ? 'rgba(74, 222, 128, 0.72)'
      : 'rgba(34, 181, 107, 0.48)'
    : hero.id === 'ironman'
      ? 'rgba(249, 115, 22, 0.52)'
      : hero.id === 'thor'
        ? 'rgba(56, 189, 248, 0.6)'
        : hero.id === 'hulk'
          ? 'rgba(249, 115, 22, 0.5)'
          : hero.id === 'cap'
            ? 'rgba(59, 130, 246, 0.55)'
            : 'rgba(239, 68, 68, 0.48)';

  const dropShadowFilter = hitFlash
    ? 'brightness(2.05) contrast(1.25) saturate(0.7)'
    : isDoom
      ? rageMode
        ? 'drop-shadow(0 0 26px rgba(74,222,128,0.8)) drop-shadow(0 18px 28px rgba(0,0,0,0.92))'
        : 'drop-shadow(0 0 18px rgba(34,181,107,0.45)) drop-shadow(0 18px 26px rgba(0,0,0,0.9))'
      : `drop-shadow(0 0 ${isAttacking || isVictory ? '22px' : '14px'} ${glowColor}) drop-shadow(0 18px 26px rgba(0,0,0,0.88))`;

  // Keep slight realistic breathing without clipping aspect ratio
  const uniformScale = isDoom ? 1.0 : hero.frameScale ?? 1.0;

  return (
    <div className="relative w-full h-full flex items-end justify-center select-none pointer-events-none">
      {/* Grounded contact shadow beneath the fighter */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[78%] h-5 sm:h-6 rounded-full blur-[6px] transition-all duration-200"
        style={{
          background: isDoom
            ? rageMode
              ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.95) 0%, rgba(34,181,107,0.52) 55%, transparent 78%)'
              : 'radial-gradient(ellipse at center, rgba(0,0,0,0.95) 0%, rgba(34,181,107,0.34) 52%, transparent 78%)'
            : `radial-gradient(ellipse at center, rgba(0,0,0,0.95) 0%, ${glowColor.replace(/0\.\d+\)$/, '0.32)')} 52%, transparent 78%)`,
          transform: `translateX(-50%) scale(${isAttacking ? 1.12 : isVictory ? 0.92 : 1})`,
          opacity: anim === 'defeat' ? 0.45 : 1,
        }}
      />

      {/* Ambient atmospheric aura halo behind character */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-3 top-6 rounded-full blur-2xl transition-all duration-300 ${
          rageMode && isDoom ? 'animate-pulse' : ''
        }`}
        style={{
          background: `radial-gradient(circle at 50% ${
            isDoom ? '45%' : hero.auraOffsetY ?? '50%'
          }, ${glowColor}, transparent 68%)`,
          opacity: isAttacking || isVictory || (rageMode && isDoom) ? 0.85 : 0.42,
        }}
      />

      {/* Rage Mode pulsing emerald rune ring behind Doctor Doom */}
      {isDoom && rageMode && (
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] aspect-square rounded-full border-2 border-[#4ADE80]/55 shadow-[0_0_40px_rgba(74,222,128,0.5)] animate-ping"
          style={{ animationDuration: '2.4s' }}
        />
      )}

      {/* Animated Fighter Cutout (rigid transforms preserve exact face & body proportions) */}
      <div
        className={`relative z-10 w-full h-full flex items-end justify-center will-change-transform ${animClass}`}
        style={{
          transformOrigin: 'center bottom',
        }}
      >
        <img
          src={imgSrc}
          alt={imgAlt}
          draggable={false}
          className="w-full h-full object-contain object-bottom transition-[filter] duration-150"
          style={{
            filter: dropShadowFilter,
            transform: uniformScale !== 1 ? `scale(${uniformScale})` : undefined,
            transformOrigin: 'center bottom',
          }}
        />

        {/* Dynamic kinetic strike glow arc on the front edge during attacks */}
        {isAttacking && (
          <div
            aria-hidden="true"
            className={`absolute top-1/2 -translate-y-1/2 rounded-full pointer-events-none ${
              isHeavyOrSpecial ? 'w-20 h-32 sm:w-28 sm:h-40' : 'w-12 h-24 sm:w-16 sm:h-28'
            } blur-sm ${isDoom ? '-left-6 sm:-left-9' : '-right-6 sm:-right-9'}`}
            style={{
              background: isDoom
                ? 'radial-gradient(ellipse at center, rgba(220,252,231,0.9) 0%, rgba(34,181,107,0.75) 45%, transparent 72%)'
                : `radial-gradient(ellipse at center, rgba(255,255,255,0.92) 0%, ${hero.accentColor} 45%, transparent 72%)`,
              opacity: isHeavyOrSpecial ? 0.92 : 0.72,
            }}
          />
        )}

        {/* Energy Shield Barrier on Block (Doom Shield / Avengers Guard) */}
        {isBlocking && (
          <div
            aria-hidden="true"
            className={`absolute inset-y-4 w-10 sm:w-14 rounded-full pointer-events-none ${
              isDoom
                ? '-left-3 sm:-left-5 border-l-4 border-[#4ADE80] bg-gradient-to-r from-[#4ADE80]/38 to-transparent shadow-[-12px_0_28px_rgba(74,222,128,0.65)]'
                : '-right-3 sm:-right-5 border-r-4 border-[#7DD3FC] bg-gradient-to-l from-[#38BDF8]/38 to-transparent shadow-[12px_0_28px_rgba(56,189,248,0.65)]'
            }`}
          />
        )}

        {/* subtle dark mist fade at very bottom of Doctor Doom bust portrait */}
        {isDoom && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 -bottom-1 h-6 bg-gradient-to-t from-[#05080B]/70 to-transparent"
          />
        )}
      </div>
    </div>
  );
}
