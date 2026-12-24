// Kurven: Das Spiel rechnet in Feldern, gezeichnet werden Straßen und Wege aber als weiche Bänder.
// Jedes Feld mit genau zwei Anschlüssen darf seinen Mittelpunkt verschieben, bis die Linie glatt ist.
let wavy = true; // Zeichenart: frei oder gerade
const nodeX = new Float32Array(N * N), nodeZ = new Float32Array(N * N), links = new Uint8Array(N * N), bent = new Uint8Array(N * N);
let curveDirty = true; const curveMemo = new Map();
const sameRoad = (i, j, v) => inMap(i, j) && (S.r[idx(i, j)] === v || (S.r[idx(i, j)] === 4 && v !== 2));
function armsOf(i, j) { const v = S.r[idx(i, j)], o = []; for (let d = 0; d < 4; d++) if (sameRoad(i + DX[d], j + DZ[d], v)) o.push(d); return o; }
// steht auf diesem Feld oder links und rechts davon ein Gebäude? Dann rückt die Straße nicht dorthin
const lotAt = (i, j, a, b) => [-1, 0, 1].some(n => inMap(i + a * n, j + b * n) && occ[idx(i + a * n, j + b * n)]);
function solveCurves() {
  curveDirty = false; curveMemo.clear(); links.fill(0); bent.fill(0); const list = [], ox = new Float32Array(N * N), oz = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j), v = S.r[k]; nodeX[k] = toPos(i); nodeZ[k] = toPos(j); if (!v || v === 4 || (v === 2 && S.g[k] === 4)) continue; const a = armsOf(i, j); if (a.length !== 2) continue;
    let other = false; for (let d = 0; d < 4; d++) { const x = i + DX[d], y = j + DZ[d]; if (inMap(x, y) && !a.includes(d) && (S.r[idx(x, y)] || (v === 2 && S.g[idx(x, y)] === 4))) other = true; }
    if (v === 2 && other) continue; links[k] = 1; if (!other) list.push([k, idx(i + DX[a[0]], j + DZ[a[0]]), idx(i + DX[a[1]], j + DZ[a[1]])]);
  }
  for (let n = 0; n < 4; n++) { for (const [k, a, b] of list) { ox[k] = (nodeX[a] + 2 * nodeX[k] + nodeX[b]) / 4; oz[k] = (nodeZ[a] + 2 * nodeZ[k] + nodeZ[b]) / 4; } for (const [k] of list) { const i = k % N, j = Math.floor(k / N), cx = toPos(i), cz = toPos(j); let dx = ox[k] - cx, dz = oz[k] - cz; if (lotAt(i + Math.sign(dx), j, 0, 1)) dx = 0; if (lotAt(i, j + Math.sign(dz), 1, 0)) dz = 0; const f = Math.min(1, .42 * T / (Math.hypot(dx, dz) || 1)); nodeX[k] = cx + dx * f; nodeZ[k] = cz + dz * f; } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = idx(i, j); if (!links[k]) continue; const a = armsOf(i, j), p = joint(i, j, a[0]), q = joint(i, j, a[1]); if ((a[0] + 2) % 4 !== a[1] || Math.abs(p[2] + q[2]) + Math.abs(p[3] + q[3]) > .02 || Math.abs((q[0] - p[0]) * p[3] - (q[1] - p[1]) * p[2]) > .1 || Math.abs(DX[a[0]] - p[2]) + Math.abs(DZ[a[0]] - p[3]) > .02 || Math.hypot(p[0] - toPos(i) - DX[a[0]] * 4, p[1] - toPos(j) - DZ[a[0]] * 4) > .05) bent[k] = 1; }
}
// Übergang zum Nachbarfeld: Punkt und Richtung nach außen
function joint(i, j, d) {
  const k = idx(i, j), a = i + DX[d], b = j + DZ[d], q = inMap(a, b) ? idx(a, b) : -1;
  if (q < 0 || !links[k] || !links[q]) return [toPos(i) + DX[d] * 4, toPos(j) + DZ[d] * 4, DX[d], DZ[d]];
  const x = nodeX[q] - nodeX[k], z = nodeZ[q] - nodeZ[k], l = Math.hypot(x, z) || 1; return [(nodeX[q] + nodeX[k]) / 2, (nodeZ[q] + nodeZ[k]) / 2, x / l, z / l];
}
// Mittellinie eines Felds als Punkte [x, z, Richtung x, Richtung z]
function centerLine(i, j) {
  const k = idx(i, j); let m = curveMemo.get(k); if (m) return m; const [a, b] = armsOf(i, j), p = joint(i, j, a), q = joint(i, j, b), h = Math.hypot(q[0] - p[0], q[1] - p[1]) * .37;
  const X = [p[0], p[0] - p[2] * h, q[0] - q[2] * h, q[0]], Z = [p[1], p[1] - p[3] * h, q[1] - q[3] * h, q[1]], f = (c, t) => { const u = 1 - t; return u * u * u * c[0] + 3 * u * u * t * c[1] + 3 * u * t * t * c[2] + t * t * t * c[3]; }, g = (c, t) => { const u = 1 - t; return u * u * (c[1] - c[0]) + 2 * u * t * (c[2] - c[1]) + t * t * (c[3] - c[2]); };
  m = []; for (let n = 0; n <= 10; n++) { const t = n / 10, x = g(X, t), z = g(Z, t), l = Math.hypot(x, z) || 1; m.push([f(X, t), f(Z, t), x / l, z / l]); } curveMemo.set(k, m); return m;
}
// Abstand zur nächsten gebogenen Straße (v=1) oder zum nächsten gebogenen Weg (v=2)
function curveDist(x, z, v) {
  if (curveDirty) solveCurves(); let best = 99; const ci = toTile(x), cj = toTile(z);
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { if (!inMap(i, j)) continue; const k = idx(i, j); if (!bent[k] || S.r[k] !== v) continue; const m = centerLine(i, j); for (let n = 0; n < 10; n++) { const a = m[n], b = m[n + 1], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); best = Math.min(best, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)); } }
  return best;
}
// geschwungene Brücke: Fahrbahnplatte, Pfeiler und Geländer folgen der Kurve
function bridge(G, m, P, band, c) {
  band(-4, 4, .015, c); for (const s of [-1, 1]) for (let n = 0; n < 10; n++) { const a = P(n, s * 4, -.54), b = P(n + 1, s * 4, -.54), u = P(n + 1, s * 4, .16), v = P(n, s * 4, .16); G.poly(s > 0 ? [a, b, u, v] : [b, a, v, u], c); const x = (u[0] + v[0]) / 2, z = (u[2] + v[2]) / 2, L = Math.hypot(u[0] - v[0], u[2] - v[2]), r = Math.atan2(u[0] - v[0], u[2] - v[2]); G.at(x, 0, z, r, g => { g.box(-s * .12 * -1, .95, 0, .12, .1, L + .04, IRON); if (n % 2) g.box(s * .12, .1, 0, .1, .9, .1, IRON); }); }
  for (const n of [2, 8]) for (const o of [-2.8, 2.8]) { const q = P(n, o, 0); G.cyl(q[0], -2.3, q[2], .35, 1.9, c); }
}
// zeichnet das Band; G steht dabei auf der Mitte des Felds
function drawCurve(G, i, j) {
  const m = centerLine(i, j), cx = toPos(i), cz = toPos(j), P = (n, o, y) => [m[n][0] - m[n][3] * o - cx, y, m[n][1] + m[n][2] * o - cz];
  const band = (a, b, y, c, n0 = 0, n1 = 10) => { for (let n = n0; n < n1; n++) G.poly([P(n, b, y), P(n + 1, b, y), P(n + 1, a, y), P(n, a, y)], c, 6); };
  const wall = (o, s, y, c) => { for (let n = 0; n < 10; n++) { const a = P(n, o, 0), b = P(n + 1, o, 0), u = P(n + 1, o, y), v = P(n, o, y); G.poly(s > 0 ? [a, b, u, v] : [b, a, v, u], c, 6); } };
  if (S.g[idx(i, j)] === 5) bridge(G, m, P, band, S.r[idx(i, j)] === 2 ? WOOD : '#a9a49a'); if (S.r[idx(i, j)] === 3) return; // Schienen zeichnet drawRails
  if (S.r[idx(i, j)] === 2) return band(-1.6, 1.6, .06, '#d8cbb0');
  band(-2.6, 2.6, .07, '#55585d'); for (const s of [-1, 1]) { band(Math.min(s * 2.65, s * 4), Math.max(s * 2.65, s * 4), .16, '#bdb7ab'); band(Math.min(s * 2.5, s * 2.65), Math.max(s * 2.5, s * 2.65), .17, '#dedad0'); wall(s * 4, s, .16, '#bdb7ab'); wall(s * 2.5, -s, .17, '#dedad0'); }
  band(-.07, .07, .085, '#f4f2ec', 1, 4); band(-.07, .07, .085, '#f4f2ec', 6, 9);
}
// Gehwegpunkt neben einer gebogenen Straße, möglichst nah an der gewünschten Feldecke
function curveSide(i, j, x, z, off) { const m = centerLine(i, j); let b = null, bd = 1e9; for (const n of [1, 9]) for (const s of [-1, 1]) { const px = m[n][0] - m[n][3] * off * s, pz = m[n][1] + m[n][2] * off * s, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = [px, pz]; } } return b; }
// freihändig gezogene Felderkette: folgt dem Finger, ohne doppelte Felder und Klumpen
function followCells(list, to) {
  let [i, j] = list[list.length - 1], guard = 0;
  while ((i !== to[0] || j !== to[1]) && guard++ < 200) {
    if (Math.abs(to[0] - i) >= Math.abs(to[1] - j)) i += Math.sign(to[0] - i); else j += Math.sign(to[1] - j); if (!inMap(i, j)) break;
    const from = Math.max(0, list.length - 5); let cut = -1; for (let n = from; n < list.length; n++) { const d = Math.abs(list[n][0] - i) + Math.abs(list[n][1] - j); if (d === 0) { cut = n; break; } if (d === 1) { cut = n + 1; break; } } if (cut >= 0) list.length = cut; list.push([i, j]);
  } return list;
}
