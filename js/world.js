// Spielstand, Gelände, Objekte und Darstellung
const N = 64, HALF = N * T / 2;
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0]; // Norden, Osten, Süden, Westen
const LEVELS = {
  dorf: { name: 'Dorf', goal: 150 },
  stadt: { name: 'Kleinstadt', goal: 600 },
  gross: { name: 'Großstadt', goal: 2000 },
  frei: { name: 'Ohne Ziel', goal: 0 }
};
const S = { name: 'Neustadt', level: 'dorf', land: 'fluss', g: new Uint8Array(N * N), r: new Uint8Array(N * N), objs: [], earned: 0, sec: 0, tod: 10, season: 1, weather: 'klar', sketch: [], goalSeen: false, zuege: ['sbahn', 'zug', 'dampf'] };
let nextId = 1;
const idx = (i, j) => j * N + i, inMap = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
const toTile = v => Math.floor((v + HALF) / T), toPos = i => (i + .5) * T - HALF;
const roadAt = (i, j) => inMap(i, j) && (S.r[idx(i, j)] === 1 || S.r[idx(i, j)] === 4);
const walkAt = (i, j) => inMap(i, j) && ((S.r[idx(i, j)] > 0 && S.r[idx(i, j)] !== 3) || S.g[idx(i, j)] === 4) && !occ[idx(i, j)];
const isWater = (i, j) => inMap(i, j) && S.g[idx(i, j)] === 5;

// ---------- Szene ----------
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, .3, 4200);
scene.fog = new THREE.Fog('#cfe3ee', 500, 1700);
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#cfe6ff', '#8a8a60', 1.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .25;
scene.add(sun, sun.target, hemi);
const MAT = makeMat(), GHOST = makeMat({ transparent: true, opacity: .62, depthWrite: false });

