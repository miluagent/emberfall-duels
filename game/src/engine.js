// Turn engine: heroes, mana, hands, boards, combat and win/loss.
// Pure state transitions; rendering and sound live elsewhere.
import { buildDeck, makeCard } from './cards.js';

export const HERO_HP = 30;
export const BOARD_MAX = 5;
export const HAND_MAX = 8;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newSide(rand) {
  return { hp: HERO_HP, mana: 0, manaMax: 0, deck: buildDeck(rand), hand: [], board: [], fatigue: 0 };
}

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const rand = mulberry32(seed);
  const state = {
    seed, rand, turn: 1, active: 'player', phase: 'title',
    player: newSide(rand), foe: newSide(rand), log: [], winner: null,
  };
  draw(state, 'player', 4);
  draw(state, 'foe', 4);
  return state;
}

export function other(who) { return who === 'player' ? 'foe' : 'player'; }

export function draw(state, who, n = 1) {
  const side = state[who];
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      side.hp -= side.fatigue;
      state.log.push(`${who} fatigue ${side.fatigue}`);
    } else if (side.hand.length < HAND_MAX) {
      side.hand.push(side.deck.pop());
    } else {
      side.deck.pop();
    }
  }
  checkEnd(state);
}

export function startTurn(state, who) {
  const side = state[who];
  state.active = who;
  if (who === 'player') state.turn += 0; // turn counter bumps on player turns below
  side.manaMax = Math.min(10, side.manaMax + 1);
  side.mana = side.manaMax;
  for (const m of side.board) { m.ready = true; m.justPlayed = false; }
  draw(state, who, 1);
}

export function canPlay(state, who, card) {
  const side = state[who];
  if (card.cost > side.mana) return false;
  if (card.kind === 'minion' && side.board.length >= BOARD_MAX) return false;
  return true;
}

// Returns a list of visual events for the renderer to animate.
export function playCard(state, who, uid) {
  const side = state[who];
  const foe = state[other(who)];
  const idx = side.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return [];
  const card = side.hand[idx];
  if (!canPlay(state, who, card)) return [];
  side.hand.splice(idx, 1);
  side.mana -= card.cost;
  const events = [{ type: 'play', who, card }];
  if (card.kind === 'minion') {
    card.justPlayed = true;
    card.ready = card.keywords?.includes('swift') ?? false;
    side.board.push(card);
    if (card.surge) { foe.hp -= card.surge; events.push({ type: 'heroHit', who: other(who), amount: card.surge }); }
    if (card.mend) { side.hp = Math.min(HERO_HP, side.hp + card.mend); events.push({ type: 'heal', who, amount: card.mend }); }
  } else {
    if (card.damage) { foe.hp -= card.damage; events.push({ type: 'heroHit', who: other(who), amount: card.damage }); }
    if (card.damageAll) {
      for (const m of foe.board) { m.hpNow -= card.damageAll; events.push({ type: 'hit', uid: m.uid, amount: card.damageAll }); }
      foe.hp -= 1; events.push({ type: 'heroHit', who: other(who), amount: 1 });
      sweep(state, events);
    }
    if (card.heal) { side.hp = Math.min(HERO_HP, side.hp + card.heal); events.push({ type: 'heal', who, amount: card.heal }); }
    if (card.draw) draw(state, who, card.draw);
  }
  checkEnd(state);
  return events;
}

export function legalTargets(state, who) {
  const foe = state[other(who)];
  const guards = foe.board.filter((m) => m.keywords?.includes('guard'));
  if (guards.length) return guards.map((m) => m.uid);
  return [...foe.board.map((m) => m.uid), 'hero'];
}

// attackerUid attacks targetUid ('hero' for the enemy hero).
export function attack(state, who, attackerUid, targetUid) {
  const side = state[who];
  const foe = state[other(who)];
  const atk = side.board.find((m) => m.uid === attackerUid);
  if (!atk || !atk.ready) return [];
  if (!legalTargets(state, who).includes(targetUid)) return [];
  atk.ready = false;
  const events = [{ type: 'attack', who, attackerUid, targetUid }];
  if (targetUid === 'hero') {
    foe.hp -= atk.atk;
    events.push({ type: 'heroHit', who: other(who), amount: atk.atk });
  } else {
    const def = foe.board.find((m) => m.uid === targetUid);
    def.hpNow -= atk.atk;
    atk.hpNow -= def.atk;
    events.push({ type: 'hit', uid: def.uid, amount: atk.atk }, { type: 'hit', uid: atk.uid, amount: def.atk });
    sweep(state, events);
  }
  checkEnd(state);
  return events;
}

function sweep(state, events) {
  for (const who of ['player', 'foe']) {
    const dead = state[who].board.filter((m) => m.hpNow <= 0);
    for (const m of dead) events.push({ type: 'death', uid: m.uid });
    state[who].board = state[who].board.filter((m) => m.hpNow > 0);
  }
}

export function checkEnd(state) {
  if (state.winner) return;
  if (state.foe.hp <= 0 && state.player.hp > 0) { state.winner = 'player'; state.phase = 'victory'; }
  else if (state.player.hp <= 0) { state.winner = 'foe'; state.phase = 'defeat'; }
}

// Deterministic mid-game tableau for screenshots: both boards developed,
// hands full, life totals apart, one guard wall each.
export function shotState(kind) {
  const s = newGame(20261218);
  s.phase = kind === 'title' ? 'title' : 'battle';
  const put = (who, id, hpNow, ready = true) => {
    const c = makeCard(id); c.hpNow = hpNow ?? c.hp; c.ready = ready; s[who].board.push(c); return c;
  };
  put('foe', 'reef-guardian', 4); put('foe', 'storm-dancer', 3); put('foe', 'venom-fang', 2);
  put('player', 'ash-warden', 3); put('player', 'wavecaller', 4); put('player', 'thorn-scout', 1);
  s.player.hand = ['magma-brute', 'ember-bolt', 'cloud-serpent', 'regrowth', 'tide-sprite'].map(makeCard);
  s.foe.hand = ['tempest', 'briar-elder', 'cinder-imp', 'riptide'].map(makeCard);
  s.player.hp = 24; s.foe.hp = 17;
  s.player.mana = 6; s.player.manaMax = 7; s.foe.mana = 0; s.foe.manaMax = 7;
  s.turn = 7;
  if (kind === 'victory') { s.phase = 'victory'; s.winner = 'player'; s.foe.hp = 0; }
  if (kind === 'defeat') { s.phase = 'defeat'; s.winner = 'foe'; s.player.hp = 0; }
  return s;
}
