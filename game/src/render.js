import { VIEW, SHEET, HOUSE, HACK, HOG_X, STONE_R, TEAMS, ENDS, STONES_PER_END } from './config.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

export function drawScene(ctx, g) {
  drawBackdrop(ctx);
  drawSheet(ctx);
  drawTrails(ctx, g);
  if (g.phase === 'aim') drawAim(ctx, g);
  for (const s of g.stones) if (s.live) drawStone(ctx, s, g);
  if (g.phase === 'sliding' && g.sweeping) drawBroom(ctx, g);
  drawHud(ctx, g);
  if (g.banner) drawBanner(ctx, g.banner);
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'matchEnd') drawMatchEnd(ctx, g);
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#123453'); grad.addColorStop(1, '#081a2e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < 46; i++) { // arena crowd sparkle, fixed pattern
    const x = (i * 173) % VIEW.w, y = 14 + ((i * 61) % 74);
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
  }
}

function drawSheet(ctx) {
  const { x, y, w, h } = SHEET;
  const ice = ctx.createLinearGradient(x, y, x, y + h);
  ice.addColorStop(0, '#eef7ff'); ice.addColorStop(0.5, '#d9ecfc'); ice.addColorStop(1, '#c4def6');
  roundRect(ctx, x, y, w, h, 18); ctx.fillStyle = ice; ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, h, 18); ctx.clip();
  ctx.strokeStyle = 'rgba(90,150,205,.16)'; ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) { // pebble streaks
    ctx.beginPath();
    ctx.moveTo(x + ((i * 211) % w), y + ((i * 97) % h));
    ctx.lineTo(x + ((i * 211) % w) + 130, y + ((i * 97) % h) + 7);
    ctx.stroke();
  }
  // House rings: blue, white, red, button.
  const ringColors = ['#2f7fe0', '#ffffff', '#e33f4e', '#ffffff'];
  HOUSE.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    ctx.fillStyle = ringColors[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,100,.35)'; ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, 7); ctx.fillStyle = '#123453'; ctx.fill();
  // Lines: centre, tee, hog, back.
  ctx.strokeStyle = 'rgba(30,90,150,.55)'; ctx.lineWidth = 2;
  line(ctx, x, HOUSE.y, x + w, HOUSE.y);
  line(ctx, HOUSE.x, y + 8, HOUSE.x, y + h - 8);
  ctx.strokeStyle = '#e33f4e'; ctx.lineWidth = 5;
  line(ctx, HOG_X, y + 6, HOG_X, y + h - 6);
  ctx.fillStyle = '#b02a37'; ctx.font = `700 13px ${FONT}`;
  ctx.fillText('HOG LINE', HOG_X - 34, y + 24);
  ctx.strokeStyle = 'rgba(30,90,150,.7)'; ctx.lineWidth = 3;
  line(ctx, HOUSE.x + 168, y + 6, HOUSE.x + 168, y + h - 6);
  // Hack.
  ctx.fillStyle = '#123453';
  roundRect(ctx, HACK.x - 26, HACK.y - 30, 12, 60, 5); ctx.fill();
  ctx.font = `700 13px ${FONT}`; ctx.fillText('HACK', HACK.x - 44, HACK.y + 52);
  ctx.restore();
  roundRect(ctx, x, y, w, h, 18);
  ctx.strokeStyle = '#7fb6e6'; ctx.lineWidth = 3; ctx.stroke();
}

