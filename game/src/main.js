// main.js — TIDEBOUND bootstrap, input and screen flow.
// Click a card, then a target. Keys 1-9 select, arrows + Enter target,
// Space ends the turn. `?seed=` fixes a run; `?shot=combat|map|reward|boss`
// stages a deterministic scene through the game's own functions so the
// entry screenshots are real renders of real states.

import { newRun, enterNode, finishCombat, takeRewardCard, restHeal, restUpgrade, shopBuyCard, shopBuyRelic, shopRemoveCard, shopHeal, leaveShop, resolveEvent, leaveEvent, reachable, gainRelic } from './run.js';
import { playCard, endTurn, canPlay, needsTarget, startCombat } from './combat.js';
import { makeInstance } from './cards.js';
import { titleHTML, mapHTML, combatHTML, rewardHTML, restHTML, shopHTML, eventHTML, endHTML, deckModalHTML, helpModalHTML } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { seedFromString } from './rng.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);

const ui = {
  screen: 'title',
  run: null,
  seedText: params.get('seed') || String(Math.floor(Math.random() * 900000) + 100000),
  selectedCard: null,
  targetIndex: 0,
  modal: null,
  restMode: null,
  shopMode: null,
  muted: false,
  reachable: [],
  staged: false,
};

function parseSeed(text) {
  const n = Number(text);
  return Number.isFinite(n) && text.trim() !== '' ? (n >>> 0) : seedFromString(text || 'tidebound');
}

function startRun(seedText) {
  ui.run = newRun(parseSeed(seedText));
  ui.screen = 'map';
  ui.selectedCard = null;
  ui.restMode = null;
  ui.shopMode = null;
  ui.reachable = reachable(ui.run);
  render();
}

function syncAfterRunChange() {
  const run = ui.run;
  ui.screen = run.screen;
  ui.reachable = reachable(run);
  ui.selectedCard = null;
  if (run.screen === 'victory') sfx.victory();
  if (run.screen === 'defeat') sfx.defeat();
  render();
}

function afterCombatAction() {
  const run = ui.run;
  ui.selectedCard = null;
  if (run.combat && run.combat.over) {
    render();
    setTimeout(() => { finishCombat(run); syncAfterRunChange(); }, ui.staged ? 0 : 900);
    return;
  }
  render();
}

function playSelected(targetIndex) {
  const run = ui.run;
  const idx = ui.selectedCard;
  if (idx === null || !run.combat) return;
  const before = run.combat.flood;
  if (playCard(run.combat, idx, targetIndex, run)) {
    run.stats.cardsPlayed += 1;
    sfx.play();
    if (run.combat.flood > before) sfx.flood();
    afterCombatAction();
  }
}

function handleAction(action, el) {
  const run = ui.run;
  switch (action) {
    case 'start-run': {
      const input = document.getElementById('seed-input');
      startRun(input ? input.value : ui.seedText);
      sfx.turn();
      break;
    }
    case 'open-help': ui.modal = 'help'; render(); break;
    case 'view-deck': if (run) { ui.modal = 'deck'; render(); } break;
    case 'close-modal': ui.modal = null; render(); break;
    case 'toggle-mute': ui.muted = !ui.muted; setMuted(ui.muted); render(); break;
    case 'restart': startRun(String(Math.floor(Math.random() * 900000) + 100000)); break;
    case 'restart-same': startRun(String(run.seed)); break;
    case 'map-node': {
      const id = el.dataset.id;
      if (!ui.reachable.some((n) => n.id === id)) return;
      enterNode(run, id);
      sfx.click();
      syncAfterRunChange();
      break;
    }
    case 'select-card': {
      const idx = Number(el.dataset.index);
      if (!run.combat || !canPlay(run.combat, idx)) { sfx.block(); return; }
      const inst = run.combat.hand[idx];
      if (needsTarget(inst)) {
        ui.selectedCard = ui.selectedCard === idx ? null : idx;
        ui.targetIndex = run.combat.enemies.findIndex((en) => en.hp > 0);
        sfx.draw();
        render();
      } else {
        ui.selectedCard = idx;
        playSelected(0);
      }
      break;
    }
    case 'target-enemy': {
      const idx = Number(el.dataset.index);
      if (ui.selectedCard !== null) playSelected(idx);
      else { ui.targetIndex = idx; render(); }
      break;
    }
    case 'end-turn': {
      if (!run.combat || run.combat.over) return;
      endTurn(run.combat, run);
      sfx.turn();
      afterCombatAction();
      break;
    }
    case 'reward-card': takeRewardCard(run, Number(el.dataset.index)); sfx.gold(); syncAfterRunChange(); break;
    case 'reward-skip': takeRewardCard(run, -1); sfx.gold(); syncAfterRunChange(); break;
    case 'rest-heal': restHeal(run); sfx.heal(); syncAfterRunChange(); break;
    case 'rest-upgrade-open': ui.restMode = 'upgrade'; render(); break;
    case 'rest-upgrade-pick': restUpgrade(run, Number(el.dataset.uid)); ui.restMode = null; sfx.gold(); syncAfterRunChange(); break;
    case 'shop-buy-card': if (shopBuyCard(run, Number(el.dataset.index))) sfx.gold(); render(); break;
    case 'shop-buy-relic': if (shopBuyRelic(run)) sfx.gold(); render(); break;
    case 'shop-remove-open': ui.shopMode = 'remove'; render(); break;
    case 'shop-remove-pick': if (shopRemoveCard(run, Number(el.dataset.uid))) sfx.gold(); ui.shopMode = null; render(); break;
    case 'shop-heal': if (shopHeal(run)) sfx.heal(); render(); break;
    case 'shop-leave': leaveShop(run); ui.shopMode = null; syncAfterRunChange(); break;
    case 'event-choice': resolveEvent(run, Number(el.dataset.index)); sfx.click(); syncAfterRunChange(); break;
    case 'event-leave': leaveEvent(run); syncAfterRunChange(); break;
    default: break;
  }
}

