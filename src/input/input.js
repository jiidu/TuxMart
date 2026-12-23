import { NO_INPUT } from '../sim/racer.js';

const KEY_LAYOUTS = [
  {
    up: ['KeyW'],
    down: ['KeyS'],
    left: ['KeyA'],
    right: ['KeyD'],
    sprint: ['Space', 'ShiftLeft'],
    usePowerup: ['KeyQ'],
    toggleCart: ['KeyE'],
  },
  {
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    sprint: ['ShiftRight', 'Enter'],
    usePowerup: ['Period'],
    toggleCart: ['Comma'],
  },
];

// Button numbers of the standard gamepad mapping.
const PAD = {
  sprint: 0,
  toggleCart: 1,
  usePowerup: 2,
  forward: 7,
  backward: 6,
  left: 14,
  right: 15,
};
const STICK_DEAD_ZONE = 0.2;
const ONE_SHOT_ACTIONS = ['usePowerup', 'toggleCart'];

/** Turns keyboard and gamepad state into simulation inputs for one or two players. */
export class InputReader {
  constructor() {
    this.isActive = false;
    this.playerCount = 1;
    this.held = new Set();
    this.pressed = new Set();
    this.padButtons = [new Set(), new Set()];
    window.addEventListener('keydown', (event) => this.handleKeyDown(event));
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.held.clear());
  }

  start(playerCount) {
    this.playerCount = playerCount;
    this.isActive = true;
    this.held.clear();
    this.pressed.clear();
  }

  stop() {
    this.isActive = false;
  }

  handleKeyDown(event) {
    if (!this.isActive || event.ctrlKey || event.metaKey || event.altKey) return;
    const isGameKey = KEY_LAYOUTS.some((layout) =>
      Object.values(layout).some((codes) => codes.includes(event.code)),
    );
    if (!isGameKey) return;
    event.preventDefault();
    this.held.add(event.code);
    if (!event.repeat) this.pressed.add(event.code);
  }

  /** Reads one player's input. One-shot actions are reported once per key press. */
  read(player) {
    const pad = this.readPad(player);
    const isHeld = (action) => this.codesFor(player, action).some((code) => this.held.has(code));
    const input = {
      ...NO_INPUT,
      throttle: strongest(isHeld('up') - isHeld('down'), pad.throttle),
      steer: strongest(isHeld('left') - isHeld('right'), pad.steer),
      sprint: isHeld('sprint') || pad.sprint,
    };
    for (const action of ONE_SHOT_ACTIONS) {
      const codes = this.codesFor(player, action);
      const wasPressed = codes.some((code) => this.pressed.has(code));
      codes.forEach((code) => this.pressed.delete(code));
      input[action] = wasPressed || pad[action];
    }
    return input;
  }

  /** A lone player may use either half of the keyboard. */
  codesFor(player, action) {
    if (this.playerCount === 1) return KEY_LAYOUTS.flatMap((layout) => layout[action]);
    return KEY_LAYOUTS[player][action];
  }

  readPad(player) {
    const pads = navigator.getGamepads?.() ?? [];
    const pad = [...pads].filter(Boolean)[player];
    if (!pad) return { throttle: 0, steer: 0, sprint: false };
    const isDown = (name) => Boolean(pad.buttons[PAD[name]]?.pressed);
    const value = (name) => pad.buttons[PAD[name]]?.value ?? 0;
    const stick = Math.abs(pad.axes[0]) > STICK_DEAD_ZONE ? -pad.axes[0] : 0;
    const previous = this.padButtons[player];
    const result = {
      throttle: value('forward') - value('backward'),
      steer: strongest(isDown('left') - isDown('right'), stick),
      sprint: isDown('sprint'),
    };
    for (const action of ONE_SHOT_ACTIONS) {
      result[action] = isDown(action) && !previous.has(action);
      if (isDown(action)) previous.add(action);
      else previous.delete(action);
    }
    return result;
  }
}

function strongest(a, b) {
  return Math.abs(a) >= Math.abs(b) ? a : b;
}
