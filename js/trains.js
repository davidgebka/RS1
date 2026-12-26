// Schienen, Züge und Mitfahren. Schienenfelder haben den Wert 3, Bahnübergänge (Straße und Schiene) den Wert 4.
const railAt = (i, j) => inMap(i, j) && S.r[idx(i, j)] > 2;
const railArms = (i, j) => [0, 1, 2, 3].filter(d => railAt(i + DX[d], j + DZ[d]));
// Punkte der Gleismitte von Seite a nach Seite b; ohne b endet das Gleis in der Feldmitte
function railPts(i, j, a, b) {
  const p = joint(i, j, a); if (b === null || b === undefined) return [[p[0], p[1]], [toPos(i), toPos(j)]]; const q = joint(i, j, b);
  if ((a + 2) % 4 === b && !bent[idx(i, j)]) return [[p[0], p[1]], [q[0], q[1]]];
  const h = Math.hypot(q[0] - p[0], q[1] - p[1]) * .37, o = []; for (let n = 0; n <= 8; n++) { const t = n / 8, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t; o.push([0, 1].map(k => A * p[k] + B * (p[k] - p[k + 2] * h) + C * (q[k] - q[k + 2] * h) + D * q[k])); } return o;
}
function drawRails(G, i, j) { // G steht auf der Feldmitte
  const a = railArms(i, j), cross = S.r[idx(i, j)] === 4, cx = toPos(i), cz = toPos(j), lines = [];
  if (!a.length) lines.push([[cx, cz - 4], [cx, cz + 4]]); else if (a.length === 1) lines.push(railPts(i, j, a[0]));
  else for (let m = 0; m < a.length; m++) for (let n = m + 1; n < a.length; n++) lines.push(railPts(i, j, a[m], a[n]));
  for (const L of lines) for (let n = 0; n < L.length - 1; n++) { const [x, z] = L[n], [u, v] = L[n + 1], l = Math.hypot(u - x, v - z), r = Math.atan2(u - x, v - z); G.at((x + u) / 2 - cx, 0, (z + v) / 2 - cz, r, g => {
    if (!cross) { g.box(0, .01, 0, 2.7, .07, l + .12, '#8f8a82', 6); for (let k = 0, m = Math.max(1, Math.round(l)); k < m; k++) g.box(0, .06, -l / 2 + l * (k + .5) / m, 2.2, .07, .3, '#5f4a38', 6); } for (const s of [-.72, .72]) g.box(s, .06, 0, .11, cross ? .13 : .14, l + .06, '#b4babf', 6); }); }
  if (cross && a.length === 2 && (a[0] + 2) % 4 === a[1]) for (const s of [-1, 1]) G.at(0, 0, 0, a[0] % 2 ? Math.PI / 2 : 0, g => g.at(s * 3.3, .1, -s * 3.3, s * Math.PI / 2, q => { q.box(0, 0, 0, .09, 2.5, .09, '#c9ccd1'); for (const w of [-1, 1]) q.at(0, 2.35, .06, 0, e => { e.box(-.55, -.07, 0, .35, .14, .04, '#d8231d'); e.box(.55, -.07, 0, .35, .14, .04, '#d8231d'); e.box(0, -.07, 0, .75, .14, .04, '#fff'); }, 0, w * .6); q.ball(0, 1.6, .1, .14, '#ff3020', 1); }));
}

