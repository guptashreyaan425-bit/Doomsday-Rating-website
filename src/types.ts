export type Faction = 'avengers' | 'doom';

export type FilterMode = 'all' | '5star' | 'wishlist' | 'clean';

export interface Review {
  id: string;
  handle: string;
  meta: string;
  rating: number;
  body: string;
  wishlist: string;
  spoiler: boolean;
  cosigns: number;
  likesCount: number;
  commentsCount: number;
  tag: string;
  avatarUrl?: string;
  avatarAlt?: string;
  accent: 'green' | 'gold';
  surface: 'metallic' | 'container';
  isUserPost?: boolean;
  authorUid?: string;
  createdAt: number;
}

export interface VerdictComment {
  id: string;
  verdictId: string;
  authorUid: string;
  handle: string;
  body: string;
  createdAt: number;
}

export interface VerdictNotification {
  id: string;
  recipientUid: string;
  senderUid: string;
  senderHandle: string;
  type: 'like' | 'comment';
  verdictCollection: 'verdicts' | 'trailerVerdicts';
  verdictId: string;
  verdictSnippet: string;
  commentText: string;
  read: boolean;
  createdAt: number;
}

export interface PulseItem {
  id: string;
  handle: string;
  rating: string;
  quote: string;
  time: string;
  rate: string;
}

export type GrantedTitle = 'Thor' | 'Iron Man';

export interface BattleStats {
  doomWins: number;
  avengersWins: number;
  grantedTitle?: GrantedTitle;
}
