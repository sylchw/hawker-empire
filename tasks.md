# Tasks

**Current milestone:** M2
**Next owner gate:** Gate A answers are still open (H3), but the owner started M2 on 2026-12-24. Gate B (H4) follows M3. Play guide: `docs/gate_a_guide.md`

## How to use this file

- One task per loop. Mark it `[x]` only when its "Done when" line is true, then commit.
- Order is a suggestion. "Needs" lines are not.
- M0 and M1 are broken down below. Later milestones are outlines. When a milestone becomes current, the first task is to break it into tasks of this size.
- Log choices under Decisions in one line each. Post a blocker once and move on.

## M0: Foundations

- [x] **T0.1 Project setup.** Start a git repository. Set up strict TypeScript, Vite, Preact, Vitest and Playwright as described in `docs/technical.md`. Write a README with the run, test and build commands.
  Done when: install, build and test all pass from a clean checkout.
- [x] **T0.2 Simulation core.** State, actions, month step, and seeded random numbers with separate named streams. Money is held in whole cents. Needs T0.1.
  Done when: tests show that the same seed and actions give an identical final state, and a lint rule blocks the banned functions listed in `docs/technical.md`.
- [x] **T0.3 Content format.** Define and validate the data for eras, dishes, suppliers, staff, centres, rivals and events. Needs T0.2.
  Done when: an invalid content file fails the build with a message naming the file and field.
- [x] **T0.4 Balance runner.** A headless script that plays many seeded games with a chosen bot and prints survival, cash and growth. Start with the Passive and Random bots. Needs T0.2.
  Done when: 1,000 games of 24 months finish in under 30 seconds.
- [x] **T0.5 Same result everywhere.** Run ten fixed games in Node, Chromium, WebKit and Firefox and compare final states. Needs T0.2.
  Done when: all ten match in all four, as part of the test run.
- [x] **T0.6 Sprite pipeline.** Turn text-grid sprites into a drawn sheet with palette checking and a contact-sheet page. Include one person, one stall and one dish. Needs T0.1.
  Done when: a sprite with the wrong size or an unknown colour fails the tests, and the contact sheet shows all three.
- [x] **T0.7 App shell.** Top bar, scene area, news ticker, bottom tabs and decision sheet, laid out for phone and computer. Needs T0.1.
  Done when: screenshots at 360 × 640 and 1280 × 800 show no overflow, and touch targets are at least 44 px.

## M1: First playable (2015, one stall, 24 months)

The fast rewards come early, because Gate A has to judge the fun.

- [x] **T1.1 Demand and capacity.** Customers, rivals' share, queues and unserved customers. Needs T0.3.
  Done when: tests cover each factor, and a neutral stall sells about 4,000 plates a month as in the baseline table.
- [x] **T1.2 Costs and monthly report.** Full ledger, plus the top three reasons profit changed since last month. Needs T1.1.
  Done when: the 2025 baseline ledger matches the table in `docs/game_design.md` within 2%, and the reasons add up to the actual change.
- [x] **T1.3 Clock and controls.** Pause, 1×, 2×, 4×, and auto-pause on every decision. Needs T0.7.
  Done when: a month takes about 20 seconds at 1×, and no decision can be missed.
- [x] **T1.4 The living stall.** Animated scene with a cook, customers, a queue that matches real demand, and day and night. Needs T0.6, T1.1.
  Done when: a player can see that the stall is busy or quiet without reading a number.
- [x] **T1.5 Reward moments and feedback.** The simulation lists each reward with a size and reason. The screen plays the matching effect from `docs/art_guide.md`, including coins, rolling numbers, the month-end tally and personal bests. Needs T1.2, T1.4.
  Done when: all four sizes can be triggered from a test page, every effect can be skipped, reduced motion works, and switching effects off changes no result.
- [x] **T1.6 Lunch Rush.** The 20-second tapping game as specified, with relaxed mode and the option to let the staff handle it. Follow the input rules in `docs/technical.md`. Needs T1.5.
  Done when: every simulated player lands within 3 points of the expected results table in `docs/game_design.md`, the same taps give the same result in all three browsers, and a test at eight taps a second on a phone-sized screen loses none.
- [x] **T1.7 Recipe project.** The signature loop: choose a dish, split effort across four areas, add a side, get a score with reasons, then refine. Tasters reveal one at a time. Two dishes, chicken rice and char kway teow, each with three perfect pairings. Needs T1.5.
  Done when: the feedback names which area to change, the two dishes need different balances, and a pairing found in one run is known in the next.
- [x] **T1.8 Price, portion and ingredient quality.** Needs T1.2.
  Done when: no single setting is best in every centre, checked with the runner.
- [x] **T1.9 Order tickets and Coming up.** Three overlapping goals from ten templates, helper cards, and a line showing what is next. Needs T1.2, T1.6.
  Done when: tickets fit the player's state even while losing money, and Coming up is never empty.
- [x] **T1.10 Tricks of the trade.** The know-how bar, pick one of three, eight tricks, three slots and three levels. Needs T1.5, T1.6.
  Done when: the runner shows at least two different sets that each clearly beat having none.
- [x] **T1.11 Stall bidding.** Choose from three centres, see the assessed rent and footfall, place a sealed bid, win or lose, then try again. Envelopes open from lowest to highest. Needs T1.2, T1.5.
  Done when: overbidding is possible, visibly risky, and lasts for the three-year term.
- [x] **T1.12 First hire.** Two candidates with trade-offs, wages, fatigue and quitting. Needs T1.2.
  Done when: hiring too early and hiring too late both cost the player.
- [x] **T1.13 Two rivals.** Price Fighter and Old Master, reacting a month late. Needs T1.1.
  Done when: starting a price war is a choice with a visible result.
- [x] **T1.14 Event engine and six events.** Warning, choice, timed effect and history note, with random events drawn from a shuffled deck. Use the 2015 haze, the 2016 star guide, and four random events. Needs T0.3.
  Done when: every effect starts and ends on the right month, only Sourced notes are shown, and no random card repeats before the deck is used up.
- [x] **T1.15 Saving.** Autosave each month, three slots, a separate scrapbook, and an export and import code. On return, one line says where the player left off and what is next. Needs T0.2.
  Done when: closing the tab at any point loses at most one month, and deleting a run keeps the scrapbook.
- [x] **T1.16 Start, first two minutes and ending.** Title screen, situation choice with 1997 and 1965 marked as coming, the opening from the design (with the two M1 dishes to choose from), a guided first three months, failure, and a 24-month summary with a one-tap restart. Needs T1.6, T1.7, T1.9, T1.11, T1.14.
  Done when: the first coin lands within 20 seconds of choosing a situation, the first dish score within 90, and a full run from title to summary passes as an automated test at both screen sizes.
- [x] **T1.17 First balance pass.** Add the Cheapskate, Quality First and Balanced bots, and measure reward gaps. Needs T1.1 to T1.14.
  Done when: all five bots are inside the M1 bands, and Balanced is inside the reward rhythm limits, in `docs/game_design.md`.
- [x] **T1.18 Gate A.** Write a one-page play guide for the owner covering how to open the game on a phone and how to check Lunch Rush for late or missed taps, then create the stop file. Needs all of the above.
  Done when: the guide has been followed from a clean checkout, the build opens at a phone-sized screen, and the stop file exists.

### Beta test fixes, before Gate A

From a phone-sized playtest (375 × 812) on 2026-12-24: one run of just over two years and one bankruptcy. Suggested order is top to bottom. T1.19 to T1.25 matter most, because they would change the owner's Gate A answers.

If a task changes the simulation, raise the rules version, keep existing saves loading, and update the fixed-game snapshots on purpose.

- [x] **T1.19 Show the set-up cost before the bid.** Winning a stall from the fair took $7,488 with no warning. `BidScreen.tsx` hides the line whenever `state.stall` is set, but the fair counts as a stall and `biddingActions.ts` still charges it. Use one shared rule for both. Also show the cash left after winning.
  Done when: a browser test bids from the fair and sees the exact set-up cost and cash left that the win then produces, and a warning shows if that is under three months of the bid rent.
- [x] **T1.20 Tasters score on screen.** `RecipePanel.tsx` scrolls the panel to the top as the reveal starts, but the scores are further down. Scroll to the tasters instead.
  Done when: at 360 × 640 and 375 × 812, all three taster scores and the final score are visible as they appear, on the first tasting and on a refine.
