// combat.js — TIDEBOUND combat engine (pure logic, no DOM).
// The governing rule lives here: playing a card raises the Flood by 1, and
// the Flood zone rewrites the fight —
//   Dry 0-2:     nothing special
//   Rising 3-5:  Tide cards cost 1 less
//   Flooded 6-8: enemies gain no Block; non-aquatic foes drown for 3
//   Drowned 9+:  non-aquatic foes drown for 3, aquatic foes gain Strength,
//                and your Block gains are halved
// Half the Flood you end a fight with (rounded down) stands in the next room.

import { cardDef, cardName } from './cards.js';
import { ENEMY_BY_ID, intentLabel } from './enemies.js';

export const ZONES = [
  { name: 'Dry', min: 0, max: 2, note: 'The water is low. Nothing stirs.' },
  { name: 'Rising', min: 3, max: 5, note: 'Tide cards cost 1 less.' },
  { name: 'Flooded', min: 6, max: 8, note: 'Enemies gain no Block. Land foes drown for 3.' },
  { name: 'Drowned', min: 9, max: 99, note: 'Land foes drown for 3. Aquatic foes grow stronger. Your Block is halved.' },
];

export function zoneOf(flood) {
  return ZONES.find((z) => flood >= z.min && flood <= z.max) || ZONES[3];
}

export function effectiveCost(inst, state) {
  const def = cardDef(inst);
  let cost = def.cost;
  if (def.tide && state.flood >= 3) cost -= 1;
  return Math.max(0, cost);
}

function makeEnemy(id, rng, act) {
  const base = ENEMY_BY_ID[id];
  const hp = rng.int(base.hpMin, base.hpMax) + (act - 1) * 3;
  return {
    id, name: base.name, shape: base.shape, hue: base.hue,
    aquatic: base.aquatic, elite: base.elite, boss: base.boss,
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, poison: 0,
    moveIndex: rng.int(0, base.moves.length - 1), intent: null, enraged: false,
  };
}

export function startCombat(run, enemyIds) {
  const rng = run.rng;
  const state = {
    rng,
    act: run.act,
    flood: run.carriedFlood || 0,
    turn: 0,
    over: false,
    victory: false,
    player: {
      hp: run.hp, maxHp: run.maxHp, block: 0,
      strength: 0, dex: 0, weak: 0, vuln: 0, poison: 0,
      energy: 0, energyMax: 3,
      powers: { thorns: 0, drawPower: 0, energyPower: 0, floodSkin: 0, retainBlock: false },
    },
    enemies: enemyIds.map((id) => makeEnemy(id, rng, run.act)),
    drawPile: rng.shuffle(run.deck.map((inst) => ({ ...inst }))),
    hand: [], discardPile: [], exhaustPile: [],
    log: [], floaters: [], firstAttackDone: false,
  };
  // Relic hooks that shape the opening.
  if (run.relics.includes('tide_chart')) state.player.energyMax += 0; // energy handled per-turn below
  for (const en of state.enemies) rollIntent(state, en);
  log(state, `The water stands at Flood ${state.flood} (${zoneOf(state.flood).name}).`);
  beginPlayerTurn(state, run);
  return state;
}

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

function floater(state, side, index, text, cls) {
  state.floaters.push({ side, index, text, cls });
}

function rollIntent(state, en) {
  const base = ENEMY_BY_ID[en.id];
  en.intent = base.moves[en.moveIndex % base.moves.length];
  en.moveIndex += 1;
}

function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) return;
      state.drawPile = state.rng.shuffle(state.discardPile);
      state.discardPile = [];
      log(state, 'Discard reshuffled into the deck.');
    }
    if (state.hand.length >= 10) return;
    state.hand.push(state.drawPile.pop());
  }
}

function beginPlayerTurn(state, run) {
  state.turn += 1;
  const p = state.player;
  if (!p.powers.retainBlock) p.block = 0;
  p.energy = p.energyMax + p.powers.energyPower + (state.turn === 1 && run && run.relics.includes('tide_chart') ? 1 : 0);
  if (p.powers.floodSkin > 0) {
    const zoneIdx = ZONES.indexOf(zoneOf(state.flood));
    if (zoneIdx > 0) gainBlock(state, p.powers.floodSkin * zoneIdx, 'Flood Skin');
  }
  let draw = 5 + p.powers.drawPower + (state.turn === 1 && run && run.relics.includes('brass_compass') ? 1 : 0);
  drawCards(state, draw);
  log(state, `Turn ${state.turn}. Flood ${state.flood} (${zoneOf(state.flood).name}).`);
}

