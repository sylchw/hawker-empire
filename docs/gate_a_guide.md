# Gate A play guide

Play for about 20 minutes on your phone, then answer the Gate A questions in `roadmap.md`.

## Open the game on your phone

Pick one of these.

**A. GitHub Pages (simplest).** Open https://sylchw.github.io/hawker-empire/. The site is rebuilt by the "Publish to GitHub Pages" workflow whenever `main` is pushed, so merge `develop` into `main` first to get the latest build. Pushes to `develop` also start the workflow, but their deploy step is refused because the github-pages environment only accepts `main`.

**B. From your computer, over your home Wi-Fi.**

1. From a clean checkout: `npm ci`, then `npm run build`.
2. Run `npx vite preview --host 0.0.0.0 --port 4173`. This makes the game reachable on your local network only while the command runs.
3. On your phone, on the same Wi-Fi, open `http://<your computer's local IP>:4173`. On a Mac the IP is under System Settings, Wi-Fi, Details.
4. Stop the command with Ctrl+C when you are done.

Tip: in Safari, Share, then "Add to Home Screen", gives a full-screen game, and Safari will not clear its save after a week.

## What to play

1. Tap **2015 Going Viral**, then choose a family dish. If a run is already saved, the game asks first; "Keep my run" takes you back to Continue.
2. You sell at a weekend community fair. The game waits paused, with 1× pulsing, until you press it. The order tickets appear after the first month, with the plates you have already served counted. The first one asks for about one fair month's plates.
3. At the end of the first month the game offers a 10-second practice Lunch Rush. It pays nothing. Try it.
4. Taste your dish on the Menu tab. The taster scores stay on screen as they appear.
5. When the fair ends, a bid sheet opens. It shows the set-up cost and the cash you will have left before you bid.
6. Play on until the two-year summary, at any speed. Every decision pauses the clock, and decision sheets wait for the month-end tally. "Takings this month" on the scene rises with the coins.
7. Play at least two real Lunch Rushes yourself. The first offer arrives 3 to 5 months in, with "Serve them myself" first.
8. If cash goes below zero, a red strip says how many months are left before the stall closes. The Stall tab offers a family loan once.

## Check Lunch Rush for late or missed taps

Do this once with one thumb, and once with two thumbs, with Sound on.

1. In a rush, tap a plate as fast as you can, about eight times a second.
2. Every tap should answer at once: a coin note and "+1" for a right plate, a buzz and ✗ for a wrong one, and the front customer walking off when served.
3. Note anything that felt late, missed, double-counted, silent, or that zoomed, scrolled or selected text.
4. Switch the phone away and back during a rush. It should pause, then restart with a 3-2-1 countdown.

The automated tests send eight taps a second in Chromium, WebKit and Firefox and lose none, and each tap's response lands within 100 ms. WebKit on a computer is not an iPhone, so your report on a real phone is the check that matters.

## Questions

Answer the seven Gate A questions in `roadmap.md`, and the three ideas under H7 in `tasks.md`. Then tick H3 and delete the stop file (`~/.kiro/crew/workspace/.stop-chat-32-1798019731`) to restart the loop, or tell me what needs another pass.

## What M2 added

The 2015 run now goes to December 2026 and ends with a legacy score and a title. To try the new parts:

1. Play past two years. Keep playing on the "Two years at the stall" card.
2. **Stall tab:** hygiene grade and cleaning, a second stall once you have trained a loyal assistant and made three profitable months, then coffee shop and food court units with standing orders.
3. **Menu tab:** nine dishes, fresh or frozen, halal certification, delivery apps from 2016 and cashless payment from June 2020.
4. **Supplies tab:** three suppliers, a backup, and one-screen negotiation.
5. **People tab:** training, family help, and the regulars' hearts. Tap a regular when they wave from the queue.
6. Real events from 2015 to 2026 arrive with a news hint first, including Covid, the chicken export ban and the 2026 energy shock. Some choices come back years later.
7. Each Lunch Rush has one special customer: Fussy Uncle, Tourist or Food Writer.
8. The title screen shows how full the scrapbook is and the looks it has unlocked.

Dev links for a quick look: `?at=70` starts a stall in late 2020, `?at=26&branch` starts ready for a second stall, `?at=3&wave` starts with a regular waving.

## What M3 added (Gate B)

M3 grows the business from one stall to an empire. Gate B is about whether the late game is worth playing. To try it:

1. **Stall tab, Your stalls:** with four sites open a **central kitchen** for $30,000. Choose how much it cooks for the other sites. The more it cooks, the cheaper and steadier they get, but a taste gap grows and customers notice.
2. With the kitchen, two coffee shop or food court units and 55 reputation, open a **branded outlet** in a mall or at the airport, company-run or franchised for a 6% royalty.
3. **Empire tab, Overseas:** with an outlet at home and 60 reputation, open in Johor Bahru, Kuala Lumpur, Perth, Melbourne or New York. Each city has its own tastes, prices, a currency that moves every year, and its own name for you that starts low.
4. **Standing orders** on the Stall tab: six of them, from sending rushes to the staff to renewing supply deals. Each can be switched off on its own.
5. **Tricks:** one more trick slot for each stage, up to seven, and four tricks that only show up for a bigger business.
6. **Starting twists:** after choosing 2015, the dish screen lists eight twists. The scrapbook unlocks them. A twisted run is marked as not for leaderboards.
7. **Daily Rush** on the title: the same rush for everyone today, counted once. Earlier days are practice. Copy the result to share it.

Dev link for a quick look: `?at=90&branch&rich&famous` starts in mid-2022 with cash and a name ready to grow to an overseas site.

### Gate B questions

1. Did growing past two stalls feel like a new game, or more of the same?
2. Were the kitchen, outlets and overseas choices clear enough to plan for?
3. Did a large business still give you decisions you cared about, with the standing orders on?
4. Would you come back for the Daily Rush?
