// Menschen und Tiere: Körper werden wie aus Ton geformt. Viele runde Teile verschmelzen weich zu einer Haut.
// Ein Teil: [a, b, ra, rb, { k: Weichheit, s: [sx, sy, sz] Stauchung, c: Farbe, b: Gelenk, cut: 1 schneidet weg }]
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let FINE = 1; // 1 fein (nah), 0 grob (fern)
function sculpt(G, parts, res, col, opt = {}) {
  if (!FINE) res *= (opt.coarse || 2.3) * (opt.k2 || 1.45); const k0 = opt.k || .04, P = parts.map(([a, b, ra, rb, o = {}]) => { const s = o.s || [1, 1, 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return { a, d, ra, dr: rb - ra, L: d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9, s, ms: Math.min(...s), k: o.k || k0, c: o.c || col, b: o.b, cut: o.cut, w: Math.max(ra, rb) * Math.max(...s) }; });
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const q of P) if (!q.cut) for (let n = 0; n < 3; n++) { lo[n] = Math.min(lo[n], q.a[n] - q.w, q.a[n] + q.d[n] - q.w); hi[n] = Math.max(hi[n], q.a[n] + q.w, q.a[n] + q.d[n] + q.w); }
  const pad = res * 1.6 + (opt.bump || 0), n = lo.map((v, i) => Math.ceil((hi[i] - v + pad * 2) / res) + 1), [nx, ny, nz] = n, o = lo.map(v => v - pad); let who = null, alt = null, gap = 9;
  const one = (q, x, y, z) => { x -= q.a[0]; y -= q.a[1]; z -= q.a[2]; const t = Math.max(0, Math.min(1, (x * q.d[0] + y * q.d[1] + z * q.d[2]) / q.L)); x = (x - q.d[0] * t) / q.s[0]; y = (y - q.d[1] * t) / q.s[1]; z = (z - q.d[2] * t) / q.s[2]; return (Math.sqrt(x * x + y * y + z * z) - q.ra - q.dr * t) * q.ms; };
  const f = (x, y, z) => { let d = 9, best = 9, nd = 9; alt = null; for (const q of P) { const e = one(q, x, y, z); if (q.cut) { const h = Math.max(0, 1 - Math.abs(d + e) / q.k); d = Math.max(d, -e) + h * h * q.k * .25; continue; } if (e < best) { if (who && best < 9 && who.c !== q.c) { nd = best; alt = who; } best = e; who = q; } else if (e < nd && q.c !== who.c) { nd = e; alt = q; } const h = Math.max(0, 1 - Math.abs(d - e) / q.k); d = Math.min(d, e) - h * h * q.k * .25; } gap = nd - best; return opt.bump ? d - opt.bump * opt.noise(x, y, z) : d; };
  const V = new Float32Array(nx * ny * nz); let i = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) V[i++] = f(o[0] + x * res, o[1] + y * res, o[2] + z * res);
  const id = new Int32Array(nx * ny * nz).fill(-1), C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], base = G.p.length / 3, N3 = []; let cnt = 0; G.alive ||= []; G.seq ||= []; G.done ||= 0;
  while (G.done < base) { G.seq.push(G.done); G.alive.push(0, 0, 0, 0, 0, 0, 0); G.done++; }
  const nm = new THREE.Matrix3().getNormalMatrix(G.m), e = res * .5;
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const c = x + nx * (y + ny * z); let neg = 0; for (const q of C) if (V[c + q] < 0) neg++; if (!neg || neg === 8) continue; let sx = 0, sy = 0, sz = 0, m = 0;
    for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) if (!(a & b)) { const u = V[c + C[a]], v = V[c + C[a | b]]; if ((u < 0) === (v < 0)) continue; const t = u / (u - v); sx += (a & 1) + (b === 1 ? t : 0); sy += (a >> 1 & 1) + (b === 2 ? t : 0); sz += (a >> 2 & 1) + (b === 4 ? t : 0); m++; }
    let X = o[0] + (x + sx / m) * res, Y = o[1] + (y + sy / m) * res, Z = o[2] + (z + sz / m) * res; const d = f(X, Y, Z), w = who, w2 = alt, gp = gap; let gx = f(X + e, Y, Z) - f(X - e, Y, Z), gy = f(X, Y + e, Z) - f(X, Y - e, Z), gz = f(X, Y, Z + e) - f(X, Y, Z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    const mv = Math.max(-res * .5, Math.min(res * .5, d)); X -= gx * mv; Y -= gy * mv; Z -= gz * mv; id[c] = base + cnt++; N3.push(gx, gy, gz);
    _v.set(X, Y, Z).applyMatrix4(G.m); G.p.push(_v.x, _v.y, _v.z); _v.set(gx, gy, gz).applyMatrix3(nm).normalize(); G.n.push(_v.x, _v.y, _v.z);
    let kc = w.c; if (w2 && w2.c !== w.c && gp < res * (opt.edge || 1.4)) kc = mix2(w.c, w2.c, .5 - gp / res / 2 / (opt.edge || 1.4)); const k = lin(opt.paint ? opt.paint(X, Y, Z, w.c, gy, kc) || kc : kc), sh = (opt.flat ? 1 : .86 + .14 * sm(-.9, .35, gy)) * (opt.shade ? opt.shade(X, Y, Z) : 1); G.c.push(k.r * sh, k.g * sh, k.b * sh); G.g.push(6);
    const j = w.b; if (!j) G.alive.push(0, 0, 0, 0, 0, 0, 0); else if (j.t >= 10) G.alive.push(j.y, j.z, j.t, j.all ? 1 : sm(0, j.l, j.t < 20 ? Math.hypot(Y - j.y, Z - j.z) * (Z > j.z ? 1 : 0) : j.y - Y), 0, 0, j.g || 0); else G.alive.push(j.y, j.z, j.t, sm(j.y + .05, j.y - j.f, Y), j.ky, j.kz, sm(j.ky + .05, j.ky - .06, Y) * j.k);
  }
  G.done += cnt; const S1 = [1, nx, nx * ny];
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const c = x + nx * (y + ny * z); for (let a = 0; a < 3; a++) { if ((V[c] < 0) === (V[c + S1[a]] < 0)) continue; const u = S1[(a + 1) % 3], v = S1[(a + 2) % 3], q = [id[c], id[c - u], id[c - u - v], id[c - v]]; if (V[c] >= 0) q.reverse(); G.seq.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  return G;
}
const cap = (x0, y0, z0, x1, y1, z1, r0, r1, o) => [[x0, y0, z0], [x1, y1, z1], r0, r1, o], blob = (x, y, z, r, s, o) => [[x, y, z], [x, y, z], r, r, { ...o, s }];
const wob = (x, y, z) => Math.sin(x * 5.1 + Math.sin(z * 3.3) * 1.4) + Math.sin(z * 4.3 + y * 3.7 + 1.3) + Math.sin(y * 5.7 - x * 2.9 + .6);
const mix2 = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.round(t * 10) / 10).getHexString();
// glänzendes Auge: weiß, Iris, Pupille, Lichtpunkt; dir = Blickrichtung zur Seite (Tiere)
function eye(G, x, y, z, r, iris, ry = 0, white = '#f4f1ea', j) {
  const b = (px, py, pz, q, c) => sculptBall(G, x + Math.sin(ry) * pz + Math.cos(ry) * px, y + py, z + Math.cos(ry) * pz - Math.sin(ry) * px, q, c, j); b(0, 0, 0, r, white); b(0, 0, r * .34, r * .76, iris); if (FINE) { b(0, 0, r * .62, r * .5, '#0d0b0b'); b(r * .24, r * .3, r * .86, r * .17, '#ffffff'); }
}
function sculptBall(G, x, y, z, r, c, j, sy = 1) { const n0 = G.p.length / 3; G.alive ||= []; G.seq ||= []; G.done ||= 0; while (G.done < n0) { G.seq.push(G.done++); G.alive.push(0, 0, 0, 0, 0, 0, 0); } G.ball(x, y, z, r, c, 6, sy, FINE ? r < .02 ? 1 : 2 : 0); const n1 = G.p.length / 3; while (G.done < n1) { G.seq.push(G.done++); j ? G.alive.push(j.y, j.z, j.t, 1, 0, 0, j.g || 0) : G.alive.push(0, 0, 0, 0, 0, 0, 0); } }
Geo.prototype.build = (old => function () { const b = old.call(this); if (!this.alive) return b; const n = this.p.length / 3; while (this.done < n) { this.seq.push(this.done++); this.alive.push(0, 0, 0, 0, 0, 0, 0); } const A = new Float32Array(n * 4), K = new Float32Array(n * 3); for (let i = 0; i < n; i++) { for (let q = 0; q < 4; q++) A[i * 4 + q] = this.alive[i * 7 + q]; for (let q = 0; q < 3; q++) K[i * 3 + q] = this.alive[i * 7 + 4 + q]; } b.setAttribute('aA', new THREE.BufferAttribute(A, 4)); b.setAttribute('aB', new THREE.BufferAttribute(K, 3)); b.setIndex(this.seq); return b; })(Geo.prototype.build);

