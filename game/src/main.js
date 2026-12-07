// Wiring: the animation loop, pause/restart keys, the live caption that
// narrates cause and effect, and the debug handle tests use to play the
// game without a mouse. The loop never loads anything: every module is
// already imported above, and there is no network request anywhere.

import { CANVAS_W, CANVAS_H } from './config.js';
import { createInput } from './input.js';
import { createMatch, updateMatchClock, checkForGoal, updateGoalPhase, restartMatch, clockText } from './match.js';
import { updateBall } from './ball.js';
import { updateTeams } from './teams.js';
import { updateCrowd, playCrowdCheer } from './crowd.js';
import { drawScene } from './render.js';
import { readShotFromUrl, buildShotMatch } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const input = createInput(canvas);
const { shot, seed } = readShotFromUrl(window.location.search);

let match;
let caption = '';
let shotFrozen = false;
if (shot) {
  const built = buildShotMatch(shot, seed);
  match = built.match;
  caption = built.caption;
  shotFrozen = true;
  // The celebration crowd is already jumping in a frozen goal frame.
  if (shot === 'goal') {
    for (const person of match.crowd.people) person.bounce = 1;
  }
} else {
  match = createMatch(1);
  caption = 'KICK-OFF — move with WASD, aim with the mouse, click to pass';
}

// The live caption: the last thing that happened, as cause and effect.
let captionTimer = 0;
function setCaption(text, seconds) {
  caption = text;
  captionTimer = seconds;
}

function liveCaption() {
  if (match.phase === 'goal') return match.goalMessage;
  if (match.phase === 'fulltime') return 'FULL TIME — press R to play again';
  const controlled = match.teams.controlled;
  if (controlled && controlled.stamina < 25 && match.ball.owner === controlled) {
    return 'STAMINA LOW — ease off sprint and let it recover';
  }
  if (match.ball.kind === 'shot' && match.ball.z > 0.05) return 'SHOT RISES — watch it climb over the keeper';
  if (match.ball.kind === 'pass') return 'PASS TRAVELS — your runner is moving into space';
  if (match.ball.owner && match.ball.owner.team === 'home') return 'SHAPE THE MOVE — pass, then run; do not chase the ball';
  if (match.ball.owner && match.ball.owner.team === 'away') return 'PRESSING — close down the carrier to win it back';
  return 'KICK-OFF — move with WASD, aim with the mouse, click to pass';
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!shotFrozen) {
    // Pause and restart are edge-triggered: consume the press each frame.
    if (input.pausePressed) {
      input.pausePressed = false;
      if (match.phase === 'play') match.paused = !match.paused;
    }
    if (input.restartPressed) {
      input.restartPressed = false;
      restartMatch(match);
      setCaption('KICK-OFF — a fresh 90 seconds', 3);
    }
    // Clicking the full-time panel restarts the match.
    if (input.passPressed && match.phase === 'fulltime') {
      restartMatch(match);
      setCaption('KICK-OFF — a fresh 90 seconds', 3);
    }

    if (!match.paused) {
      if (match.phase === 'play') {
        updateTeams(match.teams, match.ball, input, dt, now);
        updateBall(match.ball, dt);
        updateMatchClock(match, dt);
        checkForGoal(match, () => {
          playCrowdCheer();
        });
      } else if (match.phase === 'goal') {
        updateBall(match.ball, dt);
        updateGoalPhase(match, dt);
      }
      updateCrowd(match.crowd, dt, now);
    }
    // The pass/shoot press is consumed once per frame by the team update.
    input.passPressed = false;
    input.shootPressed = false;

    if (captionTimer > 0) {
      captionTimer -= dt;
      if (captionTimer <= 0) caption = liveCaption();
    } else {
      caption = liveCaption();
    }
  }

  drawScene(ctx, match, input, caption);
  requestAnimationFrame(frame);
}

// Draw the very first frame synchronously, so a screenshot taken the
// moment the page loads already shows the full game, not a blank canvas.
drawScene(ctx, match, input, caption);
requestAnimationFrame(frame);

// A handle for scripted playtests: state reads and the same input flags
// the keyboard sets, so a test drives the real loop, not a copy of it.
window.__harbourCup = {
  match,
  input,
  clockText: () => clockText(match),
  restart: () => restartMatch(match),
  version: 'harbour-cup-1',
};
