import { PatternMatchResult, PatternSolid, TSpinPatternDef } from '../core/types.js';
import { Board } from '../core/Board.js';
import { COLS, TOTAL_ROWS, BUFFER_ROWS } from '../core/constants.js';
import { TSPIN_PATTERNS } from './patterns.js';

export class PatternMatcher {
  scan(board: Board, maxResults: number = 3): PatternMatchResult[] {
    const results: PatternMatchResult[] = [];

    for (const pattern of TSPIN_PATTERNS) {
      const maxX = pattern.solid.reduce((m, p) => Math.max(m, p.x), 0);
      const maxY = pattern.solid.reduce((m, p) => Math.max(m, p.y), 0);

      for (let ox = 0; ox < COLS - maxX; ox++) {
        for (let oy = BUFFER_ROWS; oy < TOTAL_ROWS - maxY; oy++) {
          const result = this.matchPattern(board, pattern, ox, oy);
          if (result.progress > 0.3) {
            results.push(result);
          }
        }
      }
    }

    results.sort((a, b) => b.progress - a.progress);
    return results.slice(0, maxResults);
  }

  private matchPattern(board: Board, pattern: typeof TSPIN_PATTERNS[0], ox: number, oy: number): PatternMatchResult {
    const matchedSolid: PatternSolid[] = [];
    const missingSolid: PatternSolid[] = [];
    let blocked = false;

    for (const s of pattern.solid) {
      const bx = ox + s.x;
      const by = oy + s.y;
      if (board.getCell(by, bx) !== 0) {
        matchedSolid.push({ x: s.x, y: s.y });
      } else {
        missingSolid.push({ x: s.x, y: s.y });
      }
    }

    for (const e of pattern.empty) {
      const bx = ox + e.x;
      const by = oy + e.y;
      if (board.getCell(by, bx) !== 0) {
        blocked = true;
        break;
      }
    }

    const total = pattern.solid.length;
    const progress = total > 0 ? matchedSolid.length / total : 0;

    return {
      pattern: pattern as TSpinPatternDef,
      progress,
      matchedSolid,
      missingSolid,
      blocked,
      boardOffset: { x: ox, y: oy },
    };
  }
}