// ---------- Objekte (gleiche Formen werden gemeinsam gezeichnet) ----------
const geoCache = new Map();
const lotOf = o => { const L = DEF[o.t].lot; return Math.round(o.a / (Math.PI / 2)) & 1 ? [L[1], L[0]] : L; };
function keyOf(o) {
  const d = DEF[o.t];
  if (!d.gen) return o.t + '|' + (o.p.c || '') + (d.parts ? '|' + full(o).x.join('.') : '');
  const p = full(o); return [o.t, p.w, p.d, p.f, p.wall, p.roofc, p.acc, p.roof, p.win, p.x.join('.')].join('|');
}
function full(o) { return { ...DEF[o.t].p, ...o.p }; }
function geoOf(o) {
  const k = keyOf(o); let g = geoCache.get(k);
  if (!g) {
    const d = DEF[o.t], G = new Geo(7);
    if (d.gen) { const p = full(o), [a, b] = d.lot; building(G, p, a * T, b * T); if (d.ext) d.ext(G, p, a * T, b * T); }
    else d.b(G, o.p.c || d.c, d.parts && full(o).x);
    g = G.build(); geoCache.set(k, g);
    if (geoCache.size > 700) for (const q of geoCache.keys()) if (!buckets.has(q) && q !== k) { geoCache.get(q).dispose(); geoCache.delete(q); }
  }
  return g;
}
const buckets = new Map(), dirty = new Set(), rising = new Set();
const objGroup = new THREE.Group(); scene.add(objGroup);
const occ = new Int32Array(N * N); // welches Gebäude steht auf welchem Feld
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
function groundY(x, z) {
  const i = toTile(x), j = toTile(z); if (!inMap(i, j)) return 0;
  const k = idx(i, j), cd = curveDist(x, z, 1); if (cd < 2.55) return .075; if (cd < 4) return .16; if (bent[k]) return S.g[k] === 4 ? .06 : curveDist(x, z, 2) < 1.6 ? .06 : 0;
  if (S.r[k] === 1 || S.r[k] === 4) { const lx = Math.abs(x - toPos(i)), lz = Math.abs(z - toPos(j)); let side = 0; const s = [lz > 2.5 && z < toPos(j), lx > 2.5 && x > toPos(i), lz > 2.5 && z > toPos(j), lx > 2.5 && x < toPos(i)]; for (let d = 0; d < 4; d++) if (s[d] && !roadAt(i + DX[d], j + DZ[d])) side = 1; if (lx > 2.5 && lz > 2.5) side = 1; return side ? .16 : .04; }
  if (S.r[k] === 2 || S.r[k] === 3) return .06;
  return S.g[k] === 5 ? -.7 : S.g[k] === 4 ? .06 : 0;
}
function matrixOf(o, out, whole) {
  const s = o.hide ? .0001 : o.p.s || 1, r = whole || o.rise === undefined ? 1 : 1 - Math.pow(1 - o.rise, 3);
  return out.compose(_p.set(o.x, groundY(o.x, o.z), o.z), _q.setFromAxisAngle(UP, o.a), _s.set(s, s * Math.max(.02, r), s));
}
function touch(o) { dirty.add(keyOf(o)); o._k = keyOf(o); let b = buckets.get(o._k); if (!b) buckets.set(o._k, b = { list: new Set(), t: o.t }); b.list.add(o); }
function untouch(o) { const b = buckets.get(o._k); if (b) { b.list.delete(o); dirty.add(o._k); } dropLabel(o); }
// nah dran: feine Tiere, weit weg oder in großen Herden: grobe
function beastDetail(b) { const c = camera.position, o = b.arr[0], far = !b.arr.some(q => Math.hypot(q.x - c.x, c.y, q.z - c.z) < 26) || b.arr.length > 60, k = keyOf(o) + '|fern'; let g = geoCache.get(far ? k : keyOf(o)); if (!g) { if (far) { FINE = 0; const G = new Geo(7); DEF[o.t].b(G, o.p.c || DEF[o.t].c); FINE = 1; geoCache.set(k, g = G.build()); } else g = geoOf(o); } b.mesh.geometry = g; }
let beastT = 0;
function flush() {
  if (!dirty.size) return;
  for (const k of dirty) {
    const b = buckets.get(k); if (!b) continue;
    for (const f of ['mesh', 'anim']) if (b[f]) { objGroup.remove(b[f]); b[f].dispose(); b[f] = null; }
    if (!b.list.size) { buckets.delete(k); continue; }
    const arr = b.arr = [...b.list], m = b.mesh = new THREE.InstancedMesh(geoOf(arr[0]), DEF[b.t].animal ? BEAST : MAT, arr.length); if (DEF[b.t].animal) { m.customDepthMaterial = BEASTDEPTH; beastDetail(b); }
    arr.forEach((o, i) => m.setMatrixAt(i, matrixOf(o, _m, true))); m.computeBoundingSphere(); // Hülle für die volle Größe, auch während das Haus noch wächst
    arr.forEach((o, i) => { if (o.rise !== undefined) m.setMatrixAt(i, matrixOf(o, _m)); });
    m.castShadow = m.receiveShadow = true; m.userData.b = b; objGroup.add(m);
    const an = DEF[b.t].anim;
    if (an) { const ak = 'anim|' + b.t; let g = geoCache.get(ak); if (!g || !buckets.has(ak)) { if (!animGeo[b.t]) { const G = new Geo(3); an.b(G); animGeo[b.t] = G.build(); } g = animGeo[b.t]; } b.anim = new THREE.InstancedMesh(g, MAT, arr.length); b.anim.castShadow = true; b.anim.frustumCulled = false; objGroup.add(b.anim); }
  }
  dirty.clear(); scenery = true;
}
const animGeo = {}; let scenery = true;
const _e = new THREE.Euler(), _m2 = new THREE.Matrix4();
function animate(dt, time) {
  if ((beastT -= dt) < 0) { beastT = .3; for (const b of buckets.values()) if (b.mesh && DEF[b.t].animal) beastDetail(b); }
  for (const o of rising) { if (o.wait > 0) { o.wait -= dt; continue; } o.rise = Math.min(1, o.rise + dt / (DEF[o.t].lot ? 1.3 : .35)); if (o.rise >= 1) { delete o.rise; rising.delete(o); } const b = buckets.get(o._k), i = b && b.arr ? b.arr.indexOf(o) : -1; if (i >= 0) { b.mesh.setMatrixAt(i, matrixOf(o, _m)); b.mesh.instanceMatrix.needsUpdate = true; } }
  for (const b of buckets.values()) if (b.anim) {
    const an = DEF[b.t].anim; _e.set(0, an.axis === 'y' ? time * an.v : 0, an.axis === 'z' ? -time * an.v : 0);
    b.arr.forEach((o, i) => { matrixOf(o, _m); _m2.makeRotationFromEuler(_e).setPosition(0, an.y, an.z); b.anim.setMatrixAt(i, _m.multiply(_m2)); }); b.anim.instanceMatrix.needsUpdate = true;
  }
}
// ---------- Beschriftungen ----------
const labels = new Map();
function dropLabel(o) { const l = labels.get(o); if (l) { l.removeFromParent(); const m = l.children[0]; m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); labels.delete(o); } }
function labelTex(txt, w, h, bg, fg) {
  const c = document.createElement('canvas'), H = 128; c.height = H; c.width = Math.min(2048, Math.round(H * w / h));
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, H); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(7, 7, c.width - 14, H - 14);
  let s = 82; const font = () => g.font = `700 ${s}px Barlow, "DIN Alternate", Arial, sans-serif`; font(); while (s > 20 && g.measureText(txt).width > c.width - 44) { s -= 3; font(); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, c.width / 2, H / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function makeLabel(o) {
  dropLabel(o); const d = DEF[o.t], txt = o.p.txt ?? d.txt ?? (d.p && d.p.txt); if (!txt) return;
  let L = d.label;
  if (!L) { const p = full(o), w = Math.min(d.labelW || p.w - 1.4, Math.max(2.4, txt.length * .55 + .8)); L = { w, h: Math.min(.95, w / 2.4), y: d.labelY || .3 + p.fh - .72, z: (d.labelZ || p.d / 2 + .1) + .06, bg: p.acc, fg: lin(p.acc).getHSL({}).l > .45 ? '#1b1b1b' : '#ffffff' }; }
  const t = labelTex(txt, L.w, L.h, L.bg, L.fg), mat = new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: U.uNight.value * .5 }), geo = new THREE.PlaneGeometry(L.w, L.h), g = new THREE.Group();
  const add = (z, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, L.y + L.h / 2, z); m.rotation.y = r; g.add(m); };
  add(L.z, 0); if (L.both) add(-L.z, Math.PI);
  g.position.set(o.x, groundY(o.x, o.z), o.z); g.rotation.y = o.a; g.scale.setScalar(o.p.s || 1); scene.add(g); labels.set(o, g);
}
// ---------- Wert und Hinzufügen/Entfernen ----------
// Bauen ist umsonst. Der Wert zählt nur beim Verkauf der ganzen Stadt.
function costOf(o) {
  const d = DEF[o.t]; if (o.free) return 0; if (!d.gen) return Math.round(d.cost * (o.p.s || 1));
  const p = full(o), q = d.p; return Math.round(d.cost * (.3 + .7 * (p.w * p.d * p.f) / (q.w * q.d * q.f)) / 100 + Math.max(0, p.x.length - q.x.length) * 12) * 100;
}
const popOf = o => { const d = DEF[o.t]; if (!d.pop) return 0; const p = full(o), q = d.p; return Math.max(1, Math.round(d.pop * (p.w * p.d * p.f) / (q.w * q.d * q.f))); };
const jobsOf = o => { const d = DEF[o.t]; if (!d.jobs) return 0; if (!d.gen) return d.jobs; const p = full(o), q = d.p; return Math.round(d.jobs * (p.w * p.d * p.f) / (q.w * q.d * q.f)); };
function tilesOf(o) { const [w, d] = lotOf(o), i0 = Math.round((o.x + HALF) / T - w / 2), j0 = Math.round((o.z + HALF) / T - d / 2), a = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) a.push([i0 + i, j0 + j]); return a; }
function snapLot(o) { const [w, d] = lotOf(o); o.x = (Math.round((o.x + HALF) / T - w / 2) + w / 2) * T - HALF; o.z = (Math.round((o.z + HALF) / T - d / 2) + d / 2) * T - HALF; }
// liefert '' wenn erlaubt, sonst den Grund
function blocked(o) {
  const d = DEF[o.t];
  if (d.lot) {
    for (const [i, j] of tilesOf(o)) { if (!inMap(i, j)) return 'Hier endet das Gelände.'; const k = idx(i, j); if (occ[k] && occ[k] !== o.id) return 'Hier steht schon etwas.'; if (S.r[k]) return S.r[k] > 2 ? 'Hier liegen Schienen.' : 'Hier liegt ein Weg oder eine Straße.'; if (S.g[k] === 5) return 'Auf Wasser kann man das nicht bauen.'; }
    return '';
  }
  const i = toTile(o.x), j = toTile(o.z); if (!inMap(i, j)) return 'Hier endet das Gelände.';
  const wet = isWater(i, j) && !S.r[idx(i, j)];
  if (d.water === 1 && !wet) return 'Das gehört ins Wasser.'; if (!d.water && wet) return 'Das geht im Wasser unter.';
  const b = occ[idx(i, j)] && byId.get(occ[idx(i, j)]); if (b && insideBody(b, o.x, o.z, -.1)) return 'Hier steht ein Gebäude.';
  return '';
}
function insideBody(b, x, z, pad) {
  const d = DEF[b.t], c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dz = z - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
  if (!d.gen) return d.solid !== undefined ? false : ['gewaechs'].includes(b.t) && Math.abs(lx) < 6.4 + pad && Math.abs(lz) < 2.8 + pad;
  const p = full(b); return Math.abs(lx) < p.w / 2 + pad && Math.abs(lz) < p.d / 2 + pad;
}
const byId = new Map();
function addObj(o, animateIn) {
  o.id = o.id || nextId++; nextId = Math.max(nextId, o.id + 1); S.objs.push(o); byId.set(o.id, o);
  if (DEF[o.t].lot) { const own = new Set(tilesOf(o).map(([i, j]) => { occ[idx(i, j)] = o.id; return idx(i, j); }));
    if (animateIn) for (const q of S.objs.slice()) if (!DEF[q.t].lot && own.has(idx(toTile(q.x), toTile(q.z))) && (DEF[q.t].cat === 'natur' || DEF[o.t].parts?.[q.t] || insideBody(o, q.x, q.z, .3))) removeObj(q); roadsBeside(o); }
  if (animateIn) { o.rise = 0; rising.add(o); }
  touch(o); makeLabel(o); return o;
}
function removeObj(o) {
  const k = S.objs.indexOf(o); if (k < 0) return; S.objs.splice(k, 1); byId.delete(o.id); rising.delete(o); untouch(o);
  if (DEF[o.t].lot) for (const [i, j] of tilesOf(o)) if (occ[idx(i, j)] === o.id) occ[idx(i, j)] = 0;
  if (DEF[o.t].lot) roadsBeside(o);
}
// gebogene Straßen neben einem neuen oder abgerissenen Gebäude neu zeichnen
function roadsBeside(o) { for (const [i, j] of tilesOf(o)) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (inMap(i + a, j + b) && S.r[idx(i + a, j + b)]) return groundChanged(i, j); }
function refresh(o) { untouch(o); touch(o); makeLabel(o); }