// ---------- Wagen ----------
const CAR_L = 7.2, GAP = .5, UNIT = CAR_L + GAP;
const ZUEGE = { sbahn: { name: 'S-Bahn', n: 4, v: 13 }, zug: { name: 'Regionalzug', n: 4, v: 15 }, dampf: { name: 'Dampflok', n: 4, v: 9 } };
const wagon = (body, roofC, stripe, cab) => G => {
  const L = CAR_L, w = 2.3; for (const z of [-2.3, 2.3]) { G.box(0, .3, z, 1.7, .4, 1.6, '#2b2d31'); for (const s of [-.72, .72]) for (const q of [-.45, .45]) G.at(s, .5, z + q, 0, g => g.cyl(0, -.06, 0, .3, .12, '#55595f', 0, .3, 10), 0, Math.PI / 2); }
  G.box(0, .65, 0, w, 2.2, L, body); G.box(0, 2.85, 0, w - .15, .22, L - .1, roofC); if (stripe) G.box(0, 1.02, 0, w + .03, .22, L + .02, stripe);
  for (const s of [-1, 1]) G.at(0, 0, 0, s * Math.PI / 2, g => { for (let i = 0; i < 4; i++) { const x = -L / 2 + L * (i + .5) / 4; if (i % 3 === (s > 0 ? 1 : 2) % 3 && i) { g.pane(x, .75, w / 2 + .03, 1.1, 1.95, '#e9ecef'); g.pane(x, 1.5, w / 2 + .05, .8, .95, GLASS, 1.0001); } else g.pane(x, 1.5, w / 2 + .03, 1.4, .95, GLASS, 1.0001); } });
  if (cab) { G.pane(0, 1.55, L / 2 + .03, 1.9, 1, '#1d2a35'); for (const s of [-.8, .8]) { G.pane(s, .95, L / 2 + .04, .3, .22, '#fff6d8', 1); } }
};
const ZGEO = {
  sbahn: [wagon('#c8322d', '#8a8f96', '#f4f2ec', 1), wagon('#c8322d', '#8a8f96', '#f4f2ec')],
  zug: [G => { wagon('#2f6b9f', '#d9dde0', '#f2c531', 1)(G); G.box(0, 3.05, -.6, 1.2, .35, 2.4, '#6d6f73'); }, wagon('#f4f2ec', '#8a8f96', '#2f6b9f')],
  dampf: [G => { const c = '#22252a', r = '#b0302a'; G.box(0, .55, 0, 1.8, .35, 7, r); G.at(0, 1.75, 1, 0, g => g.cyl(0, -2.4, 0, .85, 4.8, c, 0, .85, 16), Math.PI / 2); G.at(0, 1.75, 3.42, 0, g => g.cyl(0, 0, 0, .7, .06, '#4a4e55', 0, .7, 16), Math.PI / 2); G.cyl(0, 2.4, 2.6, .24, 1.1, c, 0, .36, 12); G.ball(0, 2.65, 1, .4, '#d9b44a'); G.box(0, .9, -2.3, 2.2, 1.9, 2.1, c); G.box(0, 2.8, -2.3, 2.5, .16, 2.5, r); for (const s of [-1, 1]) { G.box(s * 1.11, 1.7, -2.3, .03, .8, 1.1, GLASS, 1.0001); for (const z of [-2, -.5, 1]) G.at(s * .9, .72, z, 0, g => { g.cyl(0, -.08, 0, .68, .16, r, 0, .68, 14); }, 0, Math.PI / 2); G.box(s * 1.02, .68, -.5, .08, .12, 3.4, '#c9ccd1'); } G.ball(0, 2.55, 3.4, .2, '#fff6d8', 1); }, wagon('#5a3a26', '#3a3c40', '#d9b44a')]
};
const zugMesh = {}; for (const k in ZGEO) zugMesh[k] = ZGEO[k].map(f => { const G = new Geo(); f(G); const m = new THREE.InstancedMesh(G.build(), MAT, 60); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; });

