import { ActivePiece, PieceType, Recommendation, RotationState, PatternMatchResult, TSpinPatternDef } from '../core/types.js';
import { Board } from '../core/Board.js';
import { getPieceCells } from '../core/Piece.js';
import { COLS, TOTAL_ROWS, PIECE_SHAPES, SPAWN_POSITIONS } from '../core/constants.js';

interface EvalContext {
  currentPiece: ActivePiece;
  holdPiece: PieceType | null;
  nextPiece: PieceType;
  board: Board;
  canHold: boolean;
  patterns: PatternMatchResult[];
}

interface Candidate {
  type: PieceType;
  rotation: RotationState;
  x: number;
  y: number;
  score: number;
  fromHold: boolean;
  shouldHold: boolean;
}

export class Evaluator {
  evaluate(ctx: EvalContext): Recommendation | null {
    const candidates: Candidate[] = [];

    const currentCandidates = this.enumeratePlacements(
      ctx.currentPiece.type, ctx.board, ctx.patterns
    );
    for (const c of currentCandidates) {
      candidates.push({ ...c, fromHold: false, shouldHold: false });
    }

    if (ctx.canHold) {
      if (ctx.holdPiece !== null) {
        const holdCandidates = this.enumeratePlacements(
          ctx.holdPiece, ctx.board, ctx.patterns
        );
        for (const c of holdCandidates) {
          candidates.push({ ...c, fromHold: true, shouldHold: false });
        }
      } else {
        const nextCandidates = this.enumeratePlacements(
          ctx.nextPiece, ctx.board, ctx.patterns
        );
        for (const c of nextCandidates) {
          candidates.push({ ...c, fromHold: true, shouldHold: true });
        }
      }
    }

    if (candidates.length === 0) return null;

    for (const c of candidates) {
      c.score = this.scorePlacement(
        c, ctx.board, ctx.patterns, ctx.nextPiece
      );
    }

    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];

