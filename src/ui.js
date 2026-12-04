// GAP for Mechanisms — user interface (canvas drawing, controls, downloads)
// MIT License, (c) 2026 Ayush Pratap, DIL-X, National Chung Cheng University
{
const $ = id => document.getElementById(id);
const probe = document.createElement('span'); probe.style.display = 'none'; document.body.appendChild(probe);
const css = n => { probe.style.color = `var(${n})`; return getComputedStyle(probe).color; };
const num = (id, def) => { const v = parseFloat($(id).value); return isFinite(v) ? v : def; };
const f1 = x => (Math.abs(x) < 0.05 ? 0 : x).toFixed(1), f2 = x => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- downloads: claude.ai capability, else normal browser download ----------
let DL = null;
try { if (window.claude && claude.use) claude.use('downloads').then(d => { DL = d; }).catch(() => {}); } catch (e) {}
async function saveFile(name, text, flashId) {
  const fl = $(flashId);
  if (DL) { try { await DL.save({ filename: name, data: text }); fl.textContent = 'Saved ' + name; } catch (e) { fl.textContent = 'Download was declined or is unavailable here.'; } return; }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    fl.textContent = 'Downloading ' + name + ' (if nothing happens, open the GitHub Pages version).';
  } catch (e) { fl.textContent = 'This viewer blocks downloads.'; }
}
async function copyText(text, flashId) {
  try { await navigator.clipboard.writeText(text); $(flashId).textContent = 'Assembly sheet copied.'; }
  catch (e) { $(flashId).textContent = 'Copy was blocked; select the text below instead.'; }
}

// ---------- canvas helper ----------
function prep(cv) {
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  const W = Math.max(r.width, 10), H = Math.max(r.height, 10);
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  const ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
  return { ctx, W, H };
}
function arrow(ctx, x0, y0, x1, y1, col, lw = 2.5) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L, h = Math.min(10, L * 0.4);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * h - uy * h * 0.45, y1 - uy * h + ux * h * 0.45); ctx.lineTo(x1 - ux * h + uy * h * 0.45, y1 - uy * h - ux * h * 0.45); ctx.closePath(); ctx.fill();
}
function tipLabel(ctx, txt, x, y, dx, dy, col) { const L = Math.hypot(dx, dy) || 1; label(ctx, txt, x + dx + 16 * dx / L, y + dy + 16 * dy / L, col, 'center'); }
function midLabel(ctx, txt, p, q, col, side = 1) { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; label(ctx, txt, (p[0] + q[0]) / 2 - side * 16 * dy / L, (p[1] + q[1]) / 2 + side * 16 * dx / L, col, 'center'); }
function label(ctx, txt, x, y, col, align = 'left') { ctx.fillStyle = col; ctx.font = '600 13px "Red Hat Text",system-ui'; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y); }

// ---------- tabs ----------
const TABS = [['t-link', 'p-link'], ['t-gear', 'p-gear'], ['t-cam', 'p-cam']];
for (const [t] of TABS) {
  $(t).addEventListener('click', () => {
    for (const [t2, p2] of TABS) { $(t2).setAttribute('aria-selected', t2 === t); $(p2).hidden = t2 !== t; }
    drawAll(); drawGears(); drawCam();
  });
}

// ================= LINKAGES =================
const S = { kind: 'fourbar', P: null, w2: 10, deg: 60, dir: 1, playing: false, step: 4, data: [], view: null };
function readLink() {
  S.kind = $('mtype').value;
  $('fbIn').hidden = S.kind !== 'fourbar'; $('scIn').hidden = S.kind !== 'slider';
  S.P = S.kind === 'fourbar'
    ? { d: num('fb_d', 100), a: num('fb_a', 40), b: num('fb_b', 90), c: num('fb_c', 80), p: num('fb_p', 45), q: num('fb_q', 30), br: $('fb_br').value }
    : { r: num('sc_r', 30), l: num('sc_l', 100), e: num('sc_e', 0) };
  S.w2 = num('w2', 10) || 10;
  S.data = sweep(S.kind, S.P, S.w2, 1);
  // coupler point path & view box
  const pts = [];
  for (const s of S.data) if (s.ok) {
    if (S.kind === 'fourbar') { s.Pc = couplerPoint(s.q, S.P.p, S.P.q); pts.push(s.Pc, s.q.A, s.q.B); }
    else { s.Pc = s.q.B; pts.push(s.q.A, s.q.B); }
  }
  pts.push([0, 0]); if (S.kind === 'fourbar') pts.push([S.P.d, 0]);
  let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  if (S.kind === 'slider') { y0 = Math.min(y0, S.P.e - 12); y1 = Math.max(y1, S.P.e + 12); }
  S.view = { x0, x1, y0: y0 - 14, y1 };
  const okAt = S.data[Math.round(S.deg)] && S.data[Math.round(S.deg)].ok;
  if (!okAt) { const f = S.data.find(s => s.ok); if (f) S.deg = f.deg; }
  $('mechTitle').textContent = S.kind === 'fourbar' ? 'Four-bar linkage' : 'Slider–crank';
  fillPlotVars(); checks(); buildLinkParts(); drawAll();
}
function cur() { const i = Math.round(S.deg) % 361; return S.data[i]; }

function checks() {
  const out = [];
  if (S.kind === 'fourbar') {
    out.push(['ok', `<b>Mobility (Grübler):</b> N = 4 links (ground, crank, coupler, rocker), J₁ = 4 revolute joints.<br><span class="eq">F = 3(N − 1) − 2J₁ = 3(3) − 2(4) = 1</span>: one input (the crank) drives the whole linkage.`]);
    const g = grashof(S.P);
    out.push([g.full || g.cls.includes('rocker–crank') ? 'ok' : 'warn', `<b>${g.cls}</b>. ${g.note}`]);
    const valid = S.data.filter(s => s.ok);
    if (!valid.length) out.push(['warn', '<b>Cannot assemble:</b> the links are too short or too long to close the loop.']);
    else {
      if (valid.length < S.data.length) out.push(['warn', `<b>Input range:</b> the crank can only move between ${valid[0].deg}° and ${valid[valid.length - 1].deg}° (it rocks).`]);
      const mu = valid.map(s => { let m = Math.abs(s.q.t3 - s.q.t4) % (2 * Math.PI); m = m > Math.PI ? 2 * Math.PI - m : m; return Math.min(m, Math.PI - m) / DEG; });
      const mmin = Math.min(...mu);
      out.push([mmin >= 40 ? 'ok' : 'warn', `<b>Transmission angle:</b> minimum ${mmin.toFixed(0)}° ${mmin >= 40 ? '(good, above 40°)' : '(below 40°: the linkage may bind or run roughly)'}.`]);
      const t4 = valid.map(s => s.q.t4 / DEG);
      if (g.cls.includes('crank–rocker')) out.push(['ok', `<b>Rocker swing:</b> ${(Math.max(...t4) - Math.min(...t4)).toFixed(1)}° (from ${Math.min(...t4).toFixed(1)}° to ${Math.max(...t4).toFixed(1)}°).`]);
    }
  } else {
    out.push(['ok', `<b>Mobility (Grübler):</b> N = 4 links (ground, crank, con-rod, slider), J₁ = 4 lower pairs (3 revolute + 1 prismatic).<br><span class="eq">F = 3(4 − 1) − 2(4) = 1</span>.`]);
    out.push(['ok', '<b>Tip for hydraulic cylinders:</b> a cylinder is two links (barrel and rod) joined by a prismatic pair, like this slider on its rail.']);
    const valid = S.data.filter(s => s.ok);
    if (!valid.length) out.push(['warn', '<b>Cannot assemble:</b> the con-rod must be longer than r + |e|.']);
    else {
      if (valid.length < S.data.length) out.push(['warn', '<b>Input range:</b> the crank cannot make a full turn (con-rod too short for the offset).']);
      const xs = valid.map(s => s.q.B[0]);
      out.push(['ok', `<b>Stroke:</b> ${(Math.max(...xs) - Math.min(...xs)).toFixed(1)} mm (slider from ${Math.min(...xs).toFixed(1)} to ${Math.max(...xs).toFixed(1)} mm).`]);
    }
  }
  $('checks').innerHTML = out.map(([c, t]) => `<div class="${c}">${t}</div>`).join('');
}

