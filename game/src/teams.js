// Teams: who the players are, how the controlled player moves, and how
// the other nine think — teammates making runs, opponents pressing, and
// goalkeepers holding their line. No team logic lives anywhere else.

import {
  PITCH, TEAM_SIZE, FORMATION_HOME, FORMATION_AWAY, HOME, AWAY,
  SPEEDS, CONTROL_RADIUS, TACKLE_RADIUS, STAMINA,
} from './config.js';
import { movementDirection, aimDirection } from './input.js';
import { kickPass, kickShot, ballSpeed } from './ball.js';

export function createPlayer(team, slot, x, y) {
  return {
    team, // 'home' | 'away'
    number: slot.n,
    role: slot.role,
    x, y,
    homeX: x, homeY: y,
    stamina: STAMINA.max,
    tackleClock: 0, // time spent in contact with the ball carrier
    passTarget: null,
    runTarget: null,
    runClock: 0,
  };
}

export function createTeams() {
  const pitchW = PITCH.right - PITCH.left;
  const pitchH = PITCH.bottom - PITCH.top;
  const home = FORMATION_HOME.map((slot) => createPlayer(
    'home', slot,
    PITCH.left + slot.x * pitchW, PITCH.top + slot.y * pitchH,
  ));
  const away = FORMATION_AWAY.map((slot) => createPlayer(
    'away', slot,
    PITCH.left + slot.x * pitchW, PITCH.top + slot.y * pitchH,
  ));
  return { home, away, controlled: home[3], passReceiver: null, prevOwner: null, graceFrames: 72 };
}

export function allPlayers(teams) {
  return [...teams.home, ...teams.away];
}

export function nearestPlayer(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

function clampToPitch(player) {
  const margin = 14;
  player.x = Math.max(PITCH.left + margin, Math.min(PITCH.right - margin, player.x));
  player.y = Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, player.y));
}

function stepToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return;
  const step = Math.min(dist, speed * dt);
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  clampToPitch(player);
}

// A tired player runs slower, so sprinting everywhere costs shape later.
export function effectiveSpeed(player, base) {
  if (player.stamina < STAMINA.tiredBelow) return base * 0.72;
  return base;
}

function drainStamina(player, sprinting, dt) {
  if (sprinting) player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrain * dt);
  else player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.recover * dt);
}

