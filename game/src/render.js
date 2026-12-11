// render.js — DOM rendering for every TIDEBOUND screen.
// Screenshots are judged shrunk, so the layout favors big type, chunky
// intent chips and a flood gauge that reads at a glance. All art is inline
// SVG drawn by code; the game loads no image files.

import { cardDef, cardName, describeCard, CARD_BY_ID } from './cards.js';
import { zoneOf, ZONES, effectiveCost, canPlay, needsTarget, incomingDamage } from './combat.js';
import { ROOM_TYPES, nodeById } from './mapgen.js';
import { RELICS } from './run.js';
import { intentLabel } from './enemies.js';

const RARITY_COLOR = { starter: '#9db2c8', common: '#cfd8dc', uncommon: '#4ecdc4', rare: '#ffd166', curse: '#8e6cc8' };

const ART_PATHS = {
  wave: 'M4 30 Q14 14 24 30 T44 30 M4 38 Q14 24 24 38 T44 38',
  blade: 'M10 38 L34 10 M30 8 L38 8 L38 16 M12 30 L18 36',
  shield: 'M24 6 L38 11 V24 Q38 36 24 42 Q10 36 10 24 V11 Z',
  jab: 'M8 34 L36 12 M30 10 L38 10 L38 18 M10 26 L16 32',
  twin: 'M6 20 Q16 8 26 20 M18 32 Q28 20 42 30',
  hook: 'M30 6 V28 Q30 40 18 40 Q8 40 8 30',
  bash: 'M12 12 h24 v10 h-24 Z M24 22 v14 M16 40 h16',
  surge: 'M6 40 Q18 10 42 8 Q30 22 34 40',
  swirl: 'M24 24 m-16 0 a16 16 0 1 1 16 16 a10 10 0 1 0 -10 -10',
  harpoon: 'M8 40 L34 12 M34 12 l-8 1 M34 12 l-1 8 M20 26 l6 6',
  eel: 'M6 30 Q16 12 26 26 Q34 38 42 22 M38 18 l6 -4',
  leech: 'M14 14 Q34 10 36 26 Q34 40 16 38 Q8 26 14 14',
  grip: 'M14 42 V20 M22 42 V14 M30 42 V20 M38 42 V24',
  trident: 'M24 42 V16 M12 8 v10 M24 6 v12 M36 8 v10 M12 18 h24',
  anchor: 'M24 8 v26 M12 22 h24 M8 30 Q10 42 24 42 Q38 42 40 30 M24 8 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0',
  crush: 'M6 14 Q24 4 42 14 M6 26 Q24 16 42 26 M14 40 h20',
  coral: 'M24 42 V22 M24 30 L12 18 M24 26 L36 14 M12 18 v-6 M36 14 v-6',
  foam: 'M12 32 a8 8 0 1 1 6 -14 a10 10 0 1 1 14 4 a7 7 0 1 1 4 10 Z',
  breath: 'M10 18 Q24 10 38 18 M10 28 Q24 20 38 28 M16 38 h16',
  eye: 'M4 24 Q24 8 44 24 Q24 40 4 24 M24 24 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0',
  horn: 'M8 30 L34 12 v22 Z M38 16 q6 8 0 16',
  venom: 'M24 6 Q36 22 36 30 a12 12 0 1 1 -24 0 Q12 22 24 6',
  sluice: 'M8 10 h32 M14 10 v22 M24 10 v22 M34 10 v22 M8 38 h32',
  wind: 'M6 18 h24 a6 6 0 1 0 -6 -6 M6 30 h30 a6 6 0 1 1 -6 6',
  trance: 'M24 8 m-14 16 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 M24 18 v12 M18 24 h12',
  bolt: 'M26 4 L12 26 h10 L18 44 L36 20 H25 Z',
  mirror: 'M10 6 h28 v36 h-28 Z M16 34 L30 14',
  muscle: 'M14 40 V22 Q14 8 28 8 Q40 8 38 20 Q36 30 26 30 L26 40',
  mist: 'M8 16 h32 M12 26 h28 M8 36 h24',
  shell: 'M8 36 Q8 14 24 12 Q40 14 40 36 M16 36 V22 M24 36 V18 M32 36 V22',
  map: 'M8 12 L20 8 L30 12 L40 8 V36 L30 40 L20 36 L8 40 Z M20 8 v28 M30 12 v28',
  skin: 'M12 40 Q10 16 24 8 Q38 16 36 40 M18 30 q6 -6 12 0',
  still: 'M6 28 h36 M12 20 h24 M18 36 h12',
  tide: 'M4 34 Q12 18 20 34 T36 34 M20 10 q4 6 0 10 q-4 -4 0 -10',
  curse: 'M14 8 Q34 12 32 26 Q30 40 14 40 Q8 24 14 8 M18 20 h.1 M28 20 h.1',
};

