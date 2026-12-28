import { useState } from 'react';
import { Menu, Shield, X } from 'lucide-react';

interface NavbarProps {
  totalReviews: number;
}

export function Navbar({ totalReviews }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '#conflict-banner', label: 'The Conflict' },
    { href: '#rate-form', label: 'Rate & Wishlist' },
    { href: '#community-feed', label: 'Community Feed' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-dark-surface-container-lowest/90 backdrop-blur-md border-b-2 border-metallic-border shadow-[0_8px_32px_rgba(0,0,0,0.75)]">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
        <a href="#top" className="flex items-center gap-gutter-sm group min-w-0 shrink-0">
          <span className="inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 bg-doom-green border-2 border-armor-silver rounded-sm text-armor-silver shadow-[2px_2px_0px_#C4CBD2] shrink-0 transition-transform duration-snap group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
            <Shield className="w-4 h-4 md:w-5 md:h-5" strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="font-headline text-title-lg tracking-tight text-dark-on-surface uppercase truncate whitespace-nowrap">
            DOOMSDAY // VERDICT
          </span>
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-lg">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-label text-label-lg uppercase text-dark-on-surface hover:text-emerald-bright transition-colors duration-snap ease-snap whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <span
            role="status"
            aria-live="polite"
            className="hidden sm:inline-flex items-center gap-gutter-xs bg-metallic-grey text-on-metallic-grey border-2 border-metallic-border px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm uppercase tabular-nums whitespace-nowrap shrink-0"
          >
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-bright" aria-hidden="true" />
            <span>{totalReviews.toLocaleString()} VERDICTS</span>
          </span>

          <a
            href="#rate-form"
            className="shrink-0 inline-flex items-center justify-center gap-gutter-sm bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-sm md:px-gutter-md py-gutter-sm rounded-sm font-label text-label-md uppercase tracking-wider shadow-[3px_3px_0px_#C4CBD2] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#C4CBD2] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-transform duration-snap ease-snap whitespace-nowrap"
          >
            Drop Verdict
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 bg-metallic-grey border-2 border-metallic-border rounded-sm text-dark-on-surface hover:border-emerald-bright hover:text-emerald-bright transition-colors shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-metallic-border bg-dark-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-sm"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="font-label text-label-lg uppercase text-dark-on-surface hover:text-emerald-bright py-gutter-xs transition-colors"
            >
              {link.label}
            </a>
          ))}
          <span className="inline-flex items-center gap-gutter-xs pt-gutter-xs border-t border-metallic-border font-label text-label-sm uppercase text-armor-silver tabular-nums">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-bright" aria-hidden="true" />
            {totalReviews.toLocaleString()} VERDICTS
          </span>
        </nav>
      )}
    </header>
  );
}
