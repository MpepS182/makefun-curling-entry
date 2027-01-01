import { VIEW, SHEET, HOUSE, HACK, HOG_X, STONE_R, TEAMS, ENDS, STONES_PER_END } from './config.js';
import { LEVELS } from './ai.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
// Deterministic pseudo-random for ice pebble / crowd texture.
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function drawScene(ctx, g) {
  drawBackdrop(ctx, g);
  ctx.save();
  // Follow camera: gentle zoom toward the sliding stone, HUD stays put.
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.scale(g.camera.zoom, g.camera.zoom);
  ctx.translate(-g.camera.x, -g.camera.y);
  drawSheet(ctx, g);
  drawTrails(ctx, g);
  if (g.phase === 'aim' && g.prediction) drawPrediction(ctx, g);
  if (g.phase === 'aim') drawAim(ctx, g);
  drawThrower(ctx, g);
  for (const s of g.stones) if (s.live) drawStone(ctx, s, g);
  drawShotMeasure(ctx, g);
  if (g.phase === 'sliding' && g.sweeping && g.activeStone && g.activeStone.team === 0) drawSweeper(ctx, g);
  drawFx(ctx, g);
  ctx.restore();
  drawSnow(ctx, g);
  drawHud(ctx, g);
  if (g.phase === 'sliding' && g.activeStone && g.activeStone.team === 0) drawSweepMeter(ctx, g);
  if (g.toastT > 0 && g.phase !== 'title') drawToast(ctx, g.toast);
  if (g.banner) drawBanner(ctx, g.banner);
  drawConfetti(ctx, g);
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'matchEnd') drawMatchEnd(ctx, g);
}

