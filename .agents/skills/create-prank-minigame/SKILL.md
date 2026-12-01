---
name: create-prank-minigame
description: >-
  Creates, upgrades, or redesigns prank lock minigames for the QReating QR Code
  project. Use this skill whenever the user asks to add a new minigame, create
  troll games, modify existing prank games, or update the /play minigame UI.
---

# Create QReating Prank Minigame

Follow this workflow to build and wire a prank minigame that fits QReating's
zero-database architecture, minimal orange design language, single-screen mobile
viewport, and Admin analytics tracking.

---

## 1. Design & Single-Screen Mobile Contract (Mandatory)

Every minigame runs inside `PrankPlayerView` (`fixed inset-0 h-[100dvh]`), which
reserves a compact top bar (~52px) and a bottom Google AdSense banner slot
(`zone-d-play`, 54px + safe-area inset).

1. **Zero-Scroll Mobile Fit:** Keep the minigame's total vertical height within
   **340px–420px** so the entire `/play` screen (top bar + game title + fail
   taunt + minigame + bottom AdSense banner) fits inside **1 mobile viewport**
   with **no vertical scrolling**.
2. **Clean, Large, High-Readability UI:**
   - Use QReating's **minimal orange** palette: `orange-500` / `orange-600`
     primary accents, `orange-50` / `#fffcfa` soft surfaces, crisp white cards,
     and high-contrast `zinc-900` typography.
   - Make instructions, counters, and interactive buttons **large and clear**
     (`text-sm`–`text-base` copy, `text-2xl`–`text-4xl` key numbers, `min-h-[48px]`
     touch targets).
   - Never clutter the screen with walls of text or parenthetical spoilers that
     give away the troll trick.
3. **Mobile-First Controls & Audio:**
   - Wrap the root container in `select-none touch-none`.
   - Use `onPointerDown` (with `e.preventDefault()`) instead of `onClick` for
     instant mobile responsiveness.
   - For drag/maze games, offset the visual cursor **+32px above the fingertip**
     on touch pointers so the user's finger never covers the dot.
   - Trigger Web Audio SFX via `soundEngine` (`playTick`, `playFakeDing`,
     `playFailBuzz`, `playSuccessStep`) from `../soundEngine`.
4. **No Prohibited Copy:** Never use "Scam" or "Anti-Scam" wording anywhere in
   UI text or translations.

---

## 2. Step-by-Step Implementation Checklist

### Step 1 — Create the Game Component
Create `src/features/prank-lock/games/<PascalName>Game.tsx`:
- `'use client';`
- Accept `MinigameProps` (`{ onWin, onFail }`) from `../types`.
- Load translations via `useTranslations('prank.games.<camelName>')`.
- Call `onFail(reason)` on mistakes (resetting progress or applying troll
  punishment) and `onWin()` only when all rounds/conditions are cleared.
- Clean up every `setInterval` / `setTimeout` / `requestAnimationFrame` in
  `useEffect` cleanup functions.

### Step 2 — Register Game Metadata & Difficulty
Edit `src/features/prank-lock/types.ts`:
- Add the kebab-case ID (e.g. `'my-new-game'`) to `ConcretePrankGameId`.
- Add its entry to `PRANK_GAME_CATALOG` with:
  - `id`: kebab-case ID
  - `difficulty`: `'easy' | 'medium' | 'hard'`
  - `isCore`: `false` (all newly added games appear under the expandable
    "เกมอื่นๆ / More Games" section and are automatically included in Random
    and Pick-Your-Own multi-game modes).

### Step 3 — Wire into the Player View
Edit `src/features/prank-lock/components/PrankPlayerView.tsx`:
- Import `<PascalName>Game` from `../games/<PascalName>Game`.
- Add a `case '<kebab-id>':` branch inside `renderMinigame()`.

### Step 4 — Wire into Admin Prank Analytics (Zero SQL Migration)
Edit `src/app/api/admin/overview/route.ts`:
- Add `'<kebab-id>'` to `ALL_PRANK_GAME_IDS`.
- Do **not** alter `analytics_events` SQL schema; `PrankPlayerView` tracks
  `prank_start`, `prank_fail`, `prank_win`, `prank_stage_start`, and
  `prank_stage_win` automatically through the existing `/play/*` mapping.

### Step 5 — Add EN & TH Translations
Edit both `messages/en.json` and `messages/th.json`:
- `prank.gameNames.<kebab-id>`: Short, catchy title.
- `prank.gameShortDesc.<kebab-id>`: 1-line summary (no spoilers!).
- `prank.games.<camelName>.*`: All in-game instructions, statuses, and fail
  messages.

---

## 3. Verification & Local Testing

1. **Validate JSON & TypeScript** (on Windows PowerShell, prepend Node to PATH):
   ```powershell
   $env:PATH = "C:\Program Files\nodejs;" + $env:PATH; node -e "JSON.parse(require('fs').readFileSync('messages/en.json','utf8')); JSON.parse(require('fs').readFileSync('messages/th.json','utf8')); console.log('JSON OK')"; npm run typecheck
   ```
2. **Restart Dev Server After JSON Edits:** `next dev --turbopack` caches
   `messages/*.json` in Server Components. Restart `npm run dev` so new
   `prank.*` keys render immediately without showing raw keys.
3. **Test URL:** Direct the user to `http://localhost:3000/th?tab=prank` to
   test on desktop and mobile viewport before any commit or deploy.
4. **No Unsolicited Deploy:** Never run `git commit`, `git push`, or deploy
   unless the user explicitly instructs to deploy.
