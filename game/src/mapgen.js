// mapgen.js — branching room maps: 3 acts of 7 rows. Row 0 is always a
// fight, row 6 is the act boss, and the middle rows mix fights, elites,
// rest ledges, the floating market and shrine events. Edges always keep
// every node reachable from the row below it.

export const NODE_TYPES = {
  fight: { label: 'Fight', icon: '⚔' },
  elite: { label: 'Elite', icon: '☠' },
  rest: { label: 'Rest Ledge', icon: '✚' },
  shop: { label: 'Market', icon: '◈' },
  shrine: { label: 'Shrine', icon: '✦' },
  boss: { label: 'Boss', icon: '♛' },
};

const ROWS = 7;

function rollNodeType(rng, row) {
  if (row === 0) return 'fight';
  if (row === ROWS - 1) return 'boss';
  if (row === ROWS - 2) return rng.weighted([['rest', 55], ['fight', 30], ['shrine', 15]]);
  const entries = [['fight', 52], ['shrine', 12], ['shop', 12], ['rest', 10]];
  if (row >= 2) entries.push(['elite', 14]);
  return rng.weighted(entries);
}

export function generateMap(rng, act) {
  const rows = [];
  let idCounter = 0;
  for (let row = 0; row < ROWS; row++) {
    const count = row === ROWS - 1 ? 1 : rng.int(2, 4);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      nodes.push({
        id: `a${act}r${row}n${idCounter++}`,
        row,
        col,
        type: rollNodeType(rng, row),
        next: [],
        done: false,
      });
    }
    rows.push(nodes);
  }
  // Guarantee at least one rest and one shop somewhere in the middle rows.
  const middle = rows.slice(2, ROWS - 1).flat();
  if (!middle.some((n) => n.type === 'rest')) rng.pick(middle).type = 'rest';
  if (!middle.some((n) => n.type === 'shop')) rng.pick(middle.filter((n) => n.type !== 'rest')).type = 'shop';

  for (let row = 0; row < ROWS - 1; row++) {
    const current = rows[row];
    const nextRow = rows[row + 1];
    for (const node of current) {
      const targets = new Set();
      const nearest = Math.min(nextRow.length - 1, Math.round((node.col / Math.max(1, current.length - 1)) * (nextRow.length - 1)));
      targets.add(nextRow[nearest].id);
      if (rng.chance(0.55)) targets.add(rng.pick(nextRow).id);
      node.next = [...targets];
    }
    // Every node in the next row must be reachable from somewhere.
    for (const target of nextRow) {
      if (!current.some((n) => n.next.includes(target.id))) {
        rng.pick(current).next.push(target.id);
      }
    }
  }
  return { act, rows, currentId: null };
}

export function mapNode(map, id) {
  for (const row of map.rows) {
    const found = row.find((n) => n.id === id);
    if (found) return found;
  }
  return null;
}

export function availableNodes(map) {
  if (!map.currentId) return map.rows[0].slice();
  const current = mapNode(map, map.currentId);
  return current.next.map((id) => mapNode(map, id)).filter(Boolean);
}
