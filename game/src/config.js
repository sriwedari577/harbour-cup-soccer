// Harbour Cup — every tunable number for the match lives here, and nowhere else.
// The game is "Harbour Cup: Gullhaven Rovers v Seaton Anchor": two fictional
// harbour-town clubs, invented for this game. No real club, player or game is named.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pitch sits below the scoreboard bar and above the footer strip, so the
// judge sheet always shows pitch, goals, scoreboard and clock in one frame.
export const PITCH = { left: 48, top: 104, right: 1232, bottom: 648 };
export const GOAL_HALF = 52; // half the width of a goal mouth, in pitch pixels
export const GOAL_DEPTH = 26;

export const MATCH_SECONDS = 90; // a full Harbour Cup match lasts 1:30
export const TEAM_SIZE = 5; // 5-a-side: goalkeeper + 2 defenders + 2 forwards

export const HOME = {
  name: 'Gullhaven Rovers',
  short: 'GUL',
  kit: '#0e7c7b',
  kitTrim: '#ffffff',
  shorts: '#0b3d3a',
  skin: ['#f2c89b', '#e8b07d', '#8a5a3b', '#f2c89b', '#6b4423'],
};
export const AWAY = {
  name: 'Seaton Anchor',
  short: 'SEA',
  kit: '#d94f30',
  kitTrim: '#ffe9a8',
  shorts: '#3a2a2a',
  skin: ['#e8b07d', '#6b4423', '#f2c89b', '#8a5a3b', '#e8b07d'],
};

export const COLOURS = {
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: '#f4fff4',
  board: '#0d2137',
  boardEdge: '#ffffff',
  crowdA: '#e8e4da',
  crowdB: '#c94f4f',
  crowdC: '#3f6ea8',
  crowdD: '#e8b93f',
  ball: '#ffffff',
  ballPatch: '#1c1c1c',
  captionBg: 'rgba(8, 24, 16, 0.88)',
  footerBg: '#0d2137',
  staminaFull: '#7be382',
  staminaLow: '#ffb02e',
};

// Kickoff / formation spots, as fractions of the pitch (x across, y down).
// Home attacks right, away attacks left. Numbers are shirt numbers.
export const FORMATION_HOME = [
  { n: 1, role: 'keeper', x: 0.06, y: 0.5 },
  { n: 4, role: 'defender', x: 0.28, y: 0.3 },
  { n: 5, role: 'defender', x: 0.28, y: 0.7 },
  { n: 9, role: 'forward', x: 0.44, y: 0.38 },
  { n: 10, role: 'forward', x: 0.44, y: 0.62 },
];
export const FORMATION_AWAY = [
  { n: 1, role: 'keeper', x: 0.94, y: 0.5 },
  { n: 4, role: 'defender', x: 0.72, y: 0.3 },
  { n: 5, role: 'defender', x: 0.72, y: 0.7 },
  { n: 9, role: 'forward', x: 0.56, y: 0.38 },
  { n: 10, role: 'forward', x: 0.56, y: 0.62 },
];

export const SPEEDS = {
  walk: 175, // pitch pixels per second for the controlled player
  sprint: 268,
  teammate: 158,
  opponent: 168,
  keeper: 150,
  ballFriction: 0.25, // fraction of ball speed kept after one second rolling
  passSpeed: 520,
  shotSpeed: 760,
  aiShotSpeed: 640,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 34, // per second while sprinting
  recover: 20, // per second while not sprinting
  tiredBelow: 25, // below this the player is visibly slower
};

// How far a pass or shot may travel before it is a different kind of ball.
export const CONTROL_RADIUS = 30;
export const TACKLE_RADIUS = 26;

export const CONTROLS_LINE =
  'WASD / arrows move  •  Mouse aims  •  Click = pass  •  Space = shoot  •  Shift = sprint  •  P pause  •  R restart';
export const FOOTER_LINE =
  '5 v 5  •  90-second match  •  Pass, press, sprint on stamina — shape the move, do not chase the ball';