// ---------- Gelände ----------
const CH = 16, chunks = []; const dirtyCh = new Set();
const groundGroup = new THREE.Group(); scene.add(groundGroup);
function noise(x, z) { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }
const GRASS = ['#6b9c45', '#70a149', '#75a64d', '#7aaa50', '#7fae55'];
const grassAt = (x, z) => GRASS[Math.min(4, Math.floor((noise(x / 38, z / 38) * .7 + noise(x / 9, z / 9) * .3) * 5))];
function drawTile(G, i, j) {
  const k = idx(i, j), g = S.g[k], r = S.r[k], x = toPos(i), z = toPos(j), h = T / 2, R = rng(k * 7 + 1);
  const at = (a, b) => inMap(i + a, j + b) ? S.g[idx(i + a, j + b)] : -1;
  G.at(x, 0, z, 0, () => {
    if (g === 5) {
      G.flat(0, -2.3, 0, T, T, '#8c8462');
      const land = DX.map((dx, d) => { const q = at(dx, DZ[d]); return q !== 5 && q !== -1; });
      for (let d = 0; d < 4; d++) if (land[d]) G.at(0, 0, 0, Math.PI - d * Math.PI / 2, () => { G.poly([[h, 0, h], [-h, 0, h], [-h, -.95, h - 1.5], [h, -.95, h - 1.5]], '#d9c891'); G.poly([[h, -.95, h - 1.5], [-h, -.95, h - 1.5], [-h, -2.3, h - 2.6], [h, -2.3, h - 2.6]], '#a89b6c'); });
      for (let d = 0; d < 4; d++) if (land[d] && land[(d + 1) % 4]) { const e = (d + 1) % 4, q = land[(d + 2) % 4] || land[(d + 3) % 4] ? 4 : 7.9, c = at(DX[d], DZ[d]) === 2 && at(DX[e], DZ[e]) === 2 ? '#e3d3a0' : grassAt(x, z); G.at(0, 0, 0, -d * Math.PI / 2, () => { G.poly([[h, .005, -h], [h - q, .005, -h], [h, .005, -h + q]], c); G.poly([[h - q, 0, -h], [h - q - 1.4, -1.5, -h + 1.4], [h - 1.4, -1.5, -h + q + 1.4], [h, 0, -h + q]], '#d9c891'); }); }
      if (r && !bent[k]) { const c = r !== 2 ? '#a9a49a' : WOOD; G.box(0, -.55, 0, T, .54, T, c); for (const q of [-2.8, 2.8]) for (const w of [-2.8, 2.8]) G.cyl(q, -2.3, w, .35, 1.8, c); for (let d = 0; d < 4; d++) if (!(inMap(i + DX[d], j + DZ[d]) && S.r[idx(i + DX[d], j + DZ[d])])) G.at(0, 0, 0, Math.PI - d * Math.PI / 2, () => { G.box(0, .9, h - .12, T, .1, .12, IRON); for (let q = 0; q < 6; q++) G.box(-h + .5 + q * 1.4, 0, h - .12, .1, .95, .1, IRON); }); }
    } else if (g === 4) { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) G.flat(-3 + a * 2, .05, -3 + b * 2, 2, 2, (a + b + i * 0) % 2 ? '#cfc6b8' : '#c4baab', 6); }
    else if (g === 3) { for (let a = 0; a < 5; a++) { G.box(0, 0, -3.2 + a * 1.6, T, .16, .8, '#7a5638', 6); G.flat(0, .01, -2.4 + a * 1.6, T, .8, '#694a30', 6); for (let b = 0; b < 9; b++) G.cyl(-3.6 + b * .9, .14, -3.2 + a * 1.6, .16, .35 + R() * .25, '#6f9c3a', 0, .28, 5); } }
    else if (g === 2) { G.flat(0, 0, 0, T, T, '#e3d3a0'); const L = DX.map((dx, d) => { const q = at(dx, DZ[d]); return q === 0 || q === 1; }); for (let d = 0; d < 4; d++) if (L[d] && L[(d + 1) % 4] && !L[(d + 2) % 4] && !L[(d + 3) % 4]) G.at(0, 0, 0, -d * Math.PI / 2, () => G.poly([[h, .008, -h], [-h, .008, -h], [h, .008, h]], grassAt(x, z))); }
    else {
      for (const a of [-2, 2]) for (const b of [-2, 2]) G.flat(a, 0, b, 4, 4, grassAt(x + a, z + b));
      if (!r && !occ[k]) { const near = (a, b) => curveDist(x + a, z + b, 1) < 4.2 || curveDist(x + a, z + b, 2) < 1.9, n = g === 1 ? 26 : 3; for (let a = 0; a < n; a++) { const px = (R() - .5) * 7.4, pz = (R() - .5) * 7.4; if (near(px, pz)) { R(); continue; } if (g === 1 && a % 3) { const c = ['#d8354a', '#f7e04a', '#ffffff', '#8a5fc0', '#4a78d0'][Math.floor(R() * 5)]; G.box(px, 0, pz, .05, .45, .05, '#4c8a3a'); G.ball(px, .5, pz, .15, c, 0, .6, 0); } else G.cyl(px, 0, pz, .16, .4, '#639640', 0, .01, 3); } }
    }
    if (bent[k]) drawCurve(G, i, j);
    if (r === 2 && !bent[k]) {
      const con = d => { const a = i + DX[d], b = j + DZ[d]; return inMap(a, b) && ((S.r[idx(a, b)] && S.r[idx(a, b)] !== 3) || S.g[idx(a, b)] === 4); }, c = g === 5 ? '#a5794f' : '#d8cbb0';
      if (g !== 4) { G.cyl(0, 0, 0, 1.6, .05, c, 6, 1.6, 12); for (let d = 0; d < 4; d++) if (con(d)) G.at(0, 0, 0, Math.PI - d * Math.PI / 2, () => G.flat(0, .05, h / 2, 3.2, h, c, 6)); }
    }
    if (r > 2) drawRails(G, i, j);
    if ((r === 1 || r === 4) && !bent[k]) {
      const a = [0, 1, 2, 3].map(d => roadAt(i + DX[d], j + DZ[d])), n = a.filter(Boolean).length, side = '#bdb7ab', kerb = '#dedad0';
      G.flat(0, .03, 0, T, T, '#55585d', 6);
      for (let d = 0; d < 4; d++) G.at(0, 0, 0, Math.PI - d * Math.PI / 2, () => { // lokale +z-Seite zeigt in Richtung d
        if (!a[d]) { G.box(0, 0, h - .65, 5, .16, 1.3, side, 6); G.box(0, 0, h - 1.38, 5, .17, .16, kerb, 6); }
        const e = (d + 1) % 4, diag = roadAt(i + DX[d] + DX[e], j + DZ[d] + DZ[e]); // Ecke zwischen d und d+1 liegt lokal bei -x
        if (!(a[d] && a[e] && diag)) { G.box(-h + .75, 0, h - .75, 1.5, .16, 1.5, side, 6); if (a[d]) G.box(-h + 1.45, 0, h - .75, .12, .17, 1.5, kerb, 6); if (a[e]) G.box(-h + .75, 0, h - 1.45, 1.5, .17, .12, kerb, 6); }
        const arms = q => [0, 1, 2, 3].filter(w => roadAt(i + DX[q] + DX[w], j + DZ[q] + DZ[w])).length;
        const str = n === 2 && a[d] && a[(d + 2) % 4], wide = roadAt(i + DX[e], j + DZ[e]);
        if (str && !wide) { if (arms(d) > 2) for (let q = 0; q < 5; q++) G.flat(-2 + q, .045, h - 1.1, .5, 1.7, '#f4f2ec', 6); else for (const q of [1, 3]) G.flat(0, .045, q, .14, 1.1, '#f4f2ec', 6); }
        else if (n === 1 && a[d]) for (const q of [1, 3]) G.flat(0, .045, q, .14, 1.1, '#f4f2ec', 6);
      });
      if (n === 2 && !(a[0] && a[2]) && !(a[1] && a[3])) { const d = [0, 1, 2, 3].find(q => a[q] && a[(q + 1) % 4]); G.at(0, 0, 0, -d * Math.PI / 2, () => { for (let q = 0; q < 3; q++) { const w = Math.PI / 2 * (q + .5) / 3; G.at(h - Math.cos(w) * h, .045, -h + Math.sin(w) * h, w, () => G.flat(0, 0, 0, .14, 1.1, '#f4f2ec', 6)); } }); }
    }
  });
}
function groundChanged(i, j) { curveDirty = true; for (let a = -6; a <= 6; a += 3) for (let b = -6; b <= 6; b += 3) if (inMap(i + a, j + b)) dirtyCh.add(Math.floor((j + b) / CH) * (N / CH) + Math.floor((i + a) / CH)); netDirty = true; }
function groundAll() { curveDirty = true; for (let c = 0; c < (N / CH) ** 2; c++) dirtyCh.add(c); netDirty = true; }
let netDirty = true;
function flushGround() {
  if (curveDirty) solveCurves();
  for (const c of dirtyCh) {
    const G = new Geo(), ci = c % (N / CH) * CH, cj = Math.floor(c / (N / CH)) * CH;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) drawTile(G, ci + i, cj + j);
    if (chunks[c]) { groundGroup.remove(chunks[c]); chunks[c].geometry.dispose(); }
    const m = chunks[c] = new THREE.Mesh(G.build(), MAT); m.receiveShadow = true; groundGroup.add(m);
  }
  dirtyCh.clear(); surroundings();
}
// Wasserfläche
const waterMat = new THREE.MeshPhongMaterial({ color: '#3f8fb0', transparent: true, opacity: .82, shininess: 140, specular: '#bfe4f0' });
waterMat.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime;').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  vec2 w=vW.xz; vec3 wn=normalize(vec3(sin(w.x*.9+uTime*1.1)*.05+sin(w.y*1.7-w.x*.6+uTime*1.6)*.05,1.,cos(w.y*.8+uTime)*.05+cos(w.x*1.9+w.y*.7-uTime*1.3)*.05)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`); };
const water = new THREE.Mesh(new THREE.PlaneGeometry(N * T, N * T).rotateX(-Math.PI / 2), waterMat); water.position.y = -.7; water.receiveShadow = true; scene.add(water);

