// main.js — boots TIDEBOUND, owns the screen state machine, mouse and
// keyboard input, combat animation timing, and the ?shot= staging used to
// take the entry's screenshots from real game states.

import { makeRng, seedFromString } from './rng.js';
import { CARD_BY_ID, makeCardInstance } from './cards.js';
import {
  canPlay, effectiveCost, endTurn, floodZone, incomingDamage, livingEnemies, playCard,
} from './combat.js';
import {
  enterNode, finishCombat, leaveShop, newRun, nextNodes, pickReward, restHeal, restUpgrade,
  runSummary, shopBuyCard, shopBuyRelic, shopHeal, shopRemoveCard, shrineChoice,
} from './run.js';
import { RELIC_BY_ID } from './run.js';
import {
  cardHTML, deckListHTML, enemyHTML, esc, floodGaugeHTML, mapHTML, playerSVG, relicListHTML, statusChips,
} from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const app = document.getElementById('app');

const ui = {
  run: null,
  selectedCard: null,
  targetIndex: 0,
  modal: null,
  shopMode: 'buy',
  floaters: [],
  busy: false,
  seedText: '',
};

function waterHeight(flood) {
  return Math.min(46, 4 + flood * 4);
}

function topBarHTML(run) {
  const inCombat = run.screen === 'combat' && run.combat;
  const hp = inCombat ? run.combat.player.hp : run.hp;
  const maxHp = inCombat ? run.combat.player.maxHp : run.maxHp;
  return `<header class="topbar">
    <div class="brand">TIDEBOUND</div>
    <div class="top-stat hp-stat">♥ ${hp}/${maxHp}</div>
    <div class="top-stat">Act ${run.act}</div>
    <div class="top-stat gold-stat">◈ ${run.gold} gold</div>
    <button type="button" class="top-btn" data-action="deck">Deck (${run.deck.length})</button>
    <div class="relics">${relicListHTML(run)}</div>
    <button type="button" class="top-btn" data-action="help">How to play</button>
    <button type="button" class="top-btn" data-action="mute">${isMuted() ? 'Sound: off' : 'Sound: on'}</button>
  </header>`;
}

function messageHTML(run) {
  return `<div class="message">${esc(run.message)}</div>`;
}

function renderTitle() {
  app.innerHTML = `<div class="screen title-screen">
    <div class="title-water"></div>
    <h1 class="game-title">TIDEBOUND</h1>
    <p class="tagline">Every card you play raises the Flood by 1.</p>
    <p class="title-sub">A roguelike deckbuilder in three drowning acts. Rising water makes Tide cards
    cheaper, Flooded water denies enemies their Block while land foes drown, and Drowned water
    feeds aquatic foes while halving your Block. Half the Flood you end a fight with stands in
    the next room — so playing fast floods your own future.</p>
    <div class="title-actions">
      <button type="button" class="btn btn-big" data-action="start">Begin the descent</button>
      <label class="seed-label">Seed <input id="seed-input" type="text" placeholder="random" value="${esc(ui.seedText)}"></label>
    </div>
    <div class="title-features">
      <span>54 cards</span><span>23 creatures</span><span>3 acts</span><span>15 relics</span><span>8 shrines</span><span>Keyboard + mouse</span>
    </div>
    <p class="title-help">Click a card, then click a target. Keys 1–9 pick cards, arrows + Enter aim, Space ends the turn.</p>
  </div>`;
}

function renderMap() {
  const run = ui.run;
  const nodes = nextNodes(run);
  app.innerHTML = `<div class="screen map-screen">
    ${topBarHTML(run)}
    <div class="map-head">
      <h2>Act ${run.act} — choose your room</h2>
      ${run.carryFlood > 0 ? `<div class="carry-note">Carried Flood: the next fight starts at Flood ${run.carryFlood} (${floodZone(run.carryFlood).name}).</div>` : '<div class="carry-note">The water behind you is calm.</div>'}
    </div>
    ${mapHTML(run)}
    <div class="map-legend">
      <span>⚔ Fight</span><span>☠ Elite (relic)</span><span>✚ Rest Ledge</span><span>◈ Market</span><span>✦ Shrine</span><span>♛ Boss</span>
    </div>
    ${messageHTML(run)}
    <div class="sr-only">${nodes.length} rooms available</div>
  </div>`;
}

