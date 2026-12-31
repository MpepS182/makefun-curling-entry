import { VIEW, HOUSE, HACK, HOG_X, STONE_R, STONES_PER_END, ENDS, MIN_SPEED, MAX_SPEED } from './config.js';
import { makeStone, stepStones, allStopped, speedOf } from './physics.js';
import { planRivalShot, shotStone } from './ai.js';
import { drawScene } from './render.js';
import * as sfx from './sound.js';
import { collide } from './physics.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const scene = new URLSearchParams(location.search).get('scene');

const g = {
  phase: 'title', stones: [], turn: 0, hammer: 1, end: 1,
  score: [0, 0], endScores: [], left: [STONES_PER_END, STONES_PER_END],
  aim: { x: HOUSE.x, y: HOUSE.y }, spin: 0.6, power: 0, charging: false,
  sweeping: false, activeStone: null, shotStone: null, banner: '', time: 0,
  wait: 0, mouseDown: false,
};
collide.onClick = (v) => sfx.click(v);

function startMatch() {
  g.score = [0, 0]; g.endScores = []; g.end = 1; g.hammer = 1;
  startEnd();
}
function startEnd() {
  g.stones = []; g.left = [STONES_PER_END, STONES_PER_END];
  g.turn = 1 - g.hammer; // hammer throws last
  g.phase = 'aim'; g.banner = `END ${g.end} — ${g.hammer === 0 ? 'YOU HAVE' : 'RIVAL HAS'} THE HAMMER 🔨`;
  g.wait = 1.6;
  maybeRival();
}
function maybeRival() {
  if (g.phase === 'aim' && g.turn === 1 && g.wait <= 0) {
    g.phase = 'rivalAim'; g.wait = 0.9;
  }
}
function throwStone(team, vx, vy, spin) {
  const s = shotStone(team, { vx, vy, spin });
  g.stones.push(s); g.activeStone = s; g.left[team]--;
  g.phase = 'sliding'; g.sweeping = false;
  sfx.release();
}
function playerThrow() {
  const dx = g.aim.x - HACK.x, dy = g.aim.y - HACK.y;
  const ang = Math.atan2(dy, dx);
  const speed = MIN_SPEED + g.power * (MAX_SPEED - MIN_SPEED);
  throwStone(0, Math.cos(ang) * speed, Math.sin(ang) * speed, g.spin);
}
function settleTurn() {
  // Hog-line rule: a thrown stone that never crossed, touching nothing, is out.
  const s = g.activeStone;
  if (s && s.live && s.x < HOG_X && g.stones.filter((o) => o.live).length === 1) {
    s.live = false; g.banner = 'HOGGED! Stone removed.'; g.wait = 1.2; sfx.thud();
  }
  g.activeStone = null; g.sweeping = false;
  updateShot();
  if (g.left[0] === 0 && g.left[1] === 0) return finishEnd();
  g.turn = g.left[1 - g.turn] > 0 ? 1 - g.turn : g.turn;
  g.phase = 'aim';
  if (g.turn === 1) { g.phase = 'rivalAim'; g.wait = Math.max(g.wait, 0.8); }
}
function updateShot() {
  const live = g.stones.filter((s) => s.live);
  g.shotStone = live.length
    ? live.reduce((best, s) => (dist(s) < dist(best) ? s : best))
    : null;
}
const dist = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);

export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => s.live && dist(s) <= HOUSE.rings[0] + STONE_R);
  if (!inHouse.length) return [0, 0];
  const sorted = [...inHouse].sort((a, b) => dist(a) - dist(b));
  const winner = sorted[0].team;
  const rivalBest = Math.min(...sorted.filter((s) => s.team !== winner).map(dist), Infinity);
  const points = sorted.filter((s) => s.team === winner && dist(s) < rivalBest).length;
  return winner === 0 ? [points, 0] : [0, points];
}
function finishEnd() {
  const [a, b] = scoreEnd(g.stones);
  g.endScores.push([a, b]); g.score[0] += a; g.score[1] += b;
  if (a > 0) g.hammer = 1; else if (b > 0) g.hammer = 0; // blank end: hammer stays
  g.banner = a === b ? `END ${g.end}: BLANK END` : `END ${g.end}: ${a > b ? 'YOU' : 'RIVAL'} SCORE ${Math.max(a, b)}`;
  if (a > b) sfx.chime();
  g.phase = 'endPause'; g.wait = 2.6;
}

