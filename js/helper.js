// Der Bau-Helfer: versteht kurze Aufträge („bau noch Straßen und fünf Häuser“) und baut sie selbst.
// Alles aus einem Auftrag ist ein einziger Rückgängig-Schritt.
const plain = s => s.toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
const HOMES = ['haus', 'reihenhaus', 'fachwerk', 'moderne', 'bungalow', 'villa', 'haus', 'reihenhaus'], TOWN = ['altbau', 'altbau', 'wohnblock', 'reihenhaus'];
const SHOPS = ['baecker', 'supermarkt', 'cafe', 'blumen', 'eis', 'buch', 'restaurant'];
let BH = null; // laufender Auftrag: { x, z, i, j, n, made, said }

// ---------- Hilfen ----------
const near = (i, j) => Math.hypot(i - BH.i, j - BH.j);
const count = (t, n = 1) => BH.made.set(t, (BH.made.get(t) || 0) + n);
function drop(t, x, z, a, p) { const o = { t, x, z, a, p: { ...randomP(t), ...p } }; if (DEF[t].lot) snapLot(o); if (blocked(o)) return null; addObj(o, true); o.wait = Math.min(6, BH.n++ * .1); count(t); return o; }
function layGround(id, cells) { let n = 0; for (const [i, j] of cells) if (setGround(id, i, j)) n++; if (n) { clearCurve(cells); count(id, n); } return n; }
const freeTile = (i, j) => inMap(i, j) && !occ[idx(i, j)] && !S.r[idx(i, j)] && S.g[idx(i, j)] !== 5;
// günstigster Weg von den Startfeldern zu einem Ziel; kreuzt Straßen und Schienen nur gerade
function findPath(from, goal, v, avoid) {
  const D = new Float32Array(N * N).fill(1e9), P = new Int32Array(N * N).fill(-1), src = new Set(from.map(([i, j]) => idx(i, j)));
  const other = v === 3 ? 1 : 3, straight = (i, j) => { const a = other === 3 ? railArms(i, j) : [0, 1, 2, 3].filter(d => roadAt(i + DX[d], j + DZ[d])); return a.length === 2 && (a[0] + 2) % 4 === a[1] ? a[0] % 2 : -1; };
  const heap = []; const add = (k, d, p) => { if (d >= D[k]) return; D[k] = d; P[k] = p; let n = heap.length; heap.push([d, k]); while (n) { const m = (n - 1) >> 1; if (heap[m][0] <= heap[n][0]) break; [heap[m], heap[n]] = [heap[n], heap[m]]; n = m; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[n][0] <= heap[c][0]) break; [heap[n], heap[c]] = [heap[c], heap[n]]; n = c; } } return t; };
  for (const k of src) add(k, 0, -1);
  while (heap.length) {
    const [d, k] = pop(); if (d > D[k]) continue; const i = k % N, j = Math.floor(k / N);
    if (goal(i, j) && !(src.has(k) && P[k] < 0 && from.length > 1 && !S.r[k])) { const out = []; for (let q = k; q >= 0; q = P[q]) out.push([q % N, Math.floor(q / N)]); return out.reverse(); }
    const at0 = S.r[k] === other && !src.has(k) ? straight(i, j) : -1;
    for (let e = 0; e < 4; e++) { if (at0 >= 0 && e % 2 === at0) continue; const a = i + DX[e], b = j + DZ[e]; if (!inMap(a, b) || a < 1 || b < 1 || a > N - 2 || b > N - 2) continue; const q = idx(a, b), r = S.r[q], end = goal(a, b); if (occ[q] || (avoid && avoid.has(q) && !end)) continue; let c = 1;
      if (r === other) { const s = straight(a, b); if (s < 0 || s === e % 2) continue; c = 2; } else if (r === 4) { if (!end) continue; } else if (r === 2) c = 3; else if (r === v) c = .3; else if (S.g[q] === 5) c = 5; else if (S.g[q] === 3 || S.g[q] === 4) c = 4;
      if (r === 0 && !end) for (let n = 0; n < 4; n++) if (inMap(a + DX[n], b + DZ[n]) && S.r[idx(a + DX[n], b + DZ[n])] === (v === 3 ? 3 : 1)) c += .7; if (P[k] >= 0) { const pe = k - P[k]; if (pe !== q - k) c += .25; } add(q, d + c, k); }
  } return null;
}
const roadTiles = () => { const o = []; for (let k = 0; k < N * N; k++) if (S.r[k] === 1 || S.r[k] === 4) o.push([k % N, Math.floor(k / N)]); return o; };