function handHTML(state) {
  return state.hand.map((instance, i) => {
    const def = CARD_BY_ID[instance.id];
    const cost = effectiveCost(state, instance);
    const playable = canPlay(state, instance);
    return cardHTML(instance, {
      index: i,
      cost: cost < 0 ? '—' : cost,
      selected: ui.selectedCard === i,
      unplayable: !playable,
      discounted: def.tide && cost >= 0 && cost < def.cost,
      keyHint: i < 9 ? String(i + 1) : '',
    });
  }).join('');
}

function renderCombat() {
  const run = ui.run;
  const state = run.combat;
  const p = state.player;
  const incoming = incomingDamage(state);
  const selectedDef = ui.selectedCard !== null ? CARD_BY_ID[state.hand[ui.selectedCard].id] : null;
  const needsTarget = selectedDef && selectedDef.target === 'enemy';
  const enemies = state.enemies.map((enemy, i) => {
    const floaters = ui.floaters.filter((f) => f.enemy === i)
      .map((f) => `<span class="floater ${f.kind}">${esc(f.text)}</span>`).join('');
    return enemyHTML(enemy, i, {
      targetable: needsTarget && enemy.alive,
      targeted: needsTarget && enemy.alive && i === ui.targetIndex,
      floaters,
    });
  }).join('');
  const logTail = state.log.slice(-4).map((line) => `<div>${esc(line)}</div>`).join('');
  app.innerHTML = `<div class="screen combat-screen">
    ${topBarHTML(run)}
    <div class="battlefield">
      <div class="water" style="height:${waterHeight(state.flood)}%"></div>
      <div class="player-side">
        <div class="player-art">${playerSVG(116)}</div>
        <div class="player-name">The Tidebound</div>
        <div class="hp-bar"><div class="hp-fill" style="width:${Math.round((p.hp / p.maxHp) * 100)}%"></div><span class="hp-text">${p.hp}/${p.maxHp}</span></div>
        <div class="chips">${statusChips(p, true)}</div>
        ${incoming > 0 ? `<div class="incoming">Incoming: ${incoming}${p.block > 0 ? ` (Block ${p.block})` : ''}</div>` : '<div class="incoming calm">No attack incoming</div>'}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-mid">
      ${floodGaugeHTML(state.flood)}
      <div class="combat-log">${logTail}</div>
    </div>
    <div class="hand-row">
      <div class="pile pile-draw">Draw<br><strong>${state.drawPile.length}</strong></div>
      <div class="energy-orb"><span class="energy-now">${state.energy}</span><span class="energy-max">/ ${state.maxEnergy + p.energyTurn}</span><span class="energy-label">ENERGY</span></div>
      <div class="hand">${handHTML(state)}</div>
      <div class="hand-side">
        <button type="button" class="btn btn-end" data-action="end-turn" ${ui.busy ? 'disabled' : ''}>End Turn<br><small>Space</small></button>
        <div class="pile">Discard <strong>${state.discard.length}</strong> · Exhaust <strong>${state.exhaustPile.length}</strong></div>
        <div class="turn-label">Turn ${state.turn}</div>
      </div>
    </div>
    ${needsTarget ? '<div class="target-hint">Choose a target — click an enemy, or use ← → and Enter. Esc cancels.</div>' : ''}
  </div>`;
}

function renderReward() {
  const run = ui.run;
  const reward = run.reward;
  const cards = reward.cards.map((id) => cardHTML(makeCardInstance(id), { action: 'reward-card' })).join('');
  app.innerHTML = `<div class="screen reward-screen">
    ${topBarHTML(run)}
    <h2>${reward.isBoss ? 'The boss sinks!' : 'Victory!'}</h2>
    <div class="reward-gold">+${reward.gold} gold salvaged</div>
    ${reward.relic ? `<div class="relic-banner">Elite relic: <strong>✦ ${esc(RELIC_BY_ID[reward.relic].name)}</strong> — ${esc(RELIC_BY_ID[reward.relic].desc)}</div>` : ''}
    <p class="screen-sub">Choose 1 card for your deck, or skip for +6 gold.</p>
    <div class="reward-cards">${cards}</div>
    <button type="button" class="btn" data-action="reward-skip">Skip (+6 gold)</button>
    ${messageHTML(run)}
  </div>`;
}