root.addEventListener('click', (event) => {
  const stop = event.target.closest('[data-stop]');
  const el = event.target.closest('[data-action]');
  if (!el) return;
  if (stop && el.dataset.action === 'close-modal' && event.target !== el && !event.target.closest('button')) return;
  handleAction(el.dataset.action, el);
});

root.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.classList && event.target.classList.contains('card')) {
    handleAction(event.target.dataset.action, event.target);
  }
});

document.addEventListener('keydown', (event) => {
  const run = ui.run;
  if (event.key === 'Escape') {
    if (ui.modal) { ui.modal = null; render(); }
    else if (ui.selectedCard !== null) { ui.selectedCard = null; render(); }
    return;
  }
  if (!run || ui.screen !== 'combat' || !run.combat || run.combat.over) {
    if (event.key === 'Enter' && ui.screen === 'title') startRun(ui.seedText);
    return;
  }
  const st = run.combat;
  if (event.key === ' ' || event.key === 'Enter' && ui.selectedCard === null) {
    if (event.key === ' ') { event.preventDefault(); endTurn(st, run); sfx.turn(); afterCombatAction(); }
    return;
  }
  const num = Number(event.key);
  if (num >= 1 && num <= 9) {
    const idx = num - 1;
    if (st.hand[idx] && canPlay(st, idx)) {
      if (needsTarget(st.hand[idx])) { ui.selectedCard = idx; ui.targetIndex = st.enemies.findIndex((en) => en.hp > 0); render(); }
      else { ui.selectedCard = idx; playSelected(0); }
    }
    return;
  }
  if (ui.selectedCard !== null) {
    const living = st.enemies.map((en, i) => ({ en, i })).filter(({ en }) => en.hp > 0);
    const pos = living.findIndex(({ i }) => i === ui.targetIndex);
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { ui.targetIndex = living[Math.min(living.length - 1, pos + 1)].i; render(); }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { ui.targetIndex = living[Math.max(0, pos - 1)].i; render(); }
    if (event.key === 'Enter') playSelected(ui.targetIndex);
  }
});

function positionFloaters() {
  const st = ui.run && ui.run.combat;
  if (!st) return;
  const layer = root.querySelector('.floaters');
  if (!layer) return;
  const field = root.querySelector('.combat-main');
  const fieldRect = field ? field.getBoundingClientRect() : { left: 0, top: 0 };
  layer.querySelectorAll('.floater').forEach((el, i) => {
    const f = st.floaters[i];
    if (!f) return;
    let anchor = null;
    if (f.side === 'player') anchor = root.querySelector('.player-art');
    else anchor = root.querySelectorAll('.enemy')[f.index];
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      el.style.left = `${r.left - fieldRect.left + r.width / 2 - 30 + (i % 3) * 14}px`;
      el.style.top = `${r.top - fieldRect.top + 6 - (i % 2) * 18}px`;
    }
  });
  if (st.floaters.length) {
    const mine = st.floaters;
    setTimeout(() => {
      if (st.floaters === mine) { st.floaters = []; layer.innerHTML = ''; }
    }, 1400);
  }
}