function toScr(view, W, H, pad = 30) {
  const sx = (W - 2 * pad) / Math.max(view.x1 - view.x0, 1), sy = (H - 2 * pad) / Math.max(view.y1 - view.y0, 1), s = Math.min(sx, sy);
  const ox = pad + ((W - 2 * pad) - s * (view.x1 - view.x0)) / 2 - s * view.x0;
  const oy = H - pad - ((H - 2 * pad) - s * (view.y1 - view.y0)) / 2 + s * view.y0;
  return { s, f: p => [ox + s * p[0], oy - s * p[1]] };
}
function drawMech() {
  const { ctx, W, H } = prep($('cvMech'));
  const s = cur(); if (!s || !s.ok) { label(ctx, 'This position cannot be assembled.', 20, 30, css('--warn')); return; }
  const T = toScr(S.view, W, H, 34), F = T.f, q = s.q;
  const col = { g: css('--ground'), c: '#d55e00', b: '#0072b2', r: '#009e73', ink: css('--ink'), mute: css('--mute') };
  // coupler path
  ctx.setLineDash([5, 5]); ctx.strokeStyle = col.b; ctx.globalAlpha = .55; ctx.lineWidth = 1.3; ctx.beginPath();
  let first = true; for (const d of S.data) { if (!d.ok) { first = true; continue; } const p = F(d.Pc); if (first) ctx.moveTo(...p); else ctx.lineTo(...p); first = false; }
  ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  { const rA = S.kind === 'fourbar' ? S.P.a : S.P.r, [ox, oy] = F([0, 0]); ctx.setLineDash([3, 6]); ctx.strokeStyle = col.c; ctx.globalAlpha = .45; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(ox, oy, rA * T.s, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  const seg = (p, q2, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...F(p)); ctx.lineTo(...F(q2)); ctx.stroke(); };
  const pivot = p => { const [x, y] = F(p); ctx.fillStyle = col.g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 11, y + 16); ctx.lineTo(x + 11, y + 16); ctx.closePath(); ctx.globalAlpha = .35; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = col.g; ctx.lineWidth = 1.5; for (let k = -10; k <= 8; k += 6) { ctx.beginPath(); ctx.moveTo(x + k, y + 20); ctx.lineTo(x + k + 5, y + 16); ctx.stroke(); } };
  const joint = p => { const [x, y] = F(p); ctx.fillStyle = css('--bg'); ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.fill(); ctx.stroke(); };
  if (S.kind === 'fourbar') {
    pivot(q.O2); pivot(q.O4);
    seg(q.O2, q.O4, col.g, 4);
    const Pc = s.Pc;
    ctx.fillStyle = col.b; ctx.globalAlpha = .18; ctx.beginPath(); ctx.moveTo(...F(q.A)); ctx.lineTo(...F(q.B)); ctx.lineTo(...F(Pc)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    seg(q.O2, q.A, col.c, 7); seg(q.A, q.B, col.b, 7); seg(q.B, q.O4, col.r, 7);
    [q.O2, q.O4, q.A, q.B].forEach(joint);
    const [px, py] = F(Pc); ctx.fillStyle = col.b; ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill();
    const lp = (txt, p, dx, dy, c) => { const [x, y] = F(p); label(ctx, txt, x + dx, y + dy, c); };
    lp('O₂', q.O2, -26, 4, col.mute); lp('O₄', q.O4, 12, 4, col.mute); lp('A', q.A, -18, -10, col.c); lp('B', q.B, 10, -10, col.r); lp('P', Pc, 9, -9, col.b);
    if ($('vecs').checked) {
      const v = s.v, k = 0.2 * Math.min(W, H) / Math.max(Math.hypot(...v.VA), Math.hypot(...v.VB), 1e-9);
      const [ax, ay] = F(q.A), [bx, by] = F(q.B);
      arrow(ctx, ax, ay, ax + v.VA[0] * k, ay - v.VA[1] * k, col.c); arrow(ctx, bx, by, bx + v.VB[0] * k, by - v.VB[1] * k, col.r);
      tipLabel(ctx, 'V_A', ax, ay, v.VA[0] * k, -v.VA[1] * k, col.c); tipLabel(ctx, 'V_B', bx, by, v.VB[0] * k, -v.VB[1] * k, col.r);
    }
  } else {
    pivot(q.O2);
    const e = S.P.e, xs = S.data.filter(d => d.ok).map(d => d.q.B[0]);
    const [r0x, r0y] = F([Math.min(...xs) - 20, e - 7]), [r1x] = F([Math.max(...xs) + 20, e]);
    ctx.fillStyle = col.g; ctx.globalAlpha = .25; ctx.fillRect(r0x, r0y, r1x - r0x, 5); ctx.globalAlpha = 1;
    seg(q.O2, q.A, col.c, 7); seg(q.A, q.B, col.b, 7);
    const [bx, by] = F(q.B), hw = 16 * Math.min(T.s, 3) / 1.5, hh = 10 * Math.min(T.s, 3) / 1.5;
    ctx.fillStyle = css('--panel'); ctx.strokeStyle = col.r; ctx.lineWidth = 3; ctx.beginPath(); ctx.rect(bx - hw, by - hh, 2 * hw, 2 * hh); ctx.fill(); ctx.stroke();
    [q.O2, q.A, q.B].forEach(joint);
    const lp = (txt, p, dx, dy, c) => { const [x, y] = F(p); label(ctx, txt, x + dx, y + dy, c); };
    lp('O₂', q.O2, -26, 4, col.mute); lp('A', q.A, -18, -10, col.c); lp('B', q.B, hw + 6, -hh - 6, col.r);
    if ($('vecs').checked) {
      const v = s.v, k = 0.2 * Math.min(W, H) / Math.max(Math.hypot(...v.VA), Math.abs(v.vB), 1e-9);
      const [ax, ay] = F(q.A);
      arrow(ctx, ax, ay, ax + v.VA[0] * k, ay - v.VA[1] * k, col.c); arrow(ctx, bx, by, bx + v.vB * k, by, col.r);
      tipLabel(ctx, 'V_A', ax, ay, v.VA[0] * k, -v.VA[1] * k, col.c); tipLabel(ctx, 'V_B', bx, by, v.vB * k, 0, col.r);
    }
  }
  $('legend').innerHTML = (S.kind === 'fourbar'
    ? [['#d55e00', 'Crank (input)'], ['#0072b2', 'Coupler'], ['#009e73', 'Rocker (output)'], [css('--ground'), 'Ground']]
    : [['#d55e00', 'Crank (input)'], ['#0072b2', 'Con-rod'], ['#009e73', 'Slider (output)'], [css('--ground'), 'Ground and rail']]).map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('');
}

// ---------- velocity polygon, step by step ----------
function polySteps(s) {
  const v = s.v, fb = S.kind === 'fourbar', mm = x => (Math.hypot(...x)).toFixed(0);
  const AB = fb ? S.P.b : S.P.l;
  return [
    `<b>Step 1.</b> Choose a pole <b>o</b> (zero velocity: O₂${fb ? ' and O₄' : ''} plot here). Pick a scale.`,
    `<b>Step 2.</b> V<sub>A</sub> is known: |V<sub>A</sub>| = ω₂·O₂A = ${f1(Math.abs(S.w2))} × ${fb ? S.P.a : S.P.r} = <b>${mm(v.VA)} mm/s</b>, perpendicular to O₂A. Draw <b>oa</b>.`,
    `<b>Step 3.</b> V<sub>BA</sub> is perpendicular to AB, size unknown: draw a construction line through <b>a</b> perpendicular to AB.`,
    fb ? `<b>Step 4.</b> V<sub>B</sub> is perpendicular to O₄B, size unknown: draw a line through <b>o</b> perpendicular to O₄B. Where the lines cross is <b>b</b>.`
       : `<b>Step 4.</b> The slider moves along its rail, so V<sub>B</sub> is horizontal: draw a horizontal line through <b>o</b>. Where the lines cross is <b>b</b>.`,
    `<b>Result.</b> Read off: V<sub>B</sub> = ob = <b>${mm(v.VB)} mm/s</b>, V<sub>BA</sub> = ab = <b>${mm(v.VBA)} mm/s</b>, so ω₃ = ab/AB = ${f2(Math.hypot(...v.VBA) / AB)} rad/s` + (fb ? `, ω₄ = ob/O₄B = ${f2(Math.abs(v.w4))} rad/s (${v.w4 >= 0 ? 'anticlockwise' : 'clockwise'}).` : `. The slider moves ${v.vB >= 0 ? 'right' : 'left'}.`)
  ];
}
function drawPoly() {
  const { ctx, W, H } = prep($('cvPoly'));
  const s = cur(); if (!s || !s.ok) return;
  const v = s.v, q = s.q;
  const pts = [[0, 0], v.VA, v.VB];
  const m = Math.max(...pts.map(p => Math.hypot(...p)), 1e-9), sc = Math.min(W, H) * 0.36 / m;
  const cx = W / 2 - sc * (v.VA[0] + v.VB[0]) / 3, cy = H / 2 + sc * (v.VA[1] + v.VB[1]) / 3;
  const P = p => [cx + sc * p[0], cy - sc * p[1]];
  const st = S.step, ink = css('--ink'), mute = css('--mute');
  const o = P([0, 0]), a = P(v.VA), b = P(v.VB);
  ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(o[0], o[1], 4, 0, 7); ctx.fill(); label(ctx, 'o', o[0] - 14, o[1] + 4, ink);
  if (st >= 1) { arrow(ctx, o[0], o[1], a[0], a[1], '#d55e00'); label(ctx, 'a', a[0] + 8, a[1] - 6, '#d55e00'); }
  const cline = (p, dir) => { const L = Math.hypot(...dir) || 1, ux = dir[0] / L, uy = dir[1] / L, k = Math.max(W, H); ctx.setLineDash([6, 5]); ctx.strokeStyle = mute; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p[0] - ux * k, p[1] + uy * k); ctx.lineTo(p[0] + ux * k, p[1] - uy * k); ctx.stroke(); ctx.setLineDash([]); };
  const ab = [q.B[0] - q.A[0], q.B[1] - q.A[1]];
  if (st >= 2) cline(a, [-ab[1], ab[0]]);
  if (st >= 3) { if (S.kind === 'fourbar') { const ob = [q.B[0] - S.P.d, q.B[1]]; cline(o, [-ob[1], ob[0]]); } else cline(o, [1, 0]); }
  if (st >= 4) {
    arrow(ctx, o[0], o[1], b[0], b[1], '#009e73'); arrow(ctx, a[0], a[1], b[0], b[1], '#0072b2');
    label(ctx, 'b', b[0] + 8, b[1] + 10, '#009e73');
    midLabel(ctx, 'V_B', o, b, '#009e73', -1); midLabel(ctx, 'V_BA', a, b, '#0072b2', 1);
  }
  if (st >= 1) midLabel(ctx, 'V_A', o, a, '#d55e00', 1);
  $('pTxt').innerHTML = polySteps(s)[Math.min(st, 4)];
}

