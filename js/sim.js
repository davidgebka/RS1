// Leben in der Stadt: Verkehr, Bewohner, Einzug, Geld, Himmel und Wetter
const NEEDS = { gruen: 'Grün & Natur', laden: 'Einkaufen', bildung: 'Schule & Kita', gesund: 'Gesundheit', sicher: 'Sicherheit', spass: 'Freizeit', arbeit: 'Arbeit' };
const WISH = { gruen: ['Mehr Bäume und Blumen wären schön.', 'Ich hätte gern einen Park um die Ecke.'], laden: ['Wo kann ich hier einkaufen?', 'Eine Bäckerei wäre toll!'], bildung: ['Die Kinder brauchen eine Schule.', 'Gibt es hier einen Kindergarten?'], gesund: ['Hoffentlich werde ich nicht krank, es gibt zu wenig Ärzte.', 'Wir brauchen eine Arztpraxis.'], sicher: ['Eine Feuerwehr würde mich beruhigen.', 'Gibt es hier eine Polizei?'], spass: ['Hier ist abends nichts los.', 'Ein Spielplatz oder Freibad wäre super!'], arbeit: ['Ich suche noch eine Arbeit.', 'Mehr Läden und Büros, dann hätte ich einen Job.'] };
const HAPPY = ['Hier wohne ich richtig gern.', 'Was für ein schöner Tag!', 'Ich gehe nur kurz spazieren.', 'Schönes Haus da drüben!', 'Heute Abend gibt es Nudeln.', 'Hast du die Blumen gesehen?', 'Ich bin mit Freunden verabredet.'];
const FIRST = ['Mina', 'Jonas', 'Aylin', 'Paul', 'Sofia', 'Emre', 'Lea', 'Finn', 'Olga', 'Karim', 'Greta', 'Luca', 'Nele', 'Tariq', 'Ida', 'Ben', 'Marta', 'Hugo', 'Zoe', 'Oskar', 'Amira', 'Theo', 'Frieda', 'Milan'], LAST = ['Yilmaz', 'Schneider', 'Nowak', 'Berger', 'Haddad', 'Lindner', 'Kowalski', 'Vogel', 'Rossi', 'Becker', 'Nguyen', 'Winter', 'Petrov', 'Sommer', 'Krause', 'Santos'];
const stats = { pop: 0, cap: 0, jobs: 0, happy: 60, need: {}, low: 'laden', income: 0, homes: 0 };
let onMoveIn = () => {};
function connected(o) { const s = new Set(tilesOf(o).map(([i, j]) => idx(i, j))); for (const k of s) { const i = k % N, j = Math.floor(k / N); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) <= 2 && inMap(i + a, j + b) && S.r[idx(i + a, j + b)] && S.r[idx(i + a, j + b)] !== 3) return true; } return false; }
function calcStats() {
  let pop = 0, cap = 0, jobs = 0, homes = 0, extra = 0; const sup = { gruen: 0, laden: 0, bildung: 0, gesund: 0, sicher: 0, spass: 0 };
  for (const o of S.objs) { const d = DEF[o.t]; if (d.pop) { cap += popOf(o); pop += o.n || 0; homes++; } if (d.jobs) jobs += jobsOf(o); if (d.need) for (const k in d.need) sup[k] += d.need[k]; if (d.income) extra += d.income; }
  for (let k = 0; k < N * N; k++) if (S.g[k] === 1) sup.gruen += 2;
  stats.pop = pop; stats.cap = cap; stats.jobs = jobs; stats.homes = homes;
  const dem = { gruen: 1.2, laden: .8, bildung: .35, gesund: .7, sicher: .6, spass: .6 }, w = { gruen: 18, laden: 20, bildung: 14, gesund: 14, sicher: 12, spass: 14, arbeit: 8 };
  const P = Math.max(12, pop); let sum = 0, tot = 0; stats.low = null; let lo = .9;
  for (const k in w) { const ease = k === 'gesund' || k === 'sicher' || k === 'bildung' ? Math.max(0, P - 40) : P, v = k === 'arbeit' ? Math.min(1, jobs / Math.max(1, P * .45)) : Math.min(1, sup[k] / Math.max(.01, ease * dem[k])); stats.need[k] = v; sum += v * w[k]; tot += w[k]; if (v < lo) { lo = v; stats.low = k; } }
  stats.happy = Math.round(25 + 75 * sum / tot); stats.income = Math.round(pop * 55 * (.6 + stats.happy / 200) + Math.min(jobs, pop * .5) * 45 + extra);
}
let tStat = 0, tMove = 0;
function economy(dt) {
  S.sec += dt; tStat -= dt; if (tStat <= 0) { calcStats(); tStat = 1; } S.earned += stats.income * dt / 10;
  tMove -= dt; if (tMove > 0) return; tMove = .7;
  if (stats.happy < 38 && stats.pop > 30) { const h = S.objs.filter(o => o.n > 0); if (h.length && Math.random() < .5) { const o = pick(h); o.n--; } return; }
  const free = S.objs.filter(o => DEF[o.t].pop && o.rise === undefined && (o.n || 0) < popOf(o) * (.45 + stats.happy / 160) && connected(o)); if (!free.length) return;
  for (let q = 0, m = Math.max(1, Math.ceil(free.length / 14)); q < m; q++) { const o = pick(free), n = Math.min(popOf(o) - (o.n || 0), 1 + Math.floor(Math.random() * 4), popOf(o) > 60 ? 9 : 4); if (n < 1) continue; o.n = (o.n || 0) + n; stats.pop += n; if (q === 0) onMoveIn(o, n); }
  vans = Math.min(3, vans + .25);
}
// ---------- Verkehr ----------
let vans = 0, roads = [], walks = [], signals = new Set(); const busStops = new Set();
function buildNet() { roads = []; walks = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (roadAt(i, j)) roads.push([i, j]); if (walkAt(i, j)) walks.push([i, j]); } netDirty = false; buildRails();
  busStops.clear(); for (const o of S.objs) if (o.t === 'haltestelle') { let best = -1, bd = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const i = toTile(o.x) + a, j = toTile(o.z) + b, d = Math.hypot(toPos(i) - o.x, toPos(j) - o.z); if (roadAt(i, j) && arms(i, j).length < 3 && d < bd) { bd = d; best = idx(i, j); } } if (best >= 0) busStops.add(best); }
  signals.clear(); for (const o of S.objs) if (o.t === 'ampel') { let best, bd = 11; const i = toTile(o.x), j = toTile(o.z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (arms(i + a, j + b).length > 2) { const d = Math.hypot(toPos(i + a) - o.x, toPos(j + b) - o.z); if (d < bd) { bd = d; best = idx(i + a, j + b); } } if (best !== undefined) signals.add(best); } }