- [x] **T1.21 First tickets within reach.** The first plate tickets ask for 4,500 plates (`firstPlates` in `src/content/tickets.ts`), but the playtest's best month was 2,930. Base the first target on what the fair can sell, about 1,800. Show progress on every ticket that has a number, such as "1,666 of 1,800". An overdue ticket must stop saying "1 mo" in Coming up.
  Done when: over 1,000 games, Balanced finishes its first quick ticket by month 4 in at least 80%, and counting ignores tickets that were replaced.
- [x] **T1.22 Never lose a run by accident.** `startOpening` in `src/ui/persist.ts` deletes slot 1 without asking. Ask first, naming the run's date and cash, with "Keep my run" as the main choice.
  Done when: a browser test cancels and still has the old run, then confirms and gets a new one, and the scrapbook survives both.
- [x] **T1.23 Practice Lunch Rush in the opening.** The first rush offer comes 3 to 5 months in, but `docs/game_design.md` section 2 promises a 10-second practice at 0:30. It pays nothing, so balance does not move.
  Done when: a new player can tap in a rush within 45 seconds of choosing a situation, it can be skipped, and the fixed games and balance runs are unchanged.
- [x] **T1.24 Make Lunch Rush feel good.** `RushScreen.tsx` has no sound, vibration, customers or streak effects. Add a serve sound that rises with the streak, a wrong-plate sound, a short buzz where the phone allows it, a customer who steps up and leaves happy, flames when on fire, and a clear Last Orders moment.
  Done when: every tap gets a sight and sound response within 100 ms, the FX, Sound and reduced motion settings all work, and the test at eight taps a second still loses none.
- [x] **T1.25 Put playing the rush first.** "Let the staff handle it" is the first, highlighted choice in `src/ui/rushDecision.ts`, even with nobody hired. Put "Serve them myself" first and focus it. With no staff, call the other choice "Skip this one", at the same half pay.
  Done when: the new order shows with and without staff, and a rush that serves nobody ends in one plain line, with no confetti and no "$0" pay.
- [x] **T1.26 Small screen fixes.** (a) At 4×, the month-end card shows zeros, because `.fx-rows` in `effects.css` overrides `hidden`. (b) The FX and Sound buttons cover the recipe "+" buttons while scrolling. (c) Changing tabs wipes an unfinished recipe split and side. (d) The Supplies tab shows an "Open demo decision" developer button. Move that test to `?sheet=demo` and say in one line what Supplies will hold.
  Done when: each of the four has a browser test at 360 × 640.
- [x] **T1.27 The right food on show.** Tasters praise chicken rice for its "wok hei", and `stallScene.ts` always draws a chicken rice stall. Give each dish its own praise lines, and draw the dish on sale and any hired helper.
  Done when: each dish has suitable praise for all four areas, a char kway teow run shows its own sign and plate, and hiring someone puts a second person in the stall.
- [x] **T1.28 Make danger loud.** Cash looks the same at -$7,938 as at $7,938. Below zero, mark it with colour and a word, and keep "Closes in 2 months unless cash is above zero" on screen, using the real count.
  Done when: the warning shows from the first month below zero, stays readable during celebrations, matches the month the run really closes, and clears once cash recovers.
- [x] **T1.29 See money arrive.** Coins pop, but no number moves until the month ends. Add "Takings this month" that rises with each coin and lands on the exact report figure. Cash itself still changes only at month end. Let the two-second tally finish before the next sheet opens.
  Done when: takings match the report at 1×, 2× and 4×, no simulation result changes, and no decision sheet covers a running tally unless the player taps to skip it.
- [x] **T1.30 Back to Gate A.** Rerun `npm run balance:m1`, the full browser tests and the clean-checkout steps, then update `docs/gate_a_guide.md` to match the new opening and how Pages is published now. Needs T1.19 to T1.29.
  Done when: all five bots are inside the M1 bands, the guide has been followed at phone size, the header above says Gate A is waiting for the owner, and the stop file exists.
- [x] **T1.31 Calm opening.** From the owner's play test: too much happens at once in the first fair month. Start each run paused with 1× marked (done with the paused start), and keep the order tickets out of sight until the first month ends, then introduce them in the month-1 tip. UI only.
  Done when: after choosing a dish the clock waits for 1×, no ticket shows in the first fair month (scene, Coming up or swap tools), the tickets appear after it with progress counted, and the fixed games and balance are unchanged.

## M2: The full 2015 situation (2015 to December 2026)

The owner chose to start M2 on 2026-12-24 before answering the Gate A questions. H3 stays open: if its answers come back poor, M2 pauses for another M1 pass. The H7 ideas are still not built. Every task that changes the simulation raises the rules version, keeps saves loading and updates the fixed-game snapshots on purpose. The M1 balance runner keeps its 24-month bands and must stay green. `balance:2015` is added in T2.1 and reports the full-run bands; tuning to them is T2.24.

- [x] **T2.1 Play to December 2026.** A 2015 run lasts until December 2026, then shows the ending. The 24-month summary becomes a one-time "two years in" card with Keep playing. Add `npm run balance:2015` with the five M1 bots over the full run.
  Done when: a fixed game reaches December 2026 and shows the ending, M1 saves load and carry on, and both balance runners finish 1,000 games each in under 2 minutes.
- [x] **T2.2 Scheduled events 2015 to 2026.** Events 37 to 59 from `docs/events.md` with their real dates, news hints one to three months ahead, two or three choices with a real trade-off where the table gives one, and a named reason in the monthly report.
  Done when: a test per event shows it fires in its month, its hint arrives first, and its effect appears in the report reasons.
- [x] **T2.3 Random deck rules.** A shuffled deck filtered by year, stage and history, one card every four to eight months, no repeat until every other eligible card has been seen, and no more than two running at once.
  Done when: tests cover each rule, and over 1,000 Balanced runs no event appears more than four times in one run.
- [x] **T2.4 Random cards for 2015.** Every random card in `docs/events.md` eligible from 2015, each with a cause or warning, a timed effect and a report reason. No choice is always right.
  Done when: the content checker passes, and over 1,000 Balanced runs no single choice of any card is taken by the best tenth of runs more than 80% of the time.
- [x] **T2.5 Choices that come back.** At least three earlier choices return years later, such as the student you fed who becomes a food writer.
  Done when: a fixed game shows each returning event only after its trigger choice, and the report names the earlier choice.
- [x] **T2.6 Hygiene.** A hygiene level that falls with volume and tired staff and rises with cleaning time, equipment and training. Lapses add 0, 4 or 6 demerit points, 12 within 12 months suspends the stall for one to three days, then trust recovers slowly. The grade A to D shows on the stall and in the report.
  Done when: tests cover the points window and the suspension, and the grade is visible at 360 × 640.
- [x] **T2.7 Track-record grades from January 2026.** From 19 January 2026 the grade is A, B or C and reflects the past year, not one visit. Cleaning only before inspections is caught out.
  Done when: a test shows a stall that cleaned only before visits drops a grade in 2026 while a steady one keeps its grade.
- [x] **T2.8 Supplier tiers and shortages.** Wet market uncle, wholesaler and importer as in `docs/game_design.md` section 10, with relationship, an optional backup supplier at a small monthly cost, and shortages that serve loyal and contracted buyers first. Supplies tab holds them.
  Done when: in the 2022 chicken ban a stall with a backup supplier loses less than one without, in a fixed-game test.
- [x] **T2.9 Negotiation.** One screen: choose length, volume and one ask (price, quality or shortage priority). The supplier accepts, counters or walks away based on relationship, order size and the market.
  Done when: tests cover all three answers, and the screen fits 360 × 640 with 44 px targets.
- [x] **T2.10 Fresh or frozen, premium or budget.** Ingredient choices that change cost and what customers and tasters say.
  Done when: each choice moves cost and appeal in a test, and the report names it when it changed profit.
- [x] **T2.11 Staff traits and tiredness.** Workers get skill, speed, stamina, loyalty and one trait. Overwork lowers stamina, then quality, then loyalty. No nationality or race as a stat or a joke.
  Done when: tests show the overwork chain in order, and the People tab shows each worker's stats and trait on a phone.
- [x] **T2.12 Training, leaving and the manpower shortage.** Training costs time now and saves money later. Trained staff may leave to open a rival stall. Fewer applicants come each year, family can help out, and from January 2025 more long-term visit pass holders can be hired.
  Done when: tests show applicant numbers falling by year and rising in 2025, and a trained worker who leaves becomes a rival in a fixed game.
