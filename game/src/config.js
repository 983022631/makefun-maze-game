// Lantern Labyrinth tuning: level sizes, clocks, tools and the palette.
// One clear job: every number the other modules agree on lives here.

export const VIEW = { width: 1280, height: 720 };
export const PANEL_X = 958;          // right-hand map / run panel starts here
export const BOARD = { x: 344, y: 96, size: 592 }; // square maze board, px

export const PALETTE = {
  ink: '#0b1020', panel: '#131a30', panelEdge: '#2a3760',
  floorA: '#1c2747', floorB: '#18223e', wall: '#3d5a99', wallTop: '#5f83c4',
  wallShade: '#24365f', gold: '#ffc94d', gem: '#4fe3c1', key: '#ffd76a',
  exit: '#7dff8a', danger: '#ff5d6c', player: '#ffe9b0', cloak: '#ff8a4d',
  sentry: '#c44dff', text: '#eef2ff', dim: '#9fb0d8', fog: 'rgba(4,6,16,0.66)',
};

// Each level: grid cells, seconds on the clock, sentries, spikes, gems.
// Mazes get harder for a reason: bigger grids, tighter clocks, more patrols.
export const LEVELS = [
  { cols: 15, rows: 15, seconds: 110, sentries: 1, spikes: 4,  gems: 8,  braid: 0.10, name: 'Ember Court' },
  { cols: 19, rows: 19, seconds: 140, sentries: 2, spikes: 8,  gems: 11, braid: 0.08, name: 'Cistern Walk' },
  { cols: 23, rows: 23, seconds: 175, sentries: 3, spikes: 13, gems: 14, braid: 0.06, name: 'The Sunken Arcade' },
  { cols: 27, rows: 27, seconds: 215, sentries: 4, spikes: 19, gems: 17, braid: 0.05, name: 'Vault of Bells' },
  { cols: 31, rows: 31, seconds: 260, sentries: 5, spikes: 26, gems: 20, braid: 0.04, name: 'The Last Lantern' },
];

export const SCORE = { gem: 50, key: 150, flare: 0, hintCost: 40, secondLeft: 5, heart: 100 };
export const PLAYER_SPEED = 5.2;      // cells per second
export const SPRINT_SPEED = 7.6;
export const SENTRY_SPEED = 2.15;     // cells per second, slower than you
export const SENTRY_SIGHT = 5;        // cells: inside this, a sentry hunts
export const START_HEARTS = 3;
export const START_FLARES = 2;