// Choose the pass receiver: the teammate best aligned with the aim, with a
// forward run rewarded over a sideways one. Falls back to a pass into space.
export function choosePassReceiver(teams, passer, aim) {
  let best = null;
  let bestScore = 0.35; // must be roughly in the aim cone to count
  for (const mate of teams.home) {
    if (mate === passer) continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 20 || dist > 620) continue;
    const alignment = (dx * aim.x + dy * aim.y) / dist;
    const forwardBonus = mate.team === 'home' ? (dx / dist) * 0.15 : 0;
    const score = alignment + forwardBonus - dist / 2400;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function teamHasBall(ball, team) {
  return ball.owner !== null && ball.owner.team === team;
}

// One AI player thinking for a frame. `attackX` is the goal it attacks.
function updateAiPlayer(player, teams, ball, dt, now) {
  const attackingRight = player.team === 'home';
  const attackX = attackingRight ? PITCH.right : PITCH.left;
  const ownGoalX = attackingRight ? PITCH.left : PITCH.right;
  const midY = (PITCH.top + PITCH.bottom) / 2;

  if (player.role === 'keeper') {
    // Hold the line, shuffle with the ball, step out only when it is close.
    const goalX = ownGoalX + (attackingRight ? 6 : -6);
    const targetY = midY + (ball.y - midY) * 0.55;
    const ballNear = Math.abs(ball.x - ownGoalX) < 260;
    const targetX = ballNear ? goalX + (ball.x - goalX) * 0.25 : goalX;
    stepToward(player, targetX, targetY, effectiveSpeed(player, SPEEDS.keeper), dt);
    return;
  }

  const myTeamHasBall = teamHasBall(ball, player.team);
  const iAmOwner = ball.owner === player;

  if (iAmOwner) {
    // Dribble upfield, veering away from the nearest opponent.
    const nearestFoe = nearestPlayer(allPlayers(teams).filter((p) => p.team !== player.team), player.x, player.y);
    let dirX = attackingRight ? 1 : -1;
    let dirY = 0;
    if (nearestFoe) {
      const away = Math.hypot(player.x - nearestFoe.x, player.y - nearestFoe.y);
      if (away < 90) dirY = player.y < nearestFoe.y ? -0.8 : 0.8;
    }
    player.x += dirX * SPEEDS.teammate * 0.55 * dt;
    player.y += dirY * SPEEDS.teammate * 0.55 * dt;
    clampToPitch(player);
    // AI shoots when close, passes when pressed: shaping the move, not chasing.
    const distToGoal = Math.hypot(attackX - player.x, midY - player.y);
    const pressed = nearestFoe && Math.hypot(player.x - nearestFoe.x, player.y - nearestFoe.y) < 55;
    if (distToGoal < 210 && Math.abs(player.y - midY) < 130) {
      const aim = { x: (attackX - player.x) / distToGoal, y: (midY - player.y) / distToGoal };
      kickShot(ball, player.x, player.y, aim.x, aim.y, 0.85);
      ball.lastTouch = player.team;
      return;
    }
    if (pressed && now - (player.lastPassAt || 0) > 900) {
      player.lastPassAt = now;
      const aim = { x: attackingRight ? 0.8 : -0.8, y: player.y < midY ? 0.6 : -0.6 };
      const receiver = choosePassReceiverFor(player, teams, aim);
      if (receiver) {
        const dx = receiver.x - player.x;
        const dy = receiver.y - player.y;
        const len = Math.hypot(dx, dy) || 1;
        kickPass(ball, player.x, player.y, dx / len, dy / len);
        ball.lastTouch = player.team;
        teams.passReceiver = receiver;
      }
    }
    return;
  }

  if (myTeamHasBall) {
    // Make a run: pick a patch of space ahead of the ball and hold it.
    player.runClock -= dt;
    if (player.runClock <= 0 || !player.runTarget) {
      player.runClock = 1.6 + Math.random() * 1.2;
      const ahead = attackingRight ? 1 : -1;
      player.runTarget = {
        x: ball.x + ahead * (120 + Math.random() * 160),
        y: PITCH.top + 60 + Math.random() * (PITCH.bottom - PITCH.top - 120),
      };
    }
    const target = player.runTarget;
    const speed = effectiveSpeed(player, SPEEDS.teammate);
    stepToward(player, target.x, target.y, speed, dt);
    return;
  }

  // Defending: the nearest outfield player presses the carrier, the rest
  // drop into shape between the ball and their own goal.
  const presser = nearestPlayer(
    (player.team === 'home' ? teams.home : teams.away).filter((p) => p.role !== 'keeper'),
    ball.x, ball.y,
  );
  if (presser === player) {
    const target = ball.owner || ball;
    stepToward(player, target.x, target.y, effectiveSpeed(player, SPEEDS.opponent), dt);
    drainStamina(player, true, dt);
  } else {
    const between = {
      x: (ball.x + ownGoalX) / 2 + (player.homeX - (PITCH.left + PITCH.right) / 2) * 0.35,
      y: player.homeY + (ball.y - midY) * 0.25,
    };
    stepToward(player, between.x, between.y, effectiveSpeed(player, SPEEDS.teammate), dt);
    drainStamina(player, false, dt);
  }
}

// Pass choice for AI players on either team (aim is already team-relative).
function choosePassReceiverFor(player, teams, aim) {
  const mates = player.team === 'home' ? teams.home : teams.away;
  let best = null;
  let bestScore = 0.3;
  for (const mate of mates) {
    if (mate === player) continue;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 20 || dist > 620) continue;
    const score = (dx * aim.x + dy * aim.y) / dist - dist / 2400;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

// The controlled player: keyboard movement, sprint on stamina, and the
// pass / shoot the input asked for this frame.
function updateControlledPlayer(player, teams, ball, input, dt) {
  const dir = movementDirection(input);
  const sprinting = input.sprint && (dir.x !== 0 || dir.y !== 0) && player.stamina > 1;
  const speed = effectiveSpeed(player, sprinting ? SPEEDS.sprint : SPEEDS.walk);
  player.x += dir.x * speed * dt;
  player.y += dir.y * speed * dt;
  clampToPitch(player);
  drainStamina(player, sprinting, dt);

  if (ball.owner !== player) return;

  if (input.passPressed) {
    const aim = aimDirection(input, player.x, player.y);
    const receiver = choosePassReceiver(teams, player, aim);
    if (receiver) {
      const dx = receiver.x - player.x;
      const dy = receiver.y - player.y;
      const len = Math.hypot(dx, dy) || 1;
      kickPass(ball, player.x, player.y, dx / len, dy / len);
      teams.passReceiver = receiver;
      teams.controlled = receiver;
    } else {
      kickPass(ball, player.x, player.y, aim.x, aim.y);
      teams.passReceiver = null;
    }
    ball.lastTouch = 'home';
  } else if (input.shootPressed) {
    const aim = aimDirection(input, player.x, player.y);
    const distToGoal = Math.hypot(PITCH.right - player.x, (PITCH.top + PITCH.bottom) / 2 - player.y);
    const power = Math.max(0.45, Math.min(1, distToGoal / 420));
    kickShot(ball, player.x, player.y, aim.x, aim.y, power);
    ball.lastTouch = 'home';
  }
}

// Who picks up a loose ball, and who tackles a dribbler.
function resolvePossession(teams, ball, dt) {
  const players = allPlayers(teams);
  if (ball.owner) {
    // No tackles in the first 1.2 seconds after a kickoff: the restart
    // must be playable, not stolen before the player touches a key.
    if (teams.graceFrames > 0) return;
    // A tackle needs sustained contact: pressing wins the ball, it is not
    // stolen by brushing past. The controlled player tackles the same way.
    for (const p of players) {
      if (p.team === ball.owner.team || p.role === 'keeper') continue;
      const d = Math.hypot(p.x - ball.owner.x, p.y - ball.owner.y);
      if (d < TACKLE_RADIUS) {
        p.tackleClock += dt;
        if (p.tackleClock > 0.32) {
          ball.owner = p;
          ball.lastTouch = p.team;
          ball.kind = 'loose';
          ball.vx = 0; ball.vy = 0;
          p.tackleClock = 0;
          if (p.team === 'home') teams.controlled = p;
          teams.passReceiver = null;
        }
      } else {
        p.tackleClock = Math.max(0, p.tackleClock - dt * 2);
      }
    }
    return;
  }
  if (ballSpeed(ball) > 560) return; // too fast to trap: it runs past
  // A fresh kick travels 50 pixels before anyone may trap it, so the
  // kicker never instantly re-traps their own pass at their feet.
  if (ball.kickX !== null && Math.hypot(ball.x - ball.kickX, ball.y - ball.kickY) < 50) return;
  const receiver = teams.passReceiver;
  const candidates = receiver ? [receiver, ...players] : players;
  for (const p of candidates) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < CONTROL_RADIUS) {
      ball.owner = p;
      ball.lastTouch = p.team;
      ball.kind = 'loose';
      ball.vx = 0; ball.vy = 0;
      if (p.team === 'home') teams.controlled = p;
      teams.passReceiver = null;
      return;
    }
  }
}