const arms = (i, j) => roadAt(i, j) ? [0, 1, 2, 3].filter(d => roadAt(i + DX[d], j + DZ[d])) : [];
const CARV = COLS.filter(c => c !== '#e58fb0').map(c => ['auto', c]).concat([['van', '#f4f2ec'], ['van', '#f7c600'], ['bus', '#c8322d'], ['umzug', '#e58a1f']]);
const carMesh = CARV.map(([k, c]) => { const G = new Geo(); B.car(G, c, k); const m = new THREE.InstancedMesh(G.build(), MAT, 90); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; });
const BUS = CARV.length - 2, cars = [], LANE = 1.25;
function route(c) { if (curveDirty) solveCurves(); const o = arms(c.i, c.j), back = (c.h + 2) % 4, f = o.filter(d => d !== back); c.e = f.length ? (f.includes(c.h) && Math.random() < .5 ? c.h : pick(f)) : back;
  const A = joint(c.i, c.j, back), E = joint(c.i, c.j, c.e), hx = -A[2], hz = -A[3], ex = E[2], ez = E[3];
  c.p0 = [A[0] - hz * LANE, A[1] + hx * LANE]; c.p3 = [E[0] - ez * LANE, E[1] + ex * LANE];
  const k = c.e === back ? 6 : Math.hypot(c.p3[0] - c.p0[0], c.p3[1] - c.p0[1]) * (c.e === c.h ? .34 : .4); c.p1 = [c.p0[0] + hx * k, c.p0[1] + hz * k]; c.p2 = [c.p3[0] - ex * k, c.p3[1] - ez * k];
  let L = 0, q = c.p0; for (let s = 1; s <= 6; s++) { const w = bez(c, s / 6); L += Math.hypot(w[0] - q[0], w[1] - q[1]); q = w; } c.L = L; }
