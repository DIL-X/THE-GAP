// GAP for Mechanisms — core: kinematics, involute gears, triangulation, STL export
// MIT License, (c) 2026 Ayush Pratap, DIL-X, National Chung Cheng University
// ===== GAP core: kinematics, gear geometry, STL =====
const TAU = Math.PI * 2, DEG = Math.PI / 180;

// ---------- Four-bar (Norton loop: a e^{i t2} + b e^{i t3} - c e^{i t4} - d = 0) ----------
function fourbarPose(P, t2) {
  const { a, b, c, d, br } = P;
  const A = [a * Math.cos(t2), a * Math.sin(t2)], O4 = [d, 0];
  const dx = O4[0] - A[0], dy = O4[1] - A[1], L = Math.hypot(dx, dy);
  if (L > b + c - 1e-9 || L < Math.abs(b - c) + 1e-9) return null;
  const x = (b * b - c * c + L * L) / (2 * L), h = Math.sqrt(Math.max(b * b - x * x, 0));
  const ux = dx / L, uy = dy / L, s = br === 'crossed' ? -1 : 1;
  const B = [A[0] + x * ux - s * h * uy, A[1] + x * uy + s * h * ux];
  const t3 = Math.atan2(B[1] - A[1], B[0] - A[0]), t4 = Math.atan2(B[1], B[0] - d);
  return { A, B, O2: [0, 0], O4, t2, t3, t4 };
}
function fourbarVel(P, q, w2) {
  const { a, b, c } = P, { t2, t3, t4 } = q;
  const w3 = (a * w2 / b) * Math.sin(t4 - t2) / Math.sin(t3 - t4);
  const w4 = (a * w2 / c) * Math.sin(t2 - t3) / Math.sin(t4 - t3);
  const VA = [-w2 * q.A[1], w2 * q.A[0]];
  const VB = [-w4 * q.B[1], w4 * (q.B[0] - P.d)];
  const VBA = [-w3 * (q.B[1] - q.A[1]), w3 * (q.B[0] - q.A[0])];
  return { w3, w4, VA, VB, VBA };
}
function couplerPoint(q, p, off) {
  const c = Math.cos(q.t3), s = Math.sin(q.t3);
  return [q.A[0] + p * c - off * s, q.A[1] + p * s + off * c];
}
function grashof(P) {
  const L = [['ground', P.d], ['crank', P.a], ['coupler', P.b], ['rocker', P.c]];
  const v = L.map(x => x[1]).sort((x, y) => x - y);
  const S = v[0], Lg = v[3], sum = S + Lg, rest = v[1] + v[2];
  const shortest = L.find(x => x[1] === S)[0];
  if (Math.abs(sum - rest) < 1e-9) return { cls: 'Change-point (Grashof special case)', full: true, note: 'The linkage can flip between branches at the change point.' };
  if (sum > rest) return { cls: 'Non-Grashof: triple rocker', full: false, note: 'No link can make a full turn; the input only rocks.' };
  if (shortest === 'ground') return { cls: 'Grashof: double crank (drag link)', full: true, note: 'Both side links make full turns.' };
  if (shortest === 'crank') return { cls: 'Grashof: crank–rocker', full: true, note: 'The crank turns fully; the rocker oscillates.' };
  if (shortest === 'rocker') return { cls: 'Grashof: rocker–crank', full: false, note: 'The output link turns fully; the input only rocks.' };
  return { cls: 'Grashof: double rocker', full: false, note: 'The coupler turns fully; both side links rock.' };
}

// ---------- Slider-crank (slider path y = e) ----------
function sliderPose(P, t2) {
  const { r, l, e } = P;
  const A = [r * Math.cos(t2), r * Math.sin(t2)];
  const dy = e - A[1];
  if (Math.abs(dy) > l - 1e-9) return null;
  const B = [A[0] + Math.sqrt(l * l - dy * dy), e];
  const t3 = Math.atan2(B[1] - A[1], B[0] - A[0]);
  return { A, B, O2: [0, 0], t2, t3 };
}
function sliderVel(P, q, w2) {
  const { r, l } = P;
  const w3 = -r * w2 * Math.cos(q.t2) / (l * Math.cos(q.t3));
  const vB = -r * w2 * Math.sin(q.t2) - l * w3 * Math.sin(q.t3);
  const VA = [-w2 * q.A[1], w2 * q.A[0]];
  const VBA = [-w3 * (q.B[1] - q.A[1]), w3 * (q.B[0] - q.A[0])];
  return { w3, vB, VA, VB: [vB, 0], VBA };
}

