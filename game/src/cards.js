// Card pool for Emberfall Duels: four suits told apart by colour and shape,
// minions that hold the board and spells that swing a turn.
export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff7a3c', soft: '#ffd9c2' },
  tide:  { name: 'Tide',  glyph: '●', color: '#3ca9ff', soft: '#cdeaff' },
  thorn: { name: 'Thorn', glyph: '◆', color: '#4ade80', soft: '#d2f7dd' },
  storm: { name: 'Storm', glyph: '✦', color: '#c084fc', soft: '#eedcff' },
};

// kind: minion (atk/hp on board) or spell (one-shot effect).
// keywords: guard = enemies must attack it first; swift = can attack the turn
// it lands; surge = deals damage when played; mend = heals your hero.
export const CARD_POOL = [
  { id: 'cinder-imp',    name: 'Cinder Imp',    suit: 'ember', cost: 1, kind: 'minion', atk: 2, hp: 1, text: 'Swift', keywords: ['swift'], art: '🔥' },
  { id: 'ash-warden',    name: 'Ash Warden',    suit: 'ember', cost: 2, kind: 'minion', atk: 2, hp: 3, text: 'Guard', keywords: ['guard'], art: '🛡️' },
  { id: 'magma-brute',   name: 'Magma Brute',   suit: 'ember', cost: 5, kind: 'minion', atk: 6, hp: 5, text: 'Surge 2', keywords: ['surge'], surge: 2, art: '🌋' },
  { id: 'ember-bolt',    name: 'Ember Bolt',    suit: 'ember', cost: 2, kind: 'spell', text: 'Deal 3 damage', damage: 3, art: '⚡' },
  { id: 'tide-sprite',   name: 'Tide Sprite',   suit: 'tide',  cost: 1, kind: 'minion', atk: 1, hp: 2, text: 'Mend 2', keywords: ['mend'], mend: 2, art: '💧' },
  { id: 'reef-guardian', name: 'Reef Guardian', suit: 'tide',  cost: 3, kind: 'minion', atk: 2, hp: 5, text: 'Guard', keywords: ['guard'], art: '🐚' },
  { id: 'wavecaller',    name: 'Wavecaller',    suit: 'tide',  cost: 4, kind: 'minion', atk: 3, hp: 4, text: 'Mend 4', keywords: ['mend'], mend: 4, art: '🌊' },
  { id: 'riptide',       name: 'Riptide',       suit: 'tide',  cost: 3, kind: 'spell', text: 'Deal 2 to all foes', damageAll: 2, art: '🌀' },
  { id: 'thorn-scout',   name: 'Thorn Scout',   suit: 'thorn', cost: 2, kind: 'minion', atk: 3, hp: 2, text: 'Swift', keywords: ['swift'], art: '🌿' },
  { id: 'briar-elder',   name: 'Briar Elder',   suit: 'thorn', cost: 4, kind: 'minion', atk: 4, hp: 5, text: 'Guard', keywords: ['guard'], art: '🌳' },
  { id: 'venom-fang',    name: 'Venom Fang',    suit: 'thorn', cost: 3, kind: 'minion', atk: 4, hp: 2, text: 'Surge 1', keywords: ['surge'], surge: 1, art: '🐍' },
  { id: 'regrowth',      name: 'Regrowth',      suit: 'thorn', cost: 2, kind: 'spell', text: 'Heal 6, draw 1', heal: 6, draw: 1, art: '🍃' },
  { id: 'storm-dancer',  name: 'Storm Dancer',  suit: 'storm', cost: 3, kind: 'minion', atk: 4, hp: 3, text: 'Swift', keywords: ['swift'], art: '💨' },
  { id: 'cloud-serpent', name: 'Cloud Serpent', suit: 'storm', cost: 6, kind: 'minion', atk: 7, hp: 6, text: 'Surge 3', keywords: ['surge'], surge: 3, art: '🐉' },
  { id: 'sky-lancer',    name: 'Sky Lancer',    suit: 'storm', cost: 4, kind: 'minion', atk: 5, hp: 3, text: 'Surge 1', keywords: ['surge'], surge: 1, art: '🦅' },
  { id: 'tempest',       name: 'Tempest',       suit: 'storm', cost: 5, kind: 'spell', text: 'Deal 4 to all foes', damageAll: 4, art: '⛈️' },
];

let uid = 0;
export function makeCard(defId) {
  const def = CARD_POOL.find((c) => c.id === defId);
  return { ...def, uid: ++uid, hpNow: def.hp ?? 0, ready: false, justPlayed: false };
}

export function buildDeck(rand) {
  const ids = [];
  for (const c of CARD_POOL) { ids.push(c.id, c.id); }
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.map(makeCard);
}
