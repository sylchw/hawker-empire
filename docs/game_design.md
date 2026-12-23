# Game design

Numbers marked *est.* are design estimates to be tuned with the balance runner. Numbers marked *real* come from the sources in `events.md`.

## 1. The player's experience

You see a pixel stall from the front. Customers walk up, queue, eat or leave. Months tick by. Every so often the clock stops for a decision: a supplier wants more money, a blogger is in the queue, a letter has arrived about your rent.

- **One month** takes about 20 seconds at normal speed, with 2× and 4× options. All decisions pause the clock.
- **Five minutes on a phone** should cover about 8 months, several small wins, and at least one Lunch Rush or dish score.
- **Coming back** after a break shows one line on where things stand and what is about to happen.
- **Full run length** *est.*: 2015 about 2 hours, 1997 about 4 hours, 1965 about 7 hours.

### Loops

| Loop | Rhythm | What the player does |
|---|---|---|
| Serve | Constant | Watch plates sell, the queue grow and small goals tick over |
| Lunch Rush | Every 3 to 5 months at first | Tap fast to serve the crowd for bonus tips, in 20 seconds |
| Run the stall | Monthly | Read the report, then adjust price, quality, supplies and staff |
| Create a dish | Every 4 to 8 months | Develop or refine a recipe, launch it, learn from the reaction |
| Build the business | Every 1 to 3 years | Take on a new stall, a new type of site, a kitchen, a city or a successor |

## 2. Reward rhythm

The player should always be close to getting something. Goals overlap and finish at different times, so there is never a flat stretch. One month is 20 seconds at normal speed.

| Size | Examples | Usual gap | Longest gap allowed | Clock |
|---|---|---|---|---|
| Tick | A plate sold, a happy customer, the know-how bar moving | 1 to 2 seconds | None while the stall is open | Runs |
| Small | Quick ticket done, a regular greeted, a personal best | 1 to 2 months | 3 months | Runs |
| Medium | Lunch Rush, dish score, new trick, event result | 2 to 3 months | 6 months in the first two years, then 8 | Pauses |
| Big | New site, star, handover, long ticket done | 1 to 2 years | 36 months | Pauses |

A larger reward also counts as the smaller sizes. Aim for about 25 rewards and events in every five minutes of running clock.

- **Overlap.** Never let every goal finish together. A Lunch Rush or new trick waits a month if something bigger is happening.
- **Show what is next.** A "Coming up" line always lists the next two or three things and the months left, such as "Laksa tasting 1, rent renewal 3".
- **Reward bad months too.** Goals adapt. A struggling player gets "Get back above zero", not "Open a third stall".
- **Real near misses only.** "You lost the bid by $40" appears when it is true. Never invent one.
- **Rare means special.** Big effects stay rare. `art_guide.md` describes the four levels.
- **No traps.** No streaks that punish a missed day, energy timers, loot boxes, nagging notifications or paying to skip.

### The first two minutes

| Time | What happens |
|---|---|
| 0:00 | Tap a situation. No forms and no story screens |
| 0:05 | Choose one of three family dishes |
| 0:15 | First customers, first coins |
| 0:30 | A 10-second practice Lunch Rush |
| 1:15 | Three tasters give the first dish score |
| 1:45 | The first order tickets slide in, then the first big choice |

In 1997 and 2015 this happens at a weekend community fair, before the player has a stall. The big choice is the bid. In 1965 it is the first evening with the cart, and the big choice is where to sell.

## 3. Lunch Rush

Twenty seconds of fast tapping, and the only part of the game that tests quick hands. The month clock is paused throughout.

1. After a 3-2-1 countdown, the crowd arrives. Three large plates sit at the bottom of the screen.
2. The customer at the front shows a picture of what they want. **Tap the matching plate.** They are served at once and the next steps up. The next two orders are already visible, so quick players can look ahead.
3. Every right tap earns points and builds a **streak**.
4. A wrong plate resets the streak and locks the plates for 0.4 seconds. The customer stays. Nothing else is lost, so a rush can never hurt the business.
5. One customer in eight has a **big order**: tap the same plate three times.
6. The last five seconds are **Last Orders**, when points double.

| Streak, in customers | 0–4 | 5–9 | 10–19 | 20 or more |
|---|---|---|---|---|
| Points per tap | 1 | 1.5 | 2 | 3, and the stall is **on fire** |

Sixty points earn two stars and 110 earn three. A **Perfect Rush** is 20 or more customers with no wrong plate. It adds 10% to the pay, and a stamp.

