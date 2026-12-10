// Tournament: node engine/sim.ts <levelA> <levelB> [games=200]  → A's win rate vs B (sides alternate)
import { newGame, apply, rng, type State } from './euchre.ts';
import { chooseAction, type Level } from './ai.ts';

export function playGame(levels: Level[], seed: number, dealer: number): State {
  const rand = rng(seed * 7919); let st = newGame({ farmer: 'swap' }, seed, dealer);
  while (st.phase !== 'gameOver') st = apply(st, chooseAction(st, levels[st.turn], rand));
  return st;
}
if (process.argv[1]?.endsWith('sim.ts')) {
  const [a, b, g] = [process.argv[2] as Level, process.argv[3] as Level, +(process.argv[4] ?? 200)];
  let wins = 0; const t0 = Date.now();
  for (let i = 0; i < g; i++) {
    const aSide = i % 2; // which team A plays for
    const lv = [0, 1, 2, 3].map(s => (s % 2 === aSide ? a : b));
    const st = playGame(lv, 1000 + i, i % 4);
    if (st.scores[aSide] > st.scores[1 - aSide]) wins++;
  }
  console.log(`${a} vs ${b}: ${a} wins ${wins}/${g} (${(100 * wins / g).toFixed(1)}%) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
