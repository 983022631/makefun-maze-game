// Input: WASD / arrows held down, Shift to sprint, single keys for tools,
// mouse click on the board to walk there, touch swipe + on-screen pad.
// The game reads a plain state object; it never touches the DOM itself.

const KEY_DIRS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export class Input {
  constructor(canvas, onAction, toCell) {
    this.held = [];
    this.sprint = false;
    this.onAction = onAction;
    this.toCell = toCell;
    this.touchStart = null;

    window.addEventListener('keydown', (e) => {
      if (KEY_DIRS[e.code]) {
        e.preventDefault();
        const dir = KEY_DIRS[e.code];
        this.held = this.held.filter((d) => d !== dir);
        this.held.unshift(dir);
        this.onAction('wake');
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.sprint = true;
      } else if (!e.repeat) {
        const actions = {
          Space: 'confirm', Enter: 'confirm', KeyR: 'restart', KeyP: 'pause',
          Escape: 'pause', KeyM: 'mute', KeyF: 'flare', KeyH: 'hint', KeyN: 'next',
        };
        if (actions[e.code]) { e.preventDefault(); this.onAction(actions[e.code]); }
      }
    });
    window.addEventListener('keyup', (e) => {
      if (KEY_DIRS[e.code]) this.held = this.held.filter((d) => d !== KEY_DIRS[e.code]);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.sprint = false;
    });
    canvas.addEventListener('pointerdown', (e) => {
      this.touchStart = { x: e.clientX, y: e.clientY };
      this.onAction('wake');
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!this.touchStart) return;
      const dx = e.clientX - this.touchStart.x;
      const dy = e.clientY - this.touchStart.y;
      this.touchStart = null;
      if (Math.hypot(dx, dy) > 28) {
        // Swipe: walk that way until another direction is chosen.
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        this.held = [dir];
        this.onAction('swipe');
      } else {
        const cell = this.toCell(e.clientX, e.clientY);
        if (cell) this.onAction('walkTo', cell);
        else this.onAction('confirm');
      }
    });
  }

  get direction() { return this.held[0] || null; }
  clearHeld() { this.held = []; }
}
