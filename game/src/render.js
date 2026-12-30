// Granite & Aurora — all art is code-drawn on one 1280x720 canvas:
// aurora-night arena, pebbled sheet seen from above, the house, both teams'
// stones, sweepers with a glossy brush trail, and the broadcast HUD.

import { BUTTON, HACK, HOG_LINE_X, HOUSE_R, SHEET, STONE_R, distToButton, inHouse, scoreEnd } from './physics.js';

export const TEAM = {
  you:    { name: 'YOU · CRIMSON', short: 'YOU',    main: '#e0344a', dark: '#8f1626', light: '#ff8b9a' },
  aurora: { name: 'AURORA · TEAL', short: 'AURORA', main: '#14b8a6', dark: '#0a6b60', light: '#7fe8da' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawArena(ctx, G, t) {
  // Night sky and aurora ribbons above the rink boards.
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, '#04101f'); sky.addColorStop(1, '#0b2b44');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173) % 1280, sy = (i * 61) % 120;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + ((i * 37) % 10) / 16})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 16) {
      const y = 26 + band * 22 + Math.sin(x / 190 + t / 2400 + band * 1.7) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ['rgba(64,255,190,0.34)', 'rgba(80,200,255,0.26)', 'rgba(190,120,255,0.20)'][band];
    ctx.lineWidth = 15 - band * 3;
    ctx.stroke();
  }
  // Crowd tiers left and right of the scoreboard.
  for (const [cx, cw] of [[18, 300], [962, 300]]) {
    ctx.fillStyle = '#0a1f33'; rr(ctx, cx, 96, cw, 44, 8); ctx.fill();
    for (let i = 0; i < 130; i++) {
      const px = cx + 8 + ((i * 53) % (cw - 16));
      const py = 104 + ((i * 29) % 30) + Math.sin(t / 300 + i) * 1.4;
      ctx.fillStyle = ['#f2c14e', '#e0344a', '#14b8a6', '#dbeafe', '#f8fafc'][i % 5];
      ctx.beginPath(); ctx.arc(px, py, 3.1, 0, 7); ctx.fill();
    }
  }
  text(ctx, 'GRANITE & AURORA ARENA', 640, 112, 15, '#9fd8ef', 'center', 800);
}