// ---------- Sweep over one crank turn ----------
function sweep(kind, P, w2, step = 1) {
  const out = [];
  for (let deg = 0; deg <= 360; deg += step) {
    const t = deg * DEG;
    const q = kind === 'fourbar' ? fourbarPose(P, t) : sliderPose(P, t);
    if (!q) { out.push({ deg, ok: false }); continue; }
    const v = kind === 'fourbar' ? fourbarVel(P, q, w2) : sliderVel(P, q, w2);
    out.push({ deg, ok: true, q, v });
  }
  // accelerations by central difference over the crank angle (constant w2)
  const dt = step * DEG / Math.abs(w2 || 1);
  for (let i = 0; i < out.length; i++) {
    const p = out[i], a = out[Math.max(i - 1, 0)], b = out[Math.min(i + 1, out.length - 1)];
    if (!p.ok || !a.ok || !b.ok || a === b) continue;
    const span = (out.indexOf(b) - out.indexOf(a)) * dt;
    p.al3 = (b.v.w3 - a.v.w3) / span;
    if (kind === 'fourbar') p.al4 = (b.v.w4 - a.v.w4) / span; else p.aB = (b.v.vB - a.v.vB) / span;
  }
  return out;
}

// ---------- Involute spur gear (ISO 53 basic rack, no profile shift) ----------
const inv = x => Math.tan(x) - x;
function gearData(m, z, alphaDeg, backlash = 0) {
  const al = alphaDeg * DEG, rp = m * z / 2, rb = rp * Math.cos(al);
  const ra = rp + m, rf = rp - 1.25 * m;
  const s = Math.PI * m / 2 - backlash / 2;          // tooth thickness at pitch circle
  return { m, z, al, rp, rb, ra, rf, s };
}
function gearOutline(g, nFlank = 14) {
  const { z, al, rp, rb, ra, rf, s } = g;
  const beta = r => s / (2 * rp) + inv(al) - inv(Math.acos(Math.min(rb / r, 1)));
  const rLow = Math.max(rb, rf), pts = [];
  const pol = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
  for (let i = 0; i < z; i++) {
    const c = i * TAU / z, nxt = c + TAU / z;
    pts.push(pol(rf, c - beta(rLow) - 2e-3));
    for (let k = 0; k <= nFlank; k++) { const r = rLow + (ra - rLow) * k / nFlank; pts.push(pol(r, c - beta(r))); }
    const b1 = beta(ra);
    if (b1 > 0) for (let k = 1; k < 4; k++) pts.push(pol(ra, c - b1 + 2 * b1 * k / 4));
    for (let k = nFlank; k >= 0; k--) { const r = rLow + (ra - rLow) * k / nFlank; pts.push(pol(r, c + beta(r))); }
    pts.push(pol(rf, c + beta(rLow) + 2e-3));
    const a0 = c + beta(rLow) + 2e-3, a1 = nxt - beta(rLow) - 2e-3;
    for (let k = 1; k < 4; k++) pts.push(pol(rf, a0 + (a1 - a0) * k / 4));
  }
  // drop duplicate neighbours
  return pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-7; });
}
function contactRatio(g1, g2) {
  const a = g1.rp + g2.rp;
  return (Math.sqrt(g1.ra ** 2 - g1.rb ** 2) + Math.sqrt(g2.ra ** 2 - g2.rb ** 2) - a * Math.sin(g1.al)) / (Math.PI * g1.m * Math.cos(g1.al));
}
const ISO54 = [0.5, 0.6, 0.8, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8];

