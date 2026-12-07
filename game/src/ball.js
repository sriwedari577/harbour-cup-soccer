// Ball physics: rolling friction, ground passes that travel, and shots
// that visibly rise. Height (z) is a 0..1 arc: the ball draws bigger and
// its shadow stays on the grass while the ball itself lifts off it.

import { PITCH, GOAL_HALF, GOAL_DEPTH, SPEEDS } from './config.js';

export function createBall(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    z: 0, vz: 0,
    owner: null, // the player currently dribbling, or null when loose
    lastTouch: null, // 'home' | 'away' | null
    kind: 'loose', // 'loose' | 'pass' | 'shot'
    trail: [], // recent positions, drawn as the pass/shot travelling
    spin: 0,
    kickX: null, // where the last kick started: nobody traps it at the kicker's feet
    kickY: null,
  };
}

export function placeBall(ball, x, y) {
  ball.x = x; ball.y = y;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.owner = null; ball.kind = 'loose'; ball.trail = [];
  ball.kickX = null; ball.kickY = null;
}

// A ground pass: fast, flat, with a short trail so the eye follows it.
export function kickPass(ball, fromX, fromY, dirX, dirY) {
  ball.owner = null;
  ball.kind = 'pass';
  ball.vx = dirX * SPEEDS.passSpeed;
  ball.vy = dirY * SPEEDS.passSpeed;
  ball.z = 0; ball.vz = 0;
  ball.trail = [{ x: fromX, y: fromY }];
  ball.kickX = fromX; ball.kickY = fromY;
}

// A shot: faster, and given upward velocity so it rises, peaks, then drops.
export function kickShot(ball, fromX, fromY, dirX, dirY, power) {
  const speed = SPEEDS.shotSpeed * (0.7 + 0.3 * power);
  ball.owner = null;
  ball.kind = 'shot';
  ball.vx = dirX * speed;
  ball.vy = dirY * speed;
  ball.z = 0.02;
  ball.vz = 1.9 * power + 0.6; // height units per second; gravity pulls it back
  ball.trail = [{ x: fromX, y: fromY }];
  ball.kickX = fromX; ball.kickY = fromY;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function updateBall(ball, dt) {
  if (ball.owner) {
    ball.x = ball.owner.x;
    ball.y = ball.owner.y;
    ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
    ball.trail = [];
    ball.kickX = null; ball.kickY = null;
    return;
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.pow(SPEEDS.ballFriction, dt);
  ball.vx *= friction;
  ball.vy *= friction;
  if (ballSpeed(ball) < 12) { ball.vx = 0; ball.vy = 0; ball.kind = 'loose'; }

  // The shot arc: rise while vz is positive, fall under gravity, land at z 0.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 3.4 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  ball.spin += dt * ballSpeed(ball) * 0.02;

  // Goal mouths are open: the ball may travel into the net box behind the line.
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const inMouth = Math.abs(ball.y - midY) < GOAL_HALF;
  const leftBound = inMouth ? PITCH.left - GOAL_DEPTH : PITCH.left;
  const rightBound = inMouth ? PITCH.right + GOAL_DEPTH : PITCH.right;
  if (ball.x < leftBound) { ball.x = leftBound; ball.vx = Math.abs(ball.vx) * 0.15; }
  if (ball.x > rightBound) { ball.x = rightBound; ball.vx = -Math.abs(ball.vx) * 0.15; }
  if (ball.y < PITCH.top) { ball.y = PITCH.top; ball.vy = Math.abs(ball.vy) * 0.4; }
  if (ball.y > PITCH.bottom) { ball.y = PITCH.bottom; ball.vy = -Math.abs(ball.vy) * 0.4; }
}

// True while the whole ball has crossed a goal line inside the goal mouth.
export function ballCrossedLine(ball) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  if (Math.abs(ball.y - midY) >= GOAL_HALF) return null;
  if (ball.x <= PITCH.left + 2) return 'away'; // home's attack is right, so a left goal is away's
  if (ball.x >= PITCH.right - 2) return 'home';
  return null;
}
