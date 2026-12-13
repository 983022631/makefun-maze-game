// Deterministic screenshot states (?shot=cover|play|deep|end&seed=…):
// real game states, arranged so each frame shows a complete maze run —
// maze, locked/open exit, filling map, clock and counters. Used only
// when the query asks; normal play never touches this.

import { findPath } from './maze.js';

export function applyShot(run, shot) {
  if (shot === 'cover') {
    // Title card over a partly explored first maze.
    walkAlong(run, findPath(run.maze, run.cell, run.maze.key), 0.45);
    run.state = 'ready';
    run.elapsed = 0;
    run.timeLeft = run.level.seconds;
    run.message = 'Find the brass key, then reach the green exit.';
    run.messageUntil = 999;
  } else if (shot === 'play') {
    walkAlong(run, findPath(run.maze, run.cell, run.maze.key), 0.62);
    run.state = 'playing';
    run.elapsed = 34;
    run.timeLeft = run.level.seconds - 34;
    run.score = 200;
    trimGems(run, 4);
    run.say('Gem +50. The key glints somewhere north-east.');
    run.messageUntil = 999;
    run.hintPath = findPath(run.maze, run.cell, run.maze.key);
    run.hintUntil = run.elapsed + 999;
  } else if (shot === 'deep') {
    // Key in hand, exit thread lit, sentry close: the tense middle.
    run.keyTaken = true;
    run.hasKey = true;
    walkAlong(run, findPath(run.maze, run.cell, run.maze.exit), 0.55);
    run.state = 'playing';
    run.elapsed = 88;
    run.timeLeft = Math.max(24, run.level.seconds - 88);
    run.score = 640;
    trimGems(run, 9);
    run.hearts = 2;
    if (run.sentries[0]) {
      const near = findPath(run.maze, run.cell, run.maze.exit)[3] || run.cell;
      run.sentries[0].x = near.x + 0.5;
      run.sentries[0].y = near.y + 0.5;
      run.sentries[0].hunting = true;
    }
    run.hintPath = findPath(run.maze, run.cell, run.maze.exit);
    run.hintUntil = run.elapsed + 999;
    run.say('Key in hand — follow the gold thread. A sentry is hunting!');
    run.messageUntil = 999;
  } else if (shot === 'end') {
    run.keyTaken = true;
    run.hasKey = true;
    walkAlong(run, findPath(run.maze, run.cell, run.maze.exit), 1);
    run.player.x = run.maze.exit.x + 0.5;
    run.player.y = run.maze.exit.y + 0.5;
    run.exploreAround();
    run.state = 'won';
    run.elapsed = 71;
    run.timeLeft = 39;
    run.score = 845;
    trimGems(run, 7);
    run.say('Out! Time bonus +195.');
    run.messageUntil = 999;
  }
  return run;
}

// Move the player along a real path, exploring and counting steps,
// exactly as walking there would.
function walkAlong(run, path, fraction) {
  const take = Math.floor(path.length * fraction);
  for (let i = 0; i < take; i++) {
    run.player.x = path[i].x + 0.5;
    run.player.y = path[i].y + 0.5;
    run.steps++;
    run.exploreAround();
    const id = `${path[i].x},${path[i].y}`;
    if (run.gems.has(id)) run.gems.delete(id);
  }
  run.lastCell = `${Math.floor(run.player.x)},${Math.floor(run.player.y)}`;
}

// Make taken/left gem counts agree, as a real run's would.
function trimGems(run, taken) {
  const total = run.level.gems;
  run.gemsTaken = Math.min(taken, total);
  while (run.gems.size > total - run.gemsTaken) {
    run.gems.delete(run.gems.values().next().value);
  }
}
