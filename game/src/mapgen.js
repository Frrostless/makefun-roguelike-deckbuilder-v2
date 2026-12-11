// mapgen.js — branching room maps: 7 rows of rooms per act, then the boss.
// Every node links to one or two nodes in the row above; the player picks a
// path room by room, so the road ahead is always visible.

export const ROOM_TYPES = {
  fight: { label: 'Fight', icon: 'FIGHT', color: '#e4572e' },
  elite: { label: 'Elite', icon: 'ELITE', color: '#b388ff' },
  rest: { label: 'Rest', icon: 'REST', color: '#4ecdc4' },
  shop: { label: 'Shop', icon: 'SHOP', color: '#ffd166' },
  event: { label: 'Shrine', icon: 'EVENT', color: '#8ecae6' },
  boss: { label: 'Boss', icon: 'BOSS', color: '#ff2e63' },
};

function roomTypeFor(rng, row, rows) {
  if (row === 0) return rng.chance(0.7) ? 'fight' : 'event';
  if (row === rows - 1) return rng.weighted([
    { value: 'rest', weight: 55 },
    { value: 'shop', weight: 25 },
    { value: 'fight', weight: 20 },
  ]);
  return rng.weighted([
    { value: 'fight', weight: 44 },
    { value: 'elite', weight: 13 },
    { value: 'rest', weight: 12 },
    { value: 'shop', weight: 10 },
    { value: 'event', weight: 21 },
  ]);
}

export function generateMap(rng, act) {
  const rows = 7;
  const nodes = [];
  const byRow = [];
  for (let row = 0; row < rows; row++) {
    const count = row === 0 ? 3 : rng.int(3, 4);
    const rowNodes = [];
    for (let col = 0; col < count; col++) {
      const node = {
        id: `a${act}r${row}c${col}`,
        row, col,
        type: roomTypeFor(rng, row, rows),
        next: [],
        visited: false,
      };
      nodes.push(node);
      rowNodes.push(node);
    }
    byRow.push(rowNodes);
  }
  const boss = { id: `a${act}boss`, row: rows, col: 0, type: 'boss', next: [], visited: false };
  nodes.push(boss);
  byRow.push([boss]);

  // Link each node upward: nearest column, plus sometimes a diagonal.
  for (let row = 0; row < rows; row++) {
    const above = byRow[row + 1];
    for (const node of byRow[row]) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.45)) node.next.push(sorted[1].id);
    }
    // Guarantee every node above is reachable from somewhere below.
    for (const up of above) {
      const linked = byRow[row].some((n) => n.next.includes(up.id));
      if (!linked) {
        const nearest = byRow[row].slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return { act, rows, nodes, byRow, bossId: boss.id };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

export function availableNodes(map, currentId) {
  if (!currentId) return map.byRow[0];
  const current = nodeById(map, currentId);
  return current.next.map((id) => nodeById(map, id)).filter(Boolean);
}