export function cardArtSVG(art, color) {
  const path = ART_PATHS[art] || ART_PATHS.wave;
  return `<svg viewBox="0 0 48 48" class="card-art" aria-hidden="true"><path d="${path}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function creatureSVG(shape, hue, boss = false) {
  const body = `hsl(${hue} 55% 45%)`;
  const dark = `hsl(${hue} 60% 28%)`;
  const light = `hsl(${hue} 70% 68%)`;
  const eye = `<circle cx="50" cy="42" r="4" fill="#fff"/><circle cx="50" cy="42" r="2" fill="#12212e"/>`;
  const shapes = {
    gull: `<path d="M20 55 Q45 20 70 38 L88 30 L74 48 Q78 70 50 74 Q26 76 20 55Z" fill="${body}"/><path d="M30 48 Q50 30 66 44" stroke="${dark}" stroke-width="4" fill="none"/>${eye}`,
    crab: `<ellipse cx="50" cy="58" rx="30" ry="20" fill="${body}"/><circle cx="16" cy="38" r="11" fill="${dark}"/><circle cx="84" cy="38" r="11" fill="${dark}"/><path d="M30 74 l-8 10 M50 78 v10 M70 74 l8 10" stroke="${dark}" stroke-width="4"/><circle cx="40" cy="50" r="4" fill="#fff"/><circle cx="60" cy="50" r="4" fill="#fff"/><circle cx="40" cy="50" r="2" fill="#12212e"/><circle cx="60" cy="50" r="2" fill="#12212e"/>`,
    eel: `<path d="M14 66 Q34 30 52 52 Q66 70 82 40" stroke="${body}" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="84" cy="36" r="9" fill="${light}"/><circle cx="86" cy="34" r="2.5" fill="#12212e"/><circle cx="60" cy="58" r="3" fill="${light}"/>`,
    hound: `<path d="M24 66 Q22 38 46 34 L64 22 L74 34 L86 30 L76 46 Q80 68 52 72 Q30 74 24 66Z" fill="${body}"/>${eye}<path d="M74 44 l10 2" stroke="#fff" stroke-width="3"/>`,
    witch: `<path d="M50 12 L66 44 H34Z" fill="${dark}"/><circle cx="50" cy="54" r="15" fill="${light}"/><path d="M28 84 Q50 62 72 84Z" fill="${body}"/><circle cx="44" cy="52" r="2.5" fill="#12212e"/><circle cx="56" cy="52" r="2.5" fill="#12212e"/>`,
    sailor: `<path d="M28 84 Q30 56 50 54 Q70 56 72 84Z" fill="${body}"/><path d="M38 58 L50 70 L62 58" stroke="#ffd166" stroke-width="4" fill="none"/><circle cx="50" cy="36" r="15" fill="${light}"/><path d="M33 30 Q50 20 67 30 L64 18 Q50 12 36 18Z" fill="${dark}"/><path d="M30 32 h40" stroke="${dark}" stroke-width="4"/><circle cx="44" cy="35" r="2.5" fill="#12212e"/><circle cx="56" cy="35" r="2.5" fill="#12212e"/><path d="M44 44 q6 4 12 0" stroke="#12212e" stroke-width="2.5" fill="none"/><path d="M22 70 Q14 60 20 50 M78 70 Q86 60 80 50" stroke="${body}" stroke-width="6" fill="none"/>`,
    brute: `<path d="M22 84 Q18 30 50 24 Q82 30 78 84Z" fill="${body}"/><path d="M30 34 l-8 -12 M70 34 l8 -12" stroke="${dark}" stroke-width="6"/><circle cx="40" cy="46" r="4" fill="#fff"/><circle cx="60" cy="46" r="4" fill="#fff"/><circle cx="40" cy="46" r="2" fill="#12212e"/><circle cx="60" cy="46" r="2" fill="#12212e"/><path d="M38 64 h24" stroke="#12212e" stroke-width="4"/>`,
    angler: `<path d="M16 60 Q30 26 62 30 Q86 36 82 58 Q76 80 44 78 Q20 76 16 60Z" fill="${body}"/><path d="M44 30 Q48 12 62 12" stroke="${dark}" stroke-width="4" fill="none"/><circle cx="64" cy="13" r="5" fill="#ffe66d"/><path d="M28 58 l8 6 M40 62 l8 6 M52 62 l8 6" stroke="#fff" stroke-width="3"/><circle cx="36" cy="46" r="3.5" fill="#fff"/><circle cx="36" cy="46" r="1.8" fill="#12212e"/>`,
    wraith: `<path d="M30 84 Q26 30 50 22 Q74 30 70 84 L60 72 L50 84 L40 72Z" fill="${body}" opacity="0.92"/><circle cx="41" cy="44" r="4" fill="#dff6ff"/><circle cx="59" cy="44" r="4" fill="#dff6ff"/><path d="M42 62 q8 6 16 0" stroke="#dff6ff" stroke-width="3" fill="none"/>`,
    leviathan: `<path d="M8 64 Q30 24 56 44 Q74 58 92 34" stroke="${body}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M20 44 l-6 -14 M44 34 l-2 -14" stroke="${dark}" stroke-width="5"/><circle cx="88" cy="32" r="3" fill="#fff"/>`,
    god: `<path d="M14 88 Q10 34 50 26 Q90 34 86 88Z" fill="${body}"/><path d="M28 28 l6 -16 l10 12 l6 -18 l6 18 l10 -12 l6 16" stroke="#ffd166" stroke-width="5" fill="none"/><circle cx="38" cy="50" r="5" fill="#bffbff"/><circle cx="62" cy="50" r="5" fill="#bffbff"/><path d="M34 70 Q50 60 66 70" stroke="#bffbff" stroke-width="4" fill="none"/><path d="M20 88 Q35 76 50 88 Q65 76 80 88" stroke="${dark}" stroke-width="5" fill="none"/>`,
    beast: `<path d="M24 78 Q20 34 50 30 Q80 34 76 78Z" fill="${body}"/>${eye}`,
  };
  return `<svg viewBox="0 0 100 100" class="creature ${boss ? 'boss-art' : ''}" aria-hidden="true">${shapes[shape] || shapes.beast}</svg>`;
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function cardHTML(inst, opts = {}) {
  const def = cardDef(inst);
  const cost = opts.cost ?? def.cost;
  const discounted = opts.cost !== undefined && opts.cost < def.cost;
  const color = RARITY_COLOR[def.rarity] || '#cfd8dc';
  const classes = ['card', `rarity-${def.rarity}`, inst.upgraded ? 'upgraded' : '', opts.selected ? 'selected' : '', opts.playable === false ? 'unplayable' : '', opts.small ? 'small' : ''].join(' ');
  const action = opts.action ? `data-action="${opts.action}" data-index="${opts.index ?? ''}" data-uid="${inst.uid}"` : '';
  return `<div class="${classes}" ${action} style="--rarity:${color}" role="button" tabindex="0" aria-label="${esc(cardName(inst))}">
    <div class="card-cost ${discounted ? 'discounted' : ''}">${def.curse ? '—' : cost}</div>
    <div class="card-name">${esc(cardName(inst))}</div>
    <div class="card-artbox">${cardArtSVG(def.art, color)}</div>
    <div class="card-type">${def.type.toUpperCase()}${def.tide ? ' · TIDE' : ''}</div>
    <div class="card-text">${esc(describeCard(inst))}</div>
    ${opts.price !== undefined ? `<div class="card-price">${opts.price} gold</div>` : ''}
    ${opts.keyHint ? `<div class="card-key">${opts.keyHint}</div>` : ''}
  </div>`;
}

function statusChips(unit, isPlayer) {
  const chips = [];
  if (unit.block > 0) chips.push(`<span class="chip block-chip">BLOCK ${unit.block}</span>`);
  if (unit.strength) chips.push(`<span class="chip buff-chip">STR ${unit.strength > 0 ? '+' : ''}${unit.strength}</span>`);
  if (isPlayer && unit.dex) chips.push(`<span class="chip buff-chip">DEX +${unit.dex}</span>`);
  if (unit.weak) chips.push(`<span class="chip debuff-chip">WEAK ${unit.weak}</span>`);
  if (unit.vuln) chips.push(`<span class="chip debuff-chip">VULN ${unit.vuln}</span>`);
  if (unit.poison) chips.push(`<span class="chip poison-chip">POISON ${unit.poison}</span>`);
  if (isPlayer) {
    const pw = unit.powers;
    if (pw.thorns) chips.push(`<span class="chip buff-chip">THORNS ${pw.thorns}</span>`);
    if (pw.drawPower) chips.push(`<span class="chip buff-chip">DRAW +${pw.drawPower}</span>`);
    if (pw.energyPower) chips.push(`<span class="chip buff-chip">ENERGY +${pw.energyPower}</span>`);
    if (pw.floodSkin) chips.push(`<span class="chip buff-chip">FLOOD SKIN ${pw.floodSkin}</span>`);
    if (pw.retainBlock) chips.push(`<span class="chip buff-chip">STILL WATERS</span>`);
  }
  return chips.join(' ');
}

export function floodGaugeHTML(flood) {
  const zone = zoneOf(flood);
  const pct = Math.min(100, (flood / 12) * 100);
  const bands = ZONES.map((z) => {
    const left = (z.min / 12) * 100;
    const width = ((Math.min(z.max, 12) - z.min + 1) / 12) * 100;
    return `<div class="flood-band ${z.name === zone.name ? 'active' : ''}" style="left:${left}%;width:${width}%"><span>${z.name}</span></div>`;
  }).join('');
  return `<div class="flood-gauge" title="${esc(zone.note)}">
    <div class="flood-label">FLOOD <strong>${flood}</strong> · ${zone.name.toUpperCase()}</div>
    <div class="flood-track">${bands}<div class="flood-fill" style="width:${pct}%"></div><div class="flood-marker" style="left:${pct}%"></div></div>
    <div class="flood-note">${esc(zone.note)}</div>
  </div>`;
}

function topBarHTML(run, ui) {
  const relics = run.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${esc(RELICS[id].name)}</span>`).join(' ');
  return `<header class="topbar">
    <div class="brand">TIDEBOUND</div>
    <div class="top-stat">Act ${run.act} · Floor ${run.floor}</div>
    <div class="top-stat hp-stat">HP ${run.hp}/${run.maxHp}</div>
    <div class="top-stat gold-stat">${run.gold} gold</div>
    <div class="top-stat">Deck ${run.deck.length}</div>
    <div class="top-relics">${relics || '<span class="relic-none">no relics yet</span>'}</div>
    <button class="mini-btn" data-action="view-deck">Deck</button>
    <button class="mini-btn" data-action="open-help">Help</button>
    <button class="mini-btn" data-action="toggle-mute">${ui.muted ? 'Sound off' : 'Sound on'}</button>
  </header>`;
}

