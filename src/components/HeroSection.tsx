import { useState } from 'react';
import { Play, Star, Zap } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seed';

interface HeroSectionProps {
  communityAvg: string;
  heroScoreOutOfTen: string;
  doomHypePct: number;
  wishlistCount: number;
  totalReviews: number;
}

function HeroFallbackArtwork() {
  return (
    <svg
      viewBox="0 0 640 480"
      className="w-full h-full block bg-dark-surface-container-lowest"
      role="img"
      aria-label="Stylized illustration of an armored emerald-cloaked monarch"
    >
      <defs>
        <radialGradient id="heroFallbackGlow" cx="50%" cy="38%" r="58%">
          <stop offset="0%" stopColor="#22B56B" stopOpacity="0.45" />
          <stop offset="48%" stopColor="#0B4F2E" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#0B0D0F" stopOpacity="1" />
        </radialGradient>
        <linearGradient id="heroSteel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E6EBF0" />
          <stop offset="45%" stopColor="#9FA8B2" />
          <stop offset="100%" stopColor="#343B42" />
        </linearGradient>
        <linearGradient id="heroCloak" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#136F42" />
          <stop offset="60%" stopColor="#0B4F2E" />
          <stop offset="100%" stopColor="#051F11" />
        </linearGradient>
      </defs>
      <rect width="640" height="480" fill="url(#heroFallbackGlow)" />
      {/* Hood & Cloak */}
      <path d="M120 480 L175 180 Q320 18 465 180 L520 480 Z" fill="url(#heroCloak)" stroke="#22B56B" strokeWidth="3" />
      <path d="M210 215 Q320 70 430 215 L408 320 Q320 355 232 320 Z" fill="#051F11" />
      {/* Sculpted Steel Mask */}
      <path d="M250 155 Q320 105 390 155 L380 265 Q320 308 260 265 Z" fill="url(#heroSteel)" stroke="#121518" strokeWidth="5" />
      {/* Brow Ridge & Eyes */}
      <path d="M255 185 L320 198 L385 185" fill="none" stroke="#24292E" strokeWidth="6" />
      <polygon points="274,196 306,204 282,213" fill="#22B56B" />
      <polygon points="366,196 334,204 358,213" fill="#22B56B" />
      {/* Mouthplate vents */}
      <line x1="296" y1="246" x2="344" y2="246" stroke="#121518" strokeWidth="4" />
      <line x1="292" y1="258" x2="348" y2="258" stroke="#121518" strokeWidth="4" />
      {/* Armor Pauldrons & Straps */}
      <path d="M150 370 Q210 310 260 335 L250 480 L120 480 Z" fill="url(#heroSteel)" stroke="#121518" strokeWidth="4" />
      <path d="M490 370 Q430 310 380 335 L390 480 L520 480 Z" fill="url(#heroSteel)" stroke="#121518" strokeWidth="4" />
      <line x1="210" y1="330" x2="430" y2="480" stroke="#8C4F23" strokeWidth="18" />
      <line x1="430" y1="330" x2="210" y2="480" stroke="#8C4F23" strokeWidth="18" />
      <circle cx="242" cy="352" r="16" fill="#C98A4B" stroke="#121518" strokeWidth="4" />
      <circle cx="398" cy="352" r="16" fill="#C98A4B" stroke="#121518" strokeWidth="4" />
    </svg>
  );
}

