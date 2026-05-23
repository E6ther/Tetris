import { ControlMode, InputAction } from '../core/types.js';
import { DAS_DELAY, ARR_DELAY } from '../core/constants.js';

interface PressedKey {
  das: number | null;
  arr: number | null;
}

export class KeyboardHandler {
  private mode: ControlMode = 'arrows';
  private actionQueue: InputAction[] = [];
  private pressed = new Map<string, PressedKey>();
  private repeatActions = new Set<InputAction>(['move_left', 'move_right', 'soft_drop']);

  private readonly arrowsMap: Record<string, InputAction> = {
    'ArrowLeft': 'move_left',
    'ArrowRight': 'move_right',
    'ArrowUp': 'hard_drop',
    'ArrowDown': 'soft_drop',
    'a': 'rotate_ccw',
    'A': 'rotate_ccw',
    'd': 'rotate_cw',
    'D': 'rotate_cw',
    's': 'hold',
    'S': 'hold',
  };

  private readonly wasdMap: Record<string, InputAction> = {
    'a': 'move_left',
    'A': 'move_left',
    'd': 'move_right',
    'D': 'move_right',
    'w': 'hard_drop',
    'W': 'hard_drop',
    's': 'soft_drop',
    'S': 'soft_drop',
    'ArrowLeft': 'rotate_ccw',
    'ArrowRight': 'rotate_cw',
    'ArrowDown': 'hold',
  };

  private readonly globalMap: Record<string, InputAction> = {
    'x': 'rotate_cw',
    'X': 'rotate_cw',
    'z': 'rotate_ccw',
    'Z': 'rotate_ccw',
    'c': 'hold',
    'C': 'hold',
    'Shift': 'hold',
    'Tab': 'tspin_toggle',
    'Escape': 'pause',
    'p': 'pause',
    'P': 'pause',
    'r': 'restart',
    'R': 'restart',
  };

  constructor() {
    this.setupListeners();
  }

  setMode(mode: ControlMode): void {
    this.mode = mode;
  }

  private setupListeners(): void {
    document.addEventListener('keydown', (e) => {
      const action = this.getAction(e.key);
      if (!action) return;

      if (e.repeat) return;
      if (this.pressed.has(e.key)) return;

      e.preventDefault();
      this.actionQueue.push(action);

      if (this.repeatActions.has(action)) {
        const key = e.key;
        const das = window.setTimeout(() => {
          const entry = this.pressed.get(key);
          if (entry) {
            entry.arr = window.setInterval(() => {
              this.actionQueue.push(action);
            }, ARR_DELAY);
          }
        }, DAS_DELAY);
        this.pressed.set(key, { das, arr: null });
      } else {
        this.pressed.set(e.key, { das: null, arr: null });
      }
    });

    document.addEventListener('keyup', (e) => {
      const entry = this.pressed.get(e.key);
      if (!entry) return;
      if (entry.das !== null) clearTimeout(entry.das);
      if (entry.arr !== null) clearInterval(entry.arr);
      this.pressed.delete(e.key);
    });

    window.addEventListener('blur', () => {
      this.actionQueue = [];
      for (const entry of this.pressed.values()) {
        if (entry.das !== null) clearTimeout(entry.das);
        if (entry.arr !== null) clearInterval(entry.arr);
      }
      this.pressed.clear();
    });
  }

  private getAction(key: string): InputAction | undefined {
    if (this.mode === 'arrows') {
      return this.arrowsMap[key] || this.globalMap[key];
    }
    return this.wasdMap[key] || this.globalMap[key];
  }

  poll(): InputAction | null {
    return this.actionQueue.shift() ?? null;
  }
}
