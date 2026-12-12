// run.js — run-level state for TIDEBOUND: the deck, gold, relics, the map
// walk between rooms, and everything that happens outside combat (card
// rewards, rest ledges, the floating market, shrine events, act changes).
// Like combat.js this module is DOM-free so the balance bot can play whole
// runs through the same code the browser uses.

import { makeRng } from './rng.js';
import { CARD_BY_ID, makeCardInstance, rollRewardCards, starterDeck } from './cards.js';
import { rollEncounter } from './enemies.js';
import { createCombat, combatSummary } from './combat.js';
import { generateMap, mapNode, availableNodes } from './mapgen.js';

export const RELICS = [
  { id: 'barnaclecharm', name: 'Barnacle Charm', desc: 'Draw 2 extra cards on turn 1 of each fight.' },
  { id: 'saltlens', name: 'Salt Lens', desc: 'Draw 1 extra card each turn.' },
  { id: 'dynamoeel', name: 'Dynamo Eel', desc: 'Gain 1 extra Energy each turn.' },
  { id: 'sluicekey', name: 'Sluice Key', desc: 'Carry 2 less Flood into the next room.' },
  { id: 'gildednet', name: 'Gilded Net', desc: 'Gain 50% more gold from fights.' },
  { id: 'firstharpoon', name: 'First Harpoon', desc: 'Your first attack each fight deals 6 more damage.' },
  { id: 'brineflask', name: 'Brine Flask', desc: 'Heal 4 HP after each fight.' },
  { id: 'whaleheart', name: 'Whale Heart', desc: 'Gain 12 Max HP.' },
  { id: 'stormconch', name: 'Storm Conch', desc: 'Attacks deal 1 more damage per 3 Flood.' },
  { id: 'ironanchor', name: 'Iron Anchor', desc: 'Gain 2 Thorns at the start of each fight.' },
  { id: 'kelpcloak', name: 'Kelp Cloak', desc: 'Gain 1 Dexterity at the start of each fight.' },
  { id: 'glassbuoy', name: 'Glass Buoy', desc: 'Gain 8 Block on turn 1 of each fight.' },
  { id: 'tidechart', name: 'Tide Chart', desc: 'Begin each fight with +2 Flood.' },
  { id: 'pearlpurse', name: 'Pearl Purse', desc: 'Gain 25 gold when you take this relic.' },
  { id: 'coralheart', name: 'Coral Heart', desc: 'Gain 6 Max HP.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    act: 1,
    hp: 80,
    maxHp: 80,
    gold: 40,
    deck: starterDeck(),
    relics: [],
    map: generateMap(rng, 1),
    carryFlood: 0,
    fightsDone: 0,
    firstFight: true,
    stats: { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    screen: 'map',
    combat: null,
    combatNodeType: null,
    reward: null,
    shop: null,
    shrine: null,
    message: 'The tide is waiting. Choose a room.',
    over: false,
    victory: false,
  };
  return run;
}

export function gainRelic(run, relicId) {
  if (run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === 'whaleheart') {
    run.maxHp += 12;
    run.hp += 12;
  }
  if (relicId === 'coralheart') {
    run.maxHp += 6;
    run.hp += 6;
  }
  if (relicId === 'pearlpurse') {
    run.gold += 25;
    run.stats.goldEarned += 25;
  }
}

export function randomRelic(run) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  return pool.length ? run.rng.pick(pool).id : null;
}

export function enterNode(run, nodeId) {
  const node = mapNode(run.map, nodeId);
  if (!node) return;
  run.map.currentId = nodeId;
  node.done = true;
  run.combatNodeType = node.type;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    const enemyIds = rollEncounter(run.rng, run.act, node.type, run.firstFight);
    run.combat = createCombat({
      rng: run.rng,
      deck: run.deck,
      playerHp: run.hp,
      playerMaxHp: run.maxHp,
      relics: run.relics,
      enemyIds,
      startFlood: run.carryFlood,
    });
    run.screen = 'combat';
    run.message = run.carryFlood > 0
      ? `The last room's water followed you in: Flood starts at ${run.carryFlood}.`
      : 'The water is calm. For now.';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
    run.message = 'A dry ledge above the waterline. Rest, or hone a card.';
  } else if (node.type === 'shop') {
    run.shop = makeShop(run);
    run.screen = 'shop';
    run.message = 'The floating market bobs in the swell.';
  } else if (node.type === 'shrine') {
    run.shrine = rollShrine(run);
    run.screen = 'shrine';
    run.message = run.shrine.intro;
  }
}