// ---------- Fahren ----------
let trains = [], railSig = '', stops = new Map();
function buildRails() { // nach jeder Änderung am Netz; die Züge starten nur neu, wenn sich die Gleise wirklich geändert haben
  if (curveDirty) solveCurves(); const tiles = []; let sum = 0; for (let k = 0; k < N * N; k++) if (S.r[k] > 2) { tiles.push(k); sum += k * (S.r[k] + 1) + nodeX[k] * 1.7 + nodeZ[k] * .9; }
  stops = new Map(); for (const o of S.objs) if (o.t === 'bahnsteig' || o.t === 'bahnhof') { let best = -1, bd = 1e9; for (const [i, j] of tilesOf(o)) for (let d = 0; d < 4; d++) if (railAt(i + DX[d], j + DZ[d])) { const q = Math.hypot(toPos(i + DX[d]) - o.x, toPos(j + DZ[d]) - o.z); if (q < bd) { bd = q; best = idx(i + DX[d], j + DZ[d]); } } if (best >= 0) stops.set(best, o); }
  const sig = tiles.length + '|' + sum.toFixed(2) + '|' + S.zuege.join(); if (sig === railSig) return; railSig = sig; if (ride && ride.tr) getOff(); trains = [];
  const seen = new Set(); let nr = 0;
  for (const k of tiles) { if (seen.has(k)) continue; const comp = [], q = [k]; seen.add(k); while (q.length) { const c = q.pop(); comp.push(c); for (const d of railArms(c % N, Math.floor(c / N))) { const n = c + DX[d] + DZ[d] * N; if (!seen.has(n)) { seen.add(n); q.push(n); } } }
    if (comp.length < 4) continue; const n = c => railArms(c % N, Math.floor(c / N)).length, start = comp.find(c => n(c) === 1), type = S.zuege[nr % S.zuege.length];
    if (start === undefined && comp.every(c => n(c) === 2)) { const loop = []; let s = seg(comp[0] % N, Math.floor(comp[0] / N), railArms(comp[0] % N, Math.floor(comp[0] / N))[0]); do { loop.push(s); s = nextSeg(s); } while (s && loop.length < 5000 && !(s.i === loop[0].i && s.j === loop[0].j)); const m = Math.min(3, Math.max(1, Math.floor(loop.length / 40))); for (let a = 0; a < m; a++) { const b = loop[Math.floor(a * loop.length / m)]; addTrain(S.zuege[(nr + a) % S.zuege.length], b.i, b.j, b.in); } }
    else { const c = start ?? comp[0]; addTrain(type, c % N, Math.floor(c / N), start === undefined ? railArms(c % N, Math.floor(c / N))[0] : null); } nr++; }
}
function seg(i, j, from) { const o = railArms(i, j).filter(d => d !== from); let out = null; if (o.length) { const str = from === null ? o[0] : (from + 2) % 4; out = o.includes(str) && (o.length < 2 || Math.random() < .6) ? str : pick(o); } const pts = from === null ? railPts(i, j, out).slice().reverse() : railPts(i, j, from, out); return { i, j, in: from, out, pts, ...measure(pts) }; }
const measure = p => { const c = [0]; for (let n = 1; n < p.length; n++) c.push(c[n - 1] + Math.hypot(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1])); return { cum: c, len: c[c.length - 1] }; };
const nextSeg = s => s.out === null ? null : seg(s.i + DX[s.out], s.j + DZ[s.out], (s.out + 2) % 4);
function extend(t, need) { while (t.total - t.s < need) { const n = nextSeg(t.segs[t.segs.length - 1]); if (!n || !railAt(n.i, n.j)) return true; t.segs.push(n); t.total += n.len; } return false; }
function addTrain(type, i, j, from) { const f = seg(i, j, from), t = { type, segs: [f], s: 0, total: f.len, sp: 0, wait: 1, rev: 0, u: [] }; extend(t, ZUEGE[type].n * UNIT + 1); t.n = Math.max(1, Math.min(ZUEGE[type].n, Math.floor((t.total - .4) / UNIT))); t.L = t.n * UNIT; t.s = Math.min(t.total, t.L + .2); t.max = ZUEGE[type].v; trains.push(t); place3(t); }
function at(t, s) { for (const g of t.segs) { if (s <= g.len) { let n = 1; while (n < g.cum.length - 1 && g.cum[n] < s) n++; const a = g.pts[n - 1], b = g.pts[n], f = (s - g.cum[n - 1]) / (g.cum[n] - g.cum[n - 1] || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } s -= g.len; } const l = t.segs[t.segs.length - 1].pts; return l[l.length - 1]; }
function place3(t) { for (let k = 0; k < t.n; k++) { const m = t.s - k * UNIT - UNIT / 2, a = at(t, Math.max(0, m + 2.3)), b = at(t, Math.max(0, m - 2.3)); t.u[k] = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ang: Math.atan2(a[0] - b[0], a[1] - b[1]) }; } }
function turnTrain(t) { const inside = []; let p = 0; for (const g of t.segs) { inside.push(p + g.len > t.s - t.L && p < t.s && g.done); p += g.len; } t.segs.forEach((g, n) => { [g.in, g.out] = [g.out, g.in]; g.pts = g.pts.slice().reverse(); Object.assign(g, measure(g.pts)); g.done = inside[n]; }); t.segs.reverse(); t.s = t.total - (t.s - t.L); t.rev ^= 1; }
const onCrossing = (i, j) => allCars().some(c => [0, .5].some(f => toTile(c.x - Math.sin(c.ang || 0) * c.len * f) === i && toTile(c.z - Math.cos(c.ang || 0) * c.len * f) === j));
function runTrains(dt) {
  for (const t of trains) {
    if (t.wait > 0) { t.wait -= dt; if (t.wait <= 0 && t.end) { t.end = 0; turnTrain(t); place3(t); } continue; }
    const dead = extend(t, 60); let left = dead ? t.total - t.s - .05 : 1e9, halt = null, p = -t.s; for (const g of t.segs) { const q = p + g.len / 2 + t.L / 2; if (!g.done && q > -.5 && q < left && stops.has(idx(g.i, g.j))) { left = q; halt = g; break; } p += g.len; }
    const h = t.u[0], fx = Math.sin(h.ang), fz = Math.cos(h.ang); for (const o of trains) if (o !== t) for (const q of o.u) { const dx = q.x - h.x, dz = q.z - h.z; if (Math.hypot(dx, dz) < 16 && dx * fx + dz * fz > 0) left = Math.min(left, 0); }
    p = -t.s; for (const g of t.segs) { if (p > 60) break; if (p > -2 && S.r[idx(g.i, g.j)] === 4 && onCrossing(g.i, g.j) && p - 2.5 < left) { left = Math.max(0, p - 2.5); halt = null; } p += g.len; } // steht noch ein Auto auf dem Übergang, bremst der Zug
    const v = Math.min(t.max, Math.sqrt(Math.max(0, 5 * left))); t.sp += Math.max(-9 * dt, Math.min(2.6 * dt, v - t.sp)); if (left <= 0) t.sp = 0; t.s += Math.min(t.sp * dt, Math.max(0, left));
    if (left < .25 && (halt || dead)) { t.sp = 0; t.wait = halt ? 5 : 2.5; if (halt) { halt.done = 1; bell(t); } if (dead && t.total - t.s < .4) t.end = 1; }
    while (t.segs.length > 2 && t.s - t.L - t.segs[0].len > 3) { const g = t.segs.shift(); t.s -= g.len; t.total -= g.len; } place3(t);
  }
  const cnt = {}; for (const k in zugMesh) cnt[k] = [0, 0];
  for (const t of trains) t.u.forEach((u, k) => { const id = t.rev ? t.n - 1 - k : k, lok = id === 0 || (t.type === 'sbahn' && id === t.n - 1) ? 0 : 1, flip = (t.rev ? Math.PI : 0) + (lok === 0 && id > 0 ? Math.PI : 0), m = zugMesh[t.type][lok]; if (cnt[t.type][lok] >= 60) return; _m.compose(_p.set(u.x, .12, u.z), _q.setFromAxisAngle(UP, u.ang + flip), _s.set(1, 1, 1)); m.setMatrixAt(cnt[t.type][lok]++, _m); });
  for (const k in zugMesh) zugMesh[k].forEach((m, i) => { m.count = cnt[k][i]; m.instanceMatrix.needsUpdate = true; });
}
function bell(t) { const u = t.u[0], x = phase === 'walk' ? walk.x : view.x, z = phase === 'walk' ? walk.z : view.z; if (Math.hypot(u.x - x, u.z - z) < 90 && phase !== 'title') snd(t.type === 'dampf' ? 700 : 880, .12); }
// kommt gleich ein Zug über dieses Feld?
function trainNear(i, j) { const x = toPos(i), z = toPos(j); return trains.some(t => t.u.some((u, k) => { const dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz); return d < 8.5 || (!k && t.sp > .5 && d < 30 && dx * Math.sin(u.ang) + dz * Math.cos(u.ang) > 0); })); }
const steam = () => trains.filter(t => t.type === 'dampf').map(t => { const u = t.rev ? t.u[t.n - 1] : t.u[0], a = u.ang + (t.rev ? Math.PI : 0); return [u.x + Math.sin(a) * 2.6, 3.6, u.z + Math.cos(a) * 2.6, .8, 0]; });