function renderRest() {
  const run = ui.run;
  app.innerHTML = `<div class="screen rest-screen">
    ${topBarHTML(run)}
    <h2>Rest Ledge</h2>
    <p class="screen-sub">Dry stone above the waterline. Heal ${Math.floor(run.maxHp * 0.3)} HP, or hone one card into its stronger form.</p>
    <div class="rest-actions">
      <button type="button" class="btn btn-big" data-action="rest-heal">Rest (+${Math.floor(run.maxHp * 0.3)} HP)</button>
    </div>
    <h3>Or upgrade a card:</h3>
    <div class="deck-list">${deckListHTML(run.deck, { action: 'rest-upgrade', upgradeMode: true })}</div>
    ${messageHTML(run)}
  </div>`;
}

function renderShop() {
  const run = ui.run;
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => item.sold
    ? '<div class="shop-sold">SOLD</div>'
    : cardHTML(makeCardInstance(item.id), { action: 'shop-card', index: i, price: item.price, unplayable: run.gold < item.price })).join('');
  const removeList = ui.shopMode === 'remove'
    ? `<h3>Choose a card to remove (${shop.removePrice} gold):</h3><div class="deck-list">${deckListHTML(run.deck, { action: 'shop-remove' })}</div>`
    : '';
  app.innerHTML = `<div class="screen shop-screen">
    ${topBarHTML(run)}
    <h2>The Floating Market</h2>
    <p class="screen-sub">Everything here floated up from somewhere deeper. You hold ${run.gold} gold.</p>
    <div class="reward-cards">${cards}</div>
    <div class="shop-services">
      ${shop.relic && !shop.relic.sold ? `<button type="button" class="btn" data-action="shop-relic" ${run.gold < shop.relic.price ? 'disabled' : ''}>Buy ✦ ${esc(RELIC_BY_ID[shop.relic.id].name)} — ${shop.relic.price} gold</button>` : ''}
      ${!shop.removeUsed ? `<button type="button" class="btn" data-action="shop-remove-mode" ${run.gold < shop.removePrice ? 'disabled' : ''}>Remove a card — ${shop.removePrice} gold</button>` : ''}
      ${!shop.healUsed ? `<button type="button" class="btn" data-action="shop-heal" ${run.gold < shop.healPrice ? 'disabled' : ''}>Hot broth: heal 20 HP — ${shop.healPrice} gold</button>` : ''}
      <button type="button" class="btn btn-end" data-action="shop-leave">Sail on</button>
    </div>
    ${removeList}
    ${messageHTML(run)}
  </div>`;
}

function renderShrine() {
  const run = ui.run;
  const shrine = run.shrine;
  const choices = shrine.choices.map((choice, i) => `<button type="button" class="btn choice-btn" data-action="shrine-choice" data-index="${i}">
      <strong>${esc(choice.label)}</strong><span>${esc(choice.detail)}</span>
    </button>`).join('');
  app.innerHTML = `<div class="screen shrine-screen">
    ${topBarHTML(run)}
    <h2>✦ ${esc(shrine.title)}</h2>
    <p class="screen-sub">${esc(shrine.intro)}</p>
    <div class="shrine-choices">${choices}</div>
    ${messageHTML(run)}
  </div>`;
}

function renderEnd(victory) {
  const run = ui.run;
  const summary = runSummary(run);
  app.innerHTML = `<div class="screen end-screen ${victory ? 'won' : 'lost'}">
    <h1 class="game-title">${victory ? 'THE TIDE IS YOURS' : 'DROWNED'}</h1>
    <p class="tagline">${victory ? 'THE DROWNED GOD is silent. The water settles, and so do you.' : 'The water closes over you. The deck drifts down without you.'}</p>
    <div class="end-stats">
      <div>Reached <strong>Act ${summary.act}</strong></div>
      <div>Fights won <strong>${summary.stats.fights}</strong></div>
      <div>Elites felled <strong>${summary.stats.elites}</strong></div>
      <div>Cards played <strong>${summary.stats.cardsPlayed}</strong></div>
      <div>Damage dealt <strong>${summary.stats.damageDealt}</strong></div>
      <div>Gold earned <strong>${summary.stats.goldEarned}</strong></div>
      <div>Deck <strong>${summary.deckSize} cards</strong> · Relics <strong>${summary.relics}</strong></div>
      <div>Seed <strong>${run.seed}</strong></div>
    </div>
    <div class="title-actions">
      <button type="button" class="btn btn-big" data-action="start">New run</button>
      <button type="button" class="btn" data-action="retry-seed">Retry this seed</button>
    </div>
  </div>`;
}

