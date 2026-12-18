// The opponent: plays its hand greedily, trades into guards when it must,
// and goes for the hero when the board is clear. Readable, counterable.
import { attack, canPlay, legalTargets, playCard } from './engine.js';

export function aiTakeTurn(state, emit) {
  const foe = state.foe;
  // Play cards: biggest affordable first, spells when they matter.
  let guard = 0;
  while (guard++ < 12) {
    const playable = foe.hand.filter((c) => canPlay(state, 'foe', c));
    if (!playable.length) break;
    playable.sort((a, b) => score(state, b) - score(state, a));
    const pick = playable[0];
    if (score(state, pick) <= 0) break;
    emit(playCard(state, 'foe', pick.uid));
    if (state.winner) return;
  }
  // Attack with everything ready.
  for (const m of [...foe.board]) {
    if (!m.ready || state.winner) continue;
    const targets = legalTargets(state, 'foe');
    let target = 'hero';
    if (!targets.includes('hero')) {
      // Must clear a guard: pick the one we can kill cheapest.
      const guards = state.player.board.filter((g) => targets.includes(g.uid));
      guards.sort((a, b) => a.hpNow - b.hpNow);
      target = guards[0].uid;
    } else if (state.player.hp > m.atk && foe.hp <= 10) {
      // Behind on life: trade into the scariest player minion if we kill it.
      const threats = state.player.board.filter((g) => g.atk >= 4 && g.hpNow <= m.atk);
      if (threats.length) target = threats[0].uid;
    }
    emit(attack(state, 'foe', m.uid, target));
  }
}

function score(state, card) {
  if (card.kind === 'minion') return card.atk + card.hp + (card.surge ?? 0) + (card.mend ?? 0) * 0.6;
  if (card.damage) return state.player.hp <= card.damage ? 99 : card.damage * 1.4;
  if (card.damageAll) return state.player.board.length >= 2 ? card.damageAll * state.player.board.length : 0;
  if (card.heal) return state.foe.hp <= 14 ? 6 : 0;
  return 1;
}