// ---------- Straßen ----------
function linkBuildings(max = 12, paths) { // Gebäude ohne Straße anschließen
  let n = 0; for (const o of S.objs.filter(o => DEF[o.t].lot && o.t !== 'bahnsteig').sort((a, b) => near(toTile(a.x), toTile(a.z)) - near(toTile(b.x), toTile(b.z)))) {
    if (n >= max) break; if (paths && connected(o)) continue; const ring = [], own = tilesOf(o); let has = false; for (const [i, j] of own) for (let d = 0; d < 4; d++) { const a = i + DX[d], b = j + DZ[d]; if (roadAt(a, b)) has = true; if (freeTile(a, b)) ring.push([a, b]); } if (has || !ring.length) continue;
    if (!roadTiles().length) block(); const p = findPath(ring, roadAt, 1); if (p && layGround('strasse', p)) n++; } return n;
}
function joinRoads(max = 1e9) { // getrennte Straßennetze verbinden
  let n = 0; for (let t = 0; t < 4; t++) { const all = roadTiles(); if (all.length < 2) break; const id = new Map(), sets = []; for (const [i, j] of all) { if (id.has(idx(i, j))) continue; const s = [], q = [[i, j]]; id.set(idx(i, j), sets.length); while (q.length) { const [a, b] = q.pop(); s.push([a, b]); for (let d = 0; d < 4; d++) { const x = a + DX[d], y = b + DZ[d]; if (roadAt(x, y) && !id.has(idx(x, y))) { id.set(idx(x, y), sets.length); q.push([x, y]); } } } sets.push(s); }
    if (sets.length < 2) break; sets.sort((a, b) => b.length - a.length); const big = new Set(sets[0].map(([i, j]) => idx(i, j))), go = i => big.has(idx(...i)); let p = null; for (const s of sets.slice(1)) { p = findPath(s, (i, j) => go([i, j]), 1); if (p && p.length <= max) break; p = null; } if (!p || !layGround('strasse', p)) break; n++; } return n;
}
function block() { // neuer Straßenblock, möglichst an vorhandene Straßen angelehnt
  const any = roadTiles().length > 0; let best = null, bs = 1e9;
  for (const [w, h] of [[10, 7], [7, 10], [9, 8], [8, 6], [6, 8], [6, 6]]) for (let j0 = 2; j0 + h < N - 2; j0++) for (let i0 = 2; i0 + w < N - 2; i0++) {
    let s = near(i0 + w / 2, j0 + h / 2) + Math.random() * 1.5 - w * h * .06, bad = false, fresh = 0, old = 0;
    if (s > bs + 14) continue; const see = (i, j) => { const k = idx(i, j), r = S.r[k]; if (r === 1 || r === 4) { old++; return; } if (r || occ[k] || S.g[k] === 5 || S.g[k] === 3 || S.g[k] === 4) { bad = true; return; } fresh++; for (let d = 0; d < 4; d++) { const a = i + DX[d], b = j + DZ[d], edge = (a === i0 || a === i0 + w || b === j0 || b === j0 + h) && a >= i0 && a <= i0 + w && b >= j0 && b <= j0 + h; if (!edge && inMap(a, b) && S.r[idx(a, b)]) s += 3; } };
    for (let i = i0; i <= i0 + w && !bad; i++) { see(i, j0); if (!bad) see(i, j0 + h); } for (let j = j0 + 1; j < j0 + h && !bad; j++) { see(i0, j); if (!bad) see(i0 + w, j); } if (bad || fresh < 8) continue;
    let full = 0; for (let j = j0 + 1; j < j0 + h; j++) for (let i = i0 + 1; i < i0 + w; i++) { const k = idx(i, j); if (S.r[k]) full += 5; else if (occ[k] || S.g[k] === 5) full++; } if (full > (w - 1) * (h - 1) * .35) continue; s += full * .6 + (any ? old >= 2 ? -Math.min(old, 8) * .5 : 9 : 0); if (s < bs) { bs = s; best = [i0, j0, w, h, old]; }
  }
  if (!best) return false; const [i0, j0, w, h, old] = best, c = []; for (let i = i0; i <= i0 + w; i++) c.push([i, j0]); for (let j = j0 + 1; j <= j0 + h; j++) c.push([i0 + w, j]); for (let i = i0 + w - 1; i >= i0; i--) c.push([i, j0 + h]); for (let j = j0 + h - 1; j > j0; j--) c.push([i0, j]);
  let way = null; if (any && !old) way = findPath(c, (i, j) => roadAt(i, j), 1); layGround('strasse', c); if (way) layGround('strasse', way); return true;
}
function doRoads(n) {
  const a = linkBuildings(), b = joinRoads(); if (a) BH.said.push(`${a === 1 ? 'Ein Gebäude hat' : a + ' Gebäude haben'} jetzt eine Straße.`); if (b) BH.said.push('Getrennte Straßen sind jetzt verbunden.');
  const m = n || (a + b ? 0 : 1); let c = 0; for (let k = 0; k < Math.min(m, 6); k++) if (block()) c++; if (c) BH.said.push(c === 1 ? 'Es gibt einen neuen Straßenblock mit Platz für Häuser.' : `Es gibt ${c} neue Straßenblöcke.`); if (!a && !b && !c) BH.said.push('Für neue Straßen ist hier kein Platz mehr. Schieb die Karte woanders hin und frag mich nochmal.');
}

