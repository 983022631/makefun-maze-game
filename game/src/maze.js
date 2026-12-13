// Maze generation and pathfinding.
// Recursive-backtracker carving, a little braiding (loops, so a wrong
// turn is a detour rather than a dead stop), then placement of the key,
// exit, gems, spikes and sentries at honest distances from the start.

import { makeRng } from './random.js';

export const DIRS = [
  { x: 1, y: 0, wall: 'e', opposite: 'w', name: 'right' },
  { x: -1, y: 0, wall: 'w', opposite: 'e', name: 'left' },
  { x: 0, y: 1, wall: 's', opposite: 'n', name: 'down' },
  { x: 0, y: -1, wall: 'n', opposite: 's', name: 'up' },
];

export function generateMaze(level, seedText) {
  const rng = makeRng(seedText);
  const { cols, rows } = level;
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, s: true, e: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];

  // Carve a perfect maze.
  const stack = [at(0, 0)];
  stack[0].seen = true;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const n = at(cell.x + d.x, cell.y + d.y);
      return n && !n.seen;
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = rng.pick(options);
    const next = at(cell.x + dir.x, cell.y + dir.y);
    cell.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.seen = true;
    stack.push(next);
  }

  // Braid: knock through some dead-end walls to make loops.
  for (const cell of cells) {
    const closed = DIRS.filter((d) => cell.walls[d.wall] && at(cell.x + d.x, cell.y + d.y));
    const openCount = 4 - closed.length;
    if (openCount === 1 && closed.length && rng.next() < level.braid * 4) {
      const dir = rng.pick(closed);
      cell.walls[dir.wall] = false;
      at(cell.x + dir.x, cell.y + dir.y).walls[dir.opposite] = false;
    }
  }

  const start = { x: 0, y: rows - 1 };
  const dist = distancesFrom(cells, cols, rows, start);
  const byDistance = cells
    .map((c) => ({ x: c.x, y: c.y, d: dist[c.y * cols + c.x] }))
    .sort((a, b) => b.d - a.d);

  // Exit: the farthest cell from the start. Key: far, but not beside it.
  const exit = { x: byDistance[0].x, y: byDistance[0].y };
  const keyPool = byDistance.filter((c) =>
    c.d > byDistance[0].d * 0.45 &&
    Math.abs(c.x - exit.x) + Math.abs(c.y - exit.y) > 4);
  const keyCell = keyPool[rng.int(Math.max(1, Math.min(24, keyPool.length)))];
  const key = { x: keyCell.x, y: keyCell.y };

  const taken = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`, `${key.x},${key.y}`]);
  const scatter = (count, minDist) => {
    const pool = rng.shuffle(cells.filter((c) =>
      dist[c.y * cols + c.x] >= minDist && !taken.has(`${c.x},${c.y}`)));
    const chosen = pool.slice(0, count).map((c) => ({ x: c.x, y: c.y }));
    for (const c of chosen) taken.add(`${c.x},${c.y}`);
    return chosen;
  };

  return {
    cols, rows, cells, start, exit, key,
    gems: scatter(level.gems, 4),
    spikes: scatter(level.spikes, 6),
    sentrySpawns: scatter(level.sentries, Math.floor(cols * 0.55)),
    parSteps: dist[exit.y * cols + exit.x],
  };
}

export function neighbours(cells, cols, rows, cell) {
  const out = [];
  for (const d of DIRS) {
    if (cell.walls[d.wall]) continue;
    const nx = cell.x + d.x, ny = cell.y + d.y;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    out.push({ cell: cells[ny * cols + nx], dir: d });
  }
  return out;
}

export function distancesFrom(cells, cols, rows, from) {
  const dist = new Array(cols * rows).fill(Infinity);
  dist[from.y * cols + from.x] = 0;
  const queue = [cells[from.y * cols + from.x]];
  while (queue.length) {
    const cell = queue.shift();
    for (const { cell: n } of neighbours(cells, cols, rows, cell)) {
      const i = n.y * cols + n.x;
      if (dist[i] === Infinity) {
        dist[i] = dist[cell.y * cols + cell.x] + 1;
        queue.push(n);
      }
    }
  }
  return dist;
}

// Shortest open path between two cells, as a list of cells (for the
// compass hint, click-to-walk and hunting sentries).
export function findPath(maze, from, to, avoid = null) {
  const { cells, cols, rows } = maze;
  const prev = new Map();
  const seen = new Set([`${from.x},${from.y}`]);
  const queue = [cells[from.y * cols + from.x]];
  while (queue.length) {
    const cell = queue.shift();
    if (cell.x === to.x && cell.y === to.y) break;
    for (const { cell: n } of neighbours(cells, cols, rows, cell)) {
      const id = `${n.x},${n.y}`;
      if (seen.has(id)) continue;
      if (avoid && avoid.has(id) && !(n.x === to.x && n.y === to.y)) continue;
      seen.add(id);
      prev.set(id, cell);
      queue.push(n);
    }
  }
  if (!seen.has(`${to.x},${to.y}`)) return [];
  const path = [];
  let cur = cells[to.y * cols + to.x];
  while (cur && !(cur.x === from.x && cur.y === from.y)) {
    path.unshift({ x: cur.x, y: cur.y });
    cur = prev.get(`${cur.x},${cur.y}`);
  }
  return path;
}
