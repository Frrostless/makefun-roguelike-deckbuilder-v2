// run.js — run state: acts, maps, rewards, rest sites, shops, shrine
// events and relics. A run ends when the Act III boss sinks (victory) or the
// player's HP reaches 0 (defeat). Half the Flood of each fight carries on.

import { Rng } from './rng.js';
import { starterDeck, makeInstance, rewardChoices, CARD_BY_ID, CARD_PRICES } from './cards.js';
import { generateMap, nodeById, availableNodes } from './mapgen.js';
import { encounterFor } from './enemies.js';
import { startCombat, carriedFloodAfter } from './combat.js';

export const RELICS = {
  brass_compass: { name: 'Brass Compass', text: 'Draw 1 extra card on the first turn of each fight.' },
  floodgate_key: { name: 'Floodgate Key', text: 'Only a quarter of the Flood carries into the next room.' },
  brine_charm: { name: 'Brine Charm', text: 'Your attacks deal +1 damage while the Flood is Rising or higher.' },
  divers_bell: { name: "Diver's Bell", text: '+10 Max HP. Heal 10 HP when picked up.' },
  golden_anchor: { name: 'Golden Anchor', text: 'Gain 25% more gold.' },
  storm_lantern: { name: 'Storm Lantern', text: 'Your first attack each fight deals +6 extra damage.' },
  coral_heart: { name: 'Coral Heart', text: 'Heal 3 HP after each fight.' },
  tide_chart: { name: 'Tide Chart', text: '+1 Energy on the first turn of each fight.' },
};
export const RELIC_IDS = Object.keys(RELICS);

export function newRun(seed) {
  const rng = new Rng(seed);
  const run = {
    seed, rng,
    act: 1, floor: 0,
    hp: 80, maxHp: 80, gold: 40,
    deck: starterDeck(),
    relics: [],
    carriedFlood: 0,
    map: null, currentNodeId: null,
    screen: 'map',
    combat: null,
    pendingReward: null,
    shop: null,
    event: null,
    stats: { fights: 0, elites: 0, cardsPlayed: 0, turns: 0 },
    over: false, victory: false,
  };
  run.map = generateMap(rng, 1);
  return run;
}

export function enterNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node) return;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor += 1;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    run.combat = startCombat(run, encounterFor(run.rng, run.act, node.type, run.floor));
    run.combatKind = node.type;
    run.screen = 'combat';
    run.stats.fights += 1;
    if (node.type === 'elite') run.stats.elites += 1;
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    run.shop = makeShop(run);
    run.screen = 'shop';
  } else if (node.type === 'event') {
    run.event = makeEvent(run);
    run.screen = 'event';
  }
}

export function finishCombat(run) {
  const combat = run.combat;
  run.hp = Math.max(0, combat.player.hp);
  run.carriedFlood = carriedFloodAfter(combat, run);
  run.stats.turns += combat.turn;
  if (!combat.victory) {
    run.over = true;
    run.victory = false;
    run.screen = 'defeat';
    return;
  }
  if (run.relics.includes('coral_heart')) run.hp = Math.min(run.maxHp, run.hp + 3);
  const kind = run.combatKind;
  if (kind === 'boss') {
    if (run.act >= 3) {
      run.over = true;
      run.victory = true;
      run.screen = 'victory';
      return;
    }
    run.act += 1;
    run.map = generateMap(run.rng, run.act);
    run.currentNodeId = null;
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.4));
    run.screen = 'map';
    run.combat = null;
    return;
  }
  let gold = kind === 'elite' ? run.rng.int(30, 46) : run.rng.int(12, 25);
  if (run.relics.includes('golden_anchor')) gold = Math.floor(gold * 1.25);
  run.gold += gold;
  const reward = { gold, cards: rewardChoices(run.rng, run.act), relic: null };
  if (kind === 'elite') reward.relic = randomRelic(run);
  run.pendingReward = reward;
  run.screen = 'reward';
}

