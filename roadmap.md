# Roadmap

## Why the eras are built backwards

All three situations end in December 2026. The 2015 game is therefore the last act of the 1997 game, and the 1997 game is the last act of the 1965 game. Building 2015 first, then extending back to 1997 and then 1965, means no content is made twice and there is a finished game early.

| Order | Situation | Months | New history to add |
|---|---|---|---|
| 1 | 2015 Going Viral | 144 | 2015 to 2026 |
| 2 | 1997 The Bid | 360 | 1997 to 2014 |
| 3 | 1965 Pushcart | 744 | 1965 to 1996 |

## Milestones

### M0: Foundations
The project builds, tests and runs an empty month on a phone-sized screen.

- **Exit:** a headless script can run 1,000 seeded games, and the same seed always gives the same final state in Node, Chromium, WebKit and Firefox.

### M1: First playable
2015 start, one stall, 24 months. Bid for a stall, develop a recipe, set price and quality, hire one person, meet rivals, and survive a few events.

The fast rewards are built here too: Lunch Rush, order tickets, tricks of the trade, and full sound and animation feedback. Gate A cannot judge the fun without them.

- **Exit:** a new player can start, understand and finish 24 months on a phone with no outside help. The monthly report names the top reasons profit changed. The Balanced bot stays inside the reward rhythm limits.
- **Gate A (owner): is it fun?** Halt the loop. The owner plays for 20 minutes and answers the Gate A questions below. Nothing after M1 starts until this passes, because bots can measure balance but not fun.

### M2: The full 2015 situation
All events from 2015 to 2026, the complete supplier, staff, hygiene and fame systems, and growth up to coffee shop and food court units. Regular customers, choices that come back, and the scrapbook that carries over between runs.

- **Exit:** 2015 can be played to December 2026 with an ending and a legacy summary. Balance bots are inside the 2015 target bands.

### M3: The empire
Central kitchen, branded outlets in Singapore, then overseas: Johor Bahru, Kuala Lumpur, Perth, Melbourne, and one long-shot city. The Daily Rush, with a result players can share, ready for the public preview.

- **Exit:** a strong 2015 run can reach overseas by about 2024. Over-expanding is a real way to lose.
- **Gate B (owner): public preview.** Halt the loop. The owner approves putting the 2015 situation online for real players.

### M4: The 1997 situation
Events, prices, look and technology from 1997 to 2014, plus handing the business over to a successor.

- **Exit:** 1997 plays to December 2026, reusing the 2015 content unchanged. Bots are inside the 1997 bands.

### M5: The 1965 situation
Pushcart play, raids and licences, resettlement into a hawker centre, and three generations of one family, each building a fresh set of tricks.

- **Exit:** 1965 plays to December 2026. Choosing when to accept resettlement matters. Bots are inside the 1965 bands.

### M6: Leaderboards
Weekly challenge, a hall of fame for each situation, and the Daily Rush comparison, on Supabase, with every score checked by replay.

- **Exit:** an edited score is rejected, the game plays normally with Supabase switched off, and Security Advisor is clean.
- **Needs the owner:** a Supabase project (task H1). Build against the local stand-in first, so this never blocks the loop.

### M7: Polish and release
Installable and offline, sound, accessibility, performance, onboarding, credits and sources screen.

- **Exit:** every item under "Version 1.0 is done when" in `north_star.md`.
- **Gate C (owner): release.** Halt the loop. The owner approves launch.

## Gate A questions

1. Did you want to play another month when you stopped?
2. Did the first two minutes hook you?
3. Which moment gave you the biggest rush, and did you want more of them?
4. Could you say why your best and worst months happened?
5. Was there a decision you had to think about?
6. Did anything feel slow, confusing or fiddly on your phone? Did any Lunch Rush tap land late or get missed?
7. Does it look and feel like a Singapore hawker centre?

Three or more poor answers, or a poor answer to 1 or 3, means another pass on M1, not a start on M2.

## After 1.0

Ideas only. Do not build these without the owner's approval: shared-economy multiplayer, new events for each new year, a "shuffled history" mode, more cuisines, Chinese, Malay and Tamil text, and player-made scenarios.

## Biggest risks

| Risk | What the plan does about it |
|---|---|
| It works but isn't fun | Gate A comes after the smallest playable slice, before most content is built |
| 744 months feels repetitive | New decisions arrive with each era, older ones are handed to staff, each generation builds new tricks, and events come from a shuffled deck |
| Constant rewards stop feeling special | Four reward sizes, with the big ones kept rare |
| Lunch Rush takes over from the business | Pay is capped, adds 2% to 5% of yearly profit, can be left to the staff, and is judged at Gate A |
| Tapping feels late or unfair on some phones | Taps are timed when the finger lands, not by frame rate, and Gate A includes a check on a real phone |
| Code-made art looks bland | Strict palette, layered characters and era recolours. The owner checks the look at Gates A and B |
| Players know history and win easily | Events have costs either way, and random events are mixed in. Bots test a player with perfect foresight |
| Supabase's free plan pauses after a week without activity | The game treats the leaderboard as optional and says it is resting |
| Inaccurate or insensitive history | Only sourced notes ship. Tone rules are in `docs/events.md` |