export function HeroSection({
  communityAvg,
  heroScoreOutOfTen,
  doomHypePct,
  wishlistCount,
  totalReviews,
}: HeroSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section className="relative border-b-2 border-metallic-border bg-gradient-to-b from-dark-surface-container-lowest via-dark-surface-container-low/90 to-dark-surface-container-lowest overflow-hidden">
      {/* Atmospheric Spotlight Glow */}
      <div
        className="pointer-events-none absolute -top-24 right-0 w-[560px] h-[560px] rounded-full bg-emerald-bright/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-24 w-[480px] h-[480px] rounded-full bg-doom-green/35 blur-3xl"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-xl md:py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center relative z-10">
        {/* Left Column: Brutalist Headline + Stickers + CTAs */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg relative z-10">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span
              role="status"
              className="inline-flex items-center justify-center bg-leather-brown text-on-leather-brown border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-xs rounded-full font-label text-label-sm uppercase -rotate-2 shadow-[2px_2px_0px_#C4CBD2]"
            >
              CERTIFIED DOOM
            </span>
            <span
              role="status"
              className="inline-flex items-center justify-center bg-doom-green text-on-doom-green border-2 border-emerald-bright px-gutter-md py-gutter-xs rounded-sm font-label text-label-sm uppercase rotate-1 shadow-[0_0_18px_rgba(34,181,107,0.3)]"
            >
              AVENGERS: DOOMSDAY // 2026
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase tracking-tight text-dark-on-surface text-balance drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
            ALL HOPE LIES IN{' '}
            <span className="bg-gradient-to-br from-doom-green to-dark-surface-container-lowest text-on-doom-green border-2 border-armor-silver px-gutter-sm inline-block -rotate-1 shadow-[0_0_32px_rgba(34,181,107,0.35),4px_4px_0px_#C4CBD2]">
              DOOM.
            </span>
          </h1>

          <p className="font-body text-body-lg text-dark-on-surface-variant max-w-prose text-pretty">
            Unfiltered Gen-Z verdicts, chaotic theater reactions, and multiverse wishlists for{' '}
            <strong className="text-dark-on-surface font-semibold">Avengers: Doomsday</strong>. Rate
            the hype, log your dream cameos, and see if Victor Von Doom clears the MCU.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <a
              href="#rate-form"
              className="inline-flex items-center justify-center gap-gutter-sm bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-lg py-gutter-md rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[0_0_24px_rgba(34,181,107,0.35),4px_4px_0px_#C4CBD2] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[0_0_32px_rgba(34,181,107,0.5),6px_6px_0px_#C4CBD2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-snap ease-snap whitespace-nowrap"
            >
              <Star className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Rate Movie</span>
            </a>

            <a
              href="#trailer"
              className="inline-flex items-center justify-center gap-gutter-sm bg-doom-green text-on-doom-green border-2 border-emerald-bright px-gutter-lg py-gutter-md rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[4px_4px_0px_#C4CBD2] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#C4CBD2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-snap ease-snap whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Watch &amp; Rate Trailer</span>
            </a>

            <a
              href="#community-feed"
              className="inline-flex items-center justify-center gap-gutter-sm bg-leather-brown text-on-leather-brown border-2 border-dark-surface-container-lowest px-gutter-lg py-gutter-md rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[4px_4px_0px_#22B56B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#22B56B] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-snap ease-snap whitespace-nowrap"
            >
              <span>Read {totalReviews.toLocaleString()} {totalReviews === 1 ? 'Take' : 'Takes'}</span>
            </a>
          </div>

          {/* Compact Stats Strip */}
          <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md border-t border-metallic-border max-w-lg">
            <div>
              <p className="font-headline text-headline-md text-emerald-bright tabular-nums">
                {communityAvg} ★
              </p>
              <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                Community Avg
              </p>
            </div>
            <div>
              <p className="font-headline text-headline-md text-armor-silver tabular-nums">
                {doomHypePct}%
              </p>
              <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                Doom Hype
              </p>
            </div>
            <div>
              <p className="font-headline text-headline-md text-dark-secondary tabular-nums">
                {wishlistCount.toLocaleString()}
              </p>
              <p className="font-label text-label-sm text-dark-on-surface-variant uppercase">
                Wishlists
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Imposing Cinematic Key Art + Atmospheric Vignette */}
        <div className="lg:col-span-6 relative">
          <div className="relative bg-gradient-to-br from-metallic-grey via-dark-surface-container to-dark-surface-container-lowest border-2 border-armor-silver rounded-md p-gutter-sm shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_48px_rgba(34,181,107,0.22),10px_10px_0px_#0B4F2E]">
            <div className="relative overflow-hidden rounded-sm bg-dark-surface-container-lowest h-80 md:h-[460px]">
              {!imageFailed ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Doctor Doom seated on a carved throne wearing a dark emerald hooded cloak, brass clasps with chains, leather belt, and detailed metallic armor and mask"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <HeroFallbackArtwork />
              )}
              <div className="absolute inset-0 doom-vignette pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container-lowest via-dark-surface-container-lowest/75 to-transparent pointer-events-none" />
              <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md flex flex-wrap items-end justify-between gap-gutter-sm">
                <div className="min-w-0">
                  <p className="inline-block bg-dark-surface-container-lowest/90 px-gutter-sm py-0.5 rounded-sm mb-1 font-label text-label-sm text-emerald-bright uppercase tracking-widest">
                    LATVERIA DISPATCH // NO. 01
                  </p>
                  <p className="font-headline text-headline-md text-dark-on-surface truncate drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                    Victor Von Doom Era
                  </p>
                </div>
                <span className="shrink-0 font-label text-label-md bg-armor-silver text-on-armor-silver border border-dark-surface-container-lowest px-gutter-sm py-gutter-xs rounded-sm tabular-nums whitespace-nowrap shadow-[2px_2px_0px_#0B4F2E]">
                  {heroScoreOutOfTen} / 10
                </span>
              </div>
            </div>
          </div>

          {/* Floating Sticker Tag */}
          <span className="hidden sm:inline-flex items-center gap-gutter-xs absolute -top-3 -right-2 bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-md py-gutter-xs rounded-full font-label text-label-sm uppercase rotate-3 shadow-[0_0_20px_rgba(34,181,107,0.4),3px_3px_0px_#8C4F23]">
            <Zap className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            ZERO MID ALLOWED
          </span>
        </div>
      </div>
    </section>
  );
}
