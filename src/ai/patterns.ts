import { TSpinPatternDef, PatternSolid, RotationState } from '../core/types.js';

function p(x: number, y: number): PatternSolid {
  return { x, y };
}

export const TSPIN_PATTERNS: TSpinPatternDef[] = [
  {
    name: 'T-Spin Single (TSS)',
    type: 'TSS',
    solid: [
      p(0, 0), p(1, 0), p(2, 0),
      p(0, 1),
      p(2, 1),
    ],
    empty: [
      p(1, 1),
    ],
    tFinalState: {
      rotation: 1 as RotationState,
      position: { x: 0, y: 0 },
    },
    totalBlocks: 5,
  },
  {
    name: 'T-Spin Double (TSD) - Classic',
    type: 'TSD',
    solid: [
      p(0, 0), p(0, 2), p(2, 2),
    ],
    empty: [
      p(1, 0), p(0, 1), p(1, 1), p(2, 1),
    ],
    tFinalState: {
      rotation: 0 as RotationState,
      position: { x: 0, y: 0 },
    },
    totalBlocks: 3,
  },
  {
    name: 'T-Spin Double (TSD) - Reverse',
    type: 'TSD',
    solid: [
      p(2, 0), p(0, 2), p(2, 2),
    ],
    empty: [
      p(1, 0), p(0, 1), p(1, 1), p(2, 1),
    ],
    tFinalState: {
      rotation: 0 as RotationState,
      position: { x: 0, y: 0 },
    },
    totalBlocks: 3,
  },
  {
    name: 'T-Spin Triple (TST)',
    type: 'TST',
    solid: [
      p(0, 0), p(2, 0),
      p(0, 1),
      p(0, 2), p(2, 2),
    ],
    empty: [
      p(1, 0), p(1, 1), p(2, 1), p(1, 2),
    ],
    tFinalState: {
      rotation: 1 as RotationState,
      position: { x: 0, y: 0 },
    },
    totalBlocks: 5,
  },
  {
    name: 'T-Spin Triple (TST) - Alt',
    type: 'TST',
    solid: [
      p(0, 0), p(2, 0),
      p(2, 1),
      p(0, 2), p(2, 2),
    ],
    empty: [
      p(1, 0), p(0, 1), p(1, 1), p(1, 2),
    ],
    tFinalState: {
      rotation: 3 as RotationState,
      position: { x: 0, y: 0 },
    },
    totalBlocks: 5,
  },
];
