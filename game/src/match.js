// Match state: the clock, the score, kickoffs, goals and full time.
// One object holds the whole match; render and shots read it, never a copy.

import { MATCH_SECONDS, HOME, AWAY } from './config.js';
import { createBall, ballCrossedLine } from './ball.js';
import { createTeams, resetForKickoff } from './teams.js';
import { createCrowd, celebrateGoal } from './crowd.js';

export function createMatch(seed) {
  const teams = createTeams();
  const ball = createBall(640, 376);
  const match = {
    seed,
    teams,
    ball,
    crowd: createCrowd(seed),
    homeScore: 0,
    awayScore: 0,
    clock: MATCH_SECONDS,
    phase: 'play', // 'play' | 'goal' | 'fulltime' | 'paused'
    phaseTimer: 0,
    lastScorer: null,
    goalMessage: '',
    paused: false,
    startedAt: 0,
    goals: [],
  };
  resetForKickoff(teams, ball, 'home');
  return match;
}

// Count the clock down; at zero the match ends and the result stands.
export function updateMatchClock(match, dt) {
  if (match.phase !== 'play' || match.paused) return;
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.goalMessage = fullTimeMessage(match);
  }
}

export function fullTimeMessage(match) {
  if (match.homeScore > match.awayScore) return `${HOME.short} WIN ${match.homeScore}–${match.awayScore}`;
  if (match.awayScore > match.homeScore) return `${AWAY.short} WIN ${match.awayScore}–${match.homeScore}`;
  return `DRAW ${match.homeScore}–${match.awayScore}`;
}

export function resultLine(match) {
  return `${HOME.name} ${match.homeScore} – ${match.awayScore} ${AWAY.name}`;
}

// Check the goal line after the ball moves. A goal freezes play briefly
// for the celebration, then restarts with the conceding team kicking off.
export function checkForGoal(match, onGoal) {
  if (match.phase !== 'play') return;
  const scorer = ballCrossedLine(match.ball);
  if (!scorer) return;
  if (scorer === 'home') match.homeScore += 1;
  else match.awayScore += 1;
  match.lastScorer = scorer;
  match.phase = 'goal';
  match.phaseTimer = 2.2;
  const midY = 376;
  const goalX = scorer === 'home' ? 1232 : 48;
  celebrateGoal(match.crowd, goalX, midY);
  match.goalMessage = scorer === 'home'
    ? `GOAL! ${HOME.name} score — ${match.homeScore}–${match.awayScore}`
    : `GOAL! ${AWAY.name} score — ${match.homeScore}–${match.awayScore}`;
  match.goals.push({ scorer, home: match.homeScore, away: match.awayScore, at: MATCH_SECONDS - match.clock });
  if (onGoal) onGoal(scorer);
}

export function updateGoalPhase(match, dt) {
  if (match.phase !== 'goal') return;
  match.phaseTimer -= dt;
  if (match.phaseTimer <= 0) {
    const conceder = match.lastScorer === 'home' ? 'away' : 'home';
    resetForKickoff(match.teams, match.ball, conceder);
    match.phase = 'play';
  }
}

export function restartMatch(match) {
  match.homeScore = 0;
  match.awayScore = 0;
  match.clock = MATCH_SECONDS;
  match.phase = 'play';
  match.phaseTimer = 0;
  match.lastScorer = null;
  match.goalMessage = '';
  match.goals = [];
  match.paused = false;
  resetForKickoff(match.teams, match.ball, 'home');
}

export function clockText(match) {
  const total = Math.max(0, Math.ceil(match.clock));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function scoreText(match) {
  return `${match.homeScore} – ${match.awayScore}`;
}