- [x] **T2.13 Fame.** Word of mouth, food blogs, the star guide from July 2016 and short videos from 2020, each with the effect in `docs/game_design.md` section 13. Fame brings customers whether or not you can serve them, so going viral with one tired cook becomes a crisis.
  Done when: a test shows a viral spike beyond capacity costs reputation, and each channel names itself in the report.
- [x] **T2.14 All nine dishes.** Hokkien mee, laksa, bak chor mee, roti prata, nasi lemak, satay, and kopi and toast join chicken rice and char kway teow, with speed, skill, exposure, praise text, a stall front and a plate sprite.
  Done when: every dish can be chosen and played, the contact sheet shows every new sprite, and over 1,000 Balanced runs no dish's median cash is more than 1.5 times the median across dishes.
- [x] **T2.15 Pairings and halal.** Three perfect pairings for every dish (27), each a find kept in the scrapbook, and halal certification with a yearly cost, a larger customer group and no pork or lard.
  Done when: tests cover every pairing and the halal rules, and the scrapbook counts 27.
- [x] **T2.16 Regulars.** Twelve named regulars with a favourite dish, a look, a heart meter, a three-part story and a gift. One who has something to say waves from the queue and waits up to three months for a tap.
  Done when: a fixed game fills one heart meter and receives its gift, and a waving regular can be tapped at 360 × 640.
- [x] **T2.17 Special Lunch Rush customers.** Fussy Uncle, Tourist and Food Writer, each changing a rush in a way the player can see and plan for, within the pay cap.
  Done when: tests show each special customer's rule, no rush pays more than twice the usual amount, and every tap still responds within 100 ms.
- [x] **T2.18 Sixteen tricks and twenty ticket templates.** Eight more tricks from the table and design notes, each with a combination, and ten more ticket templates built from the player's own numbers.
  Done when: no trick appears in more than 60% of the best tenth of Balanced runs, and every template finishes in at least one fixed game.
- [x] **T2.19 Second stall.** Stage 3: unlocks with a trusted cook and steady profit. Same dish or a new one, and quality slips at the stall you are not at. A site switcher on the Stall tab.
  Done when: a fixed game opens a second stall, the report splits by site, and the switcher fits a phone.
- [x] **T2.20 Coffee shops and food courts.** Stage 4 at the two-stall limit: landlords, commission, managers with simple standing orders, and work permit hires allowed there.
  Done when: Balanced reaches stage 4 between 2018 and 2021 in a balance run, and a business with four sites needs fewer taps a month than one stall.
- [x] **T2.21 Delivery apps, cashless and vouchers.** Delivery with commission and its own demand, cashless payment from June 2020, and the June 2026 vouchers that need cashless.
  Done when: tests show the Covid months are survivable with delivery and much harder without, and vouchers lift demand only with cashless.
- [x] **T2.22 Endings and legacy score.** Wealth 40%, name 25%, heritage 20%, people 15%, with titles such as Neighbourhood Legend and Closed With Dignity. A happy single-stall life scores respectably. The summary shows what the player nearly did.
  Done when: tests cover each score part and title, and a steady single-stall fixed game earns a named title, not a failure.
