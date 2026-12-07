// The crowd: rows of supporters around the pitch who jump and wave when a
// goal goes in, plus confetti over the goal and a cheer made with WebAudio
// oscillators — no audio files, nothing loaded over the network.

import { COLOURS, PITCH } from './config.js';
import { makeSeededRandom } from './random.js';

export function createCrowd(seed) {
  const random = makeSeededRandom(seed * 7919 + 13);
  const palette = [COLOURS.crowdA, COLOURS.crowdB, COLOURS.crowdC, COLOURS.crowdD];
  const people = [];
  // Stands along the top and bottom edges, outside the pitch markings.
  for (let x = 30; x < 1255; x += 26) {
    people.push(makePerson(random, palette, x, 22 + random() * 18, 0));
    people.push(makePerson(random, palette, x, 668 + random() * 18, 1));
  }
  for (let y = 120; y < 640; y += 30) {
    people.push(makePerson(random, palette, 14 + random() * 10, y, 2));
    people.push(makePerson(random, palette, 1256 + random() * 10, y, 3));
  }
  return {
    people,
    excitement: 0, // 0 calm .. 1 full celebration; decays back to calm
    confetti: [],
    cheerUntil: 0,
  };
}

function makePerson(random, palette, x, y, side) {
  return {
    x, y, side,
    colour: palette[Math.floor(random() * palette.length)],
    phase: random() * Math.PI * 2,
    bounce: 0,
    armUp: random() > 0.5,
  };
}

// Start the goal celebration: crowd jumps, confetti falls over the goal.
export function celebrateGoal(crowd, goalX, goalY) {
  crowd.excitement = 1;
  crowd.confetti = [];
  for (let i = 0; i < 90; i++) {
    crowd.confetti.push({
      x: goalX + (Math.random() - 0.5) * 320,
      y: goalY - 60 - Math.random() * 160,
      vy: 60 + Math.random() * 90,
      sway: Math.random() * Math.PI * 2,
      colour: ['#ffd23f', '#ff5a5a', '#7be382', '#4fc3f7', '#ffffff'][i % 5],
      size: 4 + Math.random() * 5,
    });
  }
}

export function updateCrowd(crowd, dt, now) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.35);
  for (const person of crowd.people) {
    const target = crowd.excitement > 0.05 ? 1 : 0;
    person.bounce += (target - person.bounce) * Math.min(1, dt * 6);
  }
  for (const piece of crowd.confetti) {
    piece.y += piece.vy * dt;
    piece.sway += dt * 3;
    piece.x += Math.sin(piece.sway) * 18 * dt;
  }
  crowd.confetti = crowd.confetti.filter((p) => p.y < PITCH.bottom + 40);
  crowd.cheerUntil = Math.max(crowd.cheerUntil, now);
}

// A crowd roar built from detuned oscillators and filtered noise, generated
// in code at goal time. Browsers need a user gesture first; if audio is
// blocked the game simply stays silent and nothing else changes.
let audioCtx = null;
export function playCrowdCheer() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    const duration = 1.6;
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const envelope = Math.sin(Math.PI * Math.min(1, t * 1.15));
      data[i] = (Math.random() * 2 - 1) * envelope * 0.5;
    }
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.6;
    const gain = audioCtx.createGain();
    gain.gain.value = 0.35;
    source.connect(filter).connect(gain).connect(audioCtx.destination);
    source.start();
    // A short whistle over the roar: two rising tones, then silence.
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2100, audioCtx.currentTime);
    osc.frequency.setValueAtTime(2600, audioCtx.currentTime + 0.25);
    const whistleGain = audioCtx.createGain();
    whistleGain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    whistleGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.7);
    osc.connect(whistleGain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.7);
  } catch (_err) {
    // No audio device or autoplay blocked: the visual celebration still plays.
  }
}
