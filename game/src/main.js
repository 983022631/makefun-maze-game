// Lantern Labyrinth entry point: wires input, sound, the run and the
// renderer together. Levels chain (score/hearts/flares carry over),
// R replays the same seed, and ?seed= / ?level= make runs shareable.

import { Run } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'lantern-1';
const startLevel = Math.max(0, Math.min(4, Number(params.get('level') || 1) - 1));
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = new Renderer(canvas);
const sound = new SoundBank();

let run = newRun(startLevel, {});
if (shot) {
  const shotLevel = shot === 'deep' ? 2 : 0;
  run = applyShot(newRun(shotLevel, {}), shot);
}

function newRun(levelIndex, carry) {
  const fresh = new Run(levelIndex, seed, carry);
  status.textContent = `Level ${levelIndex + 1}, ${fresh.level.name}. Find the brass key, then the exit.`;
  return fresh;
}

function nextLevel() {
  const carry = {
    score: run.score,
    hearts: Math.min(3, run.hearts + 1),
    flares: run.flares + 1,
  };
  run = newRun(run.levelIndex + 1, carry);
  run.start();
}

const input = new Input(canvas, (action, cell) => {
  sound.wake();
  if (action === 'wake' || action === 'swipe') {
    if (run.state === 'ready') run.start();
  } else if (action === 'walkTo') {
    if (run.state === 'ready') run.start();
    else if (run.state === 'playing') run.walkTo(cell);
  } else if (action === 'confirm') {
    if (run.state === 'ready') run.start();
    else if (run.state === 'paused') run.state = 'playing';
    else if (run.state === 'won') nextLevel();
    else if (run.state === 'lost') { run = newRun(run.levelIndex, {}); run.start(); }
  } else if (action === 'next') {
    if (run.state === 'won') nextLevel();
  } else if (action === 'restart') {
    const level = run.levelIndex;
    run = newRun(level, {});
    run.start();
    input.clearHeld();
  } else if (action === 'pause') {
    if (run.state === 'playing') run.state = 'paused';
    else if (run.state === 'paused') run.state = 'playing';
  } else if (action === 'mute') {
    sound.muted = !sound.muted;
  } else if (action === 'flare') {
    const events = [];
    run.useFlare(events);
    playEvents(events);
  } else if (action === 'hint') {
    const events = [];
    run.useHint(events);
    playEvents(events);
  }
}, (clientX, clientY) => renderer.toCell(clientX, clientY, run));

function playEvents(events) {
  for (const event of events) {
    if (sound[event]) sound[event]();
    if (event === 'win' || event === 'lose') {
      const s = run.summary();
      status.textContent = event === 'win'
        ? `You escaped level ${s.level} in ${s.time} seconds. Score ${s.score}.`
        : `Run over on level ${s.level}. Score ${s.score}.`;
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) playEvents(run.update(dt, input));
  renderer.draw(run, sound.muted, shot ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