// ---------- Bewegung ----------
// Gelenke stecken in den Ecken des Netzes: Beine und Arme schwingen, Köpfe gehen zum Fressen runter, Schwänze wedeln.
const MOVE = `attribute vec4 aA; attribute vec3 aB;
  #ifdef PED
    attribute vec2 aI;
  #endif
  vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
  void move(inout vec3 p, inout vec3 n, float h, float t) {
    if (aA.w <= 0.) return; float ph = 0., am = 0.;
    #ifdef PED
      ph = aI.x; am = aI.y;
    #endif
    if (aA.z < 9.) { float f = ph + aA.z, k = aB.z * (aB.z < 0. ? .35 + .5 * max(0., -sin(f)) : 1.5 * max(0., -cos(f))) * am; p.yz = rot2(p.yz - aB.xy, k) + aB.xy; n.yz = rot2(n.yz, k); float a = sin(f) * am * aA.w; p.yz = rot2(p.yz - aA.xy, a) + aA.xy; n.yz = rot2(n.yz, a); }
    else if (aA.z < 15.) { float g = smoothstep(.15, .6, sin(t * .23 + h * 40.)), a = (g * aB.z + sin(t * 1.3 + h * 20.) * .035 + g * sin(t * 5. + h * 9.) * .02) * aA.w; p.yz = rot2(p.yz - aA.xy, a) + aA.xy; n.yz = rot2(n.yz, a); }
    else { float a = sin(t * aB.z + h * 30.) * .3 * aA.w; p.xy = rot2(p.xy - vec2(0., aA.x), a) + vec2(0., aA.x); n.xy = rot2(n.xy, a); }
  }`;
