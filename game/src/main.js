// Granite & Aurora — match flow: 4 ends, 8 stones a side, hammer rules,
// player calls (draw / guard / takeout / freeze), AI skip, sweeping.

import { BUTTON, HACK, anyMoving, distToButton, inHouse, makeStone, previewPath, scoreEnd, stepStones } from './physics.js';
import { CALLS, aiDelivery, skipLine, solveCall, suggestedCall } from './ai.js';
import { drawGame } from './render.js';
import { brush, cheer, clack, slideStart, toggleMute, uiClick } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const G = {
  mode: 'start', // start | aim | slide | endPanel | matchEnd
  end: 1, ends: 4,
  score: { you: 0, aurora: 0 },
  hammer: 'you',
  turn: 'you',
  left: { you: 8, aurora: 8 },
  stones: [],
  thrown: null,
  trail: [], spray: [],
  sweeping: 0,
  aim: { angle: 0, power: 330, spin: 0.8, tx: BUTTON.x, ty: BUTTON.y },
  call: 'draw', callName: 'DRAW — slide it onto the button',
  preview: [],
  banner: 'Welcome to Granite & Aurora Arena',
  counting: [],
  paused: false,
  aiTimer: 0,
  stats: { takeouts: 0, inHouse: 0, bestEnd: 0 },
  difficulty: 'pro', // club | pro | olympic — keys 5/6/7 on the start screen
  card: [], // per-end points [{you, aurora}] for the broadcast scorecard
  confetti: [],
  mouse: { x: BUTTON.x, y: BUTTON.y, down: false, lastX: 0, lastY: 0, scrub: 0 },
};

function other(team) { return team === 'you' ? 'aurora' : 'you'; }

function refreshCounting() {
  G.counting = scoreEnd(G.stones).counting;
}

function setCall(call) {
  G.call = call;
  const sol = solveCall(call, G.stones, 'you');
  G.aim = { angle: sol.angle, power: sol.power, spin: sol.spin, tx: sol.tx, ty: sol.ty };
  G.callName = `${CALLS[call].name} — ${CALLS[call].blurb}`;
  G.preview = previewPath(G.aim.angle, G.aim.power, G.aim.spin);
}

function beginEnd() {
  G.stones = [];
  G.left = { you: 8, aurora: 8 };
  G.thrown = null;
  G.trail = []; G.spray = [];
  // Hammer team throws last, so the other team leads off.
  G.turn = other(G.hammer);
  G.mode = 'aim';
  G.banner = `End ${G.end}: ${G.turn === 'you' ? 'you lead off' : 'Aurora leads off'} · hammer ${G.hammer === 'you' ? 'YOU' : 'AURORA'}`;
  if (G.turn === 'you') setCall(suggestedCall(G.stones, 'you', 8));
  else G.aiTimer = 1.1;
  refreshCounting();
}

const DIFFICULTY = { club: 1.45, pro: 0.9, olympic: 0.5 };

function newMatch() {
  G.end = 1;
  G.score = { you: 0, aurora: 0 };
  G.hammer = 'you';
  G.stats = { takeouts: 0, inHouse: 0, bestEnd: 0 };
  G.card = [];
  G.confetti = [];
  beginEnd();
}

function burstConfetti() {
  for (let i = 0; i < 180; i++) {
    G.confetti.push({
      x: 200 + Math.random() * 880, y: -20 - Math.random() * 220,
      vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
      r: 3 + Math.random() * 5, rot: Math.random() * 6.3,
      col: ['#e0344a', '#14b8a6', '#f2c14e', '#f8fafc', '#7fe8da'][i % 5],
    });
  }
}

function deliver(team, angle, power, spin, call) {
  const s = makeStone(team, HACK.x, HACK.y);
  s.vx = Math.cos(angle) * power;
  s.vy = Math.sin(angle) * power;
  s.spin = spin;
  s.rot = 0;
  G.stones.push(s);
  G.thrown = s;
  G.left[team]--;
  G.mode = 'slide';
  G.trail = [{ x: s.x, y: s.y }];
  G.banner = skipLine(call, team);
  slideStart();
}

