// render.js — everything the player sees: code-drawn SVG creatures and card
// art, card faces, the Flood gauge, the branching map and each screen's
// markup. Rendering is string-building; main.js owns state and input.

import { CARD_TYPES, cardDef, describeCard, effectiveFx } from './cards.js';
import { ENEMY_BY_ID, intentLabel } from './enemies.js';
import { floodZone } from './combat.js';
import { NODE_TYPES } from './mapgen.js';
import { RELIC_BY_ID } from './run.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function eyes(cx, cy, gap, r, color = '#12242e') {
  return `<circle cx="${cx - gap}" cy="${cy}" r="${r}" fill="${color}"/><circle cx="${cx + gap}" cy="${cy}" r="${r}" fill="${color}"/>`;
}

export function creatureSVG(enemy, size = 150) {
  const def = ENEMY_BY_ID[enemy.id] || enemy;
  const [main, dark] = def.palette;
  const shape = def.shape;
  let body = '';
  switch (shape) {
    case 'crab':
      body = `<ellipse cx="60" cy="68" rx="34" ry="24" fill="${main}"/><circle cx="22" cy="52" r="13" fill="${dark}"/><circle cx="98" cy="52" r="13" fill="${dark}"/><path d="M30 86 L18 100 M48 90 L42 104 M72 90 L78 104 M90 86 L102 100" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>${eyes(60, 60, 11, 4)}`;
      break;
    case 'gull':
      body = `<ellipse cx="60" cy="66" rx="30" ry="20" fill="${main}"/><path d="M34 58 Q10 30 4 44 Q22 66 36 70 Z" fill="${dark}"/><path d="M86 58 Q110 30 116 44 Q98 66 84 70 Z" fill="${dark}"/><circle cx="60" cy="44" r="13" fill="${main}"/><path d="M60 48 L76 54 L60 58 Z" fill="#e8a33d"/>${eyes(60, 42, 6, 3)}`;
      break;
    case 'kelp':
      body = `<path d="M60 100 Q40 70 54 44 Q66 22 52 8 Q78 20 72 46 Q86 70 70 100 Z" fill="${main}"/><path d="M44 100 Q34 76 44 56" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/>${eyes(60, 52, 8, 3.5)}`;
      break;
    case 'brute':
      body = `<rect x="28" y="34" width="64" height="58" rx="14" fill="${main}"/><circle cx="40" cy="44" r="7" fill="${dark}"/><circle cx="80" cy="40" r="6" fill="${dark}"/><circle cx="86" cy="66" r="8" fill="${dark}"/><rect x="18" y="52" width="14" height="34" rx="7" fill="${dark}"/><rect x="88" y="52" width="14" height="34" rx="7" fill="${dark}"/>${eyes(60, 56, 10, 4)}<path d="M50 76 L70 76" stroke="#12242e" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'eel':
      body = `<path d="M14 78 Q44 40 70 62 Q96 84 108 44" stroke="${main}" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M14 78 Q44 40 70 62" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.5"/><circle cx="108" cy="42" r="11" fill="${main}"/>${eyes(110, 40, 4, 2.5)}`;
      break;
    case 'lantern':
      body = `<ellipse cx="58" cy="68" rx="34" ry="24" fill="${main}"/><path d="M88 62 L112 46 L110 84 Z" fill="${dark}"/><path d="M58 44 Q66 24 84 20" stroke="${dark}" stroke-width="4" fill="none"/><circle cx="88" cy="20" r="8" fill="#ffe9a3"/><path d="M36 76 L52 76 L44 84 Z M56 76 L72 76 L64 84 Z" fill="#fff"/>${eyes(44, 62, 6, 3.5)}`;
      break;
    case 'wraith':
      body = `<path d="M60 12 Q92 30 90 62 L84 96 L72 82 L60 98 L48 82 L36 96 L30 62 Q28 30 60 12 Z" fill="${main}" opacity="0.92"/><circle cx="60" cy="46" r="16" fill="${dark}" opacity="0.35"/>${eyes(60, 46, 8, 4, '#eaffff')}`;
      break;
    case 'shell':
      body = `<path d="M22 84 Q22 40 60 36 Q98 40 98 84 Z" fill="${main}"/><path d="M36 84 Q38 54 60 50 Q82 54 84 84" stroke="${dark}" stroke-width="5" fill="none"/><rect x="30" y="84" width="60" height="10" rx="5" fill="${dark}"/>${eyes(60, 66, 9, 3.5)}`;
      break;
    case 'maw':
      body = `<circle cx="60" cy="62" r="36" fill="${main}"/><path d="M28 62 Q60 92 92 62 Q60 74 28 62 Z" fill="#12242e"/><path d="M36 66 L42 76 L48 67 M58 70 L64 80 L70 69 M78 66 L84 74 L88 64" fill="#fff"/><path d="M40 34 Q60 20 80 34" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/>${eyes(60, 44, 12, 4, '#ffe9a3')}`;
      break;
    case 'priest':
      body = `<path d="M60 14 L84 44 L80 98 L40 98 L36 44 Z" fill="${main}"/><path d="M60 14 L84 44 L36 44 Z" fill="${dark}"/><circle cx="60" cy="56" r="13" fill="#e8f4f8"/>${eyes(60, 54, 5, 2.5)}<rect x="56" y="72" width="8" height="18" fill="${dark}"/>`;
      break;
    case 'golem':
      body = `<rect x="26" y="30" width="68" height="62" rx="10" fill="${main}"/><path d="M26 52 L94 52 M44 30 L44 92 M76 30 L76 92" stroke="${dark}" stroke-width="4"/><circle cx="60" cy="66" r="9" fill="#ffe9a3"/>${eyes(60, 42, 10, 3.5)}`;
      break;
    case 'master':
      body = `<rect x="30" y="40" width="60" height="54" rx="10" fill="${main}"/><rect x="44" y="16" width="32" height="26" rx="5" fill="${dark}"/><circle cx="60" cy="29" r="7" fill="#ffe9a3"/><rect x="14" y="56" width="16" height="30" rx="8" fill="${dark}"/><rect x="90" y="56" width="16" height="30" rx="8" fill="${dark}"/>${eyes(60, 58, 10, 4)}<path d="M48 78 L72 78" stroke="#12242e" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'mother':
      body = `<path d="M20 84 Q50 30 84 58 Q104 76 112 40" stroke="${main}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M30 92 Q52 66 74 84" stroke="${dark}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="112" cy="38" r="13" fill="${main}"/><circle cx="34" cy="52" r="7" fill="${dark}"/><circle cx="52" cy="40" r="6" fill="${dark}"/>${eyes(114, 36, 4, 2.5, '#ffe9a3')}`;
      break;
    case 'bell':
      body = `<path d="M60 18 Q84 30 84 58 L88 78 L32 78 L36 58 Q36 30 60 18 Z" fill="${main}"/><rect x="30" y="78" width="60" height="8" rx="4" fill="${dark}"/><circle cx="60" cy="94" r="7" fill="${dark}"/><rect x="54" y="8" width="12" height="12" rx="3" fill="${dark}"/>${eyes(60, 52, 9, 3.5)}`;
      break;
    case 'warden':
      body = `<rect x="28" y="36" width="64" height="58" rx="12" fill="${main}"/><path d="M40 36 L46 14 L60 30 L74 14 L80 36 Z" fill="${dark}"/><rect x="12" y="54" width="16" height="36" rx="8" fill="${dark}"/><rect x="92" y="54" width="16" height="36" rx="8" fill="${dark}"/>${eyes(60, 56, 11, 4.5, '#ffe9a3')}<path d="M46 80 L74 80" stroke="#12242e" stroke-width="5" stroke-linecap="round"/>`;
      break;
    case 'admiral':
      body = `<path d="M60 16 L86 44 L80 98 L40 98 L34 44 Z" fill="${main}"/><path d="M34 44 L86 44 L78 30 L42 30 Z" fill="${dark}"/><circle cx="60" cy="58" r="14" fill="#dbeafe"/>${eyes(60, 56, 5, 2.5)}<path d="M44 80 L76 80 M48 88 L72 88" stroke="#ffe9a3" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'god':
      body = `<circle cx="60" cy="56" r="38" fill="${main}"/><path d="M22 56 Q4 30 18 14 Q34 34 36 52 Z M98 56 Q116 30 102 14 Q86 34 84 52 Z" fill="${dark}"/><circle cx="60" cy="50" r="17" fill="#eafffb"/><circle cx="60" cy="50" r="8" fill="#12242e"/><path d="M36 84 Q60 98 84 84" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M28 96 Q60 108 92 96" stroke="${main}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      break;
    default:
      body = `<circle cx="60" cy="60" r="34" fill="${main}"/>${eyes(60, 56, 10, 4)}`;
  }
  return `<svg viewBox="0 0 120 112" width="${size}" height="${Math.round(size * 0.93)}" aria-hidden="true">${body}</svg>`;
}