// ---------- synchronised plot ----------
function fillPlotVars() {
  const opts = S.kind === 'fourbar'
    ? [['w4', 'Rocker angular velocity ω₄ (rad/s)'], ['w3', 'Coupler angular velocity ω₃ (rad/s)'], ['al4', 'Rocker angular acceleration α₄ (rad/s²)'], ['t4', 'Rocker angle θ₄ (deg)'], ['vp', 'Coupler point speed |V_P| (mm/s)']]
    : [['xB', 'Slider position x_B (mm)'], ['vB', 'Slider velocity V_B (mm/s)'], ['aB', 'Slider acceleration a_B (mm/s²)'], ['w3', 'Con-rod angular velocity ω₃ (rad/s)']];
  const keep = $('plotVar').value;
  $('plotVar').innerHTML = opts.map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
  if (opts.some(o => o[0] === keep)) $('plotVar').value = keep;
}
function val(s, k) {
  if (!s.ok) return null;
  switch (k) {
    case 'w4': return s.v.w4; case 'w3': return s.v.w3; case 'al4': return s.al4 ?? null;
    case 't4': return s.q.t4 / DEG; case 'xB': return s.q.B[0]; case 'vB': return s.v.vB; case 'aB': return s.aB ?? null;
    case 'vp': { const i = S.data.indexOf(s), a = S.data[Math.max(i - 1, 0)], b = S.data[Math.min(i + 1, 360)]; if (!a.ok || !b.ok || a === b) return null; const dt = (S.data.indexOf(b) - S.data.indexOf(a)) * DEG / Math.abs(S.w2); return Math.hypot(b.Pc[0] - a.Pc[0], b.Pc[1] - a.Pc[1]) / dt; }
  }
  return null;
}
function niceTicks(lo, hi, n = 5) {
  const span = hi - lo || 1, raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
  const step = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, t = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) t.push(+v.toFixed(10));
  return t;
}
function drawPlot() {
  const { ctx, W, H } = prep($('cvPlot'));
  const k = $('plotVar').value, ys = S.data.map(s => val(s, k)), ok = ys.filter(y => y != null);
  if (!ok.length) return;
  let lo = Math.min(...ok), hi = Math.max(...ok); if (hi - lo < 1e-9) { lo -= 1; hi += 1; } const padv = (hi - lo) * 0.08; lo -= padv; hi += padv;
  const L = 54, R = 14, Tp = 12, B = 34, X = d => L + (W - L - R) * d / 360, Y = y => Tp + (H - Tp - B) * (hi - y) / (hi - lo);
  const ink = css('--ink'), mute = css('--mute'), line = css('--line');
  ctx.font = '12px "Red Hat Text",system-ui'; ctx.textBaseline = 'middle';
  for (const t of niceTicks(lo, hi)) { ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, Y(t)); ctx.lineTo(W - R, Y(t)); ctx.stroke(); ctx.fillStyle = mute; ctx.textAlign = 'right'; ctx.fillText(Math.abs(t) >= 1000 ? (t / 1000) + 'k' : String(t), L - 6, Y(t)); }
  ctx.textAlign = 'center';
  for (const d of [0, 90, 180, 270, 360]) { ctx.fillStyle = mute; ctx.fillText(d + '°', X(d), H - B + 14); }
  ctx.fillText('Crank angle θ₂', (L + W - R) / 2, H - 6);
  const c = k.includes('4') || k === 'xB' || k === 'vB' || k === 'aB' ? '#009e73' : '#0072b2';
  ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); let first = true;
  ys.forEach((y, i) => { if (y == null) { first = true; return; } if (first) ctx.moveTo(X(i), Y(y)); else ctx.lineTo(X(i), Y(y)); first = false; }); ctx.stroke();
  const i = Math.round(S.deg), y = ys[i];
  ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(i), Tp); ctx.lineTo(X(i), H - B); ctx.stroke();
  if (y != null) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(i), Y(y), 5, 0, 7); ctx.fill(); }
  const nm = $('plotVar').selectedOptions[0].textContent;
  $('readout').textContent = y == null ? '' : `At θ₂ = ${i}°: ${nm.split(' (')[0]} = ${Math.abs(y) >= 100 ? y.toFixed(0) : y.toFixed(2)} ${(nm.match(/\(([^)]*)\)$/) || ['', ''])[1]}`;
}
function drawAll() {
  if ($('p-link').hidden) return;
  $('ang').value = Math.round(S.deg); $('angv').textContent = Math.round(S.deg);
  drawMech(); drawPoly(); drawPlot();
}

