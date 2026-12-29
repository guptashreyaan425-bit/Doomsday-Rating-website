import type { PulseItem, Review } from '../types';

export const HERO_IMAGE_URL = '/assets/aistudio/4wiksbfj3xmh1_85657586.png';

export const BASE_TOTAL_REVIEWS = 1428;
export const BASE_TOTAL_WISHLISTS = 842;

export const VERDICT_LABELS: Record<number, string> = {
  1: 'VERDICT: LATVERIA BANISHMENT',
  2: 'VERDICT: MID VARIANT',
  3: 'VERDICT: LOWKEY SOLID',
  4: 'VERDICT: PURE CINEMA',
  5: 'VERDICT: ALL HOPE LIES IN DOOM',
};

export const QUICK_WISHES: { label: string; value: string }[] = [
  { label: '+ God Emperor Suit', value: 'God Emperor Doom white suit' },
  { label: '+ Strange Magic Duel', value: 'Doom vs Strange magic duel' },
  { label: '+ Battleworld Tease', value: 'Secret Wars Battleworld tease' },
];

export const TRAILER_VERDICT_LABELS: Record<number, string> = {
  1: 'TRAILER: SKIPPABLE TEASER',
  2: 'TRAILER: NEEDS MORE DOOM',
  3: 'TRAILER: SOLID FIRST LOOK',
  4: 'TRAILER: HYPE LEVELS RISING',
  5: 'TRAILER: CHILLS ALL OVER',
};

export const TRAILER_QUICK_WISHES: { label: string; value: string }[] = [
  { label: '+ More Doom Dialogue', value: 'More Doctor Doom dialogue in trailer 2' },
  { label: '+ Full Mask Close-Up', value: 'Full armor and mask close-up reveal' },
  { label: '+ Bigger Clash Tease', value: 'Bigger Avengers vs Doom clash tease' },
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'seed-zuri',
    handle: '@zuri_in_latveria',
    meta: '2H AGO // IMAX 70MM',
    rating: 5,
    body: 'The second that brushed steel mask caught the green cloak lighting, my entire IMAX row lost its collective mind. Score goes crazy, pacing never lets up, and Doom actually feels terrifying.',
    wishlist: '10-MINUTE DOOM VS. STRANGE MAGIC DUEL IN SECRET WARS',
    spoiler: false,
    cosigns: 312,
    likesCount: 0,
    commentsCount: 0,
    tag: 'VERIFIED TICKET',
    avatarUrl: '/src/assets/images/avatar_zuri_1798465595739.jpg',
    avatarAlt: "Zuri's avatar",
    accent: 'green',
    surface: 'metallic',
    createdAt: 1798460000000,
  },
  {
    id: 'seed-kai',
    handle: '@kai_multiverse',
    meta: '4H AGO // DOLBY ATMOS',
    rating: 5,
    body: "Zero filler, pure Latverian aura. The way the Russo brothers framed Doom's throne room felt straight out of Hickman's Secret Wars panels. Easily top 3 MCU theater experiences.",
    wishlist: 'GOD EMPEROR DOOM WHITE SUIT IN THE NEXT POST-CREDITS',
    spoiler: false,
    cosigns: 189,
    likesCount: 0,
    commentsCount: 0,
    tag: 'OPENING NIGHT',
    avatarUrl: '/src/assets/images/avatar_kai_1798465596978.jpg',
    avatarAlt: "Kai's avatar",
    accent: 'gold',
    surface: 'container',
    createdAt: 1798452800000,
  },
  {
    id: 'seed-nova',
    handle: '@nova_variants',
    meta: '6H AGO // 4DXCHAOS',
    rating: 4,
    body: 'That third-act incursion sequence had my 4DX seat fighting for its life. Knocking one star only because I needed 20 more minutes of Reed Richards and Doom arguing over the multiverse math.',
    wishlist: 'FULL LATVERIA ORIGIN FLASHBACK + DOOMBOT ARMY',
    spoiler: true,
    cosigns: 94,
    likesCount: 0,
    commentsCount: 0,
    tag: '4DX SURVIVOR',
    avatarUrl: '/src/assets/images/avatar_nova_1798465596716.jpg',
    avatarAlt: "Nova's avatar",
    accent: 'green',
    surface: 'metallic',
    createdAt: 1798445600000,
  },
];

export const PULSE_ITEMS: PulseItem[] = [
  {
    id: 'p1',
    handle: '@latveria_4ever',
    rating: '5.0 ★',
    quote: '"That brushed steel mask reveal had row G losing it."',
    time: 'JUST NOW',
    rate: '18 TAKES / MIN',
  },
  {
    id: 'p2',
    handle: '@victor_stan99',
    rating: '5.0 ★',
    quote: '"Doom walkout anthem in Dolby Atmos rattled my bones."',
    time: '3S AGO',
    rate: '21 TAKES / MIN',
  },
  {
    id: 'p3',
    handle: '@cloak_and_steel',
    rating: '4.5 ★',
    quote: '"Pure Hickman Secret Wars aura from start to finish."',
    time: '7S AGO',
    rate: '19 TAKES / MIN',
  },
  {
    id: 'p4',
    handle: '@imax_doomhead',
    rating: '5.0 ★',
    quote: '"Zero filler. RDJ commands every single frame."',
    time: '11S AGO',
    rate: '24 TAKES / MIN',
  },
  {
    id: 'p5',
    handle: '@multiverse_jax',
    rating: '4.0 ★',
    quote: '"Need that God Emperor white cloak in Secret Wars ASAP."',
    time: '15S AGO',
    rate: '20 TAKES / MIN',
  },
];