export function playerSVG(size = 150) {
  return `<svg viewBox="0 0 120 112" width="${size}" height="${Math.round(size * 0.93)}" aria-hidden="true">
    <path d="M60 14 L86 44 L80 100 L40 100 L34 44 Z" fill="#2e7d9b"/>
    <path d="M60 14 L86 44 L34 44 Z" fill="#175a73"/>
    <circle cx="60" cy="56" r="14" fill="#f2d5b8"/>
    ${eyes(60, 54, 5, 2.5)}
    <path d="M86 60 L104 34" stroke="#c9a86a" stroke-width="6" stroke-linecap="round"/>
    <path d="M104 34 L98 24 L110 26 Z" fill="#d9d9d9"/>
    <rect x="46" y="76" width="28" height="7" rx="3" fill="#c9a86a"/>
  </svg>`;
}

const CARD_ART = {
  blade: '<path d="M20 44 L44 20 L50 14 L46 28 L24 48 Z" fill="#d9e6ec"/><rect x="14" y="44" width="12" height="6" rx="2" transform="rotate(45 20 47)" fill="#c9a86a"/>',
  shield: '<path d="M32 10 L50 16 L50 32 Q50 46 32 54 Q14 46 14 32 L14 16 Z" fill="#7fb3c9"/><path d="M32 16 L44 20 L44 32 Q44 42 32 48 Q20 42 20 32 L20 20 Z" fill="#a8d0e2"/>',
  surge: '<path d="M8 40 Q20 18 32 34 Q44 50 56 28 L56 52 L8 52 Z" fill="#3fb6d9"/><path d="M8 46 Q20 30 32 42 Q44 54 56 38" stroke="#bdeffc" stroke-width="4" fill="none"/>',
  cleave: '<path d="M12 48 Q32 8 52 48" stroke="#d9e6ec" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M46 18 L54 30 L42 30 Z" fill="#d9e6ec"/>',
  shove: '<path d="M14 32 L40 32 M32 20 L44 32 L32 44" stroke="#e8a33d" stroke-width="7" fill="none" stroke-linecap="round"/>',
  ebb: '<path d="M8 24 Q20 38 32 26 Q44 14 56 30" stroke="#3fb6d9" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M8 40 Q20 52 32 42 Q44 32 56 44" stroke="#7fd4ef" stroke-width="5" fill="none" stroke-linecap="round"/>',
  spray: '<circle cx="20" cy="24" r="5" fill="#7fd4ef"/><circle cx="36" cy="16" r="4" fill="#3fb6d9"/><circle cx="48" cy="28" r="5" fill="#7fd4ef"/><circle cx="28" cy="40" r="4" fill="#3fb6d9"/><circle cx="44" cy="44" r="3" fill="#bdeffc"/>',
  bucket: '<path d="M18 24 L46 24 L42 52 L22 52 Z" fill="#9aa5ad"/><path d="M18 24 Q32 10 46 24" stroke="#c9a86a" stroke-width="4" fill="none"/><path d="M20 32 Q32 26 44 32" stroke="#3fb6d9" stroke-width="4" fill="none"/>',
  net: '<path d="M14 14 L50 50 M50 14 L14 50 M32 10 L32 54 M10 32 L54 32" stroke="#c9b896" stroke-width="3"/><circle cx="32" cy="32" r="20" stroke="#c9b896" stroke-width="3" fill="none"/>',
  flask: '<path d="M28 10 L36 10 L36 24 L46 44 Q48 54 38 54 L26 54 Q16 54 18 44 L28 24 Z" fill="#7fd4ef"/><rect x="26" y="6" width="12" height="6" rx="2" fill="#c9a86a"/>',
  paddle: '<path d="M40 8 L52 20 L34 38 L22 26 Z" fill="#c98a5a"/><rect x="16" y="38" width="10" height="18" rx="3" transform="rotate(45 21 47)" fill="#8f5f33"/>',
  undertow: '<path d="M8 20 Q32 34 56 20 L56 34 Q32 48 8 34 Z" fill="#2b7fa3"/><path d="M20 44 L32 54 L44 44" stroke="#bdeffc" stroke-width="5" fill="none" stroke-linecap="round"/>',
  wind: '<path d="M10 26 Q30 14 48 26 M10 38 Q28 28 54 38 M16 50 Q30 42 44 50" stroke="#d9e6ec" stroke-width="5" fill="none" stroke-linecap="round"/>',
  crush: '<path d="M10 50 L32 12 L54 50 Z" fill="#3fb6d9"/><path d="M20 50 L32 28 L44 50 Z" fill="#bdeffc"/>',
  whirl: '<path d="M32 10 Q54 24 46 40 Q40 52 28 48 Q18 44 22 32 Q26 22 36 26" stroke="#7fd4ef" stroke-width="6" fill="none" stroke-linecap="round"/>',
  harpoon: '<path d="M14 50 L44 20" stroke="#c9a86a" stroke-width="5" stroke-linecap="round"/><path d="M44 20 L50 10 L54 22 L44 26 Z" fill="#d9e6ec"/><path d="M14 50 Q10 40 16 34" stroke="#9aa5ad" stroke-width="3" fill="none"/>',
  barnacle: '<circle cx="24" cy="36" r="12" fill="#9aa5ad"/><circle cx="42" cy="28" r="9" fill="#7d8aa0"/><circle cx="40" cy="44" r="8" fill="#9aa5ad"/><circle cx="24" cy="36" r="5" fill="#44506a"/>',
  current: '<path d="M8 22 Q24 34 40 22 Q50 14 58 22 M8 38 Q24 50 40 38 Q50 30 58 38" stroke="#3fb6d9" stroke-width="6" fill="none" stroke-linecap="round"/>',
  sluice: '<rect x="12" y="14" width="40" height="36" rx="4" fill="#7d8aa0"/><path d="M12 26 L52 26 M12 38 L52 38" stroke="#44506a" stroke-width="4"/><path d="M20 50 L20 58 M32 50 L32 58 M44 50 L44 58" stroke="#3fb6d9" stroke-width="4" stroke-linecap="round"/>',
  eel: '<path d="M10 42 Q28 18 44 32 Q54 42 56 22" stroke="#a06fd0" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="56" cy="20" r="6" fill="#a06fd0"/>',
  kelp: '<path d="M32 54 Q20 36 30 20 Q38 8 30 4 Q48 12 42 28 Q50 42 40 54 Z" fill="#5fae7a"/><circle cx="30" cy="30" r="3" fill="#b6e3c4"/>',
  bulwark: '<rect x="12" y="16" width="40" height="36" rx="6" fill="#7fb3c9"/><path d="M12 28 L52 28 M12 40 L52 40 M24 16 L24 52 M40 16 L40 52" stroke="#4a7d96" stroke-width="3"/>',
  riposte: '<path d="M32 10 L48 16 L48 30 Q48 42 32 50 Q16 42 16 30 L16 16 Z" fill="#7fb3c9"/><path d="M24 44 L44 20" stroke="#d9e6ec" stroke-width="5" stroke-linecap="round"/>',
  drag: '<path d="M12 18 Q32 30 52 18" stroke="#3fb6d9" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M32 30 L32 48 M24 42 L32 50 L40 42" stroke="#bdeffc" stroke-width="5" fill="none" stroke-linecap="round"/>',
  rally: '<path d="M20 54 L20 12 L46 20 L20 30" fill="#e86a4a"/><rect x="17" y="10" width="5" height="46" fill="#c9a86a"/>',
  deluge: '<path d="M6 34 Q18 12 30 26 Q42 40 58 18 L58 54 L6 54 Z" fill="#2b7fa3"/><path d="M6 44 Q18 28 30 38 Q42 48 58 32" stroke="#bdeffc" stroke-width="4" fill="none"/>',
  maelstrom: '<path d="M32 8 Q56 20 50 38 Q46 52 30 50 Q16 48 18 34 Q20 22 32 26 Q42 30 38 38" stroke="#3fb6d9" stroke-width="6" fill="none" stroke-linecap="round"/>',
  leviathan: '<path d="M8 40 Q24 16 44 26 Q58 34 56 44 Q40 52 22 48 Q10 46 8 40 Z" fill="#4a7ad9"/><circle cx="46" cy="32" r="3" fill="#ffe9a3"/><path d="M14 26 Q20 12 30 16" stroke="#4a7ad9" stroke-width="5" fill="none" stroke-linecap="round"/>',
  still: '<path d="M8 30 Q20 24 32 30 Q44 36 56 30" stroke="#7fd4ef" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="32" cy="16" r="7" fill="#ffe9a3"/>',
  engine: '<circle cx="32" cy="32" r="13" fill="#c9a86a"/><circle cx="32" cy="32" r="6" fill="#175a73"/><path d="M32 8 L32 16 M32 48 L32 56 M8 32 L16 32 M48 32 L56 32 M15 15 L21 21 M43 43 L49 49 M49 15 L43 21 M21 43 L15 49" stroke="#c9a86a" stroke-width="5" stroke-linecap="round"/>',
  moon: '<path d="M42 10 Q20 20 24 38 Q28 54 46 54 Q32 44 34 30 Q36 16 42 10 Z" fill="#ffe9a3"/>',
  aegis: '<path d="M32 8 L52 15 L52 32 Q52 48 32 56 Q12 48 12 32 L12 15 Z" fill="#bdeffc"/><circle cx="32" cy="30" r="9" fill="#3fb6d9"/>',
  hook: '<path d="M38 8 L38 36 Q38 52 24 50 Q12 48 14 36" stroke="#d9e6ec" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M38 8 L46 16 L38 20 Z" fill="#d9e6ec"/>',
  gate: '<rect x="10" y="12" width="44" height="30" rx="4" fill="#7d8aa0"/><path d="M18 42 L18 54 M32 42 L32 56 M46 42 L46 54" stroke="#3fb6d9" stroke-width="5" stroke-linecap="round"/><path d="M10 24 L54 24" stroke="#44506a" stroke-width="4"/>',
  breath: '<circle cx="24" cy="34" r="10" fill="#bdeffc"/><circle cx="42" cy="24" r="7" fill="#7fd4ef"/><circle cx="44" cy="42" r="5" fill="#d9f6ff"/>',
  anchor: '<path d="M32 10 L32 46 M20 20 L44 20 M14 36 Q16 52 32 52 Q48 52 50 36 M14 36 L10 46 M50 36 L54 46" stroke="#9aa5ad" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="32" cy="12" r="5" stroke="#9aa5ad" stroke-width="4" fill="none"/>',
  curse: '<path d="M18 12 L46 12 L42 52 L22 52 Z" fill="#5a6b5a"/><path d="M24 24 Q32 30 40 24 M24 36 Q32 42 40 36" stroke="#2e3d2e" stroke-width="4" fill="none"/>',
  silt: '<ellipse cx="32" cy="42" rx="20" ry="9" fill="#8a7a5a"/><path d="M18 36 Q32 28 46 36" stroke="#6f5a35" stroke-width="4" fill="none"/>',
  wave: '<path d="M6 36 Q18 18 32 30 Q46 42 58 24" stroke="#3fb6d9" stroke-width="6" fill="none" stroke-linecap="round"/>',
};

