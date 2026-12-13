// The run itself: player, sentries, clock, score, tools and win/lose.
// Pure state + update(dt); rendering and sound live elsewhere, fed by
// the event list each update returns ('gem', 'key', 'hurt', ...).

import { LEVELS, SCORE, PLAYER_SPEED, SPRINT_SPEED, SENTRY_SPEED, SENTRY_SIGHT, START_HEARTS, START_FLARES } from './config.js';
import { generateMaze, findPath, DIRS } from './maze.js';
import { makeRng } from './random.js';

const DIR_VECTORS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

export class Run {
  constructor(levelIndex, seedText, carry = {}) {
    this.levelIndex = levelIndex;
    this.level = LEVELS[levelIndex % LEVELS.length];
    this.seedText = seedText;
    this.maze = generateMaze(this.level, `${seedText}:${levelIndex}`);
    this.rng = makeRng(`${seedText}:run:${levelIndex}`);
    this.player = { x: this.maze.start.x + 0.5, y: this.maze.start.y + 0.5, face: 'right', moving: false };
    this.sentries = this.maze.sentrySpawns.map((s) => ({
      x: s.x + 0.5, y: s.y + 0.5, home: { x: s.x + 0.5, y: s.y + 0.5 },
      path: [], repath: this.rng.range(0, 0.6), hunting: false,
    }));
    this.gems = new Set(this.maze.gems.map((g) => `${g.x},${g.y}`));
    this.spikes = new Set(this.maze.spikes.map((g) => `${g.x},${g.y}`));
    this.explored = new Set();
    this.hasKey = false;
    this.keyTaken = false;
    this.hearts = carry.hearts ?? START_HEARTS;
    this.flares = carry.flares ?? START_FLARES;
    this.score = carry.score ?? 0;
    this.timeLeft = this.level.seconds;
    this.elapsed = 0;
    this.steps = 0;
    this.gemsTaken = 0;
    this.state = 'ready';        // ready | playing | paused | won | lost
    this.loseReason = '';
    this.walkPath = [];          // click-to-walk queue of cells
    this.hintPath = [];
    this.hintUntil = 0;
    this.flareUntil = 0;
    this.invulnerableUntil = 0;
    this.lastCell = `${this.maze.start.x},${this.maze.start.y}`;
    this.message = 'Find the brass key, then reach the green exit.';
    this.messageUntil = 6;
    this.exploreAround();
  }

  get cell() { return { x: Math.floor(this.player.x), y: Math.floor(this.player.y) }; }
  get exploredPct() { return Math.round(100 * this.explored.size / (this.maze.cols * this.maze.rows)); }

  start() { if (this.state === 'ready') this.state = 'playing'; }

  exploreAround() {
    const c = this.cell;
    for (let y = c.y - 2; y <= c.y + 2; y++) {
      for (let x = c.x - 2; x <= c.x + 2; x++) {
        if (x >= 0 && y >= 0 && x < this.maze.cols && y < this.maze.rows &&
            Math.abs(x - c.x) + Math.abs(y - c.y) <= 3) {
          this.explored.add(`${x},${y}`);
        }
      }
    }
  }

  // Can a body at (x,y) with this radius stand here? Walls are cell edges.
  blocked(x, y, r = 0.30) {
    const { cells, cols, rows } = this.maze;
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return true;
    const cell = cells[cy * cols + cx];
    const fx = x - cx, fy = y - cy;
    if (fx < r && cell.walls.w) return true;
    if (fx > 1 - r && cell.walls.e) return true;
    if (fy < r && cell.walls.n) return true;
    if (fy > 1 - r && cell.walls.s) return true;
    // Corners: the diagonal cell's facing walls pinch too.
    if (fx < r && fy < r && (cell.walls.w || cell.walls.n)) return true;
    if (fx > 1 - r && fy < r && (cell.walls.e || cell.walls.n)) return true;
    if (fx < r && fy > 1 - r && (cell.walls.w || cell.walls.s)) return true;
    if (fx > 1 - r && fy > 1 - r && (cell.walls.e || cell.walls.s)) return true;
    return false;
  }