export function randomRelic(run) {
  const pool = RELIC_IDS.filter((id) => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function gainRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === 'divers_bell') {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
}

export function takeRewardCard(run, index) {
  const reward = run.pendingReward;
  if (!reward) return;
  if (index >= 0 && reward.cards[index]) run.deck.push(reward.cards[index]);
  else run.gold += 6; // salvage for skipping
  if (reward.relic) gainRelic(run, reward.relic);
  run.pendingReward = null;
  run.combat = null;
  run.screen = 'map';
}

export function restHeal(run) {
  run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
  run.screen = 'map';
}

export function restUpgrade(run, uid) {
  const inst = run.deck.find((card) => card.uid === uid);
  if (inst && !inst.upgraded && CARD_BY_ID[inst.id].up) inst.upgraded = true;
  run.screen = 'map';
}

function makeShop(run) {
  const cards = rewardChoices(run.rng, run.act, 3).map((inst) => ({
    inst,
    price: CARD_PRICES[CARD_BY_ID[inst.id].rarity] || 50,
    sold: false,
  }));
  return {
    cards,
    relic: randomRelic(run),
    relicPrice: 140,
    relicSold: false,
    removePrice: 60,
    removed: false,
    healPrice: 30,
    healAmount: 15,
    healed: false,
  };
}

export function shopBuyCard(run, index) {
  const item = run.shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(item.inst);
  return true;
}

export function shopBuyRelic(run) {
  const shop = run.shop;
  if (!shop.relic || shop.relicSold || run.gold < shop.relicPrice) return false;
  run.gold -= shop.relicPrice;
  shop.relicSold = true;
  gainRelic(run, shop.relic);
  return true;
}

export function shopRemoveCard(run, uid) {
  const shop = run.shop;
  if (shop.removed || run.gold < shop.removePrice) return false;
  const idx = run.deck.findIndex((card) => card.uid === uid);
  if (idx < 0) return false;
  run.gold -= shop.removePrice;
  shop.removed = true;
  run.deck.splice(idx, 1);
  return true;
}

export function shopHeal(run) {
  const shop = run.shop;
  if (shop.healed || run.gold < shop.healPrice) return false;
  run.gold -= shop.healPrice;
  shop.healed = true;
  run.hp = Math.min(run.maxHp, run.hp + shop.healAmount);
  return true;
}

export function leaveShop(run) {
  run.shop = null;
  run.screen = 'map';
}

const EVENTS = [
  {
    id: 'drowned_shrine',
    title: 'The Drowned Shrine',
    text: 'A shrine stands knee-deep in black water. Something glints below the surface, and the water is very cold.',
    choices: [
      { label: 'Reach in (lose 8 HP, gain a relic)', apply(run) { run.hp = Math.max(1, run.hp - 8); gainRelic(run, randomRelic(run)); return 'Your fingers close on something old and heavy. It is yours now.'; } },
      { label: 'Leave an offering (pay 25 gold, heal 12)', apply(run) { if (run.gold < 25) return 'You have nothing to offer. The shrine keeps its silence.'; run.gold -= 25; run.hp = Math.min(run.maxHp, run.hp + 12); return 'Warmth spreads up your arm. The water stills.'; } },
      { label: 'Walk away', apply() { return 'The glinting thing stays where it is.'; } },
    ],
  },
  {
    id: 'sunken_cache',
    title: 'Sunken Cache',
    text: 'A watertight chest bobs against the rocks, chained shut. The chain is rusted through.',
    choices: [
      { label: 'Pry it open (gain 45 gold, take a Waterlogged curse)', apply(run) { run.gold += 45; run.deck.push(makeInstance('waterlogged')); return 'Gold spills out — and a sodden weight settles into your pack.'; } },
      { label: 'Take only the top layer (gain 18 gold)', apply(run) { run.gold += 18; return 'A modest haul, dry and safe.'; } },
    ],
  },
  {
    id: 'tide_smith',
    title: 'The Tide-Smith',
    text: 'An old smith works a forge that burns blue under the waves. "I can temper one of your cards," she says. "The sea takes its fee in silt."',
    choices: [
      { label: 'Temper a card (upgrade a random card, take a Silt curse)', apply(run) { const pool = run.deck.filter((card) => !card.upgraded && CARD_BY_ID[card.id].up); if (pool.length) run.rng.pick(pool).upgraded = true; run.deck.push(makeInstance('silt')); return 'Steel sings. Your pack feels heavier, and dirtier.'; } },
      { label: 'Ask for a blessing (heal 8)', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 8); return 'She taps your shoulder with a wet hammer. You feel mended.'; } },
    ],
  },
  {
    id: 'still_pool',
    title: 'The Still Pool',
    text: 'For once, the water here is perfectly still. Your reflection looks back a half-second too late.',
    choices: [
      { label: 'Drink deep (heal to full, -5 Max HP)', apply(run) { run.maxHp = Math.max(20, run.maxHp - 5); run.hp = run.maxHp; return 'You surface gasping, whole — but something of you stayed below.'; } },
      { label: 'Study the reflection (gain a random rare card)', apply(run) { const rares = rewardChoices(run.rng, 3, 6).filter((inst) => CARD_BY_ID[inst.id].rarity === 'rare'); run.deck.push(rares[0] || makeInstance('anchor_drop')); return 'Your reflection hands you a technique you never learned. Now you know it.'; } },
      { label: 'Move on', apply() { return 'The reflection watches you go.'; } },
    ],
  },
];

function makeEvent(run) {
  const def = run.rng.pick(EVENTS);
  return { def, resolvedText: null };
}

export function resolveEvent(run, choiceIndex) {
  const ev = run.event;
  if (!ev || ev.resolvedText) return;
  ev.resolvedText = ev.def.choices[choiceIndex].apply(run);
  if (run.hp <= 0) { run.over = true; run.victory = false; run.screen = 'defeat'; }
}

export function leaveEvent(run) {
  run.event = null;
  if (!run.over) run.screen = 'map';
}

export function reachable(run) {
  return availableNodes(run.map, run.currentNodeId);
}
