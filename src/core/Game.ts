import { GameState, ActivePiece, PieceType, RotationState, Recommendation, PatternMatchResult, InputAction, Particle } from './types.js';
import { Board } from './Board.js';
import { Randomizer } from './Randomizer.js';
import { getPieceCells, tryRotate, ghostDropY } from './Piece.js';
import {
  COLS, TOTAL_ROWS, ROWS, SPAWN_POSITIONS,
  LOCK_DELAY, SCORE_TABLE, LINES_PER_LEVEL, CLEAR_ANIM_DURATION, getDropInterval, PIECE_SHAPES, PIECE_COLORS, INDEX_TO_PIECE,
} from './constants.js';
import { PatternMatcher } from '../ai/PatternMatcher.js';
import { Evaluator } from '../ai/Evaluator.js';

export type GameEvent = 'line_clear' | 'level_up' | 'game_over' | 'lock';

export class Game {
  state: GameState;
  board: Board;
  randomizer: Randomizer;
  patternMatcher: PatternMatcher;
  evaluator: Evaluator;

  private dropTimer: number = 0;
  private lockTimer: number = 0;
  private isLocking: boolean = false;
  private listeners: Map<GameEvent, (() => void)[]> = new Map();
  private dirty: boolean = false;
  private lastClearedLines: number = 0;
  private readonly SAVE_KEY = 'tetris_save';

  constructor() {
    this.board = new Board();
    this.randomizer = new Randomizer();
    this.patternMatcher = new PatternMatcher();
    this.evaluator = new Evaluator();
    this.state = this.createInitialState();
  }

  private createInitialState(): GameState {
    return {
      phase: 'menu',
      board: [],
      activePiece: null,
      holdPiece: null,
      canHold: true,
      nextQueue: [],
      score: 0,
      level: 1,
      lines: 0,
      bag: [],
      tspinLearning: false,
      recommendation: null,
      patternMatches: [],
      ghostY: 0,
      particles: [],
      clearAnim: null,
    };
  }

