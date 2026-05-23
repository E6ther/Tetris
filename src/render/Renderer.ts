import { PieceType, RotationState, Recommendation, PatternMatchResult, ClearAnimInfo, Particle, Theme } from '../core/types.js';
import { COLS, ROWS, PIECE_COLORS, PIECE_SHAPES, CLEAR_ANIM_DURATION, THEMES, THEME_PIECE_COLORS, INDEX_TO_PIECE } from '../core/constants.js';
import { getPieceCells } from '../core/Piece.js';
import { Responsive } from './Responsive.js';

export class Renderer {
  private boardCtx: CanvasRenderingContext2D;
  private holdCtx: CanvasRenderingContext2D;
  private nextCtx: CanvasRenderingContext2D;
  private responsive: Responsive;
  private theme: Theme = 'light';
  private themeColors: Record<string, string> = THEMES.light;

  constructor(responsive: Responsive) {
    this.responsive = responsive;
    this.boardCtx = this.getCtx('board-canvas');
    this.holdCtx = this.getCtx('hold-canvas');
    this.nextCtx = this.getCtx('next-canvas');
    this.applyThemeCss();
  }

  setTheme(theme: Theme): void {
    this.theme = theme;
    this.themeColors = THEMES[theme];
    this.applyThemeCss();
  }

  private applyThemeCss(): void {
    document.documentElement.setAttribute('data-theme', this.theme);
  }

  private getCtx(id: string): CanvasRenderingContext2D {
    const canvas = document.getElementById(id) as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    return ctx;
  }

  render(
    board: number[][],
    activePiece: { type: PieceType; rotation: RotationState; x: number; y: number } | null,
    ghostY: number,
    holdPiece: PieceType | null,
    nextPieces: PieceType[],
    recommendation: Recommendation | null,
    patternMatches: PatternMatchResult[],
    tspinLearning: boolean,
    gamePhase: string,
    particles: Particle[],
    clearAnim: ClearAnimInfo | null,
  ): void {
    this.renderBoard(board, activePiece, ghostY, recommendation, patternMatches, tspinLearning, particles, clearAnim);
    this.renderHold(holdPiece);
    this.renderNext(nextPieces);
    this.updateUI(gamePhase);
  }