export function updateTeams(teams, ball, input, dt, now) {
  // Switching happens once, when possession changes — never every frame,
  // or control flickers between players while the ball is loose.
  if (ball.owner !== teams.prevOwner) {
    teams.prevOwner = ball.owner;
    if (ball.owner && ball.owner.team === 'home') {
      teams.controlled = ball.owner;
    } else if (!ball.owner || ball.owner.team !== 'home') {
      teams.controlled = nearestPlayer(teams.home, ball.x, ball.y);
    }
  }
  if (teams.graceFrames > 0) teams.graceFrames -= 1;
  updateControlledPlayer(teams.controlled, teams, ball, input, dt);
  for (const player of allPlayers(teams)) {
    if (player === teams.controlled) continue;
    updateAiPlayer(player, teams, ball, dt, now);
  }
  resolvePossession(teams, ball, dt);
}

// Reset everyone to formation spots for a kickoff, ball at the centre.
export function resetForKickoff(teams, ball, possessingTeam) {
  const pitchW = PITCH.right - PITCH.left;
  const pitchH = PITCH.bottom - PITCH.top;
  for (let i = 0; i < TEAM_SIZE; i++) {
    const hs = FORMATION_HOME[i];
    teams.home[i].x = PITCH.left + hs.x * pitchW;
    teams.home[i].y = PITCH.top + hs.y * pitchH;
    teams.home[i].stamina = STAMINA.max;
    teams.home[i].tackleClock = 0;
    const as = FORMATION_AWAY[i];
    teams.away[i].x = PITCH.left + as.x * pitchW;
    teams.away[i].y = PITCH.top + as.y * pitchH;
    teams.away[i].stamina = STAMINA.max;
    teams.away[i].tackleClock = 0;
  }
  const cx = (PITCH.left + PITCH.right) / 2;
  const cy = (PITCH.top + PITCH.bottom) / 2;
  placeBallAt(ball, cx, cy);
  const starter = possessingTeam === 'away' ? teams.away[3] : teams.home[3];
  // The kickoff taker stands on the centre spot, ball at his feet: the
  // first frame (and the kickoff screenshot) must not show the ball
  // sitting 70 px away from its carrier at the centre circle.
  starter.x = cx;
  starter.y = cy;
  ball.owner = starter;
  ball.lastTouch = possessingTeam;
  teams.controlled = possessingTeam === 'away' ? teams.home[3] : starter;
  teams.passReceiver = null;
  teams.prevOwner = starter;
  teams.graceFrames = 72;
}

function placeBallAt(ball, x, y) {
  ball.x = x; ball.y = y;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.owner = null; ball.kind = 'loose'; ball.trail = [];
  ball.kickX = null; ball.kickY = null;
}
