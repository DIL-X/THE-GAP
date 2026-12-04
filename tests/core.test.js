// Automated checks of GAP's core mathematics and printable geometry.
// Run with: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/core.js');

const FB = { a: 40, b: 90, c: 80, d: 100, br: 'open' };
const SC = { r: 30, l: 100, e: 10 };
const W2 = 10, H = 1e-6;

test('four-bar: closed-form velocities match a numerical derivative of position', () => {
  for (let deg = 5; deg < 360; deg += 17) {
    const t = deg * G.DEG, q = G.fourbarPose(FB, t), q2 = G.fourbarPose(FB, t + H), v = G.fourbarVel(FB, q, W2);
    assert.ok(Math.abs((q2.t4 - q.t4) / H * W2 - v.w4) < 1e-4, `w4 at ${deg} deg`);
    assert.ok(Math.abs((q2.t3 - q.t3) / H * W2 - v.w3) < 1e-4, `w3 at ${deg} deg`);
  }
});

test('four-bar: velocity polygon closes (V_A + V_BA = V_B)', () => {
  for (let deg = 0; deg < 360; deg += 10) {
    const q = G.fourbarPose(FB, deg * G.DEG), v = G.fourbarVel(FB, q, W2);
    assert.ok(Math.hypot(v.VA[0] + v.VBA[0] - v.VB[0], v.VA[1] + v.VBA[1] - v.VB[1]) < 1e-6);
  }
});

test('four-bar: reference value used in the proposal (w4 = 2.83 rad/s at 60 deg)', () => {
  const v = G.fourbarVel(FB, G.fourbarPose(FB, 60 * G.DEG), W2);
  assert.equal(v.w4.toFixed(2), '2.83');
});

test('four-bar: Grashof classification', () => {
  assert.match(G.grashof(FB).cls, /crank–rocker/);
  assert.match(G.grashof({ a: 100, b: 90, c: 80, d: 40 }).cls, /double crank/);
  assert.match(G.grashof({ a: 90, b: 40, c: 80, d: 100 }).cls, /double rocker/);
  assert.match(G.grashof({ a: 75, b: 90, c: 80, d: 100 }).cls, /Non-Grashof/);
});

test('slider-crank: slider velocity matches a numerical derivative and the polygon closes', () => {
  for (let deg = 3; deg < 360; deg += 23) {
    const t = deg * G.DEG, q = G.sliderPose(SC, t), q2 = G.sliderPose(SC, t + H), v = G.sliderVel(SC, q, W2);
    assert.ok(Math.abs((q2.B[0] - q.B[0]) / H * W2 - v.vB) < 1e-3);
    assert.ok(Math.hypot(v.VA[0] + v.VBA[0] - v.VB[0], v.VA[1] + v.VBA[1] - v.VB[1]) < 1e-6);
  }
});

test('gears: standard dimensions and contact ratio (m = 2, z = 18/36, alpha = 20 deg)', () => {
  const g1 = G.gearData(2, 18, 20), g2 = G.gearData(2, 36, 20);
  assert.equal(2 * g1.rp, 36); assert.equal(2 * g1.ra, 40); assert.equal(2 * g1.rf, 31);
  assert.equal(g1.rp + g2.rp, 54);
  const eps = G.contactRatio(g1, g2);
  assert.ok(eps > 1.55 && eps < 1.65, `contact ratio ${eps}`);
});

test('STL parts are closed solids (every edge shared by exactly two faces)', () => {
  const link = G.extrude(G.axisShape(G.capsuleTop(40, 5), [{ x: 0, r: 1.65 }, { x: 40, r: 1.65 }]), 4);
  const block = G.extrude(G.axisShape(G.rectTop(-10, 10, 7), [{ x: 0, r: 1.65 }]), 4);
  const rail = G.extrude(G.axisShape(G.rectTop(0, 100, 2), []), 4);
  assert.equal(G.closedCheck(link), 0); assert.equal(G.closedCheck(block), 0); assert.equal(G.closedCheck(rail), 0);
  for (const [m, z] of [[1, 12], [2, 18], [1.5, 45], [0.8, 80]]) assert.equal(G.closedCheck(G.gearMesh(G.gearData(m, z, 20, 0.1), 1.65, 6)), 0, `gear m${m} z${z}`);
});

test('STL export has one facet per triangle', () => {
  const link = G.extrude(G.axisShape(G.capsuleTop(40, 5), [{ x: 0, r: 1.65 }, { x: 40, r: 1.65 }]), 4);
  const stl = G.toSTL('crank', link);
  assert.equal((stl.match(/facet normal/g) || []).length, link.length);
  assert.ok(stl.startsWith('solid crank') && stl.trim().endsWith('endsolid crank'));
});

test('cam: cycloidal rise is smooth, closed STL, sensible pressure angle', () => {
  const P = { rb: 20, rr: 6, h: 15, rise: 120, dwell1: 60, ret: 120, law: 'cycloidal' };
  assert.ok(Math.abs(G.camMotion(P, 0).s) < 1e-9);
  assert.ok(Math.abs(G.camMotion(P, 120).s - 15) < 1e-9);
  assert.ok(Math.abs(G.camMotion(P, 60).s - 7.5) < 1e-9);
  assert.ok(Math.abs(G.camMotion(P, 0).s2) < 1e-6 && Math.abs(G.camMotion(P, 120).s2) < 1e-6);
  const pr = G.camProfile(P, 1);
  const pa = Math.max(...pr.info.map(i => Math.abs(i.pa)));
  assert.ok(pa > 20 && pa < 30);
  const r = Math.hypot(...pr.prof[0]);
  assert.ok(Math.abs(r - P.rb) < 1e-6);
  const mesh = G.ringMesh(pr.prof, 1.65, 6);
  assert.strictEqual(G.closedCheck(mesh), 0);
});