  moveBody(body, dx, dy) {
    if (!this.blocked(body.x + dx, body.y)) body.x += dx;
    else if (dx !== 0) body.bumped = true;
    if (!this.blocked(body.x, body.y + dy)) body.y += dy;
    else if (dy !== 0) body.bumped = true;
  }

  walkTo(cell) {
    this.start();
    // Click-to-walk routes around known spikes when a clean route exists.
    this.walkPath = findPath(this.maze, this.cell, cell, this.spikes);
    if (!this.walkPath.length) this.walkPath = findPath(this.maze, this.cell, cell);
  }

  useFlare(events) {
    if (this.state !== 'playing' || this.flares <= 0) return;
    this.flares--;
    this.flareUntil = this.elapsed + 5;
    for (let y = 0; y < this.maze.rows; y++)
      for (let x = 0; x < this.maze.cols; x++) this.explored.add(`${x},${y}`);
    this.say('Flare up — the whole map is drawn. Five bright seconds.');
    events.push('flare');
  }

  useHint(events) {
    if (this.state !== 'playing') return;
    const target = this.hasKey ? this.maze.exit : this.maze.key;
    this.hintPath = findPath(this.maze, this.cell, target);
    this.hintUntil = this.elapsed + 4;
    this.score = Math.max(0, this.score - SCORE.hintCost);
    this.say(this.hasKey ? 'Compass: the lit thread leads to the exit. (-40)' : 'Compass: the lit thread leads to the key. (-40)');
    events.push('hint');
  }

  say(text) { this.message = text; this.messageUntil = this.elapsed + 5; }

