// cards.js — the TIDEBOUND card pool.
// Governing rule of the game: every card you play raises the Flood by 1.
// Cards are data: a cost, a type, a target, and a list of effects the combat
// engine interprets. Every card has an upgraded form (`up`) that rest sites
// and events can grant. `tide: true` marks cards that cost 1 less while the
// Flood is Rising (3-5) or higher.

export const CARD_TYPES = { attack: 'Attack', skill: 'Skill', power: 'Power', curse: 'Curse' };

function c(id, name, cost, type, rarity, target, fx, opts = {}) {
  return { id, name, cost, type, rarity, target, fx, tide: !!opts.tide, exhaust: !!opts.exhaust, curse: !!opts.curse, up: opts.up || null, art: opts.art || 'wave' };
}

export const CARDS = [
  // ---- starter cards -------------------------------------------------
  c('strike', 'Strike', 1, 'attack', 'starter', 'enemy', [{ k: 'damage', n: 6 }], { art: 'blade', up: { fx: [{ k: 'damage', n: 9 }] } }),
  c('guard', 'Guard', 1, 'skill', 'starter', 'self', [{ k: 'block', n: 6 }], { art: 'shield', up: { fx: [{ k: 'block', n: 9 }] } }),
  c('tide_jab', 'Tide Jab', 1, 'attack', 'starter', 'enemy', [{ k: 'damage', n: 5 }, { k: 'drain', n: 1 }], { tide: true, art: 'jab', up: { fx: [{ k: 'damage', n: 8 }, { k: 'drain', n: 1 }] } }),
  c('ebb_guard', 'Ebb Guard', 1, 'skill', 'starter', 'self', [{ k: 'block', n: 4 }, { k: 'drain', n: 1 }], { tide: true, art: 'shield', up: { fx: [{ k: 'block', n: 7 }, { k: 'drain', n: 1 }] } }),

  // ---- attacks -------------------------------------------------------
  c('heavy_wave', 'Heavy Wave', 2, 'attack', 'common', 'enemy', [{ k: 'damage', n: 13 }], { art: 'wave', up: { fx: [{ k: 'damage', n: 17 }] } }),
  c('twin_currents', 'Twin Currents', 1, 'attack', 'common', 'enemy', [{ k: 'damage', n: 4, hits: 2 }], { art: 'twin', up: { fx: [{ k: 'damage', n: 5, hits: 2 }] } }),
  c('undertow', 'Undertow', 1, 'attack', 'common', 'enemy', [{ k: 'damage', n: 7 }, { k: 'weak', n: 1 }], { art: 'hook', up: { fx: [{ k: 'damage', n: 10 }, { k: 'weak', n: 1 }] } }),
  c('barnacle_bash', 'Barnacle Bash', 1, 'attack', 'common', 'enemy', [{ k: 'blockDamage', bonus: 4 }], { art: 'bash', up: { fx: [{ k: 'blockDamage', bonus: 8 }] } }),
  c('riptide', 'Riptide', 2, 'attack', 'uncommon', 'all', [{ k: 'damage', n: 10 }], { art: 'wave', up: { fx: [{ k: 'damage', n: 13 }] } }),
  c('surge_strike', 'Surge Strike', 1, 'attack', 'uncommon', 'enemy', [{ k: 'surge', base: 4, per: 2 }], { tide: true, art: 'surge', up: { fx: [{ k: 'surge', base: 6, per: 2 }] } }),
  c('whirlpool', 'Whirlpool', 2, 'attack', 'uncommon', 'all', [{ k: 'damage', n: 8 }, { k: 'vuln', n: 1 }], { art: 'swirl', up: { fx: [{ k: 'damage', n: 11 }, { k: 'vuln', n: 1 }] } }),
  c('harpoon', 'Harpoon', 1, 'attack', 'uncommon', 'enemy', [{ k: 'damage', n: 9 }, { k: 'vulnBonus', n: 4 }], { art: 'harpoon', up: { fx: [{ k: 'damage', n: 12 }, { k: 'vulnBonus', n: 6 }] } }),
  c('eel_lash', 'Eel Lash', 1, 'attack', 'uncommon', 'random', [{ k: 'damage', n: 5, hits: 3 }], { art: 'eel', up: { fx: [{ k: 'damage', n: 7, hits: 3 }] } }),
  c('leech_strike', 'Leech Strike', 1, 'attack', 'uncommon', 'enemy', [{ k: 'damage', n: 6 }, { k: 'heal', n: 2 }], { art: 'leech', up: { fx: [{ k: 'damage', n: 9 }, { k: 'heal', n: 3 }] } }),
  c('drowners_grip', "Drowner's Grip", 1, 'attack', 'uncommon', 'enemy', [{ k: 'poison', n: 4 }], { art: 'grip', up: { fx: [{ k: 'poison', n: 6 }] } }),
  c('brittle_trident', 'Brittle Trident', 0, 'attack', 'rare', 'enemy', [{ k: 'damage', n: 12 }, { k: 'selfDamage', n: 3 }], { art: 'trident', up: { fx: [{ k: 'damage', n: 16 }, { k: 'selfDamage', n: 3 }] } }),
  c('anchor_drop', 'Anchor Drop', 3, 'attack', 'rare', 'enemy', [{ k: 'damage', n: 24 }], { art: 'anchor', up: { fx: [{ k: 'damage', n: 30 }] } }),
  c('tidal_crush', 'Tidal Crush', 2, 'attack', 'rare', 'enemy', [{ k: 'surge', base: 8, per: 3 }, { k: 'drain', n: 2 }], { tide: true, art: 'crush', up: { fx: [{ k: 'surge', base: 11, per: 3 }, { k: 'drain', n: 2 }] } }),

  // ---- skills --------------------------------------------------------
  c('coral_wall', 'Coral Wall', 2, 'skill', 'common', 'self', [{ k: 'block', n: 11 }], { art: 'coral', up: { fx: [{ k: 'block', n: 15 }] } }),
  c('foam_shield', 'Foam Shield', 1, 'skill', 'common', 'self', [{ k: 'block', n: 6 }, { k: 'draw', n: 1 }], { art: 'foam', up: { fx: [{ k: 'block', n: 9 }, { k: 'draw', n: 1 }] } }),
  c('deep_breath', 'Deep Breath', 0, 'skill', 'common', 'self', [{ k: 'drain', n: 2 }], { art: 'breath', up: { fx: [{ k: 'drain', n: 3 }, { k: 'draw', n: 1 }] } }),
  c('expose', 'Expose', 1, 'skill', 'common', 'enemy', [{ k: 'vuln', n: 2 }], { art: 'eye', up: { fx: [{ k: 'vuln', n: 3 }] } }),
  c('intimidate', 'Intimidate', 1, 'skill', 'common', 'all', [{ k: 'weak', n: 2 }], { art: 'horn', up: { fx: [{ k: 'weak', n: 3 }] } }),
  c('venom_tide', 'Venom Tide', 1, 'skill', 'uncommon', 'all', [{ k: 'poison', n: 3 }], { tide: true, art: 'venom', up: { fx: [{ k: 'poison', n: 5 }] } }),
  c('sluice', 'Sluice', 1, 'skill', 'uncommon', 'self', [{ k: 'drain', n: 3 }, { k: 'block', n: 5 }], { tide: true, art: 'sluice', up: { fx: [{ k: 'drain', n: 4 }, { k: 'block', n: 8 }] } }),
  c('second_wind', 'Second Wind', 1, 'skill', 'uncommon', 'self', [{ k: 'heal', n: 6 }], { exhaust: true, art: 'wind', up: { fx: [{ k: 'heal', n: 9 }] } }),
  c('battle_trance', 'Battle Trance', 0, 'skill', 'uncommon', 'self', [{ k: 'draw', n: 2 }], { art: 'trance', up: { fx: [{ k: 'draw', n: 3 }] } }),
  c('adrenaline_surge', 'Adrenaline Surge', 0, 'skill', 'rare', 'self', [{ k: 'energy', n: 2 }], { exhaust: true, art: 'bolt', up: { fx: [{ k: 'energy', n: 2 }, { k: 'draw', n: 1 }] } }),
  c('mirror_current', 'Mirror Current', 1, 'skill', 'rare', 'self', [{ k: 'block', n: 5 }, { k: 'draw', n: 2 }, { k: 'drain', n: 1 }], { tide: true, art: 'mirror', up: { fx: [{ k: 'block', n: 8 }, { k: 'draw', n: 2 }, { k: 'drain', n: 2 }] } }),

  // ---- powers --------------------------------------------------------
  c('muscle_tide', 'Muscle Tide', 1, 'power', 'uncommon', 'self', [{ k: 'strength', n: 2 }], { art: 'muscle', up: { fx: [{ k: 'strength', n: 3 }] } }),
  c('mist_form', 'Mist Form', 1, 'power', 'uncommon', 'self', [{ k: 'dex', n: 1 }], { art: 'mist', up: { fx: [{ k: 'dex', n: 2 }] } }),
  c('spiked_shell', 'Spiked Shell', 1, 'power', 'uncommon', 'self', [{ k: 'thorns', n: 3 }], { art: 'shell', up: { fx: [{ k: 'thorns', n: 4 }] } }),
  c('cartographer', 'Cartographer', 1, 'power', 'uncommon', 'self', [{ k: 'drawPower', n: 1 }], { art: 'map', up: { fx: [{ k: 'drawPower', n: 1 }, { k: 'draw', n: 1 }] } }),
  c('flood_skin', 'Flood Skin', 1, 'power', 'rare', 'self', [{ k: 'floodSkin', n: 2 }], { tide: true, art: 'skin', up: { fx: [{ k: 'floodSkin', n: 3 }] } }),
  c('still_waters', 'Still Waters', 2, 'power', 'rare', 'self', [{ k: 'retainBlock', n: 1 }], { art: 'still', up: { cost: 1, fx: [{ k: 'retainBlock', n: 1 }] } }),
  c('perpetual_tide', 'Perpetual Tide', 2, 'power', 'rare', 'self', [{ k: 'energyPower', n: 1 }], { art: 'tide', up: { cost: 1, fx: [{ k: 'energyPower', n: 1 }] } }),

  // ---- curses --------------------------------------------------------
  c('waterlogged', 'Waterlogged', 0, 'curse', 'curse', 'none', [{ k: 'curseHp', n: 2 }], { curse: true, art: 'curse' }),
  c('silt', 'Silt', 0, 'curse', 'curse', 'none', [{ k: 'curseFlood', n: 2 }], { curse: true, art: 'curse' }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]));