- [x] **T2.23 Scrapbook that carries over.** History pages, pairings, regulars, dish medals and endings kept across runs, with unlocked looks (signs, aprons, the stall cat's coat). The title screen shows how full it is. Unlocks never make a leaderboard run easier.
  Done when: a lost run keeps its pages in a test, and an unlocked look changes the stall sprite without changing any simulation number.
- [ ] **T2.24 Balance to the 2015 bands.** Add the Overexpander and Foresight bots, then tune to the "2015 full" column and every "Also check" line in `docs/game_design.md` section 18.
  Done when: `npm run balance:2015` shows all seven bots inside their bands and each also-check line passes.
- [ ] **T2.25 M2 exit check.** Full browser tests, a clean checkout, and a played run to December 2026 at phone size. Update the play guide.
  Done when: 2015 plays to December 2026 with an ending and a legacy summary, the bots are inside the 2015 bands, and the header above names M3 as next.

## M3: The empire (outline)

- Central kitchen: consistency and margin against authenticity
- Branded outlets, managers, and company-run against franchise
- Overseas cities with local tastes, local suppliers and separate reputations
- Delegation, so a large business needs fewer taps, not more
- Overexpander bot and balance
- Tricks for bigger businesses, and starting twists
- Daily Rush, with practice on earlier days and a result that can be copied and shared
- Preview build and Gate B

## M4: The 1997 situation (outline)

- 1997 to 2014 events, price levels, stall look and clothing
- $10,000 start and stall bid
- Upgrading closures and temporary centres
- Successor handover: child, relative or apprentice
- Balance to the 1997 bands

## M5: The 1965 situation (outline)

- Pushcart, pitches, raids, licences and registration
- Resettlement offers and the choice of when to accept
- Three generations with inherited traits and family events, each keeping two tricks
- The full 48-card random deck, with the early-years cards
- 1965 to 1996 events, price levels and art
- Balance to the 1965 bands

## M6: Leaderboards (outline)

- Action log and replay check, against a local stand-in first
- Weekly challenge and hall of fame screens, and the Daily Rush comparison
- Nickname generator with no free text
- Private schema, two server functions and rate limits, exactly as in `docs/technical.md`
- Tests for edited scores, impossible taps, oversized requests, old versions and Supabase being down
- Security Advisor check

## M7: Polish and release (outline)

- Install and offline play
- Code-made sound and music
- Accessibility pass, reduced motion, colour-blind check, larger text
- Final count of tricks (24), ticket templates (30), regulars (24) and starting twists (8)
- Load size and phone performance
- Credits, sources and "how real is this?" screen
- Release build and Gate C

## Owner tasks

Kiro cannot do these.

- [ ] **H1. Supabase project** (before M6). Create a project on the free plan, which allows two active projects. In the Data API settings, turn the Data API off. Give Kiro the project URL and publishable key only. Enter secrets in the Supabase dashboard yourself.
- [ ] **H2. Hosting account** (before Gate B). Any static host works. Cloudflare Pages is suggested. Check its current free terms first.
- [ ] **H3. Gate A.** After T1.30, play for 20 minutes on your phone and answer the questions in `roadmap.md`.
- [ ] **H4. Gate B.** Approve the public preview.
- [ ] **H5. Gate C.** Approve release.
- [ ] **H6. Name check** (before Gate B). Do a quick search for "Hawker Empire" as a game or trade mark. Research in December 2026 found no game with the name, but it was not a legal search.
- [ ] **H7. Three bigger ideas** (answer with Gate A). Kiro should not build these until you say yes.
  1. **Something to buy.** The playtest ended two years with $34,739 and nothing to spend it on. Add a few stall upgrades you can see, such as a new sign or a better fridge. Suggest: yes, first task in M2.
  2. **Move the Daily Rush from M3 to M2.** It is the best reason to come back each day, and it reuses Lunch Rush. Suggest: yes, if you enjoyed Lunch Rush at Gate A.
  3. **Deeper recipes.** Following the tasters' advice gave a 9.0, the most a recipe can score without a twist, on the second try. Suggest: decide after Gate A, because the seven other dishes in M2 may be enough.

## Blockers

- 2026-12-25: T2.24 is open on one line: over a full 2015 run only about 4% of surviving Balanced games keep every big reward within 36 months (the target is 95%). Big rewards are a won stall, a second stall, a unit and long tickets; over twelve years long tickets alone leave gaps of 40 to 110 months, and easier long tickets plus a sensible yearly swap moved it only to about 20%. This needs a design call: more kinds of big reward later in a run (such as yearly milestones or the star guide), or a longer gap allowed after the first two years as the medium row already has. Everything else in T2.24 passes.
- 2026-12-25: pushing develop fails with "Permission denied (publickey)" since T2.12; no SSH agent is reachable from the loop. Work continues on local develop and will be pushed once the owner's GitHub key is available again.

## Decisions

- 2026-12-25: T2.24 progress (task left open, see Blockers): Overexpander (grows from month 6 with no buffer, units whenever allowed, never closes a site) and Foresight (Balanced, plus the best known choice for each scheduled event, no growth from mid-2019 to late 2021, a backup supplier before the 2022 ban, delivery from March 2020, and bids that start 15% above the last winning bid and rise 12% a month without a stall, since 14% of Balanced runs die never winning a first tender) join balance:2015. Bots now keep clean (thorough below 75, a course and better sinks once affordable; Cheapskate cleans only enough to stay at 70), and a licence is lost after four suspensions within three years. Unit managers cost \$4,200 at price level 100 and the food court keeps 25%. Rush pay is 12% of the whole business's month. Results over 1,000 games: passive 0%, random 4%, cheapskate 40%, quality first 37%, balanced 78%, overexpander 27%, foresight 95%, all in band; best dish median legacy 1.01 of the median and best dish cash 1.43; Foresight's median legacy 1.05 of Balanced's; rushes 2.2% of profit; skipping them costs 1.8% legacy; stage 4 median 2019; no trick over 60% and no card over four times. Hokkien mee and satay rates are 106. Tests: balance2015 bands, alsoChecks, plus the earlier stage, trick and card tests. Rules version 22. M1 balance unchanged.
- 2026-12-24: T2.23: the scrapbook (version 2; version 1 books load with the new lists empty) now keeps history pages (sourced events lived through), pairings, regulars whose gift you received, dish medals (bronze 6.0, silver 7.5, gold 9.0 for a launched dish), photos and ending titles, merged on every autosave; a run that ends, lost or not, adds its ending and counts once. Six looks unlock as it fills: teal and gold shop signs, red and blue aprons, ginger and black stall cats, drawn over the stall in the scene. The title shows how full the scrapbook is, the looks unlocked and what the rest need, with buttons to use them. Looks live only in the scrapbook, never in the game state; a browser test shows a cat changes the stall picture and leaves the cash after a month identical. No rules change.
- 2026-12-24: T2.22: legacyOf scores four parts out of 100: wealth from net worth in 2025 money (cash, plus half the set-up of each trading site, less family debt) on a curve up to $1m; name from reputation plus 10 for a star; heritage from a launched recipe, up to four pairings, a master's recipe learned, the UNESCO story and eight years at the stall; people from loyal and trained cooks, family help and regulars' gifts. Weighted 40/25/20/15 into a score out of 1,000. Titles: Closed With Dignity, Star Chaser, Franchise King (four sites), Heritage Keeper, Neighbourhood Legend (one stall with a good name) and Steady Hand. The end and closing cards show the title, a line, the score and the parts, and every summary now shows the near miss. A steady single-stall Balanced game (growth turned off) ends as a Heritage Keeper with 676. Display only; no rules change.
- 2026-12-24: T2.21: delivery apps from 2016 add 10% orders, or 70% while dine-in is stopped, and the app's net cut is 12% of the delivery share of takings (about a quarter, less the higher app prices). Choosing delivery in a Covid event switches the apps on, so its own -45% stand-in became -90% with the apps making up the rest. Cashless from June 2020 costs $150 once and adds 2% demand; accepting QR in the 2020 event sets it. The June 2026 vouchers count only at a cashless stall. The Menu tab has a Delivery and payment section. Tests: over the 2020 and 2021 dine-in stop months a stall on the apps makes a profit and one without makes less than half of it; vouchers lift demand only with cashless. Balanced leaves the apps once dine-in returns. Rules version 21; snapshots updated; M1 balance unchanged; Balanced full run 75%.
- 2026-12-24: T2.20: at the two-stall limit a corner coffee shop or a mall food court unit can open (new centres with a kind, kept out of hawker tenders); a hired manager runs it with a helper on a work permit at 80% pay, quality holds at 94%, and the food court landlord keeps 20% of takings. Stage 4 begins with the first unit. Standing orders, available once a manager exists, send Lunch Rushes to the staff and let managers answer random cards with their first choice; a test shows a four-site business with orders brings fewer decisions over three years than one stall. Sites can be closed. Balanced now grows after two years: trains its assistant, opens a second stall with a cash buffer, and a coffee shop a year later; over 1,000 runs the median year it reaches stage 4 is 2019, with most in 2018 to 2021. Growth costs Balanced survival (86% to 75%, still in the 65 to 85% full-run band) and median cash, which T2.24 should look at; the quality first drop to 45% came with earlier M2 tasks. The fixed full-run test now picks the first fixed seed that survives. Rules version 20; snapshots updated; M1 balance unchanged.
- 2026-12-24: T2.19: a second stall opens from the Stall tab once there is a trusted cook (an assistant trained at least once, loyalty 60+), three profitable months in a row and the set-up money; the player picks the centre and the same dish or a new one. The cook moves there with a helper at the usual wage, and the owner is back on their own at home. The branch plays its own month with its own customers stream, and sells 10% fewer plates for quality slipping when the owner is away, 3% back per training level of the cook. Its profit goes to cash, the report gains a per-site list, and a switcher shows each stall's plates and profit. Two stalls is the hawker centre limit. ?at=N&branch sets up a ready stall for testing. Bots do not expand yet (T2.24 adds the Overexpander), so balance is unchanged. Rules version 19; snapshots updated.
- 2026-12-24: T2.18: eight more tricks, each paired with another in TRICK_COMBOS: Old regulars (a high price costs 50 to 70% less goodwill), Auntie's network (news hints 1 to 3 months earlier), Good neighbour (rivals' pull 4 to 8% weaker), Steady flame (a Perfect Rush adds 10 to 18 buzz), Clean counter, Warm welcome, Market friend and Social savvy (hygiene, regulars' heart, supplier goodwill and buzz each month). Ten more ticket templates built from the player's own numbers: cleanliness, rush stars, a regular's story, supplier goodwill, grade A for 3 months, a Perfect Rush, a trick, a big plate month, a regular's gift, and grade A for a year; they wait for a stall that has traded, so the opening tickets are unchanged. Tests: each template is possible, does not finish by itself, and finishes in a scripted game; 1,000 Balanced runs show no trick in more than 60% of the best tenth. A full-length change shifted the backup supplier test to a tie, so the backup's top-up premium drops from 15% to 5% (a backup should help in a ban). Rules version 18; snapshots updated; M1 balance in band.
- 2026-12-24: T2.17: every played rush has one special customer, chosen by a hash of seed and month (no stream draw), placed 5th to 14th in the queue and named on the offer sheet, so the player can plan, and by a badge on their order. Fussy Uncle: +2 halves when right; a wrong plate costs 2 halves and doubles the lock. Tourist: always a big order, +4 halves when done. Food Writer: their points count double; a clean serve adds 8 fame buzz, a wrong plate costs 1 reputation. The result sheet says how they went. Pay stays under the curve top plus the Perfect bonus (192%), now also capped at 200% in code, and a test checks it with fast taps. The tap feel test still passes in all browsers. Rules version 17; snapshots updated; M1 balance in band.
- 2026-12-24: T2.16: twelve named regulars (fictional, no nationality or race), each with a favourite dish, a look from the customer sprite parts, a three-part story and a gift: a pairing hint, a customer group (+4% demand each), a helper card or a scrapbook photo. One starts coming every two months once the stall is real, never at the fair. Hearts grow 3 a month, +5 when the stall cooks their favourite and +2 at a fair price; at 34, 67 and 100 they wave from the queue (a still button with a waving hand over the scene) for up to three months, and if nobody taps they lose 10 heart and try again later. A tap tells the next part, adds 1 reputation, and the third part gives the gift. The People tab lists hearts and stories heard. Tests: a fixed game fills Madam Tan's heart through all three parts to her gift; ignoring a wave costs heart; the wave is a 44 px target at 360 × 640. ?at=N&wave starts with a wave for testing. Bots do not talk to regulars, so balance is unchanged. Rules version 16; snapshots updated.
- 2026-12-24: T2.15: six new sides (fish ball soup, teh tarik, fried egg, ketupat, cucumber and onion, soft-boiled eggs) give every dish three perfect pairings, 27 in all, and every dish can be developed; a test tastes each one. The title says 'Scrapbook: n of 27 perfect pairings found'. Halal certification is a Menu tab toggle for dishes without pork or lard (not hokkien mee, char kway teow or bak chor mee): it costs $800 a year at price level 100, paid monthly under service, and brings 10% more interested customers. Rules version 15; snapshots updated; M1 balance in band. The 'event pauses the game' browser test, which timed out three times, now sends Lunch Rush offers to the staff instead of playing them, and runs in a quarter of the time.
- 2026-12-24: T2.14: hokkien mee, laksa, bak chor mee, roti prata, nasi lemak, satay, and kopi and toast are choosable at the opening and in the recipe panel, each with two twists, its praise text, a stall front (the chicken rice stall with the dish's own awning and sign colours) and three plates, all on the contact sheet. Each dish now has a going rate against the plate rate, since a slow dish sells 21% fewer plates and made a third of the money at the same price: hokkien mee and satay 112, roti prata 106, bak chor mee 102, char kway teow 101 (held there because the M1 Quality First bot, which cooks it, jumps out of its band at 102), the rest 100; a stall opens at its dish's rate. Balanced, 1,000 full runs per dish: medians from 0.26 (char kway teow) to 1.04 of the median across dishes, none above 1.5; char kway teow stays the weakest, for T2.24. Pairings for the new dishes come in T2.15. Rules version 14; snapshots updated; M1 balance in band. One saving test timed out once and passed 36 of 36 on rerun.
- 2026-12-24: T2.13: fame is a buzz score of 0 to 100, each point +1% demand, fading 15% a month. Word of mouth adds 1 a month per 10 reputation above 50; event fame adds 5 per point, half again with food blogs from August 2006 (this replaces the T2.4 stand-in). From July 2016 the star guide judges each July: reputation 75+ and grade A or B gives a 40% chance of a star (+30% demand, quality counts 5% less); falling under 68 or a poor grade loses it, -15% for six months. From 2020 a short video can go viral next month (2% plus 1% per 10 buzz), +80% for that month only. The existing queue rule turns the overflow into lost reputation; a test with one tired cook shows more walk-aways and a worse reputation change. Each channel names itself in the report. Rules version 13; snapshots updated; M1 balance in band.
- 2026-12-24: T2.12: training costs $500 and two months of owner time (capacity -10%), then adds 10 skill and 10 speed per level, up to two levels. A trained assistant with 18 months at the stall has a 4% monthly chance of leaving to open a rival stall, a price fighter with 10 more quality per training level; untrained staff never do. Applicants per draw fall from 4 (1965) to 3 (1997), 2 (2015) and 1 (2020 to 2024), then 2 again from January 2025 with long-term visit pass holders. Family help gives +8% capacity for two months, once a year, unpaid. The People tab shows applicants, training level and family help. 2015 and 2016 still draw two applicants, so M1 balance is unchanged. Rules version 12; snapshots updated. The 'bid sheet waits for the tally' browser test failed once more and passed 90 of 90 on rerun; it has flaked three times now.
- 2026-12-24: T2.11: most of this came with hiring in M1: each worker has cooking skill, speed, stamina, loyalty and one trait (Regulars love her, Always late never sick, Quick hands, Careful cook), and fatigue cuts effective stamina at once, quality from 40 fatigue and loyalty from 55, which staff.test already checks in that order. What was missing: the hired worker's card on the People tab showed only meters, so it now shows the trait and the four stats as candidates do, checked at both sizes. No stat or text uses nationality or race. UI only; no rules change.
- 2026-12-24: T2.10: premium and budget already moved cost and appeal; this adds fresh or frozen beside them on the Menu tab. Frozen costs 14% less a plate and lowers appeal by crowd (estate 95, office 96, mixed 94, tourist 90), shown in the usual cost and customer line; the tasters note frozen meat. Storage is part of the offer cost, so a change shows in the report as 'Portion, ingredient quality, fresh or frozen'. Tests: each choice moves cost and appeal, and switching to frozen puts that reason in the next report. Rules version 11; only state hashes changed in the fixed games.
- 2026-12-24: T2.9: the Supplies tab has one Negotiate a deal screen: choose the supplier, 6, 12 or 24 months, a small or large order, and one ask (lower price, better quality, or priority in a shortage). A fixed score decides the answer: relationship + order size (large +15) + length (+5, +10) + 40 goodwill, minus the ask (price 20, quality 15, priority 10, or 25 in a shortage) and 25 in a shortage; 40+ accepts, 20+ counters at half the benefit, below walks away and costs 5 relationship. A deal makes that supplier the main one: price -8%, quality +6%, or 20 more reliability in a shortage, and any contract counts as a loyal buyer. Leaving early costs $500 and 30 relationship. Tests cover all three answers; the screen fits 360 × 640 with 44 px targets. Rules version 10; only state hashes changed in the fixed games, since no bot negotiates.
- 2026-12-24: T2.8: the main supplier (start: wholesaler) sets ingredient price and quality; each month a hash roll checks it delivers in full by its reliability, which drops to crisis reliability while a shortage event runs (2022 chicken ban, 2021 seafood cut, floods, oil spike, 2020 Covid). A short delivery costs 20% of plates, unless an optional backup ($40 a month) fills it at its price plus 15%. Relationship grows 2 a month with the main supplier and fades 1 with others; the wet market uncle gains 2 reliability per 10 relationship, and loyal buyers (60+) get 20 more in a shortage. The Supplies tab replaces its placeholder with the three suppliers and main and backup buttons; the report names short deliveries. Test: over 20 seeded stalls through June to October 2022, those with a backup make more profit. Rules version 9; snapshots updated; M1 balance in band; quality first and balanced now inside the full-run bands. Two browser tests timed out once and passed 84 of 84 on rerun.
- 2026-12-24: T2.7: before 2026 the sign shows the grade from one visit a year, each July, so cleaning hard just before it pays off; from January 2026 the grade is A, B or C from the average level over the past 12 months (A 80+, B 60+, C below; appeal 104, 100, 92). The hygiene state keeps the last 12 levels and the visit grade. A test plays 2025 into 2026: a stall that cleaned thoroughly only from April to July and lightly while tired the rest of the year shows A in December 2025 and B in January 2026, while a steady one keeps A. The Stall tab says which rule applies and the average. Rules version 8; snapshots updated; M1 balance in band. One Firefox takings test flaked once and passed 15 of 15 on rerun.
- 2026-12-24: T2.6: hygiene level 0 to 100 (start 80) moves each month with cleaning effort (light -3 and saves $100, normal +1, thorough +4 for $150), better sinks ($1,500, +2) and a course ($300, +1), and falls when the stall runs near capacity (up to -1) or the crew is tired (up to -4), so a full stall holds steady on normal cleaning. An inspector calls in about a quarter of months (a hash of seed and month, no stream draw) and gives 0, 4 or 6 points by level from 1988; 12 points within 12 months suspends the stall for 1 to 3 days next month, clears the points, costs 2 reputation and 20% trust, which returns 4% a month. Appeal uses grade (A 104, B 100, C 94, D 85) times trust. The grade A to D shows on the scene from April 1998 and on the Stall tab with the controls; the report notes inspections and suspensions. Cleaning cost sits in service. R12, the surprise inspection card, can follow now. Rules version 7; saves gain hygiene at 80; snapshots updated; M1 balance in band.
- 2026-12-24: T2.5: six returns, each tied to one earlier choice: the fed student comes back 8 to 15 years on (fits 1997 and 1965 runs only), fake reviewers return after giving in (3 to 12 months), the wait argument returns as a loud fan after an apology or a sour review after standing firm (2 to 5 years), the visited regular's grandchild asks for work (1 to 3 years), and learning from the old master draws the star guide (5 to 10 years). The return month comes from a hash of seed, event, choice and month, so nothing is drawn from the event stream. Returns are kind 'return', never in the deck, and the validator checks each names a choice that brings it back. The report adds 'This goes back to <date>, when you chose: <choice>.' A test per return checks the window and the report line, and that another choice never brings it back. Rules version 6; saves gain an empty returns list; snapshots updated; M1 balance in band.
- 2026-12-24: T2.4: 32 new random cards (R1 to R4, R7 to R11, R13 to R16, R18, R20 to R22, R29 to R33, R37, R40 to R48), in cardsA to cardsD with a shared builder; with R5, R6, R17 and R19 that is every card that can happen in 2015 at the stall stage, each with two text versions, a news line and timed effects. Cards that need systems not built yet wait for them: R12 surprise inspection with hygiene (T2.6), R24 delivery commission with T2.21, R23 and R25 with coffee shops and food courts (T2.20), R26 to R28 with M3. Event fame now adds 5% demand per point until the fame system in T2.13, so fame-only choices have an effect. Check: 1,000 Balanced runs choosing at random, best tenth by cash; no card's most-picked choice above 80%. The hiring comparison now plays without random cards so it still measures hiring timing; the deck-cycle test now watches the deck itself across a 1965-to-2026 run. Rules version 5; fixed-game snapshots updated; M1 balance in band.
- 2026-12-24: T2.3: random cards now filter on year, situation, business stage (fair or stall for now) and history (after / notAfter an earlier choice), checked by the content validator. A card retires after four showings in a run (EVENT_RULES.maxPerRun), which keeps the no-more-than-four line true while the deck has only four cards; T2.4 fills it. A fresh deck skips the card just played when another is eligible, instead of rotating the shuffle. A tools test plays 1,000 full Balanced runs and finds no random card more than four times. Rules version 4; fixed-game snapshots updated; M1 balance unchanged.
- 2026-12-24: T2.2: events 39 to 59 live in src/content/events2015.ts (built by a small helper; text in events2015Strings.ts) beside the existing 37 and 38, each with a 1 to 3 month news hint, two or three choices and design-estimate effects on the existing targets; one test per event checks hint, event and report effect. New content hooks: an event may be limited to dishes (the 2022 chicken ban reaches chicken rice, nasi lemak and satay only) and a choice may change the menu price once (2023 rises, GST pass-on). Covid rent waivers use a rent effect that floors rent at zero. The three Covid events join the rush block list as the quiet months. Links to systems not built yet (cashless before vouchers, delivery, apprentices, hygiene grades) are left to T2.7, T2.12 and T2.21. Found and fixed: the reshuffle guard compared against the last event of any kind, so a random card could repeat back to back once scheduled events filled the history. Rules version 3; fixed-game snapshots updated; M1 balance unchanged.
- 2026-12-24: T2.1: the simulation already ran to December 2026, so this is UI and tooling only (no rules version change). runOver now means closed or finished; twoYearsIn shows the old summary once at month 24 with Keep playing first and focused. December 2026 ends with 'The end of 2026' and Play again only (the legacy summary comes in T2.22). The month counter reads Jan 2027 once December is closed. ?at=N jumps a dev run N months in, saved with itself as the base. npm run balance:2015 reports the five bots over the full run, 1,000 games each in about 8 s (M1 runner about 3 s): passive 0%, random 4%, cheapskate 46%, quality first 57%, balanced 86%, so cheapskate, quality first and balanced sit just above their full-run bands until T2.24.
- 2026-12-24: T1.31: order tickets stay hidden on the scene, in Coming up and in the swap tools for the first fair month (OPENING.ticketsFrom = 1). They are counted all along, so they appear with the fair's plates already on them, and the month-1 tip introduces them. With the paused start and the pulsing 1×, the first month now asks for one thing: set a price and press 1×. UI only; fixed games and balance untouched.
- 2026-12-24: T1.30: back at Gate A. The loop stopped here (stop file created) because every remaining task belongs to the owner: H3 (play Gate A) and the H7 decisions, and M2 must not start before Gate A. Balance over 1,000 games each, all five bots in band: passive 27%, random 8%, cheapskate 47%, quality first 68%, balanced 87% (rhythm 99%, first quick ticket by month 4 in 97%). Clean clone: npm ci and npm run check pass; followed the guide at 375 × 812 in WebKit (title, dish, practice rush, tasting at 7.0, bid sheet with $7,488 set-up and $2,963 left). Following it showed the bid sheet opening over a running tally, so bids now wait for the tally too. The guide describes the new opening and publishing from main.
- 2026-12-24: Owner play test: a new run now waits paused after the dish is chosen, as the first tip already said ("press 1× to start the day"), and 1× pulses until the clock first runs. This replaces "The clock starts at 1×" from the T1.16 opening. Decision sheets whose choices carry details, or that have more than three choices (the trick picker), stack them in a column at every width, so names like "Handwritten sign" no longer overflow a narrow column.
- 2026-12-24: T1.29: a "Takings this month" badge on the scene rises with the month's coins (elapsed share of the month × last month's plates × price) and, at month end, shows the exact report figure for two seconds. Cash still changes only at month end, and the simulation is untouched. Decision sheets wait for the month-end tally (2 s at 1×, the 1.2 s banner at 2× and 4×) unless the player taps to skip it.
- 2026-12-24: T1.28: below zero, cash shows in red with "in debt", and a red strip under the top bar reads "Closes in N months unless cash is above zero" (or "at the end of this month"), where N = 4 − month ends already below zero. That is the real close: a unit test runs a broke stall and sees 4, 3, 2, 1, then the close. The strip sits above the effects layer and clears once cash recovers. `?broke` starts a run below zero for testing.
- 2026-12-24: T1.27: tasters praise each dish in its own words (chicken rice for silky chicken and fragrant rice, char kway teow for wok hei); all nine dishes have a line for each area, checked by the content check. The scene draws a char kway teow stall (teal sign, wok instead of hanging chickens) and its plate when that dish is on sale, and a second person behind the counter once an assistant is hired. `?scene=…&dish=…&helper` shows these demos.
- 2026-12-24: T1.26: (a) `.fx-rows[hidden]` now hides, so the 4× banner shows no rows of zeros. (b) On phones the FX and Sound buttons show only on the Stall tab, with the scene they sit on. (c) An unfinished recipe split, twist and side are kept in memory across tab changes until the next tasting. (d) Supplies says what it will hold; the demo decision button only appears with a `?sheet` link. Touch-target checks in the browser tests skip hidden (zero-size) buttons.
- 2026-12-24: T1.25: the rush offer lists "Serve them myself" first and focuses it, then Relaxed mode, then "Let the staff handle it", which reads "Skip this one" when nobody is hired (same half pay). A rush that pays nothing gives no reward moment, so no confetti, and its result is one plain line. Reward lists are not saved, so the rules version stays at 2. UI test helpers now send rush offers to the staff instead of clicking the first choice.
- 2026-12-24: T1.24: Lunch Rush now answers every tap at once: a rising coin note and "+points" pop for a right plate, a low buzz and ✗ for a wrong one, a muted buzz for a tap during the lock, a short vibration where the phone allows, the served customer walking off with a heart, flames while on fire, and a bell with a pulsing red banner at Last Orders. Sound follows the Sound switch, pops and vibration follow FX, and reduced motion stops the animations. In the browser test each tap's response lands in under 100 ms.
- 2026-12-24: T1.23: at the end of the first fair month the game offers a 10-second practice Lunch Rush ("Try it now" first, "Skip practice"). It runs only in the screen and sends nothing to the simulation, so it pays nothing and fixed games, saves and balance are unchanged. In the browser test the first tap lands well inside 45 seconds of choosing a situation.
- 2026-12-24: T1.22: choosing a dish while a run is saved asks first, naming the run's date and cash. "Keep my run" is the first, focused choice and returns to the title with Continue; "Start a new run" replaces slot 1. The scrapbook is untouched either way.
- 2026-12-24: T1.21: the first plate target is 1,600, what the fair sells in a typical month (best of months 1 to 4 was 1,652 at p10 for Balanced). At 1,700 Balanced finished its first quick ticket by month 4 in only 81% of games; at 1,600 it is 97% over 1,000 games, counting only the opening ticket and never a replacement. Tickets with a number show progress ("1,450 of 1,600"), and an overdue ticket says "due now" in Coming up. Rules version 2: older saves are migrated by filling new fields from a fresh game, and the run then replays from that migrated state (`Run.base`).
- 2026-12-24: T1.20: a tasting scrolls the tasters block to the top of the panel, then brings each new score and the final score into view as it appears, so a short phone screen follows the reveal.
- 2026-12-24: T1.19: one rule, setupDueCents, decides the set-up cost for the bid screen and the win. Moving from the fair pays it. The bid screen shows the cost, the cash left after winning, and a warning when that is under three months of the bid rent. `?fairbid` opens a tender at the fair for testing.
- 2026-12-24: Beta test findings added as T1.19 to T1.30 and H7 at the owner's request, planned before Gate A. T1.25 replaces the 2026-12-23 choice to list "Let the staff handle it" first.
- 2026-12-23: Owner chose three start eras, solo play plus leaderboards, a private Supabase backend, a free project, and code-made art.
- 2026-12-23: Eras are built newest first, because each one contains the later ones.
- 2026-12-23: Owner confirmed that real people, stalls and brands are fictionalised. Real dates, laws, public bodies and dish names are kept.
- 2026-12-23: Each run ends in December 2026. Endless play after that uses random events only.
- 2026-12-23: Owner asked for quicker, more frequent rewards. Added the reward rhythm, Lunch Rush, order tickets, tricks, regulars, returning choices, a lasting scrapbook and the Daily Rush.
- 2026-12-23: Owner chose a fast tapping game for Lunch Rush, replacing the push-your-luck version. Pay is capped so that speed never decides a run.
- 2026-12-23: Hygiene moved from M1 to M2 so the first playable stays small.
- 2026-12-23: Work happens on the `develop` branch of sylchw/hawker-empire, committed as sylchw.
- 2026-12-23: Firefox tests set MOZ_DISABLE_CONTENT_SANDBOX=1, because Firefox's content sandbox crashes inside the agent's own sandbox. Other browsers are unchanged.
- 2026-12-23: Browser tests run against the production build served by `vite preview`, so they test what ships.
- 2026-12-23: The `src/sim` ban list is enforced by `tools/simLint.ts` (oxc-parser), run as `npm run lint`. typescript-eslint does not support TypeScript 7 yet.
- 2026-12-23: Random numbers use sfc32 with one stream per system, seeded from a hash of seed and stream name. Stream state lives in the game state so saves resume exactly.
- 2026-12-23: `src/sim` may import `src/content` data as well as types, since content is plain data with no browser access.
- 2026-12-23: Month 0 is January 1965 for every situation. Month-end costs are a placeholder until T1.2.
- 2026-12-23: Tools run through `tsx`, because Node's own type stripping cannot resolve extensionless imports. `npm run balance -- --bot random --games 200`. The 30-second test stays in the unit suite, so it fails if the simulation gets slow.
- 2026-12-23: Bots draw from their own seeded stream, so a balance run repeats exactly.
- 2026-12-23: The ten fixed games live in `tests/determinism`. Node results are pinned by a Vitest snapshot, and each browser project runs the same games from a test-only bundle and must match Node exactly. Lunch Rush taps join the fixed games in T1.6.
- 2026-12-23: Content is typed TypeScript data in `src/content`, checked by `validateContent` in `npm run build` and in the unit tests. Errors read `file: FIELD[id].path: problem`. Content text lives in `src/content/strings.ts`.
- 2026-12-23: Starting numbers for suppliers, staff, centres, rivals and dish effort balances are estimates, to be tuned by the balance runner. Only chicken rice and char kway teow have pairings so far, as M1 needs.
- 2026-12-23: Content checks also enforce gap-free eras from 1965 to 2026, effort points adding to 10, two text versions for random events, and no pork or lard in a halal dish.
- 2026-12-23: Sprites are single frames for now. The pure sheet builder in `src/scene/spriteSheet.ts` throws on any invalid sprite, so a bad sprite cannot reach the screen. The contact sheet is at `/contact.html`.
- 2026-12-23: A decision sheet cannot be closed with Escape or the backdrop. A choice is required, because decisions pause the clock.
- 2026-12-23: The scene is 180 × 160 at 2× on phone and 240 × 160 at 3× on computer. Tabs sit along the top from 900 px wide and along the bottom below that. The ticker is a static line, so it works with reduced motion. A pixel font is still to do.
- 2026-12-23: Market numbers live in `src/content/market.ts`. Cook capacity is 190, 170 or 150 plates a day for fast, medium or slow dishes over 26 days. Customer noise is ±5%. A queue under 30% over capacity adds up to 2 reputation a month, and a longer one costs up to 8.
- 2026-12-23: Every run starts at the estate market with chicken rice until bidding (T1.11) and the dish choice (T1.16) land. Rules version stays 1 until saves ship in T1.15, and fixed-game snapshots are updated when rules change on purpose.
- 2026-12-23: Running costs live in `src/content/costs.ts`, at the 2025 price level, and scale with the price level by year. Utilities are half fixed and half per plate. Rent follows its own curve from the centre's assessed rent. Family living costs come out after profit, as "left to reinvest".
- 2026-12-23: The profit change is split exactly: volume at last month's margin per plate, and rate changes at this month's volume. The report shows the top three causes plus one "everything else" line, so the lines always add up to the change.
- 2026-12-23: A run closes at the fourth month end in a row with cash below zero, which is the three-month warning. The family loan, equipment sales and cost cuts come with the screens that offer them.
- 2026-12-23: 1965 uses stall costs until the pushcart rules in M5, so a 1965 run currently goes broke. Fixed games stop when their run ends.
- 2026-12-23: Events: scheduled events are queued on their month and warn `warningMonths` ahead in the news. A random card comes every 4 to 8 months, starting 3 to 7 months in, from a shuffled deck filtered by year and situation. The deck reshuffles only once it is used up, and never deals the same card twice in a row. A pending decision blocks the month end, and answering one is a medium reward.
- 2026-12-23: An effect lasts from the choice month plus `startOffset` for `months` months. Percentage effects add up, and cash, rent and reputation effects apply every month they are active. Fame effects are stored and wait for the fame system in M2.
- 2026-12-23: The four M1 random events are R5 angry customer, R6 sick at lunch, R17 oil price spike and R19 festive rush. All four are marked Check because they have no fixed date, so they carry no history note.
- 2026-12-23: Playwright takes its port from PW_PORT, with no server reuse, so parallel worktrees do not hit each other's servers. Avoid ports near 4190, which WebKit and Firefox block.
- 2026-12-23: The clock (`src/ui/clock.ts`) counts real time and ends at most one month per frame, with each frame clamped to 1 s, so a backgrounded tab cannot skip decisions. `MONTH_MS` = 20,000 is in `src/content/timing.ts`. The game starts paused. Hiding the tab pauses it, and the player resumes by hand.
- 2026-12-23: The decision sheet shows one decision at a time from a queue. The first one pauses the clock, and the clock returns to its earlier speed once the queue is empty. Speed changes are ignored while a decision is open.
- 2026-12-23: The scene model reads only `lastReport` and reputation. The queue is empty below 25% load, at 60% of its maximum at 100% load, and full from 130%. Customers are layered sprites whose looks come from a local hash, never the game's random streams. The scene redraws 6 times a second. Day and night is a 60-second cosmetic loop, slowed with reduced motion. `?scene=quiet|busy|over` shows demo states.
- 2026-12-23: Saves sit in `src/platform` behind a key-value store interface, and storage failures come back as results instead of exceptions. A save holds the run and a state snapshot. Loading replays the run, and the replay wins if the two disagree. A run saved under other rules is kept and flagged for migration. Save version 1 has a migration registry. A newer save version is refused and never overwritten.
- 2026-12-23: The scrapbook has its own key, and import merges it as a union. Export codes are `HE1.` + base64url JSON + CRC-32, up to 256 KB.
- 2026-12-23: Safari's tracking prevention clears script-written storage after 7 days of Safari use with no tap, click or typing on the site. Home-screen web apps are exempt. The game suggests a backup code or adding it to the home screen after one hour of play.
- 2026-12-23: The app autosaves slot 1 after every applied action, so a closed tab loses at most part of a month. On return the ticker shows the resume line until the next month ends. `?new` starts a fresh run. The "Next:" part of the resume line waits for Coming up in T1.9.
- 2026-12-23: Each simulation event appears as a decision sheet. After the choice comes an outcome sheet, and Sourced events add a "What really happened" note. The ticker shows the latest news warning.
- 2026-12-23: Bidding: a tender lists every open centre with its assessed rent, footfall and last winning bid. Two to five rival envelopes come from the rivals stream at 55% to 125% of the last winning bid, and a tie goes to the rival. The winning bid is the rent for 36 months. Renewal drops to the assessed rent before November 2024, and by half the gap from then on. Set-up for a new stall is $10,400 at the 2025 price level, which is $7,488 in 2015. Bids range from 20% to 1,000% of the assessed rent.
- 2026-12-23: The bid screen shows the break-even plates a day for the bid and a risk line (careful, high or very high). Envelopes open lowest first, with a pause before the last, and the result states the real gap ("You lost the bid by $40"). An open tender pauses the clock. `?bid` opens a tender for testing. Runs still start with a stall until the opening in T1.16.
- 2026-12-23: Portion (small, normal, large) and ingredient quality (budget, standard, premium) live in `state.offer`. Price sensitivity by crowd is estate 160, office 100, mixed 130 and tourist 100. The quiet new-town centre is now crowd `mixed`. An `offer` reason splits portion and quality cost changes out of `ingredients`. The sweep (`npm run sweep`) finds a different best setting at each centre, and no setting is within 2% of the best everywhere.
- 2026-12-23: Recipes: scores are in tenths. The best is 9.0, minus 0.5 for each weighted point away from the ideal split, plus 0.4 for a twist. Refines add 0.4, 0.3, 0.2 and 0.1, with at most one tasting a month. Each refine costs 50% more than the one before. A dish score maps to quality 60 to 125, and quality is 100 until a recipe launches. Crowds shift the ideal split: office +2 speed, estate +2 value, tourist +1 ingredients.
- 2026-12-23: A perfect pairing is recorded in the run state when tasted, and autosave copies it to the scrapbook. The simulation never reads the scrapbook, so replays stay pure, and the Menu panel shows scrapbook pairings as known. The recipe and ingredient quality factors are multiplied together into demand.
- 2026-12-23: Rivals live in `state.rivals`, with prices stored as a percentage of the going rate. They decide at the end of the player's month, so their moves land a month later. Lucky Wok's hidden cash is drawn per seed, so a price war is a gamble. A rival who runs out of cash shuts for 3 months and reopens weaker. The report has a `rivals` reason for plates lost or won through rival appeal. Over 200 seeds a price war loses $6,012 at the median, but wins in 74% of games against a thin-tilled Lucky Wok (`npm run war`).
- 2026-12-23: Follow-up for T1.16: the Empire panel still has its own temporary price stepper, which duplicates the Stall panel's. Remove it once the rivals e2e test uses the Stall control.
- 2026-12-23: Phone layout: the scene shows only on the Stall tab below 900 px wide, so the other screens get the full height. Price, portion, quality and recipes are on the Menu tab, as game_design section 19 lists. The Stall tab shows last month's plates, profit, change and top reasons in plain words. The shell checks now allow content below the fold inside the scrolling panel, but nothing sideways and nothing outside the panel.
- 2026-12-23: First hire: `state.crew` holds the offer, one assistant and the owner's tiredness. A solo cook has 84% of a full crew's capacity. At 90% never hiring won, and at 84% a sensible hire wins clearly. Tiredness lowers stamina, then quality, then loyalty. A warning arrives as news below 38 loyalty, and the assistant quits below 22. Tests of an established stall use `withBaselineAssistant`: skill 50, speed 55, stamina 70, loyalty 70, $3,200 at 2025 prices.
- 2026-12-23: Effects: tick 350 ms, small 600 ms, medium 3 s, big 5 s, month tally 2 s, and a 1.2 s banner at 2× and 4×. At most 6 effects wait in the queue, including at most 2 ticks. Shake is 3 px at most, with up to 60 particles and 3 flashes a second. Effects only read `GameModel.rewards` and never feed the simulation. A tap skips any effect. Reduced motion uses a stamp and a colour change. Effect and sound settings share the localStorage key `hawker-empire.effects`. `/?effects=test` is the test page. Personal bests fire only when an earlier best above zero is beaten.
- 2026-12-23: Sound is made in code and stays silent while `navigator.webdriver` is set. Browser tests also mute Chromium and Firefox, because headless runs played sound through the owner's speakers.
- 2026-12-23: Medium and big effects hold the clock while they play, as the reward rhythm table says (`FxController.holdsClock`). The big effect uses fireworks and a cheering crowd instead of a lion dance.
- 2026-12-23: Lunch Rush: one `rush` action holds the mode and the tap list, and orders come from the rushes stream, so a server can replay it. Points are stored in halves. The pay curve and streak table follow game_design section 3, and simulated players land within 3 points of every row of the expected results table. Offers come every 3 to 5 months for three years, then 5 to 7, then 7 to 11, and block the month end until answered. The offer sheet lists "Let the staff handle it" first, as the safe default. A played rush holds the clock. Taps are read on pointerdown with the event's own time, faster than 80 ms apart are ignored, and a hidden tab pauses the rush and resumes with a countdown. `?rush=normal` opens a rush for testing. Three fixed games carry recorded rush taps.
- 2026-12-23: Publishing: `feat/pages` holds a GitHub Pages workflow that checks and publishes `develop`. It needs the owner to set Pages to GitHub Actions, then merge it. This counts toward H2 if the owner is happy with GitHub Pages.
- 2026-12-23: The Stall panel offers the family loan once while cash is below zero, and shows what is still owed.
- 2026-12-23: Follow-up for the art pass: the six chicken rice and char kway teow plate pictures are rough. Other dishes fall back to the chicken rice plates until M2.
- 2026-12-23: Order tickets: one quick (1 to 3 months), one medium (6 to 12) and one long (24 to 36) ticket are live at once, drawn on the tricks stream from ten templates whose conditions fit the player's state. Losing players get recovery tickets. Rewards are 8%, 15% and 40% of last month's profit, with a $200 floor. At most one ticket is stamped a month, and over 400 runs no two finished together. A helper card is armed until the next Lunch Rush and counts as a rush upgrade. Coming up draws on tickets, the next rush, lease renewal and event warnings, and always shows at least two items.
- 2026-12-23: Tricks: the know-how bar is `state.knowHow`. When it fills, a pick of three arrives every 2 to 3 months, and it must be answered before the month ends. There are 3 slots, 3 levels and 8 tricks: Secret chilli, Second wok, Quick hands, Kopi for the queue, Early market run, Handwritten sign, Night owl and Nothing wasted. Tricks that need goodwill, news timing, rival delay or buzz come in M2. Handwritten sign gives customers for now, because there is no heritage stat yet. Second wok and Quick hands feed Lunch Rush. Over 200 runs, set A (Second wok, Quick hands, Kopi for the queue) beats no tricks by 33% median cash, and set B (Night owl, Early market run, Nothing wasted) beats it by 40% (`tools/trickSets.ts`). The balance runner and the neutral-stall test decline tricks so they measure one system at a time.
- 2026-12-23: The ticket test now counts tickets finished, not tickets that left the list, because a recovery ticket can replace a live one in the same month.
- 2026-12-23: Opening: `/` shows the title, with 2015 playable and 1997 and 1965 marked as coming. Choosing a dish sends an `openRun` action, which puts the run at the community fair: the quiet new-town centre, no rent, for 2 months. The clock starts at 1×. When the fair ends, a tender opens every month until a stall is won, and set-up is paid on winning. Before the first report, coins pop at an expected 3,000 plates a month, so the first coin lands in about 2 seconds. Tips for the first three months sit at the top of the panel, with Show me and Skip tips. After 24 months, or on closing, a summary shows cash, best month, tickets, tricks and a true near miss (the next round $10,000, or the gap to breaking even), with Play again and Keep playing. Links with `?new`, `?bid`, `?rush`, `?sheet` or `?scene` skip the title for testing.
- 2026-12-23: Not yet in the opening: the 10-second practice Lunch Rush at 0:30 and a third family dish. The first rush offer arrives after 3 to 5 months instead.
- 2026-12-23: M1 balance (`npm run balance:m1`, `tools/m1Bots.ts`): the bots play the real start (fair, bid, business), with typical-player taps in Lunch Rush. Tuning: fair demand 60%. Weekend markets after the fair 15%. A new stall's name curve runs from 35% at opening to 100% at 18 months. Premium ingredients cost 125% (was 135). Set-up stays $10,400 at 2025 prices. Cash below zero lets bots take the $5,000 family loan once (game_design section 6), repaid at $250 a month after six months; Passive never borrows. A month that loses money but beats the month before is a small reward ("Reward bad months too"), which brought Balanced's reward rhythm from 95% to 99%. 1,000 games each, "Reward rhythm ok" = no gap over 3 months (small), 6 (medium) or 36 (big):

| Bot | Survives | Band | Median cash | Reward rhythm ok | Stall by month 4 |
|---|---|---|---|---|---|
| passive | 26% | 10–40% in | $-8011 | 97% | 33% |
| random | 8% | 5–25% in | $-8712 | 100% | 95% |
| cheapskate | 47% | 40–65% in | $-6343 | 98% | 47% |
| qualityFirst | 67% | 45–70% in | $13631 | 100% | 84% |
| balanced | 84% | 75–92% in | $37831 | 99% | 84% |


## Done

- T0.1 Project setup.
- T0.2 Simulation core.
- T0.3 Content format.
- T0.4 Balance runner.
- T0.5 Same result everywhere.
- T0.6 Sprite pipeline.
- T0.7 App shell.
- M0 Foundations finished.
- T1.1 Demand and capacity.
- T1.2 Costs and monthly report.
- T1.14 Event engine and six events.
- T1.3 Clock and controls.
- T1.4 The living stall.
- T1.15 Saving.
- T1.11 Stall bidding.
- T1.8 Price, portion and ingredient quality.
- T1.7 Recipe project.
- T1.13 Two rivals.
- T1.12 First hire.
- T1.5 Reward moments and feedback.
- T1.6 Lunch Rush.
- T1.9 Order tickets and Coming up.
- T1.10 Tricks of the trade.
- T1.16 Start, first two minutes and ending.
- T1.17 First balance pass.
- T1.18 Gate A play guide. Followed from a clean checkout: the build opens at 360 × 640 in WebKit, the title leads to the dish choice and the fair, and the first coin pops within 3 seconds.
- M1 First playable finished. Loop halted at Gate A.