// Umgebung außerhalb des Baulands: setzt fort, was am Rand des Baulands liegt.
// Der Rand ist ein Ring aus 4N Feldern. Jede Uferstelle läuft von dort strahlenförmig nach außen;
// kleine Landstücke enden als Halbinsel, schmales Wasser läuft als Fluss weiter.
const RIM = 4 * N, FAR = 1500, OUTC = Object.fromEntries(Object.entries({ grass: '#75a64d', sand: '#e3d3a0', field: '#7a5638', bed: '#8c8462', slope: '#d9c891' }).map(([k, c]) => [k, new THREE.Color(c)]));
const rimTile = n => { n = (n % RIM + RIM) % RIM; const s = Math.floor(n / N), k = n % N; return s === 0 ? [k, 0] : s === 1 ? [N - 1, k] : s === 2 ? [N - 1 - k, N - 1] : [0, N - 1 - k]; };
const rimPos = (x, z) => { const s = HALF / Math.max(Math.abs(x), Math.abs(z), .01), a = x * s, b = z * s; return b <= -HALF + .01 ? (a + HALF) / T : a >= HALF - .01 ? N + (b + HALF) / T : b >= HALF - .01 ? 2 * N + (HALF - a) / T : 3 * N + (HALF - b) / T; };
let coast = { wet: [], all: 0 }, rimKey = '', outer = null;
function readRim() { // Wasserstücke am Rand mit ihren Landnachbarn
  const w = Array.from({ length: RIM }, (_, n) => isWater(...rimTile(n))), first = w.findIndex((q, n) => q && !w[(n + RIM - 1) % RIM]), wet = [];
  if (first < 0) return { wet, all: w[0] ? 1 : 0 };
  for (let n = first; n < first + RIM;) { let e = n; while (e < first + RIM && w[e % RIM]) e++; let l = e; while (l < first + RIM && !w[l % RIM]) l++; wet.push({ a: n, m: e - n, land: l - e }); n = l; }
  return { wet, all: 0 };
}
// Abstand zum Ufer in Metern: positiv im Wasser, negativ an Land
function outerWater(x, z) {
  const { wet, all } = coast; if (!wet.length) return all ? 1e4 : -1e4;
  const r = Math.max(Math.abs(x), Math.abs(z), HALF), D = (r - HALF) / T, w = T * r / HALF, u = rimPos(x, z) + (noise(x / 45 + 50, z / 45 + 50) - .5) * Math.min(D, 8) * .5, open = m => Math.max(0, 1 - m / 110);
  const cape = m => { const o = open(m); return o ? m / 2 * Math.min(3, D * o / (m * 1.6)) : 0; }; let best = -1e4;
  for (let n = 0; n < wet.length; n++) { const q = wet[n], narrow = q.m / 2 * (1 - Math.pow(HALF / r, .75 * open(q.m))), lo = q.a + narrow - cape(wet[(n + wet.length - 1) % wet.length].land), hi = q.a + q.m - narrow + cape(q.land); let d = Math.abs(u - (lo + hi) / 2) % RIM; if (d > RIM / 2) d = RIM - d; best = Math.max(best, ((hi - lo) / 2 - d) * w); }
  return best;
}
// Bäume, Hügel, Felder, kleine Inseln und Boote: jedes erscheint nur, wo der Boden passt
const backdrop = (function () {
  const G = new Geo(5), items = [], put = (x, z, wet, room, fn) => { const a = G.p.length / 3; fn(); items.push({ x, z, wet, room, a, b: G.p.length / 3 }); }; let R = rng(11);
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2 + R() * .2, q = 760 + R() * 480, x = Math.cos(a) * q, z = Math.sin(a) * q, s = 130 + R() * 150, h = .45 + R() * .3; put(x, z, 0, s * .75, () => G.ball(x, -30, z, s, ['#5f8f45', '#6a9a4c', '#58874a'][i % 3], 0, h, 2)); }
  for (let i = 0; i < 620; i++) { const a = R() * Math.PI * 2, q = HALF * 1.12 + R() * R() * 420, x = Math.max(-1, Math.min(1, Math.cos(a) * 1.4)) * q, z = Math.max(-1, Math.min(1, Math.sin(a) * 1.4)) * q, h = 6 + R() * 5, fir = R() < .5; put(x, z, 0, 5, () => { if (fir) G.cyl(x, 0, z, 2.6, h, '#38704a', 0, .1, 7); else { G.cyl(x, 0, z, .3, h * .5, '#6b4a33', 0, .2, 5); G.ball(x, h * .65, z, h * .34, G5[i % 5], 5); } }); }
  for (let i = 0; i < 26; i++) { const s = i % 4, u = (R() - .5) * 900, v = HALF + 60 + R() * 160, [x, z] = s === 0 ? [u, v] : s === 1 ? [u, -v] : s === 2 ? [v, u] : [-v, u], w = 50 + R() * 40, d = 30 + R() * 30, a = R(); put(x, z, 0, 50, () => G.box(x, 0, z, w, .06, d, ['#d8c46a', '#8fb24e', '#b99a5a'][i % 3], 0, a)); }
  R = rng(23);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + R() * .4, q = 520 + R() * 480, x = Math.cos(a) * q, z = Math.sin(a) * q, r = 30 + R() * 45; put(x, z, 1, r * 1.4, () => { G.ball(x, -3, z, r * 1.25, '#e3d3a0', 0, .1, 2); G.ball(x, -3, z, r, ['#5f8f45', '#6a9a4c', '#58874a'][i % 3], 0, .3 + R() * .2, 2); for (let k = 0; k < 9; k++) { const b = R() * 6.3, e = r * (.2 + R() * .55), t = 6 + R() * 5; G.cyl(x + Math.cos(b) * e, r * .2 - 2, z + Math.sin(b) * e, 2.8, t, '#38704a', 0, .1, 7); } }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .5 + R() * .4, q = HALF * 1.5 + R() * 170, x = Math.cos(a) * q, z = Math.sin(a) * q; put(x, z, 1, 12, () => G.at(x, -.75, z, R() * 6, g => { g.box(0, 0, 0, 2.4, 1.1, 7, WOOD); g.box(0, 1.1, 0, .18, 9, .18, '#e4ddcf'); g.poly([[0, 2, -.3], [0, 2, -3.6], [0, 9.6, -.3]], '#ffffff').poly([[0, 2, -.3], [0, 9.6, -.3], [0, 2, -3.6]], '#ffffff'); })); }
  const m = new THREE.Mesh(G.build(), MAT); m.items = items; m.frustumCulled = false; scene.add(m); return m;
})();
function surroundings() {
  const key = Array.from({ length: RIM }, (_, n) => S.g[idx(...rimTile(n))]).join(''); if (key === rimKey) return; rimKey = key; coast = readRim();
  const wide = coast.wet.length || coast.all ? 2 * FAR / (N * T) : 1; water.scale.set(wide, 1, wide);
  const SUB = [0, .33, .67], rs = []; for (let r = HALF; r < FAR; r += Math.max(5, (r - HALF) * .09 + 5)) rs.push(r); rs.push(FAR);
  const W = RIM * 3, P = new Float32Array((W + 1) * rs.length * 3), C = new Float32Array(P.length), I = [], col = new THREE.Color(), g = new THREE.Color(); let v = 0;
  for (const r of rs) for (let n = 0; n <= W; n++) {
    const u = Math.floor(n / 3) % RIM + SUB[n % 3], s = Math.floor(u / N), k = (u - s * N) * T - HALF, f = r / HALF, [x, z] = s === 0 ? [k * f, -r] : s === 1 ? [r, k * f] : s === 2 ? [-k * f, r] : [-r, -k * f], d = outerWater(x, z), kind = key[Math.floor(u)], fade = Math.max(0, 1 - (r - HALF) / 45);
    P[v * 3] = x; P[v * 3 + 1] = d > 0 ? -Math.min(2.3, d * .9) : -.02; P[v * 3 + 2] = z;
    if (d > 0) col.copy(OUTC.slope).lerp(OUTC.bed, Math.min(1, d / 3)); else { col.copy(OUTC.grass).lerp(g.set(grassAt(x, z)), .6); if (kind === '2' || kind === '3') col.lerp(kind === '2' ? OUTC.sand : OUTC.field, fade); col.lerp(OUTC.sand, Math.max(0, 1 + d / 5)); }
    C[v * 3] = col.r; C[v * 3 + 1] = col.g; C[v * 3 + 2] = col.b; v++;
  }
  for (let a = 0; a < rs.length - 1; a++) for (let n = 0; n < W; n++) { const p = a * (W + 1) + n, q = p + W + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(v), 1)); G.setIndex(I); G.computeVertexNormals();
  if (outer) { outer.geometry.dispose(); outer.geometry = G; } else { outer = new THREE.Mesh(G, MAT); outer.receiveShadow = true; scene.add(outer); }
  const show = []; for (const o of backdrop.items) { const d = outerWater(o.x, o.z); if (o.wet ? d > o.room : d < -o.room) for (let q = o.a; q < o.b; q++) show.push(q); } backdrop.geometry.setIndex(show);
}
// Rahmen ums Bauland
const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * HALF, .25, z * HALF))), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7 })); scene.add(border);