export function cardArtSVG(artKey) {
  return `<svg viewBox="0 0 64 64" class="card-art" aria-hidden="true">${CARD_ART[artKey] || CARD_ART.wave}</svg>`;
}

export function cardHTML(instance, opts = {}) {
  const def = cardDef(instance);
  const cost = opts.cost !== undefined ? opts.cost : (def.cost < 0 ? '—' : def.cost);
  const classes = ['card', `rarity-${def.rarity}`, `type-${def.type}`];
  if (opts.selected) classes.push('selected');
  if (opts.unplayable) classes.push('unplayable');
  if (opts.discounted) classes.push('discounted');
  const tideTag = def.tide ? '<span class="tide-tag">TIDE</span>' : '';
  return `<button type="button" class="${classes.join(' ')}" data-action="${opts.action || 'card'}" data-index="${opts.index ?? ''}" data-card="${def.id}" aria-label="${esc(def.name)}">
    <span class="card-cost">${cost}</span>
    <span class="card-name">${esc(def.name)}${instance.upgraded ? '+' : ''}</span>
    ${cardArtSVG(def.art)}
    <span class="card-type">${CARD_TYPES[def.type]}${tideTag}</span>
    <span class="card-text">${esc(describeCard(instance))}</span>
    ${opts.price !== undefined ? `<span class="card-price">${opts.price} gold</span>` : ''}
    ${opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : ''}
  </button>`;
}