function modalHTML() {
  if (!ui.modal) return '';
  if (ui.modal === 'deck') {
    return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-label="Your deck">
      <h3>Your deck (${ui.run.deck.length})</h3>
      <div class="deck-list">${deckListHTML(ui.run.deck)}</div>
      <button type="button" class="btn" data-action="close-modal">Close</button>
    </div></div>`;
  }
  if (ui.modal === 'help') {
    return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-label="How to play">
      <h3>How TIDEBOUND plays</h3>
      <p><strong>The one rule:</strong> every card you play raises the Flood by 1. Four zones rewrite combat — Dry (0–2) is calm; Rising (3–5) makes Tide cards cost 1 less; Flooded (6–8) denies enemies their Block and drowns land foes for 3 each turn; Drowned (9+) feeds aquatic foes Strength and halves your Block gains.</p>
      <p><strong>Carry-over:</strong> half the Flood you end a fight with stands in the next room. Drain cards push the water down; Flood-scaling cards cash it in.</p>
      <p><strong>Combat:</strong> spend Energy on cards, watch enemy intents (ATK/DEF/BUFF…), and end your turn when ready. Block absorbs damage, Weak cuts attack damage, Vulnerable raises damage taken, Poison ticks each turn.</p>
      <p><strong>The run:</strong> walk three 7-row maps. Win fights for cards and gold, fell elites for relics, rest to heal or upgrade, buy and thin your deck at the market, and brave shrines. Kill each act's boss to descend.</p>
      <p><strong>Controls:</strong> click a card, then click a target. Keys 1–9 select cards, ←/→ aim, Enter confirms, Space ends the turn, Esc cancels.</p>
      <button type="button" class="btn" data-action="close-modal">Close</button>
    </div></div>`;
  }
  return '';
}

function render() {
  const run = ui.run;
  if (!run) { renderTitle(); return; }
  switch (run.screen) {
    case 'map': renderMap(); break;
    case 'combat': renderCombat(); break;
    case 'reward': renderReward(); break;
    case 'rest': renderRest(); break;
    case 'shop': renderShop(); break;
    case 'shrine': renderShrine(); break;
    case 'victory': renderEnd(true); break;
    case 'gameover': renderEnd(false); break;
    default: renderMap();
  }
  if (ui.modal) app.insertAdjacentHTML('beforeend', modalHTML());
}

function startRun(seed) {
  ui.run = newRun(seed);
  ui.selectedCard = null;
  ui.modal = null;
  ui.floaters = [];
  render();
}

function afterCombatCheck() {
  const run = ui.run;
  if (run.combat && run.combat.over) {
    if (run.combat.victory) sfx.victory(); else sfx.defeat();
    setTimeout(() => { finishCombat(run); ui.selectedCard = null; render(); }, 650);
  }
}

function applyEvents(events) {
  ui.floaters = [];
  for (const event of events) {
    if (event.kind === 'hit' && event.target) {
      const idx = ui.run.combat.enemies.indexOf(event.target);
      ui.floaters.push({ enemy: idx, kind: 'dmg', text: event.amount > 0 ? `-${event.amount}` : 'Blocked' });
      if (event.amount >= 12) sfx.bigHit(); else sfx.hit();
    }
    if (event.kind === 'drown' && event.target) {
      const idx = ui.run.combat.enemies.indexOf(event.target);
      ui.floaters.push({ enemy: idx, kind: 'drown', text: '-3 drown' });
    }
    if (event.kind === 'playerHit' && event.amount > 0) sfx.hurt();
    if (event.kind === 'kill') sfx.kill();
    if (event.kind === 'flood') sfx.flood();
  }
  setTimeout(() => { ui.floaters = []; if (ui.run && ui.run.screen === 'combat') render(); }, 900);
}

