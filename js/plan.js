// Aus der Skizze wird die Startstadt: Striche mit Boden-Stiften werden Straßen, Wasser usw., Bildchen werden Gebäude.
// Auch normale Stifte zählen: lange Striche sind Straßen, kleine geschlossene Formen Häuser, Blau ist Wasser, Grün sind Bäume.
const PENGROUND = Object.fromEntries(Object.entries(GROUNDPEN).map(([id, c]) => [c, id]));
const PENAREA = { '#2b7fc0': 'wasser', '#3f8a45': 'wald', '#e8b400': 'sand' };
const toMap = v => v * N * T; // Skizze -0.5 … 0.5 → Meter
// Was ist mit diesem Strich gemeint? → { line } | { area, fill } | { house } | null
function readStroke(s) {
  const p = s.p; let len = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < p.length; i += 2) { if (i) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  const w = x1 - x0, h = y1 - y0, big = Math.max(w, h), closed = p.length > 14 && Math.min(w, h) > .025 && Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]) < Math.max(.015, len * .15), g = PENGROUND[s.c];
  if (g) return DEF[g].line ? { line: g } : { area: g, fill: closed };
  const a = PENAREA[s.c], smooth = len < Math.hypot(w, h) * 2.2; if (a) return closed ? { area: a, fill: true } : big > .15 && smooth ? { area: a } : null; // kleine offene Kringel sind meist Schrift
  if (closed) return big > .16 ? { line: s.c === '#8a5a34' ? 'weg' : 'strasse' } : { house: [(x0 + x1) / 2, (y0 + y1) / 2], size: big };
  return big > .15 && smooth ? { line: s.c === '#8a5a34' ? 'weg' : 'strasse' } : null;
}
function strokeCells(p) { // Felderketten entlang des Strichs; außerhalb des Baulands wird unterbrochen
  const out = []; let c = null; for (let i = 0; i < p.length; i += 2) { const to = [toTile(toMap(p[i])), toTile(toMap(p[i + 1]))]; if (!inMap(...to)) { c = null; continue; } if (!c) out.push(c = [to]); else followCells(c, to); } return out;
}
function areaTiles(s, fill) {
  const p = s.p, set = new Set(), R = fill ? .6 : Math.max(.8, s.w * N / 2), q = []; for (let i = 0; i < p.length; i += 2) q.push([(p[i] + .5) * N, (p[i + 1] + .5) * N]);
  const seg = (x, y, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(a[0] + u * t - x, a[1] + v * t - y); };
  for (let n = 0; n < q.length; n++) { const a = q[Math.max(0, n - 1)], b = q[n]; for (let j = Math.floor(Math.min(a[1], b[1]) - R); j <= Math.max(a[1], b[1]) + R; j++) for (let i = Math.floor(Math.min(a[0], b[0]) - R); i <= Math.max(a[0], b[0]) + R; i++) if (inMap(i, j) && seg(i + .5, j + .5, a, b) < R) set.add(idx(i, j)); }
  if (fill) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let ins = false; const x = i + .5, y = j + .5; for (let n = 0, m = q.length - 1; n < q.length; m = n++) if ((q[n][1] > y) !== (q[m][1] > y) && x < (q[m][0] - q[n][0]) * (y - q[n][1]) / (q[m][1] - q[n][1]) + q[n][0]) ins = !ins; if (ins) set.add(idx(i, j)); }
  return [...set].map(k => [k % N, Math.floor(k / N)]);
}
// nächster freier Platz zur gemalten Stelle, am liebsten mit der Vorderseite zur Straße
function lotNear(t, x, z) {
  let best = null, bs = 1e9; const v = DEF[t].rail ? 3 : 1; for (let r = 0; r < 4; r++) { const o = { t, a: r * Math.PI / 2, x: 0, z: 0, p: {} }, dx = Math.round(Math.sin(o.a)), dz = Math.round(Math.cos(o.a)), [w, d] = lotOf(o);
    for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { o.x = x + a * T; o.z = z + b * T; snapLot(o); let s = Math.hypot(o.x - x, o.z - z) / T; if (s > 9 || s >= bs) continue; const i0 = Math.round((o.x + HALF) / T - w / 2), j0 = Math.round((o.z + HALF) / T - d / 2), m = dx ? d : w; let f = 0; for (let q = 0; q < m; q++) { const i = dx ? (dx > 0 ? i0 + w : i0 - 1) : i0 + q, j = dx ? j0 + q : dz > 0 ? j0 + d : j0 - 1; if (v === 3 ? railAt(i, j) : roadAt(i, j)) f++; }
      s += f >= m / 2 ? 0 : 4 + r * .01; if (s < bs && !blocked(o)) { bs = s; best = { x: o.x, z: o.z, a: o.a }; } } } return best;
}
function putNear(t, x, z) { // Kleinteile: Bäume neben die Straße, Boote ins Wasser
  const d = DEF[t], life = d.cat === 'leben' && !['hund', 'katze', 'kuh', 'schaf', 'pferd', 'huhn', 'ente'].includes(t);
  if (/^laterne/.test(t) || t === 'haltestelle') { let q = null, bd = 14; for (const [i, j] of roadTiles()) if (Math.hypot(toPos(i) - x, toPos(j) - z) < 24 && S.r[idx(i, j)] === 1) for (const s of [1, -1]) { const e = kerb(i, j, s, t === 'haltestelle' ? 5.1 : 3.3), m = e && Math.hypot(e[0] - x, e[1] - z); if (e && m < bd && !blocked({ t, x: e[0], z: e[1], a: 0, p: {} }) && !crowded(e[0], e[1], 1.5)) { bd = m; q = e; } } if (q) return drop(t, ...q); }
  for (let n = 0; n < 160; n++) { const r = Math.sqrt(n) * 1.8, a = n * 2.4, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, i = toTile(X), j = toTile(Z); if (!inMap(i, j)) continue; const k = idx(i, j); if (occ[k] && !DEF[byId.get(occ[k]).t].parts) continue; if (!life && !(d.water === 1) && (S.r[k] === 1 || S.r[k] > 2 || curveDist(X, Z, 1) < 4.8 || curveDist(X, Z, 3) < 2.6 || curveDist(X, Z, 2) < 2)) continue; if (crowded(X, Z, 1.4)) continue; const o = drop(t, X, Z, life || d.cat === 'natur' ? Math.random() * 6.28 : 0); if (o) return o; } return null;
}
const same = (t, x, z, r) => S.objs.some(o => !o.free && (Array.isArray(t) ? t.includes(o.t) : o.t === t) && Math.hypot(o.x - x, o.z - z) < r);
const inside01 = p => Math.abs(p[0]) <= .5 && Math.abs(p[1]) <= .5;
// baut alles, was auf der Skizze steht und noch nicht da ist
function buildSketch() {
  const R = S.sketch.map(s => [s, s.t ? null : readStroke(s)]), empty = !S.objs.some(o => DEF[o.t].lot); let roads = 0;
  for (const [s, r] of R) if (r && r.area && r.area !== 'wald') { let n = 0; for (const [i, j] of areaTiles(s, r.fill)) if (!S.r[idx(i, j)] && setGround(r.area, i, j)) n++; if (n) count(r.area, n); }
  for (const id of ['strasse', 'weg', 'schiene']) { const all = []; for (const [s, r] of R) if (r && r.line === id) for (const c of strokeCells(s.p)) {
      if (c.length < 2) continue; const a = c[0], b = c[c.length - 1], g = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (c.length > 8 && g > 1 && g < 5) { const e = [b]; followCells(e, a); c.push(...e.slice(1)); } // fast geschlossene Runde schließen
      const v = DEF[id].ground[1], is = (i, j) => inMap(i, j) && (S.r[idx(i, j)] === v || S.r[idx(i, j)] === 4); for (const [i, j] of c) { let clump = false; for (const x of [-1, 1]) for (const y of [-1, 1]) if (is(i + x, j) && is(i, j + y) && is(i + x, j + y)) clump = true; if (!clump && setGround(id, i, j)) { all.push([i, j]); count(id); } } }
    if (all.length) clearCurve(all); if (id === 'strasse') { roads = all.length; joinRoads(5); } }
  const lots = S.sketch.filter(s => s.t && DEF[s.t].lot && inside01(s.p)).map(s => [s.t, s.p[0], s.p[1], DEF[s.t].lot[0] * DEF[s.t].lot[1]]); for (const [, r] of R) if (r && r.house && inside01(r.house)) lots.push([null, ...r.house, 1]);
  const old = S.objs.filter(o => DEF[o.t].lot); let lost = 0; for (const [t, x, y] of lots.sort((a, b) => b[3] - a[3])) { const X = toMap(x), Z = toMap(y); const twin = old.filter(o => t ? o.t === t : HOMES.includes(o.t)).map(o => [Math.hypot(o.x - X, o.z - Z), o]).sort((a, b) => a[0] - b[0])[0]; if (twin && twin[0] < 80) { old.splice(old.indexOf(twin[1]), 1); continue; } const q = t || pick(HOMES), s = lotNear(q, X, Z); if (!s || !drop(q, s.x, s.z, s.a)) lost++; }
  if (lots.length) linkBuildings(200, true); else if (empty && roads > 5) { BH.home = 1; const k = Math.min(14, Math.ceil(roads / 5)); for (let n = 0; n < k; n++) { const c = pick(roadTiles()); BH.i = c[0]; BH.j = c[1]; const t = pick(HOMES), s = findSpot(t); if (s) drop(t, s.x, s.z, s.a); } }
  for (const [s, r] of R) if (r && r.area === 'wald') { const A = areaTiles(s, r.fill).filter(([i, j]) => freeTile(i, j)), n = Math.min(70, Math.ceil(A.length * .8)); if (same(['tanne', 'birke', 'eiche', 'baum'], toMap(s.p[0]), toMap(s.p[1]), 14) && !BH.made.get('tanne')) continue; for (let q = 0; q < n; q++) { const [i, j] = pick(A); putNear(pick(['baum', 'birke', 'tanne', 'eiche', 'baum']), toPos(i) + (Math.random() - .5) * 7, toPos(j) + (Math.random() - .5) * 7); } }
  const had = new Set(S.objs.filter(o => !o.free && !DEF[o.t].lot && o.rise === undefined)); for (const s of S.sketch) if (s.t && !DEF[s.t].lot && inside01(s.p)) { const X = toMap(s.p[0]), Z = toMap(s.p[1]); if ([...had].some(o => o.t === s.t && Math.hypot(o.x - X, o.z - Z) < 16)) continue; const m = DEF[s.t].cat === 'natur' ? 3 : 1; for (let n = 0; n < m; n++) putNear(s.t, X + (n ? (Math.random() - .5) * 16 : 0), Z + (n ? (Math.random() - .5) * 16 : 0)); }
  if (lost) BH.said.push(lost === 1 ? 'Ein Gebäude hat nicht mehr hingepasst.' : `${lost} Gebäude haben nicht mehr hingepasst.`); BH.said.push(BH.made.size ? 'Die Straßen und alles andere kommen aus deiner Skizze.' : S.sketch.length ? 'Auf der Skizze ist nichts Neues, das ich erkenne. Geschriebenes kann ich nicht lesen.' : 'Deine Skizze ist noch leer.');
}
// nach dem ersten „Fertig“: Stadt bauen und die Kamera davor stellen
function startFromSketch() {
  if (!S.sketch.length) return false; helpOrder([{ job: 'skizze', n: 0 }]); if (!BH.made.size) { toast('Auf der Skizze habe ich keine Straßen oder Häuser erkannt. Bau einfach los.'); return false; }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const see = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }; for (const o of S.objs) if (!o.free) see(o.x, o.z); for (let k = 0; k < N * N; k++) if (S.r[k]) see(toPos(k % N), toPos(Math.floor(k / N)));
  if (x1 > x0) { const f = fitView(0), d = Math.max(150, Math.min(f.dist, f.dist * (Math.max(x1 - x0, z1 - z0) + 50) / (N * T))), q = d / f.dist; Object.assign(goalV, { ...f, dist: d, x: (x0 + x1) / 2 + f.x * q, z: (z0 + z1) / 2 + f.z * q }); } // wie „Ganzes Bauland“, nur näher dran
  clampV(); toast('Deine Skizze wird zur Stadt! Bau jetzt weiter, wie du magst.'); return true;
}