export function floodGaugeHTML(flood) {
  const zone = floodZone(flood);
  const zones = [
    { name: 'Dry', range: '0–2', from: 0, to: 2 },
    { name: 'Rising', range: '3–5', from: 3, to: 5 },
    { name: 'Flooded', range: '6–8', from: 6, to: 8 },
    { name: 'Drowned', range: '9+', from: 9, to: 12 },
  ];
  const cells = zones.map((z) => {
    const active = zone.name === z.name;
    const fill = Math.max(0, Math.min(1, (flood - z.from + 1) / (z.to - z.from + 1)));
    return `<div class="flood-zone zone-${z.name.toLowerCase()} ${active ? 'active' : ''}">
      <div class="flood-fill" style="width:${Math.round(fill * 100)}%"></div>
      <span class="flood-zone-name">${z.name}</span><span class="flood-zone-range">${z.range}</span>
    </div>`;
  }).join('');
  return `<div class="flood-gauge" title="${esc(zone.note)}">
    <div class="flood-head"><span class="flood-title">FLOOD ${flood}</span><span class="flood-note">${esc(zone.note)}</span></div>
    <div class="flood-zones">${cells}</div>
  </div>`;
}

export function statusChips(entity, isPlayer = false) {
  const chips = [];
  if (entity.block > 0) chips.push(`<span class="chip chip-block">⛨ ${entity.block}</span>`);
  if (entity.str) chips.push(`<span class="chip chip-str">STR ${entity.str}</span>`);
  if (entity.dex) chips.push(`<span class="chip chip-dex">DEX ${entity.dex}</span>`);
  if (entity.weak > 0) chips.push(`<span class="chip chip-weak">Weak ${entity.weak}</span>`);
  if (entity.vuln > 0) chips.push(`<span class="chip chip-vuln">Vuln ${entity.vuln}</span>`);
  if (entity.poison > 0) chips.push(`<span class="chip chip-poison">Poison ${entity.poison}</span>`);
  if (isPlayer && entity.thorns > 0) chips.push(`<span class="chip chip-thorns">Thorns ${entity.thorns}</span>`);
  if (isPlayer && entity.retain) chips.push('<span class="chip chip-power">Stillwater</span>');
  if (isPlayer && entity.energyTurn > 0) chips.push(`<span class="chip chip-power">+${entity.energyTurn}⚡/turn</span>`);
  if (isPlayer && entity.drawTurn > 0) chips.push(`<span class="chip chip-power">+${entity.drawTurn} draw/turn</span>`);
  return chips.join('');
}