// ---------- Gebäude ----------
function findSpot(t, v = 1) { // freier Platz mit der Vorderseite zur Straße (v=1) oder zu Schienen (v=3)
  let best = null, bs = 1e9; const ok = v === 3 ? (i, j) => inMap(i, j) && S.r[idx(i, j)] === 3 : (i, j) => roadAt(i, j);
  for (let r = 0; r < 4; r++) { const a = r * Math.PI / 2, dx = Math.round(Math.sin(a)), dz = Math.round(Math.cos(a)), o = { t, a, x: 0, z: 0, p: {} }, [w, d] = lotOf(o);
    for (let j = 1; j + d < N; j++) for (let i = 1; i + w < N; i++) { const s = near(i + w / 2, j + d / 2) + Math.random() * 2.5; if (s > bs) continue; let f = 0; const m = dx ? d : w; for (let q = 0; q < m; q++) if (dx ? ok(dx > 0 ? i + w : i - 1, j + q) : ok(i + q, dz > 0 ? j + d : j - 1)) f++; if (f < (v === 3 ? m : Math.ceil(m / 2))) continue;
      let bad = false; for (let y = j; y < j + d && !bad; y++) for (let x = i; x < i + w; x++) { const k = idx(x, y); if (occ[k] || S.r[k] || S.g[k] > 2) { bad = true; break; } } if (bad) continue; bs = s; best = { x: (i + w / 2) * T - HALF, z: (j + d / 2) * T - HALF, a }; } }
  return best;
}
function build(t, n = 1) { let c = 0; for (let k = 0; k < n; k++) { let s = findSpot(t); for (let q = 0; q < 2 && !s; q++) { if (!block()) break; s = findSpot(t); } if (!s || !drop(t, s.x, s.z, s.a)) { BH.full = true; break; } c++; } return c; }
const doHomes = n => { for (let k = 0; k < n; k++) if (!build(pick(S.objs.length && stats.cap > 160 && Math.random() < .35 ? TOWN : HOMES))) break; };
const have = t => S.objs.filter(o => o.t === t).length;
const doShops = n => { for (let k = 0; k < n; k++) { const t = SHOPS.slice().sort((a, b) => have(a) - have(b))[0]; if (!build(t)) break; } };
function doNeeds(max = 4) { // baut, was den Leuten am meisten fehlt
  let c = 0; const lack = []; for (let k = 0; k < max; k++) { calcStats(); const l = stats.low; if (!l) break; const big = stats.pop > 250, t = { gruen: 'park', laden: big ? 'supermarkt' : have('baecker') ? 'supermarkt' : 'baecker', bildung: stats.pop > 120 ? 'schule' : 'kita', gesund: big ? 'krankenhaus' : 'arzt', sicher: have('feuerwehr') ? 'polizei' : 'feuerwehr', spass: ['spielplatz', 'freibad', 'karussell', 'fussball'].sort((a, b) => have(a) - have(b))[0], arbeit: big ? 'buero' : have('restaurant') ? 'gewaechs' : 'restaurant' }[l]; if (!build(t)) break; if (!lack.includes(NEEDS[l])) lack.push(NEEDS[l]); c++; } calcStats(); if (c) BH.said.push(`Das hat den Leuten gefehlt: ${lack.join(', ')}.`); return c;
}

