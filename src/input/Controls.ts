import { ControlMode, Theme } from '../core/types.js';

const MODE_KEY = 'tetris_control_mode';
const THEME_KEY = 'tetris_theme';
const VIRTUAL_BTNS_KEY = 'tetris_virtual_buttons';
const AUTO_PAUSE_KEY = 'tetris_auto_pause';

const ALL_THEMES: Theme[] = ['light', 'dark', 'nord', 'forest', 'sunset'];

export class Controls {
  private mode: ControlMode;
  private theme: Theme;
  private virtualButtons: boolean;
  private autoPause: boolean;

  constructor() {
    this.mode = this.loadMode();
    this.theme = this.loadTheme();
    const isTouch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    const defaultVB = isTouch;
    this.virtualButtons = this.loadBool(VIRTUAL_BTNS_KEY, defaultVB);
    this.autoPause = this.loadBool(AUTO_PAUSE_KEY, true);
  }

  private loadMode(): ControlMode {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === 'arrows' || saved === 'wasd') return saved;
    return 'arrows';
  }

  private loadTheme(): Theme {
    const saved = localStorage.getItem(THEME_KEY);
    if (ALL_THEMES.includes(saved as Theme)) return saved as Theme;
    return 'light';
  }

  private loadBool(key: string, defaultVal: boolean): boolean {
    const saved = localStorage.getItem(key);
    if (saved === null) return defaultVal;
    return saved === '1';
  }

  private saveBool(key: string, val: boolean): void {
    localStorage.setItem(key, val ? '1' : '0');
  }

  save(mode: ControlMode): void {
    this.mode = mode;
    localStorage.setItem(MODE_KEY, mode);
  }

  getMode(): ControlMode {
    return this.mode;
  }

  hasSaved(): boolean {
    return localStorage.getItem(MODE_KEY) !== null;
  }

  setMode(mode: ControlMode): void {
    this.mode = mode;
  }

  getTheme(): Theme {
    return this.theme;
  }

  setTheme(theme: Theme): void {
    this.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }

  getVirtualButtons(): boolean {
    return this.virtualButtons;
  }

  setVirtualButtons(enabled: boolean): void {
    this.virtualButtons = enabled;
    this.saveBool(VIRTUAL_BTNS_KEY, enabled);
  }

  getAutoPause(): boolean {
    return this.autoPause;
  }

  setAutoPause(enabled: boolean): void {
    this.autoPause = enabled;
    this.saveBool(AUTO_PAUSE_KEY, enabled);
  }
}
