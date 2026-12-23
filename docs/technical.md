# Technical plan

## Stack

| Part | Choice | Why |
|---|---|---|
| Language | TypeScript, strict | Catches content and rule mistakes early |
| Build | Vite, output is static files | Can be hosted anywhere for free |
| Interface | Preact with normal HTML and CSS | Sharp text, easy responsive layout, accessible controls |
| Pixel scene | Canvas 2D, a small in-house renderer | The scene is one stall with walking people. A game engine would add size without much benefit |
| Unit tests | Vitest | Shares the Vite setup |
| Browser tests | Playwright on Chromium, WebKit and Firefox | WebKit stands in for iPhone Safari |
| Backend | Supabase Edge Functions and Postgres, free plan | Leaderboards only |

Keep dependencies few. Phaser 4 was considered. It has been stable since April 2026 and is a reasonable fallback if the in-house renderer becomes a burden. Record the reason in `tasks.md` before switching.

## Structure

| Folder | Holds | May use |
|---|---|---|
| `src/sim` | All game rules | Nothing outside itself and `src/content` types |
| `src/content` | Eras, dishes, events, rivals, sites, text | Data only |
| `src/art` | Palette and text-grid sprites | Data only |
| `src/scene` | Draws the stall | Reads game state, never changes it |
| `src/ui` | Screens and controls | Sends actions to the simulation |
| `src/platform` | Saving, leaderboard connection, install | Browser features |
| `tools` | Balance runner, contact sheet, content checker | Everything |
| `supabase` | Database changes and server functions | `src/sim` and `src/content` |

The rule that matters most: **the simulation knows nothing about the browser.** This is what makes the balance bots, saves and leaderboard checks possible.

## Simulation rules

- One step is one month. The whole 1965 game is 744 steps.
- State plus action gives new state. The screen never changes state directly.
- Animation, sound, frame rate and clock speed never affect results.
- Money is whole cents. Percentages are whole numbers.
- Random numbers come from one seeded generator with a separate stream for each system (events, customers, staff, rivals, rushes, tricks), so adding a roll in one place does not change another.
- Every run stores its situation, seed, rules version and list of actions.
- Trick picks, ticket swaps and helper cards are ordinary actions, so replays include them.
- A Lunch Rush is one action holding a list of taps. Each tap is a plate number and the whole milliseconds since the rush began. The simulation works out the result from that list alone, so the server can replay it.
- Each month the simulation returns a list of **reward moments** with a size, reason and amount. The screen plays effects from that list, and the balance runner measures reward gaps from it. Nothing else may trigger a celebration.

### Banned inside `src/sim`

| Banned | Reason | Use instead |
|---|---|---|
| `Math.random`, dates and clocks | Results would differ each time | The seeded generator and the game month |
| `Math.pow`, `**`, `exp`, `log`, `sin` and similar | Browsers may round them differently, which would break score checks | Lookup tables with straight lines between points |
| Locale-based sorting or formatting | Differs between devices | Plain comparison, and format only in the interface |
| Reading the page, network or storage | Breaks headless runs | Pass values in as actions |

## Lunch Rush input

A tapping game is only fun if every tap counts at once.

- Read the tap when the finger lands (`pointerdown`), and use that event's own time, not the time of the next frame.
- Accept several fingers at once, so two thumbs work. On a computer, use the mouse or keys 1, 2 and 3, and show the keys on the plates.
- Stop zooming, scrolling, text selection and long-press menus on the plates.
- Plates fill the width, are at least 88 px tall, and stay clear of the bottom edge, where the phone's own gestures live.
- Ignore any tap less than 80 ms after the last one.
- Prepare sounds and effects before the countdown, so the first tap is not late.
- If the tab is hidden or a call comes in, pause the rush and resume with a countdown. Leave the paused time out of the tap times.
- Playwright's WebKit is not a real iPhone, and sources disagree on how iPhone Safari delays taps. The Gate A guide asks the owner to check for late or missed taps.

## Content

Every balance number, event, trick, ticket, regular, pairing and line of text lives in `src/content`, so tuning never needs a rule change. A checker runs with the tests and fails on missing text, unknown references, dates outside a situation, events with fewer than two choices, or a history note switched on for an event that is not Sourced.

An event has: an id, a date or a year range, conditions, a warning, choices, timed effects, any later return, a history note and a source key.

## Saving

- Autosave after every month and every decision. Three slots, plus export and import as a code.
- The scrapbook is saved apart from the three run slots. Ending or deleting a run never clears it, and the export code includes it.
- Store the current state and the action list. Include a save version, and write a migration whenever the shape changes.
- iPhone Safari can clear a site's stored data after a period without visits. Confirm the current rule during M1, then suggest adding the game to the home screen or exporting a code after the first hour of play.
- Confirmed rule (checked Dec 2026): Safari's Intelligent Tracking Prevention deletes all script-writable storage, including localStorage and IndexedDB, after 7 days of Safari use without the player tapping, clicking or typing on the site. The counter counts days Safari is used, not calendar days. Home-screen web apps are not part of Safari, have their own counter and are exempt from the cap. Sources: https://webkit.org/tracking-prevention/ , https://www.cookiestatus.com/features/other-first-party-storage/ , https://security.stackexchange.com/questions/227866/ .
- `shouldSuggestBackup(playedMs)` in `src/platform/resume.ts` turns true after one hour of play. The text is in `src/content/saveText.ts`.