  private renderBoard(
    board: number[][],
    activePiece: { type: PieceType; rotation: RotationState; x: number; y: number } | null,
    ghostY: number,
    recommendation: Recommendation | null,
    patternMatches: PatternMatchResult[],
    tspinLearning: boolean,
    particles: Particle[],
    clearAnim: ClearAnimInfo | null,
  ): void {
    const dpr = this.responsive.getDpr();
    const cell = this.responsive.cellSize;
    const w = COLS * cell * dpr;
    const h = ROWS * cell * dpr;

    this.boardCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.boardCtx.clearRect(0, 0, COLS * cell, ROWS * cell);

    this.boardCtx.fillStyle = this.themeColors.boardBg;
    this.boardCtx.fillRect(0, 0, COLS * cell, ROWS * cell);

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const val = board[row][col];
        if (val !== 0) {
          this.drawCell(this.boardCtx, col, row, cell, this.indexToColor(val));
        } else {
          this.boardCtx.fillStyle = this.themeColors.cellEmpty;
          this.boardCtx.fillRect(col * cell + 0.5, row * cell + 0.5, cell - 1, cell - 1);
        }
      }
    }

    if (clearAnim) {
      const progress = Math.min(1, clearAnim.timer / CLEAR_ANIM_DURATION);
      const waveFront = progress * COLS;
      for (const rowBuf of clearAnim.rows) {
        const row = rowBuf - 4;
        if (row < 0 || row >= ROWS) continue;
        for (let col = 0; col < COLS; col++) {
          const dist = Math.min(...clearAnim.cols.map(tc => Math.abs(col - tc)));
          if (dist < waveFront) {
            this.drawCell(this.boardCtx, col, row, cell, this.themeColors.gridLine);
            this.boardCtx.strokeStyle = '#ffffff';
            this.boardCtx.lineWidth = 1.5;
            this.boardCtx.strokeRect(col * cell + 1.5, row * cell + 1.5, cell - 3, cell - 3);
          }
          if (dist >= waveFront - 1 && dist <= waveFront + 0.5) {
            const flashAlpha = 0.6 * (1 - Math.abs(dist - waveFront) / 1.5);
            this.boardCtx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
            this.boardCtx.fillRect(col * cell, row * cell, cell, cell);
          }
        }
      }
    }

    if (tspinLearning && patternMatches.length > 0) {
      this.renderPatternOverlay(patternMatches, cell);
    }

    if (recommendation && tspinLearning && activePiece) {
      const recCells = getPieceCells(
        recommendation.pieceType,
        recommendation.rotation,
        recommendation.x,
        recommendation.y - 4
      );
      for (const { x, y } of recCells) {
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          this.boardCtx.strokeStyle = '#00ff88';
          this.boardCtx.lineWidth = 2;
          this.boardCtx.globalAlpha = 0.7;
          this.boardCtx.strokeRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
          this.boardCtx.fillStyle = 'rgba(0, 255, 136, 0.2)';
          this.boardCtx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
          this.boardCtx.globalAlpha = 1;
        }
      }
    }

    if (activePiece) {
      const ghostCells = getPieceCells(activePiece.type, activePiece.rotation, activePiece.x, ghostY - 4);
      for (const { x, y } of ghostCells) {
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          const color = this.pieceColor(activePiece.type);
          this.boardCtx.fillStyle = color;
          this.boardCtx.globalAlpha = 0.15;
          this.boardCtx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
          this.boardCtx.strokeStyle = color;
          this.boardCtx.globalAlpha = 0.6;
          this.boardCtx.lineWidth = 2;
          this.boardCtx.strokeRect(x * cell + 1.5, y * cell + 1.5, cell - 3, cell - 3);
          this.boardCtx.globalAlpha = 1;
        }
      }

      const cells = getPieceCells(activePiece.type, activePiece.rotation, activePiece.x, activePiece.y - 4);
      for (const { x, y } of cells) {
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          this.drawCell(this.boardCtx, x, y, cell, this.pieceColor(activePiece.type));
        }
      }
    }

    for (let col = 0; col <= COLS; col++) {
      this.boardCtx.strokeStyle = this.themeColors.gridLine;
      this.boardCtx.lineWidth = 0.5;
      this.boardCtx.beginPath();
      this.boardCtx.moveTo(col * cell, 0);
      this.boardCtx.lineTo(col * cell, ROWS * cell);
      this.boardCtx.stroke();
    }
    for (let row = 0; row <= ROWS; row++) {
      this.boardCtx.strokeStyle = this.themeColors.gridLine;
      this.boardCtx.lineWidth = 0.5;
      this.boardCtx.beginPath();
      this.boardCtx.moveTo(0, row * cell);
      this.boardCtx.lineTo(COLS * cell, row * cell);
      this.boardCtx.stroke();
    }

    for (const p of particles) {
      const px = p.x * cell;
      const py = p.y * cell;
      const s = p.size;
      const alpha = Math.max(0, p.life / p.maxLife);
      this.boardCtx.globalAlpha = alpha * 0.85;
      this.boardCtx.fillStyle = p.color;
      this.boardCtx.beginPath();
      this.boardCtx.moveTo(px, py - s);
      this.boardCtx.lineTo(px + s, py);
      this.boardCtx.lineTo(px, py + s);
      this.boardCtx.lineTo(px - s, py);
      this.boardCtx.closePath();
      this.boardCtx.fill();
      this.boardCtx.globalAlpha = 1;
    }
  }

  private renderPatternOverlay(patterns: PatternMatchResult[], cell: number): void {
    for (const match of patterns) {
      if (match.blocked) continue;
      const ox = match.boardOffset.x;
      const oy = match.boardOffset.y - 4;

      for (const s of match.pattern.solid) {
        const x = ox + s.x;
        const y = oy + s.y;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          if (match.matchedSolid.some(m => m.x === s.x && m.y === s.y)) {
            this.boardCtx.fillStyle = 'rgba(0, 255, 0, 0.15)';
            this.boardCtx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
            this.boardCtx.strokeStyle = 'rgba(0, 255, 0, 0.4)';
            this.boardCtx.lineWidth = 1;
            this.boardCtx.strokeRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
          }
        }
      }

      for (const m of match.missingSolid) {
        const x = ox + m.x;
        const y = oy + m.y;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          const time = Date.now() / 500;
          const alpha = 0.3 + Math.sin(time) * 0.2;
          this.boardCtx.fillStyle = `rgba(255, 255, 0, ${alpha})`;
          this.boardCtx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
        }
      }

      for (const e of match.pattern.empty) {
        const x = ox + e.x;
        const y = oy + e.y;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
          this.boardCtx.fillStyle = 'rgba(0, 200, 255, 0.1)';
          this.boardCtx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
          this.boardCtx.strokeStyle = 'rgba(0, 200, 255, 0.3)';
          this.boardCtx.lineWidth = 1;
          this.boardCtx.setLineDash([2, 2]);
          this.boardCtx.strokeRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
          this.boardCtx.setLineDash([]);
        }
      }
    }
  }

  private renderHold(piece: PieceType | null): void {
    const dpr = this.responsive.getDpr();
    const cell = this.responsive.cellSize;
    const pw = this.responsive.holdPanelSize.width;
    const ph = this.responsive.holdPanelSize.height;

    this.holdCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.holdCtx.clearRect(0, 0, pw, ph);
    this.holdCtx.fillStyle = this.themeColors.panelBg;
    this.holdCtx.fillRect(0, 0, pw, ph);

    if (piece) {
      this.drawPiecePreview(this.holdCtx, piece, cell, pw, ph);
    }
  }

  private renderNext(pieces: PieceType[]): void {
    const dpr = this.responsive.getDpr();
    const cell = this.responsive.cellSize;
    const pw = this.responsive.panelSize.width;

    this.nextCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.nextCtx.clearRect(0, 0, pw, this.responsive.panelSize.height);
    this.nextCtx.fillStyle = this.themeColors.panelBg;
    this.nextCtx.fillRect(0, 0, pw, this.responsive.panelSize.height);

    const slotH = this.responsive.slotHeight;
    const maxPieces = this.responsive.nextCount;
    for (let i = 0; i < Math.min(pieces.length, maxPieces); i++) {
      this.drawPiecePreview(this.nextCtx, pieces[i], cell, pw, slotH, i * slotH + 4);
    }
  }

  private drawPiecePreview(ctx: CanvasRenderingContext2D, type: PieceType, cell: number, pw: number, ph: number, offsetY: number = 0): void {
    const shape = PIECE_SHAPES[type][0];
    const size = shape.length;
    const color = this.pieceColor(type);

    const previewCell = Math.min(cell * 0.55, (pw - 16) / size, (ph - 16) / size);
    const totalW = size * previewCell;
    const totalH = size * previewCell;
    const offsetX = (pw - totalW) / 2;
    const oy = offsetY + (ph - totalH) / 2;

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (shape[row][col]) {
          ctx.fillStyle = color;
          ctx.fillRect(offsetX + col * previewCell + 1, oy + row * previewCell + 1, previewCell - 2, previewCell - 2);
        }
      }
    }
  }

  private drawCell(ctx: CanvasRenderingContext2D, col: number, row: number, cell: number, color: string): void {
    const x = col * cell;
    const y = row * cell;
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);

    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 1, y + 1, cell - 2, 3);
    ctx.fillRect(x + 1, y + 1, 3, cell - 2);

    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(x + 1, y + cell - 4, cell - 2, 3);
    ctx.fillRect(x + cell - 4, y + 1, 3, cell - 2);
  }

  private indexToColor(idx: number): string {
    return this.pieceColor(INDEX_TO_PIECE[idx]) || '#94a3b8';
  }

  private pieceColor(type: PieceType): string {
    return (THEME_PIECE_COLORS[this.theme] || PIECE_COLORS)[type];
  }

  private updateUI(gamePhase: string): void {
    const gearEl = document.getElementById('settings-gear');
    if (gearEl) {
      gearEl.classList.toggle('hidden', gamePhase === 'menu');
    }
  }

  updateScore(score: number, level: number, lines: number): void {
    const scoreEl = document.getElementById('score-value');
    const levelEl = document.getElementById('level-value');
    const linesEl = document.getElementById('lines-value');
    if (scoreEl) scoreEl.textContent = score.toLocaleString();
    if (levelEl) levelEl.textContent = String(level);
    if (linesEl) linesEl.textContent = String(lines);
  }

  showGameOver(score: number, level: number, lines: number): void {
    const overlay = document.getElementById('gameover-overlay');
    const scoreEl = document.getElementById('gameover-score');
    const levelEl = document.getElementById('gameover-level');
    const linesEl = document.getElementById('gameover-lines');
    if (overlay) overlay.classList.remove('hidden');
    if (scoreEl) scoreEl.textContent = score.toLocaleString();
    if (levelEl) levelEl.textContent = String(level);
    if (linesEl) linesEl.textContent = String(lines);
  }

  hideGameOver(): void {
    document.getElementById('gameover-overlay')?.classList.add('hidden');
  }

  showPause(): void {
    document.getElementById('pause-overlay')?.classList.remove('hidden');
  }

  hidePause(): void {
    document.getElementById('pause-overlay')?.classList.add('hidden');
  }
}