function finishStone() {
  const s = G.thrown;
  G.thrown = null;
  G.sweeping = 0;
  // A stone that never crossed the hog line is removed (unless it hit one).
  if (s && !s.out && s.x < 470 && G.stones.every(o => o === s || o.out || Math.hypot(o.x - s.x, o.y - s.y) > 60)) {
    s.out = true;
    G.banner = 'Hogged! Stone removed — it never crossed the hog line.';
  }
  if (s && s.team === 'you' && inHouse(s)) G.stats.inHouse++;
  refreshCounting();
  if (G.left.you === 0 && G.left.aurora === 0) { finishEnd(); return; }
  G.turn = other(G.turn);
  if (G.left[G.turn] === 1 && G.end === G.ends) G.banner = 'LAST STONE OF THE MATCH — everything on this throw!';
  G.mode = 'aim';
  const lastStone = G.left[G.turn] === 1 && G.end === G.ends;
  if (G.turn === 'you') {
    setCall(suggestedCall(G.stones, 'you', G.left.you));
    if (!lastStone) G.banner = `Your stone — ${G.left.you} left this end`;
  } else {
    G.aiTimer = 1.0;
    if (!lastStone) G.banner = 'Aurora skip is reading the house…';
  }
}

function finishEnd() {
  const sc = scoreEnd(G.stones);
  G.card.push({ you: sc.team === 'you' ? sc.points : 0, aurora: sc.team === 'aurora' ? sc.points : 0 });
  if (sc.team) {
    G.score[sc.team] += sc.points;
    if (sc.team === 'you') G.stats.bestEnd = Math.max(G.stats.bestEnd, sc.points);
    G.banner = sc.team === 'you'
      ? `You score ${sc.points}! ${sc.points >= 3 ? 'A big end — crowd on its feet!' : ''}`
      : `Aurora scores ${sc.points}.`;
    // Hammer goes to the team that did not score.
    G.hammer = other(sc.team);
    cheer(sc.team === 'you' && sc.points >= 2);
  } else {
    G.banner = 'Blank end — no score, hammer stays.';
  }
  refreshCounting();
  G.mode = G.end >= G.ends ? 'matchEnd' : 'endPanel';
  if (G.mode === 'matchEnd') {
    cheer(G.score.you > G.score.aurora);
    if (G.score.you > G.score.aurora) burstConfetti();
  }
}

function update(dt, t) {
  if (G.paused) return;
  // Spray particles fade regardless of mode.
  for (const p of G.spray) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.6; }
  G.spray = G.spray.filter(p => p.life > 0);
  for (const c of G.confetti) { c.x += c.vx * dt + Math.sin(c.rot) * 30 * dt; c.y += c.vy * dt; c.rot += dt * 5; }
  G.confetti = G.confetti.filter(c => c.y < 740);

  if (G.mode === 'aim' && G.turn === 'aurora') {
    G.aiTimer -= dt;
    if (G.aiTimer <= 0) {
      const close = Math.abs(G.score.you - G.score.aurora) <= 2;
      const base = DIFFICULTY[G.difficulty] || 0.9;
      const error = G.end >= 3 && close ? base * 0.62 : base;
      const d = aiDelivery(G.stones, 'aurora', G.left.aurora, error);
      deliver('aurora', d.angle, d.power, d.spin, d.call);
    }
    return;
  }
  if (G.mode !== 'slide') return;

  // Sweeping: scrubbing the mouse (or holding space) while your stone runs.
  const scrubbing = G.mouse.down || keys.has(' ');
  G.mouse.scrub *= Math.pow(0.02, dt);
  const target = G.turn === 'you' && scrubbing ? Math.min(1, 0.45 + G.mouse.scrub / 900) : 0;
  G.sweeping += (target - G.sweeping) * Math.min(1, dt * 7);
  if (G.sweeping > 0.3 && Math.random() < dt * 9) brush(G.sweeping);

  const before = new Map(G.stones.map(s => [s, s.out]));
  const sub = 3;
  for (let i = 0; i < sub; i++) {
    stepStones(G.stones, dt / sub, G.sweeping, G.thrown, (str) => clack(str));
  }
  for (const s of G.stones) {
    if (!s.out) s.rot = (s.rot || 0) + s.spin * dt * 1.6;
    if (!before.get(s) && s.out && G.thrown && s.team !== G.thrown.team && G.thrown.team === 'you') {
      G.stats.takeouts++;
      G.banner = 'TAKEOUT! Their stone is gone.';
      cheer(false);
    }
  }
  if (G.thrown && !G.thrown.out) {
    G.trail.push({ x: G.thrown.x, y: G.thrown.y });
    if (G.trail.length > 90) G.trail.shift();
    if (G.sweeping > 0.25) {
      for (let i = 0; i < 3; i++) {
        G.spray.push({
          x: G.thrown.x + 30 + Math.random() * 26,
          y: G.thrown.y + (Math.random() - 0.5) * 44,
          vx: 40 + Math.random() * 70, vy: (Math.random() - 0.5) * 90,
          r: 1.6 + Math.random() * 2.6, life: 0.7,
        });
      }
    }
  }
  refreshCounting();
  if (!anyMoving(G.stones)) finishStone();
}

