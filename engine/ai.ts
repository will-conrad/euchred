// Euchre AI. Levels: beginner (noisy/random) < intermediate (rules) < advanced (card counting) < expert (Monte-Carlo).
import { type State, type Action, type Card, type Suit, SUITS, SAME, effSuit, power, same, legalActions, apply } from './euchre.ts';

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced', 'expert'];
type Rand = () => number;
const RO = ['9', '10', 'J', 'Q', 'K', 'A'];
const ro = (c: Card) => RO.indexOf(c.r);
const isTr = (c: Card, t: Suit) => effSuit(c, t) === t;
const shuffle = <T,>(a: T[], r: Rand) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- hand evaluation ----------
function cardVal(c: Card, t: Suit): number {
  if (c.r === 'J' && c.s === t) return 7;
  if (c.r === 'J' && c.s === SAME[t]) return 6;
  if (effSuit(c, t) === t) return ({ A: 4.5, K: 3.5, Q: 3, '10': 2.5, '9': 2, J: 0 } as any)[c.r];
  return c.r === 'A' ? 3 : c.r === 'K' ? 0.8 : 0;
}
export function handValue(hand: Card[], t: Suit): number {
  let v = 0, tc = 0; const cnt: Record<string, number> = { S: 0, H: 0, D: 0, C: 0 };
  for (const c of hand) { v += cardVal(c, t); const e = effSuit(c, t); cnt[e]++; if (e === t) tc++; }
  if (tc >= 2) for (const s of SUITS) if (s !== t) v += cnt[s] === 0 ? 1.5 : cnt[s] === 1 ? 0.5 : 0;
  return v;
}
const bestDrop = (h6: Card[], t: Suit) => Math.max(...h6.map((_, i) => handValue(h6.filter((_, j) => j !== i), t)));
const hasBothBowers = (h: Card[], t: Suit) => h.some(c => c.r === 'J' && c.s === t) && h.some(c => c.r === 'J' && c.s === SAME[t]);

export function discardChoice(st: State): Card {
  const t = st.trump!, hand = st.hands[st.turn];
  const nt = hand.filter(c => !isTr(c, t));
  if (!nt.length) return hand.reduce((b, c) => power(c, t, t) < power(b, t, t) ? c : b);
  const cnt = (c: Card) => nt.filter(x => x.s === c.s).length;
  const score = (c: Card) => ro(c) + (c.r === 'A' ? 6 : 0) + (cnt(c) - 1) * 1.5;
  return nt.reduce((b, c) => score(c) < score(b) ? c : b);
}

// ---------- bidding (heuristic) ----------
const DELTA = 1; // tuned by sweep: advanced bids slightly tighter
const T1 = 14, T2 = 12.5, ALONE = 24;
function heurBid(st: State, level: Level, rand: Rand): Action {
  const seat = st.turn, hand = st.hands[seat], dealer = st.dealer;
  const noise = level === 'beginner' ? (rand() - 0.5) * 8 : 0;
  const myS = st.scores[seat % 2], opS = st.scores[1 - (seat % 2)];
  const adj = (level === 'advanced' || level === 'expert') ? (opS >= st.opts.target - 2 ? -1.5 : 0) + DELTA : 0;
  const canAlone = st.opts.allowAlone && level !== 'beginner';
  const pass: Action = { t: 'pass' };
  if (st.phase === 'bid1') {
    const t = st.upcard.s;
    const h = seat === dealer ? hand.concat(st.upcard) : hand;
    let v = seat === dealer ? bestDrop(h, t) : handValue(h, t);
    if (seat !== dealer) v += dealer % 2 === seat % 2 ? 2.5 : -3;
    v += noise;
    if (v >= T1 + adj) return { t: 'order', alone: canAlone && v >= ALONE && hasBothBowers(h, t) };
    return pass;
  }
  let best: Suit | null = null, bv = -1;
  for (const s of SUITS) if (s !== st.upcard.s) { const v = handValue(hand, s) + noise; if (v > bv) { bv = v; best = s; } }
  const stuck = st.opts.stickTheDealer && seat === dealer;
  if (stuck || bv >= T2 + adj) return { t: 'call', suit: best!, alone: canAlone && bv >= ALONE && hasBothBowers(hand, best!) };
  void myS; return pass;
}

