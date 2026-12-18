// Emberfall Duels entry: wires engine + AI + renderer, mouse and keyboard,
// and the deterministic ?shot= scenes used for screenshots.
import { attack, canPlay, newGame, playCard, shotState, startTurn } from './engine.js';
import { aiTakeTurn } from './ai.js';
import { anchorOf, floater, render } from './render.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? shotState(shot) : newGame();
let busy = false;

const ui = {
  selected: null, attacker: null, dealt: true,
  hint: shot === 'battle' ? 'Your move: play a card, or click a glowing minion to attack.' : '',
  onStart() { state.phase = 'battle'; startTurn(state, 'player'); ui.hint = 'Play cards with your mana, then End Turn.'; draw(); },
  onRestart() { state = newGame(); ui.selected = ui.attacker = null; state.phase = 'battle'; startTurn(state, 'player'); draw(); },
  onHandCard(uid) {
    if (busy || state.active !== 'player' || state.winner) return;
    const card = state.player.hand.find((c) => c.uid === uid);
    if (!card || !canPlay(state, 'player', card)) { ui.hint = 'Not enough mana for that card.'; draw(); return; }
    animate(playCard(state, 'player', uid));
    ui.hint = state.player.board.some((m) => m.ready) ? 'A minion glows green: click it, then a target.' : '';
    draw();
  },
  onMinion(who, uid) {
    if (busy || state.active !== 'player' || state.winner) return;
    if (who === 'player') {
      const m = state.player.board.find((x) => x.uid === uid);
      if (m?.ready) { ui.attacker = ui.attacker === uid ? null : uid; sfx.select(); ui.hint = 'Choose a target: a red-outlined minion or Morvain himself.'; }
      else ui.hint = 'That minion cannot attack yet.';
      draw();
    } else if (ui.attacker != null) {
      animate(attack(state, 'player', ui.attacker, uid));
      ui.attacker = null; ui.hint = '';
      draw();
    }
  },
  onHero(who) {
    if (busy || who !== 'foe' || ui.attacker == null || state.winner) return;
    animate(attack(state, 'player', ui.attacker, 'hero'));
    ui.attacker = null; ui.hint = '';
    draw();
  },
  onEndTurn() {
    if (busy || state.active !== 'player' || state.winner) return;
    busy = true; ui.attacker = null; ui.hint = 'Morvain is thinking…';
    startTurn(state, 'foe'); draw();
    setTimeout(() => {
      aiTakeTurn(state, (events) => animate(events));
      if (!state.winner) { state.turn += 1; startTurn(state, 'player'); ui.hint = 'Your move.'; }
      busy = false; draw();
    }, 650);
  },
};

function animate(events) {
  for (const ev of events ?? []) {
    if (ev.type === 'play') sfx.play();
    if (ev.type === 'hit') {
      sfx.hit();
      const a = anchorOf(`[data-uid="${ev.uid}"]`);
      floater(`-${ev.amount}`, a.x, a.y);
      document.querySelector(`[data-uid="${ev.uid}"]`)?.classList.add('shaking');
    }
    if (ev.type === 'heroHit') {
      sfx.hero();
      const a = anchorOf(`[data-hero="${ev.who}"]`);
      floater(`-${ev.amount}`, a.x, a.y);
    }
    if (ev.type === 'heal') {
      sfx.heal();
      const a = anchorOf(`[data-hero="${ev.who}"]`);
      floater(`+${ev.amount}`, a.x, a.y, 'heal');
    }
    if (ev.type === 'death') sfx.death();
  }
  if (state.phase === 'victory') sfx.win();
  if (state.phase === 'defeat') sfx.lose();
}

function draw() { render(state, ui); ui.dealt = false; }

document.addEventListener('keydown', (e) => {
  if (state.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) return ui.onStart();
  if (e.key === 'Enter') return ui.onEndTurn();
  if (e.key === 'Escape') { ui.attacker = null; return draw(); }
  const n = Number(e.key);
  if (n >= 1 && n <= state.player.hand.length) ui.onHandCard(state.player.hand[n - 1].uid);
});

draw();
