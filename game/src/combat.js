// combat.js — the Flood engine. Pure logic with no DOM: the browser UI and
// the headless balance bot drive the same functions. The governing rule is
// that every card played raises the Flood by 1, and four Flood zones rewrite
// combat: Dry 0-2, Rising 3-5 (Tide cards cost 1 less), Flooded 6-8
// (enemies gain no Block, land foes drown for 3), Drowned 9+ (land foes
// drown, aquatic foes gain Strength, your Block gains are halved).

import { ENEMY_BY_ID } from './enemies.js';
import { baseCost, cardDef, effectiveFx } from './cards.js';

export const FLOOD_ZONES = [
  { name: 'Dry', min: 0, max: 2, note: 'The deck is calm.' },
  { name: 'Rising', min: 3, max: 5, note: 'Tide cards cost 1 less.' },
  { name: 'Flooded', min: 6, max: 8, note: 'Enemies gain no Block. Land foes drown for 3.' },
  { name: 'Drowned', min: 9, max: 99, note: 'Aquatic foes gain Strength. Your Block is halved.' },
];

export function floodZone(flood) {
  return FLOOD_ZONES.find((z) => flood >= z.min && flood <= z.max);
}

export function carriedFlood(flood, relics) {
  let carry = Math.floor(flood / 2);
  if (relics && relics.includes('sluicekey')) carry = Math.max(0, carry - 2);
  return carry;
}

function freshEnemy(rng, id) {
  const def = ENEMY_BY_ID[id];
  const hp = rng.int(def.hp[0], def.hp[1]);
  return {
    id, name: def.name, kind: def.kind, aquatic: def.aquatic,
    hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, poison: 0,
    moveIdx: 0, intent: null, enraged: false, summoned: false, alive: true,
  };
}

export function createCombat({ rng, deck, playerHp, playerMaxHp, relics, enemyIds, startFlood }) {
  const state = {
    rng,
    turn: 0,
    flood: (startFlood || 0) + (relics.includes('tidechart') ? 2 : 0),
    energy: 0,
    maxEnergy: 3 + (relics.includes('dynamoeel') ? 1 : 0),
    drawPile: rng.shuffle(deck.map((c) => ({ ...c }))),
    hand: [],
    discard: [],
    exhaustPile: [],
    player: {
      hp: playerHp, maxHp: playerMaxHp, block: 0,
      str: 0, dex: relics.includes('kelpcloak') ? 1 : 0, weak: 0, vuln: 0, poison: 0,
      thorns: relics.includes('ironanchor') ? 2 : 0,
      retain: false, drawTurn: 0, energyTurn: 0, firstAttackUsed: false,
    },
    relics: relics.slice(),
    enemies: enemyIds.map((id) => freshEnemy(rng, id)),
    log: [],
    over: false,
    victory: false,
    cardsPlayed: 0,
    damageDealt: 0,
  };
  for (const enemy of state.enemies) chooseIntent(state, enemy);
  startPlayerTurn(state);
  return state;
}

function chooseIntent(state, enemy) {
  const def = ENEMY_BY_ID[enemy.id];
  if (def.kind === 'boss' && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.moveIdx = 0;
    state.log.push(`${enemy.name} is enraged by the rising water!`);
  }
  const moves = enemy.enraged && def.enrageMoves ? def.enrageMoves : def.moves;
  let move = moves[enemy.moveIdx % moves.length];
  if (move.t === 'summon' && (enemy.summoned || livingEnemies(state).length >= 3)) {
    move = { t: 'atk', dmg: 8 };
  }
  enemy.intent = move;
  enemy.moveIdx += 1;
}

export function livingEnemies(state) {
  return state.enemies.filter((e) => e.alive);
}

export function effectiveCost(state, instance) {
  const cost = baseCost(instance);
  if (cost < 0) return -1;
  const zone = floodZone(state.flood);
  if (cardDef(instance).tide && zone.name === 'Rising') return Math.max(0, cost - 1);
  return cost;
}

export function canPlay(state, instance) {
  if (state.over) return false;
  const cost = effectiveCost(state, instance);
  return cost >= 0 && cost <= state.energy;
}

function drawCards(state, count) {
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= 10) return;
    if (!state.drawPile.length) {
      if (!state.discard.length) return;
      state.drawPile = state.rng.shuffle(state.discard);
      state.discard = [];
    }
    state.hand.push(state.drawPile.pop());
  }
}

export function incomingDamage(state) {
  let total = 0;
  for (const enemy of livingEnemies(state)) {
    const move = enemy.intent;
    if (!move || move.t !== 'atk') continue;
    let per = move.dmg + enemy.str;
    if (enemy.weak > 0) per = Math.floor(per * 0.75);
    if (state.player.vuln > 0) per = Math.floor(per * 1.5);
    total += per * (move.hits || 1);
  }
  return total;
}