function aliveMat(m, ped) {
  const old = m.onBeforeCompile; m.defines = { ...m.defines, ...(ped ? { PED: 1 } : {}) }; m.customProgramCacheKey = () => 'lebt' + m.type + ped + m.side;
  m.onBeforeCompile = s => {
    old.call(m, s); s.uniforms.uTime = U.uTime; const own = !/uniform float uTime/.test(s.vertexShader);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (own ? 'uniform float uTime;\n' : '') + MOVE);
    const H = `vec3 mvP = position, mvN = vec3(0., 1., 0.); float mvH = 0.;
      #ifdef USE_INSTANCING
        mvH = fract(sin(dot(floor(instanceMatrix[3].xz * 2.), vec2(12.9898, 78.233))) * 43758.5453);
      #endif
      `;
    if (m.isMeshDepthMaterial) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', H + 'move(mvP, mvN, mvH, uTime); vec3 transformed = mvP;');
    else s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', H + 'mvN = normal; move(mvP, mvN, mvH, uTime); vec3 objectNormal = mvN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = mvP;');
  }; return m;
}
const BEAST = aliveMat(makeMat(), 0), PEDMAT = aliveMat(makeMat(), 1), ROOMPED = aliveMat(new THREE.MeshLambertMaterial({ vertexColors: true }), 1);
const depthOf = ped => aliveMat(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), ped), BEASTDEPTH = depthOf(0), PEDDEPTH = depthOf(1);
// Gruppe gleicher Menschen; jeder hat eigene Schritte: aI = [Schrittphase, Schwung]
function crowd(geo, max, mat = PEDMAT) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', a); const m = new THREE.InstancedMesh(g, mat, max); m.customDepthMaterial = PEDDEPTH; m.steps = a; m.frustumCulled = false; return m; }