export function drawSheet(ctx, G) {
  // Boards and ice.
  ctx.fillStyle = '#123a5c'; rr(ctx, SHEET.x0 - 16, SHEET.y0 - 16, SHEET.x1 - SHEET.x0 + 32, SHEET.y1 - SHEET.y0 + 32, 18); ctx.fill();
  const ice = ctx.createLinearGradient(SHEET.x0, 0, SHEET.x1, 0);
  ice.addColorStop(0, '#dceef8'); ice.addColorStop(0.55, '#eef7fc'); ice.addColorStop(1, '#d4e9f6');
  ctx.fillStyle = ice; rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 12); ctx.fill();
  // Pebble texture: deterministic speckle.
  ctx.fillStyle = 'rgba(120,170,205,0.20)';
  for (let i = 0; i < 700; i++) {
    const px = SHEET.x0 + ((i * 389) % (SHEET.x1 - SHEET.x0));
    const py = SHEET.y0 + ((i * 271) % (SHEET.y1 - SHEET.y0));
    ctx.fillRect(px, py, 2.4, 2.4);
  }
  // Centre line, hog lines, tee line, back line.
  ctx.strokeStyle = 'rgba(30,90,140,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x0 + 8, BUTTON.y); ctx.lineTo(SHEET.x1 - 8, BUTTON.y); ctx.stroke();
  ctx.strokeStyle = '#d6455a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(HOG_LINE_X, SHEET.y0 + 8); ctx.lineTo(HOG_LINE_X, SHEET.y1 - 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,90,140,0.55)'; ctx.lineWidth = 3;
  for (const lx of [BUTTON.x, BUTTON.x + HOUSE_R + 34]) {
    ctx.beginPath(); ctx.moveTo(lx, SHEET.y0 + 8); ctx.lineTo(lx, SHEET.y1 - 8); ctx.stroke();
  }
  text(ctx, 'HOG LINE', HOG_LINE_X, SHEET.y0 + 22, 12, '#b02a3e', 'center', 800);
  text(ctx, 'BACK LINE', BUTTON.x + HOUSE_R + 30, SHEET.y1 - 20, 12, '#2c5f86', 'right', 800);
  // The house: 12-foot blue, 8-foot white, 4-foot red, button.
  const rings = [[HOUSE_R, '#2e6fb7'], [102, '#f4f9fc'], [56, '#d6455a'], [17, '#f4f9fc']];
  for (const [r, col] of rings) {
    ctx.beginPath(); ctx.arc(BUTTON.x, BUTTON.y, r, 0, 7);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,100,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(BUTTON.x, BUTTON.y, 5, 0, 7); ctx.fillStyle = '#123a5c'; ctx.fill();
  text(ctx, 'THE HOUSE', BUTTON.x - 118, BUTTON.y - HOUSE_R + 16, 13, '#2c5f86', 'center', 800);
  // Hack at the delivery end.
  ctx.fillStyle = '#334155';
  rr(ctx, HACK.x - 26, HACK.y - 30, 12, 24, 4); ctx.fill();
  rr(ctx, HACK.x - 26, HACK.y + 6, 12, 24, 4); ctx.fill();
  text(ctx, 'HACK', HACK.x - 20, HACK.y + 52, 12, '#2c5f86', 'center', 800);
  // Free-guard zone shading.
  ctx.fillStyle = 'rgba(46,111,183,0.07)';
  ctx.fillRect(HOG_LINE_X, SHEET.y0 + 8, BUTTON.x - HOUSE_R - HOG_LINE_X, SHEET.y1 - SHEET.y0 - 16);
  text(ctx, 'FREE-GUARD ZONE', (HOG_LINE_X + BUTTON.x - HOUSE_R) / 2, SHEET.y1 - 20, 12, '#2c5f86', 'center', 800);
}

export function drawBrushTrail(ctx, G) {
  // Glossy swept path behind the travelling stone.
  if (G.trail.length < 2) return;
  ctx.lineCap = 'round';
  for (let i = 1; i < G.trail.length; i++) {
    const a = G.trail[i - 1], b = G.trail[i];
    const k = i / G.trail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + k * 0.5})`;
    ctx.lineWidth = 8 + k * 22;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (const p of G.spray) {
    ctx.fillStyle = `rgba(255,255,255,${p.life * 0.85})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
}

export function drawStone(ctx, s, G, t) {
  if (s.out) return;
  const c = TEAM[s.team];
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 7, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,80,0.28)'; ctx.fill();
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#9fb4c4'); g.addColorStop(0.55, '#5d7488'); g.addColorStop(1, '#33475c');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#22384e'; ctx.lineWidth = 2; ctx.stroke();
  // Coloured handle, rotated by the stone's spin so curl reads on screen.
  const rot = (s.rot || 0);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(rot);
  ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, 7); ctx.fillStyle = c.main; ctx.fill();
  ctx.strokeStyle = c.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = c.light; rr(ctx, -8, -3.4, 16, 6.8, 3.4); ctx.fill();
  ctx.fillStyle = c.dark; ctx.beginPath(); ctx.arc(8, 0, 2.6, 0, 7); ctx.fill();
  ctx.restore();
  const counting = G.counting && G.counting.includes(s);
  if (counting) {
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6 + Math.sin(t / 220) * 1.6, 0, 7);
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3.5; ctx.stroke();
  }
}