function dealDamageToEnemy(state, enemy, raw, events) {
  let dmg = Math.max(0, raw);
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  state.damageDealt += dealt;
  events.push({ kind: 'hit', target: enemy, amount: dealt, blocked });
  if (enemy.hp <= 0 && enemy.alive) {
    enemy.alive = false;
    enemy.hp = 0;
    events.push({ kind: 'kill', target: enemy });
    state.log.push(`${enemy.name} sinks.`);
  }
  return dealt;
}

function dealDamageToPlayer(state, raw, source, events) {
  let dmg = Math.max(0, raw);
  if (state.player.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(state.player.block, dmg);
  state.player.block -= blocked;
  const dealt = dmg - blocked;
  state.player.hp -= dealt;
  events.push({ kind: 'playerHit', amount: dealt, blocked, source });
  if (source && state.player.thorns > 0 && dealt >= 0 && raw > 0) {
    dealDamageToEnemy(state, source, state.player.thorns, events);
  }
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.over = true;
    state.victory = false;
  }
  return dealt;
}

function gainPlayerBlock(state, amount) {
  let gain = amount + state.player.dex;
  if (state.flood >= 9) gain = Math.floor(gain / 2);
  state.player.block += Math.max(0, gain);
  return Math.max(0, gain);
}

function gainEnemyBlock(state, enemy, amount) {
  if (state.flood >= 6) return 0;
  enemy.block += amount;
  return amount;
}

function checkCombatEnd(state) {
  if (state.over) return;
  if (livingEnemies(state).length === 0) {
    state.over = true;
    state.victory = true;
  }
}

export function startPlayerTurn(state) {
  state.turn += 1;
  const p = state.player;
  if (p.poison > 0) {
    p.hp -= p.poison;
    state.log.push(`Poison bites for ${p.poison}.`);
    p.poison = Math.max(0, p.poison - 1);
    if (p.hp <= 0) { p.hp = 0; state.over = true; state.victory = false; return; }
  }
  if (!p.retain) p.block = 0;
  if (state.turn === 1 && state.relics.includes('glassbuoy')) p.block += 8;
  state.energy = state.maxEnergy + p.energyTurn;
  const drawCount = 5 + p.drawTurn + (state.relics.includes('saltlens') ? 1 : 0)
    + (state.turn === 1 && state.relics.includes('barnaclecharm') ? 2 : 0);
  drawCards(state, drawCount);
  state.log.push(`Turn ${state.turn}. Flood ${state.flood} (${floodZone(state.flood).name}).`);
}

