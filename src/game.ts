/** Pure game rules. No DOM, timers, audio or storage; tick() advances game time. */
export const WIDTH = 10;
export const HEIGHT = 20;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;
export const TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;
export type PieceType = (typeof TYPES)[number];
export type Cell = PieceType | null;
export type Board = Cell[][];
export type Status = 'ready' | 'playing' | 'paused' | 'over';
export type Matrix = number[][];
export interface Piece { type: PieceType; matrix: Matrix; x: number; y: number; rotation: number }
export interface GameEvent { type: 'move' | 'rotate' | 'drop' | 'lock' | 'clear' | 'over'; lines?: number }

const SHAPES: Record<PieceType, Matrix> = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
};

// SRS kick offsets use upward-positive y; we invert y when applying them.
type Offset = readonly [number, number];
const STANDARD_KICKS: Record<string, readonly Offset[]> = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};
const I_KICKS: Record<string, readonly Offset[]> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

export function emptyBoard(): Board {
  return Array.from({ length: HEIGHT }, () => Array<Cell>(WIDTH).fill(null));
}

export function shape(type: PieceType): Matrix {
  return SHAPES[type].map(row => [...row]);
}

export function rotated(matrix: Matrix, direction: 1 | -1): Matrix {
  const size = matrix.length;
  return matrix.map((row, y) => row.map((_, x) =>
    direction === 1 ? matrix[size - 1 - x][y] : matrix[x][size - 1 - y],
  ));
}

export function collides(board: Board, piece: Piece): boolean {
  return piece.matrix.some((row, y) => row.some((cell, x) => {
    if (!cell) return false;
    const bx = piece.x + x;
    const by = piece.y + y;
    return bx < 0 || bx >= WIDTH || by >= HEIGHT || (by >= 0 && board[by][bx] !== null);
  }));
}

export function clearRows(board: Board): { board: Board; cleared: number } {
  const remaining = board.filter(row => row.some(cell => cell === null)).map(row => [...row]);
  const cleared = HEIGHT - remaining.length;
  return {
    board: [...Array.from({ length: cleared }, () => Array<Cell>(WIDTH).fill(null)), ...remaining],
    cleared,
  };
}