  update(dt, input) {
    const events = [];
    if (this.state !== 'playing') return events;
    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 10.05 && Math.ceil(this.timeLeft) !== Math.ceil(this.timeLeft + dt)) events.push('tick');
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.state = 'lost';
      this.loseReason = 'The lantern clock ran out.';
      events.push('lose');
      return events;
    }

    // --- player movement: held direction beats click-to-walk ---
    const dirName = input.direction;
    const speed = input.sprint ? SPRINT_SPEED : PLAYER_SPEED;
    this.player.moving = false;
    this.player.bumped = false;
    if (dirName) {
      this.walkPath = [];
      const v = DIR_VECTORS[dirName];
      this.player.face = dirName;
      // Lane assist: drift toward the corridor centre so turns feel kind.
      const cx = Math.floor(this.player.x) + 0.5, cy = Math.floor(this.player.y) + 0.5;
      const assist = Math.min(1, dt * 7);
      if (v.x !== 0) this.player.y += (cy - this.player.y) * assist * 0.55;
      if (v.y !== 0) this.player.x += (cx - this.player.x) * assist * 0.55;
      this.moveBody(this.player, v.x * speed * dt, v.y * speed * dt);
      this.player.moving = true;
    } else if (this.walkPath.length) {
      const next = this.walkPath[0];
      const tx = next.x + 0.5, ty = next.y + 0.5;
      const dx = tx - this.player.x, dy = ty - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.08) this.walkPath.shift();
      else {
        const step = Math.min(dist, speed * dt);
        this.moveBody(this.player, dx / dist * step, dy / dist * step);
        this.player.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        this.player.moving = true;
      }
    }
    if (this.player.bumped && dirName) events.push('bump');

    const cell = this.cell;
    const cellId = `${cell.x},${cell.y}`;
    if (cellId !== this.lastCell) {
      this.lastCell = cellId;
      this.steps++;
      events.push('step');
      this.exploreAround();
      this.onEnterCell(cell, events);
      if (this.state !== 'playing') return events;
    }

    this.updateSentries(dt, events);
    return events;
  }

  onEnterCell(cell, events) {
    const id = `${cell.x},${cell.y}`;
    if (this.gems.has(id)) {
      this.gems.delete(id);
      this.gemsTaken++;
      this.score += SCORE.gem;
      this.say(`Gem +${SCORE.gem}. ${this.gems.size} still glinting in the dark.`);
      events.push('gem');
    }
    if (!this.keyTaken && cell.x === this.maze.key.x && cell.y === this.maze.key.y) {
      this.keyTaken = true;
      this.hasKey = true;
      this.score += SCORE.key;
      this.say('Brass key in hand — the green exit is open now. Go!');
      events.push('key');
    }
    if (this.spikes.has(id) && this.elapsed > this.invulnerableUntil) {
      this.hurt('Spikes! A wrong corridor costs a heart.', events);
    }
    if (cell.x === this.maze.exit.x && cell.y === this.maze.exit.y) {
      if (this.hasKey) {
        const bonus = Math.floor(this.timeLeft) * SCORE.secondLeft;
        this.score += bonus;
        this.state = 'won';
        this.say(`Out! Time bonus +${bonus}.`);
        events.push('win');
      } else {
        this.say('Locked. The exit needs the brass key first.');
        events.push('locked');
      }
    }
  }

  hurt(reason, events) {
    this.hearts--;
    this.invulnerableUntil = this.elapsed + 2.5;
    this.say(reason);
    events.push('hurt');
    if (this.hearts <= 0) {
      this.state = 'lost';
      this.loseReason = 'The sentries and spikes took the last heart.';
      events.push('lose');
    }
  }

  updateSentries(dt, events) {
    const pc = this.cell;
    for (const s of this.sentries) {
      if (this.elapsed < (s.stunUntil || 0)) { s.hunting = false; continue; }
      const sc = { x: Math.floor(s.x), y: Math.floor(s.y) };
      const near = Math.abs(sc.x - pc.x) + Math.abs(sc.y - pc.y) <= SENTRY_SIGHT;
      s.hunting = near;
      s.repath -= dt;
      if (s.repath <= 0 || !s.path.length) {
        s.repath = near ? 0.45 : 1.4;
        if (near) {
          s.path = findPath(this.maze, sc, pc);
        } else {
          // Patrol: wander to a random reachable neighbour chain.
          let cur = sc;
          s.path = [];
          for (let i = 0; i < 6; i++) {
            const cell = this.maze.cells[cur.y * this.maze.cols + cur.x];
            const options = DIRS.filter((d) => !cell.walls[d.wall]);
            if (!options.length) break;
            const d = this.rng.pick(options);
            cur = { x: cur.x + d.x, y: cur.y + d.y };
            s.path.push({ ...cur });
          }
        }
      }
      if (s.path.length) {
        const next = s.path[0];
        const tx = next.x + 0.5, ty = next.y + 0.5;
        const dx = tx - s.x, dy = ty - s.y;
        const dist = Math.hypot(dx, dy);
        const speed = SENTRY_SPEED * (s.hunting ? 1.18 : 0.8);
        if (dist < 0.07) s.path.shift();
        else {
          const step = Math.min(dist, speed * dt);
          s.x += dx / dist * step;
          s.y += dy / dist * step;
        }
      }
      if (Math.hypot(s.x - this.player.x, s.y - this.player.y) < 0.55 &&
          this.elapsed > this.invulnerableUntil && this.state === 'playing') {
        this.hurt('A sentry caught you! It recoils to its post — run.', events);
        s.path = [];
        s.repath = 1.2;
        s.stunUntil = this.elapsed + 3.5;
        s.x = s.home.x;
        s.y = s.home.y;
      }
    }
  }

  summary() {
    return {
      level: this.levelIndex + 1, name: this.level.name, score: this.score,
      time: Math.floor(this.elapsed), timeLeft: Math.ceil(this.timeLeft),
      steps: this.steps, par: this.maze.parSteps, gems: this.gemsTaken,
      explored: this.exploredPct, hearts: this.hearts,
    };
  }
}
