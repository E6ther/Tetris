import { Game } from './core/Game.js';
import { Controls } from './input/Controls.js';
import { KeyboardHandler } from './input/Keyboard.js';
import { TouchHandler } from './input/Touch.js';
import { Renderer } from './render/Renderer.js';
import { Responsive } from './render/Responsive.js';
import { Menu } from './ui/Menu.js';
import { Sound } from './audio/Sound.js';
import { InputAction } from './core/types.js';

class TetrisApp {
  private game: Game;
  private controls: Controls;
  private keyboard: KeyboardHandler;
  private touch: TouchHandler;
  private responsive: Responsive;
  private renderer: Renderer;
  private menu: Menu;
  private sound: Sound;

  private lastTime: number = 0;
  private running: boolean = false;
  private autoPausedBySettings: boolean = false;
  private autoPauseEnabled: boolean = true;

  private detectTouch(): void {
    const isTouch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    document.documentElement.setAttribute('data-touch', String(isTouch));
  }

  constructor() {
    this.detectTouch();
    this.controls = new Controls();
    this.game = new Game();
    this.keyboard = new KeyboardHandler();
    this.touch = new TouchHandler('touch-controls');
    this.responsive = new Responsive();
    this.renderer = new Renderer(this.responsive);
    this.menu = new Menu(this.controls);
    this.sound = new Sound();
    this.sound.init();
    this.sound.setMuted(this.controls.getMuted());
    this.renderer.setTheme(this.controls.getTheme());
    this.autoPauseEnabled = this.controls.getAutoPause();
    this.applyVirtualButtons();

    this.setupEventHandlers();
    this.setupGameEvents();
    this.setupAutoPause();

    if (this.game.loadFromLocal()) {
      this.menu.hideInitial();
      this.keyboard.setMode(this.controls.getMode());
      this.touch.setMode(this.controls.getMode());
      this.touch.setTspinActive(this.game.getState().tspinLearning);
      this.menu.setTspinActive(this.game.getState().tspinLearning);
      this.responsive.resize();
      this.game.getState().phase = 'paused';
      this.renderer.showPause();
    } else if (this.controls.hasSaved()) {
      this.menu.hideInitial();
      this.startGame();
    } else {
      this.menu.showInitial();
    }

    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private setupEventHandlers(): void {
    this.menu.onStartGame((mode) => {
      this.controls.save(mode);
      this.keyboard.setMode(mode);
      this.touch.setMode(mode);
      this.menu.hideInitial();
      this.startGame();
    });

    this.menu.onModeChanged((mode) => {
      this.keyboard.setMode(mode);
      this.touch.setMode(mode);
    });

    this.menu.onTspinToggled(() => {
      this.game.handleInput('tspin_toggle');
      const isActive = this.game.getState().tspinLearning;
      this.menu.setTspinActive(isActive);
      this.touch.setTspinActive(isActive);
    });

    this.menu.onThemeToggled((theme) => {
      this.renderer.setTheme(theme);
    });

    this.menu.onSettingsOpened(() => {
      const state = this.game.getState();
      if (state.phase === 'playing') {
        this.game.handleInput('pause');
        this.autoPausedBySettings = true;
      }
    });

    this.menu.onSettingsClosed(() => {
      if (this.autoPausedBySettings && this.game.getState().phase === 'paused') {
        this.game.handleInput('pause');
      }
      this.autoPausedBySettings = false;
    });

    this.menu.onResumed(() => {
      this.handleGameAction('pause');
    });

    this.menu.onVirtualBtnsToggled((enabled) => {
      this.applyVirtualButtons();
    });

    this.menu.onAutoPauseToggled((enabled) => {
      this.autoPauseEnabled = enabled;
    });

    document.getElementById('mute-btn')?.addEventListener('click', () => {
      const muted = !this.controls.getMuted();
      this.controls.setMuted(muted);
      this.sound.setMuted(muted);
      this.updateMuteButton();
    });

    this.updateMuteButton();

    document.getElementById('pause-btn')?.addEventListener('click', () => {
      this.handleGameAction('pause');
    });

    document.getElementById('restart-btn')?.addEventListener('click', () => {
      this.game.forceGameOver();
    });
  }

  private setupGameEvents(): void {
    this.game.on('game_over', () => {
      this.sound.gameOver();
      const state = this.game.getState();
      this.renderer.showGameOver(state.score, state.level, state.lines);
      this.game.clearSave();
    });

    this.game.on('line_clear', () => {
      this.sound.lineClear(this.game.getLastClearedLines());
      const state = this.game.getState();
      this.renderer.updateScore(state.score, state.level, state.lines);
    });

    this.game.on('level_up', () => {
      this.sound.levelUp();
      const state = this.game.getState();
      this.renderer.updateScore(state.score, state.level, state.lines);
    });

    this.game.on('lock', () => {
      this.sound.hardDrop();
      const state = this.game.getState();
      this.renderer.updateScore(state.score, state.level, state.lines);
    });
  }

  private setupAutoPause(): void {
    const pauseIfPlaying = () => {
      if (this.autoPauseEnabled && this.game.getState().phase === 'playing') {
        this.handleGameAction('pause');
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        pauseIfPlaying();
      }
    });

    window.addEventListener('blur', () => {
      pauseIfPlaying();
    });
  }