/** Deterministic, non-security PRNG: shared seeds produce identical seven-bag queues. */
export function seededRandom(seed: string): () => number {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function shuffledBag(random: () => number): PieceType[] {
  const bag = [...TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export class Game {
  board: Board = emptyBoard();
  active: Piece;
  next: PieceType[] = [];
  held: PieceType | null = null;
  canHold = true;
  status: Status = 'ready';
  score = 0;
  lines = 0;
  combo = -1;
  backToBack = false;
  pieces = 0;
  elapsed = 0;
  seed: string;
  events: GameEvent[] = [];
  private random: () => number;
  private gravityTime = 0;
  private lockTime = 0;
  private lockResets = 0;

  constructor(seed: string) {
    this.seed = seed;
    this.random = seededRandom(seed);
    this.refill();
    this.active = this.makePiece(this.next.shift()!);
    this.refill();
  }

  get level(): number { return Math.floor(this.lines / 10) + 1; }
  get gravity(): number { return Math.max(65, 850 * 0.78 ** (this.level - 1)); }
  get grounded(): boolean { return collides(this.board, { ...this.active, y: this.active.y + 1 }); }

  start(): void { if (this.status === 'ready') this.status = 'playing'; }

  togglePause(): void {
    if (this.status === 'playing') this.status = 'paused';
    else if (this.status === 'paused') this.status = 'playing';
  }

  private refill(): void {
    if (this.next.length < 7) this.next.push(...shuffledBag(this.random));
  }

  private makePiece(type: PieceType): Piece {
    const matrix = shape(type);
    return { type, matrix, x: Math.floor((WIDTH - matrix.length) / 2), y: 0, rotation: 0 };
  }

  private spawn(type?: PieceType): void {
    this.active = this.makePiece(type ?? this.next.shift()!);
    this.refill();
    this.gravityTime = this.lockTime = this.lockResets = 0;
    if (collides(this.board, this.active)) this.end();
  }

  private end(): void {
    this.status = 'over';
    this.events.push({ type: 'over' });
  }

  private resetLock(wasGrounded: boolean): void {
    if (wasGrounded && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTime = 0;
      this.lockResets++;
    }
  }

  move(dx: -1 | 1): boolean {
    if (this.status !== 'playing') return false;
    const target = { ...this.active, x: this.active.x + dx };
    if (collides(this.board, target)) return false;
    const wasGrounded = this.grounded;
    this.active = target;
    this.resetLock(wasGrounded);
    this.events.push({ type: 'move' });
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.status !== 'playing' || this.active.type === 'O') return false;
    const rotation = (this.active.rotation + direction + 4) % 4;
    const matrix = rotated(this.active.matrix, direction);
    const table = this.active.type === 'I' ? I_KICKS : STANDARD_KICKS;
    for (const [dx, dy] of table[`${this.active.rotation}>${rotation}`]) {
      const target = { ...this.active, matrix, rotation, x: this.active.x + dx, y: this.active.y - dy };
      if (!collides(this.board, target)) {
        const wasGrounded = this.grounded;
        this.active = target;
        this.resetLock(wasGrounded);
        this.events.push({ type: 'rotate' });
        return true;
      }
    }
    return false;
  }

  softDrop(): boolean {
    if (this.status !== 'playing') return false;
    const target = { ...this.active, y: this.active.y + 1 };
    if (collides(this.board, target)) return false;
    this.active = target;
    this.score++;
    this.gravityTime = 0;
    this.lockTime = 0;
    return true;
  }

  ghostY(): number {
    let y = this.active.y;
    while (!collides(this.board, { ...this.active, y: y + 1 })) y++;
    return y;
  }

  hardDrop(): void {
    if (this.status !== 'playing') return;
    const y = this.ghostY();
    this.score += (y - this.active.y) * 2;
    this.active.y = y;
    this.events.push({ type: 'drop' });
    this.lock();
  }

  hold(): boolean {
    if (this.status !== 'playing' || !this.canHold) return false;
    const previous = this.held;
    this.held = this.active.type;
    this.spawn(previous ?? undefined);
    this.canHold = false;
    this.events.push({ type: 'rotate' });
    return true;
  }

  private lock(): void {
    let aboveBoard = false;
    this.active.matrix.forEach((row, y) => row.forEach((cell, x) => {
      if (!cell) return;
      const by = this.active.y + y;
      if (by < 0) aboveBoard = true;
      else this.board[by][this.active.x + x] = this.active.type;
    }));
    if (aboveBoard) { this.end(); return; }
    this.pieces++;
    const { board, cleared } = clearRows(this.board);
    this.board = board;
    if (cleared) {
      this.combo++;
      const base = [0, 100, 300, 500, 800][cleared];
      const bonus = cleared === 4 && this.backToBack ? 1.5 : 1;
      this.score += base * this.level * bonus + this.combo * 50 * this.level;
      this.lines += cleared;
      this.backToBack = cleared === 4;
      this.events.push({ type: 'clear', lines: cleared });
    } else {
      this.combo = -1;
      this.events.push({ type: 'lock' });
    }
    this.canHold = true;
    this.spawn();
  }

  tick(ms: number): void {
    if (this.status !== 'playing' || !Number.isFinite(ms) || ms <= 0) return;
    // Small steps make gravity/lock timing consistent across different frame rates.
    for (let remaining = ms; remaining > 0 && this.status === 'playing';) {
      const step = Math.min(remaining, 16);
      remaining -= step;
      this.elapsed += step;
      if (this.grounded) {
        this.lockTime += step;
        if (this.lockTime >= LOCK_DELAY) this.lock();
      } else {
        this.lockTime = 0;
        this.gravityTime += step;
        if (this.gravityTime >= this.gravity) {
          this.active.y++;
          this.gravityTime -= this.gravity;
        }
      }
    }
  }

  drainEvents(): GameEvent[] {
    const result = this.events;
    this.events = [];
    return result;
  }
}
