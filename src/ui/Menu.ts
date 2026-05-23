import { ControlMode, Theme } from '../core/types.js';
import { Controls } from '../input/Controls.js';

export class Menu {
  private controls: Controls;
  private onStart?: (mode: ControlMode) => void;
  private onModeChange?: (mode: ControlMode) => void;
  private onTspinToggle?: () => void;
  private onThemeToggle?: (theme: Theme) => void;
  private onSettingsOpen?: () => void;
  private onSettingsClose?: () => void;
  private onResume?: () => void;
  private onVirtualBtnsToggle?: (enabled: boolean) => void;
  private onAutoPauseToggle?: (enabled: boolean) => void;
  private tspinActive: boolean = false;
  private fromSettings: boolean = false;

  constructor(controls: Controls) {
    this.controls = controls;
    this.setup();
  }

  private setup(): void {
    const menuBtns = document.querySelectorAll('.menu-btn');
    menuBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = (btn as HTMLElement).dataset.mode as ControlMode;
        this.controls.save(mode);
        document.getElementById('menu-overlay')?.classList.add('hidden');
        if (this.fromSettings) {
          this.fromSettings = false;
          this.onModeChange?.(mode);
          this.showSettings();
        } else {
          this.onStart?.(mode);
        }
      });
    });

    document.getElementById('settings-close')?.addEventListener('click', () => {
      document.getElementById('settings-overlay')?.classList.add('hidden');
      this.onSettingsClose?.();
    });

    document.getElementById('settings-gear')?.addEventListener('click', () => {
      this.showSettings();
    });

    document.getElementById('gameover-restart')?.addEventListener('click', () => {
      document.getElementById('gameover-overlay')?.classList.add('hidden');
      const mode = this.controls.getMode();
      this.onStart?.(mode);
    });

    document.getElementById('pause-resume')?.addEventListener('click', () => {
      document.getElementById('pause-overlay')?.classList.add('hidden');
      this.onResume?.();
    });

    document.getElementById('tspin-toggle')?.addEventListener('click', () => {
      this.tspinActive = !this.tspinActive;
      this.onTspinToggle?.();
      this.updateTspinButton();
    });

    document.getElementById('virtual-btns-toggle')?.addEventListener('click', () => {
      const enabled = !this.controls.getVirtualButtons();
      this.controls.setVirtualButtons(enabled);
      this.updateVirtualBtnsButton();
      this.onVirtualBtnsToggle?.(enabled);
    });

    document.getElementById('auto-pause-toggle')?.addEventListener('click', () => {
      const enabled = !this.controls.getAutoPause();
      this.controls.setAutoPause(enabled);
      this.updateAutoPauseButton();
      this.onAutoPauseToggle?.(enabled);
    });

    const themeBtns = document.querySelectorAll('.theme-btn[data-theme]');
    themeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = (btn as HTMLElement).dataset.theme as Theme;
        this.controls.setTheme(theme);
        this.onThemeToggle?.(theme);
        themeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.getElementById('mode-select-btn')?.addEventListener('click', () => {
      this.fromSettings = true;
      document.getElementById('settings-overlay')?.classList.add('hidden');
      document.getElementById('menu-overlay')?.classList.remove('hidden');
    });
  }

  showInitial(): void {
    document.getElementById('menu-overlay')?.classList.remove('hidden');
    document.getElementById('settings-gear')?.classList.add('hidden');
    document.getElementById('pause-btn')?.classList.add('hidden');
    document.getElementById('restart-btn')?.classList.add('hidden');
  }

  hideInitial(): void {
    document.getElementById('menu-overlay')?.classList.add('hidden');
    document.getElementById('settings-gear')?.classList.remove('hidden');
    document.getElementById('pause-btn')?.classList.remove('hidden');
    document.getElementById('restart-btn')?.classList.remove('hidden');
  }

  showSettings(): void {
    this.onSettingsOpen?.();
    this.updateModeSelectButton();
    this.updateTspinButton();
    this.updateVirtualBtnsButton();
    this.updateAutoPauseButton();
    const theme = this.controls.getTheme();
    document.querySelectorAll('.theme-btn[data-theme]').forEach(btn => {
      btn.classList.toggle('active', (btn as HTMLElement).dataset.theme === theme);
    });
    document.getElementById('settings-overlay')?.classList.remove('hidden');
  }

  private updateModeSelectButton(): void {
    const btn = document.getElementById('mode-select-btn');
    if (!btn) return;
    if (this.controls.getMode() === 'arrows') {
      btn.textContent = '方向键';
      btn.title = '移动: ←→  硬降: ↑  软降: ↓  旋转: AD  Hold: S  虚拟按键: 右方向左旋转';
    } else {
      btn.textContent = 'WASD';
      btn.title = '移动: AD  硬降: W  软降: S  旋转: ←→  Hold: ↓  虚拟按键: 左方向右旋转';
    }
  }

  private updateTspinButton(): void {
    const btn = document.getElementById('tspin-toggle');
    if (btn) {
      btn.textContent = this.tspinActive ? '开启' : '关闭';
      btn.classList.toggle('active', this.tspinActive);
    }
  }

  private updateVirtualBtnsButton(): void {
    const btn = document.getElementById('virtual-btns-toggle');
    if (btn) {
      const enabled = this.controls.getVirtualButtons();
      btn.textContent = enabled ? '开启' : '关闭';
      btn.classList.toggle('active', enabled);
    }
  }

  private updateAutoPauseButton(): void {
    const btn = document.getElementById('auto-pause-toggle');
    if (btn) {
      const enabled = this.controls.getAutoPause();
      btn.textContent = enabled ? '开启' : '关闭';
      btn.classList.toggle('active', enabled);
    }
  }

  setTspinActive(active: boolean): void {
    this.tspinActive = active;
    this.updateTspinButton();
  }

  onStartGame(cb: (mode: ControlMode) => void): void {
    this.onStart = cb;
  }

  onModeChanged(cb: (mode: ControlMode) => void): void {
    this.onModeChange = cb;
  }

  onTspinToggled(cb: () => void): void {
    this.onTspinToggle = cb;
  }

  onThemeToggled(cb: (theme: Theme) => void): void {
    this.onThemeToggle = cb;
  }

  onSettingsOpened(cb: () => void): void {
    this.onSettingsOpen = cb;
  }

  onSettingsClosed(cb: () => void): void {
    this.onSettingsClose = cb;
  }

  onResumed(cb: () => void): void {
    this.onResume = cb;
  }

  onVirtualBtnsToggled(cb: (enabled: boolean) => void): void {
    this.onVirtualBtnsToggle = cb;
  }

  onAutoPauseToggled(cb: (enabled: boolean) => void): void {
    this.onAutoPauseToggle = cb;
  }

  getCurrentMode(): ControlMode {
    return this.controls.getMode();
  }
}