## Leaderboards

### Boards

- **Weekly challenge:** 24 months from a fixed situation, date and seed, the same for everyone. Changes every Monday, Singapore time. The best score counts and retries are allowed.
- **Hall of fame:** one board for each situation, for completed runs.
- **Daily Rush:** the same rush for everyone, from a seed worked out from the Singapore date. The platform layer passes the date in, because the simulation cannot read it. Players see how they compare as a percentage, not a ranking, so perfect scores do not crowd everyone else out. It is playable offline, without the comparison.

### How a score is accepted

1. The game sends the situation, seed, rules version, action list, nickname code and a random device token.
2. The server function checks size, shape, rate limit and rules version. It also checks that every Lunch Rush tap is possible: in order, inside the time limit, and at least 80 ms apart.
3. The server replays the run with the same simulation code and works out the score itself. It ignores any score sent by the browser.
4. It keeps the device's best score for that board and returns the rank. For the Daily Rush it keeps the first result only and returns the percentage.

Replay proves that a run was legal, not that a person played it. Someone could still use a bot to find good moves or tap perfectly. That is acceptable for a free game, because Lunch Rush pay is capped and the Daily Rush shows a percentage, not a ranking.

### Security

The browser never touches the database. It can only call two server functions.

| Rule | Detail |
|---|---|
| No public tables | All tables live in a private schema named `game`. Nothing is created in `public` |
| Data API off | Switched off in the Supabase dashboard and in the local config, so there are no automatic table endpoints |
| Row security on | On for every table, with an explicit "deny everyone" policy, and no access granted to `anon` or `authenticated` |
| No database functions or added extensions | This avoids the advisor's warnings about function search paths, elevated functions and extensions in `public` |
| Direct connection | The functions use `SUPABASE_DB_URL`, which Supabase provides to them. The normal Supabase client cannot reach a private schema with the Data API off |
| Two functions only | `submit-score` and `get-leaderboard`, which also handle the Daily Rush |
| Public callers | Accept the publishable key, with the caller check set up as the current Supabase docs describe |
| Abuse limits | 10 submissions per device per hour, 60 per network address per hour, request size up to 256 KB |
| Allowed sites | Accept browser requests only from the game's own address and local development |
| Safe queries | Parameters only. Never build a query from user text |
| Errors | The player sees a short message. Details go only to the server log |

**Confirm during M6,** because the docs did not settle these:

- Which database role `SUPABASE_DB_URL` uses, and that the deny policy does not block it.
- Whether the "no policy" and "search path" notices apply to private schemas. The design avoids both either way.
- Whether accepting the publishable key needs the older token check switched off.

**Proof required:** a test shows that table endpoints do not answer with the publishable key. Security Advisor shows zero errors, warnings and info notices, with a screenshot saved in `docs`.

### Data kept

| Table | Fields |
|---|---|
| Scores | Id, board, week, nickname code, score, months, rules version, device hash, time |
| Daily totals | Day, result, number of players. Device hashes for the day are deleted after two days, totals after 14 |
| Rate limits | Hashed key, count, window end |

- Nicknames are picked from word lists, such as "Auntie Laksa 42". There is no free text, so nothing needs moderating.
- No email, no real names and no stored network addresses. Address hashes use a salt that changes daily and are deleted within two days.
- Keep the top 500 scores for each board and delete the rest when a new score arrives.

### Free plan limits

From Supabase's pages on 23 December 2026. Check again in M6.

| Limit | Value | What it means here |
|---|---|---|
| Processing time per call | 2 seconds | Replay target is under 300 ms for a full 1965 run |
| Function calls | 500,000 a month | Cache boards in the browser for 60 seconds |
| Database size | 500 MB | Far more than 500 scores per board needs |
| Data out | 5 GB a month | Send only the top 50 and the player's own rank |
| Active projects | 2 | The owner needs a free slot |
| Pausing | After one week without activity | See below |

**When Supabase is paused or down,** the leaderboard screen says it is resting, shows the player's own best scores, and keeps unsent runs to try again later. Nothing else in the game changes. The owner can restart the project from the dashboard.

## Quality checks

Run on every task:

- Type check, lint, unit tests and content check.
- Ten fixed games, with recorded Lunch Rush taps, compared across Node and all three browsers. From M6, also compared inside the Supabase function runtime.
- A short automated playthrough at 360 × 640 and 1280 × 800, with screenshots.
- A small balance run of 200 games per bot, including the reward gap limits. Run 1,000 before closing a milestone.

| Budget | Limit |
|---|---|
| First load, compressed | 1 MB |
| Game rules and content, compressed | 300 KB |
| One month of simulation on a phone | 5 ms |
| Scene drawing | 50 frames per second or better with 4× processor slowdown |
| Memory after an hour | No steady growth |

## Hosting

Static files on any host that supports HTTPS. Cloudflare Pages is suggested. Set a strict content security policy that allows connections only to the game's own site and the Supabase project address. Install and offline play arrive in M7.