function drawBackdrop(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#163d66'); grad.addColorStop(0.55, '#0c2542'); grad.addColorStop(1, '#061627');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Arena light beams.
  for (const bx of [240, 640, 1040]) {
    const beam = ctx.createLinearGradient(bx, 0, bx, 300);
    beam.addColorStop(0, 'rgba(190,225,255,.16)'); beam.addColorStop(1, 'rgba(190,225,255,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(bx - 26, 0); ctx.lineTo(bx + 26, 0);
    ctx.lineTo(bx + 190, 320); ctx.lineTo(bx - 190, 320); ctx.closePath(); ctx.fill();
  }
  // Crowd rows behind the sheet.
  const crowdColors = ['#e33f4e', '#2f7fe0', '#ffc400', '#37c978', '#dceeff', '#9b7ede'];
  for (let i = 0; i < 240; i++) {
    const x = 14 + rnd(i) * (VIEW.w - 28);
    const y = 104 + rnd(i + 500) * 12;
    const bob = Math.sin(g.time * 2.4 + i * 1.7) * 1.6;
    ctx.fillStyle = crowdColors[i % crowdColors.length];
    ctx.globalAlpha = 0.5 + rnd(i + 900) * 0.5;
    ctx.beginPath(); ctx.arc(x, y + bob, 3.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Bunting flags.
  for (let i = 0; i < 26; i++) {
    const x = 24 + i * 49, y = 100 + Math.sin(i * 0.9) * 3;
    ctx.fillStyle = crowdColors[i % crowdColors.length];
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22, y); ctx.lineTo(x + 11, y + 17);
    ctx.closePath(); ctx.fill();
  }
}

function drawSheet(ctx, g) {
  const { x, y, w, h } = SHEET;
  // Boards with rink advertising.
  ctx.fillStyle = '#0d2c4c'; roundRect(ctx, x - 8, y - 26, w + 16, 24, 8); ctx.fill();
  ctx.fillStyle = '#dceeff'; ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('BUTTON & BROOM  •  THE GRANITE CLASSIC  •  SWEEP HARD  •  BUTTON & BROOM', VIEW.w / 2, y - 9);
  ctx.textAlign = 'left';
  const ice = ctx.createLinearGradient(x, y, x + w, y + h);
  ice.addColorStop(0, '#f4faff'); ice.addColorStop(0.45, '#dceefc');
  ice.addColorStop(0.75, '#c9e2f8'); ice.addColorStop(1, '#b7d6f2');
  roundRect(ctx, x, y, w, h, 18); ctx.fillStyle = ice; ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, h, 18); ctx.clip();
  // Pebbled ice texture.
  for (let i = 0; i < 900; i++) {
    const px = x + rnd(i + 40) * w, py = y + rnd(i + 1400) * h;
    ctx.fillStyle = rnd(i + 2400) > 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(120,175,225,.28)';
    ctx.beginPath(); ctx.arc(px, py, 1 + rnd(i + 3400) * 1.7, 0, 7); ctx.fill();
  }
  // Long light reflections sweeping the sheet.
  for (let i = 0; i < 5; i++) {
    const lx = x + 90 + i * 250 + Math.sin(g.time * 0.35 + i) * 14;
    const refl = ctx.createLinearGradient(lx, y, lx + 130, y);
    refl.addColorStop(0, 'rgba(255,255,255,0)');
    refl.addColorStop(0.5, 'rgba(255,255,255,.20)');
    refl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = refl;
    ctx.save(); ctx.translate(lx, y); ctx.transform(1, 0, -0.35, 1, 0, 0);
    ctx.fillRect(0, 0, 130, h); ctx.restore();
  }
  // House with a soft glow, rings blue / white / red / button.
  const glow = ctx.createRadialGradient(HOUSE.x, HOUSE.y, 10, HOUSE.x, HOUSE.y, 190);
  glow.addColorStop(0, 'rgba(255,214,90,.34)'); glow.addColorStop(1, 'rgba(255,214,90,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 190, 0, 7); ctx.fill();
  const ringColors = ['#2f7fe0', '#ffffff', '#e33f4e', '#ffffff'];
  HOUSE.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    ctx.fillStyle = ringColors[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,100,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5.5, 0, 7); ctx.fillStyle = '#123453'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,0,.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 11 + Math.sin(g.time * 3) * 2, 0, 7); ctx.stroke();
  // Lines: centre, tee, hog, back, plus distance ticks.
  ctx.strokeStyle = 'rgba(30,90,150,.5)'; ctx.lineWidth = 2;
  line(ctx, x, HOUSE.y, x + w, HOUSE.y);
  line(ctx, HOUSE.x, y + 8, HOUSE.x, y + h - 8);
  ctx.strokeStyle = '#e33f4e'; ctx.lineWidth = 5;
  line(ctx, HOG_X, y + 6, HOG_X, y + h - 6);
  ctx.fillStyle = '#b02a37'; ctx.font = `800 13px ${FONT}`;
  ctx.fillText('HOG LINE', HOG_X - 36, y + 26);
  ctx.strokeStyle = 'rgba(30,90,150,.7)'; ctx.lineWidth = 3;
  line(ctx, HOUSE.x + 168, y + 6, HOUSE.x + 168, y + h - 6);
  ctx.fillStyle = 'rgba(30,90,150,.75)'; ctx.font = `700 12px ${FONT}`;
  for (let d = 1; d <= 4; d++) {
    const tx = HOUSE.x - d * 170;
    line(ctx, tx, y + h - 20, tx, y + h - 8);
    ctx.fillText(`${d * 10}m`, tx - 12, y + h - 26);
  }
  // Hack.
  ctx.fillStyle = '#123453';
  roundRect(ctx, HACK.x - 26, HACK.y - 30, 12, 60, 5); ctx.fill();
  ctx.font = `800 13px ${FONT}`; ctx.fillText('HACK', HACK.x - 46, HACK.y + 54);
  ctx.restore();
  roundRect(ctx, x, y, w, h, 18);
  ctx.strokeStyle = '#8fc2ec'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 15); ctx.stroke();
}

