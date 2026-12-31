import { HOUSE, HACK, FRICTION, STONE_R } from './config.js';

// The rival skip: guards when ahead, draws to the button when behind,
// and tries the takeout when your stone is sitting shot.
export function planRivalShot(stones, rng = Math.random) {
  const mine = stones.filter((s) => s.live && s.team === 1);
  const yours = stones.filter((s) => s.live && s.team === 0);
  const dist = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
  const yourBest = yours.length ? Math.min(...yours.map(dist)) : Infinity;
  const myBest = mine.length ? Math.min(...mine.map(dist)) : Infinity;
  const shot = yours.find((s) => dist(s) === yourBest);

  let target, pace;
  if (shot && yourBest < 70 && yourBest < myBest && rng() < 0.75) {
    target = { x: shot.x, y: shot.y }; pace = 1.32;          // takeout weight
  } else if (myBest < yourBest && mine.length >= 2 && rng() < 0.5) {
    target = { x: HOUSE.x - 235, y: HOUSE.y + (rng() - 0.5) * 90 }; pace = 0.82; // guard
  } else {
    target = { x: HOUSE.x + (rng() - 0.5) * 70, y: HOUSE.y + (rng() - 0.5) * 110 };
    pace = 1.0;                                               // draw
  }
  // Aim a touch wide of the target; the curl brings it back.
  const spin = rng() < 0.5 ? -0.7 : 0.7;
  const aimY = target.y - spin * 46 + (rng() - 0.5) * 26;
  const dx = target.x - HACK.x, dy = aimY - HACK.y;
  const travel = Math.hypot(dx, dy);
  const speed = Math.sqrt(2 * FRICTION * travel) * pace * (0.97 + rng() * 0.06);
  const ang = Math.atan2(dy, dx);
  return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, spin, target };
}

export function shotStone(team, plan) {
  return {
    team, x: HACK.x, y: HACK.y, vx: plan.vx, vy: plan.vy,
    spin: plan.spin, angle: 0, trail: [], live: true, thrown: true,
  };
}
export { STONE_R };