function tryPlayCard(handIndex, targetIndex) {
  const state = ui.run.combat;
  const instance = state.hand[handIndex];
  if (!instance) return;
  const def = CARD_BY_ID[instance.id];
  if (def.target === 'enemy' && targetIndex === undefined) {
    ui.selectedCard = handIndex;
    const first = state.enemies.findIndex((e) => e.alive);
    ui.targetIndex = first >= 0 ? first : 0;
    sfx.click();
    render();
    return;
  }
  const events = playCard(state, handIndex, targetIndex);
  ui.selectedCard = null;
  sfx.playCard();
  applyEvents(events);
  render();
  afterCombatCheck();
}

function doEndTurn() {
  if (ui.busy) return;
  ui.busy = true;
  ui.selectedCard = null;
  const events = endTurn(ui.run.combat);
  applyEvents(events);
  render();
  setTimeout(() => { ui.busy = false; render(); afterCombatCheck(); }, 500);
}

function onAction(action, el) {
  const run = ui.run;
  switch (action) {
    case 'start': {
      const input = document.getElementById('seed-input');
      const text = input ? input.value.trim() : ui.seedText.trim();
      const seed = text ? seedFromString(text) : Math.floor(Math.random() * 1e9);
      sfx.click();
      startRun(seed);
      break;
    }
    case 'retry-seed': startRun(run.seed); break;
    case 'node': sfx.click(); enterNode(run, el.dataset.id); ui.selectedCard = null; render(); break;
    case 'card': {
      const idx = Number(el.dataset.index);
      if (ui.selectedCard === idx) { tryPlayCard(idx, ui.targetIndex); }
      else tryPlayCard(idx);
      break;
    }
    case 'enemy': {
      const idx = Number(el.dataset.index);
      if (ui.selectedCard !== null) tryPlayCard(ui.selectedCard, idx);
      break;
    }
    case 'end-turn': doEndTurn(); break;
    case 'reward-card': sfx.gold(); pickReward(run, el.dataset.card); render(); break;
    case 'reward-skip': pickReward(run, null); render(); break;
    case 'rest-heal': sfx.heal(); restHeal(run); render(); break;
    case 'rest-upgrade': if (restUpgrade(run, Number(el.dataset.index))) sfx.gold(); render(); break;
    case 'shop-card': if (shopBuyCard(run, Number(el.dataset.index))) sfx.gold(); render(); break;
    case 'shop-relic': if (shopBuyRelic(run)) sfx.gold(); render(); break;
    case 'shop-heal': if (shopHeal(run)) sfx.heal(); render(); break;
    case 'shop-remove-mode': ui.shopMode = 'remove'; render(); break;
    case 'shop-remove': if (shopRemoveCard(run, Number(el.dataset.index))) { ui.shopMode = 'buy'; sfx.gold(); } render(); break;
    case 'shop-leave': ui.shopMode = 'buy'; leaveShop(run); render(); break;
    case 'shrine-choice': shrineChoice(run, Number(el.dataset.index)); render(); break;
    case 'deck': ui.modal = 'deck'; render(); break;
    case 'help': ui.modal = 'help'; render(); break;
    case 'close-modal': ui.modal = null; render(); break;
    case 'mute': setMuted(!isMuted()); render(); break;
    default: break;
  }
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (!action) return;
  if (action === 'close-modal' && event.target !== el && !event.target.closest('button')) return;
  onAction(action, el);
});