    return {
      pieceType: best.type,
      rotation: best.rotation,
      x: best.x,
      y: best.y,
      fromHold: best.fromHold,
      shouldHold: best.shouldHold,
      score: best.score,
    };
  }

  private enumeratePlacements(
    type: PieceType,
    board: Board,
    patterns: PatternMatchResult[]
  ): Candidate[] {
    const candidates: Candidate[] = [];
    const rotations = type === 'O' ? 1 : 4;

    for (let rot = 0; rot < rotations; rot++) {
      const rotation = rot as RotationState;
      const shape = PIECE_SHAPES[type][rotation];
      const pieceWidth = shape[0].length;

      for (let x = 0; x <= COLS - pieceWidth; x++) {
        for (let y = 0; y < TOTAL_ROWS; y++) {
          const cells = getPieceCells(type, rotation, x, y);
          if (board.checkCollision(cells)) continue;

          const below = getPieceCells(type, rotation, x, y + 1);
          if (!board.checkCollision(below) && y + 1 < TOTAL_ROWS) continue;

          candidates.push({
            type,
            rotation,
            x,
            y,
            score: 0,
            fromHold: false,
            shouldHold: false,
          });
          break;
        }
      }
    }

    if (type === 'T') {
      this.enumerateTspinPlacements(board, patterns, candidates);
    }

    return candidates;
  }

  private enumerateTspinPlacements(
    board: Board,
    patterns: PatternMatchResult[],
    candidates: Candidate[]
  ): void {
    for (const match of patterns) {
      if (match.blocked || match.progress < 0.5) continue;
      const ox = match.boardOffset.x;
      const oy = match.boardOffset.y;
      const pattern = match.pattern;

      const targetX = ox + pattern.tFinalState.position.x;
      const targetY = oy + pattern.tFinalState.position.y;
      const targetRot = pattern.tFinalState.rotation;

      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          for (let rotOffset = 0; rotOffset < 4; rotOffset++) {
            const rot = ((targetRot + rotOffset) % 4) as RotationState;
            const px = targetX + dx;
            const py = targetY + dy;
            if (px < 0 || px > COLS - 4 || py < 0 || py >= TOTAL_ROWS) continue;
            const cells = getPieceCells('T', rot, px, py);
            if (board.checkCollision(cells)) continue;
            const below = getPieceCells('T', rot, px, py + 1);
            if (!board.checkCollision(below) && py + 1 < TOTAL_ROWS) continue;
            if (!candidates.some(c => c.x === px && c.y === py && c.rotation === rot)) {
              candidates.push({
                type: 'T',
                rotation: rot,
                x: px,
                y: py,
                score: 0,
                fromHold: false,
                shouldHold: false,
              });
            }
          }
        }
      }
    }
  }

  private scorePlacement(
    candidate: Candidate,
    board: Board,
    patterns: PatternMatchResult[],
    nextPiece: PieceType
  ): number {
    const cells = getPieceCells(candidate.type, candidate.rotation, candidate.x, candidate.y);
    if (board.checkCollision(cells)) return -99999;

    const sim = board.clone();
    sim.lock(cells, candidate.type);
    const lines = sim.clearLines();

    const simBoard = sim.clone();

    let score = 0;

    score += lines * 100;

    const match = this.checkPatternCompletion(candidate, patterns, board);
    score += match.patternScore;

    if (match.destroysPattern) score -= 1000;
    if (match.blocksEntry) score -= 500;

    const nextCandidates = this.enumeratePlacements(nextPiece, simBoard, []);
    let bestNextScore = 0;
    for (const nc of nextCandidates) {
      const ncCells = getPieceCells(nextPiece, nc.rotation, nc.x, nc.y);
      if (!simBoard.checkCollision(ncCells)) {
        const sim2 = simBoard.clone();
        sim2.lock(ncCells, nextPiece);
        const nextLines = sim2.clearLines();
        bestNextScore = Math.max(bestNextScore, nextLines * 80);
      }
    }
    score += bestNextScore * 0.5;

    const maxHeight = simBoard.getMaxHeight();
    score -= maxHeight * 3;

    const holes = simBoard.countHoles();
    score -= holes * 15;

    const bumpiness = simBoard.getBumpiness();
    score -= bumpiness * 2;

    return score;
  }

  private checkPatternCompletion(
    candidate: Candidate,
    patterns: PatternMatchResult[],
    board: Board
  ): { patternScore: number; destroysPattern: boolean; blocksEntry: boolean } {
    let patternScore = 0;
    let destroysPattern = false;
    let blocksEntry = false;

    const cells = getPieceCells(candidate.type, candidate.rotation, candidate.x, candidate.y);

    for (const match of patterns) {
      if (match.blocked) continue;
      const ox = match.boardOffset.x;
      const oy = match.boardOffset.y;

      let fillsMissing = 0;
      for (const m of match.missingSolid) {
        const bx = ox + m.x;
        const by = oy + m.y;
        if (cells.some(c => c.x === bx && c.y === by)) {
          fillsMissing++;
        }
      }

      const totalMissing = match.missingSolid.length;
      if (totalMissing > 0 && fillsMissing === totalMissing) {
        patternScore += 1500;
      } else if (fillsMissing > 0) {
        patternScore += 800 * (fillsMissing / totalMissing);
      }

      for (const e of match.pattern.empty) {
        const bx = ox + e.x;
        const by = oy + e.y;
        if (cells.some(c => c.x === bx && c.y === by)) {
          blocksEntry = true;
        }
      }
    }

    const occupiedCells = new Set(
      cells.map(c => `${c.x},${c.y}`)
    );

    for (const match of patterns) {
      if (match.blocked) continue;
      const ox = match.boardOffset.x;
      const oy = match.boardOffset.y;
      for (const s of match.matchedSolid) {
        const bx = ox + s.x;
        const by = oy + s.y;
        if (occupiedCells.has(`${bx},${by}`)) {
          destroysPattern = true;
          break;
        }
      }
      if (destroysPattern) break;
    }

    return { patternScore, destroysPattern, blocksEntry };
  }
}