export function starterDeck() {
  return ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'tide_jab', 'ebb_guard']
    .map((id) => makeInstance(id));
}

let instanceSeq = 0;
export function makeInstance(id, upgraded = false) {
  const base = CARD_BY_ID[id];
  if (!base) throw new Error(`unknown card ${id}`);
  const inst = { uid: ++instanceSeq, id, upgraded: !!upgraded };
  return inst;
}

export function cardDef(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.upgraded || !base.up) return base;
  return { ...base, cost: base.up.cost ?? base.cost, fx: base.up.fx ?? base.fx };
}

export function cardName(inst) {
  return CARD_BY_ID[inst.id].name + (inst.upgraded ? '+' : '');
}

const FX_TEXT = {
  damage: (fx) => `Deal ${fx.n} damage${fx.hits > 1 ? ` ${fx.hits} times` : ''}.`,
  surge: (fx) => `Deal ${fx.base} + ${fx.per} per Flood damage.`,
  blockDamage: (fx) => `Deal damage equal to your Block + ${fx.bonus}.`,
  vulnBonus: (fx) => `+${fx.n} damage if the target is Vulnerable.`,
  block: (fx) => `Gain ${fx.n} Block.`,
  draw: (fx) => `Draw ${fx.n} card${fx.n > 1 ? 's' : ''}.`,
  energy: (fx) => `Gain ${fx.n} Energy.`,
  drain: (fx) => `Drain ${fx.n} Flood.`,
  heal: (fx) => `Heal ${fx.n} HP.`,
  selfDamage: (fx) => `Take ${fx.n} damage.`,
  weak: (fx) => `Apply ${fx.n} Weak.`,
  vuln: (fx) => `Apply ${fx.n} Vulnerable.`,
  poison: (fx) => `Apply ${fx.n} Poison.`,
  strength: (fx) => `Gain ${fx.n} Strength.`,
  dex: (fx) => `Gain ${fx.n} Dexterity.`,
  thorns: (fx) => `Gain ${fx.n} Thorns.`,
  drawPower: (fx) => `Draw ${fx.n} extra card each turn.`,
  energyPower: (fx) => `Gain ${fx.n} extra Energy each turn.`,
  floodSkin: (fx) => `At turn start, gain ${fx.n} Block per Flood zone.`,
  retainBlock: () => `Your Block no longer expires.`,
  curseHp: (fx) => `Unplayable. Lose ${fx.n} HP at end of turn in hand.`,
  curseFlood: (fx) => `Unplayable. +${fx.n} Flood at end of turn in hand.`,
};

export function describeCard(inst) {
  const def = cardDef(inst);
  const lines = def.fx.map((fx) => FX_TEXT[fx.k] ? FX_TEXT[fx.k](fx) : '');
  if (def.target === 'all') lines.push('Affects ALL enemies.');
  if (def.target === 'random') lines.push('Hits random enemies.');
  if (def.tide) lines.push('Tide: costs 1 less at Rising Flood.');
  if (def.exhaust) lines.push('Exhaust.');
  return lines.filter(Boolean).join(' ');
}

export function rewardChoices(rng, act, count = 3) {
  const weights = [
    { value: 'common', weight: 62 - act * 4 },
    { value: 'uncommon', weight: 30 + act * 2 },
    { value: 'rare', weight: 8 + act * 2 },
  ];
  const picked = [];
  const used = new Set();
  let guard = 0;
  while (picked.length < count && guard++ < 60) {
    const rarity = rng.weighted(weights);
    const pool = CARDS.filter((card) => card.rarity === rarity && !used.has(card.id));
    if (!pool.length) continue;
    const card = rng.pick(pool);
    used.add(card.id);
    picked.push(makeInstance(card.id));
  }
  return picked;
}

export const CARD_PRICES = { common: 42, uncommon: 68, rare: 98 };
