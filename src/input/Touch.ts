import { ControlMode, InputAction } from '../core/types.js';
import { DAS_DELAY, ARR_DELAY } from '../core/constants.js';

interface TouchButton {
  id: string;
  label: string;
  action: InputAction;
  icon?: string;
}

const DIR_ROW1: TouchButton[] = [
  { id: 't-hard', label: '', icon: 'img/硬降.png', action: 'hard_drop' },
];

const DIR_ROW2: TouchButton[] = [
  { id: 't-left', label: '', icon: 'img/左箭头3.png', action: 'move_left' },
  { id: 't-right', label: '', icon: 'img/右箭头3.png', action: 'move_right' },
];

const ROT_ROW1: TouchButton[] = [
  { id: 't-soft', label: '', icon: 'img/下箭头3.png', action: 'soft_drop' },
  { id: 't-hold', label: '', icon: 'img/H.png', action: 'hold' },
];

const ROT_ROW2: TouchButton[] = [
  { id: 't-ccw', label: '', icon: 'img/向左旋转.png', action: 'rotate_ccw' },
  { id: 't-cw', label: '', icon: 'img/向右旋转.png', action: 'rotate_cw' },
];

export class TouchHandler {
  private container: HTMLElement;
  private mode: ControlMode = 'arrows';
  private actionQueue: InputAction[] = [];
  private repeatActions = new Set<InputAction>(['move_left', 'move_right', 'soft_drop']);

  constructor(containerId: string) {
    this.container = document.getElementById(containerId)!;
    this.render();
  }

  setMode(mode: ControlMode): void {
    this.mode = mode;
    this.render();
  }

  setTspinActive(_active: boolean): void {}

  private render(): void {
    const isWASD = this.mode === 'wasd';
    const leftRows = isWASD ? [DIR_ROW1, DIR_ROW2] : [ROT_ROW1, ROT_ROW2];
    const rightRows = isWASD ? [ROT_ROW1, ROT_ROW2] : [DIR_ROW1, DIR_ROW2];

    this.container.innerHTML = '';

    const leftArea = this.buildArea(leftRows);
    this.container.appendChild(leftArea);

    const rightArea = this.buildArea(rightRows);
    this.container.appendChild(rightArea);
  }

  private buildArea(rows: TouchButton[][]): HTMLElement {
    const area = document.createElement('div');
    area.className = 'touch-area';
    for (const btns of rows) {
      const row = document.createElement('div');
      row.className = 'touch-row';
      for (const btn of btns) {
        row.appendChild(this.createButton(btn));
      }
      area.appendChild(row);
    }
    return area;
  }

  private createButton(btn: TouchButton): HTMLElement {
    const el = document.createElement('button');
    el.className = 'touch-btn';
    el.id = btn.id;
    el.textContent = btn.label;
    el.dataset.action = btn.action;

    if (btn.icon) {
      const img = document.createElement('img');
      img.src = btn.icon;
      img.alt = '';
      img.draggable = false;
      el.appendChild(img);
    } else {
      el.textContent = btn.label;
    }

    let intervalId: number | null = null;
    let delayId: number | null = null;

    const startAction = () => {
      el.classList.add('active');
      this.actionQueue.push(btn.action);
      if (this.repeatActions.has(btn.action)) {
        delayId = window.setTimeout(() => {
          intervalId = window.setInterval(() => {
            this.actionQueue.push(btn.action);
          }, ARR_DELAY);
        }, DAS_DELAY);
      }
    };

    const stopAction = () => {
      el.classList.remove('active');
      if (delayId !== null) {
        clearTimeout(delayId);
        delayId = null;
      }
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      startAction();
    }, { passive: false });

    el.addEventListener('touchend', (e) => {
      e.preventDefault();
      stopAction();
    }, { passive: false });

    el.addEventListener('touchcancel', (e) => {
      e.preventDefault();
      stopAction();
    }, { passive: false });

    el.addEventListener('mousedown', (e) => {
      e.preventDefault();
      startAction();
    });

    el.addEventListener('mouseup', () => stopAction());
    el.addEventListener('mouseleave', () => stopAction());

    return el;
  }

  poll(): InputAction | null {
    return this.actionQueue.shift() ?? null;
  }
}