function drawSweeper(ctx, x, y, team, phase, flip) {
  const c = TEAM[team];
  ctx.save(); ctx.translate(x, y); ctx.scale(1.25, 1.25 * flip);
  // Shadow, sliding legs with shoes, team jacket, head with cap, broom.
  ctx.beginPath(); ctx.ellipse(2, 27, 20, 6, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,80,0.25)'; ctx.fill();
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, 6); ctx.lineTo(-16, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, 6); ctx.lineTo(14, 20); ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  rr(ctx, -23, 19, 13, 6, 3); ctx.fill();
  rr(ctx, 10, 17, 13, 6, 3); ctx.fill();
  ctx.fillStyle = c.main; rr(ctx, -12, -16, 24, 27, 9); ctx.fill();
  ctx.fillStyle = '#ffffff'; rr(ctx, -12, -2, 24, 5, 2); ctx.fill();
  ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(3, -25, 9, 0, 7); ctx.fill();
  ctx.fillStyle = c.dark; ctx.beginPath(); ctx.arc(3, -28, 9, Math.PI, 0); ctx.fill();
  rr(ctx, 3, -30, 13, 4, 2); ctx.fill();
  const sweep = Math.sin(phase) * 10;
  ctx.strokeStyle = c.dark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(24, 4 + sweep * 0.3); ctx.stroke();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(14, -12); ctx.lineTo(40, 20 + sweep * 0.5); ctx.stroke();
  ctx.fillStyle = '#f2c14e'; rr(ctx, 33, 17 + sweep * 0.5, 19, 9, 3); ctx.fill();
  ctx.restore();
}

export function drawSweepers(ctx, G, t) {
  const s = G.thrown;
  if (!s || s.out || Math.hypot(s.vx, s.vy) < 8) return;
  const sp = Math.hypot(s.vx, s.vy);
  const ux = s.vx / sp, uy = s.vy / sp;
  const px = -uy, py = ux;
  const lead = 46;
  drawSweeper(ctx, s.x + ux * lead + px * 34, s.y + uy * lead + py * 34, s.team, t / 55, 1);
  drawSweeper(ctx, s.x + ux * (lead - 18) - px * 34, s.y + uy * (lead - 18) - py * 34, s.team, t / 55 + 2.4, 1);
  if (G.sweeping > 0.25) {
    text(ctx, 'SWEEP! SWEEP!', s.x + ux * 96, s.y + uy * 96 - 34, 19, '#b02a3e', 'center', 900);
  }
}

export function drawAim(ctx, G) {
  if (G.mode !== 'aim' || G.turn !== 'you') return;
  ctx.setLineDash([3, 11]);
  ctx.strokeStyle = 'rgba(176,42,62,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  G.preview.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.stroke();
  ctx.setLineDash([]);
  const end = G.preview.at(-1);
  if (end) {
    ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, 7);
    ctx.strokeStyle = '#b02a3e'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, 'rest here', end.x, end.y - 30, 13, '#b02a3e', 'center', 800);
  }
  // Broom target marker the skip is holding.
  ctx.strokeStyle = '#123a5c'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(G.aim.tx - 12, G.aim.ty); ctx.lineTo(G.aim.tx + 12, G.aim.ty);
  ctx.moveTo(G.aim.tx, G.aim.ty - 12); ctx.lineTo(G.aim.tx, G.aim.ty + 12);
  ctx.stroke();
}