  private applyVirtualButtons(): void {
    const ctrl = document.getElementById('controls-container');
    if (ctrl) {
      ctrl.style.display = this.controls.getVirtualButtons() ? '' : 'none';
    }
  }

  private updateMuteButton(): void {
    const img = document.querySelector('#mute-btn img') as HTMLImageElement;
    if (img) {
      img.src = this.controls.getMuted() ? 'img/静音.png' : 'img/声音.png';
    }
  }

  private startGame(): void {
    this.renderer.hideGameOver();
    this.renderer.hidePause();
    this.game.start();
    this.responsive.resize();

    const state = this.game.getState();
    this.touch.setTspinActive(state.tspinLearning);
    this.menu.setTspinActive(state.tspinLearning);
  }

  private processInput(): void {
    let action: InputAction | null;
    while ((action = this.keyboard.poll()) !== null) {
      this.handleGameAction(action);
    }
    while ((action = this.touch.poll()) !== null) {
      this.handleGameAction(action);
    }
  }

  private handleGameAction(action: InputAction): void {
    if (action === 'restart') {
      this.game.forceGameOver();
      this.renderer.hideGameOver();
      this.renderer.hidePause();
      this.startGame();
      return;
    }

    if (action === 'move_left' || action === 'move_right') {
      this.sound.move();
    } else if (action === 'rotate_cw' || action === 'rotate_ccw') {
      this.sound.rotate();
    } else if (action === 'soft_drop') {
      this.sound.softDrop();
    } else if (action === 'hold') {
      this.sound.hold();
    }

    const prevPhase = this.game.getState().phase;

    if (action === 'pause') {
      const settingsOverlay = document.getElementById('settings-overlay');
      if (settingsOverlay && !settingsOverlay.classList.contains('hidden')) {
        return;
      }
      if (prevPhase === 'paused') {
        this.renderer.hidePause();
      } else if (prevPhase === 'playing') {
        this.renderer.showPause();
      }
    }

    if (action === 'confirm' && prevPhase === 'gameover') {
      this.renderer.hideGameOver();
    }

    this.game.handleInput(action);

    const newState = this.game.getState();
    this.touch.setTspinActive(newState.tspinLearning);
  }

  private loop = (time: number): void => {
    const dt = time - this.lastTime;
    this.lastTime = time;

    this.processInput();

    if (this.game.getState().phase === 'playing') {
      this.game.update(dt);
    }

    this.game.saveToLocal();
    this.render();
    requestAnimationFrame(this.loop);
  };

  private render(): void {
    const state = this.game.getState();
    const board = this.game.getBoardForRender();
    const nextPieces = this.game.getNextPieces();

    const recommendation = state.tspinLearning ? this.game.getRecommendation() : null;
    const patternMatches = state.tspinLearning ? state.patternMatches : [];

    this.renderer.render(
      board,
      state.activePiece,
      state.ghostY,
      state.holdPiece,
      nextPieces,
      recommendation,
      patternMatches,
      state.tspinLearning,
      state.phase,
      state.particles,
      state.clearAnim,
    );

    this.renderer.updateScore(state.score, state.level, state.lines);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new TetrisApp();
});
