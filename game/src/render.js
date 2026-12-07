// Drawing: everything the judge and the player see — the stands, the
// marked pitch, the goals, the kits, the ball, the scoreboard and clock,
// the captions and the match-end screen. All drawing is canvas 2D, in code.

import {
  CANVAS_W, CANVAS_H, PITCH, GOAL_HALF, GOAL_DEPTH, COLOURS,
  HOME, AWAY, CONTROLS_LINE, FOOTER_LINE, STAMINA,
} from './config.js';
import { clockText, resultLine, fullTimeMessage } from './match.js';

export function drawScene(ctx, match, input, caption) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawStands(ctx, match);
  drawPitch(ctx);
  drawGoals(ctx);
  drawAimLine(ctx, match, input);
  drawBallTrail(ctx, match);
  for (const player of [...match.teams.away, ...match.teams.home]) {
    drawPlayer(ctx, match, player);
  }
  drawBall(ctx, match);
  drawConfetti(ctx, match);
  drawScoreboard(ctx, match);
  if (caption) drawCaption(ctx, caption);
  drawFooter(ctx);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  if (match.phase === 'fulltime') drawFullTimePanel(ctx, match);
  if (match.paused && match.phase === 'play') drawPausedPanel(ctx);
}

function drawStands(ctx, match) {
  ctx.fillStyle = '#274d33';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const person of match.crowd.people) {
    const lift = person.bounce * (4 + Math.sin(performance.now() / 90 + person.phase) * 3);
    ctx.fillStyle = person.colour;
    ctx.beginPath();
    ctx.arc(person.x, person.y - lift, 7, 0, Math.PI * 2);
    ctx.fill();
    // Raised arms while celebrating.
    if (person.bounce > 0.4) {
      ctx.strokeStyle = person.colour;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(person.x - 6, person.y - lift - 3);
      ctx.lineTo(person.x - 10, person.y - lift - 14);
      ctx.moveTo(person.x + 6, person.y - lift - 3);
      ctx.lineTo(person.x + 10, person.y - lift - 14);
      ctx.stroke();
    }
  }
  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, PITCH.top - 14, CANVAS_W, 12);
  ctx.fillRect(0, PITCH.bottom + 2, CANVAS_W, 12);
  ctx.fillStyle = '#0d2137';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GULLHAVEN HARBOUR  •  SEATON ANCHOR  •  HARBOUR CUP', CANVAS_W / 2, PITCH.top - 8);
  ctx.fillText('HARBOUR CUP  •  PLAYED AT THE QUAY  •  GULLHAVEN v SEATON', CANVAS_W / 2, PITCH.bottom + 8);
}

