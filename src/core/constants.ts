import { PieceType, RotationState } from './types.js';

export const COLS = 10;
export const ROWS = 20;
export const BUFFER_ROWS = 4;
export const TOTAL_ROWS = ROWS + BUFFER_ROWS;
export const CELL_SIZE = 30;

export const PIECE_TYPES: PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

export const PIECE_TO_INDEX: Record<PieceType, number> = {
  I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7,
};

export const INDEX_TO_PIECE: Record<number, PieceType> = {
  1: 'I', 2: 'O', 3: 'T', 4: 'S', 5: 'Z', 6: 'J', 7: 'L',
};

export const PIECE_COLORS: Record<PieceType, string> = {
  I: '#5eead4',
  O: '#fde68a',
  T: '#c4b5fd',
  S: '#86efac',
  Z: '#fca5a5',
  J: '#a5b4fc',
  L: '#fdba74',
};

export const THEMES: Record<string, Record<string, string>> = {
  light: {
    boardBg: '#eef2f6',
    cellEmpty: '#f8fafc',
    gridLine: '#e2e8f0',
    panelBg: '#ffffff',
    panelBorder: '#d1d9e6',
    textPrimary: '#1e293b',
    textSecondary: '#94a3b8',
    pageBg: '#f0f4f8',
  },
  dark: {
    boardBg: '#1a1a2e',
    cellEmpty: '#16213e',
    gridLine: '#4a4a6a',
    panelBg: '#1e1e3a',
    panelBorder: '#3a3a5c',
    textPrimary: '#e2e8f0',
    textSecondary: '#94a3b8',
    pageBg: '#0f0f23',
  },
  nord: {
    boardBg: '#434c5e',
    cellEmpty: '#3b4252',
    gridLine: '#5e687c',
    panelBg: '#3b4252',
    panelBorder: '#4c566a',
    textPrimary: '#d8dee9',
    textSecondary: '#81a1c1',
    pageBg: '#2e3440',
  },
  forest: {
    boardBg: '#1a3a1a',
    cellEmpty: '#1e4a1e',
    gridLine: '#4a7a4a',
    panelBg: '#224422',
    panelBorder: '#3a6a3a',
    textPrimary: '#d1d5db',
    textSecondary: '#6aaa6a',
    pageBg: '#1e3a1e',
  },
  sunset: {
    boardBg: '#221630',
    cellEmpty: '#2a1a35',
    gridLine: '#5a3a5e',
    panelBg: '#2a1a2e',
    panelBorder: '#4a2a4e',
    textPrimary: '#e2d5c8',
    textSecondary: '#b89a8a',
    pageBg: '#1a1a2e',
  },
  green: {
    boardBg: '#c8e6c9',
    cellEmpty: '#e8f5e9',
    gridLine: '#a5d6a7',
    panelBg: '#e8f5e9',
    panelBorder: '#81c784',
    textPrimary: '#2e7d32',
    textSecondary: '#66bb6a',
    pageBg: '#e8f5e9',
  },
};

export const THEME_PIECE_COLORS: Record<string, Record<PieceType, string>> = {
  light: {
    I: '#5eead4', O: '#fde68a', T: '#c4b5fd', S: '#86efac', Z: '#fca5a5', J: '#a5b4fc', L: '#fdba74',
  },
  dark: {
    I: '#22d3ee', O: '#facc15', T: '#a78bfa', S: '#4ade80', Z: '#fb7185', J: '#818cf8', L: '#fb923c',
  },
  nord: {
    I: '#88c0d0', O: '#ebcb8b', T: '#b48ead', S: '#a3be8c', Z: '#bf616a', J: '#81a1c1', L: '#d08770',
  },
  forest: {
    I: '#6ee7b7', O: '#fcd34d', T: '#c084fc', S: '#6ee7b7', Z: '#f87171', J: '#93c5fd', L: '#fb923c',
  },
  sunset: {
    I: '#67e8f9', O: '#fde047', T: '#e879f9', S: '#a3e635', Z: '#fb923c', J: '#c084fc', L: '#f87171',
  },
  green: {
    I: '#80cbc4', O: '#ffd54f', T: '#b39ddb', S: '#a5d6a7', Z: '#ef9a9a', J: '#90caf9', L: '#ffcc80',
  },
};

