// Rendering: beveled stone walls, a lantern-lit player, glowing exit,
// brass key, gems, spikes, hunting sentries, fog beyond the lantern,
// and the title / pause / win / lose cards. Canvas only, no assets.

import { BOARD, PALETTE } from './config.js';
import { drawPanel, roundRect } from './minimap.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fog = document.createElement('canvas');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.scale = Math.min(this.canvas.width / 1280, this.canvas.height / 720);
    this.ox = (this.canvas.width - 1280 * this.scale) / 2;
    this.oy = (this.canvas.height - 720 * this.scale) / 2;
  }

  // Client px -> maze cell (for click-to-walk), or null outside the board.
  toCell(clientX, clientY, run) {
    const rect = this.canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (this.canvas.width / rect.width);
    const py = (clientY - rect.top) * (this.canvas.height / rect.height);
    const x = (px - this.ox) / this.scale, y = (py - this.oy) / this.scale;
    const cell = BOARD.size / Math.max(run.maze.cols, run.maze.rows);
    const cx = Math.floor((x - BOARD.x) / cell), cy = Math.floor((y - BOARD.y) / cell);
    if (cx < 0 || cy < 0 || cx >= run.maze.cols || cy >= run.maze.rows) return null;
    return { x: cx, y: cy };
  }

  draw(run, muted, now) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);

    this.drawHeader(run);
    this.drawLegend(run);
    this.drawBoard(run, now);
    drawPanel(ctx, run, muted);
    if (run.state === 'ready') this.drawTitle(run);
    if (run.state === 'paused') this.drawCard('Paused', ['The clock is held.', 'P or Space to keep running.']);
    if (run.state === 'won') this.drawEnd(run, true);
    if (run.state === 'lost') this.drawEnd(run, false);
  }

  drawHeader(run) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('🏮 Lantern Labyrinth', 24, 52);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`Level ${run.levelIndex + 1} · ${run.level.name} · seed “${run.seedText}”`, 26, 80);
    const s = run.summary();
    ctx.textAlign = 'right';
    ctx.fillStyle = s.timeLeft <= 15 && run.state === 'playing' ? PALETTE.danger : PALETTE.text;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(`⏱ ${s.timeLeft}s`, 930, 52);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(`score ${s.score} · steps ${s.steps} · explored ${s.explored}%`, 930, 80);
    ctx.textAlign = 'left';
    if (run.elapsed < run.messageUntil || run.state === 'ready') {
      ctx.fillStyle = PALETTE.text;
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillText(run.message, 344, 712);
    }
  }

  drawLegend(run) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 24, 96, 296, 592, 16); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('THE RUN', 48, 138);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 19px system-ui, sans-serif';
    const objective = [
      '1 · Find the 🗝 brass key',
      '2 · Reach the green EXIT',
      '     before the clock dies',
      '3 · Gems, hearts and seconds',
      '     left all feed the score',
    ];
    objective.forEach((line, i) => ctx.fillText(line, 48, 176 + i * 30));
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('LEGEND', 48, 366);
    ctx.font = '600 19px system-ui, sans-serif';
    const legend = [
      ['◆', PALETTE.gem, 'gem  +50'],
      ['🗝', PALETTE.key, 'brass key  +150'],
      ['🚪', PALETTE.exit, 'exit (locked w/o key)'],
      ['▲', PALETTE.danger, 'spikes  −1 heart'],
      ['●', PALETTE.sentry, 'sentry hunts < 5 cells'],
      ['●', PALETTE.gold, 'you, with the lantern'],
    ];
    legend.forEach(([mark, colour, label], i) => {
      ctx.fillStyle = colour;
      ctx.fillText(mark, 48, 404 + i * 32);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(label, 84, 404 + i * 32);
    });
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('TOOLS', 48, 622);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(`F flare ×${run.flares} — reveal all`, 48, 652);
    ctx.fillText('H compass −40 — gold thread', 48, 680);
  }

  drawBoard(run, now) {
    const ctx = this.ctx;
    const { cols, rows, cells } = run.maze;
    const cell = BOARD.size / Math.max(cols, rows);
    const px = (cx) => BOARD.x + cx * cell;
    const py = (cy) => BOARD.y + cy * cell;

    ctx.fillStyle = '#0d1430';
    roundRect(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.size + 20, BOARD.size + 20, 16); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();

    // Floors, explored brighter than the merely glimpsed.
    for (const c of cells) {
      const seen = run.explored.has(`${c.x},${c.y}`);
      ctx.fillStyle = seen
        ? ((c.x + c.y) % 2 ? PALETTE.floorA : PALETTE.floorB)
        : '#111a36';
      ctx.fillRect(px(c.x), py(c.y), cell + 0.5, cell + 0.5);
    }

    // Compass thread / click path.
    const thread = run.elapsed < run.hintUntil ? run.hintPath : run.walkPath;
    if (thread.length) {
      ctx.strokeStyle = run.elapsed < run.hintUntil ? PALETTE.gold : 'rgba(127,160,221,0.8)';
      ctx.lineWidth = Math.max(2, cell * 0.14);
      ctx.setLineDash([cell * 0.32, cell * 0.22]);
      ctx.beginPath();
      ctx.moveTo(px(run.player.x), py(run.player.y));
      for (const step of thread) ctx.lineTo(px(step.x + 0.5), py(step.y + 0.5));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    this.drawExit(run, cell, px, py, now);
    if (!run.keyTaken) this.drawKey(run.maze.key, cell, px, py, now);
    for (const id of run.gems) {
      const [gx, gy] = id.split(',').map(Number);
      this.drawGem(gx, gy, cell, px, py, now);
    }
    for (const id of run.spikes) {
      const [sx, sy] = id.split(',').map(Number);
      if (run.explored.has(id)) this.drawSpikes(sx, sy, cell, px, py);
    }

    // Walls: thick beveled strokes, top light over shade.
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass === 0 ? PALETTE.wallShade : PALETTE.wall;
      ctx.lineWidth = Math.max(3, cell * (pass === 0 ? 0.30 : 0.22));
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const c of cells) {
        const off = pass === 0 ? cell * 0.045 : 0;
        if (c.walls.n) { ctx.moveTo(px(c.x), py(c.y) + off); ctx.lineTo(px(c.x + 1), py(c.y) + off); }
        if (c.walls.w) { ctx.moveTo(px(c.x), py(c.y) + off); ctx.lineTo(px(c.x), py(c.y + 1) + off); }
        if (c.y === rows - 1 && c.walls.s) { ctx.moveTo(px(c.x), py(c.y + 1) + off); ctx.lineTo(px(c.x + 1), py(c.y + 1) + off); }
        if (c.x === cols - 1 && c.walls.e) { ctx.moveTo(px(c.x + 1), py(c.y) + off); ctx.lineTo(px(c.x + 1), py(c.y + 1) + off); }
      }
      ctx.stroke();
    }

    for (const s of run.sentries) this.drawSentry(s, cell, px, py, now);
    this.drawPlayer(run, cell, px, py, now);
    this.drawFog(run, cell, px, py);
  }

  drawFog(run, cell, px, py) {
    if (run.elapsed < run.flareUntil) return;
    const ctx = this.ctx;
    const fog = this.fog;
    fog.width = BOARD.size + 20; fog.height = BOARD.size + 20;
    const f = fog.getContext('2d');
    f.fillStyle = PALETTE.fog;
    f.fillRect(0, 0, fog.width, fog.height);
    f.globalCompositeOperation = 'destination-out';
    const cx = px(run.player.x) - BOARD.x + 10, cy = py(run.player.y) - BOARD.y + 10;
    const radius = cell * 4.6;
    const grad = f.createRadialGradient(cx, cy, cell * 0.8, cx, cy, radius);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.72, 'rgba(0,0,0,0.92)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    f.fillStyle = grad;
    f.beginPath(); f.arc(cx, cy, radius, 0, Math.PI * 2); f.fill();
    // The exit beacon burns through fog once its cell is explored:
    // a way out worth finding stays findable.
    if (run.explored.has(`${run.maze.exit.x},${run.maze.exit.y}`)) {
      const ex = px(run.maze.exit.x + 0.5) - BOARD.x + 10;
      const ey = py(run.maze.exit.y + 0.5) - BOARD.y + 10;
      const g2 = f.createRadialGradient(ex, ey, 0, ex, ey, cell * 1.5);
      g2.addColorStop(0, 'rgba(0,0,0,0.95)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = g2;
      f.beginPath(); f.arc(ex, ey, cell * 1.5, 0, Math.PI * 2); f.fill();
    }
    ctx.save();
    roundRect(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.size + 20, BOARD.size + 20, 16);
    ctx.clip();
    ctx.drawImage(fog, BOARD.x - 10, BOARD.y - 10);
    ctx.restore();
  }

  drawExit(run, cell, px, py, now) {
    const ctx = this.ctx;
    const { x, y } = run.maze.exit;
    const cx = px(x + 0.5), cy = py(y + 0.5);
    const pulse = 0.75 + 0.25 * Math.sin(now / 280);
    ctx.fillStyle = run.hasKey ? `rgba(125,255,138,${0.30 * pulse})` : 'rgba(255,201,77,0.18)';
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.62 * pulse + cell * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = run.hasKey ? PALETTE.exit : PALETTE.gold;
    ctx.lineWidth = Math.max(2.5, cell * 0.11);
    roundRect(ctx, cx - cell * 0.34, cy - cell * 0.42, cell * 0.68, cell * 0.84, cell * 0.3);
    ctx.stroke();
    ctx.fillStyle = run.hasKey ? PALETTE.exit : PALETTE.gold;
    ctx.font = `800 ${Math.max(11, cell * 0.52)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(run.hasKey ? 'EXIT' : '🔒', cx, cy + cell * 0.18);
    ctx.textAlign = 'left';
  }

  drawKey(key, cell, px, py, now) {
    const ctx = this.ctx;
    const cx = px(key.x + 0.5), cy = py(key.y + 0.5) + Math.sin(now / 320) * cell * 0.06;
    ctx.fillStyle = 'rgba(255,215,106,0.25)';
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = `${Math.max(16, cell * 0.85)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🗝', cx, cy + cell * 0.3);
    ctx.textAlign = 'left';
  }

  drawGem(gx, gy, cell, px, py, now) {
    const ctx = this.ctx;
    const cx = px(gx + 0.5), cy = py(gy + 0.5) + Math.sin(now / 260 + gx * 2 + gy) * cell * 0.05;
    const r = cell * 0.24;
    ctx.fillStyle = PALETTE.gem;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.75, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.75, cy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(cx - r * 0.25, cy - r * 0.3, r * 0.22, 0, Math.PI * 2); ctx.fill();
  }

  drawSpikes(sx, sy, cell, px, py) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.danger;
    for (let i = 0; i < 3; i++) {
      const bx = px(sx + 0.22 + i * 0.28), by = py(sy + 0.78);
      ctx.beginPath();
      ctx.moveTo(bx - cell * 0.11, by);
      ctx.lineTo(bx, by - cell * 0.5);
      ctx.lineTo(bx + cell * 0.11, by);
      ctx.closePath(); ctx.fill();
    }
  }

  drawSentry(s, cell, px, py, now) {
    const ctx = this.ctx;
    const cx = px(s.x), cy = py(s.y) + Math.sin(now / 200 + s.x) * cell * 0.04;
    ctx.fillStyle = s.hunting ? 'rgba(255,93,108,0.35)' : 'rgba(196,77,255,0.25)';
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.sentry;
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.32, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - cell * 0.32, cy, cell * 0.64, cell * 0.3);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - cell * 0.13, cy - cell * 0.05, cell * 0.075, 0, Math.PI * 2);
    ctx.arc(cx + cell * 0.13, cy - cell * 0.05, cell * 0.075, 0, Math.PI * 2);
    ctx.fill();
    if (s.hunting) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `900 ${Math.max(14, cell * 0.6)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('!', cx, cy - cell * 0.5);
      ctx.textAlign = 'left';
    }
  }

  drawPlayer(run, cell, px, py, now) {
    const ctx = this.ctx;
    const p = run.player;
    if (run.elapsed < run.invulnerableUntil && Math.floor(now / 110) % 2 === 0) ctx.globalAlpha = 0.45;
    const cx = px(p.x), cy = py(p.y);
    const bob = p.moving ? Math.sin(now / 90) * cell * 0.05 : 0;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, cell * 1.5);
    glow.addColorStop(0, 'rgba(255,201,77,0.5)');
    glow.addColorStop(1, 'rgba(255,201,77,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, cell * 1.5, 0, Math.PI * 2); ctx.fill();
    // Cloak, face, lantern held toward the facing direction.
    ctx.fillStyle = PALETTE.cloak;
    ctx.beginPath(); ctx.arc(cx, cy + bob, cell * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath(); ctx.arc(cx, cy - cell * 0.1 + bob, cell * 0.21, 0, Math.PI * 2); ctx.fill();
    const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.face];
    ctx.fillStyle = '#1c2747';
    ctx.beginPath();
    ctx.arc(cx + look[0] * cell * 0.08 - cell * 0.07, cy - cell * 0.12 + bob + look[1] * cell * 0.05, cell * 0.035, 0, Math.PI * 2);
    ctx.arc(cx + look[0] * cell * 0.08 + cell * 0.07, cy - cell * 0.12 + bob + look[1] * cell * 0.05, cell * 0.035, 0, Math.PI * 2);
    ctx.fill();
    const lx = cx + look[0] * cell * 0.42, ly = cy + look[1] * cell * 0.42 + bob;
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, lx - cell * 0.11, ly - cell * 0.14, cell * 0.22, cell * 0.28, cell * 0.06); ctx.fill();
    ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawTitle(run) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(6,9,22,0.55)';
    roundRect(ctx, 360, 140, 560, 480, 22); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText('Lantern Labyrinth', 394, 212);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 21px system-ui, sans-serif';
    const lines = [
      'A timed run through a seeded maze.',
      '🗝  Find the brass key — exit stays locked without it.',
      '🚪  Reach the green EXIT before the clock dies.',
      '◆  Gems +50 · key +150 · every second left +5.',
      '👁  Purple sentries hunt inside 5 cells. Spikes bite.',
      '🗺  The map fills as you explore; fog hides the rest.',
      '',
      'WASD / arrows move · Shift sprint · click a corridor',
      'to walk there · swipe on touch · F flare · H compass',
      '',
      'Press Space or click to start the clock.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 394, 258 + i * 32));
  }

  drawCard(title, lines) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(6,9,22,0.72)';
    roundRect(ctx, 360, 225, 560, 96 + lines.length * 34, 22); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 42px system-ui, sans-serif';
    ctx.fillText(title, 394, 292);
    ctx.font = '600 21px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, 394, 340 + i * 34));
  }

  drawEnd(run, won) {
    const s = run.summary();
    const lines = won
      ? [
          `Out of ${s.name} with ${s.timeLeft}s to spare!`,
          `Time ${s.time}s · steps ${s.steps} (par ${s.par}) · explored ${s.explored}%`,
          `Gems ${s.gems} · hearts left ${s.hearts} · SCORE ${s.score}`,
          '',
          'N / Space: next, harder labyrinth · R: replay this seed',
        ]
      : [
          run.loseReason,
          `Survived ${s.time}s · steps ${s.steps} · explored ${s.explored}%`,
          `Gems ${s.gems} · SCORE ${s.score}`,
          '',
          'R / Space: try the same maze again — you know more now.',
        ];
    this.drawCard(won ? '🏮 You found the way out!' : 'The lantern goes dark…', lines);
  }
}