// ---------- Mitfahren ----------
let ride = null, rideOf = null; // { tr } oder { bus }
function nearRide() { let best = null, bd = 7; for (const t of trains) for (const u of t.u) { const d = Math.hypot(u.x - walk.x, u.z - walk.z); if (d < bd) { bd = d; best = { tr: t }; } } for (const c of cars) if (c.v === BUS) { const d = Math.hypot(c.x - walk.x, c.z - walk.z); if (d < bd) { bd = d; best = { bus: c }; } } return best; }
const rideName = r => r.tr ? ZUEGE[r.tr.type].name : 'Bus';
function getOn(r) { ride = { ...r, look: 0, cam: null }; doorOf = carOf = rideOf = null; talk = null; snd(600, .1); placeDraw(); rideStep(0); }
function getOff() { const r = ride; ride = null; if (!r) return; const u = r.tr ? r.tr.u[0] : r.bus; for (const q of [3, -3, 5, -5, 8, -8]) { const x = u.x + Math.cos(u.ang) * q, z = u.z - Math.sin(u.ang) * q; if (free(x, z)) { walk.x = x; walk.z = z; break; } } walk.pitch = 0; lockDoor = 1; doorT = 0; snd(400, .1); placeDraw(); }
function rideStep(dt) {
  const r = ride, u = r.tr ? r.tr.u[0] : r.bus; if (r.tr ? !trains.includes(r.tr) : !cars.includes(r.bus)) return getOff(); if (r.cam === null) r.cam = u.ang;
  let q = u.ang - r.cam; q = Math.atan2(Math.sin(q), Math.cos(q)); r.cam += q * (1 - Math.exp(-dt * 2.2)); const a = r.cam + r.look, R = r.tr ? 15 : 12, H = r.tr ? 7.5 : 6; walk.x = u.x; walk.z = u.z; walk.yaw = r.cam + Math.PI;
  camera.position.set(u.x - Math.sin(a) * R, H, u.z - Math.cos(a) * R); camera.lookAt(u.x + Math.sin(a) * 5, 1.8, u.z + Math.cos(a) * 5);
  const km = Math.round((r.tr ? r.tr.sp : r.bus.sp) * 3.6), el = $('kmh'), h = (r.tr ? r.tr.wait > 0 : r.bus.hold > 0); if (el && (r.km !== km || r.h !== h)) { r.km = km; r.h = h; el.textContent = h ? 'Haltestelle' : km + ' km/h'; }
}
