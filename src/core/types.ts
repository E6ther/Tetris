export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
export type RotationState = 0 | 1 | 2 | 3;
export type ControlMode = 'arrows' | 'wasd';
export type Theme = 'light' | 'dark' | 'nord' | 'forest' | 'sunset' | 'green';
export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

export interface Position {
  x: number;
  y: number;
}

export interface ActivePiece {
  type: PieceType;
  rotation: RotationState;
  x: number;
  y: number;
}

export interface Recommendation {
  pieceType: PieceType;
  rotation: RotationState;
  x: number;
  y: number;
  fromHold: boolean;
  shouldHold: boolean;
  score: number;
}

export interface PatternSolid {
  x: number;
  y: number;
}

export interface TSpinPatternDef {
  name: string;
  type: 'TSS' | 'TSD' | 'TST';
  solid: PatternSolid[];
  empty: PatternSolid[];
  tFinalState: {
    rotation: RotationState;
    position: Position;
  };
  totalBlocks: number;
}

export interface PatternMatchResult {
  pattern: TSpinPatternDef;
  progress: number;
  matchedSolid: PatternSolid[];
  missingSolid: PatternSolid[];
  blocked: boolean;
  boardOffset: Position;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface ClearAnimInfo {
  rows: number[];
  cols: number[];
  timer: number;
}

export interface GameState {
  phase: GamePhase;
  board: number[][];
  activePiece: ActivePiece | null;
  holdPiece: PieceType | null;
  canHold: boolean;
  nextQueue: PieceType[];
  score: number;
  level: number;
  lines: number;
  bag: PieceType[];
  tspinLearning: boolean;
  recommendation: Recommendation | null;
  patternMatches: PatternMatchResult[];
  ghostY: number;
  particles: Particle[];
  clearAnim: ClearAnimInfo | null;
}

export type InputAction =
  | 'move_left'
  | 'move_right'
  | 'soft_drop'
  | 'hard_drop'
  | 'rotate_cw'
  | 'rotate_ccw'
  | 'hold'
  | 'tspin_toggle'
  | 'pause'
  | 'confirm'
  | 'restart';
