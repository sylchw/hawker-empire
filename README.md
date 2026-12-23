# Hawker Empire

A free pixel-art business simulation where you build a Singapore hawker business through real history. Runs in any phone or computer browser.

Design documents: `north_star.md`, `roadmap.md`, `tasks.md` and `docs/`.

## Requirements

Node.js 20 or newer.

## Commands

| Task | Command |
|---|---|
| Install | `npm ci` |
| Install test browsers (once) | `npx playwright install chromium webkit firefox` |
| Run locally | `npm run dev`, then open http://127.0.0.1:5173 |
| Type check, unit tests and build | `npm run check` |
| Unit tests only | `npm test` |
| Browser tests (Chromium, WebKit, Firefox at 360 × 640 and 1280 × 800) | `npm run test:e2e` |
| Production build | `npm run build` (output in `dist/`) |
| Preview the build | `npm run preview` |

## Layout

| Folder | Holds |
|---|---|
| `src/sim` | Game rules. No browser access |
| `src/content` | Game data and text |
| `src/art` | Palette and text-grid sprites |
| `src/scene` | Canvas drawing of the stall |
| `src/ui` | Screens and controls |
| `src/platform` | Saving, leaderboard connection |
| `tools` | Balance runner, contact sheet, content checker |
| `tests/e2e` | Playwright browser tests |