export const PIECE_SHAPES: Record<PieceType, number[][][]> = {
  I: [
    [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
    [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
    [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
    [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]],
  ],
  O: [
    [[0,0,0,0],[0,1,1,0],[0,1,1,0],[0,0,0,0]],
    [[0,0,0,0],[0,1,1,0],[0,1,1,0],[0,0,0,0]],
    [[0,0,0,0],[0,1,1,0],[0,1,1,0],[0,0,0,0]],
    [[0,0,0,0],[0,1,1,0],[0,1,1,0],[0,0,0,0]],
  ],
  T: [
    [[0,1,0],[1,1,1],[0,0,0]],
    [[0,1,0],[0,1,1],[0,1,0]],
    [[0,0,0],[1,1,1],[0,1,0]],
    [[0,1,0],[1,1,0],[0,1,0]],
  ],
  S: [
    [[0,1,1],[1,1,0],[0,0,0]],
    [[0,1,0],[0,1,1],[0,0,1]],
    [[0,0,0],[0,1,1],[1,1,0]],
    [[1,0,0],[1,1,0],[0,1,0]],
  ],
  Z: [
    [[1,1,0],[0,1,1],[0,0,0]],
    [[0,0,1],[0,1,1],[0,1,0]],
    [[0,0,0],[1,1,0],[0,1,1]],
    [[0,1,0],[1,1,0],[1,0,0]],
  ],
  J: [
    [[1,0,0],[1,1,1],[0,0,0]],
    [[0,1,1],[0,1,0],[0,1,0]],
    [[0,0,0],[1,1,1],[0,0,1]],
    [[0,1,0],[0,1,0],[1,1,0]],
  ],
  L: [
    [[0,0,1],[1,1,1],[0,0,0]],
    [[0,1,0],[0,1,0],[0,1,1]],
    [[0,0,0],[1,1,1],[1,0,0]],
    [[1,1,0],[0,1,0],[0,1,0]],
  ],
};

export const SPAWN_POSITIONS: Record<PieceType, { x: number; y: number }> = {
  I: { x: 3, y: 3 },
  O: { x: 3, y: 2 },
  T: { x: 3, y: 3 },
  S: { x: 3, y: 3 },
  Z: { x: 3, y: 3 },
  J: { x: 3, y: 3 },
  L: { x: 3, y: 3 },
};

export const PIECE_SIZE: Record<PieceType, number> = {
  I: 4, O: 4, T: 3, S: 3, Z: 3, J: 3, L: 3,
};

type KickKey = `${RotationState}>${RotationState}`;

const JLSZT_CW: Partial<Record<KickKey, [number, number][]>> = {
  '0>1': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '1>2': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
  '2>3': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
  '3>0': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
};

const JLSZT_CCW: Partial<Record<KickKey, [number, number][]>> = {
  '1>0': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
  '2>1': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '3>2': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '0>3': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
};

const I_CW: Partial<Record<KickKey, [number, number][]>> = {
  '0>1': [[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
  '1>2': [[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
  '2>3': [[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
  '3>0': [[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
};

const I_CCW: Partial<Record<KickKey, [number, number][]>> = {
  '1>0': [[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
  '2>1': [[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
  '3>2': [[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
  '0>3': [[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
};

export function getWallKicks(
  piece: PieceType,
  from: RotationState,
  to: RotationState
): [number, number][] {
  const key = `${from}>${to}` as KickKey;
  if (piece === 'I') {
    const diff = (to - from + 4) % 4;
    if (diff === 1) return I_CW[key]!;
    if (diff === 3) return I_CCW[key]!;
    return [[0, 0]];
  }
  if (piece === 'O') return [[0, 0]];
  const diff = (to - from + 4) % 4;
  if (diff === 1) return JLSZT_CW[key]!;
  if (diff === 3) return JLSZT_CCW[key]!;
  return [[0, 0]];
}

export const LOCK_DELAY = 500;
export const DAS_DELAY = 167;
export const ARR_DELAY = 33;

export function getDropInterval(level: number): number {
  const speeds = [800, 720, 630, 550, 470, 380, 300, 220, 140, 100, 80, 60, 50, 40, 30];
  if (level <= speeds.length) return speeds[level - 1];
  return 30;
}

export const SCORE_TABLE: Record<number, number> = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

export const LINES_PER_LEVEL = 10;
export const CLEAR_ANIM_DURATION = 100;