function drawTrails(ctx, g) {
  for (const s of g.stones) {
    if (!s.trail.length) continue;
    ctx.lineCap = 'round';
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1], b = s.trail[i];
      ctx.strokeStyle = `rgba(255,255,255,${b.a})`; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = `rgba(120,180,230,${b.a * 0.7})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 7); ctx.lineTo(b.x, b.y - 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a.x, a.y + 7); ctx.lineTo(b.x, b.y + 7); ctx.stroke();
    }
  }
}

function drawPrediction(ctx, g) {
  const { path, end } = g.prediction;
  ctx.save();
  path.forEach((p, i) => {
    
    const t = i / Math.max(1, path.length);
    ctx.fillStyle = `rgba(227,63,78,${0.85 - t * 0.45})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 5 - t * 1.8, 0, 7); ctx.fill();
  });
  if (end.live) {
    ctx.setLineDash([7, 6]); ctx.lineWidth = 2.6;
    ctx.strokeStyle = 'rgba(18,52,83,.9)';
    ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    const d = Math.round(Math.hypot(end.x - HOUSE.x, end.y - HOUSE.y));
    ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7,26,45,.85)';
    const labelX = Math.min(VIEW.w - 120, Math.max(120, end.x));
    roundRect(ctx, labelX - 52, end.y - STONE_R - 34, 104, 24, 8); ctx.fill();
    ctx.fillStyle = '#ffd65a';
    ctx.fillText(d <= 20 ? 'ON THE BUTTON!' : `${d} from button`, labelX, end.y - STONE_R - 17);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawStone(ctx, s, g) {
  const team = TEAMS[s.team];
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.beginPath(); ctx.ellipse(4, 7, STONE_R, STONE_R * 0.8, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,85,.3)'; ctx.fill();
  const body = ctx.createRadialGradient(-6, -8, 3, 0, 0, STONE_R + 3);
  body.addColorStop(0, '#fbfdff'); body.addColorStop(0.55, '#c3d2de'); body.addColorStop(1, '#677e93');
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#3d5469'; ctx.lineWidth = 1.7; ctx.stroke();
  // Granite speckle.
  for (let i = 0; i < 14; i++) {
    const a = rnd(i + s.team * 77) * 7, r = rnd(i + 300) * (STONE_R - 4);
    ctx.fillStyle = 'rgba(70,95,118,.5)';
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.1, 0, 7); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, STONE_R * 0.68, 0, 7);
  ctx.strokeStyle = 'rgba(67,88,107,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Specular shine.
  ctx.beginPath(); ctx.ellipse(-6, -8, 6, 3.6, -0.6, 0, 7);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  // Coloured handle on two posts, rotated by the stone's spin.
  ctx.rotate(s.angle);
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(-8, 0, 3.4, 0, 7); ctx.arc(8, 0, 3.4, 0, 7); ctx.fill();
  const hg = ctx.createLinearGradient(0, -6, 0, 6);
  hg.addColorStop(0, team.light); hg.addColorStop(0.45, team.color); hg.addColorStop(1, team.dark);
  ctx.fillStyle = hg;
  roundRect(ctx, -12, -5, 24, 10, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  roundRect(ctx, -9, -3.6, 13, 2.6, 1.3); ctx.fill();
  ctx.restore();
  if (g.shotStone === s) {
    ctx.save();
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7 + Math.sin(g.time * 4) * 1.6, 0, 7);
    ctx.strokeStyle = 'rgba(255,196,0,.95)'; ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]); ctx.lineDashOffset = -g.time * 26; ctx.stroke();
    ctx.restore();
  }
}