function render() {
  let html = '';
  const run = ui.run;
  if (!run || ui.screen === 'title') html = titleHTML(ui);
  else if (ui.screen === 'map') html = mapHTML(run, ui);
  else if (ui.screen === 'combat') html = combatHTML(run, ui);
  else if (ui.screen === 'reward') html = rewardHTML(run, ui);
  else if (ui.screen === 'rest') html = restHTML(run, ui);
  else if (ui.screen === 'shop') html = shopHTML(run, ui);
  else if (ui.screen === 'event') html = eventHTML(run, ui);
  else if (ui.screen === 'victory' || ui.screen === 'defeat') html = endHTML(run, ui);
  if (ui.modal === 'deck' && run) html += deckModalHTML(run);
  if (ui.modal === 'help') html += helpModalHTML();
  root.innerHTML = html;
  const flood = run && run.combat ? run.combat.flood : run ? run.carriedFlood : 2;
  document.documentElement.style.setProperty('--water-level', `${Math.min(46, 6 + flood * 3.4)}%`);
  requestAnimationFrame(positionFloaters);
}

// ---- screenshot staging -------------------------------------------------
// Each scene is built by playing the game's own systems to a real state.

function stageCombat(seed, boss) {
  startRun(String(seed));
  const run = ui.run;
  run.act = boss ? 3 : 1;
  run.floor = boss ? 21 : 3;
  run.hp = boss ? 52 : 58;
  run.maxHp = boss ? 90 : 80;
  run.gold = boss ? 132 : 64;
  run.deck.push(makeInstance('surge_strike'), makeInstance('whirlpool'), makeInstance('sluice', true), makeInstance('muscle_tide'), makeInstance('foam_shield'), makeInstance('anchor_drop'), makeInstance('venom_tide'));
  gainRelic(run, 'brass_compass');
  gainRelic(run, 'storm_lantern');
  if (boss) gainRelic(run, 'coral_heart');
  run.carriedFlood = boss ? 8 : 6;
  // Start a real fight against a fixed pair, then play one real card so the
  // scene shows a fight already in motion: block up, water rising, a Tide
  // card selected with its discount showing.
  run.combat = startCombat(run, boss ? ['drowned_god', 'lantern_eel'] : ['mud_crab', 'lantern_eel']);
  run.combatKind = boss ? 'boss' : 'fight';
  run.screen = 'combat';
  const st = run.combat;
  st.hand = (boss
    ? ['tidal_crush', 'sluice', 'whirlpool', 'foam_shield', 'strike']
    : ['surge_strike', 'tide_jab', 'whirlpool', 'foam_shield', 'strike']
  ).map((id) => makeInstance(id, id === 'sluice'));
  st.player.energy = 3;
  const guardIdx = st.hand.findIndex((inst) => inst.id === 'foam_shield');
  playCard(st, guardIdx, 0, run); // +Block, draw, Flood 6->7 (or 8->9 at the boss)
  st.floaters = [];
  ui.screen = 'combat';
  ui.selectedCard = st.hand.findIndex((inst, j) => canPlay(st, j) && needsTarget(inst));
  if (ui.selectedCard < 0) ui.selectedCard = null;
  ui.targetIndex = st.enemies.findIndex((en) => en.hp > 0);
  render();
}

function stageMap(seed) {
  startRun(String(seed));
  const run = ui.run;
  run.floor = 2;
  run.gold = 87;
  run.hp = 61;
  const first = reachable(run)[0];
  first.visited = true;
  run.currentNodeId = first.id;
  run.carriedFlood = 3;
  ui.reachable = reachable(run);
  ui.screen = 'map';
  render();
}

function stageReward(seed) {
  startRun(String(seed));
  const run = ui.run;
  run.floor = 6;
  run.hp = 44;
  run.gold = 96;
  run.carriedFlood = 4;
  run.pendingReward = {
    gold: 38,
    cards: [makeInstance('anchor_drop'), makeInstance('perpetual_tide'), makeInstance('tidal_crush', true)],
    relic: 'floodgate_key',
  };
  run.screen = 'reward';
  ui.screen = 'reward';
  render();
}

const shot = params.get('shot');
if (shot) {
  ui.staged = true;
  const seed = parseSeed(params.get('seed') || '7');
  if (shot === 'combat') stageCombat(seed, false);
  else if (shot === 'boss') stageCombat(seed, true);
  else if (shot === 'map') stageMap(seed);
  else if (shot === 'reward') stageReward(seed);
  else render();
} else {
  render();
}
