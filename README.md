[![Make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600/)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/sriwedari577/harbour-cup-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600/)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/sriwedari577/harbour-cup-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600/)

# Harbour Cup — Gullhaven Rovers v Seaton Anchor

A complete, original 2D top-down soccer game that plays offline in a desktop
browser from static files, with keyboard and mouse. Two fictional harbour-town
clubs — Gullhaven Rovers (teal) against Seaton Anchor (red) — play 5-a-side
matches lasting 90 seconds on a fully marked pitch with two goals, a
scoreboard and a match clock, and every match ends at full time with a result
screen and a restart.

## How to play

- **WASD / arrow keys** — move the highlighted player (yellow ring).
- **Mouse** — aim. A dashed line shows where a pass or shot will go.
- **Click** — pass to the teammate best placed in the aim direction, or into
  space ahead of a runner. (**J** also passes, **K** also shoots.)
- **Space** — shoot. Shots rise, peak and drop; aim high over the keeper.
- **Shift** — sprint. Sprinting drains the stamina ring around your player;
  below a quarter stamina you run slower until it recovers.
- **P** — pause. **R** — restart the match.

Shape the move instead of chasing the ball: teammates make runs into space
when your team has it, opponents press the carrier and can win it back with
sustained contact, and goalkeepers hold their line and shuffle with the ball.
A goal brings a crowd celebration — jumping supporters, confetti over the
goal, and a generated crowd roar (WebAudio, no audio files). After a goal the
conceding team kicks off again; at 0:00 the full-time screen shows the result
and offers a replay.

## Run it

Serve `game/` with any static server and open `game/index.html`, or run
`node serve.ts` and open http://localhost:8080. No build step, no network
request, no library: vanilla JavaScript and canvas 2D only.

Deterministic screenshot states are built into the game itself
(`?shot=start|buildup|goal|fulltime&seed=1`) and render through the same code
path as live play. The screenshots in `screenshots/` are real renders of this
game's own code, taken in headless Chromium.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` and
  writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; loads one module script.
- `game/src/config.js` — every tunable number, kits, formations, controls.
- `game/src/random.js` — the seeded random source for deterministic states.
- `game/src/input.js` — keyboard and mouse state, movement and aim vectors.
- `game/src/ball.js` — ball physics: rolling friction, passes, rising shots.
- `game/src/teams.js` — players, switching, teammate runs, pressing, tackles.
- `game/src/match.js` — clock, score, goals, kickoffs, full time, restart.
- `game/src/crowd.js` — supporters, confetti and the generated crowd cheer.
- `game/src/render.js` — all drawing: pitch, kits, ball, scoreboard, panels.
- `game/src/shots.js` — the deterministic screenshot states.
- `game/src/main.js` — the animation loop and the live caption.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