// ---------- card tracking ----------
function unseenCards(st: State, seat: number): Card[] {
  const known = st.hands[seat].concat(st.played.map(p => p.card));
  if (st.phase === 'bid1' || st.phase === 'bid2' || (st.trump && st.trump !== st.upcard.s)) known.push(st.upcard);
  return SUITS.flatMap(s => ['9', '10', 'J', 'Q', 'K', 'A'].map(r => ({ s, r } as Card))).filter(c => !known.some(k => same(k, c)));
}
function voids(st: State): Set<Suit>[] {
  const v: Set<Suit>[] = [new Set(), new Set(), new Set(), new Set()]; const n = st.sitOut >= 0 ? 3 : 4;
  if (!st.trump) return v;
  for (let i = 0; i < st.played.length; i += n) {
    const g = st.played.slice(i, i + n), led = effSuit(g[0].card, st.trump);
    for (const p of g) if (effSuit(p.card, st.trump) !== led) v[p.seat].add(led);
  }
  return v;
}
function isBoss(st: State, c: Card, unseen: Card[]): boolean {
  const t = st.trump!, led = effSuit(c, t), p = power(c, t, led);
  return !unseen.some(u => (effSuit(u, t) === led || led === t) && power(u, t, led) > p);
}

// ---------- card play (rules; advanced adds counting) ----------
const dump = (c: Card, t: Suit) => (isTr(c, t) ? 100 : 0) + ro(c) + (c.r === 'A' ? 3 : 0);
const lowest = (cs: Card[], t: Suit) => cs.reduce((b, c) => dump(c, t) < dump(b, t) ? c : b);

export function playPolicy(st: State, level: Level, rand: Rand): Card {
  const legal = (legalActions(st) as { card: Card }[]).map(a => a.card);
  if (legal.length === 1) return legal[0];
  if (level === 'beginner') return legal[Math.floor(rand() * legal.length)];
  const t = st.trump!, seat = st.turn, partner = (seat + 2) % 4;
  const makerSide = st.maker % 2 === seat % 2;
  const adv = level === 'advanced' || level === 'expert';
  const unseen = adv ? unseenCards(st, seat) : [];
  const boss = (c: Card) => adv ? isBoss(st, c, unseen) : (c.r === 'J' && c.s === t) || (!isTr(c, t) && c.r === 'A');
  if (!st.trick.length) {
    const trumps = legal.filter(c => isTr(c, t));
    const bossTr = trumps.filter(boss).sort((a, b) => power(b, t, t) - power(a, t, t));
    if (makerSide) {
      if (bossTr.length) return bossTr[0];
      const trumpLeft = adv ? unseen.filter(u => isTr(u, t)).length : 9;
      if (trumps.length >= 2 && trumpLeft > 0) return trumps.sort((a, b) => power(b, t, t) - power(a, t, t))[0];
    }
    const bossOff = legal.filter(c => !isTr(c, t) && boss(c));
    if (bossOff.length) return bossOff[0];
    const nt = legal.filter(c => !isTr(c, t));
    if (makerSide && trumps.length) return trumps.sort((a, b) => power(a, t, t) - power(b, t, t))[0];
    return nt.length ? lowest(nt, t) : lowest(legal, t);
  }
  const led = effSuit(st.trick[0].card, t);
  const best = st.trick.reduce((b, p) => power(p.card, t, led) > power(b.card, t, led) ? p : b);
  const bp = power(best.card, t, led);
  const winners = legal.filter(c => power(c, t, led) > bp).sort((a, b) => power(a, t, led) - power(b, t, led));
  if (best.seat === partner && (!adv || st.trick.length === 3 || isBoss(st, best.card, unseen) || !winners.length)) return lowest(legal, t);
  if (winners.length) return winners[0];
  return lowest(legal, t);
}

