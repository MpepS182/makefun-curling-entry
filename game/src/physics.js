import { SHEET, STONE_R, FRICTION, SWEEP_FRICTION, CURL } from './config.js';

// One sliding stone: position, velocity, spin (-1..1) and its fading brush trail.
export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, trail: [], live: true, thrown: false };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

// Advance every stone one step: ice drag, curl that bites harder as the stone
// slows, equal-mass elastic collisions, and the sheet edges.
export function stepStones(stones, dt, sweepingTeam) {
  for (const s of stones) {
    if (!s.live) continue;
    const sp = speedOf(s);
    if (sp > 0) {
      const drag = s.team === sweepingTeam && s.thrown ? SWEEP_FRICTION : FRICTION;
      const slowed = Math.max(0, sp - drag * dt);
      const k = sp === 0 ? 0 : slowed / sp;
      s.vx *= k; s.vy *= k;
      if (slowed > 4) {
        // Curl: sideways push perpendicular to travel, stronger at low speed.
        const bite = CURL * s.spin * Math.min(1.6, 260 / Math.max(60, slowed));
        s.vx += (-s.vy / slowed) * bite * dt;
        s.vy += (s.vx / slowed) * bite * dt;
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.angle += (s.spin * 1.4 + slowed / 90) * dt;
      if (s.thrown && slowed > 30) {
        s.trail.push({ x: s.x, y: s.y, a: 0.5 });
        if (s.trail.length > 90) s.trail.shift();
      }
    }
    for (const t of s.trail) t.a -= dt * 0.25;
    s.trail = s.trail.filter((t) => t.a > 0.02);
    // Side boards and the back line swallow stones that leave the sheet.
    if (s.y < SHEET.y + STONE_R * 0.4 || s.y > SHEET.y + SHEET.h - STONE_R * 0.4 ||
        s.x > SHEET.x + SHEET.w - 6 || s.x < SHEET.x - 30) {
      if (speedOf(s) > 0 || s.thrown) { s.live = false; s.vx = 0; s.vy = 0; }
    }
  }
  collide(stones);
}

export function collide(stones) {
  const live = stones.filter((s) => s.live);
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = STONE_R * 2;
      if (d2 === 0 || d2 >= min * min) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const impulse = -rel * 0.94; // a whisper of energy lost in the click
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.spin *= 0.6; b.spin = b.spin * 0.6 + a.spin * 0.2;
        if (collide.onClick) {
          collide.onClick(Math.min(1, -rel / 320), (a.x + b.x) / 2, (a.y + b.y) / 2, a.team !== b.team);
        }
      }
    }
  }
}
collide.onClick = null;

export function allStopped(stones) {
  return stones.every((s) => !s.live || speedOf(s) < 3);
}