// ---------- printable parts ----------
let LP = [];
function partLink(name, L, w, hole, t) { return { name, mesh: extrude(axisShape(capsuleTop(L, w / 2), [{ x: 0, r: hole / 2 }, { x: L, r: hole / 2 }]), t), len: L + w }; }
function partPlate(name, x0, x1, h, holes, t) { return { name, mesh: extrude(axisShape(rectTop(x0, x1, h), holes), t), len: x1 - x0 }; }
function buildLinkParts() {
  const t = num('pt', 4), w = num('pw', 10), pd = num('pd', 3), cl = num('pc', 0.3), hole = pd + cl;
  LP = [];
  if (S.kind === 'fourbar') {
    const P = S.P;
    LP.push(partLink('ground_link', P.d, w + 4, hole, t), partLink('crank', P.a, w, hole, t), partLink('coupler', P.b, w, hole, t), partLink('rocker', P.c, w, hole, t));
  } else {
    const P = S.P, xs = S.data.filter(d => d.ok).map(d => d.q.B[0]);
    const xmax = xs.length ? Math.max(...xs) : P.r + P.l, H = Math.abs(P.e) + w + 10;
    LP.push(partPlate('base_plate', -w - 6, xmax + 26, H, [{ x: 0, r: hole / 2 }], t),
      partLink('crank', P.r, w, hole, t), partLink('con_rod', P.l, w, hole, t),
      partPlate('slider_block', -10, 10, 7, [{ x: 0, r: hole / 2 }], t),
      partPlate('rail_1', 0, (xs.length ? Math.max(...xs) - Math.min(...xs) : 60) + 40, 2, [], t),
      partPlate('rail_2', 0, (xs.length ? Math.max(...xs) - Math.min(...xs) : 60) + 40, 2, [], t));
  }
  const longest = Math.max(...LP.map(p => p.len));
  $('partBtns').innerHTML = LP.map((p, i) => `<button class="btn" data-i="${i}">${p.name.replace(/_/g, ' ')} (.stl)</button>`).join('') + `<button class="btn pri" data-i="all">All parts on one plate (.stl)</button>`;
  $('asmL').textContent = linkSheet(t, w, pd, cl, hole, longest);
}
$('partBtns').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const tag = S.kind === 'fourbar' ? 'fourbar' : 'slidercrank';
  if (b.dataset.i === 'all') {
    let y = 0, all = [];
    for (const p of LP) { const bb = meshBounds(p.mesh); all = all.concat(shiftMesh(p.mesh, -bb.x0, y - bb.y0)); y += (bb.y1 - bb.y0) + 6; }
    saveFile(`gap_${tag}_plate.stl`, toSTL(`gap_${tag}_plate`, all), 'flashL');
  } else { const p = LP[+b.dataset.i]; saveFile(`gap_${tag}_${p.name}.stl`, toSTL(p.name, p.mesh), 'flashL'); }
});
function linkSheet(t, w, pd, cl, hole, longest) {
  const bed = longest <= 240 ? `Longest part ${longest.toFixed(0)} mm: fits a 250 × 210 mm print bed.` : `WARNING: longest part ${longest.toFixed(0)} mm will not fit a 250 × 210 mm bed. Scale the design down.`;
  const head = `GAP ASSEMBLY SHEET — ${S.kind === 'fourbar' ? 'FOUR-BAR LINKAGE' : 'SLIDER–CRANK'}\nGenerated by GAP for Mechanisms prototype v0.2\n\nPRINT SETTINGS\n- Plate thickness ${t} mm, link width ${w} mm, print flat, 0.2 mm layers, 3 walls, 30% infill.\n- Pin holes Ø${hole.toFixed(2)} mm (pin Ø${pd} mm + ${cl} mm clearance). If joints are tight, raise the clearance by 0.05 mm.\n- ${bed}\n- Colour code (INDX or separate prints): ground grey, crank orange, ${S.kind === 'fourbar' ? 'coupler blue, rocker green' : 'con-rod blue, slider green'}.\n\n`;
  if (S.kind === 'fourbar') {
    const P = S.P, g = grashof(P);
    return head + `PARTS\n1 × ground link    hole spacing O₂O₄ = ${P.d} mm\n1 × crank          hole spacing O₂A  = ${P.a} mm\n1 × coupler        hole spacing AB   = ${P.b} mm\n1 × rocker         hole spacing O₄B  = ${P.c} mm\n4 × pins Ø${pd} mm, length ≥ ${(3 * t + 4).toFixed(0)} mm (e.g. M${pd} bolt with nylon lock nut, or a ${pd} mm steel pin)\n\nJOINTS (4 revolute, so F = 3(4 − 1) − 2(4) = 1)\nO₂: ground link – crank      O₄: ground link – rocker\nA : crank – coupler          B : coupler – rocker\n\nASSEMBLY ORDER\n1. Lay the ground link flat. It is layer 1; fix it to a board or clamp it.\n2. Pin the crank to the ground link at O₂ (layer 2).\n3. Pin the rocker to the ground link at O₄ (layer 2).\n4. Put the coupler on top (layer 3): pin it to the crank at A and to the rocker at B.\n   Assemble on the ${P.br} branch: the coupler and rocker meet ${P.br === 'open' ? 'above' : 'below'} the line O₂O₄ when the crank points up.\n5. Tighten the nuts only until the joints turn freely.\n6. Mark coupler point P: ${P.p} mm from A along AB and ${P.q} mm to the left of AB.\n\nCHECK THE MOTION\n- ${g.cls}. ${g.note}\n- Turn the crank slowly. One input should move every link: F = 1.\n- Film the motion from above and compare the path of P with the dashed curve in GAP.\n`;
  }
  const P = S.P;
  return head + `PARTS\n1 × base plate     crank pivot O₂ at the hole\n1 × crank          hole spacing O₂A = ${P.r} mm\n1 × con-rod        hole spacing AB  = ${P.l} mm\n1 × slider block   20 × 14 mm with pin hole B\n2 × rails          glue to the base plate to make the slider's guide\n3 × pins Ø${pd} mm, length ≥ ${(3 * t + 4).toFixed(0)} mm\n\nJOINTS (3 revolute + 1 prismatic, so F = 3(4 − 1) − 2(4) = 1)\nO₂: base – crank   A: crank – con-rod   B: con-rod – slider   slider – rails (prismatic)\n\nASSEMBLY ORDER\n1. Glue the two rails to the base plate, parallel to its long edge, ${P.e >= 0 ? P.e : '−' + Math.abs(P.e)} mm from the pivot line, with a ${(14 + 0.4).toFixed(1)} mm gap between them (slider width + 0.4 mm).\n2. Pin the crank to the base plate at O₂.\n3. Pin the con-rod to the crank at A, then to the slider block at B.\n4. Drop the slider block between the rails. Sand the rails lightly if it sticks.\n\nCHECK THE MOTION\n- Turn the crank: the slider should move back and forth along the rails (F = 1).\n- Measure the stroke with a ruler and compare it with the value in GAP.\n`;
}
$('copyAsm').addEventListener('click', () => copyText($('asmL').textContent, 'flashL'));
$('dlAsm').addEventListener('click', () => saveFile(`gap_${S.kind}_assembly_sheet.txt`, $('asmL').textContent, 'flashL'));