### Pay *est.*

Usual pay is 10% of a normal month's profit, plus 2.5 percentage points for each rush upgrade. Points turn into pay along this table, with straight lines between. Pay stops rising at 250 points, so speed is rewarded but never decides a run.

| Points | 0 | 20 | 40 | 75 | 110 | 170 | 250 or more |
|---|---|---|---|---|---|---|---|
| Share of usual pay | 0% | 50% | 70% | 100% | 125% | 155% | 175% |

The business decides how well prepared the player is:

| Built in the business | What it does in the rush |
|---|---|
| A fast recipe | 3 more seconds |
| Second wok trick | The first wrong plate keeps the streak |
| Trained helper | Serves every tenth customer |
| Quick hands trick | A wrong plate locks for 0.1 seconds, not 0.4 |

### Expected results

These players were simulated during planning. Keep the proportions when tuning.

| Player | Time per customer | Wrong plates | Repeat tap | Customers served | Catches fire | Share of usual pay |
|---|---|---|---|---|---|---|
| Beginner | 1.0 s | 10% | 0.26 s | 16 | 2% | 63% |
| Slower | 0.8 s | 7% | 0.23 s | 21 | 28% | 79% |
| Typical | 0.6 s | 5% | 0.19 s | 28 | 54% | 102% |
| Quick | 0.45 s | 4% | 0.15 s | 38 | 78% | 127% |
| Expert | 0.35 s | 2% | 0.13 s | 50 | 97% | 158% |
| Typical, all four upgrades | 0.6 s | 5% | 0.19 s | 36 | 79% | 124% |