// ---------- Grün, Laternen, Bus und Bahn ----------
const crowded = (x, z, r) => S.objs.some(o => !DEF[o.t].lot && Math.abs(o.x - x) < r && Math.abs(o.z - z) < r);
function scatter(kinds, n, R, gap = 2.6) { let c = 0; for (let q = 0; q < n * 40 + 1500 && c < n; q++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * (R + q * .02), x = BH.x + Math.cos(a) * r, z = BH.z + Math.sin(a) * r, i = toTile(x), j = toTile(z), t = pick(kinds); if (!inMap(i, j)) continue; const k = idx(i, j), wet = DEF[t].water === 1; if (occ[k] || S.r[k] || (wet ? S.g[k] !== 5 : S.g[k] > 1) || curveDist(x, z, 1) < 4.8 || curveDist(x, z, 3) < 2.6 || curveDist(x, z, 2) < 2.2 || crowded(x, z, gap)) continue; if (drop(t, x, z, Math.random() * 6.28)) c++; } if (!c) BH.full = true; return c; }
const doTrees = n => { scatter(['baum', 'baum', 'birke', 'kirsche', 'eiche', 'busch'], n, 70); scatter(['beet', 'sonnenblume'], Math.ceil(n / 5), 60); };
const doWood = n => scatter(['tanne', 'tanne', 'baum', 'birke', 'eiche', 'pilze'], n, 26, 1.9);
// Stelle am Gehweg eines Felds: [x, z, Blick zur Straße]; s wählt die Seite
function kerb(i, j, s, off) { if (curveDirty) solveCurves(); const k = idx(i, j); let x = toPos(i), z = toPos(j), tx, tz; const a = arms(i, j); if (a.length !== 2) return null; if (bent[k]) { const m = centerLine(i, j)[5];[x, z, tx, tz] = m; } else { if ((a[0] + 2) % 4 !== a[1]) return null; tx = Math.abs(DX[a[0]]); tz = Math.abs(DZ[a[0]]); } const nx = -tz * s, nz = tx * s; return [x + nx * off, z + nz * off, Math.atan2(-nx, -nz)]; }
const byNear = () => roadTiles().filter(([i, j]) => S.r[idx(i, j)] === 1 && S.g[idx(i, j)] !== 5).sort((a, b) => near(...a) - near(...b));
function doLamps(n) { let c = 0; const L = S.objs.filter(o => DEF[o.t].lamp && !DEF[o.t].lot); for (const [i, j] of byNear()) { if (c >= n) break; const q = kerb(i, j, (i + j) % 2 ? 1 : -1, 3.3); if (!q || L.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 17)) continue; const o = drop('laterne', q[0], q[1], q[2]); if (o) { L.push(o); c++; } } if (!c) BH.said.push('Hier stehen schon überall Laternen.'); }
function doBus(n) {
  if (roadTiles().length < 8) block(); let c = 0; const B = S.objs.filter(o => o.t === 'haltestelle'); for (const [i, j] of byNear()) { if (c >= n) break; for (const s of [1, -1]) { const q = kerb(i, j, s, 5.1); if (!q || B.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 58)) continue; const u = Math.cos(q[2]), v = -Math.sin(q[2]); if ([-2.4, 0, 2.6].some(e => { const a = toTile(q[0] + u * e), b = toTile(q[1] + v * e); return !inMap(a, b) || occ[idx(a, b)] || S.g[idx(a, b)] === 5 || (S.r[idx(a, b)] && !(a === i && b === j)); })) continue; for (const o of S.objs.slice()) if (!DEF[o.t].lot && Math.hypot(o.x - q[0], o.z - q[1]) < 2.8) removeObj(o); const o = drop('haltestelle', q[0], q[1], q[2]); if (o) { B.push(o); c++; break; } } }
  BH.said.push(c ? 'Der Bus hält dort und nimmt dich auch mit.' : 'Hier gibt es schon genug Haltestellen.');
}
function platforms(n) { let c = 0; const P = S.objs.filter(o => o.t === 'bahnsteig' || o.t === 'bahnhof').map(o => [o.x, o.z]); const keep = [BH.i, BH.j]; for (let q = 0; q < n; q++) { let best = null, bd = 40; for (let k = 0; k < N * N; k++) if (S.r[k] === 3 && S.g[k] !== 5) { const x = toPos(k % N), z = toPos(Math.floor(k / N)), d = P.length ? Math.min(...P.map(p => Math.hypot(p[0] - x, p[1] - z))) : 200 - Math.hypot(x - BH.x, z - BH.z); if (d > bd) { bd = d; best = [k % N, Math.floor(k / N)]; } } if (!best) break;[BH.i, BH.j] = best; const s = findSpot('bahnsteig', 3), o = s && drop('bahnsteig', s.x, s.z, s.a); if (!o) break; P.push([o.x, o.z]); c++; } [BH.i, BH.j] = keep; return c; }
function doRail() {
  let has = 0; for (let k = 0; k < N * N; k++) if (S.r[k] > 2) has++; if (has > 5) { const c = platforms(2); return BH.said.push(c ? 'Schienen gab es schon, jetzt halten die Züge öfter.' : 'Es fahren schon Züge, und Bahnsteige gibt es genug.'); }
  let x0 = 99, x1 = -1, z0 = 99, z1 = -1; const see = (i, j) => { x0 = Math.min(x0, i); x1 = Math.max(x1, i); z0 = Math.min(z0, j); z1 = Math.max(z1, j); }; for (const o of S.objs) if (DEF[o.t].lot) for (const [i, j] of tilesOf(o)) see(i, j); for (const [i, j] of roadTiles()) see(i, j);
  if (x1 < 0) { x0 = BH.i - 8; x1 = BH.i + 8; z0 = BH.j - 6; z1 = BH.j + 6; } for (const m of [4, 3, 2, 1, -2, -5, -9]) { const c = v => Math.max(2, Math.min(N - 3, v)), a = c(x0 - m), b = c(x1 + m), d = c(z0 - m), e = c(z1 + m); if (b - a < 6 || e - d < 6) continue;
    const fit = ([i, j]) => { let q = null, bd = 9; for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) if (inMap(i + x, j + y) && i + x > 0 && j + y > 0 && i + x < N - 1 && j + y < N - 1 && freeTile(i + x, j + y) && Math.abs(x) + Math.abs(y) < bd) { bd = Math.abs(x) + Math.abs(y); q = [i + x, j + y]; } return q; }, C = [[a, d], [b, d], [b, e], [a, e]].map(fit); if (C.some(q => !q)) continue;
    const used = new Set(), all = []; let ok = true; for (let n = 0; n < 4 && ok; n++) { const to = C[(n + 1) % 4], p = findPath([C[n]], (i, j) => i === to[0] && j === to[1], 3, used); if (!p) { ok = false; break; } p.forEach(q => used.add(idx(...q))); all.push(...p); } if (!ok) continue;
    layGround('schiene', all); const st = platforms(3); BH.said.push(`Die Bahn fährt jetzt im Kreis um die Stadt${st ? ' und hält an ' + (st === 1 ? 'einem Bahnsteig' : st + ' Bahnsteigen') : ''}.`); return; }
  BH.said.push('Für eine Bahnstrecke finde ich keinen freien Weg. Zeichne sie am besten selbst.');
}
function doAll() { linkBuildings(); joinRoads(); if (roadTiles().length < 12) block(); doHomes(10); calcStats(); doShops(2); doNeeds(3); if (!have('haltestelle')) doBus(3); doLamps(14); doTrees(16); }

