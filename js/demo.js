// Beispielstadt: läuft hinter dem Titelbild und lässt sich weiterbauen
function demoCity() {
  clearAll(); const R = rng(42);
  S.name = 'Sonnenau'; S.level = 'frei'; S.land = 'fluss'; landscape('fluss', 3); S.sketch = []; S.spent = S.earned = S.bonus = S.aid = S.sec = 0; S.goalSeen = false;
  const road = (i0, j0, i1, j1, v = 1) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) S.r[idx(i, j)] = v; };
  const V = [6, 14, 22, 30, 38], H = [10, 18, 26, 34, 42, 50];
  for (const v of V) road(v, H[0], v, H[5]); for (const h of H) road(V[0], h, V[4], h); road(38, 26, 58, 26); road(38, 42, 58, 42); road(58, 26, 58, 42);
  for (const o of S.objs.slice()) { const i = toTile(o.x), j = toTile(o.z); if ((i >= 5 && i <= 39 && j >= 9 && j <= 51) || S.r[idx(i, j)] || (i > 48 && i < 60 && j > 24 && j < 44)) removeObj(o); }
  for (let j = 10; j <= 50; j++) for (let i = 6; i <= 38; i++) if (S.g[idx(i, j)] === 1) S.g[idx(i, j)] = 0;
  const mk = (t, i, j, r, p = {}) => { const o = { t, x: 0, z: 0, a: r * Math.PI / 2, p: { ...randomP(t, R), ...p } }, [w, d] = lotOf(o); o.x = (i + w / 2) * T - HALF; o.z = (j + d / 2) * T - HALF; if (blocked(o)) return 0; if (popOf(o)) o.n = Math.round(popOf(o) * (.75 + R() * .25)); addObj(o); return w; };
  const put = (t, x, z, a = 0, p) => { const o = { t, x, z, a, p: { ...randomP(t, R), ...p } }; if (!blocked(o)) return addObj(o); };
  const row = (i0, i1, j, r, types) => { let i = i0, n = 0; while (i <= i1) { let t = types[n++ % types.length]; const w = DEF[t].lot[0]; if (i + w - 1 > i1) { t = types.find(q => DEF[q].lot[0] <= i1 - i + 1); if (!t) break; } const d = DEF[t].lot[1]; mk(t, i, r === 2 ? j : j - d + 1, r); i += DEF[t].lot[0]; } };
  const block = (bi, bj, N1, S1) => { const i0 = V[bi] + 1, i1 = V[bi + 1] - 1, j0 = H[bj] + 1, j1 = H[bj + 1] - 1; row(i0, i1, j0, 2, N1); row(i0, i1, j1, 0, S1); };
  const homes = ['haus', 'fachwerk', 'moderne', 'reihenhaus', 'bungalow', 'haus', 'reihenhaus'], mixH = n => homes.slice(n).concat(homes.slice(0, n));
  block(0, 0, mixH(0), mixH(2)); block(1, 0, mixH(3), mixH(1)); block(2, 0, ['schule', 'kita', 'reihenhaus'], mixH(4)); block(3, 0, mixH(5), mixH(0)); block(0, 1, mixH(2), mixH(5));
  block(1, 1, ['altbau', 'baecker', 'altbau', 'blumen'], ['altbau', 'cafe', 'altbau', 'buch']); block(3, 1, ['altbau', 'arzt', 'altbau', 'eis'], ['restaurant', 'altbau', 'kino', 'altbau'].filter(t => DEF[t]));
  block(0, 2, ['villa', 'haus', 'fachwerk'], mixH(1)); block(3, 2, ['hochhaus', 'buero', 'hochhaus', 'reihenhaus'], ['hotel', 'buero', 'altbau']); block(0, 3, ['supermarkt', 'feuerwehr'], mixH(3)); block(1, 3, ['wohnblock', 'altbau', 'altbau'], ['polizei', 'wohnblock', 'altbau']); block(3, 3, ['krankenhaus', 'parkplatz'], ['wohnblock', 'altbau', 'altbau']); block(0, 4, mixH(4), mixH(2)); block(1, 4, mixH(0), mixH(6)); block(2, 4, ['bahnhof', 'reihenhaus', 'altbau'], mixH(5)); block(3, 4, ['fabrik', 'solar'], ['fabrik', 'windrad', 'gewaechs']);
  // Marktplatz
  for (let j = 19; j <= 25; j++) for (let i = 23; i <= 29; i++) S.g[idx(i, j)] = 4;
  mk('rathaus', 23, 19, 0); mk('kirche', 27, 19, 0); const cx = toPos(26), cz = toPos(24); put('brunnen', cx, cz); put('xmas', cx + 13, cz - 3);
  for (let i = 0; i < 5; i++) put('marktstand', cx - 24 + i * 4.2, cz + 5, 0); for (let i = 0; i < 6; i++) { put('cafetisch', cx + 9 + (i % 3) * 3.4, cz + 3 + Math.floor(i / 3) * 3.4); } for (const [x, z] of [[-4, 0], [4, 0]]) put('bank', cx + x, cz + z, x < 0 ? -Math.PI / 2 : Math.PI / 2); for (let i = 0; i < 7; i++) put('kuebel', cx - 26 + i * 8.6, cz + 9.5);
  // Park mit Teich
  for (let j = 27; j <= 33; j++) for (let i = 15; i <= 21; i++) { const q = Math.hypot(i - 18.4, j - 30); if (q < 1.7) S.g[idx(i, j)] = 5; } for (let i = 15; i <= 21; i++) { S.r[idx(i, 28)] = 2; } for (let j = 27; j <= 33; j++) S.r[idx(16, j)] = 2; for (let i = 16; i <= 21; i++) S.r[idx(i, 32)] = 2;
  for (let q = 0; q < 90; q++) { const x = toPos(15) - 3 + R() * 54, z = toPos(27) - 3 + R() * 54, k = idx(toTile(x), toTile(z)); if (S.r[k] || S.g[k] === 5) continue; put(pick(['baum', 'baum', 'kirsche', 'birke', 'busch', 'beet', 'eiche'], R), x, z, R() * 6); } for (let i = 0; i < 5; i++) { put('ente', toPos(18) + R() * 9 - 2, toPos(30) + R() * 7 - 4, R() * 6); put('bank', toPos(16) + 2.6, toPos(28) + 6 + i * 7, Math.PI / 2); }
  // Freizeitblock und Hof am anderen Ufer
  mk('fussball', 23, 27, 0); mk('karussell', 28, 27, 0); mk('riesenrad', 23, 31, 0); mk('freibad', 26, 31, 0); block(2, 3, ['museum', 'bibliothek', 'reihenhaus'], ['altbau', 'wohnblock', 'altbau']);
  mk('bauernhof', 53, 27, 2); for (let j = 31; j <= 40; j++) for (let i = 51; i <= 56; i++) S.g[idx(i, j)] = i < 54 ? 3 : S.g[idx(i, j)]; for (let i = 0; i < 9; i++) put(pick(['kuh', 'schaf', 'pferd'], R), toPos(54) + R() * 20 - 3, toPos(32) + R() * 40, R() * 6); for (const [i, j] of [[60, 28], [60, 34], [60, 40]]) mk('windrad', i, j, 3); put('trecker', toPos(52), toPos(35), .4);
  for (let j = 14; j < 60; j += 5) put(pick(['segelboot', 'boot'], R), toPos(43 + Math.round(Math.sin(j / 9 + rng(3)() * 50) * 5) + 1), toPos(j), R() * .6);
  // Straßenmöbel, Bäume, Ampeln
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!roadAt(i, j)) continue; const x = toPos(i), z = toPos(j), ns = roadAt(i, j - 1) && roadAt(i, j + 1), ew = roadAt(i - 1, j) && roadAt(i + 1, j), wet = S.g[idx(i, j)] === 5;
    if (ns && ew && i < 38 && i > 13 && j > 17 && j < 43) { put('ampel', x + 3.2, z + 3.2, 0); put('ampel', x - 3.2, z - 3.2, Math.PI); put('ampel', x + 3.2, z - 3.2, Math.PI / 2); put('ampel', x - 3.2, z + 3.2, -Math.PI / 2); }
    if (ns && ew) continue;
    if (ns && j % 2) { put('laterne', x + (j % 4 === 1 ? 3 : -3), z, j % 4 === 1 ? -Math.PI / 2 : Math.PI / 2); if (!wet && R() < .5) put(pick(['auto', 'muell', 'briefkasten', 'bank', 'fahrrad', 'kuebel', 'hydrant'].slice(1), R), x - (j % 4 === 1 ? 3 : -3), z + 1, Math.PI / 2 * (j % 4 === 1 ? 1 : -1)); }
    if (ew && i % 2) { put('laterne', x, z + (i % 4 === 1 ? 3 : -3), i % 4 === 1 ? Math.PI : 0); if (!wet && R() < .4) put(pick(['muell', 'bank', 'kuebel', 'litfass', 'telefon'], R), x + 2, z - (i % 4 === 1 ? 3 : -3), i % 4 === 1 ? 0 : Math.PI); } }
  for (let q = 0; q < 420; q++) { const x = toPos(6) + R() * 256, z = toPos(10) + R() * 320, k = idx(toTile(x), toTile(z)); if (occ[k] || S.r[k] || S.g[k]) continue; put(pick(['baum', 'busch', 'birke', 'kirsche', 'beet'], R), x, z, R() * 6); }
  for (const x of [toPos(5), toPos(39) + 2]) put('schild', x, toPos(26) - 5, Math.PI / 2, { txt: S.name }); groundAll();
}
function randomP(t, R = Math.random) { const d = DEF[t], p = {}; if (d.mix) for (const k in d.mix) p[k] = pick(d.mix[k], R); if (d.cs) p.c = pick(d.cs, R); if (d.vary) p.s = pick([.85, 1, 1, 1.15], R); return p; }