// ---------- Mensch ----------
// L: { f Frau, kid, skin, hair, style kurz|bob|lang|dutt|glatze|zopf, shirt, legs, skirt, long Ärmel, jacket, beard, shoes, eyes, glasses, one eine Farbe für Statuen }
function human(G, L) {
  const q = L.one, C = c => q || c, skin = C(L.skin), dark = C(mix2(L.skin, '#5a2a1c', .25)), f = L.f ? 1 : 0, kid = L.kid ? 1 : 0, shirt = C(L.shirt), legs = C(L.legs), shoes = C(L.shoes || '#2c2a2a'), hair = C(L.hair), sw = (f ? .138 : .16) - kid * .015, hip = f ? .098 : .09, hs = kid ? 1.4 : 1;
  const leg = [1, -1].map(s => ({ y: .9, z: 0, t: s > 0 ? 0 : Math.PI, f: .14, ky: .49, kz: 0, k: 1 })), arm = [1, -1].map(s => ({ y: 1.4, z: -.01, t: s > 0 ? Math.PI : 0, f: .1, ky: 1.12, kz: -.01, k: -1 }));
  const two = fn => [1, -1].flatMap((s, i) => fn(s, i));
  // Schuhe
  sculpt(G, two((s, i) => [cap(s * .088, .06, -.045, s * .098, .042, .125, .048, .04, { b: leg[i], s: [.95, 1, 1] }), cap(s * .086, .13, -.03, s * .087, .07, -.03, .042, .048, { b: leg[i] })]), .021, shoes, { k: .04, k2: 1, paint: q || L.swim ? 0 : (x, y) => y < .026 ? '#e8e4dc' : 0 });
  // Beine und Hose oder Rock
  if (L.skirt) { sculpt(G, two((s, i) => [cap(s * .085, .62, 0, s * .086, .47, .008, .066, .048, { b: leg[i] }), cap(s * .086, .47, .006, s * .087, .33, -.018, .048, .053, { b: leg[i] }), cap(s * .087, .33, -.018, s * .087, .1, -.024, .053, .033, { b: leg[i] })]), .024, skin, { coarse: 1.7, k2: 1 }); sculpt(G, [cap(0, 1.0, 0, 0, .5, 0, .128, .2, { s: [1.06, 1, .82] }), blob(0, -4.45, 0, 5, [1, 1, 1], { cut: 1, k: .012 })], .03, legs, { shade: (x, y, z) => .88 + .12 * Math.sin(Math.atan2(z, x) * 11) }); }
  else if (L.swim) { // Badehose, Beine frei
    sculpt(G, two((s, i) => [cap(s * hip, .85, -.005, s * .09, .5, .004, .076, .054, { b: leg[i] }), cap(s * .09, .5, .004, s * .087, .33, -.018, .054, .055, { b: leg[i] }), cap(s * .087, .33, -.018, s * .087, .1, -.024, .055, .036, { b: leg[i] })]), .024, skin, { coarse: 1.7, k2: 1 });
    sculpt(G, [blob(0, .94, -.012, .14, [1.05, .8, .82]), ...two((s, i) => [cap(s * hip, .87, -.005, s * .092, .68, .002, .09, .088, { b: leg[i] })])], .025, legs, { k: .03 });
  } else sculpt(G, [blob(0, .94, -.012, .142, [f ? 1.12 : 1.02, .8, .82]), ...two((s, i) => [cap(s * hip, .87, -.005, s * .092, .5, .004, .09, .067, { b: leg[i] }), cap(s * .092, .5, .004, s * .088, .34, -.02, .066, .062, { b: leg[i] }), cap(s * .088, .34, -.02, s * .087, .1, -.024, .062, .06, { b: leg[i] }), ...(f ? [blob(s * .06, .92, -.05, .085, [1, 1, 1])] : [])])], .026, legs, { k: .035, shade: (x, y, z) => (y > .985 ? .6 : 1) * (.96 + .04 * Math.sin(y * 60 + x * 30)) });
  // Oberkörper mit Ärmeln
  const le = L.long || L.jacket ? 1 : 0, coat = L.jacket ? C(L.jacket) : shirt, ja = L.jacket ? .01 : 0, fold = (x, y) => .95 + .05 * Math.sin(y * 42 + Math.sin(x * 25) * 2);
  const trunk = g => [cap(0, 1.055, 0, 0, 1.16, 0, (f ? .117 : .128) + g, (f ? .106 : .128) + g, { s: [1.1, 1, .82] }), cap(0, 1.16, 0, 0, 1.31, -.002, (f ? .106 : .128) + g, (f ? .122 : .138) + g, { s: [1.12, 1, .8] }), cap(0, 1.4, -.01, 0, 1.462, -.004, .07 + g * .6, .06 + g * .4), ...(f && !kid ? two(s => [blob(s * .052, 1.275, .068, .044 + g, [1.1, 1, .8])]) : two(s => [blob(s * .06, 1.31, .055, .064 + g, [1, .8, .6])]))];
  if (L.jacket) sculpt(G, trunk(0), .028, shirt, { k: .045 });
  sculpt(G, [...trunk(ja), cap(-sw + .02, 1.405, -.012, sw - .02, 1.405, -.012, .055 + ja * .5, .055 + ja * .5), ...(ja ? [cap(0, 1.1, 0, 0, .93, 0, .13, .147, { s: [1.1, 1, .84] }), blob(0, -4.13, 0, 5, [1, 1, 1], { cut: 1, k: .012 }), cap(0, 1.5, .15, 0, 1.14, .157, .094, .074, { cut: 1, k: .012 }), cap(0, 1.14, .157, 0, .8, .168, .074, .088, { cut: 1, k: .012 })] : []),
    ...two((s, i) => [cap(s * sw, 1.395, -.01, s * (sw + .035), 1.13, -.02, .055, le ? .045 : .052, { b: arm[i] }), ...(le ? [cap(s * (sw + .035), 1.13, -.02, s * (sw + .045), .92, .03, .045, .037, { b: arm[i] })] : [])])], ja ? .0195 : .024, coat, { k: .04, paint: q || !L.stripes ? 0 : (x, y, z, c) => y < 1.38 ? mix2(c, L.stripes, sm(-.1, .6, Math.sin(y * 70))) : c, shade: fold });
  // Unterarme und Hände mit Fingern
  sculpt(G, two((s, i) => { const x = sw + .045, o = { b: arm[i] }; return [cap(s * (sw + .032), le ? .95 : 1.18, le ? .02 : -.018, s * x, .9, .032, le ? .027 : .043, .026, o), blob(s * (x + .003), .845, .04, .044, [.52, 1.05, .9], o), ...(FINE ? [0, 1, 2, 3].map(n => cap(s * (x + .004), .815, .012 + n * .019, s * (x - .008), .765 - (n === 1 || n === 2 ? .012 : 0), .02 + n * .017, .0105, .0085, { b: arm[i], k: .008 })) : [blob(s * x, .79, .04, .034, [.5, 1.1, 1], o)]), cap(s * (x - .008), .86, .07, s * (x - .018), .81, .088, .0125, .0095, { b: arm[i], k: .015 })]; }), .0135, skin, { k: .025, coarse: 3 });
  // Kopf: hs vergrößert ihn bei Kindern
  const hx = v => v * hs, hy = v => 1.5 + (v - 1.5) * hs + kid * .015, hz = v => v * hs, h = (x, y, z, r, s, o) => blob(hx(x), hy(y), hz(z), r * hs, s, o), c2 = (x0, y0, z0, x1, y1, z1, r0, r1, o) => cap(hx(x0), hy(y0), hz(z0), hx(x1), hy(y1), hz(z1), r0 * hs, r1 * hs, o), jaw = f || kid ? .054 : .062, lip = C(f ? mix2(L.skin, '#a8323a', L.skin === '#6e472e' ? .4 : .55) : mix2(L.skin, '#9a4038', .5)), warm = C(mix2(L.skin, '#d8503c', .16));
  sculpt(G, [cap(0, 1.4, -.012, 0, 1.56 + kid * .03, -.006, f || kid ? .046 : .056, f || kid ? .046 : .054), h(0, 1.668, -.012, .1, [.8, 1.02, .98]), h(0, 1.612, .022, jaw + .012, [.92, 1.02, .98], { k: .05 }), h(0, 1.566, .056, f || kid ? .02 : .026, [1.15, .8, .9], { k: .035 }), ...two(s => [h(s * .043, 1.622, .055, .026, [1, .9, .8], { k: .035, c: warm }), c2(s * .012, 1.69, .083, s * .046, 1.689, .068, .009, .007, { k: .02 }), h(s * .0315, 1.662, .099, .0195, [1.15, .72, 1], { cut: 1, k: .014 })]),
    c2(0, 1.678, .083, 0, 1.634, .105, .0085, .0118, { k: .016 }), h(0, 1.631, .107, .0125, [1, .85, .9], { k: .012, c: warm }), ...two(s => [h(s * .0115, 1.629, .098, .0078, [1, .85, 1], { k: .01 }), h(s * .083, 1.648, -.012, .024, [.32, 1.15, .72], { k: .012, c: warm }), h(s * .092, 1.65, -.006, .011, [.5, 1.2, .8], { cut: 1, k: .008 })]),
    ...two(s => [c2(s * .001, 1.6015, .0872, s * .0235, 1.6045, .0795, .0052, .0036, { k: .008, c: lip }), c2(s * .001, 1.5945, .0862, s * .019, 1.6, .0805, .0058, .004, { k: .008, c: lip })])], .0088, skin, { k: .04, coarse: 3.2, edge: .5, paint: q ? 0 : (x, y, z, c) => L.beard && c !== lip ? mix2(c, L.hair, .72 * sm(-.012, .012, z) * sm(1.626, 1.608, y + Math.abs(x) * -.12) * sm(1.532, 1.55, y)) : 0 });
  // Augen, Lider, Brauen
  for (const s of [1, -1]) { const X = hx(s * .0315), Y = hy(1.661), Z = hz(.0735); if (q) sculptBall(G, X, Y, Z, .0145 * hs, q); else eye(G, X, Y, Z, .0148 * hs, L.eyes || '#5b3a22');
    if (FINE) { sculpt(G, [cap(X - .0125 * hs, Y + .0068 * hs, Z + .0095 * hs, X + .0125 * hs, Y + .0068 * hs, Z + .0095 * hs, .0045 * hs, .0045 * hs), blob(X, Y + .0095 * hs, Z + .0095 * hs, .0062 * hs, [1.5, .7, 1])], .005, q || (f ? mix2(L.skin, '#2a1510', .7) : dark), { k: .006 }); sculpt(G, [cap(hx(s * .016), hy(1.689), hz(.092), hx(s * .034), hy(1.6935), hz(.087), .0042 * hs, .0046 * hs), cap(hx(s * .034), hy(1.6935), hz(.087), hx(s * .05), hy(1.6875), hz(.072), .0046 * hs, .003 * hs)], .005, C(mix2(L.hair, '#1a1210', .35)), { k: .004 }); } }
  if (L.glasses && FINE) for (const s of [1, -1]) { G.ring(hx(s * .033), hy(1.66), hz(.103), .021 * hs, .0022, '#22242a', 6, 18); G.box(hx(s * .058), hy(1.665), hz(.045), .003, .004, .1 * hs, '#22242a', 6); }
  // Haare
  const st = L.style; if (st !== 'glatze') {
    const H = [h(0, 1.69, -.026, .099, [.86, .98, 1]), h(0, 1.735, .012, .074, [.98, .62, 1.02]), h(0, 1.65, -.055, .072, [1, 1, .8])]; if (st === 'kurz') H.push(c2(.03, 1.755, .055, -.045, 1.742, .06, .021, .017), ...two(s => [c2(s * .073, 1.7, .005, s * .077, 1.655, .008, .016, .008)]));
    else H.push(...two(s => [c2(s * .03, 1.752, .052, s * .07, 1.7, .044, .022, .02), c2(s * .072, 1.7, .02, s * .084, st === 'bob' || st === 'lang' ? 1.6 : 1.66, st === 'dutt' || st === 'zopf' ? -.03 : .005, .022, .018)]));
    if (st === 'bob') H.push(c2(-.05, 1.6, -.05, .05, 1.6, -.05, .045, .045)); if (st === 'lang') H.push(c2(-.035, 1.6, -.062, -.045, 1.38, -.085, .05, .034), c2(.035, 1.6, -.062, .045, 1.38, -.085, .05, .034)); if (st === 'dutt') H.push(h(0, 1.765, -.085, .042, [1, 1, 1], { k: .012 })); if (st === 'zopf') H.push(h(0, 1.7, -.125, .026, [1, 1, 1], { k: .02 }), c2(0, 1.69, -.14, 0, 1.5, -.13, .03, .012, { k: .02 }));
    H.push(h(0, 1.638, .098, .064, [1.02, 1.12, .95], { cut: 1, k: .014 })); sculpt(G, H, .0125, hair, { k: .03, coarse: 2.6, bump: FINE ? .0022 : 0, noise: (x, y, z) => Math.sin(Math.atan2(x, z + .02) * 26 + y * 24), shade: (x, y, z) => .84 + .16 * Math.sin(Math.atan2(x, z + .02) * 26 + y * 24) });
  }
  return G;
}