export function finishCombat(run) {
  const summary = combatSummary(run.combat);
  run.hp = summary.playerHp;
  run.carryFlood = summary.carry;
  run.stats.cardsPlayed += summary.cardsPlayed;
  run.stats.damageDealt += summary.damageDealt;
  run.firstFight = false;
  if (!summary.victory) {
    run.over = true;
    run.victory = false;
    run.screen = 'gameover';
    run.message = 'The water closes over you.';
    return;
  }
  run.stats.fights += 1;
  const isElite = run.combatNodeType === 'elite';
  const isBoss = run.combatNodeType === 'boss';
  if (isElite) run.stats.elites += 1;
  let gold = isBoss ? 60 : isElite ? run.rng.int(25, 35) : run.rng.int(10, 20);
  if (run.relics.includes('gildednet')) gold = Math.floor(gold * 1.5);
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (run.relics.includes('brineflask')) run.hp = Math.min(run.maxHp, run.hp + 4);

  const reward = { gold, cards: rollRewardCards(run.rng, 3, isElite || isBoss), relic: null, isBoss };
  if (isElite) reward.relic = randomRelic(run);
  run.reward = reward;
  run.screen = 'reward';
  run.message = isBoss ? 'The boss sinks. The way down opens.' : 'Victory. Choose your spoils.';
}

export function pickReward(run, cardId) {
  if (run.reward && run.reward.relic) gainRelic(run, run.reward.relic);
  if (cardId) run.deck.push(makeCardInstance(cardId));
  else {
    run.gold += 6;
    run.stats.goldEarned += 6;
  }
  const wasBoss = run.reward && run.reward.isBoss;
  run.reward = null;
  if (wasBoss) {
    if (run.act >= 3) {
      run.over = true;
      run.victory = true;
      run.screen = 'victory';
      run.message = 'THE DROWNED GOD is silent. The tide is yours.';
      return;
    }
    run.act += 1;
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    run.map = generateMap(run.rng, run.act);
    run.carryFlood = 0;
    run.message = `Act ${run.act}. Deeper water, older things.`;
  } else {
    run.message = 'Choose the next room.';
  }
  run.screen = 'map';
}

