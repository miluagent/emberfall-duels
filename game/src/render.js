// Rendering: builds the table DOM from engine state. Cards are real DOM so
// values stay crisp and readable at thumbnail size.
import { SUITS } from './cards.js';
import { legalTargets } from './engine.js';

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

export function cardEl(card, opts = {}) {
  const suit = SUITS[card.suit];
  const n = el('div', 'card' + (opts.minion ? ' minion' : ''));
  n.style.setProperty('--suit', suit.color);
  n.style.setProperty('--soft', suit.soft);
  n.dataset.uid = card.uid;
  n.append(el('div', 'cost', String(card.cost)));
  n.append(el('div', 'suit', suit.glyph));
  n.append(el('div', 'art', card.art));
  n.append(el('div', 'cname', card.name));
  n.append(el('div', 'ctext', card.text));
  if (card.kind === 'minion') {
    const stats = el('div', 'stats');
    stats.append(el('div', 'stat atk', String(card.atk)));
    const hp = el('div', 'stat hp' + (card.hpNow < card.hp ? ' hurt' : ''), String(card.hpNow));
    stats.append(hp);
    n.append(stats);
  }
  if (opts.unaffordable) n.classList.add('unaffordable');
  if (opts.selected) n.classList.add('selected');
  if (opts.ready) n.classList.add('ready');
  if (opts.targetable) n.classList.add('targetable');
  if (opts.dealt) { n.classList.add('dealt'); n.style.animationDelay = `${opts.dealt * 70}ms`; }
  return n;
}

function heroEl(state, who, ui) {
  const side = state[who];
  const row = el('div', 'hero-row');
  const hero = el('div', 'hero');
  hero.dataset.hero = who;
  const isFoe = who === 'foe';
  hero.append(el('div', 'face', isFoe ? '🦉' : '🧙'));
  const meta = el('div');
  meta.append(el('div', 'name', isFoe ? 'Morvain, the Night Owl' : 'You, the Embermage'));
  meta.append(el('div', 'sub', isFoe ? 'Opponent' : 'Your hero'));
  hero.append(meta);
  hero.append(el('div', 'hp-badge', String(Math.max(0, side.hp))));
  if (ui.attacker != null && isFoe && legalTargets(state, 'player').includes('hero')) {
    hero.classList.add('targetable');
  }
  hero.addEventListener('click', () => ui.onHero(who));
  row.append(hero);
  const mana = el('div', 'mana');
  mana.append(el('span', null, `◆ ${side.mana}/${side.manaMax}`));
  for (let i = 0; i < side.manaMax; i++) mana.append(el('div', 'pip' + (i < side.mana ? ' on' : '')));
  row.append(mana);
  row.append(el('div', 'deck-count', `🂠 Deck ${side.deck.length}`));
  return row;
}

function boardEl(state, who, ui) {
  const board = el('div', 'board');
  const targets = ui.attacker != null && who === 'foe' ? legalTargets(state, 'player') : [];
  state[who].board.forEach((m, i) => {
    const n = cardEl(m, {
      minion: true,
      ready: who === 'player' && m.ready && state.active === 'player' && !state.winner,
      targetable: targets.includes(m.uid),
      selected: ui.attacker === m.uid,
      dealt: ui.dealt ? i + 1 : 0,
    });
    n.addEventListener('click', () => ui.onMinion(who, m.uid));
    board.append(n);
  });
  if (!state[who].board.length) {
    const empty = el('div', null, who === 'foe' ? '— no minions —' : '— play a card to summon —');
    empty.style.cssText = 'color:#a68d5b;font-style:italic;font-size:17px';
    board.append(empty);
  }
  return board;
}

