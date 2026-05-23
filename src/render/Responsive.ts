import { COLS, ROWS, CELL_SIZE } from '../core/constants.js';

export class Responsive {
  panelSize: { width: number; height: number } = { width: 0, height: 0 };
  holdPanelSize: { width: number; height: number } = { width: 0, height: 0 };
  cellSize: number = CELL_SIZE;
  nextCount: number = 3;
  slotHeight: number = 0;

  private boardCanvas: HTMLCanvasElement;
  private holdCanvas: HTMLCanvasElement;
  private nextCanvas: HTMLCanvasElement;

  constructor() {
    this.boardCanvas = document.getElementById('board-canvas') as HTMLCanvasElement;
    this.holdCanvas = document.getElementById('hold-canvas') as HTMLCanvasElement;
    this.nextCanvas = document.getElementById('next-canvas') as HTMLCanvasElement;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize(): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const topBarHeight = 50;
    const isTouch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
    const availH = vh - topBarHeight - (isTouch ? 130 : 0);
    const isPortrait = vw < vh;

    let cell: number;

    if (isPortrait) {
      cell = Math.min(
        Math.floor((availH - 20) / ROWS),
        Math.floor((vw - 30) / (COLS + 4))
      );
      cell = Math.max(cell, 14);
    } else {
      cell = Math.min(
        Math.floor((availH - 10) / ROWS),
        Math.floor((vw - 52) / (COLS + 8))
      );
      cell = Math.max(cell, 14);
      cell = Math.min(cell, 34);
    }

    const dpr = window.devicePixelRatio || 1;

    this.cellSize = cell;
    this.boardCanvas.style.width = `${COLS * cell}px`;
    this.boardCanvas.style.height = `${ROWS * cell}px`;
    this.boardCanvas.width = COLS * cell * dpr;
    this.boardCanvas.height = ROWS * cell * dpr;

    const pCell = cell * 0.55;
    const pieceW = Math.ceil(4 * pCell);
    const margin = 16;
    const panelW = pieceW + margin;
    const panelH = pieceW + margin;
    const nextCount = 3;
    const slotH = pieceW + margin;
    const nextPanelH = 4 + nextCount * slotH;
    this.nextCount = nextCount;
    this.slotHeight = slotH;

    const boardHeight = ROWS * cell;
    const gameArea = document.getElementById('game-area');
    if (gameArea) {
      gameArea.style.height = `${boardHeight}px`;
    }

    this.holdCanvas.style.width = `${panelW}px`;
    this.holdCanvas.style.height = `${panelH}px`;
    this.holdCanvas.width = panelW * dpr;
    this.holdCanvas.height = panelH * dpr;

    this.holdPanelSize = { width: panelW, height: panelH };

    this.nextCanvas.style.width = `${panelW}px`;
    this.nextCanvas.style.height = `${nextPanelH}px`;
    this.nextCanvas.width = panelW * dpr;
    this.nextCanvas.height = nextPanelH * dpr;

    this.panelSize = { width: panelW, height: nextPanelH };
  }

  getDpr(): number {
    return window.devicePixelRatio || 1;
  }
}