function attackDamage(state, instance, fx, target) {
  let dmg = (fx.dmg || 0) + state.player.str;
  if (fx.dmgFromBlock) dmg += state.player.block;
  if (fx.floodDmg) dmg += fx.floodDmg * state.flood;
  if (fx.floodBonus && state.flood >= 6) dmg += fx.floodBonus;
  if (fx.vulnBonus && target && target.vuln > 0) dmg += fx.vulnBonus;
  if (state.relics.includes('stormconch')) dmg += Math.floor(state.flood / 3);
  if (state.relics.includes('firstharpoon') && !state.player.firstAttackUsed) dmg += 6;
  if (state.player.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

export function playCard(state, handIndex, targetIndex) {
  const events = [];
  if (state.over) return events;
  const instance = state.hand[handIndex];
  if (!instance || !canPlay(state, instance)) return events;
  const def = cardDef(instance);
  const fx = effectiveFx(instance);
  state.energy -= effectiveCost(state, instance);
  state.hand.splice(handIndex, 1);
  state.cardsPlayed += 1;
  // The governing rule: every card played raises the Flood by 1.
  state.flood += 1;
  events.push({ kind: 'flood', flood: state.flood });
  state.log.push(`Played ${def.name}${instance.upgraded ? '+' : ''}. Flood ${state.flood}.`);

  const living = livingEnemies(state);
  const target = targetIndex !== undefined && targetIndex !== null ? state.enemies[targetIndex] : living[0];

  if (def.type === 'attack') {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      const nowLiving = livingEnemies(state);
      if (!nowLiving.length) break;
      if (def.target === 'all') {
        for (const enemy of nowLiving) dealDamageToEnemy(state, enemy, attackDamage(state, instance, fx, enemy), events);
      } else if (def.target === 'random') {
        const enemy = state.rng.pick(nowLiving);
        dealDamageToEnemy(state, enemy, attackDamage(state, instance, fx, enemy), events);
      } else if (target && target.alive) {
        dealDamageToEnemy(state, target, attackDamage(state, instance, fx, target), events);
      }
    }
    state.player.firstAttackUsed = true;
  }

  const applyTo = (enemy) => {
    if (!enemy || !enemy.alive) return;
    if (fx.weak) enemy.weak += fx.weak;
    if (fx.vuln) enemy.vuln += fx.vuln;
    if (fx.poison) enemy.poison += fx.poison;
  };
  if (def.target === 'all') livingEnemies(state).forEach(applyTo);
  else applyTo(target);

  if (fx.block) gainPlayerBlock(state, fx.block);
  if (fx.str) state.player.str += fx.str;
  if (fx.dex) state.player.dex += fx.dex;
  if (fx.thorns) state.player.thorns += fx.thorns;
  if (fx.retain) state.player.retain = true;
  if (fx.drawTurn) state.player.drawTurn += fx.drawTurn;
  if (fx.energyTurn) state.player.energyTurn += fx.energyTurn;
  if (fx.energy) state.energy += fx.energy;
  if (fx.heal) state.player.hp = Math.min(state.player.maxHp, state.player.hp + fx.heal);
  if (fx.selfDmg) state.player.hp -= fx.selfDmg;
  if (fx.drain) state.flood = Math.max(0, state.flood - fx.drain);
  if (fx.floodAdd) state.flood += fx.floodAdd;
  if (fx.draw) drawCards(state, fx.draw);

  if (def.type === 'power' || def.exhaust) state.exhaustPile.push(instance);
  else state.discard.push(instance);

  if (state.player.hp <= 0) { state.player.hp = 0; state.over = true; state.victory = false; }
  checkCombatEnd(state);
  return events;
}

function executeEnemyMove(state, enemy, events) {
  const move = enemy.intent;
  if (!move || !enemy.alive) return;
  switch (move.t) {
    case 'atk': {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        if (state.over) return;
        let per = move.dmg + enemy.str;
        if (enemy.weak > 0) per = Math.floor(per * 0.75);
        dealDamageToPlayer(state, per, enemy, events);
        if (!enemy.alive) return;
      }
      if (move.vuln) state.player.vuln += move.vuln;
      if (move.poison) state.player.poison += move.poison;
      break;
    }
    case 'def': gainEnemyBlock(state, enemy, move.block); break;
    case 'buff': enemy.str += move.str; break;
    case 'poison': state.player.poison += move.n; break;
    case 'debuff': if (move.weak) state.player.weak += move.weak; break;
    case 'flood': state.flood += move.n; state.log.push(`${enemy.name} calls the water higher. Flood ${state.flood}.`); break;
    case 'steal': {
      const stolen = state.player.block;
      state.player.block = 0;
      gainEnemyBlock(state, enemy, stolen);
      state.log.push(`${enemy.name} steals your Block.`);
      break;
    }
    case 'summon': {
      enemy.summoned = true;
      const summoned = freshEnemy(state.rng, move.id);
      state.enemies.push(summoned);
      chooseIntent(state, summoned);
      state.log.push(`${enemy.name} summons ${summoned.name}!`);
      break;
    }
    default: break;
  }
}

export function endTurn(state) {
  const events = [];
  if (state.over) return events;
  // Discard the hand, then the enemies act in order.
  state.discard.push(...state.hand);
  state.hand = [];

  for (const enemy of state.enemies.slice()) {
    if (state.over) break;
    if (!enemy.alive) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      events.push({ kind: 'hit', target: enemy, amount: enemy.poison, blocked: 0 });
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { enemy.alive = false; enemy.hp = 0; state.log.push(`${enemy.name} sinks.`); continue; }
    }
    if (state.flood >= 6 && !enemy.aquatic) {
      enemy.hp -= 3;
      events.push({ kind: 'drown', target: enemy, amount: 3 });
      state.log.push(`${enemy.name} drowns for 3.`);
      if (enemy.hp <= 0) { enemy.alive = false; enemy.hp = 0; state.log.push(`${enemy.name} sinks.`); continue; }
    }
    if (state.flood >= 9 && enemy.aquatic) enemy.str += 1;
    enemy.block = 0;
    executeEnemyMove(state, enemy, events);
  }

  // Statuses tick down at the end of the round.
  for (const enemy of livingEnemies(state)) {
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vuln = Math.max(0, enemy.vuln - 1);
    chooseIntent(state, enemy);
  }
  state.player.weak = Math.max(0, state.player.weak - 1);
  state.player.vuln = Math.max(0, state.player.vuln - 1);

  checkCombatEnd(state);
  if (!state.over) startPlayerTurn(state);
  return events;
}

export function combatSummary(state) {
  return {
    victory: state.victory,
    playerHp: state.player.hp,
    flood: state.flood,
    carry: carriedFlood(state.flood, state.relics),
    turns: state.turn,
    cardsPlayed: state.cardsPlayed,
    damageDealt: state.damageDealt,
  };
}