export function render(state, ui) {
  const foeZone = document.getElementById('foe-zone');
  const playerZone = document.getElementById('player-zone');
  foeZone.replaceChildren();
  playerZone.replaceChildren();

  const foeHand = el('div', 'hand foe-hand');
  state.foe.hand.forEach(() => foeHand.append(el('div', 'card-back', '▲')));
  foeZone.append(heroEl(state, 'foe', ui), foeHand, boardEl(state, 'foe', ui));

  document.getElementById('turn-banner').textContent =
    state.winner ? '' : state.active === 'player' ? `Your turn · Round ${state.turn}` : 'Morvain is thinking…';

  const hand = el('div', 'hand');
  state.player.hand.forEach((c, i) => {
    const n = cardEl(c, {
      unaffordable: c.cost > state.player.mana || state.active !== 'player',
      selected: ui.selected === c.uid,
      dealt: ui.dealt ? i + 1 : 0,
    });
    n.title = `Key ${i + 1}`;
    n.addEventListener('click', () => ui.onHandCard(c.uid));
    hand.append(n);
  });

  const controls = el('div', 'hero-row');
  controls.append(heroEl(state, 'player', ui).firstChild);
  const mana = el('div', 'mana');
  mana.append(el('span', null, `◆ ${state.player.mana}/${state.player.manaMax}`));
  for (let i = 0; i < state.player.manaMax; i++) mana.append(el('div', 'pip' + (i < state.player.mana ? ' on' : '')));
  controls.append(mana);
  const end = el('button', null, 'End Turn ⏎');
  end.id = 'end-turn';
  end.disabled = state.active !== 'player' || !!state.winner;
  end.addEventListener('click', () => ui.onEndTurn());
  controls.append(end);
  controls.append(el('div', 'deck-count', `🂠 Deck ${state.player.deck.length}`));

  playerZone.append(boardEl(state, 'player', ui), hand, controls);
  const hint = el('div', null, ui.hint ?? '');
  hint.id = 'hint';
  playerZone.append(hint);
  renderOverlay(state, ui);
}

function renderOverlay(state, ui) {
  const overlay = document.getElementById('overlay');
  if (state.phase === 'battle' && !state.winner) { overlay.className = ''; overlay.replaceChildren(); return; }
  overlay.className = 'show';
  const panel = el('div', 'panel');
  const suits = el('div', 'suits');
  suits.innerHTML = '<span style="color:#ff7a3c">▲</span><span style="color:#3ca9ff">●</span>' +
    '<span style="color:#4ade80">◆</span><span style="color:#c084fc">✦</span>';
  panel.append(suits);
  if (state.phase === 'title') {
    panel.append(el('h1', null, 'EMBERFALL DUELS'));
    panel.append(el('h2', null, 'a card game of four suits'));
    panel.append(el('p', null,
      'Summon minions, guard your hero, and burn Morvain the Night Owl down from 30 life. ' +
      'Mana grows every round. Guards must be answered first; Swift strikes at once; ' +
      'Surge scorches the enemy hero the moment it lands. Click a card to play it, ' +
      'click a glowing minion then a target to attack. Keys 1–8 play cards, Enter ends your turn.'));
    const btn = el('button', 'big-btn', '⚔ Begin the Duel');
    btn.addEventListener('click', () => ui.onStart());
    panel.append(btn);
    const legend = el('div', 'legend');
    legend.innerHTML = '<span style="color:#ff7a3c">▲ Ember — fire</span><span style="color:#3ca9ff">● Tide — mending</span>' +
      '<span style="color:#4ade80">◆ Thorn — guards</span><span style="color:#c084fc">✦ Storm — speed</span>';
    panel.append(legend);
  } else if (state.phase === 'victory') {
    panel.append(el('h1', null, 'VICTORY!'));
    panel.append(el('h2', null, 'Morvain folds his wings. The embers are yours.'));
    panel.append(el('p', null, `You win with ${Math.max(0, state.player.hp)} life remaining in round ${state.turn}.`));
    const btn = el('button', 'big-btn', '↻ Duel Again');
    btn.addEventListener('click', () => ui.onRestart());
    panel.append(btn);
  } else if (state.phase === 'defeat') {
    panel.append(el('h1', null, 'DEFEAT'));
    panel.append(el('h2', null, 'The Night Owl hoots over your fallen banner.'));
    panel.append(el('p', null, `Morvain survives with ${Math.max(0, state.foe.hp)} life in round ${state.turn}. Guard earlier, save Tempest for a full board.`));
    const btn = el('button', 'big-btn', '↻ Try Again');
    btn.addEventListener('click', () => ui.onRestart());
    panel.append(btn);
  }
  overlay.replaceChildren(panel);
}

export function floater(text, x, y, cls = '') {
  const f = el('div', 'floater ' + cls, text);
  f.style.left = `${x}px`; f.style.top = `${y}px`;
  document.getElementById('floaters').append(f);
  setTimeout(() => f.remove(), 1150);
}

export function anchorOf(selector) {
  const n = document.querySelector(selector);
  if (!n) return { x: 640, y: 400 };
  const r = n.getBoundingClientRect();
  const app = document.getElementById('app').getBoundingClientRect();
  return { x: r.left - app.left + r.width / 2 - 20, y: r.top - app.top - 10 };
}
