import { PieceType, RotationState, Position } from './types.js';
import { PIECE_SHAPES, getWallKicks } from './constants.js';

export function getPieceCells(
  type: PieceType,
  rotation: RotationState,
  x: number,
  y: number
): Position[] {
  const shape = PIECE_SHAPES[type][rotation];
  const size = shape.length;
  const cells: Position[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (shape[row][col]) {
        cells.push({ x: x + col, y: y + row });
      }
    }
  }
  return cells;
}

export function tryRotate(
  type: PieceType,
  from: RotationState,
  to: RotationState,
  x: number,
  y: number,
  collisionFn: (cells: Position[]) => boolean
): { rotation: RotationState; x: number; y: number } | null {
  const kicks = getWallKicks(type, from, to);
  for (const [dx, dy] of kicks) {
    const newX = x + dx;
    const newY = y - dy;
    const cells = getPieceCells(type, to, newX, newY);
    if (!collisionFn(cells)) {
      return { rotation: to, x: newX, y: newY };
    }
  }
  return null;
}

export function ghostDropY(
  type: PieceType,
  rotation: RotationState,
  startX: number,
  startY: number,
  rows: number,
  collisionFn: (cells: Position[]) => boolean
): number {
  let y = startY;
  while (y < rows) {
    const cells = getPieceCells(type, rotation, startX, y + 1);
    if (collisionFn(cells)) break;
    y++;
  }
  return y;
}