In the simulation, time per customer varies by 25% and repeat taps by 15%. The typical speed is an estimate. [A study of 1,466 adults](https://www.frontiersin.org/articles/10.3389/fnhum.2015.00193/full) measured about 0.55 seconds for a simpler two-button choice. Measure real play at Gate A and adjust.

### Plates

With one dish, the plates are its three versions. With more, they mix what the stall sells. A plate always keeps the same position, so thumbs learn it. The three pictures must differ in shape as well as colour.

| Dish | Three versions |
|---|---|
| Chicken rice | Steamed, roasted drumstick, extra chilli |
| Hokkien mee | Plain, extra prawns, extra sambal |
| Laksa | Cockles, prawns, half an egg |
| Char kway teow | Cockles, egg, Chinese sausage |
| Bak chor mee | Dry, soup, extra meatballs |
| Roti prata | Plain, egg, murtabak |
| Nasi lemak | Chicken wing, otah, fried egg |
| Satay | Five sticks, ten sticks, extra sauce |
| Kopi and toast | Kopi, teh, toast |

### Rules

- **Relaxed mode:** 30 seconds, two plates, no lock, and one tap for big orders. It pays up to the usual amount. Offer it before the first rush and in settings.
- **Skipping:** "Let the staff handle it" pays half the usual amount. It is offered every time and can be made automatic. From stage 4 it is automatic everywhere except the original stall.
- **How often:** every 3 to 5 months for the first three years, 5 to 7 until year ten, then 7 to 11.
- **Variety:** different scenes, such as office lunch, night market, festival eve or a coach party. From M2, special customers join in: the Fussy Uncle changes his mind once, the Tourist is happy with any plate, and the Food Writer is worth five taps.
- **Never** during an outbreak or food poisoning event.

### Daily Rush

One rush a day from the title screen, the same for everyone. It takes about a minute in all and does not need a run in progress. Each day changes the menu or the crowd, for example "kopi orders only" or "twice as many big orders". Today's rush counts once. Earlier days can be replayed for practice.

The result can be copied as text to share, for example: `Hawker Empire Daily Rush 41 ⭐⭐⭐ 38 served, best streak 24 🔥`

Once leaderboards are live, it also shows how the player compares, such as "Better than 72% of today's hawkers". Relaxed mode is not compared. It counts days played, never a streak of days to lose.

## 4. Order tickets

Three goals are always clipped above the stall, like a hawker's order chits.

| Ticket | Takes | Example | Reward |
|---|---|---|---|
| Quick | 1 to 3 months | Sell 4,200 plates in a month | Cash and know-how |
| Medium | 6 to 12 months | Outsell the Price Fighter two months running | A helper card |
| Long | 2 to 3 years | Hold a top hygiene grade for a year | A visible addition to the stall and a scrapbook stamp |

- A finished ticket is stamped, pays out by itself, and is replaced the next month.
- Tickets are built from the player's own numbers, so they are always possible and never automatic. They do not expire. One can be swapped free each year.
- **Helper cards** are played just before a Lunch Rush. "Kopi break" adds three seconds. "Auntie steps in" serves the first five customers, so the streak starts at five. Hold up to three.
- Ten templates for M1, thirty by version 1.0.

## 5. Tricks of the trade

Every plate sold and every dish launched fills a **know-how** bar. When it is full, the player picks one of three tricks. This replaces a fixed unlock tree, so every run plays differently.

- Hold three tricks at first and one more for each new stage, up to seven. Each has three levels. When the slots are full, upgrade or swap.
- The bar fills about every five months at first, slowing to about every 14.
- **Tricks should combine.** A good set changes how the player runs the stall, not just the numbers.
- **A new generation starts fresh.** A successor keeps two of the founder's tricks and builds the rest. This keeps the long 1965 game feeling new.

| Trick *est.* | Effect | Combines with |
|---|---|---|
| Secret chilli | One dish gains 8% appeal | Old regulars |
| Second wok | The first wrong plate in a rush keeps the streak, capacity +10% | Quick hands |
| Quick hands | Shorter lock after a wrong plate, speed +10%, quality −3% | Office crowds |
| Old regulars | Price rises cost half the goodwill | Secret chilli |
| Kopi for the queue | Queue can reach 50% over capacity before people leave | Going viral |
| Early market run | Ingredients −5%, staff tire faster | Auntie's network |
| Auntie's network | News hints arrive a month earlier | Early market run |
| Handwritten sign | Heritage +10, more tourists | Star guide |
| Night owl | 12% more customers, staff tire faster | Football nights |
| Nothing wasted | Ingredients −10% in quiet months | Seasonal dishes |
| Good neighbour | Rivals react a month later | Hawkers' association |
| Steady flame | A Perfect Rush adds a month of buzz | Second wok |

The first eight are for M1. Version 1.0 needs twenty-four.

## 6. Starting situations

| | 1965 Pushcart | 1997 The Bid | 2015 Going Viral |
|---|---|---|---|
| Who you are | A young street hawker with a family recipe | A retrenched worker with savings | An office worker leaving a desk job |
| Starts | January 1965 | January 1997 | January 2015 |
| Cash | $300 *est.* | $10,000 | $10,000, plus an optional $5,000 family loan |
| You begin with | A cart, no licence, one dish | No stall. You must bid for one | No stall. Bids and costs are higher |
| First goal | Get a licence and a safe pitch | Win a stall without overpaying | Break even before savings run out |
| Special systems | Raids, licences, resettlement, three generations | Crises back to back, one handover | Fame, delivery apps, high rents |
| Difficulty | Long and gentle, then demanding | Standard | Hard start, short game |
| Ends | December 2026 | December 2026 | December 2026 |

After the ending, the player may keep going with random events only.

## 7. Money

### Baseline stall

One established stall, one month, about 4,000 plates (154 a day over 26 days). This is the anchor for all balancing.

| | 1965 cart | 1997 stall | 2015 stall | 2025 stall |
|---|---|---|---|---|
| Price level (2025 = 100) *est.* | 10 | 50 | 72 | 100 |
| Average plate *est.* | $0.50 | $2.50 | $3.60 | $5.00 |
| Plates | 1,600 | 4,000 | 4,000 | 4,000 |
| Revenue | $800 | $10,000 | $14,400 | $20,000 |
| Ingredients | $358 | $4,480 | $6,451 | $8,960 |
| Staff | $0 | $1,600 | $2,304 | $3,200 |
| Utilities | $45 | $560 | $806 | $1,120 |
| Rent | $0 | $900 *est.* | $1,250 *real* | $1,450 *real* |
| Service and cleaning | $0 | $360 | $518 | $720 *real* |
| Other | $25 | $275 | $396 | $550 |
| **Profit** | **$372** | **$1,825** | **$2,675** | **$4,000** |
| Family living costs *est.* | $250 | $1,250 | $1,800 | $2,500 |
| **Left to reinvest** | **$122** | **$575** | **$875** | **$1,500** |

The 2025 column works out to 56% ingredients, 20% staff, 7% utilities and 9% rent. That matches published survey figures: 56% and 20% in 2022, about 7% in 2023 and 2024, and rent under 10%.

Other price levels *est.*: 1975 is 20, 1985 is 32, 2005 is 56, 2022 is 86, 2026 is 104. Rent has its own curve and does not follow the price level. The real median for non-subsidised stalls stayed near $1,250 from 2015 to 2023.

A new stall starts with no name, so it sells well below 4,000 plates. Set-up costs about $5,200 in 1997 and $7,500 in 2015 *est.*, which leaves only a few months of savings.

### How many plates you sell

1. **Interested customers** = centre footfall × appetite for your dish that year × event effects.
2. **Your appeal** = quality × reputation × value for money × hygiene, each as a percentage where 100 is normal.
3. **Your share** = your appeal ÷ (your appeal + all rivals' appeal + eating elsewhere).
4. **Plates sold** = the smaller of the customers you attract and what you can cook.

At baseline: 12,000 interested customers, your appeal 100, rivals 140, elsewhere 60. Your share is one third, or 4,000 plates.

**Queues:** a queue up to 30% beyond capacity adds buzz, because Singaporeans join queues. Beyond that, people leave and reputation falls.

Use lookup tables with straight lines between points for every curve. `technical.md` explains why.

### Rent and bidding

- Bids are sealed. You see the assessed rent, footfall and last winning bid.
- A winning bid is your rent for three years. *real*
- Before November 2024, a high bid drops to the assessed rent at first renewal. From then on it drops by only half the gap. *real* Example: a $4,000 bid against $1,250 renews at $2,625, not $1,250.
- About one stall in five goes for $500 or less, in quieter centres. *real*
- **Simplification:** the game uses bidding from 1997. The exact rules for that year were not confirmed.

### Running out of money

Cash below zero starts a three-month warning. The player can borrow from family once, sell equipment, close a site or cut costs. If cash is still negative after three months, the business closes and the legacy summary is shown.

## 8. Creating a dish

This is the signature loop, like making a game in a game-studio sim.

1. Pick a dish and its twist, for example a drier Hokkien mee with more prawn stock.
2. Split ten effort points across **Technique, Ingredients, Speed** and **Value**.
3. Add a side or drink. Every dish has three **perfect pairings** to discover by trying, such as satay with ketupat or laksa with otah. A find adds 8% appeal *est.* and stays in the scrapbook for every later run.
4. Each dish has its own ideal balance, and each centre's crowd shifts it. An office crowd wants speed, a housing estate wants value.
5. Three tasters score it out of ten with a reason each, such as "Nice wok hei, but I waited 20 minutes". They reveal one at a time, with a pause before the last. The whole reveal takes under five seconds and can be skipped.
6. Launch, refine or drop it. Refining costs time and ingredients and gives smaller gains each time.

Rules that keep it fresh:

- Feedback always names an area to change. It never gives only a number.
- Tastes drift by era, so a 1997 recipe needs care by 2015.
- Every recipe earns know-how towards the next trick.
- Refining an old family recipe raises **heritage**. Chasing trends raises sales now but not heritage.

## 9. Dishes

| Dish | Main exposure | Speed | Skill | Can be halal |
|---|---|---|---|---|
| Chicken rice | Chicken, rice | Fast | Medium | Yes |
| Hokkien mee | Seafood, pork | Slow | High | No, in the traditional form |
| Laksa | Coconut, seafood | Fast | Medium | Yes |
| Char kway teow | Cooking oil, seafood, pork lard | Slow | High | No, in the traditional form |
| Bak chor mee | Pork, flour | Medium | Medium | No |
| Roti prata | Flour, cooking oil | Medium | High | Yes |
| Nasi lemak | Coconut, rice, chicken | Fast | Low | Yes |
| Satay | Chicken, beef, charcoal | Slow | Medium | Yes |
| Kopi and toast | Coffee, sugar, eggs | Fast | Low | Yes |

Exposure is what makes history matter. The 1999 pig import ban hurts bak chor mee and helps chicken rice. The 2022 chicken export ban does the reverse.

Halal certification costs money each year, opens a larger customer group and rules out pork and lard. Present it as a normal business and community choice.

## 10. Suppliers

| Type | Price | Quality | Reliability | Best for |
|---|---|---|---|---|
| Wet market uncle | High | High | Medium, better with friendship | Small stalls, last-minute rescue |
| Wholesaler | Medium | Medium | High | Steady volume |
| Importer | Low | Varies | Low in a crisis | Large volume, central kitchen |

- **Negotiation** is one screen: choose length, volume and one thing to ask for (price, quality, or priority in a shortage). The supplier accepts, counters or walks away based on relationship, order size and the market.
- **Shortages** go to loyal and contracted customers first.
- **Keeping two suppliers** costs a little every month and pays off when a ban arrives.
- **Fresh or frozen, premium or budget** changes both cost and what customers say.

## 11. People

Each worker has skill, speed, stamina, loyalty and one trait, such as "Regulars love her" or "Always late, never sick".

- Overwork lowers stamina, then quality, then loyalty.
- Training costs time now and saves money later. Trained staff may leave to open a stall and become a rival.
- Fewer applicants come as the years pass. The median hawker age is about 60 in recent years. *real*
- From January 2025, more long-term visit pass holders can be hired as assistants. *real* Work permit holders cannot work in these hawker centres, but can in coffee shops and food courts. *real* This is a reason to expand beyond hawker centres.
- Never use nationality or race as a stat or a joke.

**Regulars.** Twenty-four named customers can become regulars. Each has a favourite dish, a look, a heart meter and a story in three short parts. When one has something to say, they wave from the queue and wait up to three months for a tap, so nobody has to watch the screen closely. A full heart meter brings a gift: a pairing hint, a new customer group, a helper card or a photo for the scrapbook.

**Successors.** A founder tires with age. The player can prepare a child, relative or apprentice. Each brings a strength, a weakness and an opinion about change, and keeps two of the founder's tricks. The 1965 game expects two handovers, the 1997 game usually one, and the 2015 game none.

## 12. Hygiene

Hygiene falls with volume and tired staff, and rises with cleaning time, equipment and training.

- Lapses add 0, 4 or 6 demerit points. Twelve points within 12 months suspends the stall for one to three days, then a slow recovery in trust. *real*
- From April 1998 the stall shows a grade from A to D. *real*
- From 19 January 2026 the grade is A, B or C and reflects your track record, not one yearly visit. *real* Players who only cleaned before inspections are caught out.

## 13. Fame

| From | Channel | Effect |
|---|---|---|
| 1965 | Word of mouth | Slow and lasting |
| 1970s | Newspaper food column | A modest lift for months |
| 1990s | Guidebooks and television | A large lift and more tourists |
| 2006 | Food blogs | A sharp lift, rewards character |
| 2016 | Star guide | A huge lift, raised expectations, painful to lose |
| 2020 | Short videos | Enormous, brief and unpredictable |

Fame brings customers whether or not you can serve them. Going viral with one tired cook should be a crisis the player remembers.

## 14. Rivals

Three to five rival stalls share each centre. They follow the same rules as the player and react a month late.

| Type | Behaviour |
|---|---|
| Price Fighter | Undercuts you and lives on thin margins |
| Old Master | Wonderful food, no successor, may offer you the recipe |
| Trend Chaser | Copies whatever is popular, then vanishes |
| The Chain | Arrives from the 2000s, well funded and average |

## 15. Building the empire

| Stage | Unlocks when | New decision | New danger |
|---|---|---|---|
| 1. Pushcart (1965 only) | Start | Where to sell, and whether to risk a raid | Fines and lost stock |
| 2. First stall | Licence or winning bid | Price, quality, recipe | Running out of cash |
| 3. Second stall | Trusted cook, steady profit | Same dish or a new one | Quality slips where you are not |
| 4. Coffee shops and food courts | At the two-stall limit *real* | Landlords, managers | Higher rent, commission |
| 5. Central kitchen | Four or more sites | How much to cook centrally | Fixed cost, "it tastes different now" |
| 6. Branded outlets | Strong name, two managers | Company-run or franchise | A bad franchisee hurts everyone |
| 7. Overseas | Kitchen, strong brand, cash | Which city, how much to adapt | Currency, local tastes, distance |

- **Authenticity against consistency** is the main tension from stage 5. Real critics marked down a starred stall after it became a chain, so the original stall's reputation is tracked separately.
- **Overseas order:** Johor Bahru, Kuala Lumpur, Perth, Melbourne, then one long shot such as New York.
- **Overseas lessons from real cases:** a quiet suburban site fails even with a good brand, and shipping only part of the spice mix makes the taste drift.
- **Delegation:** from stage 4, managers follow simple standing orders the player sets. A big business must need fewer taps per month than a small one.

## 16. Events

All of these are described in `events.md`.

- **Scheduled events** happen on their real dates. News hints appear one to three months ahead.
- **Random events** are drawn from a shuffled deck, filtered by year, stage and what the player has done. One arrives every four to eight months. No card repeats until every other eligible card has been seen, and no more than two run at once.
- **Choices that come back.** Some choices return years later, such as a student you fed who becomes a food writer.

Every event has a cause or warning, two or three choices with a real trade-off, a timed effect, and a visible reason in the monthly report. There is never a choice that is always right.

## 17. Endings and legacy score

The ending is a scrapbook of the run, with pixel photos of key moments, and a title.

| Part of the score | Weight | Measures |
|---|---|---|
| Wealth | 40% | Net worth, adjusted for the price level |
| Name | 25% | Reputation across all sites |
| Heritage | 20% | Recipes kept, taught and passed on |
| People | 15% | Staff loyalty, training and fair treatment |

Example titles: Neighbourhood Legend, Heritage Keeper, Franchise King, Star Chaser, Gone Overseas, Closed With Dignity. A happy single-stall life must be a respectable ending, not a failure.

### One more run

- The summary shows what the player nearly did, such as "$310 short of a third stall", next to a one-tap restart.
- The **scrapbook** is kept across runs: history pages, perfect pairings, regulars, dish medals and endings. A lost run keeps its pages. The title screen shows how full it is.
- Full pages unlock new looks (signs, aprons, the stall cat's coat) and eight **starting twists**, such as "Halal from day one" or "Grandmother's rule: prices never rise".
- Unlocks never make a leaderboard run easier. Leaderboards use the standard starts only.

## 18. Balance targets

Bots play 1,000 seeded games each. "Survives" means still trading at the end.

| Bot | What it does |
|---|---|
| Passive | Opens a stall, then never changes anything |
| Random | Picks any legal action |
| Cheapskate | Lowest cost in everything |
| Quality First | Best of everything, slow to raise prices |
| Balanced | Sensible rules of thumb |
| Overexpander | Grows as soon as it can afford to |
| Foresight | Balanced, but knows every scheduled event |

| Survives | M1, 24 months | 2015 full | 1997 full | 1965 full |
|---|---|---|---|---|
| Passive | 10–40% | 0–10% | 0–10% | 0–5% |
| Random | 5–25% | 0–5% | 0–5% | 0–5% |
| Cheapskate | 40–65% | 20–40% | 20–40% | 15–35% |
| Quality First | 45–70% | 30–55% | 30–55% | 30–55% |
| Balanced | 75–92% | 65–85% | 65–85% | 60–80% |
| Overexpander | not used | 10–30% | 10–30% | 10–30% |
| Foresight | not used | 85–97% | 85–97% | 80–95% |

Also check:

- No dish has a median legacy score more than 1.5 times the median across all dishes.
- Foresight's median score is no more than 1.6 times Balanced's, so knowing history helps but does not win the game.
- Balanced reaches stage 4 in the 2015 game between 2018 and 2021, and stage 7 in no more than 25% of games.
- In 95% of Balanced's games, no gap between rewards is longer than the reward rhythm allows.
- Bots tap like the typical player. Lunch Rushes then add 2% to 5% to Balanced's yearly profit, and skipping every one lowers the legacy score by no more than 5%.
- However fast the taps, no rush pays more than twice the usual amount.
- No trick appears in more than 60% of the best tenth of runs.
- No random event appears more than four times in one run.

## 19. Screens

| Screen | Purpose |
|---|---|
| Title and situation choice | Three illustrated cards, continue, Daily Rush, scrapbook, leaderboards |
| Stall | The scene, three order tickets, the Coming up line, the news ticker |
| Lunch Rush | The queue with the next three orders, three large plates, time left, streak and points |
| Menu | Dishes, prices, quality, recipe projects |
| People | Staff, hiring, training, successor |
| Supplies | Suppliers, contracts, stock risk |
| Empire | Sites, bids, expansion, map |
| Monthly report | A two-second tally that needs no tap. Tap it for profit, change and the top three reasons |
| Decision sheet | Slides up from the bottom and pauses the clock |
| Scrapbook | Everything collected across runs, with sourced history notes |

**Guided start:** teach by playing. After the first two minutes, month 1 covers the stall and price, month 2 the recipe, month 3 supplies. Skippable, and never more than two sentences at once.

**Accessibility:** no information by colour alone, text at least 16 px, full keyboard control, reduced motion, screen-reader labels on all controls, and a plain-font option. Lunch Rush has a relaxed mode, works with keys 1, 2 and 3, and can always be left to the staff.
