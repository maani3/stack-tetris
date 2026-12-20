import './style.css';
import { Game } from './game.ts';
import { context, drawBoard, drawPreviews } from './renderer.ts';

const icon = (name: 'sound' | 'muted' | 'help' | 'restart' | 'link' | 'pause' | 'play') => {
  const paths = {
    sound: '<path d="m11 5-6 4H2v6h3l6 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    muted: '<path d="m11 5-6 4H2v6h3l6 4V5Z"/><path d="m16 9 5 6m0-6-5 6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 4M12 17h.01"/>',
    restart: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    link: '<path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 2 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 1)"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
  };
  return `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
};

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <a class="wordmark" href="./" aria-label="Stack home"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>STACK<span class="wordmark-dot">.</span></a>
      <span class="header-note">A LITTLE ROOM TO THINK</span>
      <nav aria-label="Game options">
        <button class="icon-button" id="sound" aria-label="Turn sound on" title="Turn sound on" aria-pressed="false">${icon('muted')}</button>
        <button class="icon-button" id="help" aria-label="How to play" title="How to play">${icon('help')}</button>
        <span class="nav-divider"></span>
        <button class="text-button" id="new-game">${icon('restart')}<span>New run</span></button>
      </nav>
    </header>

    <div class="mobile-summary"><span>PERSONAL BEST <strong id="mobile-best">0</strong></span><button id="share-mobile">${icon('link')} Share challenge</button></div>
    <main class="game-layout">
      <aside class="intro">
        <div class="eyebrow"><span class="live-dot"></span> THE LITTLE BLOCK GAME</div>
        <h1>One more<br><em>line.</em></h1>
        <p class="intro-copy">A familiar rhythm.<br>A fresh little escape.</p>
        <div class="best-card"><span class="stat-label">PERSONAL BEST</span><div class="best-number"><span id="best">0</span><span class="tiny-star" aria-hidden="true">✳</span></div><span class="quiet">A little better, every time.</span></div>
        <button class="challenge-button" id="share">${icon('link')}<span>Share this challenge</span><span aria-hidden="true">↗</span></button>
        <p class="seed-note">SAME PIECES. DIFFERENT POSSIBILITIES.<br><span id="seed-label"></span></p>
      </aside>

      <section class="play-area" aria-label="Falling block game">
        <div class="board-heading"><span><span class="status-dot" id="status-dot"></span><span id="status-label">READY WHEN YOU ARE</span></span><button class="icon-button small" id="pause" aria-label="Pause game" title="Pause (P)" disabled>${icon('pause')}</button></div>
        <div class="board-frame" id="board-frame">
          <canvas id="board" tabindex="0" role="img" aria-label="Tetris playfield, 10 columns and 20 rows. Keyboard controls are listed below." aria-describedby="keyboard-controls"></canvas>
          <div class="board-overlay" id="overlay">
            <div class="overlay-content"><div class="mini-piece" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="eyebrow" id="overlay-kicker">NO RUSH. JUST RHYTHM.</p><h2 id="overlay-title">Make a little<br>space.</h2><p id="overlay-description">Fit the pieces. Find your flow.</p><button class="primary-button" id="start">Let’s play <span aria-hidden="true">↗</span></button><span class="overlay-hint" id="overlay-hint">or press Enter</span></div>
          </div>
          <div class="clear-toast" id="clear-toast" aria-hidden="true"></div>
        </div>
        <div class="board-foot"><span id="session-time">00:00</span><span><span id="piece-count">0</span> PIECES PLACED</span><span>10 × 20</span></div>
      </section>

      <aside class="dashboard" aria-label="Score and upcoming pieces">
        <div class="score-panel"><div class="panel-label">YOUR SCORE <span class="score-symbol" aria-hidden="true">↗</span></div><div class="score-value" id="score">0</div><div class="small-stats"><div><span class="stat-label">LEVEL</span><strong id="level">01</strong></div><div><span class="stat-label">LINES</span><strong id="lines">00</strong></div></div><div class="level-progress" role="progressbar" aria-label="Lines toward next level" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0"><i id="progress-fill"></i></div><p class="progress-note" id="progress-note">10 lines to the next level</p></div>
        <div class="preview-panel"><div class="panel-label">UP NEXT <span class="subtle-number">03</span></div><canvas id="next" role="img" aria-label="Upcoming pieces"></canvas></div>
        <button class="hold-panel" id="hold-button" aria-label="Hold piece (C)" title="Hold (C)"><span class="panel-label">HOLD <kbd>C</kbd></span><canvas id="hold" role="img" aria-label="No held piece"></canvas></button>
        <p class="little-note">A clear line.<br>A clearer mind.</p>
      </aside>
    </main>

    <div class="touch-controls" aria-label="Touch game controls"><button data-action="hold" aria-label="Hold piece">⇄<small>HOLD</small></button><button data-action="left" aria-label="Move left">←</button><button data-action="down" aria-label="Soft drop">↓</button><button data-action="rotate" aria-label="Rotate clockwise">↻</button><button data-action="right" aria-label="Move right">→</button><button data-action="drop" class="drop-button" aria-label="Hard drop">⇣<small>DROP</small></button></div>
    <footer class="footer"><div id="keyboard-controls" class="keyboard-controls"><span><kbd>←</kbd><kbd>→</kbd> Move</span><span><kbd>↑</kbd> Rotate</span><span><kbd>↓</kbd> Soft drop</span><span><kbd class="wide-key">Space</kbd> Drop</span><span><kbd>C</kbd> Hold</span><span><kbd>P</kbd> Pause</span></div><span class="footer-credit">BUILT FOR THE JOY OF IT.</span></footer>
  </div>
  <div id="toast" class="toast" role="status"></div>
  <p id="announcer" class="sr-only" aria-live="polite" aria-atomic="true"></p>
  <dialog id="help-dialog" aria-labelledby="help-title"><div class="dialog-top"><span class="eyebrow">THE BASICS</span><button class="icon-button" id="close-help" aria-label="Close instructions">✕</button></div><h2 id="help-title">A little how-to.</h2><p>Move and rotate the falling pieces to fill a horizontal line. Full lines disappear. Keep the stack from reaching the top.</p><div class="help-keys"><span><kbd>←</kbd> <kbd>→</kbd></span><span>Move left / right</span><span><kbd>↑</kbd> / <kbd>X</kbd></span><span>Rotate clockwise</span><span><kbd>Z</kbd></span><span>Rotate counterclockwise</span><span><kbd>↓</kbd></span><span>Soft drop · +1 per cell</span><span><kbd>Space</kbd></span><span>Hard drop · +2 per cell</span><span><kbd>C</kbd> / <kbd>Shift</kbd></span><span>Hold · once per piece</span><span><kbd>P</kbd> / <kbd>Esc</kbd></span><span>Pause / resume</span></div><div class="scoring-note"><strong>Make room. Make points.</strong><p>1 / 2 / 3 / 4 lines earn 100 / 300 / 500 / 800 points × your level. Consecutive clears earn combo bonuses; back-to-back four-line clears earn 50% more. Every 10 lines, the pace picks up.</p></div><p class="help-small">The outline shows where your piece will land. On a phone, use the buttons below the board. Best scores stay in this browser. Challenge links share the same piece sequence.</p><button class="primary-button" id="got-it">Got it <span>↗</span></button></dialog>
  <dialog id="share-dialog" aria-labelledby="share-title"><div class="dialog-top"><span class="eyebrow">A FRIENDLY CHALLENGE</span><button class="icon-button" id="close-share" aria-label="Close challenge link">✕</button></div><h2 id="share-title">Same pieces.<br>Your best shot.</h2><p>Copy this link to play the same piece sequence. Scores stay on your own device.</p><label class="stat-label" for="share-url">CHALLENGE LINK</label><input id="share-url" type="text" readonly/><p class="help-small">Select and copy the link above. A localhost link works only on this computer; deploy the app to share it with friends.</p></dialog>
`;

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element: ${id}`);
  return el as T;
}
const board = element<HTMLCanvasElement>('board');
const nextCanvas = element<HTMLCanvasElement>('next');
const holdCanvas = element<HTMLCanvasElement>('hold');
const boardCtx = context(board, 300, 600);
const nextCtx = context(nextCanvas, 140, 210);
const holdCtx = context(holdCanvas, 140, 72);
const helpDialog = element<HTMLDialogElement>('help-dialog');
const shareDialog = element<HTMLDialogElement>('share-dialog');
const pauseButton = element<HTMLButtonElement>('pause');
const overlay = element('overlay');
const startButton = element<HTMLButtonElement>('start');
const holdButton = element<HTMLButtonElement>('hold-button');
const numberFormat = new Intl.NumberFormat('en-US');

function readStorage(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function saveStorage(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* Private browsing can disable storage. */ }
}
function freshSeed(): string { return Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0'); }
const suppliedSeed = new URLSearchParams(location.search).get('seed');
let game = new Game(suppliedSeed?.slice(0, 48) || freshSeed());
const storedBest = Number(readStorage('stack.best.v1'));
let best = Number.isFinite(storedBest) && storedBest >= 0 ? Math.floor(storedBest) : 0;
let muted = readStorage('stack.sound.v1') !== 'on';
let audio: AudioContext | null = null;
let previousStatus = '';
let lastFrame = performance.now();
let clearUntil = 0;
let toastTimeout: ReturnType<typeof setTimeout>;

type Repeat = { run: () => void; next: number; interval: number };
const repeats = new Map<string, Repeat>();

function setText(id: string, value: string): void {
  const el = element(id);
  if (el.textContent !== value) el.textContent = value;
}

function sound(frequency: number, duration = 0.065, volume = 0.025): void {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const time = audio.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + duration);
  } catch { /* Audio is optional; blocked audio must not stop gameplay. */ }
}

function announce(message: string): void { setText('announcer', message); }
function toast(message: string): void {
  const el = element('toast');
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('visible'), 2700);
}

function updateSoundButton(): void {
  const el = element<HTMLButtonElement>('sound');
  el.innerHTML = icon(muted ? 'muted' : 'sound');
  el.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  el.title = muted ? 'Turn sound on' : 'Turn sound off';
  el.setAttribute('aria-pressed', String(!muted));
}

function focusBoard(): void { board.focus({ preventScroll: true }); }

function startOrResume(): void {
  if (game.status === 'ready') game.start();
  else if (game.status === 'paused') game.togglePause();
  else if (game.status === 'over') { game = new Game(game.seed); game.start(); }
  repeats.clear();
  lastFrame = performance.now();
  sound(440, 0.12);
  focusBoard();
  update();
}

function pause(): void {
  game.togglePause();
  repeats.clear();
  update();
}

function newRun(): void {
  game = new Game(freshSeed());
  game.start();
  repeats.clear();
  clearUntil = 0;
  if (new URLSearchParams(location.search).has('seed')) {
    const url = new URL(location.href);
    url.searchParams.delete('seed');
    history.replaceState(null, '', url);
  }
  focusBoard();
  update();
}

function showHelp(): void {
  if (game.status === 'playing') pause();
  repeats.clear();
  helpDialog.showModal();
}

async function share(): Promise<void> {
  if (game.status === 'playing') pause();
  const url = new URL(location.href);
  url.searchParams.set('seed', game.seed);
  try {
    await navigator.clipboard.writeText(url.toString());
    toast(location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      ? 'Link copied. Deploy the app to share beyond this computer.' : 'Challenge copied. Same pieces, fresh competition.');
  } catch {
    element<HTMLInputElement>('share-url').value = url.toString();
    shareDialog.showModal();
    element<HTMLInputElement>('share-url').select();
  }
}

function update(): void {
  if (game.score > best) {
    best = game.score;
    saveStorage('stack.best.v1', String(best));
  }
  setText('score', numberFormat.format(game.score));
  setText('best', numberFormat.format(best));
  setText('mobile-best', numberFormat.format(best));
  setText('level', String(game.level).padStart(2, '0'));
  setText('lines', String(game.lines).padStart(2, '0'));
  setText('piece-count', String(game.pieces));
  const seconds = Math.floor(game.elapsed / 1000);
  setText('session-time', `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`);
  setText('seed-label', `RUN ${game.seed}`);
  setText('progress-note', `${10 - game.lines % 10} lines to the next level`);
  element('progress-fill').style.width = `${game.lines % 10 * 10}%`;
  document.querySelector('.level-progress')!.setAttribute('aria-valuenow', String(game.lines % 10));
  holdButton.disabled = game.status !== 'playing' || !game.canHold;
  holdCanvas.setAttribute('aria-label', game.held ? `Held piece: ${game.held}` : 'No held piece');
  nextCanvas.setAttribute('aria-label', `Upcoming pieces: ${game.next.slice(0, 3).join(', ')}`);
  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => { button.disabled = game.status !== 'playing'; });

  if (previousStatus === game.status) return;
  previousStatus = game.status;
  const playing = game.status === 'playing';
  overlay.hidden = playing;
  board.setAttribute('aria-label', `Tetris playfield. ${game.status}. Use arrow keys to move and rotate, Space to drop.`);
  pauseButton.disabled = game.status === 'ready' || game.status === 'over';
  pauseButton.innerHTML = icon(game.status === 'paused' ? 'play' : 'pause');
  pauseButton.setAttribute('aria-label', game.status === 'paused' ? 'Resume game' : 'Pause game');
  pauseButton.title = game.status === 'paused' ? 'Resume (P)' : 'Pause (P)';
  element('status-dot').classList.toggle('is-playing', playing);
  setText('status-label', { ready: 'READY WHEN YOU ARE', playing: 'IN THE FLOW', paused: 'A MOMENT TO BREATHE', over: 'THAT WAS A GOOD RUN' }[game.status]);
  if (game.status === 'paused') {
    setText('overlay-kicker', 'TAKE A BREATHER');
    setText('overlay-title', 'No rush.');
    setText('overlay-description', 'Your next line can wait.');
    startButton.innerHTML = 'Keep going <span aria-hidden="true">↗</span>';
    setText('overlay-hint', 'or press P to resume');
    announce('Game paused. Press P to resume.');
  } else if (game.status === 'over') {
    setText('overlay-kicker', 'EVERY STACK HAS ITS STORY');
    setText('overlay-title', 'Nice run.');
    setText('overlay-description', `${numberFormat.format(game.score)} points. ${game.lines} lines. One more?`);
    startButton.innerHTML = 'Try again <span aria-hidden="true">↗</span>';
    setText('overlay-hint', 'Same pieces. Another possibility.');
    announce(`Game over. ${game.score} points, ${game.lines} lines. Press Enter to play again.`);
  }
}

element('start').addEventListener('click', startOrResume);
element('pause').addEventListener('click', () => { pause(); focusBoard(); });
element('new-game').addEventListener('click', newRun);
element('help').addEventListener('click', showHelp);
element('close-help').addEventListener('click', () => helpDialog.close());
element('got-it').addEventListener('click', () => { helpDialog.close(); if (game.status === 'paused') startOrResume(); });
element('close-share').addEventListener('click', () => shareDialog.close());
element('share').addEventListener('click', () => { void share(); });
element('share-mobile').addEventListener('click', () => { void share(); });
element('hold-button').addEventListener('click', () => { game.hold(); focusBoard(); });
element('sound').addEventListener('click', () => {
  muted = !muted;
  saveStorage('stack.sound.v1', muted ? 'off' : 'on');
  updateSoundButton();
  if (!muted) sound(550, 0.1);
});
for (const dialog of [helpDialog, shareDialog]) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });
}

const actions: Record<string, () => void> = {
  left: () => { game.move(-1); }, right: () => { game.move(1); }, down: () => { game.softDrop(); },
  rotate: () => { game.rotate(1); }, counterrotate: () => { game.rotate(-1); },
  hold: () => { game.hold(); }, drop: () => { game.hardDrop(); },
};
const bindings: Record<string, string> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rotate',
  KeyX: 'rotate', KeyZ: 'counterrotate', KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold', Space: 'drop',
};

function input(id: string, action: string): void {
  if (game.status !== 'playing') return;
  actions[action]?.();
  if (['left', 'right', 'down'].includes(action)) repeats.set(id, {
    run: actions[action], next: performance.now() + (action === 'down' ? 45 : 155), interval: action === 'down' ? 40 : 45,
  });
}

window.addEventListener('keydown', event => {
  if (helpDialog.open || shareDialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select')) return;
  if (event.target instanceof HTMLElement && event.target.closest('button, a') && ['Space', 'Enter'].includes(event.code)) return;
  if (bindings[event.code] || ['KeyP', 'Escape', 'Enter'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'Enter' && game.status !== 'playing') startOrResume();
  else if (event.code === 'KeyP' || event.code === 'Escape') pause();
  else if (bindings[event.code]) input(event.code, bindings[event.code]);
});
window.addEventListener('keyup', event => repeats.delete(event.code));
document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    input(`touch-${event.pointerId}`, button.dataset.action!);
  });
  button.addEventListener('pointerup', event => repeats.delete(`touch-${event.pointerId}`));
  button.addEventListener('pointercancel', event => repeats.delete(`touch-${event.pointerId}`));
  button.addEventListener('lostpointercapture', event => repeats.delete(`touch-${event.pointerId}`));
  // Keyboard-initiated clicks have no pointerdown event.
  button.addEventListener('click', event => { if (event.detail === 0) actions[button.dataset.action!]?.(); });
});
function away(): void { repeats.clear(); if (game.status === 'playing') pause(); }
window.addEventListener('blur', away);
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });

function frame(now: number): void {
  const elapsed = Math.min(now - lastFrame, 100);
  lastFrame = now;
  if (game.status === 'playing') {
    for (const repeat of repeats.values()) {
      if (now >= repeat.next) { repeat.run(); repeat.next = now + repeat.interval; }
    }
    game.tick(elapsed);
  }
  for (const event of game.drainEvents()) {
    if (event.type === 'clear') {
      const names = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'FOUR LINES!'];
      setText('clear-toast', `${names[event.lines!]}${game.combo > 0 ? ` · COMBO ${game.combo + 1}` : ''}`);
      clearUntil = now + 1000;
      announce(`${event.lines} lines cleared. Score ${game.score}. Level ${game.level}.`);
      sound(660, 0.2, 0.045);
    } else if (event.type === 'drop') sound(160, 0.09, 0.045);
    else if (event.type === 'rotate') sound(370);
    else if (event.type === 'lock') sound(190, 0.055);
    else if (event.type === 'over') sound(110, 0.35);
  }
  element('clear-toast').classList.toggle('visible', now < clearUntil && game.status === 'playing');
  drawBoard(boardCtx, game);
  drawPreviews(nextCtx, holdCtx, game);
  update();
  requestAnimationFrame(frame);
}

updateSoundButton();
update();
requestAnimationFrame(frame);