const bez = (c, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; return [a * c.p0[0] + b * c.p1[0] + d * c.p2[0] + e * c.p3[0], a * c.p0[1] + b * c.p1[1] + d * c.p2[1] + e * c.p3[1]]; };
function spawnCar(kind) { const [i, j] = pick(roads), a = arms(i, j); if (!a.length || a.length > 2) return; const h = (pick(a) + 2) % 4; const v = kind ? kind : vans >= 1 ? (vans--, CARV.length - 1) : Math.random() < .06 ? CARV.length - 2 : Math.floor(Math.random() * (CARV.length - 2)), c = { i, j, h, v, t: Math.random() * .8, sp: 0, max: 7 + Math.random() * 3.5, stuck: 0, len: CARV[v][0] === 'bus' ? 11 : CARV[v][0] === 'umzug' ? 7.5 : 5 }; route(c); [c.x, c.z] = bez(c, c.t); if (cars.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 9)) return; cars.push(c); }
function traffic(dt, time) {
  const want = roads.length < 4 ? 0 : Math.min(80, Math.floor(roads.length / 5), 2 + Math.ceil(stats.pop / 9)); if (cars.length < want || (vans >= 1 && roads.length > 8 && cars.length < 85)) spawnCar(); if (cars.length > want + 6) cars.pop(); if (busStops.size && roads.length > 5 && cars.filter(c => c.v === BUS).length < Math.min(5, 1 + Math.floor(busStops.size / 3))) spawnCar(BUS);
  const all = allCars(), ph = time % 16, green = h => h % 2 === 0 ? ph < 7 : ph >= 8 && ph < 15;
  for (let n = cars.length - 1; n >= 0; n--) {
    const c = cars[n]; if (!roadAt(c.i, c.j)) { cars.splice(n, 1); continue; }
    let v = c.e === c.h ? c.max : Math.min(c.max, 4.2); const fx = Math.sin(c.ang || 0), fz = Math.cos(c.ang || 0);
    for (const q of all) if (q !== c) { const dx = q.x - c.x, dz = q.z - c.z, f = dx * fx + dz * fz; if (f > 0 && f < 16 && Math.abs(dx * fz - dz * fx) < 1.3 && Math.cos((q.ang || 0) - (c.ang || 0)) > .2) { const gap = f - (c.len + q.len) / 2; if (gap < 5) v = Math.min(v, Math.max(0, gap - 1) * 1.6); } }
    const left = (1 - c.t) * c.L - c.len / 2, ni = c.i + DX[c.e], nj = c.j + DZ[c.e];
    if (c.v === BUS) { const k = idx(c.i, c.j); if (c.at !== k) c.at = -1; if (busStops.has(k) && c.at !== k && c.t > .4) { c.at = k; c.hold = 4; } if (c.hold > 0) { c.hold -= dt; v = 0; c.stuck = 0; } } // Haltestelle
    if (left < 6 && inMap(ni, nj) && S.r[idx(ni, nj)] === 4 && S.r[idx(c.i, c.j)] !== 4 && trainNear(ni, nj)) { v = Math.min(v, Math.max(0, left - .6) * 1.6); c.stuck = 0; } // Bahnübergang
    if (left < 5 && left > -1 && arms(ni, nj).length > 2 && c.stuck < 9) { const sig = signals.has(idx(ni, nj)); if (sig ? !green(c.e) : all.some(q => q !== c && q.i === ni && q.j === nj && q.h % 2 !== c.e % 2)) v = Math.min(v, Math.max(0, left - .5) * 1.6); }
    c.sp += Math.max(-14 * dt, Math.min(4 * dt, v - c.sp)); if (c.sp < 0) c.sp = 0; c.stuck = c.sp < .3 ? c.stuck + dt : 0; if (c.stuck > 14) { cars.splice(n, 1); continue; }
    c.t += c.sp * dt / c.L; if (c.t >= 1) { if (!roadAt(ni, nj)) { cars.splice(n, 1); continue; } const over = (c.t - 1) * c.L; c.i = ni; c.j = nj; c.h = c.e; route(c); c.t = over / c.L; }
    const a = bez(c, c.t), b = bez(c, Math.min(1, c.t + .04)), a0 = bez(c, Math.max(0, c.t - .04)); [c.x, c.z] = a; c.ang = Math.atan2(b[0] - a0[0], b[1] - a0[1]);
  }
  const cnt = CARV.map(() => 0); for (const c of cars) if (cnt[c.v] < 90) { _m.compose(_p.set(c.x, .04, c.z), _q.setFromAxisAngle(UP, c.ang), _s.set(1, 1, 1)); carMesh[c.v].setMatrixAt(cnt[c.v]++, _m); } carMesh.forEach((m, i) => { m.count = cnt[i]; m.instanceMatrix.needsUpdate = true; });
}
// ---------- Fußgänger ----------
const PV = [], SKIN = ['#f0c8a4', '#d9a47a', '#a8734a', '#6e472e'], HAIR = ['#2b211c', '#6b4327', '#c99a4b', '#8a8a88', '#a5432a'];
const LOOKS = [ // 14 Erwachsene, danach Kinder
  { style: 'kurz', shirt: '#2b5f93', legs: '#2f3b57', long: 1, skin: 0, hair: 1 }, { f: 1, style: 'lang', shirt: '#a8322d', legs: '#33373d', skin: 0, hair: 2 }, { style: 'kurz', shirt: '#e8e4da', legs: '#6b5a45', jacket: '#3c4a3e', beard: 1, skin: 1, hair: 0 }, { f: 1, style: 'bob', shirt: '#f0d9a8', legs: '#2f3b57', skin: 2, hair: 0, stripes: '#c06a4a' }, { style: 'glatze', shirt: '#6a7f8c', legs: '#33373d', long: 1, beard: 1, skin: 0, hair: 3, glasses: 1 },
  { f: 1, style: 'dutt', shirt: '#4a8a78', legs: '#3b4a63', skirt: 1, skin: 3, hair: 0 }, { style: 'kurz', shirt: '#d98a2b', legs: '#4a5b6b', skin: 3, hair: 0 }, { f: 1, style: 'zopf', shirt: '#f1eee6', legs: '#4a5b6b', jacket: '#7a3f58', skin: 1, hair: 1 }, { style: 'kurz', shirt: '#f1eee6', legs: '#2c3038', jacket: '#2f3646', skin: 0, hair: 3, glasses: 1 }, { f: 1, style: 'lang', shirt: '#e2b13c', legs: '#6e3f4a', skirt: 1, skin: 0, hair: 4 },
  { style: 'kurz', shirt: '#4f7f52', legs: '#6b5a45', skin: 2, hair: 0, stripes: '#e8e4da' }, { f: 1, style: 'bob', shirt: '#8a6ab0', legs: '#33373d', long: 1, skin: 1, hair: 3, glasses: 1 }, { style: 'kurz', shirt: '#9a3a34', legs: '#2f3b57', long: 1, skin: 0, hair: 2 }, { f: 1, style: 'lang', shirt: '#3a6ea5', legs: '#e0d6c2', skin: 2, hair: 0 },
  { kid: 1, style: 'kurz', shirt: '#e0483c', legs: '#3b5a86', skin: 0, hair: 2, shoes: '#2f6fb0' }, { kid: 1, f: 1, style: 'zopf', shirt: '#f2c531', legs: '#5a78b0', skin: 2, hair: 0, shoes: '#c0467a' }, { kid: 1, style: 'kurz', shirt: '#3f9a5a', legs: '#6b5a45', skin: 3, hair: 0, stripes: '#f4f2ec', shoes: '#d8d4ca' }, { kid: 1, f: 1, style: 'lang', shirt: '#d9709a', legs: '#7a5fa0', skirt: 1, skin: 0, hair: 1, shoes: '#ffffff' },
  // Badegäste
  { swim: 1, style: 'kurz', shirt: '#2f7fc0', legs: '#e58a1f', skin: 0, hair: 1 }, { swim: 1, f: 1, style: 'dutt', shirt: '#c0467a', legs: '#c0467a', skin: 2, hair: 0 }, { swim: 1, kid: 1, style: 'kurz', shirt: '#f2c531', legs: '#2f7fc0', skin: 0, hair: 2 }, { swim: 1, kid: 1, f: 1, style: 'zopf', shirt: '#3f9a8a', legs: '#3f9a8a', skin: 3, hair: 0 }], ADULTS = 14, KIDS = 4, EYES = ['#5b3a22', '#3f6f9a', '#4f7a4a', '#6b4a2a'];