  on(event: GameEvent, cb: () => void): void {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event)!.push(cb);
  }

  private emit(event: GameEvent): void {
    this.listeners.get(event)?.forEach(cb => cb());
  }

  start(): void {
    this.clearSave();
    this.board.reset();
    this.randomizer.reset();
    this.state.score = 0;
    this.state.level = 1;
    this.state.lines = 0;
    this.state.holdPiece = null;
    this.state.canHold = true;
    this.state.phase = 'playing';
    this.state.nextQueue = [
      this.randomizer.next(),
      this.randomizer.next(),
      this.randomizer.next(),
    ];
    this.state.recommendation = null;
    this.state.patternMatches = [];
    this.state.particles = [];
    this.state.clearAnim = null;
    this.spawnPiece();
  }

  private spawnPiece(): void {
    const type = this.state.nextQueue.shift()!;
    this.state.nextQueue.push(this.randomizer.next());

    const pos = SPAWN_POSITIONS[type];
    const piece: ActivePiece = { type, rotation: 0, x: pos.x, y: pos.y };

    const cells = getPieceCells(type, 0, pos.x, pos.y);
    if (this.board.checkCollision(cells)) {
      this.state.phase = 'gameover';
      this.state.activePiece = null;
      this.emit('game_over');
      return;
    }

    this.state.activePiece = piece;
    this.state.canHold = true;
    this.isLocking = false;
    this.lockTimer = 0;
    this.dropTimer = 0;
    this.updateGhost();
    this.dirty = true;
    if (this.state.tspinLearning) this.updateRecommendation();
  }

  private updateGhost(): void {
    if (!this.state.activePiece) return;
    const { type, rotation, x, y } = this.state.activePiece;
    this.state.ghostY = ghostDropY(
      type, rotation, x, y, TOTAL_ROWS,
      (cells) => this.board.checkCollision(cells)
    );
  }

  handleInput(action: InputAction): void {
    if (this.state.phase === 'gameover') {
      if (action === 'confirm') this.start();
      return;
    }

    if (action === 'pause') {
      if (this.state.phase === 'playing') {
        this.state.phase = 'paused';
      } else if (this.state.phase === 'paused') {
        this.state.phase = 'playing';
      }
      return;
    }

    if (action === 'tspin_toggle') {
      this.state.tspinLearning = !this.state.tspinLearning;
      if (this.state.tspinLearning) this.updateRecommendation();
      else this.state.recommendation = null;
      return;
    }

    if (this.state.phase !== 'playing' || !this.state.activePiece || this.state.clearAnim) return;

    const p = this.state.activePiece;
    let moved = false;

    switch (action) {
      case 'move_left': {
        const cells = getPieceCells(p.type, p.rotation, p.x - 1, p.y);
        if (!this.board.checkCollision(cells)) {
          p.x -= 1;
          moved = true;
        }
        break;
      }
      case 'move_right': {
        const cells = getPieceCells(p.type, p.rotation, p.x + 1, p.y);
        if (!this.board.checkCollision(cells)) {
          p.x += 1;
          moved = true;
        }
        break;
      }
      case 'soft_drop': {
        const cells = getPieceCells(p.type, p.rotation, p.x, p.y + 1);
        if (!this.board.checkCollision(cells)) {
          p.y += 1;
          this.state.score += 1;
          moved = true;
          this.dropTimer = 0;
        }
        break;
      }
      case 'hard_drop': {
        const gy = this.state.ghostY;
        const dist = gy - p.y;
        if (dist <= 0) {
          p.y = gy;
          this.lockPiece();
          return;
        }
        this.state.score += dist * 2;

        const color = PIECE_COLORS[p.type];
        const pieceCells = getPieceCells(p.type, p.rotation, p.x, gy);
        for (const cell of pieceCells) {
          const vx = cell.x + 0.5;
          const vy = cell.y - 4 + 0.5;
          if (vy < 0 || vy >= ROWS || vx < 0 || vx >= COLS) continue;
          const count = Math.random() < 0.5 ? 1 : 2;
          for (let i = 0; i < count; i++) {
            this.state.particles.push({
              x: vx,
              y: vy,
              vx: (Math.random() - 0.5) * 10,
              vy: -(8 + Math.random() * 6),
              color,
              life: 300 + Math.random() * 200,
              maxLife: 300 + Math.random() * 200,
              size: 2 + Math.random() * 2.5,
            });
          }
        }

        p.y = gy;
        this.lockPiece();
        return;
      }
      case 'rotate_cw': {
        const to = ((p.rotation + 1) % 4) as RotationState;
        const result = tryRotate(
          p.type, p.rotation, to, p.x, p.y,
          (cells) => this.board.checkCollision(cells)
        );
        if (result) {
          p.rotation = result.rotation;
          p.x = result.x;
          p.y = result.y;
          moved = true;
        }
        break;
      }
      case 'rotate_ccw': {
        const to = ((p.rotation + 3) % 4) as RotationState;
        const result = tryRotate(
          p.type, p.rotation, to, p.x, p.y,
          (cells) => this.board.checkCollision(cells)
        );
        if (result) {
          p.rotation = result.rotation;
          p.x = result.x;
          p.y = result.y;
          moved = true;
        }
        break;
      }
      case 'hold': {
        if (!this.state.canHold) return;
        if (this.state.holdPiece === null) {
          this.state.holdPiece = p.type;
          this.spawnPiece();
        } else {
          const temp = this.state.holdPiece;
          this.state.holdPiece = p.type;
          const pos = SPAWN_POSITIONS[temp];
          p.type = temp;
          p.rotation = 0;
          p.x = pos.x;
          p.y = pos.y;
          const cells = getPieceCells(temp, 0, pos.x, pos.y);
          if (this.board.checkCollision(cells)) {
            this.state.phase = 'gameover';
            this.state.activePiece = null;
            this.emit('game_over');
            return;
          }
        }
        this.state.canHold = false;
        moved = true;
        break;
      }
    }

    if (moved) {
      this.isLocking = false;
      this.lockTimer = 0;
      this.updateGhost();
      if (this.state.tspinLearning) this.updateRecommendation();
      this.dirty = true;
    }
  }

  update(dt: number): void {
    if (this.state.clearAnim) {
      this.state.clearAnim.timer += dt;
      if (this.state.clearAnim.timer >= CLEAR_ANIM_DURATION) {
        this.commitClear();
        this.state.clearAnim = null;
      }
      return;
    }

    for (const p of this.state.particles) {
      p.vy += 12 * dt / 1000;
      p.x += p.vx * dt / 1000;
      p.y += p.vy * dt / 1000;
      p.life -= dt;
    }
    this.state.particles = this.state.particles.filter(p => p.life > 0);

    if (this.state.phase !== 'playing' || !this.state.activePiece) return;

    const interval = getDropInterval(this.state.level);
    this.dropTimer += dt;

    const p = this.state.activePiece;
    const cellsBelow = getPieceCells(p.type, p.rotation, p.x, p.y + 1);
    const onGround = this.board.checkCollision(cellsBelow);

    if (onGround) {
      if (!this.isLocking) {
        this.isLocking = true;
        this.lockTimer = 0;
      }
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY) {
        this.lockPiece();
        return;
      }
    } else {
      this.isLocking = false;
      this.lockTimer = 0;
      if (this.dropTimer >= interval) {
        p.y += 1;
        this.dropTimer = 0;
        this.updateGhost();
        this.dirty = true;
      }
    }
  }

  private lockPiece(): void {
    if (!this.state.activePiece) return;
    const p = this.state.activePiece;
    const cells = getPieceCells(p.type, p.rotation, p.x, p.y);
    this.board.lock(cells, p.type);
    this.emit('lock');

    const fullRows = this.board.getFullRows();
    if (fullRows.length > 0) {
      for (const rowY of fullRows) {
        for (let x = 0; x < COLS; x++) {
          const idx = this.board.grid[rowY][x];
          if (idx === 0 || Math.random() > 0.6) continue;
          this.state.particles.push({
            x: x + 0.5,
            y: rowY - 4 + 0.5,
            vx: (Math.random() - 0.5) * 12,
            vy: -(10 + Math.random() * 6),
            color: PIECE_COLORS[INDEX_TO_PIECE[idx]],
            life: 300 + Math.random() * 200,
            maxLife: 300 + Math.random() * 200,
            size: 3 + Math.random() * 3,
          });
        }
      }

      this.state.clearAnim = {
        rows: fullRows,
        cols: [4, 5],
        timer: 0,
      };
      this.state.activePiece = null;
      return;
    }

    this.spawnPiece();
  }

  private commitClear(): void {
    const cleared = this.board.clearLines();
    if (cleared > 0) {
      this.lastClearedLines = cleared;
      const base = SCORE_TABLE[cleared] || 0;
      this.state.score += base * this.state.level;
      this.state.lines += cleared;
      const newLevel = Math.floor(this.state.lines / LINES_PER_LEVEL) + 1;
      if (newLevel > this.state.level) {
        this.state.level = newLevel;
        this.emit('level_up');
      }
      this.emit('line_clear');
    }
    this.spawnPiece();
  }

  private updateRecommendation(): void {
    if (!this.state.activePiece) return;
    const boardClone = this.board.clone();

    this.state.patternMatches = this.patternMatcher.scan(boardClone);
    this.state.recommendation = this.evaluator.evaluate({
      currentPiece: this.state.activePiece,
      holdPiece: this.state.holdPiece,
      nextPiece: this.state.nextQueue[0],
      board: boardClone,
      canHold: this.state.canHold,
      patterns: this.state.patternMatches,
    });
  }

  forceGameOver(): void {
    if (this.state.phase === 'playing' || this.state.phase === 'paused') {
      this.state.phase = 'gameover';
      this.state.activePiece = null;
      this.state.particles = [];
      this.state.clearAnim = null;
      this.emit('game_over');
    }
  }

  getState(): GameState {
    return this.state;
  }

  getBoardForRender(): number[][] {
    return this.board.getVisibleRows();
  }

  getNextPieces(): PieceType[] {
    return this.state.nextQueue;
  }

  getRecommendation(): Recommendation | null {
    return this.state.recommendation;
  }

  getLastClearedLines(): number {
    return this.lastClearedLines;
  }

  saveToLocal(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const g = this.state;
    const data = {
      v: 1,
      t: Date.now(),
      game: {
        phase: g.phase,
        board: this.board.grid,
        activePiece: g.activePiece ? { type: g.activePiece.type, rotation: g.activePiece.rotation, x: g.activePiece.x, y: g.activePiece.y } : null,
        holdPiece: g.holdPiece,
        canHold: g.canHold,
        nextQueue: g.nextQueue,
        score: g.score,
        level: g.level,
        lines: g.lines,
        bag: this.randomizer.getBag(),
        tspinLearning: g.tspinLearning,
      },
    };
    try { localStorage.setItem(this.SAVE_KEY, JSON.stringify(data)); } catch {}
  }

  loadFromLocal(): boolean {
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1) return false;
      const g = data.game;
      this.board.grid = g.board;
      this.randomizer.setBag(g.bag);
      this.state.phase = g.phase;
      this.state.activePiece = g.activePiece;
      this.state.holdPiece = g.holdPiece;
      this.state.canHold = g.canHold;
      this.state.nextQueue = g.nextQueue;
      this.state.score = g.score;
      this.state.level = g.level;
      this.state.lines = g.lines;
      this.state.tspinLearning = g.tspinLearning;
      this.state.particles = [];
      this.state.clearAnim = null;
      this.state.recommendation = null;
      this.state.patternMatches = [];
      this.dropTimer = 0;
      this.lockTimer = 0;
      this.isLocking = false;
      if (this.state.activePiece) {
        this.updateGhost();
        if (this.state.tspinLearning) this.updateRecommendation();
      }
      return true;
    } catch { return false; }
  }

  clearSave(): void {
    try { localStorage.removeItem(this.SAVE_KEY); } catch {}
  }
}
