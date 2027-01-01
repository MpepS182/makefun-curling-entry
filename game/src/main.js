import { VIEW, HOUSE, HACK, HOG_X, STONE_R, STONES_PER_END, ENDS, MIN_SPEED, MAX_SPEED } from './config.js';
import { makeStone, stepStones, allStopped, speedOf, collide } from './physics.js';
import { planRivalShot, shotStone, LEVELS } from './ai.js';
import { drawScene } from './render.js';
import * as sfx from './sound.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const scene = new URLSearchParams(location.search).get('scene');

const g = {
  phase: 'title', stones: [], turn: 0, hammer: 1, end: 1,
  score: [0, 0], endScores: [], left: [STONES_PER_END, STONES_PER_END],
  aim: { x: HOUSE.x, y: HOUSE.y }, spin: 0.6, power: 0, charging: false,
  sweeping: false, activeStone: null, shotStone: null, banner: '', time: 0,
  wait: 0, mouseDown: false, difficulty: 1, call: '',
  particles: [], rings: [], confetti: [],
  camera: { x: VIEW.w / 2, y: VIEW.h / 2, zoom: 1 },
  stamina: 1, delivery: 0, sweepTick: 0, toast: '', toastT: 0,
  stats: { shots: 0, impacts: 0, inHouse: 0, best: null },
  prediction: null,
};

function burst(x, y, n, color, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 0.5 + Math.random() * 0.5, max: 1, r: 1.5 + Math.random() * 2.6, color,
    });
  }
}
function celebrate() {
  const colors = ['#e33f4e', '#2f7fe0', '#ffc400', '#37c978', '#ffffff'];
  for (let i = 0; i < 130; i++) {
    g.confetti.push({
      x: Math.random() * VIEW.w, y: -20 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
      rot: Math.random() * 7, vr: (Math.random() - 0.5) * 9,
      w: 6 + Math.random() * 7, color: colors[i % colors.length],
    });
  }
}
collide.onClick = (v, x, y, crossTeam) => {
  sfx.click(v);
  burst(x, y, Math.round(6 + v * 22), 'rgba(230,245,255,.95)', 90 + v * 170);
  g.rings.push({ x, y, r: STONE_R, a: 0.75 });
  if (crossTeam && v > 0.25) g.stats.impacts++;
};

function toast(text, secs = 3.2) { g.toast = text; g.toastT = secs; }

function startMatch() {
  g.score = [0, 0]; g.endScores = []; g.end = 1; g.hammer = 1;
  g.stats = { shots: 0, impacts: 0, inHouse: 0, best: null };
  startEnd();
  toast('Aim with the mouse — the dotted line previews your stone\'s path.');
}
function startEnd() {
  g.stones = []; g.left = [STONES_PER_END, STONES_PER_END];
  g.turn = 1 - g.hammer; // hammer throws last
  g.phase = 'aim'; g.banner = `END ${g.end} — ${g.hammer === 0 ? 'YOU HAVE' : 'RIVAL HAS'} THE HAMMER`;
  g.wait = 1.6; g.stamina = 1;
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
  g.phase = 'sliding'; g.sweeping = false; g.delivery = 1;
  burst(HACK.x + 14, HACK.y + 16, 12, 'rgba(220,240,255,.9)', 70);
  sfx.release();
}
export function callForPower(p) {
  return p < 0.34 ? 'GUARD WEIGHT' : p < 0.62 ? 'DRAW WEIGHT' : p < 0.82 ? 'HIT WEIGHT' : 'TAKEOUT WEIGHT';
}
function playerThrow() {
  const dx = g.aim.x - HACK.x, dy = g.aim.y - HACK.y;
  const ang = Math.atan2(dy, dx);
  const speed = MIN_SPEED + g.power * (MAX_SPEED - MIN_SPEED);
  g.call = callForPower(g.power);
  g.stats.shots++;
  throwStone(0, Math.cos(ang) * speed, Math.sin(ang) * speed, g.spin);
  toast('Hold SPACE or the mouse to sweep — sweeping carries the stone farther and straighter.', 2.6);
}
function settleTurn() {
  const s = g.activeStone;
  if (s && s.live && s.x < HOG_X && g.stones.filter((o) => o.live).length === 1) {
    s.live = false; g.banner = 'HOGGED! Stone removed.'; g.wait = 1.2; sfx.thud();
  }
  if (s && s.team === 0 && s.live) {
    const d = dist(s);
    if (d <= HOUSE.rings[0] + STONE_R) g.stats.inHouse++;
    if (g.stats.best === null || d < g.stats.best) g.stats.best = Math.round(d);
  }
  g.activeStone = null; g.sweeping = false; g.call = '';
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
  if (a > 0) g.hammer = 1; else if (b > 0) g.hammer = 0;
  g.banner = a === b ? `END ${g.end}: BLANK END` : `END ${g.end}: ${a > b ? 'YOU' : 'RIVAL'} SCORE ${Math.max(a, b)}`;
  if (a > b) { sfx.cheer(); celebrate(); }
  g.phase = 'endPause'; g.wait = 2.8;
}