const anyone = (kid, r = Math.random) => kid ? ADULTS + Math.floor(r() * KIDS) : Math.floor(r() * ADULTS), HI = [];
LOOKS.forEach((L, i) => { const l = { ...L, skin: SKIN[L.skin], hair: HAIR[L.hair], eyes: L.skin > 1 ? EYES[0] : EYES[i % 4] }; if (l.swim) l.shoes = l.skin; FINE = 0; const far = human(new Geo(), l).build(); FINE = 1; for (const [list, max] of [[HI, 8], [PV, 60]]) { const m = crowd(far, max); m.look = l; m.count = 0; m.castShadow = true; scene.add(m); list.push(m); } });
// Feine Figuren entstehen nach dem Start nacheinander oder sobald sie gebraucht werden
function refine(m) { if (!m.look) return m.geometry; const f = human(new Geo(), m.look).build(), g = m.geometry; m.look = null; for (const k in f.attributes) g.setAttribute(k, f.attributes[k]); g.setIndex(f.index); g.boundingSphere = f.boundingSphere; g.boundingBox = f.boundingBox; return g; }
(function later() { const m = HI.find(q => q.look); if (m) setTimeout(() => { refine(m); later(); }, 150); })();
const umb = (() => { const G = new Geo(); G.cyl(.23, .8, .08, .012, 1.25, '#333', 0, .012, 6); G.cyl(.23, 1.95, .08, .62, .3, '#ffffff', 0, .03, 8); const m = new THREE.InstancedMesh(G.build(), MAT, 320); m.count = 0; m.frustumCulled = false; scene.add(m); return m; })();
const peds = [];
const corner = (i, j, sx, sz) => { const k = idx(i, j), o = S.r[k] === 1 || S.r[k] === 4 ? 3.15 : S.r[k] === 2 ? .85 : 2.2; if (curveDirty) solveCurves(); if (bent[k]) return curveSide(i, j, toPos(i) + sx * o, toPos(j) + sz * o, o); return [toPos(i) + sx * o, toPos(j) + sz * o]; };
function stepPed(p) {
  const R = Math.random, opt = []; // aus dem Feld heraus oder an der Kante entlang
  for (const [dx, dz] of [[p.sx, 0], [0, p.sz]]) if (walkAt(p.i + dx, p.j + dz)) opt.push([p.i + dx, p.j + dz, dx ? -p.sx : p.sx, dz ? -p.sz : p.sz, 3]);
  const road = roadAt(p.i, p.j), a = arms(p.i, p.j).length;
  for (const [sx, sz] of [[-p.sx, p.sz], [p.sx, -p.sz]]) { const cross = sx !== p.sx ? (p.sz < 0 ? 0 : 2) : (p.sx < 0 ? 3 : 1), over = road && roadAt(p.i + DX[cross], p.j + DZ[cross]); opt.push([p.i, p.j, sx, sz, over ? (a > 2 ? 1.4 : .04) : 2.4]); }
  const f = opt.filter(o => !(o[0] === p.pi && o[1] === p.pj && o[2] === p.psx && o[3] === p.psz)); let s = 0; for (const o of f) s += o[4]; let r = R() * s, c = f[0] || opt[0]; for (const o of f) { r -= o[4]; if (r <= 0) { c = o; break; } }
  p.pi = p.i; p.pj = p.j; p.psx = p.sx; p.psz = p.sz;[p.i, p.j, p.sx, p.sz] = c; const w = corner(p.i, p.j, p.sx, p.sz); p.tx = w[0] + (R() - .5) * .9; p.tz = w[1] + (R() - .5) * .9;
}
function makePed(i, j, name) { const p = { i, j, sx: Math.random() < .5 ? 1 : -1, sz: Math.random() < .5 ? 1 : -1, v: 0, sp: 1 + Math.random() * .7, s: name ? 1 : Math.random() < .22 ? .68 : .95 + Math.random() * .1, name: name || pick(FIRST) + ' ' + pick(LAST), f: Math.random() * 9 };p.v = anyone(p.s < .8);[p.x, p.z] = corner(i, j, p.sx, p.sz); stepPed(p); return p; }
const bathers = []; // stehen im Sommer im Wasser
 let bathT = 0;