export function restHeal(run) {
  const amount = Math.floor(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.screen = 'map';
  run.message = `You rest and recover ${amount} HP.`;
}

export function restUpgrade(run, deckIndex) {
  const instance = run.deck[deckIndex];
  if (!instance || instance.upgraded || CARD_BY_ID[instance.id].type === 'curse') return false;
  instance.upgraded = true;
  run.screen = 'map';
  run.message = `${CARD_BY_ID[instance.id].name} is honed to its sharper form.`;
  return true;
}

const CARD_PRICES = { common: 45, uncommon: 70, rare: 110 };

export function makeShop(run) {
  const cardIds = rollRewardCards(run.rng, 3, false);
  return {
    cards: cardIds.map((id) => ({
      id,
      price: Math.max(20, CARD_PRICES[CARD_BY_ID[id].rarity] + run.rng.int(-8, 8)),
      sold: false,
    })),
    relic: randomRelic(run) ? { id: randomRelic(run), price: 150, sold: false } : null,
    removePrice: 75,
    removeUsed: false,
    healPrice: 40,
    healUsed: false,
  };
}

export function shopBuyCard(run, index) {
  const item = run.shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(makeCardInstance(item.id));
  return true;
}

export function shopBuyRelic(run) {
  const item = run.shop.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  gainRelic(run, item.id);
  return true;
}

export function shopRemoveCard(run, deckIndex) {
  if (run.shop.removeUsed || run.gold < run.shop.removePrice) return false;
  if (deckIndex < 0 || deckIndex >= run.deck.length) return false;
  run.gold -= run.shop.removePrice;
  run.shop.removeUsed = true;
  run.deck.splice(deckIndex, 1);
  return true;
}

export function shopHeal(run) {
  if (run.shop.healUsed || run.gold < run.shop.healPrice) return false;
  run.gold -= run.shop.healPrice;
  run.shop.healUsed = true;
  run.hp = Math.min(run.maxHp, run.hp + 20);
  return true;
}

export function leaveShop(run) {
  run.shop = null;
  run.screen = 'map';
  run.message = 'The market drifts astern.';
}

const SHRINES = [
  {
    id: 'sunken',
    title: 'The Sunken Shrine',
    intro: 'A shrine half-drowned, its offerings still dry on the top step.',
    choices: [
      { label: 'Pray', detail: 'Heal 15 HP.', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 15); return 'Warmth returns to your limbs. +15 HP.'; } },
      { label: 'Take the offerings', detail: 'Gain 60 gold. Add a Silt curse to your deck.', apply(run) { run.gold += 60; run.deck.push(makeCardInstance('silt')); return 'The coins are heavy. So is the guilt.'; } },
    ],
  },
  {
    id: 'conch',
    title: 'The Whispering Conch',
    intro: 'A conch the size of a door hums with a voice like surf on shingle.',
    choices: [
      { label: 'Listen', detail: 'Upgrade a random card.', apply(run) { const pool = run.deck.filter((c) => !c.upgraded && CARD_BY_ID[c.id].type !== 'curse'); if (pool.length) { const c = run.rng.pick(pool); c.upgraded = true; return `The whisper sharpens your ${CARD_BY_ID[c.id].name}.`; } return 'The whisper finds nothing to sharpen.'; } },
      { label: 'Smash it', detail: 'Gain 50 gold. Lose 6 HP.', apply(run) { run.gold += 50; run.hp -= 6; return 'Pearls and splinters. The tide disapproves.'; } },
    ],
  },
  {
    id: 'pool',
    title: 'The Tide Pool',
    intro: 'A still pool reflects a sky that is not above you.',
    choices: [
      { label: 'Drink', detail: 'Gain 6 Max HP.', apply(run) { run.maxHp += 6; run.hp += 6; return 'The water tastes of iron and years. +6 Max HP.'; } },
      { label: 'Reach in', detail: 'Gain a random Rare card. Lose 8 HP.', apply(run) { const rares = rollRewardCards(run.rng, 3, true).filter((id) => CARD_BY_ID[id].rarity === 'rare'); const id = rares.length ? rares[0] : 'moonpull'; run.deck.push(makeCardInstance(id)); run.hp -= 8; return `Something cold lets go of a ${CARD_BY_ID[id].name}.`; } },
    ],
  },
  {
    id: 'bell',
    title: 'The Drowned Bell',
    intro: 'A bell hangs in a frame of wreck-timber, green with age, waiting.',
    choices: [
      { label: 'Ring it', detail: 'Gain a random relic.', apply(run) { const id = randomRelic(run); if (id) { gainRelic(run, id); return `The toll shakes loose a ${RELIC_BY_ID[id].name}.`; } run.gold += 40; return 'The toll shakes loose 40 gold.'; } },
      { label: 'Muffle it', detail: 'Remove a random curse, or heal 10 HP if you carry none.', apply(run) { const idx = run.deck.findIndex((c) => CARD_BY_ID[c.id].type === 'curse'); if (idx >= 0) { run.deck.splice(idx, 1); return 'Silence, and the curse dissolves.'; } run.hp = Math.min(run.maxHp, run.hp + 10); return 'Quiet water. +10 HP.'; } },
    ],
  },
];