// ---------- events ----------
['mtype', 'fb_d', 'fb_a', 'fb_b', 'fb_c', 'fb_p', 'fb_q', 'fb_br', 'sc_r', 'sc_l', 'sc_e', 'w2'].forEach(id => $(id).addEventListener('input', readLink));
['pt', 'pw', 'pd', 'pc'].forEach(id => $(id).addEventListener('input', buildLinkParts));
$('ang').addEventListener('input', () => { const d = +$('ang').value; if (S.data[d] && S.data[d].ok) S.deg = d; drawAll(); });
$('vecs').addEventListener('change', drawMech);
$('plotVar').addEventListener('change', drawPlot);
$('pNext').addEventListener('click', () => { S.step = Math.min(S.step + 1, 4); drawPoly(); });
$('pPrev').addEventListener('click', () => { S.step = Math.max(S.step - 1, 0); drawPoly(); });
$('pAll').addEventListener('click', () => { S.step = 4; drawPoly(); });
$('play').addEventListener('click', () => { S.playing = !S.playing; $('play').textContent = S.playing ? 'Pause' : 'Play'; if (S.playing) S.step = 4; });

// ================= GEARS =================
$('g_m').innerHTML = ISO54.map(m => `<option value="${m}" ${m === 2 ? 'selected' : ''}>${m} mm</option>`).join('');
const G = { th: 0, playing: !reduced, g1: null, g2: null, o1: null, o2: null };
function readGears() {
  const m = +$('g_m').value, al = +$('g_a').value, z1 = Math.max(6, Math.round(num('g_z1', 18))), z2 = Math.max(6, Math.round(num('g_z2', 36))), bl = num('g_bl', 0.15);
  G.g1 = gearData(m, z1, al, bl); G.g2 = gearData(m, z2, al, bl);
  G.o1 = gearOutline(G.g1, 10); G.o2 = gearOutline(G.g2, 10);
  const a = G.g1.rp + G.g2.rp, eps = contactRatio(G.g1, G.g2), zmin = 2 / Math.sin(al * DEG) ** 2, n1 = num('g_n', 60);
  const row = (k, a1, a2, u) => `<tr><td style="padding:6px 8px;border-bottom:1px solid var(--line)">${k}</td><td style="text-align:right;padding:6px 8px;border-bottom:1px solid var(--line)">${a1}</td><td style="text-align:right;padding:6px 8px;border-bottom:1px solid var(--line)">${a2}</td><td style="padding:6px 8px;border-bottom:1px solid var(--line);color:var(--mute)">${u}</td></tr>`;
  $('gtab').innerHTML = `<tr><th style="text-align:left;padding:6px 8px">Quantity</th><th style="text-align:right;padding:6px 8px;color:#d55e00">Gear 1</th><th style="text-align:right;padding:6px 8px;color:#0072b2">Gear 2</th><th></th></tr>` +
    row('Teeth z', z1, z2, '') + row('Pitch diameter d = m·z', f2(2 * G.g1.rp), f2(2 * G.g2.rp), 'mm') + row('Tip diameter dₐ = d + 2m', f2(2 * G.g1.ra), f2(2 * G.g2.ra), 'mm') +
    row('Root diameter d_f = d − 2.5m', f2(2 * G.g1.rf), f2(2 * G.g2.rf), 'mm') + row('Base diameter d_b = d·cos α', f2(2 * G.g1.rb), f2(2 * G.g2.rb), 'mm') +
    row('Speed', f1(n1), f1(n1 * z1 / z2), 'rpm') +
    `<tr><td style="padding:6px 8px" colspan="4">Centre distance a = m(z₁ + z₂)/2 = <b>${f2(a)} mm</b> · ratio i = z₂/z₁ = <b>${(z2 / z1).toFixed(3)}</b> · contact ratio ε = <b>${eps.toFixed(2)}</b> · circular pitch p = πm = ${f2(Math.PI * m)} mm</td></tr>`;
  const ch = [];
  ch.push([eps >= 1.2 ? 'ok' : 'warn', `<b>Contact ratio ε = ${eps.toFixed(2)}</b> ${eps >= 1.2 ? '(good: at least one pair of teeth always in contact)' : '(low: below 1.2 the gears may run roughly)'}.`]);
  for (const [n, z] of [['Gear 1', z1], ['Gear 2', z2]]) ch.push([z >= zmin ? 'ok' : 'warn', z >= zmin ? `<b>${n}:</b> no undercut (z = ${z} ≥ z_min = ${zmin.toFixed(1)}).` : `<b>${n}: undercut.</b> z = ${z} is below z_min = 2/sin²α = ${zmin.toFixed(1)}. Use more teeth, a larger pressure angle, or profile shift.`]);
  const tipT = g => 2 * g.ra * (g.s / (2 * g.rp) + Math.tan(g.al) - g.al - (Math.tan(Math.acos(g.rb / g.ra)) - Math.acos(g.rb / g.ra)));
  const tmin = Math.min(tipT(G.g1), tipT(G.g2));
  ch.push([tmin >= 0.25 * m && tmin >= 0.4 ? 'ok' : 'warn', tmin >= 0.25 * m && tmin >= 0.4 ? `<b>Tooth tip:</b> thinnest tip ${tmin.toFixed(2)} mm (≥ 0.25 m, printable).` : `<b>Thin tooth tips:</b> ${tmin.toFixed(2)} mm. Below 0.25 m or 0.4 mm the tips may break or not print. Use a larger module or more teeth.`]);
  const big = 2 * G.g2.ra + 2 * G.g1.ra + 6;
  ch.push([big <= 240 ? 'ok' : 'warn', big <= 240 ? `<b>Print bed:</b> both gears fit side by side (${big.toFixed(0)} mm).` : `<b>Print bed:</b> the gears need ${big.toFixed(0)} mm side by side; print them separately or use a smaller module.`]);
  $('gchecks').innerHTML = ch.map(([c, t]) => `<div class="${c}">${t}</div>`).join('');
  buildGearParts(); drawGears();
}
function drawGears() {
  if ($('p-gear').hidden) return;
  const { ctx, W, H } = prep($('cvGear'));
  const g1 = G.g1, g2 = G.g2, a = g1.rp + g2.rp;
  const span = 2 * g1.ra + 2 * g2.ra, s = Math.min((W - 40) / span, (H - 40) / (2 * Math.max(g1.ra, g2.ra)));
  const cx1 = W / 2 - s * (g2.ra + g1.ra) / 2 + s * (g1.ra - g2.ra) / 2 - s * 0, cy = H / 2;
  const c1 = [W / 2 - s * a / 2 - s * (g2.ra - g1.ra) * 0, cy], c2 = [c1[0] + s * a, cy];
  const dir = num('g_n', 60) >= 0 ? 1 : -1;
  const th1 = G.th * dir, th2 = Math.PI - Math.PI / g2.z - th1 * g1.z / g2.z;
  const drawG = (o, c, th, fill) => {
    ctx.beginPath(); o.forEach((p, i) => { const x = p[0] * Math.cos(th) - p[1] * Math.sin(th), y = p[0] * Math.sin(th) + p[1] * Math.cos(th); i ? ctx.lineTo(c[0] + s * x, c[1] - s * y) : ctx.moveTo(c[0] + s * x, c[1] - s * y); }); ctx.closePath();
    ctx.fillStyle = fill; ctx.globalAlpha = .22; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = fill; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = css('--bg'); ctx.strokeStyle = fill; ctx.beginPath(); ctx.arc(c[0], c[1], s * num('g_bore', 3.3) / 2, 0, 7); ctx.fill(); ctx.stroke();
    // spoke mark to show rotation
    ctx.strokeStyle = fill; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + s * 0.6 * (o === G.o1 ? g1.rf : g2.rf) * Math.cos(th), c[1] - s * 0.6 * (o === G.o1 ? g1.rf : g2.rf) * Math.sin(th)); ctx.stroke();
  };
  const circ = (c, r, dash, col, lw = 1) => { ctx.setLineDash(dash); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(c[0], c[1], s * r, 0, 7); ctx.stroke(); ctx.setLineDash([]); };
  drawG(G.o1, c1, th1, '#d55e00'); drawG(G.o2, c2, th2, '#0072b2');
  const mute = css('--mute');
  circ(c1, g1.rp, [6, 5], mute); circ(c2, g2.rp, [6, 5], mute); circ(c1, g1.rb, [], mute, .6); circ(c2, g2.rb, [], mute, .6);
  // line of action through pitch point
  const pp = [c1[0] + s * g1.rp, cy], al = g1.al, L = s * Math.sqrt(g1.ra ** 2 - g1.rb ** 2) * 1.2;
  ctx.strokeStyle = css('--accent'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(pp[0] - L * Math.sin(al), pp[1] - L * Math.cos(al)); ctx.lineTo(pp[0] + L * Math.sin(al), pp[1] + L * Math.cos(al)); ctx.stroke();
  ctx.fillStyle = css('--accent'); ctx.beginPath(); ctx.arc(pp[0], pp[1], 3.5, 0, 7); ctx.fill();
  label(ctx, 'line of action', pp[0] + L * Math.sin(al) + 6, pp[1] + L * Math.cos(al) + 4, css('--accent'));
  label(ctx, `z₁ = ${g1.z}`, c1[0], c1[1] + s * g1.ra + 16, '#d55e00', 'center'); label(ctx, `z₂ = ${g2.z}`, c2[0], c2[1] + s * g2.ra + 16, '#0072b2', 'center');
}
let GP = [];
function buildGearParts() {
  const t = num('g_b', 6), bore = num('g_bore', 3.3) / 2, ex = num('g_ex', 0.15), a = G.g1.rp + G.g2.rp + ex;
  GP = [{ name: `gear1_m${G.g1.m}_z${G.g1.z}`, mesh: gearMesh(G.g1, bore, t) }, { name: `gear2_m${G.g2.m}_z${G.g2.z}`, mesh: gearMesh(G.g2, bore, t) },
    { name: 'base_plate', mesh: extrude(axisShape(capsuleTop(a, 9), [{ x: 0, r: bore }, { x: a, r: bore }]), 4) }];
  $('gearBtns').innerHTML = GP.map((p, i) => `<button class="btn" data-i="${i}">${p.name.replace(/_/g, ' ')} (.stl)</button>`).join('') + `<button class="btn pri" data-i="all">All parts on one plate (.stl)</button>`;
  const m = G.g1.m, al = +$('g_a').value;
  $('asmG').textContent = `GAP ASSEMBLY SHEET — SPUR GEAR PAIR\nGenerated by GAP for Mechanisms prototype v0.2\n\nSTANDARD\n- Involute spur gears, ISO 53 basic rack: pressure angle ${al}°, addendum 1.00 m, dedendum 1.25 m, no profile shift.\n- Module m = ${m} mm (ISO 54 series). Backlash ${num('g_bl', 0.15)} mm (teeth thinned at the pitch circle).\n\nPARTS\n1 × gear 1 (driver)  z₁ = ${G.g1.z}, d = ${f2(2 * G.g1.rp)} mm, dₐ = ${f2(2 * G.g1.ra)} mm, face width ${t} mm, bore Ø${num('g_bore', 3.3)} mm\n1 × gear 2 (driven)  z₂ = ${G.g2.z}, d = ${f2(2 * G.g2.rp)} mm, dₐ = ${f2(2 * G.g2.ra)} mm, face width ${t} mm, bore Ø${num('g_bore', 3.3)} mm\n1 × base plate       pin holes ${f2(a)} mm apart (centre distance ${f2(G.g1.rp + G.g2.rp)} mm + ${ex} mm printing allowance)\n2 × pins Ø3 mm (or M3 bolts), length ≥ ${(t + 10).toFixed(0)} mm\n\nPRINT SETTINGS\n- Print gears flat, 0.15 mm layers, 4 walls, 40% infill. PETG or nylon wears better than PLA for running gears.\n\nASSEMBLY ORDER\n1. Fix the two pins in the base plate holes (press fit or glue).\n2. Slide gear 1 and gear 2 onto the pins so their teeth mesh. They should turn with a little play.\n3. If they bind, raise the extra centre distance by 0.05 mm and reprint the base plate.\n\nCHECK THE MOTION\n- Mark one tooth on each gear. Turn gear 1 by ${G.g2.z} teeth: gear 2 should turn ${G.g1.z} teeth, i.e. ratio i = ${(G.g2.z / G.g1.z).toFixed(3)}.\n- The gears turn in opposite directions.\n`;
}
$('gearBtns').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.i === 'all') {
    let x = 0, all = [];
    for (const p of GP) { const bb = meshBounds(p.mesh); all = all.concat(shiftMesh(p.mesh, x - bb.x0, -bb.y0)); x += (bb.x1 - bb.x0) + 6; }
    saveFile('gap_gear_pair_plate.stl', toSTL('gap_gear_pair_plate', all), 'flashG');
  } else { const p = GP[+b.dataset.i]; saveFile(`gap_${p.name}.stl`, toSTL(p.name, p.mesh), 'flashG'); }
});
$('copyAsmG').addEventListener('click', () => copyText($('asmG').textContent, 'flashG'));
$('dlAsmG').addEventListener('click', () => saveFile('gap_gear_assembly_sheet.txt', $('asmG').textContent, 'flashG'));
['g_m', 'g_a', 'g_z1', 'g_z2', 'g_n', 'g_b', 'g_bl', 'g_bore', 'g_ex'].forEach(id => $(id).addEventListener('input', readGears));
$('gplay').textContent = G.playing ? 'Pause' : 'Play';
$('gplay').addEventListener('click', () => { G.playing = !G.playing; $('gplay').textContent = G.playing ? 'Pause' : 'Play'; });