// ---------- Tiere ----------
// vier Beine: [x, Hüfte y, Hüfte z, Knie y, Knie z, Fessel z, Dicke oben, Knie, Fessel, Huf]
function paws(v, h, z, r, hoof, c, o = {}) { return [1, -1].flatMap(s => [cap(s * v, h[0], z[0], s * v, h[1], z[1], r[0], r[1], o), cap(s * v, h[1], z[1], s * v, h[2], z[2], r[1] * .92, r[2], o), cap(s * v, h[2], z[2], s * v, hoof * .8, z[2] + hoof * .5, r[2], hoof, { ...o, c })]); }
const BEASTS = {
  kuh(G) {
    const w = '#f1ede4', d = '#2a211d', pink = '#d9a08f', H = { y: 1.16, z: .72, t: 10, l: .34, g: .95 }, Ha = { ...H, all: 1 }, T1 = { y: 1.25, z: -1.02, t: 20, l: .5, g: 1.6 };
    const spots = (x, y, z) => sm(.3, .5, wob(x * .8 + .4, y * .8 + .5, z * .85 + 1.9));
    sculpt(G, [cap(0, 1.02, -.6, 0, .99, .45, .36, .34, { s: [.88, 1, 1] }), blob(0, .84, -.08, .35, [.98, .85, 1.25]), blob(0, 1.13, -.74, .25, [1.05, .85, 1]), blob(0, 1.1, .5, .25, [.8, 1.12, 1]), blob(0, .82, .66, .2, [.75, 1, 1]), ...[1, -1].map(s => blob(s * .17, 1.27, -.72, .07, [1, .8, 1.3])), cap(0, 1.29, -.9, 0, 1.3, .5, .05, .06),
      cap(0, 1.12, .66, 0, 1.3, 1.02, .235, .15, { s: [.72, 1.1, 1], b: H }), ...paws(.2, [.9, .47, .17], [.52, .54, .53], [.15, .07, .047], .062, '#3a322d'), ...paws(.2, [.98, .5, .17], [-.68, -.84, -.78], [.2, .07, .047], .062, '#3a322d'), ...[1, -1].map(s => cap(s * .2, .9, -.66, s * .2, .66, -.62, .17, .09))], .046, w, { k: .11, paint: (x, y, z, c) => c === w && y > .42 ? mix2(w, d, spots(x, y, z)) : 0, coarse: 2 });
    sculpt(G, [cap(0, 1.33, 1.05, 0, 1.36, 1.13, .13, .115, { s: [.95, 1, 1], b: Ha }), cap(0, 1.34, 1.16, 0, 1.17, 1.43, .108, .078, { s: [.92, 1, 1], b: Ha }), blob(0, 1.145, 1.455, .083, [1.12, .82, .85], { b: Ha, c: pink }), blob(0, 1.24, 1.16, .1, [.85, 1, 1.1], { b: Ha }), blob(0, 1.095, 1.42, .05, [1.2, .7, 1], { b: Ha, c: pink }), ...[1, -1].flatMap(s => [cap(s * .1, 1.385, 1.09, s * .27, 1.35, 1.05, .034, .045, { s: [1, .8, .5], b: Ha, k: .03 }), cap(s * .085, 1.39, 1.15, s * .1, 1.36, 1.2, .025, .022, { b: Ha, k: .03 }), blob(s * .04, 1.165, 1.53, .017, [1, .8, 1], { cut: 1, k: .012 })])], .022, w, { k: .05, coarse: 2.6, paint: (x, y, z, c) => c === pink ? 0 : mix2(d, w, sm(.012, -.012, Math.abs(x) - (.035 + sm(1.32, 1.2, y) * .07))) });
    sculpt(G, [1, -1].flatMap(s => [cap(s * .07, 1.44, 1.1, s * .16, 1.5, 1.12, .03, .024, { b: Ha }), cap(s * .16, 1.5, 1.12, s * .185, 1.6, 1.17, .024, .009, { b: Ha })]), .017, '#d9cba8', { k: .02 });
    for (const s of [1, -1]) { eye(G, s * .098, 1.325, 1.215, .027, '#2b1a10', s * 1.0, '#1c120c', Ha); if (FINE) sculptBall(G, s * .043, 1.168, 1.516, .013, '#3a1f1c', Ha); }
    sculpt(G, [blob(0, .66, -.42, .15, [1, .8, 1.1]), ...[1, -1].flatMap(s => [-.48, -.34].map(z => cap(s * .06, .58, z, s * .065, .5, z, .022, .015)))], .032, pink, { k: .03 });
    sculpt(G, [cap(0, 1.27, -.97, 0, 1.12, -1.07, .035, .026, { b: T1 }), cap(0, 1.12, -1.07, 0, .68, -1.07, .024, .017, { b: T1 }), cap(0, .68, -1.07, 0, .47, -1.06, .042, .02, { b: T1, c: d })], .024, w, { k: .03 });
  },
  pferd(G, c) {
    const dk = mix2(c, '#17100d', .72), mane = c === '#e9d9bd' ? '#f7efdf' : '#221814', H = { y: 1.24, z: .6, t: 10, l: .4, g: 1.05 }, Ha = { ...H, all: 1 }, T1 = { y: 1.3, z: -.86, t: 20, l: .5, g: 1.1 };
    sculpt(G, [cap(0, 1.13, -.5, 0, 1.1, .4, .285, .275, { s: [.86, 1, 1] }), blob(0, 1.16, -.6, .29, [.9, .98, 1]), blob(0, 1.17, .42, .26, [.76, 1.12, .95]), blob(0, 1.03, .58, .18, [.85, 1, .9]), cap(0, 1.34, .3, 0, 1.32, -.1, .08, .07), cap(0, 1.17, .5, 0, 1.52, .84, .225, .135, { s: [.6, 1.05, 1], b: H }), cap(0, 1.52, .84, 0, 1.73, .98, .13, .105, { s: [.65, 1, 1], b: Ha }),
      ...paws(.15, [.98, .52, .17], [.47, .5, .47], [.13, .062, .04], .058, '#2b2522'), ...paws(.16, [1.04, .56, .17], [-.6, -.76, -.7], [.18, .062, .042], .058, '#2b2522'), ...[1, -1].map(s => cap(s * .13, 1.0, -.58, s * .14, .84, -.56, .17, .1))], .043, c, { k: .1, coarse: 2, paint: (x, y, z, k) => k !== c ? 0 : mix2(c, dk, sm(.55, .32, y)) });
    sculpt(G, [cap(0, 1.75, 1.0, 0, 1.68, 1.12, .1, .092, { s: [.78, 1, 1], b: Ha }), cap(0, 1.67, 1.13, 0, 1.44, 1.38, .085, .058, { s: [.82, 1, 1], b: Ha }), blob(0, 1.405, 1.41, .062, [.95, .95, 1], { b: Ha }), blob(0, 1.61, 1.06, .085, [.7, 1, 1], { b: Ha }), ...[1, -1].flatMap(s => [cap(s * .045, 1.83, .97, s * .055, 1.94, .985, .028, .008, { s: [1, 1, .7], b: Ha, k: .02 }), blob(s * .042, 1.42, 1.46, .015, [.7, 1, 1], { cut: 1, k: .01 })])], .02, c, { k: .05, coarse: 2.6, paint: (x, y, z) => y < 1.45 ? mix2(c, dk, sm(1.46, 1.38, y) * .8) : c === '#8a5a34' && z > 1.09 && y > 1.45 ? mix2(c, '#f4efe6', sm(.03, .012, Math.abs(x)) * sm(1.46, 1.5, y)) : 0 });
    for (const s of [1, -1]) { eye(G, s * .072, 1.685, 1.145, .024, '#2b1a10', s * 1.1, '#1a100b', Ha); }
    const M = [cap(0, 1.86, 1.03, 0, 1.74, 1.13, .028, .014, { b: Ha }), cap(0, 1.86, .95, 0, 1.68, .82, .045, .055, { b: Ha, s: [.6, 1, 1] }), cap(0, 1.68, .82, 0, 1.42, .48, .058, .045, { b: H, s: [.55, 1, 1] }), cap(.045, 1.72, .84, .1, 1.4, .62, .045, .05, { b: H, s: [.55, 1, 1] })]; sculpt(G, M, .028, mane, { k: .04, bump: .008, noise: (x, y, z) => Math.sin(z * 55 + y * 40), shade: (x, y, z) => .85 + .15 * Math.sin(z * 55 + y * 40) });
    sculpt(G, [cap(0, 1.32, -.86, 0, 1.18, -1.0, .045, .06, { b: T1 }), cap(0, 1.18, -1.0, 0, .62, -1.03, .07, .055, { b: T1 }), cap(0, .62, -1.03, 0, .42, -1.0, .055, .018, { b: T1 })], .032, mane, { k: .05, bump: .008, noise: (x, y, z) => Math.sin(x * 70 + z * 60), shade: (x, y, z) => .85 + .15 * Math.sin(x * 70 + z * 60) });
  },
  schaf(G) {
    const wool = '#efe8d8', d = '#3a322d', H = { y: .72, z: .36, t: 10, l: .15, g: .95 }, Ha = { ...H, all: 1 };
    sculpt(G, [...paws(.12, [.45, .27, .1], [.27, .28, .27], [.075, .04, .028], .035, '#1f1a18'), ...paws(.12, [.48, .29, .1], [-.3, -.37, -.33], [.09, .042, .028], .035, '#1f1a18')], .026, d, { k: .03 });
    const curl = (x, y, z) => Math.sin(x * 38 + Math.sin(y * 21) * 1.5) * Math.sin(y * 36 + z * 9) * Math.sin(z * 37 + Math.sin(x * 19) * 1.5);
    sculpt(G, [cap(0, .64, -.24, 0, .65, .24, .275, .255, { s: [.95, 1, 1] }), blob(0, .66, -.34, .235, [1, 1, 1]), blob(0, .7, .32, .2, [.95, 1.05, 1]), cap(0, .74, .36, 0, .84, .47, .15, .11, { b: H }), blob(0, .62, -.58, .065, [1, 1.3, .8])], .03, wool, { k: .08, bump: .026, noise: curl, shade: (x, y, z) => .84 + .16 * curl(x, y, z), coarse: 2 });
    sculpt(G, [cap(0, .87, .52, 0, .78, .68, .078, .05, { s: [.9, 1, 1], b: Ha }), blob(0, .77, .69, .046, [1.05, .85, 1], { b: Ha }), ...[1, -1].map(s => cap(s * .06, .9, .5, s * .165, .86, .49, .02, .026, { s: [1, .8, .5], b: Ha, k: .02 }))], .016, d, { k: .03 }); sculpt(G, [blob(0, .95, .49, .07, [1.05, .75, 1], { b: Ha })], .022, wool, { bump: .014, noise: curl });
    for (const s of [1, -1]) eye(G, s * .062, .868, .575, .0155, '#c9a24a', s * .95, '#d9b45a', Ha);
  },
  hund(G, c) {
    const lt = c === '#2e3138' ? '#a8703c' : mix2(c, '#f6e8d0', .6), dk = mix2(c, '#17100c', .55), H = { y: .47, z: .24, t: 10, l: .12, g: .12 }, Ha = { ...H, all: 1 }, T1 = { y: .5, z: -.32, t: 20, l: .01, g: 9, all: 1 };
    sculpt(G, [cap(0, .42, .16, 0, .44, -.24, .12, .09, { s: [.85, 1.05, 1] }), blob(0, .39, .2, .115, [.8, 1.1, .9], { c: lt }), blob(0, .43, -.26, .095, [.9, 1, 1]), cap(0, .47, .24, 0, .61, .33, .085, .065, { s: [.9, 1, 1], b: H }), ...paws(.07, [.38, .2, .055], [.19, .17, .18], [.05, .028, .021], .027, lt), ...paws(.075, [.42, .22, .055], [-.26, -.33, -.3], [.075, .027, .021], .027, lt), cap(0, .49, -.31, 0, .6, -.43, .026, .024, { b: T1 }), cap(0, .6, -.43, 0, .7, -.45, .026, .01, { b: T1, c: lt })], .02, c, { k: .045, paint: (x, y, z, k) => k === c && z < .14 && z > -.35 ? mix2(c, dk, sm(.46, .53, y) * sm(.14, .06, z)) : 0, coarse: 2 });
    sculpt(G, [blob(0, .67, .36, .074, [.95, .92, 1.02], { b: Ha }), cap(0, .65, .41, 0, .63, .5, .042, .031, { s: [.95, .95, 1], b: Ha, c: lt }), cap(0, .615, .42, 0, .605, .485, .026, .02, { b: Ha, c: lt }), ...[1, -1].flatMap(s => [blob(s * .038, .635, .4, .03, [1, 1, 1], { b: Ha, c: lt }), cap(s * .052, .725, .335, s * .085, .645, .35, .024, .026, { s: [.55, 1, 1], b: Ha, c: dk, k: .016 }), blob(s * .029, .688, .424, .012, [1, 1, 1], { b: Ha, k: .02 })])], .0105, c, { k: .028, coarse: 2.6 });
    sculptBall(G, 0, .649, .53, .0155, '#141212', Ha, .8); for (const s of [1, -1]) eye(G, s * .032, .676, .418, .0125, '#4a2c16', s * .35, '#2a1a10', Ha);
  },
  katze(G, c) {
    const lt = mix2(c, '#fff8ea', .65), dk = mix2(c, '#17100c', .45), H = { y: .27, z: .13, t: 10, l: .08, g: .1 }, Ha = { ...H, all: 1 }, T1 = { y: .28, z: -.2, t: 20, l: .01, g: 1.5, all: 1 }, tab = (x, y, z, k) => k === c && c !== '#f4f2ec' && Math.sin(z * 75 + Math.sin(y * 30)) > .45 && y > .17 ? dk : 0;
    sculpt(G, [cap(0, .24, .1, 0, .245, -.15, .062, .064, { s: [.9, 1.05, 1] }), blob(0, .235, .13, .055, [.85, 1.1, 1], { c: lt }), cap(0, .27, .13, 0, .34, .18, .045, .04, { b: H }), ...paws(.036, [.21, .11, .03], [.11, .1, .105], [.027, .0155, .0125], .0165, lt), ...paws(.04, [.23, .12, .03], [-.15, -.185, -.165], [.045, .0155, .0125], .0165, lt), cap(0, .28, -.2, 0, .3, -.32, .016, .015, { b: T1 }), cap(0, .3, -.32, 0, .44, -.38, .015, .014, { b: T1 }), cap(0, .44, -.38, 0, .5, -.35, .014, .009, { b: T1, c: dk })], .0125, c, { k: .028, paint: tab, coarse: 2 });
    sculpt(G, [blob(0, .375, .2, .05, [1.02, .9, .95], { b: Ha }), blob(0, .357, .242, .017, [1.4, .85, 1], { b: Ha, c: lt }), ...[1, -1].map(s => cap(s * .03, .405, .19, s * .037, .447, .185, .02, .004, { s: [1, 1, .55], b: Ha, k: .01 }))], .0072, c, { k: .018, coarse: 2.6, paint: (x, y, z, k) => k === c && c !== '#f4f2ec' && y > .39 && z > .2 && Math.sin(x * 330) > .3 ? dk : 0 });
    sculptBall(G, 0, .364, .26, .0055, '#d98a86', Ha, .7); for (const s of [1, -1]) { eye(G, s * .021, .382, .235, .0105, '#8fb03a', s * .3, '#a8c24a', Ha); if (FINE) for (const v of [-1, 0, 1]) G.at(s * .045, .358 + v * .006, .246, 0, g => g.box(0, 0, 0, .05, .0011, .0011, '#f4f0e6', 6), 0, s * v * .16); }
  },
  huhn(G) {
    const w = '#f2ebdc', r = '#c4261f', br = '#b8763a', H = { y: .32, z: .09, t: 10, l: .06, g: 1.15 }, Ha = { ...H, all: 1 };
    sculpt(G, [cap(0, .235, -.06, 0, .25, .06, .108, .1, { s: [.88, 1, 1] }), blob(0, .24, .1, .078, [.9, 1.1, 1]), cap(0, .29, .1, 0, .425, .15, .062, .036, { b: H }), blob(0, .445, .158, .039, [.9, 1, 1.02], { b: Ha }), ...[-1, 0, 1].map(s => cap(s * .012, .3, -.12, s * .045, .43 - Math.abs(s) * .03, -.2, .042, .018, { s: [.7, 1, 1], c: br })), ...[1, -1].map(s => cap(s * .085, .27, .05, s * .078, .225, -.13, .052, .024, { s: [.45, 1, 1], c: mix2(w, br, .45), k: .012 }))], .0145, w, { k: .035, coarse: 2, bump: .003, noise: (x, y, z) => Math.sin(y * 120 + Math.sin(z * 60) * 2), shade: (x, y, z) => .93 + .07 * Math.sin(y * 120 + Math.sin(z * 60) * 2) });
    sculpt(G, [.135, .158, .18].map((z, i) => blob(0, .488 + (i === 1 ? .008 : 0), z, .0145, [.5, 1.3, .9], { b: Ha })).concat([1, -1].map(s => blob(s * .012, .41, .19, .012, [.6, 1.4, .8], { b: Ha })), [blob(0, .478, .16, .014, [.5, .8, 2.2], { b: Ha })]), .0065, r, { k: .01 }); sculpt(G, [cap(0, .443, .188, 0, .434, .225, .012, .003, { b: Ha })], .006, '#e0a032');
    for (const s of [1, -1]) { sculptBall(G, s * .032, .452, .172, .0072, '#1a1210', Ha); const c = '#dc9a2c'; sculpt(G, [cap(s * .045, .16, .005, s * .045, .015, .015, .011, .0085), ...[-.03, 0, .03].map(x => cap(s * .045, .01, .015, s * .045 + x, .007, .065, .0075, .005)), cap(s * .045, .01, .015, s * .045, .007, -.02, .007, .005)], .008, c, { k: .008 }); }
  },
  ente(G, c) {
    const gr = c === '#8f8578' ? '#1f5a3a' : c, H = { y: .2, z: .15, t: 10, l: .06, g: .5 }, Ha = { ...H, all: 1 };
    sculpt(G, [cap(0, .1, -.09, 0, .1, .1, .115, .11, { s: [.95, .82, 1] }), blob(0, .125, .14, .08, [1, .95, 1], { c: '#6b4326' }), cap(0, .14, -.17, 0, .19, -.29, .055, .018, { s: [1, .7, 1], c: '#e9e4da' }), cap(0, .17, .16, 0, .315, .185, .046, .038, { b: H, c: gr }), blob(0, .335, .2, .049, [.9, .95, 1.08], { b: Ha, c: gr }), ...[1, -1].map(s => cap(s * .088, .145, .07, s * .055, .165, -.2, .052, .02, { s: [.5, 1, 1], c: mix2(c, '#5b5048', .4), k: .015 }))], .0135, c, { k: .035, coarse: 2, paint: (x, y, z, k) => z > .1 && y > .212 && y < .232 ? '#f4f1ea' : 0 });
    sculpt(G, [cap(0, .322, .235, 0, .312, .3, .019, .017, { s: [1.15, .5, 1], b: Ha })], .0075, '#e3b52f', { k: .01 }); for (const s of [1, -1]) sculptBall(G, s * .038, .35, .222, .0075, '#120d0b', Ha);
  }
};
// Tier als Teil von etwas anderem (Stall, Karussell), in anderer Größe
function beast(G, id, c, size) { const m = G.m.clone(), f = FINE; G.m.multiply(new THREE.Matrix4().makeScale(size, size, size)); if (size < .8) FINE = 0; BEASTS[id](G, c); FINE = f; G.m = m; }