export function titleHTML(ui) {
  return `<div class="screen title-screen">
    <div class="title-waves">${creatureSVG('god', 195, true)}</div>
    <h1 class="game-title">TIDEBOUND</h1>
    <p class="tagline">A roguelike deckbuilder where <strong>every card you play raises the Flood</strong>.</p>
    <div class="rule-card">
      <div class="rule-row"><span class="zone-name">Dry 0-2</span> calm water, normal combat</div>
      <div class="rule-row"><span class="zone-name">Rising 3-5</span> Tide cards cost 1 less</div>
      <div class="rule-row"><span class="zone-name">Flooded 6-8</span> enemies gain no Block; land foes drown for 3</div>
      <div class="rule-row"><span class="zone-name">Drowned 9+</span> aquatic foes grow stronger; your Block is halved</div>
      <p class="rule-note">Half the Flood you end a fight with stands in the next room. Play fast and you flood your own future. Three acts, branching maps, elites, shrines, shops — and THE DROWNED GOD waiting at the bottom.</p>
    </div>
    <div class="title-controls">
      <label class="seed-label">Seed <input id="seed-input" class="seed-input" value="${esc(ui.seedText)}" maxlength="24"></label>
      <button class="big-btn" data-action="start-run">Begin the Descent</button>
      <button class="ghost-btn" data-action="open-help">How to play</button>
    </div>
    <p class="controls-note">Mouse: click a card, then click a target. Keyboard: 1-9 select cards, arrows + Enter target, Space ends the turn.</p>
  </div>`;
}

