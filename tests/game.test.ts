import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  Game, HEIGHT, WIDTH, LOCK_DELAY, TYPES,
  clearRows, collides, emptyBoard, rotated, seededRandom, shape, shuffledBag,
} from '../src/game.ts';
import type { Piece, PieceType } from '../src/game.ts';

function playing(seed = 'test'): Game {
  const game = new Game(seed);
  game.start();
  return game;
}

function piece(type: PieceType, x: number, y: number): Piece {
  return { type, x, y, matrix: shape(type), rotation: 0 };
}

test('each seven-bag contains every piece exactly once; identical seeds reproduce a run', () => {
  const a = seededRandom('same challenge');
  const b = seededRandom('same challenge');
  for (let i = 0; i < 20; i++) {
    const bag = shuffledBag(a);
    assert.deepEqual([...bag].sort(), [...TYPES].sort());
    assert.deepEqual(bag, shuffledBag(b));
  }
  const first = new Game('public-seed');
  const second = new Game('public-seed');
  assert.equal(first.active.type, second.active.type);
  assert.deepEqual(first.next, second.next);
});

test('rotations preserve four blocks and return to the initial shape after a full turn', () => {
  for (const type of TYPES) {
    let matrix = shape(type);
    for (let i = 0; i < 4; i++) {
      matrix = rotated(matrix, 1);
      assert.equal(matrix.flat().filter(Boolean).length, 4);
    }
    assert.deepEqual(matrix, shape(type));
    assert.deepEqual(rotated(rotated(matrix, 1), -1), matrix);
  }
});

test('collision handles floor, walls, occupied cells and legal cells above the board', () => {
  const board = emptyBoard();
  assert.equal(collides(board, piece('O', -1, 0)), true);
  assert.equal(collides(board, piece('O', WIDTH - 1, 0)), true);
  assert.equal(collides(board, piece('O', 0, HEIGHT - 1)), true);
  assert.equal(collides(board, piece('O', 0, -1)), false);
  board[1][1] = 'T';
  assert.equal(collides(board, piece('O', 0, 0)), true);
});

test('clearing separated completed rows preserves remaining row order without aliasing', () => {
  const board = emptyBoard();
  board[19].fill('I');
  board[17].fill('S');
  board[18][2] = 'T';
  board[16][5] = 'L';
  const result = clearRows(board);
  assert.equal(result.cleared, 2);
  assert.equal(result.board.length, HEIGHT);
  assert.equal(result.board[19][2], 'T');
  assert.equal(result.board[18][5], 'L');
  assert.ok(result.board[0].every(cell => cell === null));
  result.board[19][2] = 'O';
  assert.equal(board[18][2], 'T');
});

test('hard drop agrees with ghost landing, scores distance and locks exactly four cells', () => {
  const game = playing();
  const distance = game.ghostY() - game.active.y;
  game.hardDrop();
  assert.equal(game.score, distance * 2);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
  assert.equal(game.pieces, 1);
  assert.equal(game.status, 'playing');
});

test('hold is allowed once per piece, and swapping held pieces does not consume the queue', () => {
  const game = playing();
  const initial = game.active.type;
  const next = game.next[0];
  assert.equal(game.hold(), true);
  assert.equal(game.held, initial);
  assert.equal(game.active.type, next);
  assert.equal(game.hold(), false);
  game.hardDrop();
  const queue = [...game.next];
  const beforeSwap = game.active.type;
  assert.equal(game.hold(), true);
  assert.equal(game.active.type, initial);
  assert.equal(game.held, beforeSwap);
  assert.deepEqual(game.next, queue);
  assert.equal(game.active.rotation, 0);
});

test('SRS wall kick rotates a vertical T off the left wall without overlap', () => {
  const game = playing();
  game.active = { ...piece('T', -1, 5), matrix: rotated(shape('T'), 1), rotation: 1 };
  assert.equal(collides(game.board, game.active), false);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.rotation, 0);
  assert.equal(game.active.x, 0);
  assert.equal(collides(game.board, game.active), false);
});