// Simulate the throw the player is lining up, on cloned stones, so the
// dotted preview and ghost landing spot match the real physics.
function computePrediction() {
  if (g.phase !== 'aim' || g.turn !== 0) { g.prediction = null; return; }
  const power = g.charging ? g.power : 0.55;
  const dx = g.aim.x - HACK.x, dy = g.aim.y - HACK.y;
  const ang = Math.atan2(dy, dx);
  const speed = MIN_SPEED + power * (MAX_SPEED - MIN_SPEED);
  const clones = g.stones.filter((s) => s.live).map((s) => ({ ...s, trail: [] }));
  const probe = shotStone(0, { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, spin: g.spin });
  clones.push(probe);
  const path = [];
  for (let i = 0; i < 720; i++) {
    stepStones(clones, 1 / 60, -1);
    if (i % 3 === 0) path.push({ x: probe.x, y: probe.y });
    if (allStopped(clones)) break;
  }
  g.prediction = { path, end: { x: probe.x, y: probe.y, live: probe.live }, power };
}

function updateFx(dt) {
  for (const p of g.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 260 * dt; p.vx *= (1 - 1.6 * dt);
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const r of g.rings) { r.r += 95 * dt; r.a -= 1.7 * dt; }
  g.rings = g.rings.filter((r) => r.a > 0);
  for (const c of g.confetti) {
    c.x += c.vx * dt + Math.sin(g.time * 3 + c.rot) * 22 * dt;
    c.y += c.vy * dt; c.rot += c.vr * dt;
  }
  g.confetti = g.confetti.filter((c) => c.y < VIEW.h + 30);
  if (g.toastT > 0) g.toastT -= dt;
  if (g.delivery > 0) g.delivery = Math.max(0, g.delivery - dt * 1.4);
}

function updateCamera(dt) {
  let tx = VIEW.w / 2, ty = VIEW.h / 2, tz = 1;
  if (g.phase === 'sliding' && g.activeStone && g.activeStone.live) {
    tz = 1.17;
    tx = Math.min(860, Math.max(430, g.activeStone.x + 130));
    ty = Math.min(470, Math.max(320, g.activeStone.y));
  }
  const k = Math.min(1, dt * 2.6);
  g.camera.x += (tx - g.camera.x) * k;
  g.camera.y += (ty - g.camera.y) * k;
  g.camera.zoom += (tz - g.camera.zoom) * k;
}

function update(dt) {
  g.time += dt;
  updateFx(dt); updateCamera(dt);
  if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0 && g.phase !== 'endPause') g.banner = ''; }
  if (g.phase === 'rivalAim' && g.wait <= 0) {
    const plan = planRivalShot(g.stones, Math.random, g.difficulty);
    g.banner = `RIVAL CALLS: ${plan.call}`;
    g.wait = 0.9;
    throwStone(1, plan.vx, plan.vy, plan.spin);
  }
  if (g.charging) g.power = Math.min(1, g.power + dt * 0.8);
  if (g.phase === 'sliding') {
    const wantSweep = g.mouseDown || keys.has(' ');
    g.sweeping = wantSweep && g.stamina > 0.02;
    if (g.sweeping && g.activeStone && g.activeStone.team === 0) {
      g.stamina = Math.max(0, g.stamina - dt * 0.34);
      g.sweepTick -= dt;
      if (g.sweepTick <= 0) {
        g.sweepTick = 0.24; sfx.sweep();
        burst(g.activeStone.x + 26, g.activeStone.y + 12, 5, 'rgba(235,248,255,.95)', 80);
      }
    } else {
      g.stamina = Math.min(1, g.stamina + dt * 0.16);
    }
    const sweepTeam = g.sweeping && g.activeStone && g.activeStone.team === 0 ? 0 : -1;
    for (let i = 0; i < 3; i++) stepStones(g.stones, dt / 3, sweepTeam);
    updateShot();
    if (allStopped(g.stones)) settleTurn();
  } else {
    g.stamina = Math.min(1, g.stamina + dt * 0.3);
  }
  if (g.phase === 'endPause' && g.wait <= 0) {
    g.banner = '';
    if (g.end >= ENDS) {
      g.phase = 'matchEnd';
      if (g.score[0] > g.score[1]) { sfx.fanfare(); celebrate(); }
    } else { g.end++; startEnd(); }
  }
  if (g.phase === 'aim' && g.turn === 1) maybeRival();
  computePrediction();
}