export function drawHud(ctx, G, t) {
  // Broadcast scoreboard.
  ctx.fillStyle = 'rgba(6,24,40,0.92)'; rr(ctx, 330, 8, 620, 82, 12); ctx.fill();
  ctx.strokeStyle = '#2e6fb7'; ctx.lineWidth = 2; rr(ctx, 330, 8, 620, 82, 12); ctx.stroke();
  text(ctx, `END ${G.end} / ${G.ends}`, 640, 28, 17, '#f2c14e', 'center', 900);
  const hammerTeam = G.hammer;
  for (const [team, x, align] of [['you', 356, 'left'], ['aurora', 924, 'right']]) {
    const c = TEAM[team];
    text(ctx, c.name + (hammerTeam === team ? '  🔨' : ''), x, 52, 19, c.light, align, 900);
    text(ctx, String(G.score[team]), team === 'you' ? 560 : 720, 54, 40, '#ffffff', 'center', 900);
  }
  text(ctx, '—', 640, 54, 30, '#9fd8ef', 'center', 900);
  text(ctx, `HAMMER: ${TEAM[hammerTeam].short}`, 640, 78, 13, '#9fd8ef', 'center', 800);
  // Stones remaining, as handle dots under each name.
  for (const [team, x0] of [['you', 356], ['aurora', 924]]) {
    for (let i = 0; i < 8; i++) {
      const x = team === 'you' ? x0 + i * 20 : x0 - i * 20;
      ctx.beginPath(); ctx.arc(x, 78, 7, 0, 7);
      ctx.fillStyle = i < G.left[team] ? TEAM[team].main : 'rgba(255,255,255,0.16)';
      ctx.fill();
    }
  }
  // Bottom control bar.
  ctx.fillStyle = 'rgba(6,24,40,0.94)'; rr(ctx, 48, 630, 1184, 78, 12); ctx.fill();
  ctx.strokeStyle = '#2e6fb7'; ctx.lineWidth = 2; rr(ctx, 48, 630, 1184, 78, 12); ctx.stroke();
  if (G.mode === 'aim' && G.turn === 'you') {
    text(ctx, `CALL: ${G.callName}`, 72, 654, 20, '#f2c14e', 'left', 900);
    text(ctx, '1 Draw · 2 Guard · 3 Takeout · 4 Freeze · mouse aims · A/D curl · W/S weight · SPACE or click throws', 72, 684, 16, '#dbeafe', 'left', 600);
    // Weight meter.
    const k = (G.aim.power - 120) / 520;
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(ctx, 880, 642, 300, 18, 9); ctx.fill();
    const wg = ctx.createLinearGradient(880, 0, 1180, 0);
    wg.addColorStop(0, '#14b8a6'); wg.addColorStop(0.6, '#f2c14e'); wg.addColorStop(1, '#e0344a');
    ctx.fillStyle = wg; rr(ctx, 880, 642, Math.max(18, 300 * Math.min(1, Math.max(0, k))), 18, 9); ctx.fill();
    text(ctx, 'WEIGHT', 1030, 678, 13, '#9fd8ef', 'center', 800);
    text(ctx, G.aim.spin < 0 ? 'curl ↺ in-turn' : 'curl ↻ out-turn', 1030, 700, 13, '#dbeafe', 'center', 700);
  } else if (G.mode === 'slide') {
    text(ctx, G.turn === 'you' ? 'SWEEP! Hold mouse / SPACE and scrub — brushing carries the stone farther and straighter' : 'Aurora delivers… watch the line', 72, 660, 19, '#f2c14e', 'left', 800);
    text(ctx, G.banner, 72, 690, 16, '#dbeafe', 'left', 600);
  } else {
    text(ctx, G.banner, 72, 660, 20, '#f2c14e', 'left', 800);
    text(ctx, 'M mute · P pause · R restart match', 72, 690, 15, '#dbeafe', 'left', 600);
  }
  if (G.paused) {
    ctx.fillStyle = 'rgba(4,16,31,0.72)'; ctx.fillRect(0, 0, 1280, 720);
    text(ctx, 'PAUSED', 640, 350, 54, '#ffffff', 'center', 900);
    text(ctx, 'P to resume', 640, 398, 20, '#9fd8ef', 'center', 700);
  }
}