// ================= CAMS =================
const C = { P: null, prof: null, deg: 60, playing: false, parts: [] };
const LAWNAME = { cycloidal: 'cycloidal', harmonic: 'simple harmonic', poly345: '3-4-5 polynomial' };
function readCam() {
  const P = { h: num('c_h', 15), rise: num('c_rise', 120), dwell1: num('c_d1', 60), ret: num('c_ret', 120), rb: num('c_rb', 20), rr: num('c_rr', 6), law: $('c_law').value };
  const used = P.rise + P.dwell1 + P.ret;
  if (used > 360) { P.ret = Math.max(10, 360 - P.rise - P.dwell1); }
  C.P = P; C.prof = camProfile(P, 1);
  const dw2 = 360 - P.rise - P.dwell1 - P.ret;
  $('c_dwell2').textContent = used > 360 ? `The angles added up to more than 360°, so the return was shortened to ${P.ret}°.` : `Dwell after return: ${dw2}° (the rest of the turn).`;
  const info = C.prof.info, w = num('c_n', 60) * 2 * Math.PI / 60;
  const pa = Math.max(...info.map(i => Math.abs(i.pa))), conv = info.filter(i => i.rho > 0).map(i => i.rho), rmin = conv.length ? Math.min(...conv) : Infinity;
  const vmax = Math.max(...info.map(i => Math.abs(i.s1))) * w, amax = Math.max(...info.map(i => Math.abs(i.s2))) * w * w;
  const ch = [];
  ch.push(['ok', `<b>Mobility:</b> cam, follower and frame: N = 3, two revolute/prismatic lower pairs plus one cam (higher) pair. F = 3(3 − 1) − 2(2) − 1(1) = 1. The roller adds a redundant spin (it only reduces friction).`]);
  ch.push([pa <= 30 ? 'ok' : 'warn', `<b>Maximum pressure angle ${pa.toFixed(1)}°</b> ${pa <= 30 ? '(good: at most 30° for a translating follower)' : '(above 30°: the follower may jam. Increase the base circle or the rise angle.)'}.`]);
  ch.push([rmin > P.rr * 1.2 ? 'ok' : 'warn', rmin > P.rr * 1.2 ? `<b>No undercut:</b> smallest convex radius of the pitch curve ${rmin.toFixed(1)} mm is larger than the roller (${P.rr} mm).` : `<b>Undercut risk:</b> the pitch curve's smallest convex radius (${rmin.toFixed(1)} mm) is close to or below the roller radius (${P.rr} mm). Use a smaller roller or a larger base circle.`]);
  ch.push([P.law === 'harmonic' ? 'warn' : 'ok', P.law === 'harmonic' ? '<b>Motion law:</b> simple harmonic motion has acceleration jumps at the start and end of the rise (infinite jerk). Choose cycloidal or 3-4-5 for smooth running.' : `<b>Motion law:</b> ${LAWNAME[P.law]} motion starts and ends with zero acceleration, so the follower runs smoothly.`]);
  ch.push(['ok', `<b>Peaks at ${num('c_n', 60)} rpm:</b> velocity ${vmax.toFixed(0)} mm/s, acceleration ${(amax / 1000).toFixed(2)} m/s².`]);
  $('cchecks').innerHTML = ch.map(([c, t]) => `<div class="${c}">${t}</div>`).join('');
  buildCamParts(); drawCam();
}
function camRot(p, th) { return [p[0] * Math.cos(th) - p[1] * Math.sin(th), p[0] * Math.sin(th) + p[1] * Math.cos(th)]; }
function drawCam() {
  if ($('p-cam').hidden) return;
  $('cang').value = Math.round(C.deg) % 360; $('cangv').textContent = Math.round(C.deg) % 360;
  drawCamMech(); drawSVA();
}
function drawCamMech() {
  const { ctx, W, H } = prep($('cvCam'));
  const P = C.P, th = C.deg * DEG, m = camMotion(P, C.deg);
  const Rmax = P.rb + P.h + 2 * P.rr, top = P.rb + P.rr + P.h + P.rr + 40;
  const s = Math.min((W - 40) / (2 * Rmax + 20), (H - 40) / (Rmax + top + 10));
  const cx = W / 2, cy = 20 + s * top;
  const F = q => [cx + s * q[0], cy - s * q[1]];
  const mute = css('--mute'), ink = css('--ink');
  // base circle (rotates with cam) and pitch curve
  const pathOf = (pts, close = true) => { ctx.beginPath(); pts.forEach((q, i) => { const r = F(camRot(q, th)); i ? ctx.lineTo(...r) : ctx.moveTo(...r); }); if (close) ctx.closePath(); };
  ctx.fillStyle = '#d55e00'; ctx.globalAlpha = .2; pathOf(C.prof.prof); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#d55e00'; ctx.lineWidth = 2; pathOf(C.prof.prof); ctx.stroke();
  ctx.setLineDash([5, 5]); ctx.strokeStyle = mute; ctx.lineWidth = 1; pathOf(C.prof.pitch); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, s * P.rb, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  // spoke to show rotation + shaft
  const sp = F(camRot([0, P.rb * 0.7], th)); ctx.strokeStyle = '#d55e00'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...sp); ctx.stroke();
  ctx.fillStyle = css('--bg'); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill(); ctx.stroke();
  // follower: roller centre at y = rb + rr + s
  const yc = P.rb + P.rr + m.s, rodTop = P.rb + P.rr + P.h + P.rr + 34;
  const g = css('--ground');
  // guide
  const gw = 7;
  ctx.fillStyle = g; ctx.globalAlpha = .3; const gA = F([-gw - 6, P.rb + P.rr + P.h + 10]), gB = F([gw + 6, P.rb + P.rr + P.h + 22]); ctx.fillRect(gA[0], gA[1], 6 * s, gB[1] - gA[1]); ctx.fillRect(gB[0] - 6 * s, gA[1], 6 * s, gB[1] - gA[1]); ctx.globalAlpha = 1;
  const r0 = F([-gw / 2, yc]), r1 = F([gw / 2, yc + (rodTop - P.rb - P.rr - P.h)]);
  ctx.fillStyle = '#009e73'; ctx.globalAlpha = .25; ctx.fillRect(r0[0], r1[1], r1[0] - r0[0], r0[1] - r1[1]); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#009e73'; ctx.lineWidth = 2; ctx.strokeRect(r0[0], r1[1], r1[0] - r0[0], r0[1] - r1[1]);
  const rc = F([0, yc]); ctx.fillStyle = css('--bg'); ctx.strokeStyle = '#009e73'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(rc[0], rc[1], s * P.rr, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#009e73'; ctx.beginPath(); ctx.arc(rc[0], rc[1], 3, 0, 7); ctx.fill();
  // lift scale
  const z0 = F([P.rb + P.rr + 10, P.rb + P.rr]), z1 = F([P.rb + P.rr + 10, P.rb + P.rr + P.h]);
  ctx.strokeStyle = mute; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(z0[0], z0[1]); ctx.lineTo(z1[0], z1[1]); ctx.stroke();
  for (const [z, t] of [[z0, '0'], [z1, `h = ${P.h}`]]) { ctx.beginPath(); ctx.moveTo(z[0] - 4, z[1]); ctx.lineTo(z[0] + 4, z[1]); ctx.stroke(); label(ctx, t, z[0] + 8, z[1], mute); }
  const zs = F([P.rb + P.rr + 10, yc]); ctx.fillStyle = '#009e73'; ctx.beginPath(); ctx.moveTo(zs[0] - 2, zs[1]); ctx.lineTo(zs[0] - 10, zs[1] - 5); ctx.lineTo(zs[0] - 10, zs[1] + 5); ctx.closePath(); ctx.fill();
  { const q = F([-(P.rb + P.h + 2 * P.rr), P.rb + P.rr + P.h + 30]); label(ctx, `s = ${m.s.toFixed(2)} mm (${m.stage})`, q[0], q[1], '#009e73'); }
  label(ctx, 'cam', cx - s * (P.rb + P.h * 0.6) - 30, cy + s * P.rb * 0.3, '#d55e00');
}
function drawSVA() {
  const { ctx, W, H } = prep($('cvSVA'));
  const info = C.prof.info, w = num('c_n', 60) * 2 * Math.PI / 60, i = Math.round(C.deg) % 360;
  const rows = [['Displacement s (mm)', info.map(x => x.s), '#009e73'], ['Velocity v (mm/s)', info.map(x => x.s1 * w), '#0072b2'], ['Acceleration a (mm/s²)', info.map(x => x.s2 * w * w), '#d55e00']];
  const L = 64, R = 12, gap = 18, Bt = 30, hRow = (H - Bt - 2 * gap) / 3, mute = css('--mute'), line = css('--line'), ink = css('--ink');
  const X = d => L + (W - L - R) * d / 360;
  ctx.font = '12px "Red Hat Text",system-ui'; ctx.textBaseline = 'middle';
  rows.forEach(([name, ys, col], k) => {
    const y0 = k * (hRow + gap); let lo = Math.min(...ys), hi = Math.max(...ys); if (hi - lo < 1e-9) { lo -= 1; hi += 1; } const pv = (hi - lo) * .1; lo -= pv; hi += pv;
    const Y = v => y0 + 14 + (hRow - 14) * (hi - v) / (hi - lo);
    for (const t of niceTicks(lo, hi, 3)) { ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, Y(t)); ctx.lineTo(W - R, Y(t)); ctx.stroke(); ctx.fillStyle = mute; ctx.textAlign = 'right'; ctx.fillText(Math.abs(t) >= 1000 ? (t / 1000) + 'k' : String(t), L - 6, Y(t)); }
    ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.font = '600 12px "Red Hat Text",system-ui'; ctx.fillText(name, L, y0 + 5); ctx.font = '12px "Red Hat Text",system-ui';
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ys.forEach((v, j) => { j ? ctx.lineTo(X(info[j].deg), Y(v)) : ctx.moveTo(X(info[j].deg), Y(v)); }); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(i), Y(ys[i]), 4.5, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(i), 12); ctx.lineTo(X(i), H - Bt); ctx.stroke();
  ctx.fillStyle = mute; ctx.textAlign = 'center'; for (const d of [0, 90, 180, 270, 360]) ctx.fillText(d + '°', X(d), H - Bt + 12); ctx.fillText('Cam angle θ', (L + W - R) / 2, H - 6);
  const P = C.P, b = [P.rise, P.rise + P.dwell1, P.rise + P.dwell1 + P.ret];
  ctx.setLineDash([3, 4]); ctx.strokeStyle = mute; for (const d of b) { ctx.beginPath(); ctx.moveTo(X(d), 12); ctx.lineTo(X(d), H - Bt); ctx.stroke(); } ctx.setLineDash([]);
  const m = info[i];
  $('creadout').textContent = `At θ = ${i}°: s = ${m.s.toFixed(2)} mm, v = ${(m.s1 * w).toFixed(1)} mm/s, a = ${(m.s2 * w * w).toFixed(0)} mm/s², pressure angle = ${m.pa.toFixed(1)}°`;
}
function buildCamParts() {
  const P = C.P, t = num('c_t', 6), pd = num('c_pd', 3), cl = num('c_pc', 0.3), hole = pd + cl;
  const L = P.rb + P.rr + P.h + 46, fw = 10;
  const camOut = C.prof.prof;
  C.parts = [
    { name: 'cam', mesh: ringMesh(camOut, hole / 2, t) },
    { name: 'roller', mesh: ringMesh(circleOutline(P.rr), hole / 2, t) },
    { name: 'follower', mesh: extrude(axisShape(rectTop(0, L, fw / 2), [{ x: P.rr * 0 + 6, r: hole / 2 }]), t) },
    { name: 'base_plate', mesh: extrude(axisShape(rectTop(-(P.rb + P.h + 2 * P.rr + 8), P.rb + P.rr + P.h + 60, 26), [{ x: 0, r: hole / 2 }]), 4) },
    { name: 'guide_rail_1', mesh: extrude(axisShape(rectTop(0, 40, 3), []), t + 2) },
    { name: 'guide_rail_2', mesh: extrude(axisShape(rectTop(0, 40, 3), []), t + 2) }
  ];
  $('camBtns').innerHTML = C.parts.map((p, i) => `<button class="btn" data-i="${i}">${p.name.replace(/_/g, ' ')} (.stl)</button>`).join('') + `<button class="btn pri" data-i="all">All parts on one plate (.stl)</button>`;
  const tab = []; for (let d = 0; d < 360; d += 30) tab.push(`${String(d).padStart(3)}°  ${camMotion(P, d).s.toFixed(2).padStart(6)} mm`);
  $('asmC').textContent = `GAP ASSEMBLY SHEET — DISC CAM WITH TRANSLATING ROLLER FOLLOWER\nGenerated by GAP for Mechanisms prototype v0.2\n\nDESIGN\n- Motion law: ${LAWNAME[P.law]}. Lift h = ${P.h} mm.\n- Rise ${P.rise}°, dwell ${P.dwell1}°, return ${P.ret}°, dwell ${360 - P.rise - P.dwell1 - P.ret}°.\n- Base circle r_b = ${P.rb} mm, roller r_r = ${P.rr} mm, follower on the cam centre line (no offset). Cam turns anticlockwise.\n\nPARTS\n1 × cam             bore Ø${hole.toFixed(2)} mm, thickness ${t} mm\n1 × roller          Ø${2 * P.rr} mm, bore Ø${hole.toFixed(2)} mm\n1 × follower        ${L.toFixed(0)} × ${fw} mm bar, roller pin hole 6 mm from the tip\n1 × base plate      cam shaft hole near one end\n2 × guide rails     glue to the base plate on either side of the follower\n2 × pins Ø${pd} mm (cam shaft and roller pin), length ≥ ${(2 * t + 10).toFixed(0)} mm\n\nPRINT SETTINGS\n- Print flat, 0.15 mm layers, 4 walls, 40% infill. PETG or nylon wears better than PLA for the cam.\n- Pin holes Ø${hole.toFixed(2)} mm (pin Ø${pd} mm + ${cl} mm clearance).\n\nASSEMBLY ORDER\n1. Fix a pin in the base plate hole as the cam shaft; slide the cam onto it.\n2. Pin the roller to the follower tip.\n3. Place the follower on the plate so the roller rests on the cam, with its axis passing through the cam shaft.\n4. Glue the two rails on either side of the follower, ${(P.rb + P.rr + P.h + 10).toFixed(0)} mm or more from the shaft, leaving 0.4 mm play. Add a rubber band to keep the roller on the cam.\n\nCHECK THE MOTION (measure the lift every 30°, starting with the follower at its lowest point)\n${tab.join('\n')}\n`;
}
$('camBtns').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.i === 'all') {
    let x = 0, y = 0, rowH = 0, all = [];
    for (const p of C.parts) { const bb = meshBounds(p.mesh), w = bb.x1 - bb.x0, h = bb.y1 - bb.y0; if (x > 0 && x + w > 220) { x = 0; y += rowH + 6; rowH = 0; } all = all.concat(shiftMesh(p.mesh, x - bb.x0, y - bb.y0)); x += w + 6; rowH = Math.max(rowH, h); }
    saveFile('gap_cam_follower_plate.stl', toSTL('gap_cam_follower_plate', all), 'flashC');
  } else { const p = C.parts[+b.dataset.i]; saveFile(`gap_cam_${p.name}.stl`, toSTL(p.name, p.mesh), 'flashC'); }
});
$('copyAsmC').addEventListener('click', () => copyText($('asmC').textContent, 'flashC'));
$('dlAsmC').addEventListener('click', () => saveFile('gap_cam_assembly_sheet.txt', $('asmC').textContent, 'flashC'));
['c_law', 'c_h', 'c_rise', 'c_d1', 'c_ret', 'c_rb', 'c_rr', 'c_n', 'c_t', 'c_pd', 'c_pc'].forEach(id => $(id).addEventListener('input', readCam));
$('cang').addEventListener('input', () => { C.deg = +$('cang').value; drawCam(); });
$('cplay').addEventListener('click', () => { C.playing = !C.playing; $('cplay').textContent = C.playing ? 'Pause' : 'Play'; });

// ---------- animation loop ----------
let last = performance.now();
function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  if (S.playing && !$('p-link').hidden) {
    const sgn = Math.sign(S.w2) || 1;
    let nd = S.deg + 50 * dt * S.dir * sgn;
    const full = S.data.every(s => s.ok);
    if (full) nd = ((nd % 360) + 360) % 360;
    else { const i = Math.round(nd); if (i < 0 || i > 360 || !S.data[i] || !S.data[i].ok) { S.dir *= -1; nd = S.deg; } }
    S.deg = nd; drawAll();
  }
  if (G.playing && !$('p-gear').hidden) { G.th += 0.35 * dt * Math.PI * 2 / 4; drawGears(); }
  if (C.playing && !$('p-cam').hidden) { C.deg = (C.deg + 45 * dt) % 360; drawCam(); }
  requestAnimationFrame(tick);
}
const ro = new ResizeObserver(() => { drawAll(); drawGears(); drawCam(); }); ro.observe(document.body);
readLink(); readGears(); readCam(); requestAnimationFrame(tick);
window.addEventListener('load', () => { drawAll(); drawGears(); drawCam(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawAll(); drawGears(); drawCam(); });
}
