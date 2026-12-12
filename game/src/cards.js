// cards.js — the 54-card pool of TIDEBOUND, data-driven. Every card carries
// an `fx` effect bundle the combat engine interprets, an `up` bundle for its
// upgraded form, and a description template whose {tokens} are filled with
// the card's effective numbers. Tide cards get cheaper while the Flood is
// Rising; Drain cards push the water back down.

export const CARD_TYPES = { attack: 'Attack', skill: 'Skill', power: 'Power', curse: 'Curse' };

function card(id, name, type, rarity, cost, target, fx, up, desc, extra = {}) {
  return { id, name, type, rarity, cost, target, fx, up, desc, tide: false, exhaust: false, art: 'wave', ...extra };
}

export const CARDS = [
  // --- starters -----------------------------------------------------------
  card('strike', 'Strike', 'attack', 'starter', 1, 'enemy', { dmg: 6 }, { dmg: 9 },
    'Deal {dmg} damage.', { art: 'blade' }),
  card('guard', 'Guard', 'skill', 'starter', 1, 'none', { block: 5 }, { block: 8 },
    'Gain {block} Block.', { art: 'shield' }),
  card('surge', 'Surge', 'attack', 'starter', 1, 'enemy', { dmg: 4, floodDmg: 1 }, { dmg: 6, floodDmg: 1 },
    'Deal {dmg} damage, plus {floodDmg} per Flood.', { tide: true, art: 'surge' }),

  // --- commons ------------------------------------------------------------
  card('jab', 'Quick Jab', 'attack', 'common', 0, 'enemy', { dmg: 4 }, { dmg: 6 },
    'Deal {dmg} damage.', { art: 'blade' }),
  card('cleave', 'Cleave', 'attack', 'common', 1, 'all', { dmg: 5 }, { dmg: 8 },
    'Deal {dmg} damage to ALL enemies.', { art: 'cleave' }),
  card('shove', 'Shove', 'attack', 'common', 1, 'enemy', { dmg: 5, weak: 1 }, { dmg: 7, weak: 2 },
    'Deal {dmg} damage. Apply {weak} Weak.', { art: 'shove' }),
  card('brace', 'Brace', 'skill', 'common', 1, 'none', { block: 8 }, { block: 11 },
    'Gain {block} Block.', { art: 'shield' }),
  card('ebb', 'Ebb', 'skill', 'common', 1, 'none', { drain: 3, block: 4 }, { drain: 5, block: 6 },
    'Drain {drain} Flood. Gain {block} Block.', { tide: true, art: 'ebb' }),
  card('spray', 'Spray', 'attack', 'common', 1, 'enemy', { dmg: 2, hits: 3 }, { dmg: 3, hits: 3 },
    'Deal {dmg} damage {hits} times.', { art: 'spray' }),
  card('bucket', 'Bucket Toss', 'attack', 'common', 1, 'enemy', { dmg: 7 }, { dmg: 10 },
    'Deal {dmg} damage.', { art: 'bucket' }),
  card('net', 'Cast Net', 'skill', 'common', 1, 'enemy', { vuln: 2 }, { vuln: 3 },
    'Apply {vuln} Vulnerable.', { art: 'net' }),
  card('sip', 'Sip Brine', 'skill', 'common', 0, 'none', { heal: 3 }, { heal: 5 },
    'Heal {heal} HP.', { exhaust: true, art: 'flask' }),
  card('paddle', 'Paddle Whack', 'attack', 'common', 2, 'enemy', { dmg: 12 }, { dmg: 16 },
    'Deal {dmg} damage.', { art: 'paddle' }),
  card('undertow', 'Undertow', 'attack', 'common', 1, 'enemy', { dmg: 5, drain: 2 }, { dmg: 8, drain: 3 },
    'Deal {dmg} damage. Drain {drain} Flood.', { tide: true, art: 'undertow' }),
  card('secondwind', 'Second Wind', 'skill', 'common', 1, 'none', { draw: 2 }, { cost: 0, draw: 2 },
    'Draw {draw} cards.', { art: 'wind' }),

  // --- uncommons ----------------------------------------------------------
  card('tidalcrush', 'Tidal Crush', 'attack', 'uncommon', 2, 'enemy', { dmg: 6, floodDmg: 2 }, { dmg: 8, floodDmg: 2 },
    'Deal {dmg} damage, plus {floodDmg} per Flood.', { tide: true, art: 'crush' }),
  card('whirlpool', 'Whirlpool', 'attack', 'uncommon', 2, 'all', { dmg: 7, weak: 1 }, { dmg: 10, weak: 1 },
    'Deal {dmg} damage to ALL enemies. Apply {weak} Weak to all.', { tide: true, art: 'whirl' }),
  card('harpoon', 'Harpoon', 'attack', 'uncommon', 1, 'enemy', { dmg: 9, vuln: 1 }, { dmg: 12, vuln: 2 },
    'Deal {dmg} damage. Apply {vuln} Vulnerable.', { art: 'harpoon' }),
  card('barnacle', 'Barnacle Skin', 'power', 'uncommon', 1, 'none', { thorns: 3 }, { thorns: 5 },
    'Gain {thorns} Thorns.', { art: 'barnacle' }),
  card('current', 'Riding the Current', 'skill', 'uncommon', 1, 'none', { energy: 2, draw: 1 }, { energy: 2, draw: 2 },
    'Gain {energy} Energy. Draw {draw} card(s).', { tide: true, exhaust: true, art: 'current' }),
  card('sluice', 'Sluice Gate', 'skill', 'uncommon', 1, 'none', { drain: 4, block: 7 }, { drain: 6, block: 10 },
    'Drain {drain} Flood. Gain {block} Block.', { tide: true, art: 'sluice' }),
  card('eellash', 'Eel Lash', 'attack', 'uncommon', 1, 'enemy', { dmg: 3, hits: 3 }, { dmg: 3, hits: 4 },
    'Deal {dmg} damage {hits} times.', { art: 'eel' }),
  card('venom', 'Venom Kelp', 'skill', 'uncommon', 1, 'enemy', { poison: 4 }, { poison: 6 },
    'Apply {poison} Poison.', { art: 'kelp' }),
  card('bulwark', 'Bulwark', 'skill', 'uncommon', 2, 'none', { block: 14 }, { block: 18 },
    'Gain {block} Block.', { art: 'bulwark' }),
  card('riposte', 'Riposte', 'attack', 'uncommon', 1, 'enemy', { dmgFromBlock: true }, { dmgFromBlock: true, dmg: 4 },
    'Deal damage equal to your Block{dmgPlus}.', { art: 'riposte' }),
  card('dragunder', 'Drag Under', 'attack', 'uncommon', 2, 'enemy', { dmg: 10, floodBonus: 8 }, { dmg: 13, floodBonus: 10 },
    'Deal {dmg} damage. If Flood is 6+, deal {floodBonus} more.', { tide: true, art: 'drag' }),
  card('rally', 'Rally', 'skill', 'uncommon', 1, 'none', { str: 2 }, { str: 3 },
    'Gain {str} Strength.', { exhaust: true, art: 'rally' }),

  // --- rares --------------------------------------------------------------
  card('deluge', 'Deluge', 'attack', 'rare', 3, 'all', { dmg: 14 }, { dmg: 18 },
    'Deal {dmg} damage to ALL enemies.', { tide: true, art: 'deluge' }),
  card('maelstrom', 'Maelstrom', 'attack', 'rare', 2, 'random', { dmg: 4, hits: 6 }, { dmg: 4, hits: 8 },
    'Deal {dmg} damage to a random enemy {hits} times.', { tide: true, art: 'maelstrom' }),
  card('leviathan', 'Leviathan Call', 'attack', 'rare', 3, 'enemy', { dmg: 24 }, { dmg: 30 },
    'Deal {dmg} damage.', { art: 'leviathan' }),
  card('stillwater', 'Stillwater', 'power', 'rare', 2, 'none', { retain: true }, { cost: 1, retain: true },
    'Your Block no longer expires at end of turn.', { art: 'still' }),
  card('tideengine', 'Tide Engine', 'power', 'rare', 2, 'none', { energyTurn: 1 }, { energyTurn: 1, drawTurn: 1 },
    'Gain {energyTurn} Energy at the start of each turn{drawTurnPlus}.', { tide: true, art: 'engine' }),
  card('moonpull', 'Moonpull', 'skill', 'rare', 1, 'none', { drain: 3, draw: 2 }, { drain: 4, draw: 3 },
    'Drain {drain} Flood. Draw {draw} cards.', { tide: true, art: 'moon' }),
  card('aegis', 'Aegis of Foam', 'skill', 'rare', 2, 'none', { block: 10, dex: 2 }, { block: 13, dex: 3 },
    'Gain {block} Block and {dex} Dexterity.', { art: 'aegis' }),
  card('hook', "Executioner's Hook", 'attack', 'rare', 2, 'enemy', { dmg: 16, vulnBonus: 10 }, { dmg: 20, vulnBonus: 10 },
    'Deal {dmg} damage. If the target is Vulnerable, deal {vulnBonus} more.', { art: 'hook' }),
  card('floodgate', 'Floodgate', 'skill', 'rare', 0, 'none', { floodAdd: 3, draw: 1 }, { floodAdd: 4, draw: 2 },
    'Raise the Flood by {floodAdd}. Draw {draw} card(s).', { tide: true, exhaust: true, art: 'gate' }),
  card('secondbreath', 'Second Breath', 'skill', 'rare', 1, 'none', { heal: 8 }, { heal: 12 },
    'Heal {heal} HP.', { exhaust: true, art: 'breath' }),
  card('anchor', 'Anchor Drop', 'attack', 'rare', 2, 'enemy', { dmg: 13, weak: 2 }, { dmg: 17, weak: 2 },
    'Deal {dmg} damage. Apply {weak} Weak.', { art: 'anchor' }),

  // --- v4 expansion: commons ----------------------------------------------
  card('driftshield', 'Driftwood Shield', 'skill', 'common', 1, 'none', { block: 6, draw: 1 }, { block: 9, draw: 1 },
    'Gain {block} Block. Draw {draw} card.', { art: 'shield' }),
  card('splash', 'Splash', 'attack', 'common', 1, 'all', { dmg: 3 }, { dmg: 5 },
    'Deal {dmg} damage to ALL enemies.', { tide: true, art: 'spray' }),
  card('gaff', 'Gaff Hook', 'attack', 'common', 1, 'enemy', { dmg: 5, poison: 2 }, { dmg: 8, poison: 3 },
    'Deal {dmg} damage. Apply {poison} Poison.', { art: 'harpoon' }),
  card('bail', 'Bail the Bilge', 'skill', 'common', 1, 'none', { drain: 2, draw: 1 }, { drain: 3, draw: 2 },
    'Drain {drain} Flood. Draw {draw} card(s).', { tide: true, art: 'bucket' }),
  card('chum', 'Chum the Water', 'skill', 'common', 1, 'enemy', { vuln: 1, weak: 1 }, { vuln: 2, weak: 2 },
    'Apply {vuln} Vulnerable and {weak} Weak.', { art: 'net' }),

  // --- v4 expansion: uncommons --------------------------------------------
  card('breakwater', 'Breakwater', 'skill', 'uncommon', 2, 'none', { block: 10, thorns: 2 }, { block: 14, thorns: 3 },
    'Gain {block} Block and {thorns} Thorns.', { art: 'bulwark' }),
  card('crosscurrent', 'Crosscurrent', 'skill', 'uncommon', 0, 'none', { energy: 1, draw: 2 }, { energy: 2, draw: 2 },
    'Gain {energy} Energy. Draw {draw} cards.', { tide: true, exhaust: true, art: 'current' }),
  card('sharktooth', 'Sharktooth', 'attack', 'uncommon', 1, 'enemy', { dmg: 8, floodDmg: 1 }, { dmg: 11, floodDmg: 1 },
    'Deal {dmg} damage, plus {floodDmg} per Flood.', { tide: true, art: 'blade' }),
  card('brineward', 'Brine Ward', 'power', 'uncommon', 1, 'none', { thorns: 2, dex: 1 }, { thorns: 3, dex: 1 },
    'Gain {thorns} Thorns and {dex} Dexterity.', { art: 'barnacle' }),
  card('sinker', 'Sinker', 'attack', 'uncommon', 2, 'enemy', { dmg: 11, drain: 1 }, { dmg: 15, drain: 2 },
    'Deal {dmg} damage. Drain {drain} Flood.', { art: 'anchor' }),

  // --- v4 expansion: rares --------------------------------------------------
  card('kingtide', 'King Tide', 'attack', 'rare', 2, 'all', { dmg: 10, floodAdd: 2 }, { dmg: 14, floodAdd: 2 },
    'Deal {dmg} damage to ALL enemies. Raise the Flood by {floodAdd} more.', { tide: true, art: 'deluge' }),
  card('abyssaleye', 'Abyssal Eye', 'skill', 'rare', 1, 'none', { draw: 3, heal: 3 }, { draw: 4, heal: 5 },
    'Draw {draw} cards. Heal {heal} HP.', { exhaust: true, art: 'moon' }),
  card('stormsurge', 'Storm Surge', 'attack', 'rare', 2, 'random', { dmg: 3, hits: 8 }, { dmg: 4, hits: 8 },
    'Deal {dmg} damage to a random enemy {hits} times.', { tide: true, art: 'maelstrom' }),
  card('drownedcrown', 'Drowned Crown', 'power', 'rare', 2, 'none', { drawTurn: 1, thorns: 2 }, { cost: 1 },
    'Draw {drawTurn} extra card each turn. Gain {thorns} Thorns.', { art: 'engine' }),

  // --- curses -------------------------------------------------------------
  card('waterlogged', 'Waterlogged', 'curse', 'curse', -1, 'none', {}, {},
    'Unplayable. Soggy weight in your hand.', { art: 'curse' }),
  card('silt', 'Silt', 'curse', 'curse', -1, 'none', {}, {},
    'Unplayable. It only slows the draw.', { art: 'silt' }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function makeCardInstance(id, upgraded = false) {
  return { id, upgraded: !!upgraded };
}

export function cardDef(instance) {
  return CARD_BY_ID[instance.id];
}

export function effectiveFx(instance) {
  const def = cardDef(instance);
  return instance.upgraded ? { ...def.fx, ...def.up } : { ...def.fx };
}

export function baseCost(instance) {
  const def = cardDef(instance);
  if (def.cost < 0) return -1;
  return instance.upgraded && def.up.cost !== undefined ? def.up.cost : def.cost;
}

export function describeCard(instance) {
  const def = cardDef(instance);
  const fx = effectiveFx(instance);
  let text = def.desc.replace(/\{(\w+)\}/g, (match, key) => {
    if (key === 'dmgPlus') return fx.dmg ? ` plus ${fx.dmg}` : '';
    if (key === 'drawTurnPlus') return fx.drawTurn ? ` and draw ${fx.drawTurn} extra card` : '';
    return fx[key] !== undefined ? String(fx[key]) : match;
  });
  if (def.exhaust) text += ' Exhaust.';
  return text;
}

export function rewardPool() {
  return CARDS.filter((c) => ['common', 'uncommon', 'rare'].includes(c.rarity));
}

export function rollRewardCards(rng, count, elite) {
  const weights = elite
    ? [['common', 40], ['uncommon', 35], ['rare', 25]]
    : [['common', 60], ['uncommon', 30], ['rare', 10]];
  const picked = [];
  const seen = new Set();
  let guard = 0;
  while (picked.length < count && guard++ < 200) {
    const rarity = rng.weighted(weights);
    const options = rewardPool().filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!options.length) continue;
    const chosen = rng.pick(options);
    seen.add(chosen.id);
    picked.push(chosen.id);
  }
  return picked;
}

export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCardInstance('strike'));
  for (let i = 0; i < 4; i++) deck.push(makeCardInstance('guard'));
  deck.push(makeCardInstance('surge'));
  return deck;
}

