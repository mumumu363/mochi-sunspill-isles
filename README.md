# mochi-sunspill-isles

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/mumumu363/mochi-sunspill-isles/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/mumumu363/mochi-sunspill-isles/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Mochi over the Sunspill Isles** — an original mail-flight game in plain HTML5/JavaScript (no build step, no network, no image assets: the archipelago, the little coral-and-teal mail plane and every instrument are drawn by the game's own canvas painters). Mochi the rice-cake pilot flies one sortie over a bright island chain: thread six glowing rings, drop three mail parcels on the harbour town, the lighthouse dock and the windmill green, then bring her home to runway 36 and land her well.

## How it plays

- **Three jobs, one sortie.** Ring Run (six hoops threaded over the isles, centre hits and quick lines build a combo), Mail Drop (parcels drift under parachutes with the wind, so speed, height and the wind arrow decide the landing spot), and the Landing (gear, flaps, approach speed, sink rate and alignment graded S to C).
- **Flying that rewards discipline.** Throttle sets the speed you settle at, pitch trades speed for height, bank turns you at a rate the speed allows, and slow flight stalls with a warning and a dropping nose. Rings refund a little fuel; the fuel and hull gauges turn every sortie into a budget.
- **A readable archipelago.** Coral-roofed harbour town, striped lighthouse, turning windmills, a causeway bridge, sailboats, foam-edged beaches and a runway with threshold keys, centreline dashes, edge lights and glide-path lamps, all projected from one world model in chase or cockpit view.
- **Instruments that look flown.** Huge ALT and SPD tapes, a compass strip with heading, artificial horizon, throttle quadrant, fuel and hull bars, vertical speed, radio altitude, gear/flaps/stall/mail lamps and a wind readout, plus a landing checklist on final.
- **Feel.** Camera lags the nose in turns, wingtip vapour trails, prop blur tied to throttle, synthesised engine putter and wind rush, chimes for rings, deliveries and touchdown. Crashes say exactly what happened.

## Controls

- W / S: throttle up / down
- Arrow keys: pitch (up climbs) and roll; A / D also roll
- Mouse: hold and drag to steer like a stick; click to start
- Space: drop parcel - G: gear - F: flaps - C: chase / cockpit view
- P: pause - R: restart sortie - Enter: start / fly again

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

## Source layout

- `game/js/config.js` — view, palette, flight tuning, scoring
- `game/js/islands-world.js` — the archipelago, town, landmarks, rings, targets, runway
- `game/js/flight-model.js` — throttle/pitch/bank physics, stall, fuel, ground contact
- `game/js/missions.js` — ring, mail and landing phases, scoring, touchdown grades
- `game/js/input.js` — keyboard and mouse-drag stick
- `game/js/render-sky-terrain.js` — chase projection, sky, sea, islands, rings, runway
- `game/js/render-aircraft.js` — the mail plane in chase view, cowl and canopy in cockpit view
- `game/js/render-hud.js` — ALT/SPD tapes, compass, mission banner, instrument panel
- `game/js/render-screens.js` — title, pause, debrief, crash, landing checklist
- `game/js/sound.js` — synthesised engine, wind and chimes
- `game/js/game-main.js` — game state, frame step, draw order, screenshot scenes

MIT licensed. Built for the make.fun bounty [Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).