let pedScale = 1; // von weit oben werden Figuren größer gezeichnet, damit man sie sieht
function people(dt, time) {
  const night = S.tod < 5.5 || S.tod > 23 ? .25 : 1, want = walks.length ? Math.min(300, Math.ceil(stats.pop * .45 * night), walks.length * 2) : 0;
  if (peds.length < want) for (let q = 0; q < 2; q++) { const [i, j] = pick(walks); peds.push(makePed(i, j)); } else if (peds.length > want + 4) { const p = peds.pop(); if (p === talk) talk = null; }
  const cnt = PV.map(() => 0), cnh = HI.map(() => 0), cp = camera.position; let u = 0, nah = 0;
  for (let n = peds.length - 1; n >= 0; n--) { const p = peds[n]; if (!walkAt(p.i, p.j)) { peds.splice(n, 1); if (p === talk) talk = null; continue; }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d < .15) stepPed(p); else if (p !== talk) { const s = Math.min(d, p.sp * dt); p.x += dx / d * s; p.z += dz / d * s; const a = Math.atan2(dx, dz), e = Math.atan2(Math.sin(a - (p.a || 0)), Math.cos(a - (p.a || 0))); p.a = (p.a || 0) + e * Math.min(1, dt * 8); }
    const go = p === talk || d < .15 ? 0 : 1; p.go = (p.go || 0) + (go - (p.go || 0)) * Math.min(1, dt * 7); p.ph = (p.ph ?? p.f) + dt * p.sp * 4 / p.s; // Schritte passen zum Tempo
    const hi = Math.hypot(p.x - cp.x, cp.y - 1, p.z - cp.z) < 16 && cnh[p.v] < 8 && nah++ < 24, L = hi ? HI : PV, C = hi ? cnh : cnt; if (C[p.v] >= (hi ? 8 : 60)) continue;
    _m.compose(_p.set(p.x, groundY(p.x, p.z) - Math.abs(Math.sin(p.ph)) * .035 * p.go * p.s, p.z), _q.setFromAxisAngle(UP, p.a || 0), _s.setScalar(p.s * 1.03 * pedScale)); L[p.v].steps.setXY(C[p.v], p.ph, p.go * .46); L[p.v].setMatrixAt(C[p.v]++, _m); if (S.weather === 'regen' && u < 320) { umb.setMatrixAt(u, _m); umb.setColorAt(u++, lin(COLS[(p.v * 3 + n) % 7])); } }
  // Badegäste: an warmen Sommertagen stehen Leute in Ufernähe im Wasser
  if ((bathT -= dt) < 0) {
    bathT = 3; const shore = []; if (S.season === 1 && S.weather === 'klar' && S.tod > 9 && S.tod < 20.5) for (let k = 0; k < N * N; k++) if (S.g[k] === 5 && !S.r[k]) { const i = k % N, j = Math.floor(k / N); if ([0, 1, 2, 3].some(d => inMap(i + DX[d], j + DZ[d]) && S.g[idx(i + DX[d], j + DZ[d])] !== 5)) shore.push(k); }
    for (let n = bathers.length - 1; n >= 0; n--) if (!shore.includes(bathers[n].k)) bathers.splice(n, 1); const want = shore.length ? Math.min(16, Math.ceil(stats.pop / 9), shore.length) : 0; if (bathers.length > want) bathers.length = want;
    while (bathers.length < want) { const k = pick(shore), kid = Math.random() < .3; bathers.push({ k, v: ADULTS + KIDS + (kid ? 2 : 0) + (Math.random() < .5 ? 1 : 0), s: kid ? .68 : 1, a: Math.random() * 6.3, f: Math.random() * 9 }); }
  }
  for (const q of bathers) { const t = time * .25 + q.f, x = toPos(q.k % N) + Math.sin(t) * 2.4, z = toPos(Math.floor(q.k / N)) + Math.cos(t * .8) * 2.4, hi = Math.hypot(x - cp.x, cp.y, z - cp.z) < 16 && cnh[q.v] < 8 && nah++ < 24, L = hi ? HI : PV, C = hi ? cnh : cnt; if (C[q.v] >= (hi ? 8 : 60)) continue;
    _m.compose(_p.set(x, -.7 - 1.36 * q.s + Math.sin(time * 1.7 + q.f) * .05, z), _q.setFromAxisAngle(UP, Math.atan2(Math.cos(t), -.8 * Math.sin(t * .8))), _s.setScalar(q.s * 1.03)); L[q.v].steps.setXY(C[q.v], time * 2.4 + q.f, .75); L[q.v].setMatrixAt(C[q.v]++, _m); if (phase === 'walk' && Math.random() < dt * .5) ripple(x, z, .8); }
  for (const [L, C] of [[PV, cnt], [HI, cnh]]) L.forEach((m, i) => { m.count = C[i]; if (C[i]) m.instanceMatrix.needsUpdate = m.steps.needsUpdate = true; }); umb.count = u; umb.instanceMatrix.needsUpdate = true; if (umb.instanceColor) umb.instanceColor.needsUpdate = true;
}
let talk = null;
// ---------- Himmel ----------
const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, night: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,bot,sunDir,sunC;uniform float night;
float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}
void main(){vec3 n=normalize(d);vec3 c=mix(bot,top,pow(clamp(n.y,0.,1.),.55));float s=max(0.,dot(n,sunDir));c+=sunC*(pow(s,900.)*3.+pow(s,14.)*.25);float m=max(0.,dot(n,-sunDir));c+=vec3(.9,.92,1.)*smoothstep(.9993,.9996,m)*night;vec3 g=floor(n*170.);if(h(g)>.9972&&n.y>.03)c+=vec3(.8)*night*h(g+3.);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); sky.renderOrder = -1; scene.add(sky);
const clouds = (() => { const G = new Geo(); for (const [x, y, z, r] of [[0, 0, 0, 10], [11, -1, 2, 8], [-11, -2, 1, 8], [4, 3, -3, 8], [19, -3, 0, 5], [-19, -3, 0, 5]]) G.ball(x, y, z, r, '#ffffff', 0, .6, 2); const m = new THREE.InstancedMesh(G.build(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .9, emissive: '#8899aa', emissiveIntensity: .35 }), 22); m.frustumCulled = false; const R = rng(9); m.userData.c = Array.from({ length: 22 }, () => [(R() - .5) * 1900, 170 + R() * 90, (R() - .5) * 1900, .8 + R() * 1.6, R() * 6]); scene.add(m); return m; })();
// Lichtkegel unter Laternen und vor Autos
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.4, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, color: '#ffc676', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, 1400); pools.frustumCulled = false; pools.count = 0; scene.add(pools);
let lampN = 0, chim = [];
function sceneryChanged() { lampN = 0; chim = []; for (const o of S.objs) { const d = DEF[o.t]; if (d.lamp && lampN < 1300) { const [, z] = d.lamp, s = o.p.s || 1; _m.compose(_p.set(o.x + Math.sin(o.a) * z * s, groundY(o.x, o.z) + .12, o.z + Math.cos(o.a) * z * s), _q.identity(), _s.set(11 * s, 1, 11 * s)); pools.setMatrixAt(lampN++, _m); } if (d.gen && chim.length < 50) { const p = full(o); if (p.x.includes('kamin') && o.id % 3 === 0) { const lx = p.w * .28, lz = -p.d * .2, c = Math.cos(o.a), s = Math.sin(o.a); chim.push([o.x + lx * c + lz * s, .3 + p.f * p.fh + p.d * .3 + 2, o.z - lx * s + lz * c]); } if (o.t === 'fabrik') chim.unshift([o.x - 9 * Math.cos(o.a) - 8.6 * Math.sin(o.a), 20.5, o.z + 9 * Math.sin(o.a) - 8.6 * Math.cos(o.a), 2.4]); } } scenery = false; netDirty = true; }
const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#e8e8e6', transparent: true, opacity: .42, depthWrite: false }), 220); smoke.count = 0; smoke.frustumCulled = false; scene.add(smoke);
// Niederschlag
const FALL = 1600, fall = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#bcd3e2', transparent: true, opacity: .5 })), flakes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#fff', size: .5, transparent: true, opacity: .9, map: glowTex, depthWrite: false }));
const fp = new Float32Array(FALL * 3).map(() => Math.random()); fall.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FALL * 6), 3)); flakes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FALL * 3), 3)); fall.frustumCulled = flakes.frustumCulled = false; scene.add(fall, flakes);
const mixc = (a, b, t, o) => o.copy(lin(a)).lerp(lin(b), t), _c = new THREE.Color();
let shadowR = 120;
function atmosphere(dt, time, focus, dist) {
  const a = (S.tod - 6) / 12 * Math.PI, el = Math.sin(a), day = THREE.MathUtils.smoothstep(el, -.08, .22), dusk = Math.max(0, 1 - Math.abs(el - .06) / .24), wet = S.weather === 'klar' ? 0 : 1, night = 1 - THREE.MathUtils.smoothstep(el, -.06, .2);
  U.uNight.value = night; U.uTime.value = time; U.uLit.value = S.tod > 23 || S.tod < 5 ? .16 : .62; U.uSeason.value = S.season; const sn = S.season === 3 || S.weather === 'schnee' ? 1 : 0; U.uSnow.value += (sn * .92 - U.uSnow.value) * Math.min(1, dt * .8);
  skyU.sunDir.value.set(Math.cos(a) * .8, el, .42).normalize(); mixc('#0c1734', wet ? '#8fa3b3' : '#3f8fd6', day, skyU.top.value); mixc('#1d2c50', wet ? '#c2ccd3' : '#cfe6f2', day, skyU.bot.value); skyU.bot.value.lerp(_c.set('#f2a06a'), dusk * (wet ? .2 : .75)); skyU.sunC.value.set(dusk > .3 ? '#ffb070' : '#fff3d8').multiplyScalar(wet ? .1 : day); skyU.night.value = wet ? 0 : night;
  scene.fog.color.copy(skyU.bot.value); hemi.intensity = 1.5 + day * (wet ? .75 : .3); mixc('#5a76b8', '#d8ebff', day, hemi.color); mixc('#26304a', '#9a9468', day, hemi.groundColor);
  const L = el > -.02 ? 1 : -1; sun.intensity = L > 0 ? day * (wet ? .7 : 3.1) : .95 * night; mixc(dusk > 0 ? '#ff9a52' : '#fff', '#fff1d6', 1 - dusk, sun.color); if (L < 0) sun.color.set('#8fa8e8');
  const R = Math.max(45, Math.min(380, dist * (dist > 450 ? .6 : .95) + (dist > 450 ? 60 : 0))); if (Math.abs(R - shadowR) > 4) { shadowR = R; const q = sun.shadow.camera; q.left = q.bottom = -R; q.right = q.top = R; q.near = 10; q.far = 1000; q.updateProjectionMatrix(); }
  sun.target.position.copy(focus); sun.position.copy(skyU.sunDir.value).multiplyScalar(L).setY(Math.max(.2, skyU.sunDir.value.y * L)).normalize().multiplyScalar(420).add(focus); sky.position.copy(camera.position);
  waterMat.color.copy(lin('#12304a')).lerp(lin('#3f94b8'), day); poolMat.opacity = night * .5; pools.visible = night > .05;
  let n = lampN; if (night > .05) for (const c of allCars()) if (n < 1400) { _m.compose(_p.set(c.x + Math.sin(c.ang) * 6, .1, c.z + Math.cos(c.ang) * 6), _q.setFromAxisAngle(UP, c.ang), _s.set(4, 1, 9)); pools.setMatrixAt(n++, _m); } pools.count = n; pools.instanceMatrix.needsUpdate = true;
  for (const g of labels.values()) g.children[0].material.emissiveIntensity = night * .55;
  clouds.userData.c.forEach((c, i) => { c[0] += dt * 3; if (c[0] > 950) c[0] = -950; _m.compose(_p.set(c[0], c[1], c[2]), _q.setFromAxisAngle(UP, c[4]), _s.setScalar(c[3])); clouds.setMatrixAt(i, _m); }); clouds.instanceMatrix.needsUpdate = true; clouds.material.emissiveIntensity = .08 + day * .4; clouds.visible = camera.position.y < 165;
  let k = 0; for (const c of [...steam(), ...chim]) for (let q = 0; q < 4; q++) { const t = (time * .22 + q / 4 + (c[4] ?? c[0])) % 1, u = t < 0 ? t + 1 : t, w = (c[3] || 1) * (.25 + u * .95) * (1 - u * .4); _m.compose(_p.set(c[0] + u * u * 4, c[1] + u * 7 * (c[3] || 1), c[2] + u), _q.identity(), _s.setScalar(u > .9 ? w * (1 - u) * 10 : w)); if (k < 220) smoke.setMatrixAt(k++, _m); } smoke.count = k; smoke.instanceMatrix.needsUpdate = true;
  fall.visible = S.weather === 'regen'; flakes.visible = S.weather === 'schnee';
  if (wet) { const D = Math.min(90, Math.max(30, dist * .6)), c = camera.position, f = _p.copy(focus).lerp(c, .45), rain = fall.visible, P = (rain ? fall : flakes).geometry.attributes.position, A = P.array; for (let i = 0; i < FALL; i++) { fp[i * 3 + 1] -= dt * (rain ? .9 : .09); if (fp[i * 3 + 1] < 0) fp[i * 3 + 1] += 1; const w = rain ? 0 : Math.sin(time + i) * .8, x = f.x + (fp[i * 3] - .5) * 2 * D + w, y = fp[i * 3 + 1] * D, z = f.z + (fp[i * 3 + 2] - .5) * 2 * D; if (rain) { A[i * 6] = A[i * 6 + 3] = x; A[i * 6 + 1] = y; A[i * 6 + 4] = y + 1.6; A[i * 6 + 2] = A[i * 6 + 5] = z; } else { A[i * 3] = x; A[i * 3 + 1] = y; A[i * 3 + 2] = z; } } P.needsUpdate = true; }
}
