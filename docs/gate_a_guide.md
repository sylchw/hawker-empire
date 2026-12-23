# Gate A play guide

Play for about 20 minutes on your phone, then answer the Gate A questions in `roadmap.md`.

## Open the game on your phone

Pick one of these.

**A. Through GitHub Pages (simplest).**

1. On GitHub, open the repository, then Settings, then Pages, and set Source to "GitHub Actions".
2. Merge the `feat/pages` branch into `develop`. The "Publish to GitHub Pages" workflow runs the checks and publishes the game.
3. On your phone, open https://sylchw.github.io/hawker-empire/.

**B. From your computer, over your home Wi-Fi.**

1. From a clean checkout: `npm ci`, then `npm run build`.
2. Run `npx vite preview --host 0.0.0.0 --port 4173`. This makes the game reachable on your local network only while the command runs.
3. On your phone, on the same Wi-Fi, open `http://<your computer's local IP>:4173`. On a Mac the IP is under System Settings, Wi-Fi, Details.
4. Stop the command with Ctrl+C when you are done.

Tip: in Safari, Share, then "Add to Home Screen", gives a full-screen game, and Safari will not clear its save after a week.

## What to play

1. Tap **2015 Going Viral**, then choose a family dish.
2. Sell at the fair for two months, taste your dish on the Menu tab, then bid for a stall when the bid sheet appears.
3. Play on until the two-year summary, at any speed you like. Every decision pauses the clock.
4. Play at least two Lunch Rushes yourself. The first offer arrives 3 to 5 months in. Choose "Serve them myself".

## Check Lunch Rush for late or missed taps

Do this once with one thumb, and once with two thumbs.

1. In a rush, tap a plate as fast as you can, about eight times a second.
2. Watch the "Served" number and the customer at the front. Every right tap should count straight away, with no delay you can feel.
3. Note anything that felt late, missed, double-counted, or that zoomed, scrolled or selected text.
4. Switch the phone away and back during a rush. It should pause, then restart with a 3-2-1 countdown.

The automated test already sends eight taps a second in Chromium, WebKit and Firefox and loses none, but WebKit on a computer is not an iPhone. Your report on a real phone is the check that matters here.

## Questions

Answer the seven Gate A questions in `roadmap.md`. Then tick H3 in `tasks.md` and delete the stop file (`~/.kiro/crew/workspace/.stop-chat-32-1798019731`) to restart the loop, or tell me what needs another pass.