test('I piece gets its distinct two-column wall kick', () => {
  const game = playing();
  game.active = { ...piece('I', -2, 5), matrix: rotated(shape('I'), 1), rotation: 1 };
  assert.equal(collides(game.board, game.active), false);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.x, 0);
  assert.equal(game.active.rotation, 0);
});

test('a grounded piece locks only after the lock delay, with bounded movement resets', () => {
  const game = playing();
  game.active = piece('O', 4, HEIGHT - 2);
  game.tick(LOCK_DELAY - 1);
  assert.equal(game.pieces, 0);
  assert.equal(game.move(1), true);
  game.tick(LOCK_DELAY - 1);
  assert.equal(game.pieces, 0);
  game.tick(1);
  assert.equal(game.pieces, 1);

  const capped = playing();
  capped.active = piece('O', 4, HEIGHT - 2);
  for (let i = 0; i < 15; i++) {
    capped.tick(100);
    capped.move(i % 2 === 0 ? 1 : -1);
  }
  capped.tick(400);
  capped.move(-1);
  capped.tick(100);
  assert.equal(capped.pieces, 1, 'moving after 15 resets must not postpone the lock');
});

test('pause and ready screens cannot move, hold, score or advance the timer', () => {
  const game = new Game('paused');
  const initial = { ...game.active };
  game.tick(2000);
  game.hardDrop();
  assert.equal(game.hold(), false);
  assert.equal(game.move(1), false);
  assert.deepEqual(game.active, initial);
  game.start();
  game.togglePause();
  game.tick(2000);
  game.softDrop();
  assert.equal(game.elapsed, 0);
  assert.equal(game.score, 0);
  game.togglePause();
  game.tick(900);
  assert.equal(game.elapsed, 900);
  assert.ok(game.active.y > initial.y);
});

test('four-line clears score correctly and advance a level at ten lines', () => {
  const game = playing();
  game.lines = 6;
  for (let y = 16; y < 20; y++) {
    game.board[y].fill('J');
    game.board[y][5] = null;
  }
  game.active = { ...piece('I', 3, 16), matrix: rotated(shape('I'), 1), rotation: 1 };
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.score, 800);
  assert.equal(game.board.flat().filter(Boolean).length, 0);
  assert.ok(game.drainEvents().some(event => event.type === 'clear' && event.lines === 4));
});

test('back-to-back four-line clears include the multiplier and combo bonus', () => {
  const game = playing();
  const clearFour = () => {
    for (let y = 16; y < 20; y++) {
      game.board[y].fill('J');
      game.board[y][5] = null;
    }
    game.active = { ...piece('I', 3, 16), matrix: rotated(shape('I'), 1), rotation: 1 };
    game.hardDrop();
  };
  clearFour();
  clearFour();
  assert.equal(game.score, 800 + 1200 + 50);
  assert.equal(game.lines, 8);
});

test('blocked spawn ends a run and all subsequent controls become inert', () => {
  const game = playing();
  game.board[0].fill('J');
  game.board[1].fill('J');
  game.board[0][0] = null;
  game.board[1][0] = null;
  game.active = piece('O', 4, 18);
  game.hardDrop();
  assert.equal(game.status, 'over');
  const snapshot = JSON.stringify({ board: game.board, score: game.score, active: game.active });
  game.move(1); game.rotate(1); game.softDrop(); game.hardDrop(); game.hold(); game.tick(10000);
  assert.equal(JSON.stringify({ board: game.board, score: game.score, active: game.active }), snapshot);
});

test('gravity is independent of frame partitioning and ignores invalid time deltas', () => {
  const first = playing('frames');
  const second = playing('frames');
  first.tick(1700);
  for (let i = 0; i < 100; i++) second.tick(17);
  assert.equal(first.active.y, second.active.y);
  assert.equal(first.elapsed, second.elapsed);
  first.tick(-100); first.tick(NaN); first.tick(Infinity);
  assert.equal(first.elapsed, 1700);
});
