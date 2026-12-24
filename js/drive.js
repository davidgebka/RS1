// Selbst fahren: beim Spaziergang einsteigen, lenken, hupen, aussteigen.
let drive = null, carOf = null; // drive: { x, z, y, a, sp, t, c, m, o } | carOf: abgestelltes Fahrzeug in der Nähe
const FAHRT = { auto: [17, 4.1, 1.8], van: [14, 5.2, 1.8], bus: [12, 10.5, 2.3], loeschzug: [16, 7, 2.2], trecker: [9, 3.6, 1.7] }; // Tempo in m/s, Länge, Breite
const GARAGE = [['auto', '#c8322d'], ['auto', '#2b7fc0'], ['auto', '#f2c531'], ['auto', '#e58fb0'], ['van', '#f4f2ec'], ['bus', '#c8322d'], ['loeschzug', ''], ['trecker', '#4a9a4f']];
let garage = 0;
const allCars = () => drive ? [...cars, drive] : cars;
const baeume = new Set(ORDER.filter(t => DEF[t].cat === 'natur' && DEF[t].step >= 5));
function setCar(t, c) { const d = drive, [max, len, w] = FAHRT[t], G = new Geo(7); DEF[t].b(G, c || DEF[t].c); if (d.m) { scene.remove(d.m); d.m.geometry.dispose(); } Object.assign(d, { t, c, max, len, w, m: new THREE.Mesh(G.build(), MAT) }); d.m.castShadow = true; scene.add(d.m); }
function poseFree(x, z, a, d) { const s = Math.sin(a), c = Math.cos(a), l = d.len / 2 - .3, w = Math.max(.1, d.w / 2 - .4); for (const u of [-l, 0, l]) for (const v of [-w, w]) if (!free(x + s * u + c * v, z + c * u - s * v)) return false; return true; }
// Bäume und andere Autos: Abstand zur Fahrzeugmitte, gemessen längs und quer
function hits(x, z, a, d) {
  const s = Math.sin(a), c = Math.cos(a), t = (px, pz, r) => { const dx = px - x, dz = pz - z; return Math.abs(dx * s + dz * c) < d.len / 2 + r && Math.abs(dx * c - dz * s) < d.w / 2 + r; };
  for (const q of cars) if (Math.abs(q.x - x) < 14 && Math.abs(q.z - z) < 14) { const e = q.len / 2 - .9; for (const u of [-e, 0, e]) if (t(q.x + Math.sin(q.ang) * u, q.z + Math.cos(q.ang) * u, .8)) return true; }
  for (const q of trains) for (const u of q.u) if (Math.abs(u.x - x) < 14 && Math.abs(u.z - z) < 14) for (const e of [-2.6, 0, 2.6]) if (t(u.x + Math.sin(u.ang) * e, u.z + Math.cos(u.ang) * e, 1)) return true;
  for (const o of S.objs) if (Math.abs(o.x - x) < 8 && Math.abs(o.z - z) < 8 && baeume.has(o.t) && t(o.x, o.z, .15)) return true;
  return false;
}
function getIn(o) {
  const d = drive = { sp: 0, look: 0, x: walk.x, z: walk.z, a: walk.yaw + Math.PI, o: o || null, stuck: 0, i: 0, j: 0, h: 0 };
  if (o) { setCar(o.t, o.p.c || ''); d.x = o.x; d.z = o.z; d.a = o.a; o.hide = 1; refresh(o); }
  else {
    setCar(...GARAGE[garage]); let best = null, bd = 60; for (const [i, j] of roads) { const q = Math.hypot(toPos(i) - walk.x, toPos(j) - walk.z), n = arms(i, j).length; if (q < bd && (n === 1 || n === 2)) { bd = q; best = [i, j]; } }
    if (best) { if (curveDirty) solveCurves(); const [i, j] = best, k = idx(i, j), v = arms(i, j)[0]; let [x, z, ex, ez] = bent[k] ? centerLine(i, j)[5] : [toPos(i), toPos(j), DX[v], DZ[v]]; if (ex * Math.sin(d.a) + ez * Math.cos(d.a) < 0) { ex = -ex; ez = -ez; } d.x = x - ez * LANE; d.z = z + ex * LANE; d.a = Math.atan2(ex, ez); }
  }
  for (let n = cars.length - 1; n >= 0; n--) if (Math.hypot(cars[n].x - d.x, cars[n].z - d.z) < 8) cars.splice(n, 1); // Platz machen
  d.cam = d.a; d.y = groundY(d.x, d.z); doorOf = carOf = null; talk = null; engine(true); snd(180, .12); placeDraw(); driveStep(0);
}
function dropDrive() { if (!drive) return; const d = drive; drive = null; scene.remove(d.m); d.m.geometry.dispose(); engine(false); if (d.o) { delete d.o.hide; if (byId.has(d.o.id)) { if (inMap(toTile(d.x), toTile(d.z))) { d.o.x = d.x; d.o.z = d.z; d.o.a = d.a; } refresh(d.o); saveSoon(); } } }
function getOut() { const d = drive; dropDrive(); walk.x = d.x; walk.z = d.z; for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const q = v * (d.w / 2 + .9), e = u * (d.len / 2 + 1), x = d.x + Math.sin(d.a) * e + Math.cos(d.a) * q, z = d.z + Math.cos(d.a) * e - Math.sin(d.a) * q; if (free(x, z)) { walk.x = x; walk.z = z; break; } } walk.yaw = d.a + Math.PI; walk.pitch = 0; lockDoor = 1; doorT = 0; snd(150, .1); placeDraw(); }
function nextCar() { const d = drive; if (d.o) return; for (let n = 0; n < GARAGE.length; n++) { garage = (garage + 1) % GARAGE.length; const [t] = GARAGE[garage], [, len, w] = FAHRT[t]; if (poseFree(d.x, d.z, d.a, { len, w }) || !poseFree(d.x, d.z, d.a, d)) break; } setCar(...GARAGE[garage]); snd(520, .05); placeDraw(); }
function driveStep(dt) {
  const d = drive; let gas = -walk.mz, st = walk.mx; if (keys.w || keys.arrowup) gas += 1; if (keys.s || keys.arrowdown) gas -= 1; if (keys.a || keys.arrowleft) st -= 1; if (keys.d || keys.arrowright) st += 1; gas = Math.max(-1, Math.min(1, gas)); st = Math.max(-1, Math.min(1, st)); if (Math.abs(st) < .12) st = 0; if (Math.abs(gas) < .12) gas = 0;
  const i = toTile(d.x), j = toTile(d.z), road = roadAt(i, j) || curveDist(d.x, d.z, 1) < 3.5, top = d.max * (road || d.t === 'trecker' ? 1 : .5), want = gas > 0 ? gas * top : gas * 5;
  const rate = gas === 0 ? 4 : gas * d.sp < 0 ? 18 : Math.abs(d.sp) > Math.abs(want) ? 9 : 6.5; d.sp += Math.max(-rate * dt, Math.min(rate * dt, want - d.sp));
  const turn = -st * Math.max(-1, Math.min(1, d.sp / 5)) * (d.len > 9 ? 1 : 1.55) * (1 - Math.min(.45, Math.abs(d.sp) / 40)) * dt, a = d.a + turn, x = d.x + Math.sin(a) * d.sp * dt, z = d.z + Math.cos(a) * d.sp * dt;
  const wall = !poseFree(d.x, d.z, d.a, d), near = hits(d.x, d.z, d.a, d), ok = (x, z, a) => (wall || poseFree(x, z, a, d)) && (near || !hits(x, z, a, d)); // was schon klemmt, hält nicht auf
  if (ok(x, z, a)) { d.x = x; d.z = z; d.a = a; }
  else if (d.sp) { const sx = d.x + Math.sin(d.a) * d.sp * dt, sz = d.z + Math.cos(d.a) * d.sp * dt; if (ok(sx, sz, d.a)) { d.x = sx; d.z = sz; } else { if (Math.abs(d.sp) > 2.5) snd(90, .1); d.sp *= -.35; } }
  const E = HALF - 1; d.x = Math.max(-E, Math.min(E, d.x)); d.z = Math.max(-E, Math.min(E, d.z));
  d.i = toTile(d.x); d.j = toTile(d.z); d.ang = d.a; d.h = [2, 1, 0, 3][Math.round(((d.a % (2 * Math.PI)) + 2 * Math.PI) / HP) % 4]; d.y += (groundY(d.x, d.z) - d.y) * Math.min(1, dt * 12);
  d.m.position.set(d.x, d.y, d.z); d.m.rotation.set(0, d.a, 0); walk.x = d.x; walk.z = d.z; walk.yaw = d.a + Math.PI;
  // Fußgänger springen rechtzeitig zur Seite
  if (Math.abs(d.sp) > .5) for (const p of peds) { const dx = p.x - d.x, dz = p.z - d.z, f = dx * Math.sin(d.a) + dz * Math.cos(d.a), q = dx * Math.cos(d.a) - dz * Math.sin(d.a), lim = d.w / 2 + .7; if (Math.abs(f) < d.len / 2 + 1.5 + Math.abs(d.sp) * .25 && Math.abs(q) < lim) { const m = (q < 0 ? -1 : 1) * Math.min(lim - Math.abs(q), 9 * dt); p.x += Math.cos(d.a) * m; p.z -= Math.sin(d.a) * m; if (!say && Math.random() < .3) { talk = p; say = { p, t: 4, txt: pick(['Hey, langsam bitte!', 'Huch!', 'Vorsicht!', 'Schickes Auto!']) }; } } }
  // Kamera folgt weich hinter dem Auto und rückt vor Häusern näher heran
  let u = d.a - d.cam; u = Math.atan2(Math.sin(u), Math.cos(u)); d.cam += u * (dt ? 1 - Math.exp(-dt * 3.2) : 1); if (!drag && Math.abs(d.sp) > 1) d.look *= Math.exp(-dt * 1.5);
  const ca = d.cam + d.look, far = 5 + d.len * 1.05; let R = far; while (R > 2.5 && !free(d.x - Math.sin(ca) * R, d.z - Math.cos(ca) * R) && inMap(toTile(d.x - Math.sin(ca) * R), toTile(d.z - Math.cos(ca) * R)) && !isWater(toTile(d.x - Math.sin(ca) * R), toTile(d.z - Math.cos(ca) * R))) R -= .5;
  d.R = d.R ? d.R + (R - d.R) * Math.min(1, dt * (R < d.R ? 14 : 3)) : R; const H = 2.6 + d.len * .32 + (far - d.R) * .35; camera.position.set(d.x - Math.sin(ca) * d.R, d.y + H, d.z - Math.cos(ca) * d.R); camera.lookAt(d.x + Math.sin(ca) * 3, d.y + 1.3, d.z + Math.cos(ca) * 3);
  const km = Math.round(Math.abs(d.sp) * 3.6), el = $('kmh'); if (el && d.km !== km) { d.km = km; el.textContent = km + ' km/h'; } engineTune(Math.abs(d.sp), gas);
}
// ---------- Geräusche ----------
let motor = null;
function engine(on) { if (motor) { try { motor.o.stop(); } catch { } motor = null; } if (!on || !ac) return; const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 42; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0; o.connect(f).connect(g).connect(ac.destination); o.start(); motor = { o, g }; }
function engineTune(v, gas) { if (!motor) return; const t = ac.currentTime; motor.o.frequency.setTargetAtTime(42 + v * 5, t, .08); motor.g.gain.setTargetAtTime(sound ? .03 + Math.abs(gas) * .025 : 0, t, .1); }
document.addEventListener('visibilitychange', () => { if (motor && document.hidden) motor.g.gain.setTargetAtTime(0, ac.currentTime, .05); });
function honk() { if (!sound || !ac || ac.state !== 'running') return; const t = ac.currentTime; for (const f of drive.t === 'loeschzug' ? [[440, 0], [587, .35], [440, .7], [587, 1.05]] : [[392, 0], [494, 0]]) { const o = ac.createOscillator(), g = ac.createGain(), s = t + f[1]; o.type = 'square'; o.frequency.value = f[0]; g.gain.setValueAtTime(.04, s); g.gain.setValueAtTime(.04, s + .3); g.gain.linearRampToValueAtTime(0, s + .34); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + .35); } }
