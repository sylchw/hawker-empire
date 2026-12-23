# North star: Hawker Empire

**The goal:** a free pixel-art business simulation where you build a Singapore hawker business through real history, playable from start to finish in any phone or computer browser.

A player should finish a run and say two things: "one more month", and "I didn't know that really happened".

## What makes it different

Other Singapore hawker games are cooking-rush games, RPGs, card games or nutrition sims. This one is a business and history game, with Lunch Rush as a short burst of action inside it. When two ideas compete, pick the one that serves these pillars, in this order.

1. **History drives the game.** Real, dated events change the market. The player gets a warning, a choice and a consequence, then a short note on what really happened.
2. **Something good is always close.** No more than a minute of normal play passes without a small win, and the next goal is always in view. The reward rhythm in `docs/game_design.md` sets the limits, and the balance runner checks them.
3. **Decisions run the business.** Every decision pauses the clock, and none depends on speed. Lunch Rush is the one exception: 20 seconds of fast tapping that the player can always leave to the staff.
4. **Every result explains itself.** The player can always see why a month was good or bad, in plain words. Unclear feedback is the best-known complaint about Game Dev Tycoon, so this is where we win.
5. **Real rules shape the climb.** For example, one person may rent at most two cooked food stalls, so growing past two forces a new kind of business.
6. **Respect.** Hawkers are skilled people. Outbreaks, deaths and hardship are never jokes.

## Fixed decisions

The owner made these. Do not reopen them.

| Decision | Detail |
|---|---|
| Three starting situations | 1965 Pushcart, 1997 The Bid, 2015 Going Viral. The player chooses. All three ship in version 1.0 and all run to December 2026. |
| Platform | One web build for phone and computer browsers. No app store and no install needed. |
| Players | Solo game plus online leaderboards. No live multiplayer. |
| Backend | Supabase free plan, for leaderboards only. No tables in the `public` schema and no Security Advisor warnings. |
| Art | All sprites are made in code. No image files, no AI images, no asset packs. |
| Money | Free passion project. No ads, payments, tracking or accounts. |
| Feel | Hard to put down, with quick and frequent rewards. |
| Lunch Rush | A fast tapping game, about 20 seconds long. |
| Names | Real people, stalls and brands get fictional names. Real dates, laws, public bodies and dish names are kept. |

## Always true

A change that breaks one of these is not finished.

- The game is fully playable offline and without Supabase. A leaderboard failure never blocks play.
- It works at 360 × 640 portrait by touch and at 1280 × 800 by mouse and keyboard.
- The simulation is deterministic: the same seed and actions give the same result in every browser and on the server.
- Existing saves still load after an update, or are migrated.
- Real people, stalls and brands are fictionalised. Real dates, public events and dish names are kept.
- A history note ships only if `docs/events.md` marks it **Sourced**.
- The game holds attention by being fun, never with traps: no streaks that punish a missed day, energy timers, loot boxes, nagging notifications or faked near misses.
- The browser contains no secret. Only the Supabase publishable key may appear in client code.

## Version 1.0 is done when

1. Each of the three situations can be played from its first month to December 2026, and can be won and lost.
2. The balance bots land inside every target band and reward rhythm limit in `docs/game_design.md`.
3. At least 45 scheduled and 45 random events are live, each with a warning or cause, a choice and an effect.
4. Runs differ and add up: 24 tricks, 27 perfect pairings and 24 regulars are in the game, and the scrapbook carries over between runs.
5. Weekly challenge and Daily Rush scores are checked on the server by replaying the run.
6. Supabase Security Advisor shows no errors, warnings or info notices.
7. First load is under 1 MB compressed, and the scene holds 50 frames per second or better in a mid-range phone profile.
8. The automated tests pass in Chromium, WebKit and Firefox at both screen sizes.
9. The owner has approved Gates A, B and C in `roadmap.md`.

## Out of scope for 1.0

Live multiplayer, shared economy, chat, accounts, tapping games other than Lunch Rush, user-made content, native apps, and languages other than English. Keep all text in one place so translation is possible later.

## How to choose the next step

1. If the build or tests are broken, fix that first.
2. Otherwise pick the unblocked task in the current milestone that most reduces the risk of the game not being fun, or not working on a phone.
3. Prefer a thin version of the whole game over a perfect version of one part.
4. Finish one task per loop: build it, check it against its "Done when" line, commit it, and update `tasks.md`.
5. If a number is missing, choose a sensible one, put it in the content data, and note it in the decisions log. Missing numbers are not blockers.
6. A blocker is something only the owner can do, such as creating an account. Post it once in `tasks.md`, then move to other work.

## When to halt

Create the stop file named in your loop prompt when any of these is true:

- A gate in `roadmap.md` is reached and waiting for the owner.
- Every remaining task is blocked on the owner.
- Version 1.0 is done.

## Where things are

| File | What it holds |
|---|---|
| `roadmap.md` | Milestones, exit checks and owner gates |
| `tasks.md` | Current work, owner tasks, blockers, decisions |
| `docs/game_design.md` | Reward rhythm, rules, economy, eras, progression, balance targets |
| `docs/events.md` | Real events, what they do in the game, and sources |
| `docs/technical.md` | Stack, structure, saves, leaderboard and security |
| `docs/art_guide.md` | Palette, sprite sizes, scene layout, reward effects and sound |