// ---------- 2D triangulation (ear clipping, simple polygon) ----------
function area2(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; }
function earClip(poly) {
  let P = area2(poly) < 0 ? poly.slice().reverse() : poly.slice();
  let idx = P.map((_, i) => i); const tris = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTri = (p, a, b, c) => cross(a, b, p) > 1e-12 && cross(b, c, p) > 1e-12 && cross(c, a, p) > 1e-12;
  let guard = 0;
  while (idx.length > 3 && guard++ < 100000) {
    let clipped = false;
    for (let k = 0; k < idx.length; k++) {
      const i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
      const a = P[i0], b = P[i1], c = P[i2];
      const cr = cross(a, b, c);
      if (Math.abs(cr) < 1e-12) { // collinear: drop middle point
        idx.splice(k, 1); clipped = true; break;
      }
      if (cr < 0) continue;
      let ok = true;
      for (const j of idx) { if (j === i0 || j === i1 || j === i2) continue; if (inTri(P[j], a, b, c)) { ok = false; break; } }
      if (!ok) continue;
      tris.push([a, b, c]); idx.splice(k, 1); clipped = true; break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) { const [a, b, c] = idx.map(i => P[i]); if (Math.abs(cross(a, b, c)) > 1e-12) tris.push([a, b, c]); }
  return tris;
}
// Shape whose holes all lie on the x-axis: give the upper outline from (xL,0) to (xR,0); returns CCW triangles of the whole shape
function axisShape(topPath, holes, seg = 24) {
  const upper = topPath.slice();
  const hs = holes.slice().sort((p, q) => q.x - p.x);   // right to left
  for (const h of hs) {
    for (let k = 0; k <= seg; k++) { const t = Math.PI * k / seg; upper.push([h.x + h.r * Math.cos(t), (k === 0 || k === seg) ? 0 : h.r * Math.sin(t)]); }
  }
  const lower = upper.map(p => [p[0], p[1] === 0 ? 0 : -p[1]]).reverse();
  return earClip(upper).concat(earClip(lower));
}
function capsuleTop(L, R, seg = 16) {
  const p = [];
  for (let k = 0; k <= seg; k++) { const t = Math.PI - (Math.PI / 2) * k / seg; p.push([R * Math.cos(t), k === 0 ? 0 : R * Math.sin(t)]); }
  for (let k = 0; k <= seg; k++) { const t = Math.PI / 2 - (Math.PI / 2) * k / seg; p.push([L + R * Math.cos(t), k === seg ? 0 : R * Math.sin(t)]); }
  return p;
}
const rectTop = (x0, x1, h) => [[x0, 0], [x0, h], [x1, h], [x1, 0]];

// ---------- Extrusion to a closed mesh ----------
function extrude(tris2D, t, dx = 0, dy = 0) {
  const key = p => (p[0] + 0).toFixed(5) + ',' + (p[1] + 0).toFixed(5);
  const out = [], edges = new Map();
  const T = tris2D.map(tr => { const ar = (tr[1][0] - tr[0][0]) * (tr[2][1] - tr[0][1]) - (tr[1][1] - tr[0][1]) * (tr[2][0] - tr[0][0]); return ar < 0 ? [tr[0], tr[2], tr[1]] : tr; });
  const P3 = (p, z) => [p[0] + dx, p[1] + dy, z];
  for (const [a, b, c] of T) {
    out.push([P3(a, t), P3(b, t), P3(c, t)]);
    out.push([P3(a, 0), P3(c, 0), P3(b, 0)]);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const k1 = key(u) + '|' + key(v), k2 = key(v) + '|' + key(u);
      if (edges.has(k2)) edges.delete(k2); else edges.set(k1, [u, v]);
    }
  }
  for (const [u, v] of edges.values()) {
    out.push([P3(u, 0), P3(v, 0), P3(v, t)]);
    out.push([P3(u, 0), P3(v, t), P3(u, t)]);
  }
  return out;
}
function gearMesh(g, bore, t, dx = 0, dy = 0) {
  const o = gearOutline(g), tris = [];
  for (let i = 0; i < o.length; i++) {
    const p = o[i], q = o[(i + 1) % o.length];
    const fp = Math.atan2(p[1], p[0]), fq = Math.atan2(q[1], q[0]);
    const bp = [bore * Math.cos(fp), bore * Math.sin(fp)], bq = [bore * Math.cos(fq), bore * Math.sin(fq)];
    tris.push([bp, p, q]);
    if (Math.hypot(bp[0] - bq[0], bp[1] - bq[1]) > 1e-7) tris.push([bp, q, bq]);
  }
  return extrude(tris, t, dx, dy);
}
function meshBounds(m) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const tr of m) for (const p of tr) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return { x0, x1, y0, y1 }; }
function shiftMesh(m, dx, dy) { return m.map(tr => tr.map(p => [p[0] + dx, p[1] + dy, p[2]])); }
function toSTL(name, mesh) {
  const L = ['solid ' + name];
  for (const [a, b, c] of mesh) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const ln = Math.hypot(...n) || 1; n = n.map(x => x / ln);
    L.push(`facet normal ${n.map(x => x.toFixed(6)).join(' ')}`, ' outer loop');
    for (const p of [a, b, c]) L.push(`  vertex ${p.map(x => x.toFixed(4)).join(' ')}`);
    L.push(' endloop', 'endfacet');
  }
  L.push('endsolid ' + name);
  return L.join('\n');
}
// mesh check: every edge used exactly twice, in opposite directions
function closedCheck(mesh) {
  const key = p => p.map(x => (x + 0).toFixed(4)).join(',');
  const m = new Map();
  for (const tr of mesh) for (let i = 0; i < 3; i++) { const k = key(tr[i]) + '>' + key(tr[(i + 1) % 3]); m.set(k, (m.get(k) || 0) + 1); }
  let bad = 0; for (const [k, n] of m) { const [u, v] = k.split('>'); if (n !== 1 || m.get(v + '>' + u) !== 1) bad++; }
  return bad;
}

