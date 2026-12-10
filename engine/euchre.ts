// Euchre rules engine: pure, deterministic (seeded), no UI. Seats 0..3 clockwise; team = seat % 2.
export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = '9' | '10' | 'J' | 'Q' | 'K' | 'A';
export interface Card { s: Suit; r: Rank }
export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const RANKS: Rank[] = ['9', '10', 'J', 'Q', 'K', 'A'];
export const SAME: Record<Suit, Suit> = { S: 'C', C: 'S', H: 'D', D: 'H' };
const ORD: Record<Rank, number> = { '9': 0, '10': 1, J: 2, Q: 3, K: 4, A: 5 };

export interface Options {
  stickTheDealer: boolean;
  allowAlone: boolean;
  farmer: 'off' | 'redeal' | 'swap';
  target: number;
}
export const defaultOptions: Options = { stickTheDealer: true, allowAlone: true, farmer: 'swap', target: 10 };

export type Phase = 'bid1' | 'bid2' | 'discard' | 'play' | 'gameOver';
export interface HandResult { maker: number; alone: boolean; makerTricks: number; points: number; team: number }
export interface State {
  opts: Options; seed: number; scores: [number, number];
  dealer: number; hands: Card[][]; kitty: Card[]; upcard: Card;
  phase: Phase; turn: number; passes: number;
  trump: Suit | null; maker: number; alone: boolean; sitOut: number;
  trick: { seat: number; card: Card }[]; played: { seat: number; card: Card }[]; tricks: [number, number];
  farmerUsed: boolean; lastResult: HandResult | null; log: string[];
}
export type Action =
  | { t: 'pass' } | { t: 'order'; alone?: boolean } | { t: 'call'; suit: Suit; alone?: boolean }
  | { t: 'discard'; card: Card } | { t: 'play'; card: Card } | { t: 'farmer' };

export const same = (a: Card, b: Card) => a.s === b.s && a.r === b.r;
export const next = (s: number) => (s + 1) % 4;
export const effSuit = (c: Card, trump: Suit | null): Suit => (trump && c.r === 'J' && c.s === SAME[trump] ? trump : c.s);
export const isFarmerHand = (h: Card[]) => h.length === 5 && h.every(c => c.r === '9' || c.r === '10');

/** Strength of a card in a trick; -1 = cannot win. */
export function power(c: Card, trump: Suit, led: Suit): number {
  if (c.r === 'J' && c.s === trump) return 100;
  if (c.r === 'J' && c.s === SAME[trump]) return 99;
  if (c.s === trump) return 50 + ORD[c.r];
  return effSuit(c, trump) === led ? ORD[c.r] : -1;
}

