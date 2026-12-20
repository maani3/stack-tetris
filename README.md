# Stack

**One more line.** A small Tetris-style browser game built with TypeScript, Canvas 2D and Vite. Keyboard and touch controls, a restrained visual design, and deterministic challenges you can share with a friend.

**[Play Stack](https://maani3.github.io/stack/)** · [My portfolio](https://maani3.github.io/)

![Stack's desktop interface](artifacts/desktop.png)

## Run locally

Requires Node **22.18+** (Node 24 recommended).

```sh
npm install
npm run dev
```

Open the localhost address printed by Vite. To create a production build:

```sh
npm run build
npm run preview
```

`dist/` is a static site. No backend, API keys, accounts, external fonts or paid services are needed. Production assets use relative paths, so it can also live under a subdirectory such as `/stack/`.

## Play

| Control | Action |
|---|---|
| Left / right arrows | Move, with hold-to-repeat |
| Up / X | Rotate clockwise |
| Z | Rotate counterclockwise |
| Down | Soft drop |
| Space | Hard drop |
| C / Shift | Hold, once until the next piece locks |
| P / Escape | Pause or resume |
| Enter | Start, resume or retry a finished run |

Touch controls appear on smaller screens. Switching away from the tab/window automatically pauses. Sound is optional and starts muted. The outlined ghost piece previews the landing position.

### Rules

- Ten columns, twenty visible rows and seven tetrominoes, shuffled with a seven-bag randomizer.
- SRS rotation kicks for I and J/L/S/T/Z pieces; O does not rotate. A 500 ms lock delay allows adjustment on the floor, capped at 15 movement/rotation resets.
- Single/double/triple/four-line clears award 100/300/500/800 × the current level. Consecutive clears earn combo bonuses; consecutive four-line clears receive a 50% base bonus. Soft/hard drops add 1/2 points per cell.
- Every ten lines advances the level and speeds up gravity.
- This is a compact implementation; it does not implement T-spin scoring, competitive multiplayer or a global leaderboard.

### Shared challenges

Share a challenge to copy a URL such as `https://your-site.example/?seed=FRIDAY`. Identical seeds give identical initial piece sequences. “New run” starts a fresh seed; retrying after game over replays the current one. This compares the same sequence, not a timed or server-verified competition.

The best score and sound preference are stored only in this browser. Blocked storage does not break gameplay. A localhost challenge link works only on that computer; deploy the site before sending it to someone else.

## Code map

```text
src/game.ts          Pure game model, seeded RNG, collisions, rotation, scoring
src/renderer.ts      Canvas playfield, ghost piece and preview rendering
src/main.ts          Input, animation loop, audio, UI, sharing and storage
src/style.css        Responsive interface and reduced-motion support
src/assets/fonts/    Self-hosted DM Sans and Instrument Serif fonts
tests/game.test.ts   Deterministic game-rule tests
tests/browser/       Playwright gameplay and UI checks
```

The engine receives elapsed time through `tick(ms)` rather than owning a browser timer. That makes it testable without a DOM. Its randomizer is seeded, so test failures and shared runs can be reproduced. Rendering reads the game state; it does not decide game rules. UI effects consume small engine events rather than inspecting canvas pixels.

No framework is needed for this size of app: the DOM holds menus and stats, while Canvas draws the board. A framework would become more useful if the app grew into a larger product with multiple screens, profiles or networked sessions.

## Checks

```sh
npm test                  # Pure-engine tests with Node's built-in runner
npm run build             # Strict TypeScript check and production bundle
npx playwright install chromium
npm run test:browser      # Keyboard, touch, pause, sharing, storage and layout
npm run test:production   # Built app under a nested URL; refreshes screenshots
```

The browser suite starts its own Vite server on port 5179. If Chromium is already installed elsewhere, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path instead of downloading another browser. This override is only for tests.

## Put it online

Build and upload the contents of `dist/` to a static host. For a Git-connected host, use `npm run build` as the build command and `dist` as the output directory. A ZIP of the production directory can also be uploaded to a host that accepts manual static-site deployments.

The public demo is hosted on GitHub Pages as part of my portfolio. Nothing in this project contacts recruiters.

## A short project description

> Stack is a browser falling-block game I developed with AI assistance using TypeScript and Canvas. It separates the deterministic game engine from input and rendering, includes keyboard/touch interaction, and supports reproducible seeded challenges. I focused on clear state transitions, game-rule tests and browser-level verification.

Useful code to walk through: rotation kick selection, bounded lock delay, the seven-bag queue, handling a hold swap without consuming the next piece, and safely pausing a frame-driven game when the user changes tabs. Read and adapt the implementation before using it as an interview example.

## Credits and license

Application code: MIT, copyright 2026 Muhammad Mahasin Irfan. Developed with Codex assistance. DM Sans and Instrument Serif use the SIL Open Font License; their license texts are in `public/fonts/` and included in production output. Rotation-reference background: [TetrisWiki SRS](https://tetris.wiki/Super_Rotation_System).