// ---- input ---------------------------------------------------------------
const keys = new Set();
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * VIEW.w / r.width, y: (e.clientY - r.top) * VIEW.h / r.height };
}
// Title-screen difficulty buttons, shared with render.js layout.
export const DIFF_BUTTONS = LEVELS.map((l, i) => ({ x: 430 + i * 150, y: 556, w: 132, h: 44, level: i }));
canvas.addEventListener('pointermove', (e) => { g.aim = toGame(e); });
canvas.addEventListener('pointerdown', (e) => {
  g.aim = toGame(e); g.mouseDown = true;
  if (g.phase === 'title') {
    const hit = DIFF_BUTTONS.find((b) => g.aim.x >= b.x && g.aim.x <= b.x + b.w && g.aim.y >= b.y && g.aim.y <= b.y + b.h);
    if (hit) { g.difficulty = hit.level; sfx.uiTap(); return; }
    startMatch();
  } else if (g.phase === 'matchEnd') startMatch();
  else if (g.phase === 'aim' && g.turn === 0 && g.wait <= 0) { g.charging = true; g.power = 0; }
});
window.addEventListener('pointerup', () => {
  g.mouseDown = false;
  if (g.charging) { g.charging = false; playerThrow(); }
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'a') g.spin = Math.max(-1, g.spin - 0.35);
  if (k === 'd') g.spin = Math.min(1, g.spin + 0.35);
  if (k === 'm') sfx.toggleMute();
  if (g.phase === 'title' && ['1', '2', '3'].includes(k)) g.difficulty = Number(k) - 1;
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
  g.left = [2, 3]; g.difficulty = 2;
  g.stats = { shots: 9, impacts: 3, inHouse: 5, best: 21 };
  place(0, HOUSE.x - 18, HOUSE.y - 26, 0.7);
  place(1, HOUSE.x + 44, HOUSE.y + 30, -0.5);
  place(0, HOUSE.x - 96, HOUSE.y + 64, 1.9);
  place(1, HOUSE.x - 210, HOUSE.y - 12, 0.2);       // guard
  place(1, HOUSE.x + 88, HOUSE.y - 72, 2.6);
  place(0, HOUSE.x - 150, HOUSE.y - 118, -1.2);
  updateShot();
  if (name === 'aim') {
    g.phase = 'aim'; g.turn = 0; g.aim = { x: HOUSE.x - 16, y: HOUSE.y - 112 };
    g.spin = 0.7; g.charging = true; g.power = 0.5; g.call = callForPower(g.power);
    computePrediction();
  }
  if (name === 'slide') {
    g.phase = 'sliding'; g.turn = 0; g.left = [1, 3];
    const s = place(0, 590, HOUSE.y + 52, 0.9);
    s.vx = 320; s.vy = -34; s.spin = 0.7;
    for (let i = 0; i < 46; i++) s.trail.push({ x: 590 - i * 9, y: HOUSE.y + 52 + i * 1.1, a: 0.5 - i * 0.008 });
    g.activeStone = s; g.sweeping = true; g.mouseDown = true; g.stamina = 0.72;
    g.banner = 'SWEEP IT HOME!';
    g.camera = { x: 740, y: 400, zoom: 1.17 };
    burst(622, HOUSE.y + 66, 26, 'rgba(235,248,255,.95)', 120);
  }
  if (name === 'end') {
    g.phase = 'endPause'; g.wait = 99; g.left = [0, 0];
    g.banner = 'END 3: YOU SCORE 2';
    celebrate();
    for (const c of g.confetti) c.y = Math.random() * 420;
  }
  if (name === 'title') { g.phase = 'title'; g.stones = []; g.shotStone = null; g.score = [0, 0]; g.endScores = []; g.end = 1; g.left = [STONES_PER_END, STONES_PER_END]; }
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