// ---------- Landschaften ----------
function landscape(kind, seed) {
  S.g.fill(0); S.r.fill(0); const R = rng(seed), off = R() * 50;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j), n = noise(i / 7 + off, j / 7 + off); let v = 0;
    if (kind === 'fluss') { const c = 44 + Math.sin(j / 9 + off) * 5 + Math.sin(j / 4) * 1; const q = Math.abs(i - c); v = q < 2.6 ? 5 : q < 3.6 && n > .5 ? 2 : 0; }
    if (kind === 'see') { const q = Math.min(Math.hypot(i - 47, (j - 20) * 1.2) / 11, Math.hypot((i - 14) * 1.1, j - 48) / 7) + (n - .5) * .35; v = q < 1 ? 5 : q < 1.14 ? 2 : 0; }
    if (kind === 'insel') { const q = Math.hypot(i - 31.5, j - 31.5) / 27 + (n - .5) * .28; v = q > 1 ? 5 : q > .93 ? 2 : 0; }
    S.g[k] = v || (noise(i / 5 + 90 + off, j / 5) > .8 ? 1 : 0);
  }
  for (let q = 0; q < 1500; q++) { const x = (R() - .5) * 2 * (HALF - 3), z = (R() - .5) * 2 * (HALF - 3), i = toTile(x), j = toTile(z), k = idx(i, j), d = noise(x / 45 + off, z / 45 + 7); if (S.g[k] > 1 || d < .6 + R() * .1) continue; const t = d > .74 ? 'tanne' : R() < .25 ? 'birke' : R() < .1 ? 'eiche' : 'baum'; addObj({ t, x, z, a: Math.floor(R() * 6), p: { c: pick(DEF[t].cs || [DEF[t].c], R), s: [.8, 1, 1.2][Math.floor(R() * 3)] }, free: 1 }); }
}
const pick = (a, R = Math.random) => a[Math.floor(R() * a.length)];
function clearAll() { for (const o of S.objs.slice()) removeObj(o); S.objs = []; byId.clear(); rising.clear(); occ.fill(0); S.g.fill(0); S.r.fill(0); groundAll(); }