function drawShotMeasure(ctx, g) {
  const s = g.shotStone;
  if (!s || g.phase === 'title' || g.phase === 'sliding') return;
  ctx.save();
  ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(255,170,0,.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(HOUSE.x, HOUSE.y); ctx.stroke();
  ctx.setLineDash([]);
  const d = Math.round(Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y));
  ctx.font = `800 13px ${FONT}`;
  const lx = (s.x + HOUSE.x) / 2, ly = (s.y + HOUSE.y) / 2 - 40;
  ctx.fillStyle = 'rgba(255,214,90,.92)';
  roundRect(ctx, lx - 42, ly - 15, 84, 22, 8); ctx.fill();
  ctx.fillStyle = '#6b4300'; ctx.textAlign = 'center';
  ctx.fillText(`SHOT · ${d}`, lx, ly); ctx.textAlign = 'left';
  ctx.restore();
}

// A little curler: bobble hat, team jacket, slider shoe, broom in hand.
function drawCurler(ctx, x, y, team, pose, t) {
  const c = TEAMS[team];
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(2, 34, 20, 6, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,85,.28)'; ctx.fill();
  const lean = pose === 'deliver' ? 0.5 : pose === 'sweep' ? 0.34 + Math.sin(t * 16) * 0.08 : 0.08;
  ctx.rotate(lean);
  // Legs: slider stretched back on delivery, stepping while sweeping.
  ctx.strokeStyle = '#22384f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const step = pose === 'sweep' ? Math.sin(t * 16) * 9 : 0;
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(pose === 'deliver' ? -30 : -9 + step, 32); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(pose === 'deliver' ? 16 : 10 - step, 32); ctx.stroke();
  ctx.fillStyle = '#e33f4e';
  roundRect(ctx, (pose === 'deliver' ? 12 : 6 - step), 30, 15, 6, 3); ctx.fill();
  // Jacket body.
  const jg = ctx.createLinearGradient(-13, -16, 13, 16);
  jg.addColorStop(0, c.light); jg.addColorStop(0.4, c.color); jg.addColorStop(1, c.dark);
  ctx.fillStyle = jg;
  roundRect(ctx, -13, -16, 26, 31, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-2, -14, 4, 27);
  // Arms reaching to broom / stone.
  ctx.strokeStyle = c.dark; ctx.lineWidth = 6.5;
  const reach = pose === 'deliver' ? 30 : 24;
  ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(reach, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(reach - 4, 14); ctx.stroke();
  // Head + bobble hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(2, -26, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(2, -29, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(-9, -31, 22, 5);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(2, -41, 4.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#22384f';
  ctx.beginPath(); ctx.arc(7, -25, 1.7, 0, 7); ctx.fill();
  ctx.restore();
}

function drawThrower(ctx, g) {
  if (g.phase === 'title' || g.phase === 'matchEnd') return;
  const team = g.phase === 'sliding' && g.activeStone ? g.activeStone.team : g.turn;
  const slide = g.delivery > 0 ? (1 - g.delivery) * 120 : 0;
  const pose = g.delivery > 0 ? 'deliver' : 'stand';
  drawCurler(ctx, HACK.x - 60 + slide, HACK.y - 6, team, pose, g.time);
}

function drawSweeper(ctx, g) {
  const s = g.activeStone;
  const wob = Math.sin(g.time * 22) * 13;
  drawCurler(ctx, s.x + 52, s.y - 30, 0, 'sweep', g.time);
  ctx.save(); ctx.translate(s.x + 34, s.y + 8 + wob * 0.55); ctx.rotate(0.62);
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(46, -58); ctx.stroke();
  const bg = ctx.createLinearGradient(-28, 0, 28, 0);
  bg.addColorStop(0, '#ffd65a'); bg.addColorStop(1, '#f0a500');
  ctx.fillStyle = bg; roundRect(ctx, -28, -7, 56, 16, 7); ctx.fill();
  ctx.strokeStyle = '#c47f00'; ctx.lineWidth = 2;
  for (let i = -22; i <= 22; i += 7) {
    ctx.beginPath(); ctx.moveTo(i, 9); ctx.lineTo(i - 4 + Math.sin(g.time * 30 + i) * 2, 21); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#123453'; ctx.font = `900 18px ${FONT}`;
  ctx.fillText('SWEEPING!', s.x + 2, s.y - 52);
}

function drawAim(ctx, g) {
  const { aim } = g;
  ctx.save();
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 14 + Math.sin(g.time * 5) * 2, 0, 7);
  ctx.strokeStyle = '#e33f4e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 3, 0, 7); ctx.fillStyle = '#e33f4e'; ctx.fill();
  drawStone(ctx, { team: g.turn, x: HACK.x, y: HACK.y, angle: g.spin * 0.8, trail: [] }, g);
  ctx.restore();
  // Power meter with named weight zones (screen space, bottom left).
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const px = 64, py = VIEW.h - 96;
  ctx.fillStyle = 'rgba(8,30,52,.9)'; roundRect(ctx, px - 16, py - 36, 348, 92, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,250,.45)'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `800 15px ${FONT}`;
  ctx.fillText(g.charging ? `RELEASE — ${g.call || ''}` : 'HOLD MOUSE / TOUCH: POWER', px, py - 14);
  const zones = [[0, 0.34, '#37c978', 'GUARD'], [0.34, 0.62, '#ffc400', 'DRAW'], [0.62, 0.82, '#ff8a3d', 'HIT'], [0.82, 1, '#e33f4e', 'TAKEOUT']];
  for (const [a, b, color, label] of zones) {
    ctx.fillStyle = color; ctx.globalAlpha = 0.32;
    ctx.fillRect(px + a * 316, py, (b - a) * 316, 16);
    ctx.globalAlpha = 1; ctx.fillStyle = '#dceeff'; ctx.font = `700 10.5px ${FONT}`;
    ctx.fillText(label, px + a * 316 + 4, py + 30);
  }
  const pw = g.charging ? g.power : 0;
  const grad = ctx.createLinearGradient(px, 0, px + 316, 0);
  grad.addColorStop(0, '#37c978'); grad.addColorStop(0.6, '#ffc400'); grad.addColorStop(1, '#e33f4e');
  ctx.fillStyle = grad; roundRect(ctx, px, py, Math.max(6, 316 * pw), 16, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(px + 316 * pw, py + 8, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#dceeff'; ctx.font = `700 13.5px ${FONT}`;
  ctx.fillText(`Curl: ${g.spin < -0.2 ? 'in-turn' : g.spin > 0.2 ? 'out-turn' : 'straight'} (A/D) · ${LEVELS[g.difficulty].name}`, px, py + 48);
  ctx.restore();
}

function drawSweepMeter(ctx, g) {
  const px = 64, py = VIEW.h - 74;
  ctx.fillStyle = 'rgba(8,30,52,.88)'; roundRect(ctx, px - 16, py - 30, 300, 62, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,250,.45)'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `800 14px ${FONT}`;
  ctx.fillText(g.sweeping ? 'SWEEPING — STAMINA' : 'HOLD SPACE / MOUSE TO SWEEP', px, py - 10);
  ctx.fillStyle = '#274b6e'; roundRect(ctx, px, py, 268, 13, 7); ctx.fill();
  ctx.fillStyle = g.stamina > 0.3 ? '#37c978' : '#e33f4e';
  roundRect(ctx, px, py, Math.max(5, 268 * g.stamina), 13, 7); ctx.fill();
}

function drawFx(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of g.rings) {
    ctx.globalAlpha = Math.max(0, r.a);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawSnow(ctx, g) {
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 70; i++) {
    const x = (rnd(i + 7000) * VIEW.w + g.time * (12 + rnd(i) * 20)) % VIEW.w;
    const y = (rnd(i + 8000) * VIEW.h + g.time * (26 + rnd(i + 100) * 34)) % VIEW.h;
    ctx.globalAlpha = 0.25 + rnd(i + 9000) * 0.55;
    ctx.beginPath(); ctx.arc(x, y, 1.3 + rnd(i + 300) * 2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawConfetti(ctx, g) {
  for (const c of g.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.fillRect(-c.w / 2, -3, c.w, 6);
    ctx.restore();
  }
}

function drawHud(ctx, g) {
  ctx.fillStyle = 'rgba(7,26,45,.9)';
  roundRect(ctx, 28, 14, VIEW.w - 56, 84, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,250,.45)'; ctx.stroke();
  ctx.textBaseline = 'middle';
  const titleGrad = ctx.createLinearGradient(52, 0, 330, 0);
  titleGrad.addColorStop(0, '#ffffff'); titleGrad.addColorStop(1, '#9fd2ff');
  ctx.fillStyle = titleGrad; ctx.font = `900 27px ${FONT}`;
  ctx.fillText('BUTTON & BROOM', 52, 42);
  ctx.font = `600 14.5px ${FONT}`; ctx.fillStyle = '#a9cbe8';
  ctx.fillText(`End ${Math.min(g.end, ENDS)} of ${ENDS} · vs ${LEVELS[g.difficulty].name}`, 52, 72);
  const bx = 380, bw = 54;
  ctx.font = `700 13.5px ${FONT}`; ctx.fillStyle = '#a9cbe8';
  ctx.fillText('END', bx + 150, 32);
  for (let e = 0; e < ENDS; e++) ctx.fillText(String(e + 1), bx + 196 + e * bw, 32);
  ctx.fillText('TOTAL', bx + 196 + ENDS * bw, 32);
  TEAMS.forEach((team, t) => {
    const y = 56 + t * 26;
    ctx.fillStyle = team.color;
    ctx.beginPath(); ctx.arc(bx + 8, y, 8.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `800 16px ${FONT}`;
    ctx.fillText(team.name, bx + 24, y);
    if (g.hammer === t) { ctx.fillStyle = '#ffc400'; ctx.font = `800 13px ${FONT}`; ctx.fillText('HAMMER', bx + 86, y); }
    ctx.font = `700 16px ${FONT}`; ctx.fillStyle = '#dceeff';
    for (let e = 0; e < ENDS; e++) {
      ctx.fillText(String(g.endScores[e] ? g.endScores[e][t] : '·'), bx + 196 + e * bw, y);
    }
    ctx.font = `900 21px ${FONT}`; ctx.fillStyle = '#ffc400';
    ctx.fillText(String(g.score[t]), bx + 196 + ENDS * bw + 8, y);
  });
  const rx = VIEW.w - 322;
  ctx.font = `700 13.5px ${FONT}`; ctx.fillStyle = '#a9cbe8';
  ctx.fillText('STONES LEFT', rx, 32);
  TEAMS.forEach((team, t) => {
    const y = 56 + t * 26;
    for (let i = 0; i < STONES_PER_END; i++) {
      ctx.beginPath(); ctx.arc(rx + 12 + i * 29, y, 10, 0, 7);
      ctx.fillStyle = i < g.left[t] ? team.color : 'rgba(255,255,255,.13)';
      ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
      if (i < g.left[t]) {
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath(); ctx.arc(rx + 9 + i * 29, y - 3, 2.6, 0, 7); ctx.fill();
      }
    }
  });
  ctx.textBaseline = 'alphabetic';
}

function drawToast(ctx, text) {
  ctx.save();
  ctx.font = `600 16px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(7,26,45,.88)';
  roundRect(ctx, (VIEW.w - w) / 2, VIEW.h - 58, w, 40, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,250,.5)'; ctx.stroke();
  ctx.fillStyle = '#eaf6ff'; ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, VIEW.h - 32);
  ctx.restore();
}

function drawBanner(ctx, text) {
  ctx.save();
  ctx.font = `900 33px ${FONT}`;
  const w = ctx.measureText(text).width + 70;
  const grad = ctx.createLinearGradient(0, 146, 0, 212);
  grad.addColorStop(0, 'rgba(16,52,86,.96)'); grad.addColorStop(1, 'rgba(7,26,45,.96)');
  ctx.fillStyle = grad;
  roundRect(ctx, (VIEW.w - w) / 2, 146, w, 64, 15); ctx.fill();
  ctx.strokeStyle = '#ffc400'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.fillText(text, VIEW.w / 2, 189);
  ctx.restore();
}

function panel(ctx, title, lines, foot, g) {
  ctx.fillStyle = 'rgba(4,16,30,.66)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const grad = ctx.createLinearGradient(0, 128, 0, 560);
  grad.addColorStop(0, 'rgba(17,55,92,.97)'); grad.addColorStop(1, 'rgba(8,30,52,.97)');
  ctx.fillStyle = grad;
  roundRect(ctx, 310, 126, 660, 438, 22); ctx.fill();
  ctx.strokeStyle = '#8fc2ec'; ctx.lineWidth = 2.2; ctx.stroke();
  // Decorative stones flanking the title.
  drawStone(ctx, { team: 0, x: 392, y: 192, angle: 0.5, trail: [] }, g);
  drawStone(ctx, { team: 1, x: 888, y: 192, angle: -0.5, trail: [] }, g);
  ctx.textAlign = 'center';
  const tg = ctx.createLinearGradient(440, 0, 840, 0);
  tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.55, '#bfe2ff'); tg.addColorStop(1, '#ffd65a');
  ctx.fillStyle = tg; ctx.font = `900 45px ${FONT}`;
  ctx.fillText(title, VIEW.w / 2, 208);
  ctx.font = `500 19px ${FONT}`; ctx.fillStyle = '#c9e6fb';
  lines.forEach((l, i) => ctx.fillText(l, VIEW.w / 2, 258 + i * 31));
  ctx.fillStyle = '#ffc400'; ctx.font = `900 23px ${FONT}`;
  ctx.fillText(foot, VIEW.w / 2, 540);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, g) {
  panel(ctx, 'BUTTON & BROOM', [
    'A four-end curling duel against the Rival skip.',
    'Aim with the mouse — the dotted line previews the path.',
    'Hold & release for weight, curl with A / D,',
    'sweep with Space to carry farther (watch stamina!).',
    'Closest stones to the button score. Hammer throws last.',
    'Pick your rival, then click anywhere to play:',
  ], '', g);
  LEVELS.forEach((l, i) => {
    const b = { x: 430 + i * 150, y: 556, w: 132, h: 44 };
    const active = g.difficulty === i;
    ctx.fillStyle = active ? '#ffc400' : 'rgba(20,60,100,.9)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = active ? '#fff2c4' : 'rgba(140,200,250,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = active ? '#123453' : '#dceeff';
    ctx.font = `900 16px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(`${i + 1} · ${l.name}`, b.x + b.w / 2, b.y + 29);
    ctx.textAlign = 'left';
  });
  drawCurler(ctx, 238, 470, 0, 'deliver', g.time);
  drawCurler(ctx, 1010, 470, 1, 'sweep', g.time);
}

function drawMatchEnd(ctx, g) {
  const [a, b] = g.score;
  const title = a === b ? 'A DRAW ON THE ICE' : a > b ? 'YOU WIN THE BONSPIEL!' : 'THE RIVAL TAKES IT';
  panel(ctx, title, [
    `Final score — You ${a} : ${b} Rival  (${LEVELS[g.difficulty].name})`,
    ...g.endScores.map((e, i) => `End ${i + 1}:  You ${e[0]} — ${e[1]} Rival`),
    '',
    `Your stones in the house: ${g.stats.inHouse} · big impacts: ${g.stats.impacts}`,
    `Closest to the button: ${g.stats.best === null ? '—' : g.stats.best}`,
  ], 'CLICK TO PLAY AGAIN', g);
}

function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
