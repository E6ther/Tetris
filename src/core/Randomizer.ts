import { PieceType } from './types.js';
import { PIECE_TYPES } from './constants.js';

export class Randomizer {
  private bag: PieceType[] = [];

  constructor() {
    this.refill();
  }

  private refill(): void {
    this.bag = [...PIECE_TYPES];
    for (let i = this.bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
    }
  }

  next(): PieceType {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop()!;
  }

  reset(): void {
    this.bag = [];
    this.refill();
  }

  getBag(): PieceType[] {
    return [...this.bag];
  }

  setBag(bag: PieceType[]): void {
    this.bag = [...bag];
  }
}