// ---------- Speichern ----------
const enc = a => { let s = ''; for (let i = 0; i < a.length;) { let n = 1; while (n < 99 && a[i + n] === a[i]) n++; s += 'abcdefg'[a[i]] + (n > 1 ? n : ''); i += n; } return s; };
const dec = (s, out, max) => { let p = 0; for (const m of String(s).matchAll(/([a-g])(\d*)/g)) { const v = Math.min(max, m[1].charCodeAt(0) - 97); for (let n = +m[2] || 1; n-- && p < out.length;) out[p++] = v; } };
const packObj = o => [o.id, o.t, Math.round(o.x * 100) / 100, Math.round(o.z * 100) / 100, Math.round(o.a * 1000) / 1000, o.p, o.n || 0, o.free || 0];
function save() { return { v: 1, name: S.name, level: S.level, land: S.land, g: enc(S.g), r: enc(S.r), objs: S.objs.map(packObj), earned: S.earned, sec: Math.round(S.sec), tod: S.tod, season: S.season, weather: S.weather, sketch: S.sketch, goalSeen: S.goalSeen, zuege: S.zuege }; }
const isCol = c => /^#[0-9a-f]{6}$/i.test(c), num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
// nimmt nur bekannte Werte an, damit auch fremde Stadt-Codes nichts kaputt machen
function cleanP(t, p) {
  const d = DEF[t], r = {}; if (!p || typeof p !== 'object') return r;
  if (d.parts && Array.isArray(p.x)) r.x = Object.keys(d.parts).filter(k => p.x.includes(k));
  if (d.gen) { const [a, b] = d.lot; if (p.w) r.w = num(p.w, 4, a * T - .2, d.p.w); if (p.d) r.d = num(p.d, 4, b * T - 1, d.p.d); if (p.f) r.f = Math.round(num(p.f, 1, 40, d.p.f)); for (const k of ['wall', 'roofc', 'acc']) if (isCol(p[k])) r[k] = p[k]; if (ROOF_NAMES[p.roof]) r.roof = p.roof; if (WIN_NAMES[p.win]) r.win = p.win; if (Array.isArray(p.x)) r.x = Object.keys(EXTRAS).filter(k => p.x.includes(k)); if (typeof p.name === 'string') r.name = p.name.slice(0, 40); }
  else { if (isCol(p.c)) r.c = p.c; if (p.s) r.s = num(p.s, .4, 3, 1); }
  if (typeof p.txt === 'string') r.txt = p.txt.slice(0, 24); return r;
}
function loadObjs(list) { for (const q of list) { if (!Array.isArray(q) || !Object.hasOwn(DEF, q[1]) || DEF[q[1]].ground) continue; const o = { id: num(q[0], 1, 1e9, 0) | 0, t: q[1], x: num(q[2], -HALF, HALF, 0), z: num(q[3], -HALF, HALF, 0), a: num(q[4], -100, 100, 0), p: cleanP(q[1], q[5]) }; if (q[7]) o.free = 1; if (DEF[o.t].lot) { snapLot(o); if (blocked(o)) continue; } if (byId.has(o.id)) o.id = 0; o.n = DEF[o.t].pop ? num(q[6], 0, popOf(o), 0) : 0; addObj(o); } }
function load(d) {
  clearAll(); S.name = String(d.name || 'Neustadt').slice(0, 24); S.level = Object.hasOwn(LEVELS, d.level) ? d.level : 'frei'; S.land = String(d.land || 'wiese');
  dec(d.g, S.g, 5); dec(d.r, S.r, 4); S.zuege = Array.isArray(d.zuege) ? d.zuege.filter(z => Object.hasOwn(ZUEGE, z)) : []; if (!S.zuege.length) S.zuege = Object.keys(ZUEGE); S.earned = num(d.earned, 0, 1e12, 0); S.sec = num(d.sec, 0, 1e9, 0); S.tod = num(d.tod, 0, 24, 10); S.season = num(d.season, 0, 3, 1) | 0; S.weather = ['klar', 'regen', 'schnee'].includes(d.weather) ? d.weather : 'klar'; S.goalSeen = !!d.goalSeen;
  S.sketch = Array.isArray(d.sketch) ? d.sketch.filter(s => s && Array.isArray(s.p) && s.p.length > 1 && (isCol(s.c) || (Object.hasOwn(DEF, s.t) && !DEF[s.t].ground))).slice(0, 20000).map(s => { const p = s.p.map(v => num(v, -5, 5, 0)); return s.t ? { t: s.t, p: p.slice(0, 2) } : { c: s.c, w: num(s.w, .001, .1, .006), p }; }) : [];
  loadObjs(Array.isArray(d.objs) ? d.objs.slice(0, 12000) : []); groundAll();
}