function drawTrails(ctx, g) {
  for (const s of g.stones) {
    if (!s.trail.length) continue;
    ctx.lineCap = 'round';
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1], b = s.trail[i];
      ctx.strokeStyle = `rgba(255,255,255,${b.a})`;
      ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = `rgba(120,180,230,${b.a * 0.7})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y - 7); ctx.lineTo(b.x, b.y - 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(a.x, a.y + 7); ctx.lineTo(b.x, b.y + 7); ctx.stroke();
    }
  }
}

function drawStone(ctx, s, g) {
  const team = TEAMS[s.team];
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.beginPath(); ctx.ellipse(3, 6, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,85,.28)'; ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#f4f7fa'); body.addColorStop(0.65, '#b9c6d2'); body.addColorStop(1, '#71879a');
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#43586b'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, STONE_R * 0.68, 0, 7);
  ctx.strokeStyle = 'rgba(67,88,107,.5)'; ctx.stroke();
  // Coloured handle, rotated by the stone's spin.
  ctx.rotate(s.angle);
  ctx.fillStyle = team.color;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, 7); ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath(); ctx.arc(-7, 0, 2.4, 0, 7); ctx.fill();
  ctx.restore();
  if (g.shotStone === s) {
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7);
    ctx.strokeStyle = 'rgba(255,196,0,.9)'; ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawAim(ctx, g) {
  const { aim } = g;
  ctx.save();
  ctx.strokeStyle = 'rgba(18,52,83,.75)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y);
  const bend = g.spin * 120;
  ctx.quadraticCurveTo((HACK.x + aim.x) / 2, (HACK.y + aim.y) / 2 + bend * 0.4, aim.x, aim.y);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 13, 0, 7);
  ctx.strokeStyle = '#e33f4e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 3, 0, 7); ctx.fillStyle = '#e33f4e'; ctx.fill();
  // Waiting stone at the hack.
  drawStone(ctx, { team: g.turn, x: HACK.x, y: HACK.y, angle: g.spin * 0.8, trail: [] }, g);
  // Power meter.
  const px = 70, py = SHEET.y + SHEET.h - 78;
  ctx.fillStyle = 'rgba(10,35,60,.82)'; roundRect(ctx, px - 12, py - 30, 300, 58, 10); ctx.fill();
  ctx.fillStyle = '#dceeff'; ctx.font = `700 14px ${FONT}`;
  ctx.fillText(g.charging ? 'RELEASE TO THROW!' : 'HOLD MOUSE: POWER', px, py - 10);
  ctx.fillStyle = '#274b6e'; roundRect(ctx, px, py, 276, 14, 7); ctx.fill();
  const pw = g.charging ? g.power : 0;
  const grad = ctx.createLinearGradient(px, 0, px + 276, 0);
  grad.addColorStop(0, '#37c978'); grad.addColorStop(0.6, '#ffc400'); grad.addColorStop(1, '#e33f4e');
  ctx.fillStyle = grad; roundRect(ctx, px, py, 276 * pw, 14, 7); ctx.fill();
  ctx.fillStyle = '#dceeff'; ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`Curl: ${g.spin < -0.2 ? '◀ in-turn' : g.spin > 0.2 ? 'out-turn ▶' : 'straight'}  (A/D)`, px, py + 36 > VIEW.h - 6 ? py - 44 : py + 36);
  ctx.restore();
}

function drawBroom(ctx, g) {
  const s = g.activeStone; if (!s) return;
  const wob = Math.sin(g.time * 26) * 10;
  ctx.save(); ctx.translate(s.x + 34, s.y + wob); ctx.rotate(0.5);
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(58, -64); ctx.stroke();
  ctx.fillStyle = '#ffc400'; roundRect(ctx, -26, -6, 52, 15, 6); ctx.fill();
  ctx.strokeStyle = '#d99a00'; ctx.lineWidth = 2;
  for (let i = -20; i <= 20; i += 8) { ctx.beginPath(); ctx.moveTo(i, 8); ctx.lineTo(i - 3, 18); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#123453'; ctx.font = `800 17px ${FONT}`;
  ctx.fillText('SWEEPING!', s.x + 8, s.y - 44);
}

function drawHud(ctx, g) {
  ctx.fillStyle = 'rgba(7,26,45,.88)';
  roundRect(ctx, 28, 16, VIEW.w - 56, 86, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,250,.4)'; ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.font = `800 27px ${FONT}`;
  ctx.fillText('BUTTON & BROOM', 52, 44);
  ctx.font = `600 15px ${FONT}`; ctx.fillStyle = '#a9cbe8';
  ctx.fillText(`End ${Math.min(g.end, ENDS)} of ${ENDS}`, 52, 76);
  // Scoreboard with per-end scores and the hammer.
  const bx = 400, bw = 62;
  ctx.font = `700 14px ${FONT}`; ctx.fillStyle = '#a9cbe8';
  ctx.fillText('END', bx + 118, 34);
  for (let e = 0; e < ENDS; e++) ctx.fillText(String(e + 1), bx + 118 + e * bw, 34);
  ctx.fillText('TOTAL', bx + 118 + ENDS * bw, 34);
  TEAMS.forEach((team, t) => {
    const y = 58 + t * 26;
    ctx.fillStyle = team.color;
    ctx.beginPath(); ctx.arc(bx + 8, y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `800 16px ${FONT}`;
    ctx.fillText(team.name, bx + 24, y);
    if (g.hammer === t) { ctx.fillStyle = '#ffc400'; ctx.fillText('🔨', bx + 92, y - 1); }
    ctx.font = `700 16px ${FONT}`; ctx.fillStyle = '#dceeff';
    for (let e = 0; e < ENDS; e++) {
      const v = g.endScores[e] ? g.endScores[e][t] : '·';
      ctx.fillText(String(v), bx + 118 + e * bw, y);
    }
    ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#ffc400';
    ctx.fillText(String(g.score[t]), bx + 118 + ENDS * bw, y);
  });
  // Stones remaining + whose turn.
  const rx = VIEW.w - 330;
  ctx.font = `700 14px ${FONT}`; ctx.fillStyle = '#a9cbe8';
  ctx.fillText('STONES LEFT', rx, 34);
  TEAMS.forEach((team, t) => {
    const y = 58 + t * 26;
    for (let i = 0; i < STONES_PER_END; i++) {
      ctx.beginPath(); ctx.arc(rx + 12 + i * 30, y, 10, 0, 7);
      ctx.fillStyle = i < g.left[t] ? team.color : 'rgba(255,255,255,.14)';
      ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    }
  });
  ctx.textBaseline = 'alphabetic';
}

function drawBanner(ctx, text) {
  ctx.save();
  ctx.font = `800 34px ${FONT}`;
  const w = ctx.measureText(text).width + 64;
  ctx.fillStyle = 'rgba(7,26,45,.9)';
  roundRect(ctx, (VIEW.w - w) / 2, 150, w, 62, 14); ctx.fill();
  ctx.strokeStyle = '#ffc400'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, 192);
  ctx.restore();
}

function panel(ctx, title, lines, foot) {
  ctx.fillStyle = 'rgba(5,18,33,.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(10,38,66,.96)';
  roundRect(ctx, 340, 150, 600, 400, 20); ctx.fill();
  ctx.strokeStyle = '#7fb6e6'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.font = `800 44px ${FONT}`;
  ctx.fillText(title, VIEW.w / 2, 228);
  ctx.font = `500 19px ${FONT}`; ctx.fillStyle = '#c4e2fa';
  lines.forEach((l, i) => ctx.fillText(l, VIEW.w / 2, 282 + i * 32));
  ctx.fillStyle = '#ffc400'; ctx.font = `800 22px ${FONT}`;
  ctx.fillText(foot, VIEW.w / 2, 508);
  ctx.textAlign = 'left';
}

function drawTitle(ctx) {
  panel(ctx, 'BUTTON & BROOM', [
    'A four-end curling duel against the Rival skip.',
    'Aim with the mouse, hold & release to throw,',
    'curl with A / D, and sweep with Space to carry farther.',
    'Only the team closest to the button scores each end.',
    'Last stone of the end — the hammer 🔨 — is gold.',
  ], 'CLICK TO PLAY');
}

function drawMatchEnd(ctx, g) {
  const [a, b] = g.score;
  const title = a === b ? 'A DRAW ON THE ICE' : a > b ? 'YOU WIN THE BONSPIEL!' : 'THE RIVAL TAKES IT';
  panel(ctx, title, [
    `Final score — You ${a} : ${b} Rival`,
    ...g.endScores.map((e, i) => `End ${i + 1}:  You ${e[0]} — ${e[1]} Rival`),
  ], 'CLICK TO PLAY AGAIN');
}

function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