document.addEventListener('keydown', (event) => {
  const run = ui.run;
  if (!run) {
    if (event.key === 'Enter') onAction('start', document.body);
    return;
  }
  if (ui.modal) {
    if (event.key === 'Escape') { ui.modal = null; render(); }
    return;
  }
  if (run.screen !== 'combat') return;
  const state = run.combat;
  if (event.key === ' ') { event.preventDefault(); doEndTurn(); return; }
  if (event.key === 'Escape') { ui.selectedCard = null; render(); return; }
  if (event.key >= '1' && event.key <= '9') {
    const idx = Number(event.key) - 1;
    if (state.hand[idx]) tryPlayCard(idx);
    return;
  }
  if (ui.selectedCard !== null) {
    const living = state.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
    const pos = living.indexOf(ui.targetIndex);
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      ui.targetIndex = living[(pos + delta + living.length) % living.length];
      render();
    } else if (event.key === 'Enter') {
      tryPlayCard(ui.selectedCard, ui.targetIndex);
    }
  }
});

// --- screenshot staging: real states built through the game's own code ----
function stageShot(kind) {
  const run = newRun(7);
  ui.run = run;
  if (kind === 'map') {
    const first = nextNodes(run)[0];
    first.done = true;
    run.map.currentId = first.id;
    run.carryFlood = 3;
    run.hp = 66;
    run.gold = 87;
    run.relics = ['brineflask'];
    run.message = 'Half the last fight\'s Flood followed you out. Choose the next room.';
    render();
    return;
  }
  if (kind === 'reward') {
    run.relics = ['firstharpoon'];
    run.reward = { gold: 32, cards: ['deluge', 'tideengine', 'leviathan'], relic: 'stormconch', isBoss: false };
    run.screen = 'reward';
    run.message = 'The elite sinks. Choose your spoils.';
    render();
    return;
  }
  if (kind === 'boss') {
    run.act = 3;
    run.hp = 58;
    run.maxHp = 92;
    run.relics = ['dynamoeel', 'stormconch', 'brineflask'];
    run.deck = [
      makeCardInstance('tidalcrush', true), makeCardInstance('deluge'), makeCardInstance('guard', true),
      makeCardInstance('ebb'), makeCardInstance('harpoon'), makeCardInstance('strike', true),
      makeCardInstance('bulwark'), makeCardInstance('moonpull'), makeCardInstance('surge'),
      makeCardInstance('anchor'), makeCardInstance('brace'), makeCardInstance('whirlpool'),
    ];
    enterNode(run, run.map.rows[6][0].id);
    const state = run.combat;
    state.flood = 9;
    state.turn = 4;
    state.player.hp = 58;
    state.player.block = 6;
    state.enemies[0].hp = 119;
    state.enemies[0].intent = { t: 'atk', dmg: 13 };
    state.hand = [makeCardInstance('tidalcrush', true), makeCardInstance('guard', true), makeCardInstance('deluge'), makeCardInstance('ebb'), makeCardInstance('harpoon')];
    state.energy = 3;
    state.log = ['Turn 4. Flood 9 (Drowned).', 'THE DROWNED GOD calls the water higher. Flood 9.', 'Your Block is halved in the deep water.'];
    ui.selectedCard = 0;
    ui.targetIndex = 0;
    render();
    return;
  }
  // default: cover combat
  run.hp = 64;
  run.relics = ['firstharpoon'];
  enterNode(run, run.map.rows[0][0].id);
  const state = run.combat;
  state.enemies = state.enemies.slice(0, 1);
  const rng = makeRng(99);
  state.enemies.push({
    id: 'kelpling', name: 'Kelpling', kind: 'normal', aquatic: true,
    hp: 17, maxHp: 20, block: 0, str: 0, weak: 0, vuln: 0, poison: 0,
    moveIdx: 1, intent: { t: 'atk', dmg: 5 }, enraged: false, summoned: false, alive: true,
  });
  state.enemies[0].hp = 19;
  state.enemies[0].intent = { t: 'atk', dmg: 7 };
  state.flood = 7;
  state.turn = 3;
  state.player.hp = 64;
  state.player.block = 8;
  state.hand = [makeCardInstance('tidalcrush'), makeCardInstance('strike'), makeCardInstance('guard'), makeCardInstance('ebb'), makeCardInstance('surge')];
  state.energy = 2;
  state.log = ['Turn 3. Flood 7 (Flooded).', 'Played Surge. Flood 7.', 'Mud Crab drowns for 3.'];
  ui.selectedCard = 0;
  ui.targetIndex = 0;
  render();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
  requestAnimationFrame(() => { window.__shotReady = true; });
} else {
  renderTitle();
}


