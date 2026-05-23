import { Position, PieceType, RotationState } from './types.js';
import { COLS, TOTAL_ROWS, ROWS, BUFFER_ROWS, PIECE_TO_INDEX } from './constants.js';
import { getPieceCells } from './Piece.js';

export class Board {
  grid: number[][];

  constructor() {
    this.grid = this.createEmpty();
  }

  private createEmpty(): number[][] {
    return Array.from({ length: TOTAL_ROWS }, () => Array(COLS).fill(0));
  }

  reset(): void {
    this.grid = this.createEmpty();
  }

  isInBounds(x: number, y: number): boolean {
    return x >= 0 && x < COLS && y < TOTAL_ROWS;
  }

  isOccupied(x: number, y: number): boolean {
    if (y < 0) return false;
    if (!this.isInBounds(x, y)) return true;
    return this.grid[y][x] !== 0;
  }

  checkCollision(cells: Position[]): boolean {
    for (const { x, y } of cells) {
      if (this.isOccupied(x, y)) return true;
    }
    return false;
  }

  lock(cells: Position[], pieceType: PieceType): void {
    const colorIdx = PIECE_TO_INDEX[pieceType];
    for (const { x, y } of cells) {
      if (y >= 0 && y < TOTAL_ROWS && x >= 0 && x < COLS) {
        this.grid[y][x] = colorIdx;
      }
    }
  }

  getFullRows(): number[] {
    const full: number[] = [];
    for (let y = TOTAL_ROWS - 1; y >= 0; y--) {
      if (this.grid[y].every(cell => cell !== 0)) {
        full.push(y);
      }
    }
    return full;
  }

  clearLines(): number {
    let cleared = 0;
    for (let y = TOTAL_ROWS - 1; y >= 0; y--) {
      if (this.grid[y].every(cell => cell !== 0)) {
        this.grid.splice(y, 1);
        this.grid.unshift(Array(COLS).fill(0));
        cleared++;
        y++;
      }
    }
    return cleared;
  }

  getCell(y: number, x: number): number {
    if (y < 0 || y >= TOTAL_ROWS || x < 0 || x >= COLS) return 0;
    return this.grid[y][x];
  }

  getVisibleRows(): number[][] {
    return this.grid.slice(BUFFER_ROWS);
  }

  getHeightAt(col: number): number {
    for (let y = 0; y < TOTAL_ROWS; y++) {
      if (this.grid[y][col] !== 0) return TOTAL_ROWS - y;
    }
    return 0;
  }

  getMaxHeight(): number {
    let max = 0;
    for (let x = 0; x < COLS; x++) {
      max = Math.max(max, this.getHeightAt(x));
    }
    return max;
  }

  getBumpiness(): number {
    let bump = 0;
    for (let x = 0; x < COLS - 1; x++) {
      bump += Math.abs(this.getHeightAt(x) - this.getHeightAt(x + 1));
    }
    return bump;
  }

  countHoles(): number {
    let holes = 0;
    for (let x = 0; x < COLS; x++) {
      let blocked = false;
      for (let y = 0; y < TOTAL_ROWS; y++) {
        if (this.grid[y][x] !== 0) {
          blocked = true;
        } else if (blocked) {
          holes++;
        }
      }
    }
    return holes;
  }

  simulatePlacement(cells: Position[], pieceType: PieceType): Board {
    const sim = new Board();
    for (let y = 0; y < TOTAL_ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        sim.grid[y][x] = this.grid[y][x];
      }
    }
    sim.lock(cells, pieceType);
    sim.clearLines();
    return sim;
  }

  clone(): Board {
    const b = new Board();
    for (let y = 0; y < TOTAL_ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        b.grid[y][x] = this.grid[y][x];
      }
    }
    return b;
  }
}