export function mapHTML(run, ui) {
  const map = run.map;
  const reachableIds = new Set(ui.reachable.map((n) => n.id));
  const W = 920; const H = 560;
  const rowY = (row) => H - 60 - row * ((H - 120) / map.rows);
  const colX = (node) => {
    const rowNodes = map.byRow[node.row];
    const spread = rowNodes.length === 1 ? 0.5 : node.col / (rowNodes.length - 1);
    return 110 + spread * (W - 220);
  };
  let edges = '';
  for (const node of map.nodes) {
    for (const nextId of node.next) {
      const up = nodeById(map, nextId);
      const hot = node.id === run.currentNodeId && reachableIds.has(nextId);
      edges += `<line x1="${colX(node)}" y1="${rowY(node.row)}" x2="${colX(up)}" y2="${rowY(up.row)}" class="map-edge ${hot ? 'hot' : ''} ${node.visited ? 'walked' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const node of map.nodes) {
    const meta = ROOM_TYPES[node.type];
    const state = node.id === run.currentNodeId ? 'current' : reachableIds.has(node.id) ? 'open' : node.visited ? 'done' : 'locked';
    nodes += `<g class="map-node ${state}" data-action="map-node" data-id="${node.id}" transform="translate(${colX(node)},${rowY(node.row)})">
      <circle r="${node.type === 'boss' ? 30 : 23}" fill="${meta.color}"/>
      <text y="4" class="map-node-label">${meta.icon}</text>
    </g>`;
  }
  const legend = Object.values(ROOM_TYPES).map((m) => `<span class="legend-item"><i style="background:${m.color}"></i>${m.label}</span>`).join(' ');
  return `${topBarHTML(run, ui)}<div class="screen map-screen">
    <h2 class="screen-title">Act ${run.act} — ${['', 'The Shallows', 'The Sunken Roads', 'The Deep'][run.act]}</h2>
    <p class="screen-sub">Choose your next room. The water you carry stands at Flood ${run.carriedFlood}.</p>
    <svg class="map-svg" viewBox="0 0 ${W} ${H}">${edges}${nodes}</svg>
    <div class="map-legend">${legend}</div>
  </div>`;
}

export function combatHTML(run, ui) {
  const st = run.combat;
  const p = st.player;
  const selected = ui.selectedCard;
  const targeting = selected !== null && selected !== undefined && st.hand[selected] && needsTarget(st.hand[selected]);
  const enemies = st.enemies.map((en, i) => {
    if (en.hp <= 0) return `<div class="enemy dead">${creatureSVG(en.shape, en.hue, en.boss)}<div class="enemy-name">${esc(en.name)}</div><div class="enemy-hp">sunk</div></div>`;
    const intent = en.intent ? intentLabel(en.intent) : '';
    const intentCls = en.intent && en.intent.kind === 'attack' ? 'intent-atk' : 'intent-other';
    const hpPct = Math.max(0, (en.hp / en.maxHp) * 100);
    return `<div class="enemy ${targeting ? 'targetable' : ''} ${en.boss ? 'boss' : ''}" data-action="target-enemy" data-index="${i}">
      <div class="intent ${intentCls}">${esc(intent)}</div>
      ${creatureSVG(en.shape, en.hue, en.boss)}
      <div class="enemy-name">${esc(en.name)}${en.aquatic ? ' <span class="aqua">AQUATIC</span>' : ''}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div><span>${en.hp}/${en.maxHp}</span></div>
      <div class="chips">${statusChips(en, false)}</div>
      ${ui.targetIndex === i ? '<div class="target-ring"></div>' : ''}
    </div>`;
  }).join('');
  const hand = st.hand.map((inst, i) => cardHTML(inst, {
    index: i,
    action: 'select-card',
    cost: effectiveCost(inst, st),
    playable: canPlay(st, i),
    selected: selected === i,
    keyHint: String(i + 1),
  })).join('');
  const energyOrbs = Array.from({ length: p.energyMax + p.powers.energyPower }, (_, i) => `<span class="orb ${i < p.energy ? 'full' : ''}"></span>`).join('');
  const floaters = st.floaters.map((f) => `<div class="floater ${f.cls}" data-side="${f.side}" data-index="${f.index}">${esc(f.text)}</div>`).join('');
  const logLines = st.log.slice(-5).map((line) => `<div>${esc(line)}</div>`).join('');
  const incoming = incomingDamage(st);
  return `${topBarHTML(run, ui)}<div class="screen combat-screen">
    ${floodGaugeHTML(st.flood)}
    <div class="combat-main">
      <aside class="player-panel">
        <div class="player-art">${creatureSVG('sailor', 205)}</div>
        <div class="player-name">The Tidebound</div>
        <div class="hp-bar big"><div class="hp-fill" style="width:${Math.max(0, (p.hp / p.maxHp) * 100)}%"></div><span>${p.hp}/${p.maxHp} HP</span></div>
        <div class="energy-row"><span class="energy-num">${p.energy}</span>${energyOrbs}</div>
        <div class="chips">${statusChips(p, true)}</div>
        <div class="pile-counts">Draw ${st.drawPile.length} · Discard ${st.discardPile.length} · Exhaust ${st.exhaustPile.length}</div>
        <div class="incoming">Incoming: <strong>${incoming}</strong>${p.block ? ` (Block ${p.block})` : ''}</div>
      </aside>
      <section class="enemy-field">${enemies}</section>
      <aside class="combat-side">
        <div class="turn-label">Turn ${st.turn}</div>
        <button class="end-turn-btn" data-action="end-turn">End Turn</button>
        <div class="combat-log">${logLines}</div>
      </aside>
    </div>
    <div class="hand-row">${hand || '<div class="empty-hand">No cards in hand</div>'}</div>
    <div class="floaters">${floaters}</div>
    ${targeting ? '<div class="target-hint">Choose a target (click an enemy, or arrow keys + Enter, Esc to cancel)</div>' : ''}
  </div>`;
}

export function rewardHTML(run, ui) {
  const reward = run.pendingReward;
  const relic = reward.relic ? `<div class="relic-banner">Elite spoils: <strong>${esc(RELICS[reward.relic].name)}</strong> — ${esc(RELICS[reward.relic].text)}</div>` : '';
  const cards = reward.cards.map((inst, i) => cardHTML(inst, { index: i, action: 'reward-card' })).join('');
  return `${topBarHTML(run, ui)}<div class="screen reward-screen">
    <h2 class="screen-title">Victory — the water settles</h2>
    <p class="screen-sub">You salvage ${reward.gold} gold. Choose a card for your deck, or skip for +6 gold. Flood carried onward: ${run.carriedFlood}.</p>
    ${relic}
    <div class="choice-row">${cards}</div>
    <button class="ghost-btn" data-action="reward-skip">Skip (+6 gold)</button>
  </div>`;
}

export function restHTML(run, ui) {
  const upgradable = run.deck.filter((inst) => !inst.upgraded && CARD_BY_ID[inst.id].up);
  const list = ui.restMode === 'upgrade'
    ? `<div class="deck-grid">${upgradable.map((inst) => cardHTML(inst, { action: 'rest-upgrade-pick', small: true })).join('') || '<p>No card can be upgraded.</p>'}</div>`
    : `<div class="choice-row">
        <button class="big-btn" data-action="rest-heal">Rest (heal ${Math.floor(run.maxHp * 0.3)} HP)</button>
        <button class="big-btn alt" data-action="rest-upgrade-open">Smith (upgrade a card)</button>
      </div>`;
  return `${topBarHTML(run, ui)}<div class="screen rest-screen">
    <h2 class="screen-title">A dry ledge</h2>
    <p class="screen-sub">For a moment the tide cannot reach you. HP ${run.hp}/${run.maxHp}.</p>
    ${list}
  </div>`;
}

export function shopHTML(run, ui) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => item.sold
    ? '<div class="card sold-card">SOLD</div>'
    : cardHTML(item.inst, { index: i, action: 'shop-buy-card', price: item.price, playable: run.gold >= item.price })).join('');
  const relicBlock = shop.relic && !shop.relicSold
    ? `<button class="shop-item" data-action="shop-buy-relic" ${run.gold < shop.relicPrice ? 'disabled' : ''}><strong>${esc(RELICS[shop.relic].name)}</strong><span>${esc(RELICS[shop.relic].text)}</span><em>${shop.relicPrice} gold</em></button>`
    : '<div class="shop-item sold">Relic sold</div>';
  const removeBlock = ui.shopMode === 'remove'
    ? `<div class="deck-grid">${run.deck.map((inst) => cardHTML(inst, { action: 'shop-remove-pick', small: true })).join('')}</div>`
    : `<button class="shop-item" data-action="shop-remove-open" ${shop.removed || run.gold < shop.removePrice ? 'disabled' : ''}><strong>Remove a card</strong><span>Thin your deck for good.</span><em>${shop.removed ? 'done' : `${shop.removePrice} gold`}</em></button>`;
  return `${topBarHTML(run, ui)}<div class="screen shop-screen">
    <h2 class="screen-title">The Floating Market</h2>
    <p class="screen-sub">You carry ${run.gold} gold. The merchant rows with the tide and will not wait forever.</p>
    <div class="choice-row">${cards}</div>
    <div class="shop-row">${relicBlock}${removeBlock}
      <button class="shop-item" data-action="shop-heal" ${shop.healed || run.gold < shop.healPrice ? 'disabled' : ''}><strong>Hot broth</strong><span>Heal ${shop.healAmount} HP.</span><em>${shop.healed ? 'done' : `${shop.healPrice} gold`}</em></button>
    </div>
    <button class="ghost-btn" data-action="shop-leave">Leave the market</button>
  </div>`;
}

export function eventHTML(run, ui) {
  const ev = run.event;
  const body = ev.resolvedText
    ? `<p class="event-result">${esc(ev.resolvedText)}</p><button class="big-btn" data-action="event-leave">Continue</button>`
    : `<div class="event-choices">${ev.def.choices.map((choice, i) => `<button class="event-choice" data-action="event-choice" data-index="${i}">${esc(choice.label)}</button>`).join('')}</div>`;
  return `${topBarHTML(run, ui)}<div class="screen event-screen">
    <h2 class="screen-title">${esc(ev.def.title)}</h2>
    <p class="event-text">${esc(ev.def.text)}</p>
    ${body}
  </div>`;
}

export function endHTML(run, ui) {
  const win = run.victory;
  return `<div class="screen end-screen ${win ? 'victory' : 'defeat'}">
    <div class="end-art">${creatureSVG(win ? 'god' : 'wraith', win ? 195 : 280, win)}</div>
    <h1 class="end-title">${win ? 'THE TIDE RECEDES' : 'THE TIDE TAKES YOU'}</h1>
    <p class="end-text">${win
      ? 'THE DROWNED GOD sinks back into its dream, and for the first time in a hundred years the coast sees dry stone. You walk out of the water carrying every card you chose.'
      : 'The water closes over the last of your strength. Somewhere below, your deck drifts down to join the others.'}</p>
    <div class="end-stats">
      <span>Act reached: ${run.act}</span><span>Floors: ${run.floor}</span><span>Fights: ${run.stats.fights}</span>
      <span>Elites felled: ${run.stats.elites}</span><span>Cards in deck: ${run.deck.length}</span><span>Relics: ${run.relics.length}</span>
      <span>Seed: ${esc(String(run.seed))}</span>
    </div>
    <div class="title-controls">
      <button class="big-btn" data-action="restart">New Run (random seed)</button>
      <button class="ghost-btn" data-action="restart-same">Retry seed ${esc(String(run.seed))}</button>
    </div>
  </div>`;
}

export function deckModalHTML(run) {
  const cards = run.deck.map((inst) => cardHTML(inst, { small: true })).join('');
  return `<div class="modal-backdrop" data-action="close-modal"><div class="modal deck-modal" data-stop="1">
    <h3>Your deck (${run.deck.length} cards)</h3>
    <div class="deck-grid">${cards}</div>
    <button class="ghost-btn" data-action="close-modal">Close</button>
  </div></div>`;
}

export function helpModalHTML() {
  return `<div class="modal-backdrop" data-action="close-modal"><div class="modal help-modal" data-stop="1">
    <h3>How to play TIDEBOUND</h3>
    <p><strong>The one rule:</strong> every card you play raises the Flood by 1. The Flood zone rewrites combat:</p>
    <ul>
      <li><strong>Dry (0-2):</strong> normal combat.</li>
      <li><strong>Rising (3-5):</strong> Tide cards cost 1 less Energy.</li>
      <li><strong>Flooded (6-8):</strong> enemies gain no Block; non-aquatic enemies drown for 3 each turn.</li>
      <li><strong>Drowned (9+):</strong> aquatic enemies gain Strength each turn; your Block gains are halved.</li>
    </ul>
    <p>Half the Flood you end a fight with stands in the next room, so Drain cards and restraint matter as much as damage.</p>
    <p><strong>Combat:</strong> you have 3 Energy and draw 5 cards each turn. Enemy intents show what they will do next — plan your Block around them. Weak reduces attack damage by 25%; Vulnerable increases damage taken by 50%; Poison ticks down each turn. Block expires at the start of your turn unless you hold Still Waters.</p>
    <p><strong>The run:</strong> pick a path through each act's map — fights, elites (relics), rest ledges (heal or upgrade), the floating market, and shrines. Beat the boss of Act III to win. Death ends the run.</p>
    <p><strong>Controls:</strong> click a card then a target; keys 1-9 select, arrows + Enter target, Space ends the turn, Esc cancels.</p>
    <button class="ghost-btn" data-action="close-modal">Close</button>
  </div></div>`;
}
