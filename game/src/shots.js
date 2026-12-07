// Deterministic screenshot states. Each state is built by placing the
// players and the ball through the match's own reset and positioning
// helpers, then freezing the clock, so a screenshot is a real render of
// the same code path the player sees — never a hand-drawn picture.
// Query: ?shot=start|buildup|goal|fulltime&seed=1

import { PITCH } from './config.js';
import { createMatch, restartMatch } from './match.js';
import { celebrateGoal } from './crowd.js';

export const SHOT_CAPTIONS = {
  start: 'KICK-OFF — Gullhaven Rovers v Seaton Anchor, 90 seconds, winner takes the Harbour Cup',
  buildup: 'THROUGH-BALL → No. 10 runs in behind — sprint, but watch the stamina ring',
  goal: 'SHOT RISES → BALL CROSSES THE LINE — the crowd erupts',
  fulltime: 'FULL TIME — the match ends, the result stands, press R to go again',
};

export function applyShotState(match, shot, seed) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  // The main loop freezes screenshot states itself (shotFrozen), so a
  // frozen frame never shows the PAUSED panel: the frame is the state.

  if (shot === 'start') {
    restartMatch(match);
    match.clock = 90;
    return SHOT_CAPTIONS.start;
  }

  if (shot === 'buildup') {
    restartMatch(match);
    match.clock = 54; // 0:54 left: a move built patiently, not chased
    const { home, away } = match.teams;
    // A mid-attack shape: ball with No. 10 high, No. 9 making the run,
    // defenders pressing, keeper set. Positions are pitch fractions.
    const place = (player, fx, fy) => {
      player.x = PITCH.left + fx * (PITCH.right - PITCH.left);
      player.y = PITCH.top + fy * (PITCH.bottom - PITCH.top);
    };
    place(home[0], 0.08, 0.5);
    place(home[1], 0.42, 0.28);
    place(home[2], 0.40, 0.68);
    place(home[3], 0.62, 0.44);
    place(home[4], 0.74, 0.62);
    place(away[0], 0.93, 0.5);
    place(away[1], 0.70, 0.34);
    place(away[2], 0.68, 0.66);
    place(away[3], 0.58, 0.52);
    place(away[4], 0.52, 0.30);
    const carrier = home[3];
    match.ball.owner = carrier;
    match.ball.x = carrier.x;
    match.ball.y = carrier.y;
    match.ball.lastTouch = 'home';
    match.teams.controlled = carrier;
    carrier.stamina = 58; // mid-sprint: the stamina ring reads amber-green
    home[4].stamina = 88;
    // A pass already travelling to the runner, drawn by the same trail code.
    match.ball.trail = [
      { x: carrier.x - 90, y: carrier.y + 26 },
      { x: carrier.x - 45, y: carrier.y + 12 },
    ];
    return SHOT_CAPTIONS.buildup;
  }

  if (shot === 'goal') {
    restartMatch(match);
    match.clock = 41;
    match.homeScore = 1;
    match.awayScore = 0;
    match.phase = 'goal';
    match.phaseTimer = 2.2;
    match.lastScorer = 'home';
    match.goalMessage = 'GOAL! Gullhaven Rovers score — 1–0';
    const { home, away } = match.teams;
    const place = (player, fx, fy) => {
      player.x = PITCH.left + fx * (PITCH.right - PITCH.left);
      player.y = PITCH.top + fy * (PITCH.bottom - PITCH.top);
    };
    place(home[0], 0.10, 0.5);
    place(home[1], 0.55, 0.30);
    place(home[2], 0.52, 0.70);
    place(home[3], 0.86, 0.46);
    place(home[4], 0.80, 0.60);
    place(away[0], 0.94, 0.52);
    place(away[1], 0.82, 0.36);
    place(away[2], 0.80, 0.64);
    place(away[3], 0.70, 0.50);
    place(away[4], 0.64, 0.28);
    // The ball is just inside the right-hand goal line, on the green and
    // clear of the white net frame and the keeper, still rising from the
    // shot: a white ball against the white frame read as a smudge, so it
    // sits 30 px inside the line with its trail crossing into the net.
    match.ball.owner = null;
    match.ball.x = PITCH.right - 30;
    match.ball.y = midY - 8;
    match.ball.z = 0.35;
    match.ball.vz = 0.4;
    match.ball.kind = 'shot';
    match.ball.lastTouch = 'home';
    match.ball.trail = [
      { x: PITCH.right - 190, y: midY + 30 },
      { x: PITCH.right - 120, y: midY + 12 },
      { x: PITCH.right - 55, y: midY - 2 },
    ];
    celebrateGoal(match.crowd, PITCH.right, midY);
    match.crowd.excitement = 1;
    return SHOT_CAPTIONS.goal;
  }

  if (shot === 'fulltime') {
    restartMatch(match);
    match.clock = 0;
    match.homeScore = 2;
    match.awayScore = 1;
    match.phase = 'fulltime';
    match.goalMessage = 'GUL WIN 2–1';
    const { home } = match.teams;
    const place = (player, fx, fy) => {
      player.x = PITCH.left + fx * (PITCH.right - PITCH.left);
      player.y = PITCH.top + fy * (PITCH.bottom - PITCH.top);
    };
    place(home[0], 0.08, 0.5);
    place(home[1], 0.30, 0.32);
    place(home[2], 0.30, 0.68);
    place(home[3], 0.50, 0.42);
    place(home[4], 0.50, 0.58);
    match.ball.owner = home[3];
    match.ball.x = home[3].x;
    match.ball.y = home[3].y;
    match.teams.controlled = home[3];
    // The full-time panel covers the whole centre band, so a ball left
    // with its owner would be invisible in this shot: rest it loose on
    // the open pitch below the panel, where the shot still shows a ball.
    match.ball.owner = null;
    match.ball.x = (PITCH.left + PITCH.right) / 2;
    match.ball.y = PITCH.bottom - 40;
    match.ball.kind = 'loose';
    match.ball.trail = [];
    return SHOT_CAPTIONS.fulltime;
  }

  // Unknown shot name: plain kickoff, so the page never shows a blank frame.
  restartMatch(match);
  return SHOT_CAPTIONS.start;
}

export function readShotFromUrl(search) {
  const params = new URLSearchParams(search);
  return {
    shot: params.get('shot') || null,
    seed: Number(params.get('seed') || '1') || 1,
  };
}

export function buildShotMatch(shot, seed) {
  const match = createMatch(seed);
  const caption = applyShotState(match, shot, seed);
  return { match, caption };
}
