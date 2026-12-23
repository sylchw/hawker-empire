# Art guide

Everything visual is made in code: no image files, no AI images and no asset packs. The look relies on a strict palette, strong outlines and lots of small variation.

**Feel:** a warm, busy hawker centre at dinner time. Steam, tiled tables, red plastic stools, hand-painted signs, ceiling fans.

## How sprites are made

- Each sprite is a grid of characters in a source file. Each character stands for one palette colour, and a dot means empty.
- At start-up the grids are drawn once onto a hidden sheet, and the scene copies from that sheet.
- Build people from layers: body, hair, top, bottom, apron and prop. Eight options per layer give thousands of customers from a few small grids.
- Tests fail if a grid has the wrong size, an unknown colour or a missing frame.
- A contact-sheet page shows every sprite at 1× and 4×. Look at it after each art task.

## Sizes

| Thing | Size in pixels | Frames |
|---|---|---|
| Person | 16 × 24 | Idle 2, walk 4, cook 4, eat 2 |
| Dish | 16 × 16 | 1, plus steam 3 |
| Icon | 16 × 16 | 1 |
| Lunch Rush order picture | 16 × 16, three for each dish | 1 |
| Stall front | 64 × 64 | 1, plus a sign |
| Pushcart | 48 × 40 | Idle 1, moving 2 |
| Floor or wall tile | 16 × 16 | 1 |
| Table with stools | 32 × 24 | 1 |
| City backdrop | 180 × 60, repeats | 1 |
| Scrapbook picture | 96 × 64 | 1 |

Animate at 6 frames per second. Stagger start times so the crowd does not move in step.

## Scene

- The scene is always 160 pixels tall. Width changes with the screen, from 180 pixels on a phone to 480 on a computer. Wider screens show more of the centre, not a stretched picture.
- Scale by whole numbers only: 2× on a small phone, 3× or more on larger screens. Never blur.
- Back to front: sky or wall, far stalls, rival stalls, your stall, queue, tables, steam and weather.
- Queue length, empty tables and the cook's posture must reflect real game state.

## Palette

Twenty-four colours. Use no others in sprites.

| Key | Name | Colour | Key | Name | Colour |
|---|---|---|---|---|---|
| a | Ink | #2B1F2E | m | Banana leaf | #3F7D4E |
| b | Charcoal | #4A3F4F | n | Pandan | #7DB35A |
| c | Concrete | #7D7580 | o | Deep teal | #1F5C66 |
| d | Zinc | #ABA6AD | p | Tile teal | #3E9AA0 |
| e | Rice | #F7F3E8 | q | Pale tile | #A5D8D0 |
| f | Cream | #FFF4DC | r | Night blue | #27365E |
| g | Kopi | #4B2A20 | s | School blue | #4F74B8 |
| h | Wood | #8A5230 | t | Sky | #9CC7E8 |
| i | Toast | #C98A4B | u | Plum | #7A3B69 |
| j | Skin light | #EFC29A | v | Orchid | #C96BA0 |
| k | Lantern red | #C7352E | w | Skin mid | #C68B62 |
| l | Chilli orange | #EE7A33 | x | Yolk | #F6C445 |

- Skin uses Skin light, Skin mid, Wood and Kopi, so everyone is represented.
- Outline people and food in Ink. Leave backgrounds without outlines so they sit back.
- Interface text is Ink on Cream. Red means loss and green means gain, always with an arrow or sign as well.

## Each era looks different

| Era | Stall | People | Light |
|---|---|---|---|
| 1965 to 1970 | Wooden pushcart, kerosene lamp, five-foot way | Singlets, samfoo, sarongs | Lamp glow, dark street |
| 1971 to 1985 | Bare concrete, zinc roof, hand-painted signs | Flares, batik shirts, school uniforms | Fluorescent tubes |
| 1986 to 2000 | Coloured tiles, lightbox signs | Office shirts, pagers | Bright and even |
| 2001 to 2014 | Renovated, uniform signboards, fans | T-shirts, early phones | Daylight |
| 2015 to 2026 | Dark signs, QR codes, delivery riders | Phones held up, tote bags | Warm spotlights |

Change palette mapping and signs first. Draw new sprites only where the shape really differs.

## Show the event

Major events must be visible in the scene: haze as an orange-grey layer, tape on tables during the pandemic, empty hooks during the chicken ban, builders' boards during upgrading, a paper grade on the stall front.

## Feedback

Rewards must feel good as well as add up. The simulation reports each reward with a size, and the screen plays the matching effect.

| Size | See | Hear | Lasts |
|---|---|---|---|
| Tick | A coin pops from the stall and a number floats up | A coin note that climbs with each happy customer and resets when one leaves | Under 0.4 s |
| Small | A red stamp lands on the ticket, the cook smiles | Stamp thud and a two-note chime | 0.6 s |
| Medium | The scene dims, the reveal plays, confetti falls | A drum roll, then a short tune | 2 to 4 s |
| Big | The whole centre reacts, with lights, cheering and a lion dance or fireworks | The full tune for that era | 4 to 6 s |

- **Several small signals beat one loud one.** Combine movement, a rolling number, a sound and a character's reaction.
- **Numbers roll up.** They never just appear. The month-end tally counts plates, takings, costs and profit in two seconds, with a stamp for a personal best. At 2× and 4× it becomes a short banner.
- **Hold back the last piece.** The third taster, the last bid envelope and the inspection grade each wait a beat.
- **Lunch Rush builds.** Each right plate pops a coin. Each streak step lights up more of the stall and lifts the music, until at 20 the whole stall is on fire. Last Orders rings a bell and speeds up the music and the crowd's movement, but not the rules. A wrong plate gets a comic shake of the head, not a punishment.
- **Lunch Rush stays readable.** Draw orders at 3× or larger and plates bigger still. No effect may ever cover them.
- **Progress shows on the stall.** Each trick and long ticket adds something, such as a second wok, a painted sign or a fan. After ten years the stall should look lived in.
- **The player stays in control.** A tap skips any effect. Settings offer fast reveals and separate switches for shake and vibration. Vibration only works on some phones, so never rely on it.
- **Keep it safe and smooth.** Nothing flashes more than three times a second. Shake is 3 pixels at most, for medium and big rewards only. Draw no more than 60 particles at once. Reduced motion swaps shake, confetti and zoom for a stamp and a colour change.
- **Know when to be quiet.** Follow the quiet mode rule in `events.md`.

## Type and layout

- One open-licensed pixel font for headings and numbers, and the system font for reading text at 16 px or larger. Fonts are the one exception to the no-files rule. Record the licence.
- **Phone:** top bar, order tickets, scene, ticker, content, then five bottom tabs. Decisions slide up from the bottom. Lunch Rush plates fill the bottom of the screen and work with one thumb or two.
- **Computer, 900 px and wider:** scene on the left, active screen on the right, tabs along the top, keyboard shortcuts shown on hover.

## Sound

Made in code with the browser's audio tools, off until the first tap. Short effects for coins, chopping, sizzling and a bell for decisions. Quiet looping music, one theme per era. Separate volume controls, and pause when the tab is hidden.

## Done means

- It reads clearly at 1× on a phone without zooming.
- A stranger can tell which dish it is.
- It uses only the palette and passes the tests.
- It has been looked at in a screenshot of the real scene, not only on the contact sheet.
