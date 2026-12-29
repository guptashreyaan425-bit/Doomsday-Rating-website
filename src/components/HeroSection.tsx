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
    <section className="relative border-b border-metallic-border/80 bg-[#050708] overflow-hidden cinema-letterbox-border">
      {/* Full-Bleed Blurred Key-Art Backdrop for Widescreen Cinema Depth */}
      {!imageFailed && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={HERO_IMAGE_URL}
            alt=""
            className="w-full h-full object-cover object-top scale-115 opacity-25 blur-2xl saturate-125"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050708] via-[#050708]/82 to-[#050708]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050708] via-transparent to-[#050708]/80" />
        </div>
      )}

      {/* Atmospheric Spotlight Glows */}
      <div
        className="pointer-events-none absolute -top-24 right-0 w-[620px] h-[620px] rounded-full bg-emerald-bright/20 blur-[120px] animate-cinema-aura"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-24 w-[520px] h-[520px] rounded-full bg-doom-green/35 blur-[120px] animate-cinema-aura"
        style={{ animationDelay: '-2.5s' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 cinema-scanlines opacity-40"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center relative z-10">
        {/* Left Column: Theatrical Headline + CTAs + Live Stats */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg relative z-10 animate-cinema-hero-in">
          <div className="flex flex-wrap items-center gap-gutter-sm font-label text-label-sm uppercase tracking-[0.22em]">
            <span className="text-leather-gold">Certified Doom</span>
            <span className="text-dark-on-surface-variant/60" aria-hidden="true">·</span>
            <span className="text-emerald-bright">Avengers: Doomsday 2026</span>
          </div>

          <h1 className="font-display text-[clamp(2.5rem,5vw,4.35rem)] leading-[0.98] font-black uppercase tracking-tight text-white text-balance drop-shadow-[0_12px_36px_rgba(0,0,0,0.92)]">
            All Hope Lies In{' '}
            <span className="relative inline-block bg-gradient-to-b from-[#D1FAE5] via-emerald-bright to-doom-green bg-clip-text text-transparent drop-shadow-[0_0_38px_rgba(34,181,107,0.45)]">
              Doom.
            </span>
          </h1>

          <p className="font-body text-body-lg text-dark-on-surface-variant max-w-prose text-pretty leading-relaxed">
            Unfiltered Gen-Z verdicts, chaotic theater reactions, and multiverse wishlists for{' '}
            <strong className="text-white font-semibold">Avengers: Doomsday</strong>. Rate
            the hype, log your dream cameos, and see if Victor Von Doom clears the MCU.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <a
              href="#rate-form"
              className="inline-flex items-center justify-center gap-gutter-sm bg-gradient-to-r from-emerald-bright to-[#16A34A] text-on-emerald-bright px-gutter-lg py-gutter-md rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[0_10px_32px_rgba(34,181,107,0.4)] hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_14px_40px_rgba(34,181,107,0.55)] active:translate-y-0 transition-all duration-200 whitespace-nowrap"
            >
              <Star className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Rate Movie</span>
            </a>

            <a
              href="#trailer"
              className="inline-flex items-center justify-center gap-gutter-sm bg-white/6 hover:bg-white/12 text-white border border-armor-silver/45 hover:border-emerald-bright/80 backdrop-blur-md px-gutter-lg py-gutter-md rounded-sm font-label text-label-lg uppercase tracking-wider shadow-[0_10px_28px_rgba(0,0,0,0.5)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current text-emerald-bright" aria-hidden="true" />
              <span>Watch &amp; Rate Trailer</span>
            </a>

            <a
              href="#community-feed"
              className="inline-flex items-center justify-center gap-gutter-sm text-armor-silver hover:text-leather-gold px-gutter-sm py-gutter-md font-label text-label-md uppercase tracking-wider underline underline-offset-4 decoration-leather-gold/50 hover:decoration-leather-gold transition-colors whitespace-nowrap"
            >
              <span>Read {totalReviews.toLocaleString()} {totalReviews === 1 ? 'Take' : 'Takes'}</span>
            </a>
          </div>

          {/* Theatrical Live Stats Strip */}
          <div className="grid grid-cols-3 gap-gutter-md pt-gutter-lg border-t border-white/12 max-w-lg">
            <div>
              <p className="font-display text-headline-lg text-emerald-bright tabular-nums drop-shadow-[0_0_20px_rgba(34,181,107,0.3)]">
                {communityAvg} ★
              </p>
              <p className="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wider">
                Community Avg
              </p>
            </div>
            <div>
              <p className="font-display text-headline-lg text-white tabular-nums">
                {doomHypePct}%
              </p>
              <p className="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wider">
                Doom Hype
              </p>
            </div>
            <div>
              <p className="font-display text-headline-lg text-leather-gold tabular-nums">
                {wishlistCount.toLocaleString()}
              </p>
              <p className="font-label text-label-sm text-dark-on-surface-variant uppercase tracking-wider">
                Wishlists
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Imposing Cinematic Key Art Poster with Slow Breathing Zoom & Light Sweep */}
        <div className="lg:col-span-6 relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 bg-gradient-to-tr from-doom-green/40 via-emerald-bright/20 to-leather-gold/20 rounded-xl blur-3xl opacity-75 animate-cinema-aura"
          />
          <div className="relative bg-gradient-to-b from-armor-silver/25 via-metallic-grey/60 to-dark-surface-container-lowest p-[2px] rounded-md shadow-[0_32px_90px_rgba(0,0,0,0.95),0_0_54px_rgba(34,181,107,0.2)]">
            <div className="relative overflow-hidden rounded-[5px] bg-[#050708] h-96 md:h-[510px] cinema-sheen-layer">
              {!imageFailed ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Doctor Doom seated on a carved throne wearing a dark emerald hooded cloak, brass clasps with chains, leather belt, and detailed metallic armor and mask"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover object-top animate-ken-burns"
                />
              ) : (
                <HeroFallbackArtwork />
              )}
              <div className="absolute inset-0 doom-vignette pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050708] via-[#050708]/35 to-transparent pointer-events-none" />

              {/* Top Corner Framing Line */}
              <div className="absolute top-gutter-md left-gutter-md right-gutter-md flex items-center justify-between font-label text-[11px] uppercase tracking-[0.24em] text-armor-silver/80 pointer-events-none">
                <span>Latveria Dispatch</span>
                <span>No. 01</span>
              </div>

              <div className="absolute bottom-gutter-lg left-gutter-lg right-gutter-lg flex flex-wrap items-end justify-between gap-gutter-sm">
                <div className="min-w-0">
                  <p className="font-label text-[11px] text-emerald-bright uppercase tracking-[0.24em] mb-1">
                    Feature Presentation
                  </p>
                  <p className="font-display text-headline-lg text-white truncate drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
                    Victor Von Doom Era
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-headline-lg text-white tabular-nums leading-none drop-shadow-[0_0_20px_rgba(34,181,107,0.5)]">
                    {heroScoreOutOfTen}
                    <span className="text-body-md text-armor-silver/70 font-body"> / 10</span>
                  </p>
                  <p className="font-label text-[11px] uppercase tracking-[0.18em] text-emerald-bright mt-0.5">
                    Live Score
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle Thematic Label Below Right Corner */}
          <div className="hidden sm:flex items-center justify-end gap-2 mt-3 font-label text-[11px] uppercase tracking-[0.22em] text-emerald-bright/85">
            <Zap className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>Zero Mid Allowed</span>
          </div>
        </div>
      </div>
    </section>
  );
}