export function enemyHTML(enemy, index, opts = {}) {
  const def = ENEMY_BY_ID[enemy.id];
  const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const intent = enemy.alive ? intentLabel(enemy.intent, enemy) : '';
  const intentKind = enemy.intent ? enemy.intent.t : '';
  return `<div class="enemy ${enemy.alive ? '' : 'dead'} ${opts.targetable ? 'targetable' : ''} ${opts.targeted ? 'targeted' : ''} kind-${def.kind}" data-action="enemy" data-index="${index}" role="button" tabindex="-1" aria-label="${esc(enemy.name)}">
    ${enemy.alive ? `<div class="intent intent-${intentKind}">${esc(intent)}</div>` : ''}
    <div class="enemy-art">${creatureSVG(enemy, def.kind === 'boss' ? 152 : 116)}</div>
    <div class="enemy-name">${esc(enemy.name)}${enemy.aquatic ? ' <span class="aqua-tag">aquatic</span>' : ''}</div>
    <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div><span class="hp-text">${enemy.hp}/${enemy.maxHp}</span></div>
    <div class="chips">${statusChips(enemy)}</div>
    ${opts.floaters || ''}
  </div>`;
}

export function relicListHTML(run) {
  if (!run.relics.length) return '<span class="relic-none">No relics yet</span>';
  return run.relics.map((id) => `<span class="relic-chip" title="${esc(RELIC_BY_ID[id].desc)}">✦ ${esc(RELIC_BY_ID[id].name)}</span>`).join('');
}