export function gainBlock(state, n, source) {
  const p = state.player;
  let amount = n + p.dex;
  if (state.flood >= 9) amount = Math.floor(amount / 2);
  p.block += amount;
  floater(state, 'player', 0, `+${amount} Block`, 'block');
  if (source) log(state, `${source}: +${amount} Block.`);
}

function enemyGainBlock(state, en, n) {
  if (state.flood >= 6) {
    log(state, `${en.name} tries to brace, but the flood denies it Block.`);
    return;
  }
  en.block += n;
  floater(state, 'enemy', state.enemies.indexOf(en), `+${n} Block`, 'block');
}

function dealDamage(state, target, raw, opts = {}) {
  // target: enemy object or 'player'
  if (target === 'player') {
    const p = state.player;
    let dmg = raw;
    if (p.vuln > 0) dmg = Math.floor(dmg * 1.5);
    const blocked = Math.min(p.block, dmg);
    p.block -= blocked;
    const taken = dmg - blocked;
    p.hp -= taken;
    floater(state, 'player', 0, taken > 0 ? `-${taken}` : 'Blocked', taken > 0 ? 'hurt' : 'block');
    if (taken > 0) log(state, `You take ${taken} damage${blocked ? ` (${blocked} blocked)` : ''}.`);
    else log(state, `Your Block absorbs the blow.`);
    if (opts.attacker && p.powers.thorns > 0 && opts.attacker.hp > 0) {
      hurtEnemy(state, opts.attacker, p.powers.thorns, 'Thorns');
    }
    if (p.hp <= 0) { p.hp = 0; state.over = true; state.victory = false; }
    return taken;
  }
  const en = target;
  let dmg = raw;
  if (en.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(en.block, dmg);
  en.block -= blocked;
  const taken = dmg - blocked;
  en.hp -= taken;
  floater(state, 'enemy', state.enemies.indexOf(en), taken > 0 ? `-${taken}` : 'Blocked', taken > 0 ? 'dmg' : 'block');
  log(state, `${en.name} takes ${taken} damage${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (en.boss && !en.enraged && en.hp > 0 && en.hp <= en.maxHp / 2) {
    en.enraged = true;
    en.strength += 2;
    log(state, `${en.name} stirs in its sleep. Strength +2.`);
    floater(state, 'enemy', state.enemies.indexOf(en), 'ENRAGED', 'buff');
  }
  if (en.hp <= 0) {
    en.hp = 0;
    log(state, `${en.name} sinks.`);
  }
  return taken;
}

function hurtEnemy(state, en, n, source) {
  en.hp -= n;
  floater(state, 'enemy', state.enemies.indexOf(en), `-${n}`, 'dmg');
  log(state, `${en.name} takes ${n} ${source} damage.`);
  if (en.hp <= 0) { en.hp = 0; log(state, `${en.name} sinks.`); }
}

function livingEnemies(state) {
  return state.enemies.filter((en) => en.hp > 0);
}

function checkVictory(state) {
  if (livingEnemies(state).length === 0) {
    state.over = true;
    state.victory = true;
  }
}

function attackBonus(state, run) {
  // Brine Charm: +1 attack damage while the Flood is Rising or higher.
  return state.player.strength + (run && run.relics.includes('brine_charm') && state.flood >= 3 ? 1 : 0);
}

function applyFx(state, fx, inst, target, run) {
  const p = state.player;
  const targets = target === 'all' ? livingEnemies(state)
    : target === 'random' ? [state.rng.pick(livingEnemies(state))]
    : target && target !== 'self' && target !== 'none' ? [target]
    : [];
  switch (fx.k) {
    case 'damage': {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits; h++) {
        const pool = target === 'random' ? livingEnemies(state) : targets;
        if (!pool.length) break;
        const t = target === 'random' ? state.rng.pick(pool) : pool[0];
        if (target === 'all') { for (const en of livingEnemies(state)) dealDamage(state, en, fx.n + attackBonus(state, run)); }
        else dealDamage(state, t, fx.n + attackBonus(state, run));
        if (!state.firstAttackDone && run && run.relics.includes('storm_lantern')) {
          state.firstAttackDone = true;
          if (t && t.hp > 0) hurtEnemy(state, t, 6, 'Storm Lantern');
        } else state.firstAttackDone = true;
      }
      break;
    }
    case 'surge': {
      const dmg = fx.base + fx.per * state.flood + attackBonus(state, run);
      for (const en of targets) dealDamage(state, en, dmg);
      state.firstAttackDone = true;
      break;
    }
    case 'blockDamage': {
      const dmg = Math.max(4, p.block + fx.bonus) + attackBonus(state, run);
      for (const en of targets) dealDamage(state, en, dmg);
      state.firstAttackDone = true;
      break;
    }
    case 'vulnBonus': {
      for (const en of targets) if (en.vuln > 0 && en.hp > 0) hurtEnemy(state, en, fx.n, 'Harpoon');
      break;
    }
    case 'block': gainBlock(state, fx.n); break;
    case 'draw': drawCards(state, fx.n); break;
    case 'energy': p.energy += fx.n; floater(state, 'player', 0, `+${fx.n} Energy`, 'energy'); break;
    case 'drain': {
      const before = state.flood;
      state.flood = Math.max(0, state.flood - fx.n);
      if (state.flood !== before) log(state, `The water ebbs: Flood ${before} -> ${state.flood}.`);
      break;
    }
    case 'heal': {
      const healed = Math.min(fx.n, p.maxHp - p.hp);
      p.hp += healed;
      floater(state, 'player', 0, `+${healed} HP`, 'heal');
      break;
    }
    case 'selfDamage': dealDamage(state, 'player', fx.n); break;
    case 'weak': for (const en of targets) { en.weak += fx.n; floater(state, 'enemy', state.enemies.indexOf(en), `Weak ${fx.n}`, 'debuff'); } break;
    case 'vuln': for (const en of targets) { en.vuln += fx.n; floater(state, 'enemy', state.enemies.indexOf(en), `Vuln ${fx.n}`, 'debuff'); } break;
    case 'poison': for (const en of targets) { en.poison += fx.n; floater(state, 'enemy', state.enemies.indexOf(en), `Poison ${fx.n}`, 'poison'); } break;
    case 'strength': p.strength += fx.n; floater(state, 'player', 0, `Str +${fx.n}`, 'buff'); break;
    case 'dex': p.dex += fx.n; floater(state, 'player', 0, `Dex +${fx.n}`, 'buff'); break;
    case 'thorns': p.powers.thorns += fx.n; break;
    case 'drawPower': p.powers.drawPower += fx.n; break;
    case 'energyPower': p.powers.energyPower += fx.n; break;
    case 'floodSkin': p.powers.floodSkin += fx.n; break;
    case 'retainBlock': p.powers.retainBlock = true; break;
    default: break;
  }
}

export function canPlay(state, handIndex) {
  const inst = state.hand[handIndex];
  if (!inst || state.over) return false;
  const def = cardDef(inst);
  if (def.curse) return false;
  return effectiveCost(inst, state) <= state.player.energy;
}

export function needsTarget(inst) {
  return cardDef(inst).target === 'enemy';
}

export function playCard(state, handIndex, targetIndex, run) {
  const inst = state.hand[handIndex];
  if (!inst || !canPlay(state, handIndex)) return false;
  const def = cardDef(inst);
  const cost = effectiveCost(inst, state);
  state.player.energy -= cost;
  state.hand.splice(handIndex, 1);
  // The governing rule: every card played raises the Flood by 1.
  state.flood += 1;
  log(state, `You play ${cardName(inst)}. Flood rises to ${state.flood} (${zoneOf(state.flood).name}).`);
  let target = def.target;
  if (def.target === 'enemy') {
    const living = livingEnemies(state);
    target = state.enemies[targetIndex] && state.enemies[targetIndex].hp > 0 ? state.enemies[targetIndex] : living[0];
  }
  for (const fx of def.fx) applyFx(state, fx, inst, target, run);
  if (def.type === 'power' || def.exhaust) state.exhaustPile.push(inst);
  else state.discardPile.push(inst);
  checkVictory(state);
  return true;
}

function enemyAct(state, en, run) {
  const p = state.player;
  const move = en.intent;
  if (!move) return;
  log(state, `${en.name}: ${intentLabel(move)}.`);
  switch (move.kind) {
    case 'attack': {
      for (let h = 0; h < (move.hits || 1); h++) {
        if (state.over) break;
        let dmg = move.n + en.strength;
        if (en.weak > 0) dmg = Math.floor(dmg * 0.75);
        dealDamage(state, 'player', dmg, { attacker: en });
      }
      break;
    }
    case 'defend': enemyGainBlock(state, en, move.n); break;
    case 'strength': en.strength += move.n; floater(state, 'enemy', state.enemies.indexOf(en), `Str +${move.n}`, 'buff'); break;
    case 'weakPlayer': p.weak += move.n; floater(state, 'player', 0, `Weak ${move.n}`, 'debuff'); break;
    case 'vulnPlayer': p.vuln += move.n; floater(state, 'player', 0, `Vuln ${move.n}`, 'debuff'); break;
    case 'poisonPlayer': p.poison += move.n; floater(state, 'player', 0, `Poison ${move.n}`, 'poison'); break;
    case 'flood': state.flood += move.n; log(state, `The water surges: Flood ${state.flood}.`); break;
    case 'stealBlock': {
      const stolen = Math.min(p.block, move.n);
      p.block -= stolen;
      log(state, `${en.name} tears away ${stolen} of your Block.`);
      break;
    }
    case 'summon': {
      if (livingEnemies(state).length < 4) {
        const minion = makeEnemy(move.id, state.rng, state.act);
        state.enemies.push(minion);
        rollIntent(state, minion);
        log(state, `${en.name} calls a ${minion.name} from the water.`);
      }
      break;
    }
    default: break;
  }
}

function tickStatuses(state) {
  const p = state.player;
  if (p.poison > 0) {
    p.hp -= p.poison;
    floater(state, 'player', 0, `-${p.poison} poison`, 'poison');
    log(state, `Poison bites you for ${p.poison}.`);
    p.poison -= 1;
    if (p.hp <= 0) { p.hp = 0; state.over = true; state.victory = false; }
  }
  for (const en of livingEnemies(state)) {
    if (en.poison > 0) {
      hurtEnemy(state, en, en.poison, 'poison');
      en.poison -= 1;
    }
  }
}

export function endTurn(state, run) {
  if (state.over) return;
  // Curses bite while they sit in hand.
  for (const inst of state.hand) {
    const def = cardDef(inst);
    if (!def.curse) continue;
    for (const fx of def.fx) {
      if (fx.k === 'curseHp') { state.player.hp -= fx.n; log(state, `${cardName(inst)} drags you down: -${fx.n} HP.`); }
      if (fx.k === 'curseFlood') { state.flood += fx.n; log(state, `${cardName(inst)} silts the water: Flood ${state.flood}.`); }
    }
    if (state.player.hp <= 0) { state.player.hp = 0; state.over = true; state.victory = false; return; }
  }
  state.discardPile.push(...state.hand);
  state.hand = [];

  // The flood acts before the foes do.
  if (state.flood >= 6) {
    for (const en of livingEnemies(state)) {
      if (!en.aquatic) hurtEnemy(state, en, 3, 'drowning');
      else if (state.flood >= 9) { en.strength += 1; log(state, `${en.name} feeds on the deep water: Strength +1.`); }
    }
    checkVictory(state);
    if (state.over) return;
  }
  tickStatuses(state);
  checkVictory(state);
  if (state.over) return;

  for (const en of livingEnemies(state)) {
    enemyAct(state, en, run);
    if (state.over) return;
    checkVictory(state);
    if (state.over) return;
  }

  // Statuses fade, intents refresh, block expires.
  const p = state.player;
  if (p.weak > 0) p.weak -= 1;
  if (p.vuln > 0) p.vuln -= 1;
  for (const en of state.enemies) {
    en.block = 0;
    if (en.weak > 0) en.weak -= 1;
    if (en.vuln > 0) en.vuln -= 1;
    if (en.hp > 0) rollIntent(state, en);
  }
  beginPlayerTurn(state, run);
}

export function carriedFloodAfter(state, run) {
  const divisor = run && run.relics.includes('floodgate_key') ? 4 : 2;
  return Math.floor(state.flood / divisor);
}

export function incomingDamage(state) {
  let total = 0;
  for (const en of livingEnemies(state)) {
    if (en.intent && en.intent.kind === 'attack') {
      let dmg = en.intent.n + en.strength;
      if (en.weak > 0) dmg = Math.floor(dmg * 0.75);
      total += dmg * (en.intent.hits || 1);
    }
  }
  return total;
}