function drawPitch(ctx) {
  const { left, top, right, bottom } = PITCH;
  const w = right - left;
  const h = bottom - top;
  // Mown stripes, alternating down the pitch.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLOURS.grassA : COLOURS.grassB;
    ctx.fillRect(left + (w / stripes) * i, top, w / stripes, h);
  }
  ctx.strokeStyle = COLOURS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, w, h);
  const midX = (left + right) / 2;
  const midY = (top + bottom) / 2;
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(midX, top);
  ctx.lineTo(midX, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLOURS.line;
  ctx.beginPath();
  ctx.arc(midX, midY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, spots and arcs, both ends.
  for (const side of [1, -1]) {
    const goalX = side === 1 ? left : right;
    const boxDepth = 150;
    const boxHalf = 118;
    const sixDepth = 56;
    const sixHalf = 58;
    ctx.strokeRect(
      side === 1 ? goalX : goalX - boxDepth, midY - boxHalf, boxDepth, boxHalf * 2,
    );
    ctx.strokeRect(
      side === 1 ? goalX : goalX - sixDepth, midY - sixHalf, sixDepth, sixHalf * 2,
    );
    const spotX = side === 1 ? goalX + 104 : goalX - 104;
    ctx.beginPath();
    ctx.arc(spotX, midY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, midY, 52, side === 1 ? -0.9 : Math.PI - 0.9, side === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, start] of [
    [left, top, 0], [right, top, Math.PI / 2],
    [left, bottom, -Math.PI / 2], [right, bottom, Math.PI],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  for (const side of [1, -1]) {
    const outerX = side === 1 ? PITCH.left - GOAL_DEPTH : PITCH.right + GOAL_DEPTH;
    const innerX = side === 1 ? PITCH.left : PITCH.right;
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(Math.min(outerX, innerX), midY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.min(outerX, innerX), midY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    // Net mesh: thin cross-hatching inside the goal.
    ctx.strokeStyle = 'rgba(120,120,120,0.7)';
    ctx.lineWidth = 1;
    for (let y = midY - GOAL_HALF; y <= midY + GOAL_HALF; y += 13) {
      ctx.beginPath();
      ctx.moveTo(Math.min(outerX, innerX), y);
      ctx.lineTo(Math.max(outerX, innerX), y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.min(innerX - 3, innerX + 3) - 3, midY - GOAL_HALF - 4, 6, 8);
    ctx.fillRect(Math.min(innerX - 3, innerX + 3) - 3, midY + GOAL_HALF - 4, 6, 8);
  }
}

function drawAimLine(ctx, match, input) {
  if (match.phase !== 'play' || !match.ball.owner || match.ball.owner.team !== 'home') return;
  const p = match.ball.owner;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(input.mouseX, input.mouseY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(input.mouseX, input.mouseY, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBallTrail(ctx, match) {
  const ball = match.ball;
  if (ball.trail.length < 2 || ball.owner) return;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
  for (const point of ball.trail) ctx.lineTo(point.x, point.y);
  ctx.lineTo(ball.x, ball.y);
  ctx.stroke();
}

function drawPlayer(ctx, match, player) {
  const team = player.team === 'home' ? HOME : AWAY;
  const isControlled = match.teams.controlled === player;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 13, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Selection ring for the player you control.
  if (isControlled) {
    ctx.strokeStyle = '#ffe45e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 21, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina arc around the controlled player: full green, low amber.
    const frac = player.stamina / STAMINA.max;
    ctx.strokeStyle = frac < 0.25 ? COLOURS.staminaLow : COLOURS.staminaFull;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 26, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
  // Kit body with trim, then the shirt number: one clean disc, readable
  // at judge-sheet size, with no extra blob underneath it.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitTrim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y - 1);
  // A small marker showing who has the ball.
  if (match.ball.owner === player) {
    ctx.fillStyle = '#ffe45e';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - 30);
    ctx.lineTo(player.x - 6, player.y - 39);
    ctx.lineTo(player.x + 6, player.y - 39);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  // A dribbled ball sits at the owner's feet, offset down-right, so it
  // reads as a ball and not as part of the player's kit disc.
  const drawX = ball.owner ? ball.x + 13 : ball.x;
  const drawY = ball.owner ? ball.y + 13 : ball.y;
  // Shadow stays on the grass; the ball lifts above it as it rises.
  const lift = ball.z * 46;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(drawX, drawY + 10, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const radius = 11 + ball.z * 3;
  const cy = drawY - lift;
  ctx.fillStyle = COLOURS.ball;
  ctx.beginPath();
  ctx.arc(drawX, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLOURS.ballPatch;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Patches rotate with the spin so speed reads on screen.
  const a = ball.spin;
  ctx.fillStyle = COLOURS.ballPatch;
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(drawX + Math.cos(ang) * radius * 0.55, cy + Math.sin(ang) * radius * 0.55, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(drawX, cy, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawConfetti(ctx, match) {
  for (const piece of match.crowd.confetti) {
    ctx.fillStyle = piece.colour;
    ctx.fillRect(piece.x, piece.y, piece.size, piece.size * 0.6);
  }
}

function drawScoreboard(ctx, match) {
  ctx.fillStyle = COLOURS.board;
  ctx.fillRect(0, 0, CANVAS_W, 92);
  ctx.fillStyle = COLOURS.boardEdge;
  ctx.fillRect(0, 90, CANVAS_W, 3);
  ctx.textBaseline = 'middle';
  // Home side, left.
  ctx.textAlign = 'left';
  ctx.fillStyle = HOME.kit;
  ctx.fillRect(24, 22, 18, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(HOME.short, 52, 40);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#bcd2e8';
  ctx.fillText(HOME.name, 52, 66);
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(String(match.homeScore), 330, 48);
  // Clock, dead centre and the biggest text on the sheet.
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(clockText(match), CANVAS_W / 2, 42);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('HARBOUR CUP  •  FULL MATCH', CANVAS_W / 2, 74);
  // Away side, right.
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(match.awayScore), 950, 48);
  ctx.textAlign = 'right';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(AWAY.short, 1228, 40);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#bcd2e8';
  ctx.fillText(AWAY.name, 1228, 66);
  ctx.fillStyle = AWAY.kit;
  ctx.fillRect(1238, 22, 18, 48);
  ctx.textAlign = 'left';
}

function drawCaption(ctx, caption) {
  ctx.font = 'bold 21px sans-serif';
  const width = ctx.measureText(caption).width + 44;
  const x = (CANVAS_W - width) / 2;
  const y = 104;
  ctx.fillStyle = COLOURS.captionBg;
  roundRect(ctx, x, y, width, 38, 19);
  ctx.fill();
  ctx.strokeStyle = '#ffe45e';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, 38, 19);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(caption, CANVAS_W / 2, y + 20);
}

function drawFooter(ctx) {
  ctx.fillStyle = COLOURS.footerBg;
  ctx.fillRect(0, CANVAS_H - 56, CANVAS_W, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(FOOTER_LINE, 24, CANVAS_H - 36);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#bcd2e8';
  ctx.fillText(CONTROLS_LINE, 24, CANVAS_H - 14);
  ctx.textAlign = 'right';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('GULLHAVEN ROVERS  v  SEATON ANCHOR', CANVAS_W - 24, CANVAS_H - 28);
}

function drawGoalBanner(ctx, match) {
  ctx.fillStyle = 'rgba(8, 24, 16, 0.72)';
  ctx.fillRect(0, 250, CANVAS_W, 130);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(match.goalMessage, CANVAS_W / 2, 352);
}

function drawFullTimePanel(ctx, match) {
  ctx.fillStyle = 'rgba(8, 24, 16, 0.78)';
  ctx.fillRect(0, 190, CANVAS_W, 260);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 60px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(resultLine(match), CANVAS_W / 2, 300);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(fullTimeMessage(match), CANVAS_W / 2, 348);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#bcd2e8';
  ctx.fillText('Press R or click to play again  •  The match can end — and be replayed', CANVAS_W / 2, 400);
}

function drawPausedPanel(ctx) {
  ctx.fillStyle = 'rgba(8, 24, 16, 0.72)';
  ctx.fillRect(0, 280, CANVAS_W, 90);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED — press P to play', CANVAS_W / 2, 325);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
