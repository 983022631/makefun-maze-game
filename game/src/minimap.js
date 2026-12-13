// The filling map and the run panel: explored corridors draw in as you
// walk, the exit and key appear once seen, and every number of the run
// (clock, steps, score, gems, hearts, tools) stays readable at a glance.

import { PALETTE, PANEL_X } from './config.js';

export function drawPanel(ctx, run, muted) {
  const x = PANEL_X, w = 1280 - PANEL_X - 26;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, 84, w, 604, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();

  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillText('MAP — fills as you go', x + 20, 122);
  drawMinimap(ctx, run, x + 20, 138, w - 40);

  const s = run.summary();
  const rows = [
    ['LEVEL', `${s.level} of 5`],
    ['TIME LEFT', `${s.timeLeft}s`],
    ['ELAPSED', `${s.time}s`],
    ['STEPS', `${s.steps}  (par ${s.par})`],
    ['EXPLORED', `${s.explored}%`],
    ['GEMS', `${s.gems} taken · ${run.gems.size} left`],
    ['KEY', run.hasKey ? 'IN HAND — exit open' : 'not yet'],
    ['HEARTS', '♥'.repeat(Math.max(0, s.hearts)) + '♡'.repeat(Math.max(0, 3 - s.hearts))],
    ['SCORE', `${s.score}`],
  ];
  let y = 138 + (w - 40) + 42;
  ctx.font = '700 19px system-ui, sans-serif';
  for (const [label, value] of rows) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(label, x + 20, y);
    ctx.fillStyle = label === 'TIME LEFT' && s.timeLeft <= 15 ? PALETTE.danger
      : label === 'KEY' && run.hasKey ? PALETTE.exit : PALETTE.text;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 20, y);
    ctx.textAlign = 'left';
    y += 30;
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`F flare (${run.flares}) · H compass (-40)`, x + 20, y + 4);
  ctx.fillText(`R restart · P pause · M ${muted ? 'unmute' : 'mute'}`, x + 20, y + 28);
}

export function drawMinimap(ctx, run, x, y, size) {
  const { cols, rows, cells } = run.maze;
  const cell = size / Math.max(cols, rows);
  ctx.fillStyle = '#0d1430';
  roundRect(ctx, x - 6, y - 6, size + 12, size + 12, 10); ctx.fill();
  for (const c of cells) {
    const id = `${c.x},${c.y}`;
    if (!run.explored.has(id)) continue;
    ctx.fillStyle = '#2c4478';
    ctx.fillRect(x + c.x * cell, y + c.y * cell, cell, cell);
    ctx.strokeStyle = '#7fa0dd';
    ctx.lineWidth = Math.max(1, cell * 0.16);
    ctx.beginPath();
    if (c.walls.n) { ctx.moveTo(x + c.x * cell, y + c.y * cell); ctx.lineTo(x + (c.x + 1) * cell, y + c.y * cell); }
    if (c.walls.s) { ctx.moveTo(x + c.x * cell, y + (c.y + 1) * cell); ctx.lineTo(x + (c.x + 1) * cell, y + (c.y + 1) * cell); }
    if (c.walls.w) { ctx.moveTo(x + c.x * cell, y + c.y * cell); ctx.lineTo(x + c.x * cell, y + (c.y + 1) * cell); }
    if (c.walls.e) { ctx.moveTo(x + (c.x + 1) * cell, y + c.y * cell); ctx.lineTo(x + (c.x + 1) * cell, y + (c.y + 1) * cell); }
    ctx.stroke();
  }
  const dot = (cx, cy, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x + (cx + 0.5) * cell, y + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (run.explored.has(`${run.maze.exit.x},${run.maze.exit.y}`)) dot(run.maze.exit.x, run.maze.exit.y, PALETTE.exit, cell * 0.42);
  if (!run.keyTaken && run.explored.has(`${run.maze.key.x},${run.maze.key.y}`)) dot(run.maze.key.x, run.maze.key.y, PALETTE.key, cell * 0.36);
  for (const s of run.sentries) {
    if (run.explored.has(`${Math.floor(s.x)},${Math.floor(s.y)}`)) dot(s.x - 0.5, s.y - 0.5, PALETTE.sentry, cell * 0.3);
  }
  dot(run.player.x - 0.5, run.player.y - 0.5, PALETTE.gold, cell * 0.44);
  ctx.strokeStyle = '#0b1020'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + run.player.x * cell, y + run.player.y * cell, cell * 0.44, 0, Math.PI * 2);
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