// ---------- Monte-Carlo (expert) ----------
function sampleHands(st: State, seat: number, rand: Rand): Card[][] {
  const pool = unseenCards(st, seat), vd = voids(st);
  const others = [0, 1, 2, 3].filter(s => s !== seat && s !== st.sitOut);
  for (let attempt = 0; ; attempt++) {
    const p = shuffle(pool.slice(), rand); let i = 0, ok = true; const hands = st.hands.map(h => h.slice());
    for (const s of others) {
      const hs = p.slice(i, i + st.hands[s].length); i += hs.length;
      if (attempt < 40 && st.trump && hs.some(c => vd[s].has(effSuit(c, st.trump!)))) { ok = false; break; }
      hands[s] = hs;
    }
    if (ok) return hands;
  }
}
function cheap(st: State, rand: Rand): Action {
  return st.phase === 'discard' ? { t: 'discard', card: discardChoice(st) } : { t: 'play', card: playPolicy(st, 'advanced', rand) };
}
function runOut(st: State, startSeed: number, myTeam: number, rand: Rand): number {
  while (st.seed === startSeed && st.phase !== 'gameOver') st = apply(st, cheap(st, rand));
  const r = st.lastResult!; const mine = r.maker % 2 === myTeam ? r.makerTricks : 5 - r.makerTricks;
  return (r.team === myTeam ? r.points : -r.points) + 0.05 * (mine - (5 - mine));
}
const key = (a: Action) => JSON.stringify(a);

function pimcPlay(st: State, rand: Rand, N: number): Action {
  const cands = legalActions(st); const me = st.turn, team = me % 2; const tot = new Map<string, number>();
  for (let n = 0; n < N; n++) {
    const base = { ...st, hands: sampleHands(st, me, rand) };
    for (const a of cands) tot.set(key(a), (tot.get(key(a)) ?? 0) + runOut(apply(base, a), base.seed, team, rand));
  }
  return cands.reduce((b, a) => (tot.get(key(a))! > tot.get(key(b))! ? a : b));
}
const MARGIN = 0.15;
function mcBid(st: State, rand: Rand, N: number): Action {
  const legal = legalActions(st), me = st.turn, team = me % 2, hand = st.hands[me];
  const pass = legal.find(a => a.t === 'pass');
  let cands = legal.filter(a => a.t === 'order' || a.t === 'call') as any[];
  const suitOf = (a: any) => (a.t === 'order' ? st.upcard.s : a.suit) as Suit;
  // prune: drop loners unless strong; keep top 2 suits in round 2
  cands = cands.filter(a => !a.alone || handValue(hand, suitOf(a)) >= 17);
  if (st.phase === 'bid2') {
    const top = [...new Set(cands.map(suitOf))].sort((a, b) => handValue(hand, b) - handValue(hand, a)).slice(0, 2);
    cands = cands.filter(a => top.includes(suitOf(a)));
  }
  const tot = cands.map(() => 0);
  for (let n = 0; n < N; n++) {
    const base = { ...st, hands: sampleHands(st, me, rand) };
    cands.forEach((a, i) => { tot[i] += runOut(apply(base, a), base.seed, team, rand); });
  }
  let bi = 0; tot.forEach((v, i) => { if (v > tot[bi]) bi = i; });
  if (!pass || tot[bi] / N > MARGIN) return cands[bi];
  return pass;
}

export function chooseAction(st: State, level: Level = 'intermediate', rand: Rand = Math.random): Action {
  const legal = legalActions(st);
  if (legal.length === 1) return legal[0];
  const f = legal.find(a => a.t === 'farmer'); if (f) return f;
  if (st.phase === 'discard') return { t: 'discard', card: discardChoice(st) };
  if (st.phase === 'play') return level === 'expert' ? pimcPlay(st, rand, 24) : { t: 'play', card: playPolicy(st, level, rand) };
  return level === 'expert' ? mcBid(st, rand, 40) : heurBid(st, level, rand);
}