// ---- input ----
const keys = new Set();

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height };
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  G.mouse.scrub += Math.abs(p.x - G.mouse.lastX) + Math.abs(p.y - G.mouse.lastY);
  G.mouse.lastX = p.x; G.mouse.lastY = p.y;
  G.mouse.x = p.x; G.mouse.y = p.y;
  if (G.mode === 'aim' && G.turn === 'you' && p.x > HACK.x + 60) {
    G.aim.tx = p.x; G.aim.ty = p.y;
    const curlDrift = G.aim.spin * 91;
    G.aim.angle = Math.atan2((p.y - curlDrift) - HACK.y, p.x - HACK.x);
    G.preview = previewPath(G.aim.angle, G.aim.power, G.aim.spin);
  }
});

canvas.addEventListener('mousedown', (e) => {
  G.mouse.down = true;
  if (G.mode === 'start') { uiClick(); newMatch(); return; }
  if (G.mode === 'endPanel') { uiClick(); G.end++; beginEnd(); return; }
  if (G.mode === 'matchEnd') { uiClick(); newMatch(); return; }
  if (G.mode === 'aim' && G.turn === 'you') {
    deliver('you', G.aim.angle, G.aim.power, G.aim.spin, G.call);
  }
});
window.addEventListener('mouseup', () => { G.mouse.down = false; });
canvas.addEventListener('wheel', (e) => {
  if (G.mode === 'aim' && G.turn === 'you') {
    G.aim.power = Math.max(140, Math.min(640, G.aim.power - Math.sign(e.deltaY) * 14));
    G.preview = previewPath(G.aim.angle, G.aim.power, G.aim.spin);
  }
}, { passive: true });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 'm') { toggleMute(); return; }
  if (k === 'p') { G.paused = !G.paused; return; }
  if (k === 'r') { newMatch(); return; }
  if (G.mode === 'start' && (k === '5' || k === '6' || k === '7')) {
    G.difficulty = k === '5' ? 'club' : k === '6' ? 'pro' : 'olympic';
    uiClick();
    return;
  }
  if (G.mode === 'start' && k === 'enter') { newMatch(); return; }
  if (G.mode === 'endPanel' && k === 'enter') { G.end++; beginEnd(); return; }
  if (G.mode === 'matchEnd' && k === 'enter') { newMatch(); return; }
  if (G.mode !== 'aim' || G.turn !== 'you') return;
  if (k === '1') setCall('draw');
  else if (k === '2') setCall('guard');
  else if (k === '3') setCall('takeout');
  else if (k === '4') setCall('freeze');
  else if (k === 'a' || k === 'arrowleft') { G.aim.spin = -0.8; G.preview = previewPath(G.aim.angle, G.aim.power, G.aim.spin); }
  else if (k === 'd' || k === 'arrowright') { G.aim.spin = 0.8; G.preview = previewPath(G.aim.angle, G.aim.power, G.aim.spin); }
  else if (k === 'w' || k === 'arrowup') { G.aim.power = Math.min(640, G.aim.power + 12); G.preview = previewPath(G.aim.angle, G.aim.power, G.aim.spin); }
  else if (k === 's' || k === 'arrowdown') { G.aim.power = Math.max(140, G.aim.power - 12); G.preview = previewPath(G.aim.angle, G.aim.power, G.aim.spin); }
  else if (k === ' ') { e.preventDefault(); deliver('you', G.aim.angle, G.aim.power, G.aim.spin, G.call); }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