export function drawHouseZoom(ctx, G) {
  // Broadcast inset: magnified house so shot stones read at a glance.
  const x = 1092, y = 158, r = 62;
  ctx.fillStyle = 'rgba(6,24,40,0.92)'; rr(ctx, x - r - 12, y - r - 26, r * 2 + 24, r * 2 + 44, 12); ctx.fill();
  ctx.strokeStyle = '#2e6fb7'; ctx.lineWidth = 2; rr(ctx, x - r - 12, y - r - 26, r * 2 + 24, r * 2 + 44, 12); ctx.stroke();
  text(ctx, 'HOUSE CAM', x, y - r - 12, 13, '#f2c14e', 'center', 900);
  const scale = r / (HOUSE_R + 26);
  const rings = [[HOUSE_R, '#2e6fb7'], [102, '#f4f9fc'], [56, '#d6455a'], [17, '#f4f9fc']];
  for (const [rad, col] of rings) {
    ctx.beginPath(); ctx.arc(x, y, rad * scale, 0, 7); ctx.fillStyle = col; ctx.fill();
  }
  for (const s of G.stones) {
    if (s.out || distToButton(s) > HOUSE_R + 30) continue;
    ctx.beginPath();
    ctx.arc(x + (s.x - BUTTON.x) * scale, y + (s.y - BUTTON.y) * scale, STONE_R * scale, 0, 7);
    ctx.fillStyle = TEAM[s.team].main; ctx.fill();
    ctx.strokeStyle = '#22384e'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const sc = scoreEnd(G.stones);
  const shotStone = G.stones.filter(s => !s.out && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const measure = shotStone ? ` · shot ${Math.round(distToButton(shotStone))}px` : '';
  text(ctx, sc.team ? `${TEAM[sc.team].short} counting ${sc.points}${measure}` : 'house empty', x, y + r + 8, 12, '#dbeafe', 'center', 800);
}

export function drawStart(ctx, G, t) {
  drawArena(ctx, G, t); drawSheet(ctx, G); drawBrushTrail(ctx, G);
  for (const s of G.stones) drawStone(ctx, s, G, t);
  drawSweepers(ctx, G, t); drawHouseZoom(ctx, G); drawHud(ctx, G, t);
  ctx.fillStyle = 'rgba(4,16,31,0.66)'; rr(ctx, 58, 168, 560, 424, 18); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; rr(ctx, 58, 168, 560, 424, 18); ctx.stroke();
  text(ctx, 'GRANITE & AURORA', 338, 222, 46, '#ffffff', 'center', 900);
  text(ctx, 'C U R L I N G', 338, 262, 26, '#7fe8da', 'center', 900);
  text(ctx, '4 ends · 8 stones a side · hammer to the loser of each end', 338, 300, 16, '#dbeafe', 'center', 700);
  const rows = [
    ['CALL THE SHOT', '1 Draw · 2 Guard · 3 Takeout · 4 Freeze'],
    ['AIM', 'mouse moves the broom · A/D sets the curl'],
    ['WEIGHT', 'W/S or wheel · SPACE / click to deliver'],
    ['SWEEP', 'hold mouse and scrub — carry it farther, straighter'],
    ['SCORE', 'closest stone counts; only one team scores per end'],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 92, 340 + i * 32, 16, '#f2c14e', 'left', 900);
    text(ctx, b, 238, 340 + i * 32, 16, '#ffffff', 'left', 600);
  });
  const diffs = [['5 CLUB', 'club'], ['6 PRO', 'pro'], ['7 OLYMPIC', 'olympic']];
  diffs.forEach(([label, key], i) => {
    const bx = 128 + i * 148, active = G.difficulty === key;
    ctx.fillStyle = active ? '#f2c14e' : 'rgba(255,255,255,0.12)';
    rr(ctx, bx, 512, 132, 30, 15); ctx.fill();
    text(ctx, label, bx + 66, 528, 15, active ? '#123a5c' : '#dbeafe', 'center', 900);
  });
  text(ctx, 'skip difficulty — press 5 / 6 / 7', 338, 500, 13, '#9fd8ef', 'center', 700);
  const pulse = 0.75 + Math.sin(t / 260) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER — FIRST END', 338, 574, 20, '#ffffff', 'center', 900);
  ctx.globalAlpha = 1;
}

