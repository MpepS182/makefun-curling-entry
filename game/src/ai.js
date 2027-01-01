import { HOUSE, HACK, FRICTION } from './config.js';

// Difficulty shapes the rival skip: error spread, takeout appetite and pace control.
export const LEVELS = [
  { name: 'ROOKIE', err: 2.1, takeout: 0.45, guard: 0.3 },
  { name: 'CLUB', err: 1.0, takeout: 0.75, guard: 0.5 },
  { name: 'PRO SKIP', err: 0.42, takeout: 0.92, guard: 0.65 },
];

// The rival skip: guards when ahead, freezes onto shot stone, draws to the
// button when behind, and tries the takeout when your stone is sitting shot.
export function planRivalShot(stones, rng = Math.random, level = 1) {
  const L = LEVELS[level] || LEVELS[1];
  const mine = stones.filter((s) => s.live && s.team === 1);
  const yours = stones.filter((s) => s.live && s.team === 0);
  const dist = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
  const yourBest = yours.length ? Math.min(...yours.map(dist)) : Infinity;
  const myBest = mine.length ? Math.min(...mine.map(dist)) : Infinity;
  const shot = yours.find((s) => dist(s) === yourBest);

  let target, pace, call;
  if (shot && yourBest < 74 && yourBest < myBest && rng() < L.takeout) {
    target = { x: shot.x, y: shot.y }; pace = 1.34; call = 'TAKEOUT';
  } else if (shot && yourBest < 96 && rng() < 0.4) {
    // Freeze: stop touching your shot stone and steal the count.
    target = { x: shot.x - 36, y: shot.y }; pace = 0.99; call = 'FREEZE';
  } else if (myBest < yourBest && mine.length >= 2 && rng() < L.guard) {
    target = { x: HOUSE.x - 238, y: HOUSE.y + (rng() - 0.5) * 96 }; pace = 0.82; call = 'GUARD';
  } else if (mine.length && myBest < yourBest && rng() < 0.45) {
    target = { x: HOUSE.x - 150, y: HOUSE.y + (rng() - 0.5) * 150 }; pace = 0.9; call = 'RAISE';
  } else {
    target = { x: HOUSE.x + (rng() - 0.5) * 64, y: HOUSE.y + (rng() - 0.5) * 104 };
    pace = 1.0; call = 'DRAW';
  }
  // Aim a touch wide of the target; the curl brings it back. Error scales
  // with difficulty so Rookie sprays and Pro Skip is surgical.
  const spin = rng() < 0.5 ? -0.7 : 0.7;
  const aimY = target.y - spin * 46 + (rng() - 0.5) * 30 * L.err;
  const dx = target.x - HACK.x, dy = aimY - HACK.y;
  const travel = Math.hypot(dx, dy);
  const speed = Math.sqrt(2 * FRICTION * travel) * pace * (1 + (rng() - 0.5) * 0.07 * L.err);
  const ang = Math.atan2(dy, dx);
  return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, spin, target, call };
}

export function shotStone(team, plan) {
  return {
    team, x: HACK.x, y: HACK.y, vx: plan.vx, vy: plan.vy,
    spin: plan.spin, angle: 0, trail: [], live: true, thrown: true,
  };
}
