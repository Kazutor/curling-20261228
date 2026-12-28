// Granite & Aurora — stone physics: sliding friction, curl from handle
// rotation, elastic stone-on-stone collisions and out-of-play removal.
// Sheet coordinates are canvas pixels; the house button is BUTTON.

export const SHEET = { x0: 64, x1: 1216, y0: 148, y1: 612 };
export const BUTTON = { x: 1006, y: 380 };
export const HOUSE_R = 152;
export const STONE_R = 17;
export const HACK = { x: 168, y: 380 };
export const BACK_LINE_X = BUTTON.x + HOUSE_R + 34;
export const HOG_LINE_X = 470;

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, id: Math.random() };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

export function anyMoving(stones) { return stones.some(s => !s.out && speedOf(s) > 2.5); }

// Advance every stone by dt seconds. sweeping is 0..1 (brush work in front of
// the thrown stone): it melts a film of water, cutting friction and curl.
export function stepStones(stones, dt, sweeping, thrown, onClack) {
  for (const s of stones) {
    if (s.out) continue;
    const sp = speedOf(s);
    if (sp <= 0) continue;
    const isThrown = thrown && s === thrown;
    // Curl: a rotating stone bends sideways, more as it slows.
    const curlAcc = s.spin * 10 * (isThrown ? 1 - sweeping * 0.55 : 1);
    const px = -s.vy / sp, py = s.vx / sp;
    s.vx += px * curlAcc * dt;
    s.vy += py * curlAcc * dt;
    // Pebble friction, eased by sweeping.
    const fric = 46 * (isThrown ? 1 - sweeping * 0.42 : 1);
    const nsp = Math.max(0, sp - fric * dt);
    if (nsp === 0) { s.vx = 0; s.vy = 0; }
    else { const k = nsp / sp; s.vx *= k; s.vy *= k; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    // Out of play: past the back line or off either side line.
    if (s.x - STONE_R > BACK_LINE_X || s.y - STONE_R < SHEET.y0 + 6 || s.y + STONE_R > SHEET.y1 - 6) {
      s.out = true; s.vx = 0; s.vy = 0;
    }
  }
  // Elastic collisions between equal granite stones.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d === 0 || d >= STONE_R * 2) continue;
      const nx = dx / d, ny = dy / d;
      const push = (STONE_R * 2 - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rvn < 0) {
        const impulse = -rvn * 0.96; // granite is lively, not perfectly so
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        if (onClack && -rvn > 26) onClack(Math.min(1, -rvn / 260), a, b);
      }
    }
  }
}

// Simulate a delivery for the aim preview: same friction and curl, no stones.
export function previewPath(angle, power, spin) {
  const pts = [];
  const s = makeStone('you', HACK.x, HACK.y);
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power; s.spin = spin;
  const dt = 1 / 30;
  for (let i = 0; i < 900; i++) {
    stepStones([s], dt, 0, s, null);
    if (i % 4 === 0) pts.push({ x: s.x, y: s.y });
    if (speedOf(s) <= 0 || s.out) break;
  }
  pts.push({ x: s.x, y: s.y });
  return pts;
}

// Power whose unswept draw finishes near x = targetX on the centre line.
// Binary search on the same integrator the preview uses.
export function powerForDistance(targetX, spin = 0) {
  let lo = 60, hi = 620;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const end = previewPath(0, mid, spin).at(-1);
    if (end.x < targetX) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export function distToButton(s) { return Math.hypot(s.x - BUTTON.x, s.y - BUTTON.y); }
export function inHouse(s) { return !s.out && distToButton(s) <= HOUSE_R + STONE_R; }

// Curling scoring: only the team with the closest stone scores, one point
// for each of its stones closer than the opponent's best.
export function scoreEnd(stones) {
  const live = stones.filter(s => inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: null, points: 0, counting: [] };
  const team = live[0].team;
  const oppBest = live.find(s => s.team !== team);
  const limit = oppBest ? distToButton(oppBest) : Infinity;
  const counting = live.filter(s => s.team === team && distToButton(s) < limit);
  return { team, points: counting.length, counting };
}

export function shotQuality(stones, team) {
  const sc = scoreEnd(stones);
  if (sc.team !== team) return 0;
  return sc.points;
}