SHRINES.push(
  {
    id: 'lighthouse',
    title: 'The Drowned Lighthouse',
    intro: 'Its lamp still turns under the water, sweeping the dark in slow circles.',
    choices: [
      { label: 'Climb to the lamp', detail: 'Upgrade a random card. Lose 5 HP.', apply(run) { const pool = run.deck.filter((c) => !c.upgraded && CARD_BY_ID[c.id].type !== 'curse'); run.hp -= 5; if (pool.length) { const c = run.rng.pick(pool); c.upgraded = true; return `Lamp-light hones your ${CARD_BY_ID[c.id].name}.`; } return 'The lamp finds nothing to hone.'; } },
      { label: 'Strip the brass', detail: 'Gain 45 gold.', apply(run) { run.gold += 45; return 'Brass fittings, sold by weight at the market.'; } },
    ],
  },
  {
    id: 'wreck',
    title: 'The Merchant Wreck',
    intro: 'Crates bob in the hold, seals unbroken, manifests long dissolved.',
    choices: [
      { label: 'Pry a crate', detail: 'Gain a random card.', apply(run) { const id = rollRewardCards(run.rng, 1, false)[0]; run.deck.push(makeCardInstance(id)); return `Inside, dry as bone: a ${CARD_BY_ID[id].name}.`; } },
      { label: 'Take the strongbox', detail: 'Gain 70 gold. Add a Waterlogged curse.', apply(run) { run.gold += 70; run.deck.push(makeCardInstance('waterlogged')); return 'The strongbox is full. So, now, is your pack.'; } },
    ],
  },
  {
    id: 'oyster',
    title: 'The Oyster God',
    intro: 'A shell the size of a chapel opens a crack. Something inside is listening.',
    choices: [
      { label: 'Offer blood', detail: 'Lose 10 HP. Gain a random relic.', apply(run) { run.hp -= 10; const id = randomRelic(run); if (id) { gainRelic(run, id); return `The shell closes on the offering and opens on a ${RELIC_BY_ID[id].name}.`; } run.gold += 50; return 'The shell opens on 50 gold.'; } },
      { label: 'Offer a song', detail: 'Heal 12 HP.', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 12); return 'The god hums along. +12 HP.'; } },
    ],
  },
  {
    id: 'altar',
    title: 'The Undertow Altar',
    intro: 'The current here runs uphill, dragging loose things toward the stone.',
    choices: [
      { label: 'Feed it a card', detail: 'Remove a random non-starter card. Gain 40 gold.', apply(run) { const pool = run.deck.map((c, i) => [c, i]).filter(([c]) => CARD_BY_ID[c.id].rarity !== 'starter'); if (pool.length) { const [c, i] = run.rng.pick(pool); run.deck.splice(i, 1); run.gold += 40; return `The undertow takes your ${CARD_BY_ID[c.id].name} and leaves 40 gold.`; } return 'The undertow finds nothing it wants.'; } },
      { label: 'Drink against the current', detail: 'Gain 8 Max HP. Lose 4 HP.', apply(run) { run.maxHp += 8; run.hp = Math.min(run.maxHp, run.hp + 4); return 'Bitter, cold, strengthening. +8 Max HP.'; } },
    ],
  },
);

export function rollShrine(run) {
  return run.rng.pick(SHRINES);
}

export function shrineChoice(run, choiceIndex) {
  const choice = run.shrine.choices[choiceIndex];
  const result = choice.apply(run);
  run.shrine = null;
  if (run.hp <= 0) {
    run.hp = 0;
    run.over = true;
    run.victory = false;
    run.screen = 'gameover';
    run.message = result;
    return;
  }
  run.screen = 'map';
  run.message = result;
}

export function nextNodes(run) {
  return availableNodes(run.map);
}

export function runSummary(run) {
  return {
    victory: run.victory,
    act: run.act,
    hp: run.hp,
    maxHp: run.maxHp,
    deckSize: run.deck.length,
    relics: run.relics.length,
    stats: run.stats,
  };
}