// ---- deterministic screenshot states (?shot=cover|start|play|end) ----
function place(team, x, y, rot = 0.6) {
  const s = makeStone(team, x, y);
  s.rot = rot;
  G.stones.push(s);
  return s;
}

function shotState(name) {
  G.score = { you: 3, aurora: 2 };
  G.end = 3; G.hammer = 'you';
  G.left = { you: 3, aurora: 3 };
  G.stats = { takeouts: 4, inHouse: 9, bestEnd: 3 };
  G.card = [{ you: 2, aurora: 0 }, { you: 0, aurora: 2 }];
  G.difficulty = 'olympic';
  if (name === 'cover' || name === 'start') {
    place('you', BUTTON.x - 24, BUTTON.y - 30, 0.4);
    place('aurora', BUTTON.x + 44, BUTTON.y + 36, 2.1);
    place('you', BUTTON.x - 84, BUTTON.y + 58, 1.2);
    place('aurora', BUTTON.x - 150, BUTTON.y - 96, 0.9);
    place('you', BUTTON.x - 238, BUTTON.y - 18, 1.7); // guard
    const running = place('you', 696, 322, 0.8);
    running.vx = 210; running.vy = 26; running.spin = 0.8;
    G.thrown = running; G.turn = 'you'; G.sweeping = 0.9;
    G.trail = [];
    for (let i = 0; i <= 26; i++) {
      const k = i / 26;
      G.trail.push({ x: 470 + k * 226, y: 392 - Math.sin(k * 2.2) * 40 - k * 36 });
    }
    for (let i = 0; i < 26; i++) {
      G.spray.push({ x: 760 + (i * 37) % 60, y: 312 + (i * 53) % 70, vx: 0, vy: 0, r: 2 + (i % 3), life: 0.8 });
    }
    G.banner = 'Your skip: “Draw weight — right to the button!”';
    G.mode = name === 'start' ? 'start' : 'slide';
  } else if (name === 'play') {
    place('aurora', BUTTON.x - 18, BUTTON.y + 22, 2.4);
    place('you', BUTTON.x - 96, BUTTON.y - 64, 0.5);
    place('aurora', BUTTON.x - 210, BUTTON.y + 30, 1.1);
    place('you', BUTTON.x + 70, BUTTON.y - 88, 1.9);
    G.turn = 'you'; G.mode = 'aim';
    setCall('takeout');
    G.banner = 'Your stone — 3 left this end';
  } else if (name === 'end') {
    G.end = 4; G.score = { you: 6, aurora: 4 };
    place('you', BUTTON.x - 16, BUTTON.y - 12, 0.4);
    place('you', BUTTON.x + 52, BUTTON.y + 40, 1.3);
    place('aurora', BUTTON.x - 110, BUTTON.y + 74, 2.0);
    place('you', BUTTON.x - 230, BUTTON.y - 24, 0.8);
    G.mode = 'matchEnd';
    G.banner = 'You score 2!';
    G.card = [{ you: 2, aurora: 0 }, { you: 0, aurora: 2 }, { you: 2, aurora: 0 }, { you: 2, aurora: 0 }];
    G.confetti = [];
    for (let i = 0; i < 150; i++) {
      G.confetti.push({
        x: 120 + (i * 83) % 1040, y: (i * 47) % 640,
        vx: 0, vy: 0, r: 3 + (i % 4), rot: i * 0.7,
        col: ['#e0344a', '#14b8a6', '#f2c14e', '#f8fafc', '#7fe8da'][i % 5],
      });
    }
  }
  refreshCounting();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotState(shot);
else {
  // Attract board behind the start panel.
  shotState('start');
  G.mode = 'start';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) update(dt, now);
  drawGame(ctx, G, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local playtests only; the game needs no console to play.
window.__curling = G;
