import { useState } from 'react';
import { Menu, Shield, Volume2, VolumeX, X, Zap } from 'lucide-react';
import type { VerdictNotification } from '../types';
import { NotificationBell } from './NotificationBell';

interface NavbarProps {
  totalReviews: number;
  stormEnabled: boolean;
  onToggleStorm: () => void;
  musicMuted: boolean;
  onToggleMusic: () => void;
  isSignedIn: boolean;
  notifications: VerdictNotification[];
  unreadCount: number;
  notificationsLoading: boolean;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onDeleteNotification: (id: string) => void;
}

export function Navbar({
  totalReviews,
  stormEnabled,
  onToggleStorm,
  musicMuted,
  onToggleMusic,
  isSignedIn,
  notifications,
  unreadCount,
  notificationsLoading,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onDeleteNotification,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '#trailer', label: 'Trailer Verdicts' },
    { href: '#conflict-banner', label: 'The Conflict' },
    { href: '#rate-form', label: 'Movie Verdicts' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#050709]/80 backdrop-blur-xl border-b border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-3.5 flex items-center justify-between gap-gutter-md">
        <a href="#top" className="flex items-center gap-gutter-sm group min-w-0 shrink-0">
          <span className="inline-flex items-center justify-center w-8 h-8 md:w-9 md:h-9 bg-gradient-to-br from-doom-green to-[#051F11] border border-emerald-bright/70 rounded-sm text-emerald-bright shadow-[0_0_20px_rgba(34,181,107,0.28)] shrink-0 transition-transform duration-200 group-hover:scale-105">
            <Shield className="w-4 h-4 md:w-5 md:h-5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="font-display font-black text-sm sm:text-title-lg tracking-wider text-white uppercase truncate whitespace-nowrap">
            DOOMSDAY <span className="text-emerald-bright font-normal opacity-80">/</span> VERDICT
          </span>
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-lg">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative font-label text-label-md uppercase tracking-[0.14em] text-armor-silver hover:text-white transition-colors duration-200 whitespace-nowrap shrink-0 after:absolute after:left-0 after:-bottom-1 after:h-[1.5px] after:w-full after:origin-left after:scale-x-0 after:bg-emerald-bright after:transition-transform after:duration-200 hover:after:scale-x-100"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <span
            role="status"
            aria-live="polite"
            className="hidden sm:inline-flex items-center gap-2 font-label text-label-sm uppercase tracking-wider text-armor-silver tabular-nums whitespace-nowrap shrink-0"
          >
            <span className="text-emerald-bright font-bold">{totalReviews.toLocaleString()}</span>
            <span className="text-dark-on-surface-variant">Verdicts</span>
          </span>

          {isSignedIn && (
            <NotificationBell
              notifications={notifications}
              unreadCount={unreadCount}
              isLoading={notificationsLoading}
              onMarkAsRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onDeleteNotification={onDeleteNotification}
            />
          )}

          <button
            type="button"
            onClick={onToggleMusic}
            aria-pressed={musicMuted}
            aria-label={musicMuted ? 'Unmute website music' : 'Mute website music'}
            title={musicMuted ? 'Music Muted (tap to unmute)' : 'Music On (tap to mute)'}
            className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-sm border transition-all duration-200 cursor-pointer shrink-0 ${
              musicMuted
                ? 'bg-metallic-grey border-metallic-border text-dark-on-surface-variant hover:border-emerald-bright/70 hover:text-emerald-bright'
                : 'bg-doom-green/65 border-emerald-bright/75 text-emerald-bright shadow-[0_0_14px_rgba(34,181,107,0.28)] hover:bg-doom-green'
            }`}
          >
            {musicMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleStorm}
            aria-pressed={stormEnabled}
            aria-label={stormEnabled ? 'Disable Thor thunder effect' : 'Enable Thor thunder effect'}
            title={stormEnabled ? 'Thunder On (tap to toggle)' : 'Thunder Off (tap to summon)'}
            className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-sm border transition-all duration-200 cursor-pointer shrink-0 ${
              stormEnabled
                ? 'bg-[#082F49]/80 border-[#38BDF8]/80 text-[#7DD3FC] shadow-[0_0_16px_rgba(56,189,248,0.35)] hover:bg-[#0C4A6E]'
                : 'bg-metallic-grey border-metallic-border text-dark-on-surface-variant hover:border-[#38BDF8]/60 hover:text-[#7DD3FC]'
            }`}
          >
            <Zap className={`w-4 h-4 ${stormEnabled ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>

          <a
            href="#rate-form"
            className="hidden sm:inline-flex shrink-0 items-center justify-center gap-gutter-sm bg-gradient-to-r from-emerald-bright to-[#16A34A] hover:brightness-110 text-on-emerald-bright px-gutter-md py-2 rounded-sm font-label text-label-md uppercase tracking-wider shadow-[0_6px_20px_rgba(34,181,107,0.35)] hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap"
          >
            Drop Verdict
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 bg-metallic-grey border-2 border-metallic-border rounded-sm text-dark-on-surface hover:border-emerald-bright hover:text-emerald-bright transition-colors shrink-0"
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
