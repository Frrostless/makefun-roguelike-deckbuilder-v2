// enemies.js — the creatures of the flooded coast.
// Each enemy has a move cycle; the combat engine telegraphs the next move as
// an intent so the player can plan. Aquatic foes thrive in high water: they
// ignore drowning and grow stronger when the Flood is Drowned (9+).

function e(id, name, hpMin, hpMax, acts, moves, opts = {}) {
  return { id, name, hpMin, hpMax, acts, moves, aquatic: !!opts.aquatic, elite: !!opts.elite, boss: !!opts.boss, hue: opts.hue ?? 200, shape: opts.shape || 'beast' };
}

const atk = (n, hits = 1) => ({ kind: 'attack', n, hits });
const def = (n) => ({ kind: 'defend', n });
const buff = (n) => ({ kind: 'strength', n });
const weakP = (n) => ({ kind: 'weakPlayer', n });
const vulnP = (n) => ({ kind: 'vulnPlayer', n });
const poisonP = (n) => ({ kind: 'poisonPlayer', n });
const floodUp = (n) => ({ kind: 'flood', n });
const summon = (id) => ({ kind: 'summon', id });
const stealBlock = (n) => ({ kind: 'stealBlock', n });

export const ENEMIES = [
  e('gull_raider', 'Gull Raider', 17, 22, [1], [atk(6), atk(4, 2), def(6)], { hue: 45, shape: 'gull' }),
  e('mud_crab', 'Mud Crab', 23, 28, [1], [atk(7), def(8), atk(10)], { hue: 18, shape: 'crab' }),
  e('lantern_eel', 'Lantern Eel', 19, 24, [1, 2], [atk(5), poisonP(2), atk(8)], { aquatic: true, hue: 150, shape: 'eel' }),
  e('silt_hound', 'Silt Hound', 25, 30, [1, 2], [atk(7), weakP(1), atk(5, 2)], { hue: 35, shape: 'hound' }),
  e('kelp_witch', 'Kelp Witch', 28, 34, [1, 2], [vulnP(2), atk(9), def(10)], { hue: 120, shape: 'witch' }),
  e('drowned_sailor', 'Drowned Sailor', 32, 38, [2], [atk(10), stealBlock(6), buff(1)], { aquatic: true, hue: 210, shape: 'sailor' }),
  e('storm_petrel', 'Storm Petrel', 26, 32, [2], [atk(5, 3), atk(9), weakP(2)], { hue: 260, shape: 'gull' }),
  e('reef_brute', 'Reef Brute', 42, 50, [2, 3], [atk(12), def(12), atk(16)], { hue: 350, shape: 'brute' }),
  e('abyss_angler', 'Abyss Angler', 38, 46, [2, 3], [atk(11), poisonP(3), def(9)], { aquatic: true, hue: 190, shape: 'angler' }),
  e('bell_wraith', 'Bell Wraith', 34, 42, [3], [vulnP(2), atk(13), atk(7, 2)], { hue: 280, shape: 'wraith' }),
  e('tide_leviathan', 'Tide Leviathan', 52, 62, [3], [atk(14), floodUp(2), atk(9, 2)], { aquatic: true, hue: 175, shape: 'leviathan' }),

  e('harbormaster', 'THE HARBORMASTER', 60, 66, [1, 2, 3], [atk(11), summon('gull_raider'), atk(7, 2), buff(2)], { elite: true, hue: 40, shape: 'sailor' }),
  e('mother_of_eels', 'MOTHER OF EELS', 64, 72, [2, 3], [poisonP(4), atk(12), floodUp(2), def(12)], { elite: true, aquatic: true, hue: 145, shape: 'eel' }),
  e('bell_keeper', 'THE BELL KEEPER', 68, 76, [3], [atk(14), vulnP(2), def(14), buff(2)], { elite: true, hue: 265, shape: 'wraith' }),

  e('harbor_warden', 'THE HARBOR WARDEN', 56, 62, [1], [atk(10), def(10), atk(7, 2), buff(1)], { boss: true, hue: 30, shape: 'brute' }),
  e('sunken_admiral', 'THE SUNKEN ADMIRAL', 78, 86, [2], [atk(11), summon('lantern_eel'), floodUp(2), atk(8, 2)], { boss: true, aquatic: true, hue: 215, shape: 'sailor' }),
  e('drowned_god', 'THE DROWNED GOD', 112, 122, [3], [atk(13), summon('lantern_eel'), floodUp(2), atk(8, 2), buff(2)], { boss: true, aquatic: true, hue: 195, shape: 'god' }),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((en) => [en.id, en]));

export function normalPool(act) {
  return ENEMIES.filter((en) => !en.elite && !en.boss && en.acts.includes(act));
}
export function elitePool(act) {
  return ENEMIES.filter((en) => en.elite && en.acts.includes(act));
}

export function encounterFor(rng, act, kind, floor = 99) {
  if (kind === 'boss') return [act === 1 ? 'harbor_warden' : act === 2 ? 'sunken_admiral' : 'drowned_god'];
  if (kind === 'elite') return [rng.pick(elitePool(act)).id];
  const pool = normalPool(act);
  if (floor <= 1) return [rng.pick(pool).id]; // the first fight is always a single foe
  const count = rng.weighted([
    { value: 1, weight: act === 1 ? 46 : 34 },
    { value: 2, weight: 46 },
    { value: 3, weight: act >= 2 ? 20 : 5 },
  ]);
  const ids = [];
  for (let i = 0; i < count; i++) ids.push(rng.pick(pool).id);
  return ids;
}

export function intentLabel(move) {
  switch (move.kind) {
    case 'attack': return move.hits > 1 ? `ATK ${move.n}x${move.hits}` : `ATK ${move.n}`;
    case 'defend': return `DEF ${move.n}`;
    case 'strength': return `STR +${move.n}`;
    case 'weakPlayer': return `WEAK ${move.n}`;
    case 'vulnPlayer': return `VULN ${move.n}`;
    case 'poisonPlayer': return `POISON ${move.n}`;
    case 'flood': return `FLOOD +${move.n}`;
    case 'summon': return 'SUMMON';
    case 'stealBlock': return `STEAL BLOCK ${move.n}`;
    default: return move.kind.toUpperCase();
  }
}
