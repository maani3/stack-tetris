import { HEIGHT, WIDTH, shape } from './game.ts';
import type { Game, Matrix, PieceType } from './game.ts';

export const COLORS: Record<PieceType, string> = {
  I: '#86d4d3', O: '#efce7c', T: '#b6a3db', S: '#b7d88e',
  Z: '#e88f88', J: '#89aee0', L: '#eab18b',
};

export function context(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser does not support Canvas 2D.');
  ctx.scale(ratio, ratio);
  return ctx;
}

function block(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, ghost = false): void {
  const pad = ghost ? 2.5 : 1.2;
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, size - pad * 2, size - pad * 2, Math.max(2, size * 0.1));
  if (ghost) {
    ctx.fillStyle = `${color}0b`;
    ctx.fill();
    ctx.strokeStyle = `${color}65`;
    ctx.lineWidth = 1;
    ctx.stroke();
    return;
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = '#ffffff30';
  ctx.fillRect(x + pad + 3, y + pad + 2, size - pad * 2 - 6, 1.5);
  ctx.fillStyle = '#00000012';
  ctx.fillRect(x + pad + 2, y + size - pad - 4, size - pad * 2 - 4, 2);
}

function matrix(ctx: CanvasRenderingContext2D, data: Matrix, x: number, y: number, size: number, color: string, ghost = false): void {
  data.forEach((row, py) => row.forEach((cell, px) => {
    if (cell && y + py * size >= 0) block(ctx, x + px * size, y + py * size, size, color, ghost);
  }));
}

export function drawBoard(ctx: CanvasRenderingContext2D, game: Game): void {
  const size = 30;
  ctx.clearRect(0, 0, WIDTH * size, HEIGHT * size);
  ctx.fillStyle = '#0c171b';
  ctx.fillRect(0, 0, WIDTH * size, HEIGHT * size);
  ctx.strokeStyle = '#b2d2bd08';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < WIDTH; x++) { ctx.moveTo(x * size + 0.5, 0); ctx.lineTo(x * size + 0.5, HEIGHT * size); }
  for (let y = 1; y < HEIGHT; y++) { ctx.moveTo(0, y * size + 0.5); ctx.lineTo(WIDTH * size, y * size + 0.5); }
  ctx.stroke();

  if (game.status === 'ready') {
    // Decorative title-screen stack; never modifies the actual game board.
    const heights = [3, 4, 2, 3, 1, 2, 4, 3, 2, 3];
    const types: PieceType[] = ['S', 'S', 'L', 'L', 'I', 'J', 'J', 'T', 'T', 'O'];
    ctx.globalAlpha = 0.45;
    heights.forEach((height, x) => {
      for (let y = HEIGHT - height; y < HEIGHT; y++) block(ctx, x * size, y * size, size, COLORS[types[x]]);
    });
    ctx.globalAlpha = 1;
    return;
  }

  game.board.forEach((row, y) => row.forEach((cell, x) => {
    if (cell) block(ctx, x * size, y * size, size, COLORS[cell]);
  }));
  if (game.status !== 'over') {
    const { active } = game;
    matrix(ctx, active.matrix, active.x * size, game.ghostY() * size, size, COLORS[active.type], true);
    matrix(ctx, active.matrix, active.x * size, active.y * size, size, COLORS[active.type]);
  }
}

function preview(ctx: CanvasRenderingContext2D, type: PieceType, centerX: number, centerY: number, size: number): void {
  const data = shape(type);
  const cells: [number, number][] = [];
  data.forEach((row, y) => row.forEach((cell, x) => { if (cell) cells.push([x, y]); }));
  const minX = Math.min(...cells.map(([x]) => x));
  const maxX = Math.max(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const maxY = Math.max(...cells.map(([, y]) => y));
  const offsetX = centerX - (maxX - minX + 1) * size / 2;
  const offsetY = centerY - (maxY - minY + 1) * size / 2;
  cells.forEach(([x, y]) => block(ctx, offsetX + (x - minX) * size, offsetY + (y - minY) * size, size, COLORS[type]));
}

export function drawPreviews(next: CanvasRenderingContext2D, hold: CanvasRenderingContext2D, game: Game): void {
  next.clearRect(0, 0, 140, 210);
  game.next.slice(0, 3).forEach((type, i) => {
    next.globalAlpha = i === 0 ? 1 : 0.55;
    preview(next, type, 70, 36 + i * 68, i === 0 ? 24 : 21);
  });
  next.globalAlpha = 1;
  hold.clearRect(0, 0, 140, 72);
  if (game.held) {
    hold.globalAlpha = game.canHold ? 1 : 0.3;
    preview(hold, game.held, 70, 36, 23);
    hold.globalAlpha = 1;
  } else {
    hold.fillStyle = '#607575';
    hold.font = '12px system-ui, sans-serif';
    hold.textAlign = 'center';
    hold.fillText('Nothing here. Yet.', 70, 41);
  }
}