export function mapHTML(run) {
  const map = run.map;
  const available = new Set((run.screen === 'map' ? availableIds(run) : []));
  const width = 760;
  const rowHeight = 57;
  const height = map.rows.length * rowHeight + 48;
  const pos = (node) => {
    const rowNodes = map.rows[node.row];
    const x = ((node.col + 1) / (rowNodes.length + 1)) * width;
    const y = height - 42 - node.row * rowHeight;
    return { x, y };
  };
  let edges = '';
  let nodes = '';
  for (const row of map.rows) {
    for (const node of row) {
      const from = pos(node);
      for (const nextId of node.next) {
        const target = map.rows.flat().find((n) => n.id === nextId);
        const to = pos(target);
        const walked = node.done && target.done;
        edges += `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" class="map-edge ${walked ? 'walked' : ''}"/>`;
      }
    }
  }
  for (const row of map.rows) {
    for (const node of row) {
      const p = pos(node);
      const type = NODE_TYPES[node.type];
      const isCurrent = map.currentId === node.id;
      const isAvailable = available.has(node.id);
      const cls = ['map-node', `node-${node.type}`];
      if (node.done) cls.push('done');
      if (isCurrent) cls.push('current');
      if (isAvailable) cls.push('available');
      nodes += `<g class="${cls.join(' ')}" data-action="${isAvailable ? 'node' : ''}" data-id="${node.id}" transform="translate(${p.x},${p.y})">
        <circle r="${node.type === 'boss' ? 24 : 19}"/>
        <text class="map-icon" text-anchor="middle" dy="6">${type.icon}</text>
        <text class="map-label" text-anchor="middle" dy="${node.type === 'boss' ? 40 : 34}">${type.label}</text>
      </g>`;
    }
  }
  return `<svg class="map-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Act ${map.act} map">${edges}${nodes}</svg>`;
}

function availableIds(run) {
  if (!run.map.currentId) return run.map.rows[0].map((n) => n.id);
  const current = run.map.rows.flat().find((n) => n.id === run.map.currentId);
  return current ? current.next : [];
}

export function deckListHTML(deck, opts = {}) {
  return deck.map((instance, i) => {
    const def = cardDef(instance);
    const disabled = opts.upgradeMode && (instance.upgraded || def.type === 'curse');
    return `<button type="button" class="deck-row ${disabled ? 'disabled' : ''}" data-action="${opts.action || ''}" data-index="${i}">
      <span class="deck-row-cost">${def.cost < 0 ? '—' : def.cost}</span>
      <span class="deck-row-name">${esc(def.name)}${instance.upgraded ? '+' : ''}</span>
      <span class="deck-row-type">${CARD_TYPES[def.type]}</span>
      <span class="deck-row-text">${esc(describeCard(instance))}</span>
    </button>`;
  }).join('');
}

export function fxSummary(instance) {
  return effectiveFx(instance);
}