// ---------- Disc cam with radial translating roller follower ----------
// Motion program: rise h over beta1, dwell d1, return over beta2, dwell for the rest (angles in degrees)
function camLaw(law, x) {               // normalised rise: returns [s, s', s''] for x in [0,1], h = 1, beta = 1
  if (law === 'harmonic') return [0.5 * (1 - Math.cos(Math.PI * x)), 0.5 * Math.PI * Math.sin(Math.PI * x), 0.5 * Math.PI * Math.PI * Math.cos(Math.PI * x)];
  if (law === 'poly345') return [10 * x ** 3 - 15 * x ** 4 + 6 * x ** 5, 30 * x ** 2 - 60 * x ** 3 + 30 * x ** 4, 60 * x - 180 * x ** 2 + 120 * x ** 3];
  const T = 2 * Math.PI;                 // cycloidal (default)
  return [x - Math.sin(T * x) / T, 1 - Math.cos(T * x), T * Math.sin(T * x)];
}
function camMotion(C, deg) {              // follower displacement (mm) and derivatives per radian of cam angle
  const th = ((deg % 360) + 360) % 360, h = C.h, b1 = C.rise, d1 = C.dwell1, b2 = C.ret;
  const B1 = b1 * DEG, B2 = b2 * DEG;
  if (th < b1) { const [s, s1, s2] = camLaw(C.law, th / b1); return { s: h * s, s1: h * s1 / B1, s2: h * s2 / (B1 * B1), stage: 'rise' }; }
  if (th < b1 + d1) return { s: h, s1: 0, s2: 0, stage: 'dwell' };
  if (th < b1 + d1 + b2) { const [s, s1, s2] = camLaw(C.law, (th - b1 - d1) / b2); return { s: h - h * s, s1: -h * s1 / B2, s2: -h * s2 / (B2 * B2), stage: 'return' }; }
  return { s: 0, s1: 0, s2: 0, stage: 'dwell' };
}
// Cam frame: follower axis is +y when the cam angle is 0; the cam turns anticlockwise, so the follower sits at polar angle 90 deg - theta on the cam.
function camProfile(C, step = 0.5) {
  const pitch = [], prof = [], info = [];
  const Rb = C.rb + C.rr;
  for (let d = 0; d < 360; d += step) {
    const m = camMotion(C, d), R = Rb + m.s, phi = Math.PI / 2 - d * DEG;
    // tangent of the pitch curve w.r.t. cam angle theta (phi = pi/2 - theta, so dphi/dtheta = -1)
    const dx = m.s1 * Math.cos(phi) + R * Math.sin(phi), dy = m.s1 * Math.sin(phi) - R * Math.cos(phi);
    let nx = dy, ny = -dx; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const P = [R * Math.cos(phi), R * Math.sin(phi)];
    if (nx * P[0] + ny * P[1] < 0) { nx = -nx; ny = -ny; }
    pitch.push(P); prof.push([P[0] - C.rr * nx, P[1] - C.rr * ny]);
    const pa = Math.atan2(m.s1, R) / DEG;                                    // pressure angle (no offset)
    const rho = Math.pow(R * R + m.s1 * m.s1, 1.5) / (R * R + 2 * m.s1 * m.s1 - R * m.s2); // pitch-curve curvature radius (+ convex)
    info.push({ deg: d, s: m.s, s1: m.s1, s2: m.s2, pa, rho });
  }
  // the follower moves anticlockwise in the cam frame only if reversed; return CCW outlines
  return { pitch: pitch.slice().reverse(), prof: prof.slice().reverse(), info };
}
function ringMesh(outline, bore, t, dx = 0, dy = 0) {   // star-shaped CCW outline with a round bore
  const tris = [];
  for (let i = 0; i < outline.length; i++) {
    const p = outline[i], q = outline[(i + 1) % outline.length];
    const fp = Math.atan2(p[1], p[0]), fq = Math.atan2(q[1], q[0]);
    const bp = [bore * Math.cos(fp), bore * Math.sin(fp)], bq = [bore * Math.cos(fq), bore * Math.sin(fq)];
    tris.push([bp, p, q]);
    if (Math.hypot(bp[0] - bq[0], bp[1] - bq[1]) > 1e-7) tris.push([bp, q, bq]);
  }
  return extrude(tris, t, dx, dy);
}
const circleOutline = (r, n = 64) => Array.from({ length: n }, (_, i) => [r * Math.cos(i * 2 * Math.PI / n), r * Math.sin(i * 2 * Math.PI / n)]);
if (typeof module !== 'undefined' && module.exports) module.exports = { fourbarPose, fourbarVel, couplerPoint, grashof, sliderPose, sliderVel, sweep, gearData, gearOutline, contactRatio, axisShape, capsuleTop, rectTop, extrude, gearMesh, toSTL, closedCheck, meshBounds, shiftMesh, camLaw, camMotion, camProfile, ringMesh, circleOutline, earClip, area2, DEG };