function update(dt) {
  g.time += dt;
  if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0 && g.phase !== 'endPause') g.banner = ''; }
  if (g.phase === 'rivalAim' && g.wait <= 0) {
    g.banner = '';
    const plan = planRivalShot(g.stones);
    throwStone(1, plan.vx, plan.vy, plan.spin);
  }
  if (g.charging) g.power = Math.min(1, g.power + dt * 0.85);
  if (g.phase === 'sliding') {
    g.sweeping = g.mouseDown || keys.has(' ');
    const sweepTeam = g.sweeping && g.activeStone && g.activeStone.team === 0 ? 0 : -1;
    for (let i = 0; i < 3; i++) stepStones(g.stones, dt / 3, sweepTeam);
    updateShot();
    if (allStopped(g.stones)) settleTurn();
  }
  if (g.phase === 'endPause' && g.wait <= 0) {
    g.banner = '';
    if (g.end >= ENDS) g.phase = 'matchEnd';
    else { g.end++; startEnd(); }
  }
  if (g.phase === 'aim' && g.turn === 1) maybeRival();
}

// ---- input ---------------------------------------------------------------
const keys = new Set();
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * VIEW.w / r.width, y: (e.clientY - r.top) * VIEW.h / r.height };
}
canvas.addEventListener('pointermove', (e) => { g.aim = toGame(e); });
canvas.addEventListener('pointerdown', (e) => {
  g.aim = toGame(e); g.mouseDown = true;
  if (g.phase === 'title') startMatch();
  else if (g.phase === 'matchEnd') startMatch();
  else if (g.phase === 'aim' && g.turn === 0 && g.wait <= 0) { g.charging = true; g.power = 0; }
});
window.addEventListener('pointerup', () => {
  g.mouseDown = false;
  if (g.charging) { g.charging = false; playerThrow(); }
});
window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key.toLowerCase() === 'a') g.spin = Math.max(-1, g.spin - 0.35);
  if (e.key.toLowerCase() === 'd') g.spin = Math.min(1, g.spin + 0.35);
  if (e.key.toLowerCase() === 'm') sfx.toggleMute();
  if (e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

// ---- screenshot scenes: real game states, set up for the camera ----------
function place(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y); s.thrown = true; s.angle = angle;
  g.stones.push(s); return s;
}
function setupScene(name) {
  g.score = [3, 2]; g.endScores = [[2, 0], [1, 2]]; g.end = 3; g.hammer = 0;
  g.left = [2, 3];
  place(0, HOUSE.x - 18, HOUSE.y - 26, 0.7);
  place(1, HOUSE.x + 44, HOUSE.y + 30, -0.5);
  place(0, HOUSE.x - 96, HOUSE.y + 64, 1.9);
  place(1, HOUSE.x - 210, HOUSE.y - 12, 0.2);       // guard
  place(1, HOUSE.x + 88, HOUSE.y - 72, 2.6);
  place(0, HOUSE.x - 150, HOUSE.y - 118, -1.2);
  updateShot();
  if (name === 'aim') { g.phase = 'aim'; g.turn = 0; g.aim = { x: HOUSE.x - 30, y: HOUSE.y - 40 }; g.spin = 0.7; g.charging = true; g.power = 0.62; }
  if (name === 'slide') {
    g.phase = 'sliding'; g.turn = 0; g.left = [1, 3];
    const s = place(0, 560, HOUSE.y + 58, 0.9);
    s.vx = 330; s.vy = -38; s.spin = 0.7;
    for (let i = 0; i < 46; i++) s.trail.push({ x: 560 - i * 9, y: HOUSE.y + 58 + i * 1.15, a: 0.5 - i * 0.008 });
    g.activeStone = s; g.sweeping = true; g.mouseDown = true;
    g.banner = 'SWEEP IT HOME!';
  }
  if (name === 'end') {
    g.phase = 'endPause'; g.wait = 99; g.left = [0, 0];
    g.banner = 'END 3: YOU SCORE 2';
  }
  if (name === 'title') { g.phase = 'title'; }
}
if (scene) setupScene(scene);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!scene || scene === 'slide') update(dt);
  if (scene === 'slide') { g.sweeping = true; g.banner = 'SWEEP IT HOME!'; }
  drawScene(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
