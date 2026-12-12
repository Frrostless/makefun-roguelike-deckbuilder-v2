// enemies.js — the 23 creatures of TIDEBOUND: 17 regulars across three acts,
// 3 elites and 3 act bosses. Each creature is a move cycle the combat engine
// telegraphs as an intent. Aquatic creatures feed on high water; land
// creatures drown once the Flood reaches 6.

function foe(id, name, act, kind, hp, aquatic, shape, palette, moves, enrageMoves) {
  return { id, name, act, kind, hp, aquatic, shape, palette, moves, enrageMoves: enrageMoves || null };
}

export const ENEMIES = [
  // --- Act I regulars -----------------------------------------------------
  foe('mudcrab', 'Mud Crab', 1, 'normal', [22, 26], false, 'crab', ['#c96f4a', '#8a3b26'],
    [{ t: 'atk', dmg: 6 }, { t: 'def', block: 6 }, { t: 'atk', dmg: 4, hits: 2 }]),
  foe('gull', 'Harbor Gull', 1, 'normal', [16, 20], false, 'gull', ['#e8e4da', '#9aa5ad'],
    [{ t: 'atk', dmg: 5 }, { t: 'atk', dmg: 8 }]),
  foe('kelpling', 'Kelpling', 1, 'normal', [18, 22], true, 'kelp', ['#5fae7a', '#2e6b46'],
    [{ t: 'poison', n: 2 }, { t: 'atk', dmg: 5 }]),
  foe('barnaclebrute', 'Barnacle Brute', 1, 'normal', [30, 36], false, 'brute', ['#7d8aa0', '#44506a'],
    [{ t: 'atk', dmg: 9 }, { t: 'buff', str: 2 }, { t: 'atk', dmg: 7 }]),

  // --- Act II regulars ----------------------------------------------------
  foe('eelhound', 'Eel Hound', 2, 'normal', [28, 34], true, 'eel', ['#7a6fd0', '#443a8f'],
    [{ t: 'atk', dmg: 6, hits: 2 }, { t: 'atk', dmg: 10 }]),
  foe('lanternfish', 'Lanternfish', 2, 'normal', [24, 30], true, 'lantern', ['#d9a441', '#8f5f1d'],
    [{ t: 'debuff', weak: 1 }, { t: 'atk', dmg: 8 }]),
  foe('tidewraith', 'Tide Wraith', 2, 'normal', [26, 32], true, 'wraith', ['#6fc3d9', '#2b6f8f'],
    [{ t: 'atk', dmg: 7, vuln: 1 }, { t: 'atk', dmg: 10 }]),
  foe('shellguard', 'Shell Guard', 2, 'normal', [36, 42], false, 'shell', ['#b09a6f', '#6f5a35'],
    [{ t: 'def', block: 10 }, { t: 'atk', dmg: 8 }, { t: 'buff', str: 1 }]),

  // --- Act III regulars ---------------------------------------------------
  foe('abyssal', 'Abyssal Maw', 3, 'normal', [40, 48], true, 'maw', ['#5a4a8f', '#2c2150'],
    [{ t: 'atk', dmg: 12 }, { t: 'atk', dmg: 7, hits: 2 }]),
  foe('drownedpriest', 'Drowned Priest', 3, 'normal', [34, 40], true, 'priest', ['#8fb8c9', '#3d6478'],
    [{ t: 'buff', str: 2 }, { t: 'atk', dmg: 6, poison: 2 }, { t: 'atk', dmg: 9 }]),
  foe('reefgolem', 'Reef Golem', 3, 'normal', [52, 60], false, 'golem', ['#c98a5a', '#7a4a26'],
    [{ t: 'atk', dmg: 13 }, { t: 'def', block: 12 }, { t: 'atk', dmg: 9 }]),

  // --- v4 expansion regulars ----------------------------------------------
  foe('dockrat', 'Dock Rat', 1, 'normal', [14, 18], false, 'gull', ['#8a7a5f', '#57492f'],
    [{ t: 'atk', dmg: 4 }, { t: 'def', block: 4 }, { t: 'atk', dmg: 3, hits: 2 }]),
  foe('puddleimp', 'Puddle Imp', 1, 'normal', [15, 19], true, 'kelp', ['#4a9e8f', '#26594f'],
    [{ t: 'poison', n: 1 }, { t: 'atk', dmg: 6 }]),
  foe('murkserpent', 'Murk Serpent', 2, 'normal', [30, 36], true, 'eel', ['#3f7a5a', '#1f4530'],
    [{ t: 'atk', dmg: 9 }, { t: 'poison', n: 2 }, { t: 'atk', dmg: 6, hits: 2 }]),
  foe('chainwraith', 'Chain Wraith', 2, 'normal', [27, 33], true, 'wraith', ['#9aa5c9', '#4a5578'],
    [{ t: 'debuff', weak: 1 }, { t: 'atk', dmg: 11 }]),
  foe('glassleviathan', 'Glass Leviathan', 3, 'normal', [46, 54], true, 'maw', ['#7fd9e8', '#2b7a8f'],
    [{ t: 'atk', dmg: 13 }, { t: 'flood', n: 1 }, { t: 'atk', dmg: 8, hits: 2 }]),
  foe('tombbarnacle', 'Tomb Barnacle', 3, 'normal', [48, 56], false, 'golem', ['#6f7a8a', '#39424f'],
    [{ t: 'def', block: 12 }, { t: 'atk', dmg: 10 }, { t: 'buff', str: 1 }]),

  // --- elites -------------------------------------------------------------
  foe('harbormaster', 'THE HARBORMASTER', 1, 'elite', [70, 70], false, 'master', ['#d9b441', '#8f6f1d'],
    [{ t: 'atk', dmg: 10 }, { t: 'summon', id: 'gull' }, { t: 'atk', dmg: 7, hits: 2 }, { t: 'buff', str: 2 }]),
  foe('motherofeels', 'MOTHER OF EELS', 2, 'elite', [85, 85], true, 'mother', ['#a06fd0', '#5a2b8f'],
    [{ t: 'atk', dmg: 8, hits: 2 }, { t: 'summon', id: 'kelpling' }, { t: 'poison', n: 3 }, { t: 'atk', dmg: 12 }]),
  foe('bellkeeper', 'THE BELL KEEPER', 3, 'elite', [100, 100], false, 'bell', ['#c9c2b0', '#6f6a55'],
    [{ t: 'atk', dmg: 14 }, { t: 'steal' }, { t: 'flood', n: 2 }, { t: 'atk', dmg: 9, hits: 2 }]),

  // --- bosses -------------------------------------------------------------
  foe('harborwarden', 'THE HARBOR WARDEN', 1, 'boss', [95, 95], false, 'warden', ['#d97a4a', '#8f3b1d'],
    [{ t: 'atk', dmg: 11 }, { t: 'def', block: 10 }, { t: 'atk', dmg: 6, hits: 2 }],
    [{ t: 'atk', dmg: 14 }, { t: 'atk', dmg: 7, hits: 2 }]),
  foe('sunkenadmiral', 'THE SUNKEN ADMIRAL', 2, 'boss', [118, 118], true, 'admiral', ['#4a7ad9', '#1d3b8f'],
    [{ t: 'atk', dmg: 11 }, { t: 'summon', id: 'eelhound' }, { t: 'atk', dmg: 8, vuln: 1 }, { t: 'def', block: 12 }],
    [{ t: 'atk', dmg: 9, hits: 2 }, { t: 'atk', dmg: 14 }]),
  foe('drownedgod', 'THE DROWNED GOD', 3, 'boss', [165, 165], true, 'god', ['#3fd9c9', '#145a52'],
    [{ t: 'flood', n: 2 }, { t: 'atk', dmg: 15 }, { t: 'atk', dmg: 8, hits: 2 }, { t: 'steal' }],
    [{ t: 'flood', n: 1 }, { t: 'atk', dmg: 18 }, { t: 'atk', dmg: 10, hits: 2 }]),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

const ENCOUNTERS = {
  1: [['mudcrab'], ['gull', 'gull'], ['mudcrab', 'kelpling'], ['barnaclebrute'], ['gull', 'mudcrab'], ['kelpling', 'kelpling'], ['dockrat', 'dockrat'], ['puddleimp', 'gull']],
  2: [['eelhound'], ['lanternfish', 'eelhound'], ['tidewraith'], ['shellguard'], ['eelhound', 'lanternfish'], ['tidewraith', 'lanternfish'], ['murkserpent'], ['chainwraith', 'lanternfish']],
  3: [['abyssal'], ['drownedpriest', 'abyssal'], ['reefgolem'], ['abyssal', 'drownedpriest'], ['reefgolem', 'drownedpriest'], ['glassleviathan'], ['tombbarnacle', 'drownedpriest']],
};

export function rollEncounter(rng, act, nodeType, isFirstFight) {
  if (nodeType === 'boss') {
    return [ENEMIES.find((e) => e.kind === 'boss' && e.act === act).id];
  }
  if (nodeType === 'elite') {
    return [ENEMIES.find((e) => e.kind === 'elite' && e.act === act).id];
  }
  if (isFirstFight && act === 1) return ['mudcrab'];
  return rng.pick(ENCOUNTERS[act]).slice();
}

export function intentLabel(move, enemy) {
  if (!move) return '';
  switch (move.t) {
    case 'atk': {
      const per = move.dmg + (enemy ? enemy.str : 0);
      return move.hits > 1 ? `ATK ${per}×${move.hits}` : `ATK ${per}`;
    }
    case 'def': return `DEF ${move.block}`;
    case 'buff': return `STR +${move.str}`;
    case 'poison': return `POISON ${move.n}`;
    case 'debuff': return move.weak ? `WEAK ${move.weak}` : 'DEBUFF';
    case 'flood': return `FLOOD +${move.n}`;
    case 'summon': return 'SUMMON';
    case 'steal': return 'STEAL BLOCK';
    default: return move.t.toUpperCase();
  }
}

export function intentDamage(move, enemy) {
  if (!move || move.t !== 'atk') return 0;
  return (move.dmg + (enemy ? enemy.str : 0)) * (move.hits || 1);
}
