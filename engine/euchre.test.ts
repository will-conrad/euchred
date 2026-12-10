import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, apply, legalActions, power, effSuit, scoreHand, isFarmerHand, type Card, type State } from './euchre.ts';

const c = (r: any, s: any): Card => ({ r, s });

test('trump ordering: right > left > A > K > Q > 10 > 9', () => {
  const order = [c('J','S'), c('J','C'), c('A','S'), c('K','S'), c('Q','S'), c('10','S'), c('9','S')];
  const p = order.map(x => power(x, 'S', 'H'));
  assert.deepEqual([...p].sort((a, b) => b - a), p);
});
test('left bower is trump, not its printed suit', () => {
  assert.equal(effSuit(c('J','C'), 'S'), 'S');
  assert.equal(effSuit(c('J','S'), 'C'), 'C'); // J♠ is left bower when clubs trump
  assert.equal(power(c('J','C'), 'S', 'C'), 99);
  assert.equal(power(c('A','C'), 'S', 'C'), 5); // clubs led, left bower excluded from clubs
});
test('off-suit non-led card cannot win', () => assert.equal(power(c('A','H'), 'S', 'D'), -1));
test('scoring table', () => {
  assert.deepEqual(scoreHand(0, false, [3, 2]), { team: 0, points: 1 });
  assert.deepEqual(scoreHand(0, false, [4, 1]), { team: 0, points: 1 });
  assert.deepEqual(scoreHand(0, false, [5, 0]), { team: 0, points: 2 });
  assert.deepEqual(scoreHand(0, true, [5, 0]), { team: 0, points: 4 });
  assert.deepEqual(scoreHand(0, true, [3, 2]), { team: 0, points: 1 });
  assert.deepEqual(scoreHand(1, false, [3, 2]), { team: 0, points: 2 }); // euchre
});
test('farmer hand detection', () => {
  assert.ok(isFarmerHand([c('9','S'), c('10','S'), c('9','H'), c('10','D'), c('9','C')]));
  assert.ok(!isFarmerHand([c('9','S'), c('J','S'), c('9','H'), c('10','D'), c('9','C')]));
});
test('stick the dealer: dealer cannot pass in round 2', () => {
  let st = newGame({ stickTheDealer: true }, 5);
  for (let i = 0; i < 4; i++) st = apply(st, { t: 'pass' });
  assert.equal(st.phase, 'bid2');
  for (let i = 0; i < 3; i++) st = apply(st, { t: 'pass' });
  assert.equal(st.turn, st.dealer);
  assert.ok(!legalActions(st).some(a => a.t === 'pass'));
});
test('no stick: all pass → new dealer, new deal', () => {
  let st = newGame({ stickTheDealer: false }, 5);
  for (let i = 0; i < 8; i++) st = apply(st, { t: 'pass' });
  assert.equal(st.phase, 'bid1'); assert.equal(st.dealer, 1);
});
test('order up: dealer picks up and discards to 5', () => {
  let st = newGame({}, 3);
  st = apply(st, { t: 'order' });
  assert.equal(st.phase, 'discard'); assert.equal(st.hands[st.dealer].length, 6);
  st = apply(st, { t: 'discard', card: st.hands[st.dealer][0] });
  assert.equal(st.phase, 'play'); assert.equal(st.hands[st.dealer].length, 5);
});
test('alone: partner sits out, tricks have 3 cards, hand completes', () => {
  let st = newGame({}, 11);
  st = apply(st, { t: 'order', alone: true });
  const out = st.sitOut; assert.equal(out, (st.maker + 2) % 4);
  if (st.phase === 'discard') st = apply(st, legalActions(st)[0]);
  const startScores = [...st.scores];
  while (st.phase === 'play' && st.lastResult === null) {
    assert.notEqual(st.turn, out);
    st = apply(st, legalActions(st)[0]);
  }
  assert.ok(st.lastResult); assert.notDeepEqual(st.scores, startScores);
});
test('must follow suit', () => {
  let st = newGame({}, 7); st = apply(st, { t: 'order' });
  st = apply(st, legalActions(st)[0]);
  st = apply(st, legalActions(st)[0]);
  const led = effSuit(st.trick[0].card, st.trump);
  const hand = st.hands[st.turn];
  const has = hand.some(x => effSuit(x, st.trump) === led);
  for (const a of legalActions(st) as any[]) if (has) assert.equal(effSuit(a.card, st.trump), led);
});
test('farmer swap: hand becomes 2 kept + 3 kitty', () => {
  // find a seed where the first bidder has a farmer hand
  for (let seed = 1; seed < 200000; seed++) {
    let st = newGame({ farmer: 'swap' }, seed);
    if (!isFarmerHand(st.hands[st.turn])) continue;
    const old = st.hands[st.turn], k = st.kitty;
    const seat = st.turn; st = apply(st, { t: 'farmer' });
    assert.equal(st.hands[seat].length, 5); assert.equal(st.turn, seat);
    assert.ok(k.every(x => st.hands[seat].some(y => y.s === x.s && y.r === x.r)));
    assert.equal(st.kitty.length, 3); assert.ok(old.length === 5);
    return;
  }
  assert.fail('no farmer deal found');
});
test('random full games always terminate with a winner and consistent totals', () => {
  let r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let g = 0; g < 200; g++) {
    let st: State = newGame({ stickTheDealer: g % 2 === 0, farmer: (['off','redeal','swap'] as const)[g % 3] }, g + 1);
    let steps = 0;
    while (st.phase !== 'gameOver') {
      const l = legalActions(st); st = apply(st, l[Math.floor(rnd() * l.length)]);
      assert.ok(++steps < 20000);
    }
    assert.ok(Math.max(...st.scores) >= 10);
  }
});
