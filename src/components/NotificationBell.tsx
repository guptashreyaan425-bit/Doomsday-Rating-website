import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Heart, MessageSquare, Trash2, X } from 'lucide-react';
import type { VerdictNotification } from '../types';

function formatNotifTime(createdAt: number): string {
  const diffSeconds = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
  if (diffSeconds < 60) return 'now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h`;
  return `${Math.floor(diffHours / 24)}d`;
}

interface NotificationBellProps {
  notifications: VerdictNotification[];
  unreadCount: number;
  isLoading: boolean;
  onMarkAsRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
}

export function NotificationBell({
  notifications,
  unreadCount,
  isLoading,
  onMarkAsRead,
  onMarkAllRead,
  onDeleteNotification,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleSelect = (item: VerdictNotification) => {
    if (!item.read) {
      onMarkAsRead(item.id);
    }
    setOpen(false);
    const targetEl = document.getElementById(`verdict-${item.verdictId}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Verdict notifications (${unreadCount} unread)`
            : 'Verdict notifications'
        }
        title="Likes & comments on your verdicts"
        className={`relative inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-sm border transition-all duration-200 cursor-pointer ${
          open || unreadCount > 0
            ? 'bg-doom-green/70 border-emerald-bright text-emerald-bright shadow-[0_0_16px_rgba(34,181,107,0.3)]'
            : 'bg-metallic-grey border-metallic-border text-dark-on-surface-variant hover:border-emerald-bright/70 hover:text-emerald-bright'
        }`}
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-leather-gold text-on-leather-gold font-label text-[10px] font-bold flex items-center justify-center tabular-nums shadow-[0_0_10px_rgba(201,138,75,0.65)]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Likes and comments on your verdicts"
          className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-full sm:mt-2.5 sm:w-96 max-h-[70vh] flex flex-col bg-[#090D10]/96 backdrop-blur-xl border border-emerald-bright/45 rounded-md shadow-[0_28px_80px_rgba(0,0,0,0.95)] z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 px-gutter-md py-gutter-sm border-b border-white/12">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-label text-label-sm uppercase tracking-wider text-white truncate">
                Your Verdict Alerts
              </span>
              {unreadCount > 0 && (
                <span className="font-label text-[10px] text-emerald-bright tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 font-label text-[10px] uppercase text-emerald-bright hover:text-white cursor-pointer transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark all</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="text-dark-on-surface-variant hover:text-white cursor-pointer p-0.5"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto flex-1 divide-y divide-white/8">
            {isLoading ? (
              <p className="p-gutter-md font-label text-label-sm text-dark-on-surface-variant uppercase text-center">
                Checking alerts...
              </p>
            ) : notifications.length === 0 ? (
              <div className="p-gutter-lg text-center flex flex-col items-center gap-1">
                <Bell className="w-6 h-6 text-dark-on-surface-variant/60 mb-1" aria-hidden="true" />
                <p className="font-label text-label-sm text-white uppercase">
                  No likes or comments yet
                </p>
                <p className="font-body text-xs text-dark-on-surface-variant">
                  When fans like or reply to your verdict, it will appear right here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isLike = item.type === 'like';
                const targetLabel =
                  item.verdictCollection === 'trailerVerdicts' ? 'trailer verdict' : 'movie verdict';

                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-2.5 px-gutter-md py-gutter-sm transition-colors ${
                      item.read ? 'bg-transparent hover:bg-white/4' : 'bg-emerald-bright/8 hover:bg-emerald-bright/12'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-sm shrink-0 ${
                        isLike
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-400/40'
                          : 'bg-[#38BDF8]/18 text-[#7DD3FC] border border-[#38BDF8]/40'
                      }`}
                    >
                      {isLike ? (
                        <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      ) : (
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="font-body text-xs text-dark-on-surface leading-snug">
                        <span className="font-label text-emerald-bright">{item.senderHandle}</span>{' '}
                        {isLike ? `liked your ${targetLabel}` : `commented on your ${targetLabel}`}
                      </p>
                      {item.commentText ? (
                        <p className="mt-1 font-body text-xs text-white line-clamp-2 border-l-2 border-[#38BDF8]/60 pl-2">
                          &ldquo;{item.commentText}&rdquo;
                        </p>
                      ) : (
                        <p className="mt-0.5 font-body text-[11px] text-dark-on-surface-variant line-clamp-1">
                          &ldquo;{item.verdictSnippet}&rdquo;
                        </p>
                      )}
                      <span className="mt-1 inline-flex items-center gap-1.5 font-label text-[10px] uppercase text-dark-on-surface-variant">
                        {!item.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-bright" aria-hidden="true" />
                        )}
                        {formatNotifTime(item.createdAt)} ago
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteNotification(item.id)}
                      aria-label="Remove notification"
                      className="text-dark-on-surface-variant/70 hover:text-leather-gold transition-colors cursor-pointer p-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