export function drawEndPanel(ctx, G, t) {
  ctx.fillStyle = 'rgba(4,16,31,0.72)'; rr(ctx, 340, 210, 600, 300, 18); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; rr(ctx, 340, 210, 600, 300, 18); ctx.stroke();
  if (G.mode === 'matchEnd') {
    const won = G.score.you > G.score.aurora;
    text(ctx, won ? '🏆 YOU WIN THE MATCH' : G.score.you === G.score.aurora ? '🤝 HONOURS EVEN' : 'AURORA TAKES IT', 640, 272, 40, '#ffffff', 'center', 900);
    text(ctx, `FINAL  YOU ${G.score.you} — ${G.score.aurora} AURORA`, 640, 322, 26, '#f2c14e', 'center', 900);
    text(ctx, `takeouts ${G.stats.takeouts} · stones in house ${G.stats.inHouse} · best end ${G.stats.bestEnd}`, 640, 366, 18, '#dbeafe', 'center', 700);
    text(ctx, 'ENTER / click — play the match again', 640, 430, 20, '#7fe8da', 'center', 800);
  } else {
    text(ctx, `END ${G.end} COMPLETE`, 640, 268, 36, '#ffffff', 'center', 900);
    text(ctx, G.banner, 640, 318, 22, '#f2c14e', 'center', 800);
    text(ctx, `YOU ${G.score.you} — ${G.score.aurora} AURORA · hammer: ${TEAM[G.hammer].short}`, 640, 362, 20, '#dbeafe', 'center', 700);
    text(ctx, 'ENTER / click — next end', 640, 430, 20, '#7fe8da', 'center', 800);
  }
}

export function drawScorecard(ctx, G) {
  // End-by-end broadcast scorecard, top-left under the crowd.
  if (!G.card || G.card.length === 0) return;
  const x = 48, y = 158, w = 252, rowH = 24;
  ctx.fillStyle = 'rgba(6,24,40,0.92)'; rr(ctx, x, y, w, rowH * 3 + 14, 10); ctx.fill();
  ctx.strokeStyle = '#2e6fb7'; ctx.lineWidth = 2; rr(ctx, x, y, w, rowH * 3 + 14, 10); ctx.stroke();
  text(ctx, 'END', x + 12, y + 19, 13, '#9fd8ef', 'left', 900);
  for (let e = 0; e < G.ends; e++) {
    text(ctx, String(e + 1), x + 92 + e * 40, y + 19, 13, e + 1 === G.end ? '#f2c14e' : '#9fd8ef', 'center', 900);
  }
  for (const [team, ry] of [['you', y + 19 + rowH], ['aurora', y + 19 + rowH * 2]]) {
    text(ctx, TEAM[team].short, x + 12, ry, 13, TEAM[team].light, 'left', 900);
    for (let e = 0; e < G.ends; e++) {
      const v = G.card[e] ? G.card[e][team] : null;
      text(ctx, v === null ? '·' : String(v), x + 92 + e * 40, ry, 15, v > 0 ? '#ffffff' : '#7d99b5', 'center', 800);
    }
  }
}

export function drawConfetti(ctx, G) {
  for (const c of G.confetti || []) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.col; ctx.fillRect(-c.r, -c.r * 0.55, c.r * 2, c.r * 1.1);
    ctx.restore();
  }
}

export function drawGame(ctx, G, t) {
  if (G.mode === 'start') { drawStart(ctx, G, t); return; }
  drawArena(ctx, G, t);
  drawSheet(ctx, G);
  drawBrushTrail(ctx, G);
  drawAim(ctx, G);
  for (const s of G.stones) drawStone(ctx, s, G, t);
  drawSweepers(ctx, G, t);
  drawHouseZoom(ctx, G);
  drawScorecard(ctx, G);
  drawHud(ctx, G, t);
  if (G.mode === 'endPanel' || G.mode === 'matchEnd') drawEndPanel(ctx, G, t);
  drawConfetti(ctx, G);
}