export function rng(seed: number) { // mulberry32
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const fullDeck = (): Card[] => SUITS.flatMap(s => RANKS.map(r => ({ s, r })));

function deal(st: Omit<State, 'hands' | 'kitty' | 'upcard'> & Partial<State>): State {
  const rand = rng(st.seed); const d = fullDeck();
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return { ...st, seed: st.seed + 1, hands: [0, 1, 2, 3].map(i => d.slice(i * 5, i * 5 + 5)), upcard: d[20], kitty: d.slice(21),
    phase: 'bid1', turn: next(st.dealer), passes: 0, trump: null, maker: -1, alone: false, sitOut: -1,
    trick: [], played: [], tricks: [0, 0], farmerUsed: false } as State;
}

export function newGame(opts: Partial<Options> = {}, seed = 1, dealer = 0): State {
  const o = { ...defaultOptions, ...opts };
  return deal({ opts: o, seed, scores: [0, 0], dealer, phase: 'bid1', turn: 0, passes: 0, trump: null, maker: -1, alone: false,
    sitOut: -1, trick: [], tricks: [0, 0], farmerUsed: false, lastResult: null, log: [] } as any);
}

const active = (st: State, from: number) => { let s = from; if (s === st.sitOut) s = next(s); return s; };

function startPlay(st: State): State {
  return { ...st, phase: 'play', trick: [], turn: active(st, next(st.dealer)) };
}

export function legalActions(st: State): Action[] {
  const h = st.hands[st.turn]; const out: Action[] = [];
  const alone = st.opts.allowAlone ? [false, true] : [false];
  switch (st.phase) {
    case 'bid1':
      out.push({ t: 'pass' }); alone.forEach(a => out.push({ t: 'order', alone: a }));
      if (st.opts.farmer !== 'off' && !st.farmerUsed && isFarmerHand(h)) out.push({ t: 'farmer' });
      break;
    case 'bid2':
      if (!(st.opts.stickTheDealer && st.turn === st.dealer)) out.push({ t: 'pass' });
      for (const suit of SUITS) if (suit !== st.upcard.s) alone.forEach(a => out.push({ t: 'call', suit, alone: a }));
      break;
    case 'discard': h.forEach(card => out.push({ t: 'discard', card })); break;
    case 'play': {
      const led = st.trick.length ? effSuit(st.trick[0].card, st.trump) : null;
      const follow = led ? h.filter(c => effSuit(c, st.trump) === led) : [];
      (follow.length ? follow : h).forEach(card => out.push({ t: 'play', card }));
    }
  }
  return out;
}

const eqAction = (a: Action, b: Action) => JSON.stringify({ ...a, alone: (a as any).alone ?? false }) === JSON.stringify({ ...b, alone: (b as any).alone ?? false });

export function apply(st: State, a: Action): State {
  if (st.phase === 'gameOver') throw new Error('game over');
  if (!legalActions(st).some(l => eqAction(l, a))) throw new Error('illegal action ' + JSON.stringify(a) + ' in ' + st.phase);
  const hands = st.hands.map(h => h.slice()); const seat = st.turn;
  const log = (m: string) => [...st.log, m];
  switch (a.t) {
    case 'farmer': {
      if (st.opts.farmer === 'redeal') return { ...deal({ ...st, log: log(`${seat} farmer: redeal`) }) };
      const keep = hands[seat].slice().sort((x, y) => ORD[y.r] - ORD[x.r]);
      hands[seat] = [keep[0], keep[1], ...st.kitty];
      return { ...st, hands, kitty: keep.slice(2), farmerUsed: true, log: log(`${seat} farmer: swap`) };
    }
    case 'pass': {
      const passes = st.passes + 1;
      if (passes < 4) return { ...st, passes, turn: next(seat) };
      if (st.phase === 'bid1') return { ...st, phase: 'bid2', passes: 0, turn: next(st.dealer) };
      return deal({ ...st, dealer: next(st.dealer), log: log('all passed: redeal') }); // only when not sticking
    }
    case 'order': case 'call': {
      const trump = a.t === 'order' ? st.upcard.s : a.suit; const alone = !!a.alone;
      const base = { ...st, trump, maker: seat, alone, sitOut: alone ? (seat + 2) % 4 : -1, log: log(`${seat} makes ${trump}${alone ? ' alone' : ''}`) };
      if (a.t === 'order' && base.sitOut !== st.dealer) {
        hands[st.dealer].push(st.upcard);
        return { ...base, hands, phase: 'discard', turn: st.dealer };
      }
      return startPlay(base);
    }
    case 'discard':
      hands[seat] = hands[seat].filter(c => !same(c, a.card));
      return startPlay({ ...st, hands });
    case 'play': {
      hands[seat] = hands[seat].filter(c => !same(c, a.card));
      const trick = [...st.trick, { seat, card: a.card }]; const played = [...st.played, { seat, card: a.card }];
      const need = st.sitOut >= 0 ? 3 : 4;
      if (trick.length < need) return { ...st, hands, trick, played, turn: active(st, next(seat)) };
      const led = effSuit(trick[0].card, st.trump);
      const win = trick.reduce((b, p) => power(p.card, st.trump!, led) > power(b.card, st.trump!, led) ? p : b);
      const tricks: [number, number] = [...st.tricks] as any; tricks[win.seat % 2]++;
      if (tricks[0] + tricks[1] < 5) return { ...st, hands, trick: [], played, tricks, turn: win.seat };
      return endHand({ ...st, hands, trick: [], tricks });
    }
  }
}

export function scoreHand(maker: number, alone: boolean, tricks: [number, number]): { team: number; points: number } {
  const mt = maker % 2; const won = tricks[mt];
  if (won < 3) return { team: 1 - mt, points: 2 };
  return { team: mt, points: won === 5 ? (alone ? 4 : 2) : 1 };
}

function endHand(st: State): State {
  const { team, points } = scoreHand(st.maker, st.alone, st.tricks);
  const scores: [number, number] = [...st.scores] as any; scores[team] += points;
  const lastResult = { maker: st.maker, alone: st.alone, makerTricks: st.tricks[st.maker % 2], points, team };
  if (scores[team] >= st.opts.target) return { ...st, scores, lastResult, phase: 'gameOver' };
  return deal({ ...st, scores, lastResult, dealer: next(st.dealer) });
}