// ---------- Verstehen ----------
const JOBS = {
  strasse: ['Straßen', n => doRoads(n), /^(auto|haupt|neben)?strasse(?!nla)|^autobahn|^kreuzung/], haeuser: ['Häuser', n => doHomes(n || 6), /^hauser|^haus|^wohnung|^wohnhaus|^wohnhauser|^zuhause|^einwohner|^leute$/], laeden: ['Läden', n => doShops(n || 3), /^laden|^geschaft|^shop|^einkauf/], gruen: ['Bäume', n => doTrees(n || 20), /^baum|^grun|^natur|^blumen$|^pflanze|^schoner|^hubsch/], wald: ['', n => doWood(n > 6 ? n : 45), /^wald|^walder/], licht: ['Laternen', n => doLamps(n || 16), /^laterne|^licht|^lampe|^strassenlaterne|^strassenlampe|^beleucht/], bus: ['Buslinie', n => doBus(n || 4), /^busse?$|^buslinie|^bushaltestelle|^haltestelle|^busstation/], bahn: ['Bahnstrecke', () => doRail(), /^bahn$|^bahnstrecke|^bahnlinie|^eisenbahn|^zug$|^zuge|^s$|^sbahn|^schiene|^gleis/],
  fehlt: ['Was fehlt?', n => { if (!doNeeds(n || 3)) BH.said.push(stats.pop ? 'Den Leuten fehlt gerade nichts.' : 'Noch wohnt hier niemand. Sag mir zum Beispiel: Bau ein paar Häuser.'); }, /^fehl|^wunsch|^wunsche|^brauch|^arbeit$|^arbeitsplatz|^jobs?$/], skizze: ['Aus der Skizze', () => buildSketch(), /^skizze|^zeichnung|^gezeichnet|^gemalt|^plan$/], alles: ['Mach alles', () => doAll(), /^alles|^stadt$|^uberrasch|^weiter$|^irgendwas|^irgendetwas/]
};
const ALIAS = { backer: 'baecker', eiscafe: 'eis', eisladen: 'eis', museen: 'museum', arzt: 'arzt', arzte: 'arzt', wolkenkratzer: 'hochhaus', buro: 'buero', buros: 'buero', hof: 'bauernhof', bibliotheken: 'bibliothek', fussballfeld: 'fussball', schwimmbad: 'freibad', kita: 'kita', park: 'park', parks: 'park', windmuhle: 'windrad', kuhe: 'kuh', kindergarten: 'kita', einfamilienhauser: 'haus', bahnhof: 'bahnhof', bahnhofe: 'bahnhof', boot: 'boot', boote: 'boot', schiff: 'segelboot', baustelle: null };
const NUM = { ein: 1, eine: 1, einen: 1, einem: 1, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12, zwanzig: 20, dreissig: 30, funfzig: 50, hundert: 100, paar: 4, einige: 4, viele: 12, mehrere: 4 };
let NAMES = null;
function understand(text) { // → [{ job | t, n }]
  NAMES ||= ORDER.filter(t => !DEF[t].ground && t !== 'haltestelle' && t !== 'laterne' && t !== 'bus').map(t => [plain(DEF[t].name).split(' ')[0], t]).filter(q => q[0].length > 2 && !['grosse', 'alte', 'schild', 'modernes', 'e-ladesaule'].includes(q[0])).concat(Object.entries(ALIAS), [['moderne', 'moderne'], ['eiche', 'eiche'], ['schild', 'schild']]).sort((a, b) => b[0].length - a[0].length);
  const w = plain(text).replace(/s-?\s?bahn(en)?\b/g, 'sbahn').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean), out = [], put = q => { const o = out.find(e => e.job === q.job && e.t === q.t); if (!o) out.push(q); else if (!o.n) o.n = q.n; };
  w.forEach((s, k) => {
    let n = 0, no = false; for (let q = k - 1; q >= Math.max(0, k - 3); q--) { if (['und', 'oder', 'aber', 'sondern', 'dann'].includes(w[q])) break; if (/^kein|^ohne$/.test(w[q])) no = true; if (!n) n = +w[q] || NUM[w[q]] || 0; } if (no) return; n = Math.min(100, Math.floor(Math.max(0, n)));
    const hit = NAMES.find(([a]) => { const hs = a.replace(/haus$/, 'hauser'); return s === a || (s.startsWith(a) && s.length - a.length <= 2) || s === hs || s === hs + 'n' || s === a.replace(/baum$/, 'baume') || s === a.replace(/platz$/, 'platze'); });
    if (hit && hit[1] && s !== 'haus' && s !== 'hauser') return put({ t: hit[1], n }); for (const j in JOBS) if (JOBS[j][2].test(s)) return put({ job: j, n: j === 'alles' ? 0 : n });
  });
  return out.length > 1 ? out.filter(q => q.job !== 'alles' && (q.job !== 'fehlt' || q.n)) : out;
}
function single(t, n) { // ein bestimmtes Ding aus dem Katalog
  const d = DEF[t]; if (t === 'bahnsteig') { if (!platforms(n || 1)) BH.said.push('Für einen Bahnsteig brauche ich gerade Schienen mit freiem Platz daneben.'); return; } if (d.lot) return build(t, Math.min(n || 1, 30)); scatter([t], Math.min(n || (d.cat === 'natur' ? 8 : 1), 60), d.water === 1 ? 160 : 34);
}
function report() {
  const m = [...BH.made].map(([t, n]) => DEF[t].ground ? null : [t, n]).filter(Boolean).sort((a, b) => b[1] - a[1]), g = [...BH.made].filter(([t]) => t === 'strasse' || t === 'schiene'); let s = '';
  if (m.length) { const L = m.slice(0, 6).map(([t, n]) => `${n}× ${DEF[t].name}`); s = 'Neu gebaut: ' + L.join(', ') + (m.length > 6 ? ' und noch mehr' : '') + '.'; } if (g.length && !BH.said.some(q => /Straße|Bahn/.test(q))) s += (s ? ' ' : '') + 'Dafür habe ich auch neue Straßen gebaut.';
  s = [s, ...BH.said].filter(Boolean).join(' '); if (BH.full) s += (s ? ' ' : '') + (m.length ? 'Für mehr war hier kein Platz.' : 'Hier ist kein Platz mehr. Schieb die Karte woanders hin und frag mich nochmal.'); return s || 'Hier gab es nichts mehr zu tun.';
}
function helpOrder(jobs) {
  if (phase !== 'play') return ''; setTool(null); select(null); calcStats(); beginEdit(); BH = { x: Math.max(-HALF + 30, Math.min(HALF - 30, view.x)), z: Math.max(-HALF + 30, Math.min(HALF - 30, view.z)), n: 0, made: new Map(), said: [], full: false }; BH.i = toTile(BH.x); BH.j = toTile(BH.z);
  jobs.sort((a, b) => (b.job === 'strasse') - (a.job === 'strasse')); for (const q of jobs) q.job ? JOBS[q.job][1](q.n) : single(q.t, q.n);
  const s = report(); if (BH.made.size) { changed(); netDirty = true; snd(520, .15); } else pending = null; calcStats(); topDraw(); return s;
}
function helpAsk(text) {
  const p = plain(text); if (!p.trim()) return 'Schreib oder sprich, was ich bauen soll.'; if (/ruckgangig|mach das weg|zuruck/.test(p)) { if (!past.length) return 'Es gibt nichts zurückzunehmen.'; undo(); return 'Der letzte Schritt ist wieder weg.'; } if (/abreiss|abriss|losch|entfern|kaputt/.test(p)) return 'Abreißen mache ich nicht, sonst ist aus Versehen etwas Schönes weg. Nimm dafür unten „Abreißen“.';
  const j = understand(text); return j.length ? helpOrder(j) : 'Das habe ich nicht verstanden. Sag zum Beispiel: „Bau noch Straßen“, „fünf Häuser und eine Schule“ oder „Was fehlt?“';
}

// ---------- Fenster ----------
let helpOpen = false, helpSaid = 'Was soll ich bauen? Ich baue dort, wo du gerade hinschaust.';
function helpDraw() { $('helper').hidden = !helpOpen; $('helfen').setAttribute('aria-expanded', helpOpen); $('helfen').classList.toggle('on', helpOpen); $('helpsaid').textContent = helpSaid; }
function helpToggle(v = !helpOpen) { helpOpen = v; if (v) { closePops(); showPeople = false; $('people').hidden = true; $('plate').setAttribute('aria-expanded', false); } helpDraw(); }
$('helpjobs').innerHTML = Object.entries(JOBS).filter(q => q[1][0]).map(([k, q]) => `<button type="button" data-j="${k}">${q[0]}</button>`).join('');
$('helfen').onclick = () => helpToggle(); $('helpclose').onclick = () => helpToggle(false);
$('helpjobs').onclick = e => { const j = e.target.dataset.j; if (j) { helpSaid = helpOrder([{ job: j, n: 0 }]); helpDraw(); } };
$('helper').onsubmit = e => { e.preventDefault(); helpSaid = helpAsk($('helptext').value); $('helptext').value = ''; helpDraw(); };
