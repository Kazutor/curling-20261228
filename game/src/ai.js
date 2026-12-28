// The Aurora skip: reads the house, picks a call (draw, guard, takeout,
// freeze), then delivers with human error that shrinks as the match tightens.

import { BUTTON, HACK, HOUSE_R, distToButton, inHouse, powerForDistance, scoreEnd } from './physics.js';

export const CALLS = {
  draw:    { name: 'DRAW',    blurb: 'slide it onto the button' },
  guard:   { name: 'GUARD',   blurb: 'park it in front of the house' },
  takeout: { name: 'TAKEOUT', blurb: 'blast their shot stone out' },
  freeze:  { name: 'FREEZE',  blurb: 'stop dead against their stone' },
};

// Decide what the player is being offered as a preset, from the live house.
export function suggestedCall(stones, team, stonesLeft) {
  const sc = scoreEnd(stones);
  const oppIn = stones.filter(s => s.team !== team && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (oppIn.length && sc.team !== team) return stonesLeft <= 2 ? 'takeout' : 'freeze';
  if (sc.team === team && sc.points >= 1) return 'guard';
  return 'draw';
}

// Aim solution for a call: angle, power and handle spin from the hack.
export function solveCall(call, stones, team) {
  const oppIn = stones.filter(s => s.team !== team && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  const ownIn = stones.filter(s => s.team === team && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  let tx = BUTTON.x, ty = BUTTON.y, extra = 0;
  if (call === 'guard') {
    const protect = ownIn[0] || { x: BUTTON.x, y: BUTTON.y };
    tx = BUTTON.x - HOUSE_R - 78; ty = protect.y;
  } else if (call === 'takeout' && oppIn.length) {
    tx = oppIn[0].x; ty = oppIn[0].y; extra = 150;
  } else if (call === 'freeze' && oppIn.length) {
    tx = oppIn[0].x - 36; ty = oppIn[0].y;
  } else if (call === 'draw' && ownIn.length && distToButton(ownIn[0]) < 40) {
    ty = BUTTON.y + (ownIn[0].y <= BUTTON.y ? 62 : -62); // draw to the open side
  }
  const spin = ty < BUTTON.y ? -0.8 : 0.8;
  // Aim off by the expected curl so the stone bends back onto the target.
  const curlDrift = spin * 91;
  const angle = Math.atan2((ty - curlDrift) - HACK.y, tx - HACK.x);
  const power = powerForDistance(tx, spin) + extra;
  return { angle, power, spin, tx, ty };
}

// Aurora's delivery: same solver, plus execution error. errorScale 1 is a
// club curler; late in a close match the skip is near-perfect.
export function aiDelivery(stones, team, stonesLeft, errorScale = 1) {
  const call = suggestedCall(stones, team, stonesLeft);
  const sol = solveCall(call, stones, team);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  return {
    call,
    angle: sol.angle + gauss() * 0.011 * errorScale,
    power: sol.power * (1 + gauss() * 0.028 * errorScale),
    spin: sol.spin,
  };
}

export function skipLine(call, team) {
  const lines = {
    draw: ['“Draw weight — right to the button!”', '“Nice and quiet, park it on the pin.”'],
    guard: ['“Guard up! Protect the house!”', '“Out front — make them come to us.”'],
    takeout: ['“Peel it! Take their stone out!”', '“Hit weight — clear the house!”'],
    freeze: ['“Freeze onto it, soft hands.”', '“Snuggle up against theirs.”'],
  };
  const pool = lines[call] || lines.draw;
  return (team === 'you' ? 'Your skip: ' : 'Aurora skip: ') + pool[Math.floor(Math.random() * pool.length)];
}
