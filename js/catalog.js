// Alles, was man bauen kann. Maße in Metern, Vorderseite zeigt nach +z.
const T = 8; // Kantenlänge eines Feldes
const WALLS = ['#f3ead8', '#f7f4ee', '#e9c98f', '#e8b49a', '#d98f72', '#b9cfd6', '#a9c2a0', '#dcd3c4', '#c56b52', '#8fa9bf'];
const ROOFS = ['#a5452f', '#8a3a2a', '#c0603d', '#4b4f57', '#6b4a3a', '#3e5a6b', '#5d7a52'];
const ACCS = ['#2f6b4f', '#1f5f8b', '#a8322d', '#6a4a8a', '#c98a1b', '#3c3c42', '#ffffff'];
const COLS = ['#c8322d', '#e58a1f', '#f2c531', '#4a9a4f', '#2b7fc0', '#6a4a9a', '#e58fb0', '#f4f2ec', '#8a8f96', '#2e3138', '#8a5a34'];
const ROOF_NAMES = { sattel: 'Satteldach', walm: 'Walmdach', mansard: 'Mansarddach', pult: 'Pultdach', flach: 'Flachdach', spitz: 'Spitzdach', kuppel: 'Kuppel' };
const WIN_NAMES = { klein: 'Sprossenfenster', gross: 'Große Fenster', band: 'Glasfassade' };
const EXTRAS = { kamin: 'Schornstein', gaube: 'Dachgauben', solar: 'Solardach', balkon: 'Balkone', laden: 'Fensterläden', markise: 'Markise', garten: 'Garten', garage: 'Garage', dachgarten: 'Dachgarten', fahne: 'Fahne', uhr: 'Uhr', antenne: 'Antenne', lichter: 'Lichterkette' };
const WOOD = '#8a5a34', IRON = '#33373d', GLASS = '#33485a', STONE = '#b9b4aa';

// ---------- Kleine Bausteine ----------
const B = {
  tree(G, x, z, h, col, s = 1) {
    G.cyl(x, 0, z, .18 * s, h * .5, '#6b4a33', 0, .11 * s, 6);
    const r = h * .27; G.ball(x, h * .62, z, r, col, 5, .95); G.ball(x + r * .6, h * .52, z + r * .25, r * .72, col, 5); G.ball(x - r * .55, h * .55, z - r * .3, r * .7, col, 5); G.ball(x + r * .1, h * .82, z - r * .1, r * .7, col, 5);
  },
  bush(G, x, z, r, col = '#4f7f3c') { G.ball(x, r * .6, z, r, col, 5, .8); G.ball(x + r * .7, r * .45, z + r * .2, r * .65, col, 5, .8); },
  flower(G, x, z, c, h = .45) { G.box(x, 0, z, .04, h, .04, '#4c8a3a'); G.ball(x, h, z, .11, c, 0, .7, 0); },
  wheel(G, x, y, z, r, w = .2) { G.at(x, y, z, 0, g => { g.cyl(0, -w / 2, 0, r, w, '#23252a', 0, r, 12); g.cyl(0, -w / 2 - .01, 0, r * .5, w + .02, '#c9ccd1', 0, r * .5, 8); }, 0, Math.PI / 2); },
  fence(G, w, d, c, gap = 2.2) {
    const run = (x1, z1, x2, z2) => { const L = Math.hypot(x2 - x1, z2 - z1), a = -Math.atan2(z2 - z1, x2 - x1); G.at((x1 + x2) / 2, 0, (z1 + z2) / 2, a, g => { g.box(0, .35, 0, L, .08, .05, c); g.box(0, .7, 0, L, .08, .05, c); for (let i = 0, n = Math.ceil(L / .45); i <= n; i++) g.box(-L / 2 + L * i / n, 0, 0, .1, .95, .06, c); }); };
    run(-w / 2, -d / 2, w / 2, -d / 2); run(-w / 2, -d / 2, -w / 2, d / 2); run(w / 2, -d / 2, w / 2, d / 2);
    run(-w / 2, d / 2, -gap / 2, d / 2); run(gap / 2, d / 2, w / 2, d / 2);
  },
  person(G, shirt, legs, skin, hair, skirt) {
    if (skirt) { G.cyl(0, .5, 0, .24, .45, legs, 0, .15, 8); G.box(-.08, 0, 0, .1, .5, .12, skin); G.box(.08, 0, 0, .1, .5, .12, skin); }
    else { G.box(-.1, 0, .06, .14, .85, .17, legs); G.box(.1, 0, -.06, .14, .85, .17, legs); }
    G.box(0, .82, 0, .4, .58, .24, shirt); G.box(-.26, .85, .05, .1, .52, .13, shirt); G.box(.26, .85, -.05, .1, .52, .13, shirt);
    G.ball(0, 1.6, 0, .17, skin); G.ball(0, 1.67, -.04, .175, hair, 0, .85);
  },
  car(G, c, kind) {
    const L = { auto: 4.1, van: 5.2, bus: 10.5, umzug: 7 }[kind], w = kind === 'bus' ? 2.3 : 1.8, gl = '#2b3a47';
    if (kind === 'auto') { G.box(0, .35, 0, w, .55, L, c); G.box(0, .9, -.2, w - .2, .5, L * .52, gl); G.box(0, 1.38, -.2, w - .16, .08, L * .5, c); }
    if (kind === 'van') { G.box(0, .35, -.5, w, 1.75, L - 1.1, c); G.box(0, .35, L / 2 - .6, w, .8, 1.2, c); G.box(0, 1.15, L / 2 - .9, w - .12, .8, .8, gl); }
    if (kind === 'umzug') { G.box(0, .6, -.9, 2.1, 2.3, L - 2.1, '#f4f2ec'); G.box(0, .9, -.9, 2.14, .5, L - 2.2, c); G.box(0, .35, L / 2 - .9, 2, 1.5, 1.8, c); G.box(0, 1.2, L / 2 - .55, 1.9, .6, 1.12, gl); }
    if (kind === 'bus') { G.box(0, .35, 0, w, 2.5, L, c); G.box(0, 1.35, 0, w + .03, .95, L - .5, gl, 10.3); G.box(0, 1.2, L / 2 - .1, w - .2, 1.2, .24, gl); G.box(0, 2.5, L / 2, w * .7, .28, .06, '#ffb020', 1); }
    const r = kind === 'auto' ? .34 : .42, zz = L / 2 - (kind === 'auto' ? .8 : 1.1);
    for (const x of [-w / 2 + .05, w / 2 - .05]) for (const z of [-zz, zz]) B.wheel(G, x, r, z, r);
    for (const x of [-w / 2 + .3, w / 2 - .3]) { G.box(x, .62, L / 2, .32, .18, .06, '#fff6d8', 1); G.box(x, .62, -L / 2, .32, .16, .06, '#d8231d', 1); }
  },
  animal(G, c, L, h, head, leg = .09) {
    for (const x of [-L * .15, L * .15]) for (const z of [-L * .36, L * .36]) G.box(x, 0, z, leg, h * .55, leg, c);
    G.box(0, h * .5, 0, L * .42, h * .42, L, c); G.box(0, h * .78, L * .58, L * .26, h * .34, L * .34, head || c);
    G.box(-L * .09, h * 1.1, L * .5, .05, .1, .05, c); G.box(L * .09, h * 1.1, L * .5, .05, .1, .05, c); G.box(0, h * .6, -L * .55, .05, .06, L * .22, c);
  }
};

// ---------- Hausbau ----------
function facade(G, p, L, off, y0, floors, front) {
  const { win, acc } = p, fh = p.fh;
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * fh, shop = p.shop && f === 0;
    if (win === 'band' && !(shop && front)) {
      const n = Math.max(1, Math.round(L / 1.6)), s = (L - .3) / n;
      for (let i = 0; i < n; i++) G.pane(-L / 2 + .15 + s * (i + .5), y + .35, off + .03, s - .12, fh - .55, GLASS, 10 + G.rnd());
      continue;
    }
    if (shop && front) {
      const n = Math.max(2, Math.round(L / 3)), s = (L - .6) / n, door = Math.floor(n / 2);
      for (let i = 0; i < n; i++) { const x = -L / 2 + .3 + s * (i + .5); G.pane(x, y, off + .02, s - .15, fh - .6, acc); if (i === door) { G.pane(x, y + .05, off + .05, 1.3, 2.3, GLASS, 1.0001); G.box(x + .45, y + 1, off + .08, .06, .35, .06, '#d9d9d9'); } else G.pane(x, y + .5, off + .05, s - .45, fh - 1.3, '#7d8d92', 1); }
      continue;
    }
    const ws = win === 'gross' ? 3 : 2.5, n = Math.max(1, Math.floor((L - .6) / ws)), s = L / n, w = win === 'gross' ? 1.8 : 1.05, h = win === 'gross' ? 1.75 : 1.4, mid = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + s * (i + .5);
      if (front && f === 0 && Math.abs(i - mid) < .6 && (n % 2 || i === Math.floor(mid)) ) {
        G.box(x, y - .3, off + .5, 2, .18, 1, STONE); G.pane(x, y - .1, off + .03, 1.35, 2.45, '#f7f4ee'); G.pane(x, y - .1, off + .05, 1.1, 2.3, acc); G.pane(x, y + 1.35, off + .06, .6, .55, GLASS, 1.0001); G.box(x + .38, y + .9, off + .09, .08, .08, .08, '#d9b44a');
        G.box(x, y + 2.45, off + .45, 1.9, .12, .9, p.roofc); G.box(x + .95, y + 1.7, off + .1, .16, .26, .16, '#ffe2a0', 1); continue;
      }
      const g = 10 + G.rnd();
      G.pane(x, y + .75, off + .02, w + .24, h + .24, '#faf8f3'); G.pane(x, y + .87, off + .04, w, h, GLASS, g);
      if (win === 'klein' && p.f < 9) { G.pane(x, y + .87, off + .05, .06, h, '#faf8f3'); G.pane(x, y + .87 + h * .6, off + .05, w, .06, '#faf8f3'); }
      if (p.f < 7) G.box(x, y + .66, off + .1, w + .4, .09, .24, '#e9e4d8');
      if (p.x.includes('laden')) for (const q of [-1, 1]) G.box(x + q * (w / 2 + .38), y + .8, off + .05, .46, h + .14, .07, acc);
      if (p.x.includes('balkon') && front && f > 0 && (i % 2 === 0 || n < 3)) { G.box(x, y - .05, off + .65, s * .8, .14, 1.3, '#d9d5cc'); G.box(x, y + .85, off + 1.27, s * .8, .07, .06, IRON); for (const q of [-1, 1]) G.box(x + q * s * .4, y + .85, off + .65, .06, .07, 1.3, IRON); for (let k = 0; k < 7; k++) G.box(x - s * .4 + s * .8 * k / 6, y, off + 1.27, .04, .9, .04, IRON); if (G.rnd() < .6) { G.box(x, y + .5, off + 1.38, s * .5, .22, .2, '#a5452f'); for (let k = -2; k < 3; k++) G.ball(x + k * s * .1, y + .78, off + 1.38, .12, ['#d8354a', '#f2c531', '#e58fb0'][(k + 2) % 3], 0, 1, 0); } }
    }
  }
}
function roof(G, p, y, w, d) {
  const o = .55, c = p.roofc, W = w / 2 + o, D = d / 2 + o, swap = d > w;
  const go = (w, d, fn) => swap ? G.at(0, 0, 0, Math.PI / 2, () => fn(d, w)) : fn(w, d);
  let top = y;
  if (p.roof === 'sattel') go(w, d, (w, d) => {
    const h = d * .42, a = w / 2, e = d / 2, k = h / e, W = a + o, E = e + o, lo = y - o * k; top = y + h;
    G.poly([[a, y, e], [a, y, -e], [a, y + h, 0]], p.wall).poly([[-a, y, -e], [-a, y, e], [-a, y + h, 0]], p.wall);
    for (const s of [1, -1]) G.at(0, 0, 0, s < 0 ? Math.PI : 0, g => {
      g.poly([[-W, lo + .22, E], [W, lo + .22, E], [W, y + h + .22, 0], [-W, y + h + .22, 0]], c); g.poly([[-W, lo, E], [-W, y + h, 0], [W, y + h, 0], [W, lo, E]], '#e4ddcf');
      g.poly([[-W, lo, E], [W, lo, E], [W, lo + .22, E], [-W, lo + .22, E]], '#faf8f3'); g.poly([[W, lo, E], [W, y + h, 0], [W, y + h + .22, 0], [W, lo + .22, E]], '#faf8f3'); g.poly([[-W, y + h, 0], [-W, lo, E], [-W, lo + .22, E], [-W, y + h + .22, 0]], '#faf8f3');
      if (h > 2.4) { g.at(a, 0, 0, Math.PI / 2, q => { if (s > 0) { q.pane(0, y + .5, .03, 1.2, 1.2, '#faf8f3'); q.pane(0, y + .6, .05, 1, 1, GLASS, 10 + G.rnd()); } }); }
      if (p.x.includes('gaube')) for (let i = 0, n = Math.max(1, Math.floor(w / 4)); i < n; i++) { const x = -w / 2 + w / n * (i + .5), z = e * .62, yy = y + h * .3; g.box(x, yy, z - .7, 1.5, 1.5, 1.8, p.wall); g.pane(x, yy + .3, z + .22, 1, .95, GLASS, 10 + G.rnd()); g.box(x, yy + 1.5, z - .65, 1.9, .16, 2.1, c); }
      if (p.x.includes('solar') && s > 0) g.at(0, y + h * .5 + .3, e * .5, 0, q => { for (let i = 0, n = Math.floor(w / 1.8); i < n; i++) for (const t of [-.85, .85]) q.box(-w / 2 + w / n * (i + .5), 0, t * .8, 1.5, .06, 1.25, '#1c2f52'); }, Math.atan2(h, e));
    });
    G.box(0, y + h + .16, 0, 2 * W, .14, .3, c);
  });
  else if (p.roof === 'walm' || p.roof === 'spitz') go(w, d, (w, d) => {
    const a = w / 2 + o, e = d / 2 + o, h = p.roof === 'spitz' ? Math.min(w, d) * 1.3 : d * .42, r = p.roof === 'spitz' ? 0 : Math.max(0, a - e); top = y + h;
    G.box(0, y - .12, 0, 2 * a, .14, 2 * e, '#faf8f3');
    G.poly([[-a, y, e], [a, y, e], [r, y + h, 0], [-r, y + h, 0]], c).poly([[a, y, -e], [-a, y, -e], [-r, y + h, 0], [r, y + h, 0]], c).poly([[a, y, e], [a, y, -e], [r, y + h, 0]], c).poly([[-a, y, -e], [-a, y, e], [-r, y + h, 0]], c);
    if (p.roof === 'spitz') G.ball(0, y + h, 0, .25, '#d9b44a');
  });
  else if (p.roof === 'mansard') {
    const h = 2.7, i = 1.1; top = y + h; G.box(0, y - .12, 0, 2 * W, .2, 2 * D, '#faf8f3');
    for (const [L, E, r] of [[W, D, 0], [W, D, Math.PI], [D, W, Math.PI / 2], [D, W, -Math.PI / 2]]) G.at(0, 0, 0, r, g => {
      g.poly([[-L, y + .08, E], [L, y + .08, E], [L - i, y + h, E - i], [-L + i, y + h, E - i]], c);
      for (let k = 0, n = Math.max(1, Math.floor(L / 1.7)); k < n; k++) { const x = -L + .5 + (2 * L - 1) / n * (k + .5); g.box(x, y + .5, E - 1, 1.3, 1.7, 1.2, '#faf8f3'); g.pane(x, y + .7, E - .38, .95, 1.25, GLASS, 10 + G.rnd()); }
    });
    G.poly([[-W + i, y + h, D - i], [W - i, y + h, D - i], [W - i, y + h, -D + i], [-W + i, y + h, -D + i]], '#6d6f73');
  }
  else if (p.roof === 'pult') { const h = d * .22; top = y + h; const a = w / 2, e = d / 2;
    G.poly([[a, y, e], [a, y, -e], [a, y + h, -e]], p.wall).poly([[-a, y, -e], [-a, y, e], [-a, y + h, -e]], p.wall).poly([[a, y, -e], [-a, y, -e], [-a, y + h, -e], [a, y + h, -e]], p.wall);
    G.at(0, y + h / 2, 0, 0, g => { g.box(0, 0, 0, w + 1, .22, Math.hypot(d, h) + 1, c); if (p.x.includes('solar')) for (let i = 0, n = Math.floor(w / 1.8); i < n; i++) for (const t of [-1, 1]) g.box(-w / 2 + w / n * (i + .5), .24, t * d * .2, 1.5, .06, d * .34, '#1c2f52'); }, Math.atan2(h, d)); }
  else if (p.roof === 'kuppel') { const r = Math.min(w, d) * .42; top = y + r; G.box(0, y, 0, w + .5, .35, d + .5, '#faf8f3'); G.cyl(0, y + .3, 0, r * 1.05, 1.2, p.wall, 0, r * 1.05, 20); G.ball(0, y + 1.5, 0, r, c, 0, .9, 3); G.cyl(0, y + 1.4 + r * .9, 0, .4, 1.4, '#faf8f3'); top += 2.6; }
  else { // Flachdach
    G.box(0, y, 0, w + .3, .12, d + .3, '#8b8a86');
    for (const s of [-1, 1]) { G.box(0, y, s * (d / 2 + .05), w + .4, .7, .25, c); G.box(s * (w / 2 + .05), y, 0, .25, .7, d + .4, c); }
    if (p.x.includes('dachgarten')) { G.box(0, y + .12, 0, w - 1, .1, d - 1, '#6f9a4c'); for (let i = 0; i < w * d / 9; i++) B.bush.call(0, { ball: (x, yy, z, r, k, g, s) => G.ball(x, y + .2 + yy, z, r, k, g, s) }, (G.rnd() - .5) * (w - 2), (G.rnd() - .5) * (d - 2), .4 + G.rnd() * .4); }
    else { G.box(w * .22, y, -d * .18, 2, 1.3, 1.6, '#b5b7b8'); G.box(-w * .2, y, -d * .2, 1.2, .8, 1.2, '#9fa2a4'); }
    if (p.x.includes('solar')) for (let i = 0, n = Math.floor((w - 1) / 1.7); i < n; i++) G.at(-w / 2 + .5 + (w - 1) / n * (i + .5), y + .5, d * .2, 0, g => g.box(0, 0, 0, 1.4, .06, 1.8, '#1c2f52'), .45);
    top = y + .7;
  }
  return top;
}
function building(G, p, lw, ld) {
  const { w, d, f, x } = p, H = f * p.fh, y0 = .3, has = k => x.includes(k);
  if (p.hof === 'pflaster') G.box(0, 0, 0, lw - .2, .06, ld - .2, '#cbc3b6', 6);
  G.box(0, 0, 0, w + .2, .35, d + .2, STONE); G.box(0, y0, 0, w, H, d, p.wall);
  if (p.win !== 'band' && f > 1 && f < 9) G.box(0, y0 + p.fh - .08, 0, w + .14, .14, d + .14, '#faf8f3');
  if (p.fach) { const c = '#5a3a26', beam = (L, off, r) => G.at(0, 0, 0, r, g => { for (let k = 0; k < f; k++) { const y = y0 + k * p.fh; g.box(0, y, off, L, .2, .12, c); g.box(0, y + p.fh - .2, off, L, .2, .12, c); const n = Math.max(1, Math.floor((L - .6) / 2.5)); for (let i = 0; i <= n; i++) g.box(-L / 2 + .1 + (L - .2) * i / n, y, off, .2, p.fh, .12, c); } }); beam(w, d / 2, 0); beam(w, d / 2, Math.PI); beam(d, w / 2, Math.PI / 2); beam(d, w / 2, -Math.PI / 2); }
  facade(G, p, w, d / 2, y0, f, true); G.at(0, 0, 0, Math.PI, () => facade(G, p, w, d / 2, y0, f)); G.at(0, 0, 0, Math.PI / 2, () => facade(G, p, d, w / 2, y0, f)); G.at(0, 0, 0, -Math.PI / 2, () => facade(G, p, d, w / 2, y0, f));
  const top = roof(G, p, y0 + H, w, d);
  if (has('kamin')) { G.box(w * .28, y0 + H, -d * .2, .8, d * .3 + 1.6, .8, '#9a5a44'); G.box(w * .28, y0 + H + d * .3 + 1.6, -d * .2, .95, .15, .95, '#55504b'); }
  if (has('antenne')) { G.cyl(-w * .2, top - .5, 0, .06, 5, '#d6d6d6'); for (let i = 0; i < 4; i++) G.box(-w * .2, top + 2 + i * .6, 0, 1.6 - i * .3, .05, .05, '#d6d6d6'); G.ball(-w * .2, top + 4.6, 0, .16, '#ff2a1c', 1); }
  if (has('fahne')) { G.cyl(w * .32, top - 1, d * .3, .06, 4.6, '#e9e9e9'); G.box(w * .32 + .85, top + 2.3, d * .3, 1.7, 1.1, .05, p.acc); }
  if (has('markise')) for (let i = 0, n = Math.round(w); i < n; i++) G.at(-w / 2 + w / n * (i + .5), y0 + 2.5, d / 2 + .7, 0, g => g.box(0, 0, 0, w / n, .06, 1.6, i % 2 ? '#faf8f3' : p.acc), .35);
  if (has('uhr')) { const y = Math.min(y0 + H - 1.4, y0 + H * .85); G.at(0, y, d / 2 + .12, 0, g => { g.cyl(0, 0, 0, .95, .12, '#33373d', 0, .95, 20); g.cyl(0, .05, 0, .82, .12, '#fffbe8', 1, .82, 20); g.box(.0, .16, -.25, .08, .04, .5, '#222'); g.box(.18, .16, 0, .4, .04, .08, '#222'); }, Math.PI / 2); }
  if (has('lichter')) { const cs = ['#ff4b3a', '#ffd23a', '#5cd06a', '#4aa8ff'], y = y0 + H - .15; let k = 0; for (const [L, o, r] of [[w, d, 0], [w, d, Math.PI], [d, w, Math.PI / 2], [d, w, -Math.PI / 2]]) G.at(0, 0, 0, r, g => { for (let i = 0; i <= L / .8; i++) g.ball(-L / 2 + i * .8, y - Math.abs(Math.sin(i * .9)) * .25, o / 2 + .62, .1, cs[k++ % 4], 1, 1, 0); }); }
  if (has('garage')) { const gx = -w / 2 - 1.7; G.box(gx, 0, -.5, 3.3, 2.7, Math.min(6, d), p.wall); G.box(gx, 2.7, -.5, 3.6, .2, Math.min(6, d) + .4, p.roofc); G.pane(gx, .1, Math.min(6, d) / 2 - .47, 2.5, 2.2, '#e4e2dc'); for (let i = 1; i < 4; i++) G.pane(gx, .1 + i * .55, Math.min(6, d) / 2 - .45, 2.5, .05, '#a9a7a0'); G.flat(gx, .05, (Math.min(6, d) / 2 + ld / 2) / 2, 2.6, ld / 2 - Math.min(6, d) / 2 + .4, '#aaa59b', 6); }
  if (has('garten')) {
    B.fence(G, lw - .8, ld - .8, p.zaun || '#f4f1ea'); G.flat(0, .05, (d / 2 + ld / 2) / 2, 1.6, ld / 2 - d / 2, '#cbbfa8', 6);
    const cs = ['#d8354a', '#f2c531', '#e58fb0', '#8a5fc0', '#ffffff'];
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) B.flower(G, s * (1.2 + (i % 5) * .4), d / 2 + .7 + Math.floor(i / 5) * .4 + 1, cs[Math.floor(G.rnd() * 5)]);
    B.tree(G, lw / 2 - 1.9, -ld / 2 + 1.9, 4 + G.rnd() * 1.4, '#5d9440'); B.bush(G, -lw / 2 + 1.4, -ld / 2 + 1.6, .8); B.bush(G, lw / 2 - 1.5, ld / 2 - 1.6, .7);
  }
  return top;
}

// ---------- Katalog ----------
const CATS = [['boden', 'Straßen & Boden'], ['wohnen', 'Wohnen'], ['laden', 'Läden & Arbeit'], ['stadt', 'Öffentliches'], ['spass', 'Freizeit'], ['strasse', 'Straßenmöbel'], ['natur', 'Natur'], ['leben', 'Fahrzeuge & Tiere']];
const DEF = {}, ORDER = [];
function add(cat, id, name, o) { DEF[id] = { id, cat, name, cost: 100, ...o }; ORDER.push(id); }
// Gebäude aus dem Haus-Baukasten
function haus(cat, id, name, lot, cost, p, o = {}) {
  add(cat, id, name, { lot, cost, gen: true, p: { fh: 3, wall: WALLS[0], roofc: ROOFS[0], acc: ACCS[0], roof: 'sattel', win: 'klein', hof: '', x: [], f: 2, ...p }, ...o });
}
// ganze Grundstücke mit eigener Form
const platz = (cat, id, name, lot, cost, b, o = {}) => add(cat, id, name, { lot, cost, b, ...o });
const deco = (cat, id, name, cost, b, o = {}) => add(cat, id, name, { cost, b, ...o });

// Boden
add('boden', 'strasse', 'Straße', { ground: ['r', 1], cost: 600, line: 1 });
add('boden', 'weg', 'Fußweg', { ground: ['r', 2], cost: 150, line: 1 });
add('boden', 'schiene', 'Schiene', { ground: ['r', 3], cost: 800, line: 1 });
add('boden', 'platz', 'Pflaster', { ground: ['g', 4], cost: 250 });
add('boden', 'gras', 'Rasen', { ground: ['g', 0], cost: 20 });
add('boden', 'wiese', 'Blumenwiese', { ground: ['g', 1], cost: 60 });
add('boden', 'acker', 'Acker', { ground: ['g', 3], cost: 60 });
add('boden', 'sand', 'Sand', { ground: ['g', 2], cost: 60 });
add('boden', 'wasser', 'Wasser', { ground: ['g', 5], cost: 300 });

// Wohnen
const mix = { wall: WALLS, roofc: ROOFS, acc: ACCS };
haus('wohnen', 'haus', 'Einfamilienhaus', [2, 2], 24000, { w: 9, d: 8, x: ['kamin', 'garten'] }, { pop: 4, mix });
haus('wohnen', 'bungalow', 'Bungalow', [2, 2], 21000, { w: 11, d: 8, f: 1, roof: 'walm', win: 'gross', x: ['garten'] }, { pop: 3, mix });
haus('wohnen', 'fachwerk', 'Fachwerkhaus', [2, 2], 34000, { w: 9, d: 9, f: 2, wall: '#f7f4ee', fach: 1, x: ['kamin', 'gaube'] }, { pop: 6, mix: { roofc: ROOFS.slice(0, 3), acc: ACCS } });
haus('wohnen', 'reihenhaus', 'Reihenhaus', [1, 2], 17000, { w: 7.8, d: 9, f: 2, x: ['kamin'] }, { pop: 4, mix });
haus('wohnen', 'villa', 'Villa', [3, 3], 95000, { w: 14, d: 11, f: 2, fh: 3.4, wall: '#f7f4ee', roofc: '#4b4f57', roof: 'walm', win: 'gross', x: ['garten', 'garage', 'kamin'] }, { pop: 5, mix: { roofc: ROOFS } });
haus('wohnen', 'moderne', 'Modernes Haus', [2, 2], 42000, { w: 11, d: 8, f: 2, wall: '#f7f4ee', roofc: '#4b4f57', acc: '#8a5a34', roof: 'flach', win: 'gross', x: ['solar', 'garten', 'balkon'] }, { pop: 4 });
haus('wohnen', 'altbau', 'Altbau', [2, 2], 82000, { w: 15.4, d: 11, f: 4, fh: 3.3, roof: 'mansard', x: ['balkon'], hof: 'pflaster' }, { pop: 26, mix });
haus('wohnen', 'wohnblock', 'Wohnblock', [3, 2], 98000, { w: 22, d: 10, f: 5, roof: 'flach', win: 'gross', x: ['balkon'], hof: 'pflaster' }, { pop: 40, mix: { wall: WALLS, acc: ACCS } });
haus('wohnen', 'hochhaus', 'Hochhaus', [2, 2], 290000, { w: 13, d: 13, f: 18, wall: '#dcd3c4', roofc: '#8a8f96', roof: 'flach', win: 'gross', x: ['antenne'], hof: 'pflaster' }, { pop: 130, mix: { wall: WALLS } });

// Läden & Arbeit
const shop = (id, name, lot, cost, p, o) => haus('laden', id, name, lot, cost, { shop: 1, hof: 'pflaster', fh: 3.4, txt: name, ...p }, o);
shop('baecker', 'Bäckerei', [2, 2], 36000, { w: 11, d: 9, f: 2, wall: '#e9c98f', acc: '#a8322d', x: ['markise', 'kamin'] }, { jobs: 8, need: { laden: 60 } });
shop('cafe', 'Café', [2, 2], 38000, { w: 10, d: 7, f: 2, wall: '#a9c2a0', acc: '#2f6b4f', x: ['markise'] }, { jobs: 8, need: { laden: 40, spass: 30 }, ext: (G, p, lw, ld) => { for (const x of [-4.5, 0, 4.5]) DEF.cafetisch.b({ __proto__: Shift, G, x, z: ld / 2 - 1.8 }, p.acc); } });
shop('supermarkt', 'Supermarkt', [4, 3], 110000, { w: 26, d: 12, f: 1, fh: 4.6, wall: '#f7f4ee', roofc: '#c8322d', acc: '#c8322d', roof: 'flach', x: ['solar'] }, { jobs: 24, need: { laden: 260 }, ext: (G, p, lw, ld) => { for (let i = -6; i <= 6; i++) G.flat(i * 2.3, .08, ld / 2 - 2.6, .12, 4.4, '#fff', 6); } });
shop('blumen', 'Blumenladen', [1, 2], 24000, { w: 7.4, d: 8, f: 2, wall: '#e8b49a', acc: '#2f6b4f', txt: 'Blumen', x: ['markise'] }, { jobs: 4, need: { laden: 30 }, ext: (G, p, lw, ld) => { for (let i = 0; i < 14; i++) B.flower(G, -3 + (i % 7) * 1 - .1, 5 + Math.floor(i / 7) * .5, COLS[(i * 3) % 7], .6); } });
shop('buch', 'Buchladen', [1, 2], 26000, { w: 7.4, d: 9, f: 3, wall: '#8fa9bf', acc: '#1f5f8b', txt: 'Bücher' }, { jobs: 4, need: { laden: 25, bildung: 15 } });
shop('eis', 'Eisdiele', [1, 2], 23000, { w: 7.4, d: 7, f: 1, wall: '#f7d8df', acc: '#e58fb0', roof: 'flach', roofc: '#e58fb0', txt: 'Eis', x: ['markise'] }, { jobs: 4, need: { laden: 20, spass: 35 } });
shop('restaurant', 'Restaurant', [2, 2], 48000, { w: 12, d: 9, f: 2, wall: '#d98f72', acc: '#3c3c42', roof: 'walm', x: ['kamin', 'laden'] }, { jobs: 12, need: { laden: 40, spass: 50 } });
shop('hotel', 'Hotel', [3, 2], 210000, { w: 20, d: 12, f: 7, wall: '#f3ead8', acc: '#1f5f8b', roof: 'mansard', roofc: '#4b4f57', x: ['balkon', 'fahne'] }, { jobs: 40, need: { spass: 40 } });
shop('buero', 'Büroturm', [2, 2], 260000, { w: 14, d: 14, f: 14, fh: 3.4, wall: '#8a98a3', roofc: '#4b4f57', acc: '#3c3c42', roof: 'flach', win: 'band', txt: 'Büro', x: ['antenne'] }, { jobs: 150 });
haus('laden', 'fabrik', 'Fabrik', [4, 3], 180000, { w: 26, d: 14, f: 2, fh: 4, wall: '#c56b52', roofc: '#6d6f73', roof: 'flach', win: 'gross', hof: 'pflaster', txt: 'Fabrik' }, { jobs: 90, ext: G => { for (const x of [-9, -4]) { G.cyl(x, 0, -8.6, 1.2, 20, '#a5614c', 0, .8, 12); G.cyl(x, 17.5, -8.6, .92, .9, '#f4f2ec', 0, .9, 12); } } });
haus('laden', 'bauernhof', 'Bauernhof', [3, 3], 60000, { w: 15, d: 10, f: 1, fh: 4.6, wall: '#a5402e', roofc: '#5b4a40', acc: '#f7f4ee' }, { jobs: 10, need: { laden: 25 }, ext: G => { G.cyl(9.6, 0, -4, 1.9, 9, '#c9ccd1', 0, 1.9, 14); G.ball(9.6, 9, -4, 1.9, '#9aa0a6', 0, .6, 2); for (let i = 0; i < 4; i++) G.at(-9.4, .7 + (i > 2 ? 1.3 : 0), -3 + (i % 3) * 1.5, 0, g => g.cyl(0, -.7, 0, .7, 1.4, '#d8b557', 0, .7, 10), 0, Math.PI / 2); } });
platz('laden', 'gewaechs', 'Gewächshaus', [2, 1], 14000, G => { G.box(0, 0, 0, 13, .4, 5.6, STONE); for (let i = 0; i <= 8; i++) G.box(-6.4 + i * 1.6, .4, 0, .1, 2, 5.4, '#f4f2ec'); for (const s of [-1, 1]) { G.at(0, 0, 0, s < 0 ? Math.PI : 0, g => { g.pane(0, .4, 2.7, 12.8, 2, '#a9d0c8', 10.5); g.poly([[-6.4, 2.4, 2.7], [6.4, 2.4, 2.7], [6.4, 3.8, 0], [-6.4, 3.8, 0]], '#b9ddd6'); }); } for (const s of [1, -1]) G.at(0, 0, 0, s * Math.PI / 2, g => { g.pane(0, .4, 6.42, 5.4, 2, '#a9d0c8', 10.4); g.poly([[-2.7, 2.4, 6.42], [2.7, 2.4, 6.42], [0, 3.8, 6.42]], '#b9ddd6'); g.pane(0, .4, 6.45, 1.1, 1.9, '#2f6b4f'); }); }, { jobs: 5, need: { gruen: 10 } });
platz('laden', 'windrad', 'Windrad', [1, 1], 65000, G => { G.cyl(0, 0, 0, 2, .5, STONE); G.cyl(0, 0, 0, .9, 30, '#f4f4f2', 0, .5, 12); G.box(0, 29.6, .3, 1.3, 1.3, 3, '#f4f4f2'); }, { jobs: 1, income: 700, anim: { y: 30.2, z: 2.1, axis: 'z', v: 1.3, b: G => { G.ball(0, 0, 0, .7, '#f4f4f2'); for (let i = 0; i < 3; i++) G.at(0, 0, 0, 0, g => { g.box(0, .5, 0, .9, 5, .16, '#f4f4f2'); g.box(-.1, 5.4, 0, .55, 7, .12, '#f4f4f2'); g.box(-.1, 11, 0, .56, 1.2, .13, '#c8322d'); }, 0, i * Math.PI * 2 / 3); } } });
platz('laden', 'solar', 'Solarfeld', [2, 2], 45000, G => { for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const x = -5.8 + i * 2.9, z = -5.6 + r * 3.8; G.box(x, 0, z, .12, 1.2, .12, IRON); G.at(x, 1.3, z, 0, g => { g.box(0, 0, 0, 2.7, .1, 2, '#1c2f52'); g.box(0, .11, 0, .05, .01, 2, '#8fa4c4'); g.box(0, .11, 0, 2.7, .01, .05, '#8fa4c4'); }, .5); } }, { jobs: 1, income: 450 });

// Öffentliches
const pub = (id, name, lot, cost, p, o) => haus('stadt', id, name, lot, cost, { hof: 'pflaster', fh: 3.6, txt: name, ...p }, o);
pub('rathaus', 'Rathaus', [3, 3], 220000, { w: 20, d: 12, f: 3, wall: '#e9c98f', roofc: '#8a3a2a', acc: '#2f6b4f', roof: 'walm', x: ['fahne', 'gaube'] }, { jobs: 30, need: { sicher: 200, spass: 60 }, ext: (G, p) => { const h = p.f * p.fh + 8; G.box(0, .3, 5.4, 4.6, h, 4.6, p.wall); G.at(0, 0, 5.4, 0, g => { roof(g, { ...p, roof: 'spitz', x: [] }, h + .3, 4.6, 4.6); for (let r = 0; r < 4; r++) g.at(0, h - 2, 0, r * Math.PI / 2, q => q.at(0, 0, 2.32, 0, k => { k.cyl(0, 0, 0, 1.4, .1, '#fffbe8', 1, 1.4, 20); k.box(0, .1, -.45, .12, .05, .9, '#222'); k.box(.35, .1, 0, .7, .05, .12, '#222'); }, Math.PI / 2)); g.pane(0, .3, 2.34, 2, 3, p.acc); for (let k = 1; k < 3; k++) g.pane(0, .9 + k * p.fh, 2.34, 1.2, 2, GLASS, 10.2 + k * .2); }); }, labelZ: 7.85, labelW: 4.2 });
pub('schule', 'Schule', [4, 3], 190000, { w: 26, d: 11, f: 3, wall: '#e8b49a', roofc: '#a5452f', roof: 'walm', win: 'gross', x: ['uhr'] }, { jobs: 35, need: { bildung: 320 }, ext: (G, p, lw, ld) => { G.box(8, .07, 9, 9, .02, 4, '#c8743d', 6); for (let i = 0; i < 6; i++) G.box(-10 + (i % 2) * 1, .08, 7 + i * .9, .9, .02, .8, COLS[i], 6); } });
pub('kita', 'Kindergarten', [2, 2], 70000, { w: 12, d: 8, f: 1, wall: '#f2d58a', roofc: '#2b7fc0', acc: '#c8322d', roof: 'pult', win: 'gross', txt: 'Kita' }, { jobs: 12, need: { bildung: 90 }, ext: G => { DEF.rutsche.b({ __proto__: Shift, G, x: 4.5, z: 5.6 }, '#c8322d'); } });
pub('krankenhaus', 'Krankenhaus', [4, 3], 290000, { w: 27, d: 13, f: 5, wall: '#f7f4ee', roofc: '#8fa9bf', roof: 'flach', win: 'gross' }, { jobs: 80, need: { gesund: 700 }, ext: (G, p) => { const y = p.f * p.fh + 1; G.box(0, y - .55, 1.5, 8, .06, 8, '#4b4f57', 6); G.box(-1.3, y - .48, 1.5, .7, .04, 4, '#fff', 6); G.box(1.3, y - .48, 1.5, .7, .04, 4, '#fff', 6); G.box(0, y - .48, 1.5, 2, .04, .7, '#fff', 6); for (const s of [0, 1]) G.box(-11, y - 4 + (s ? 1 : 0), 6.65, s ? 1 : 3, s ? 1 : 1, .2, '#d8231d', 1); G.box(-11, y - 5, 6.65, 1, 3, .2, '#d8231d', 1); } });
pub('arzt', 'Arztpraxis', [2, 2], 58000, { w: 11, d: 9, f: 2, wall: '#b9cfd6', win: 'gross', roof: 'walm', acc: '#1f5f8b' }, { jobs: 8, need: { gesund: 130 } });
pub('feuerwehr', 'Feuerwehr', [3, 2], 130000, { w: 20, d: 11, f: 2, wall: '#c56b52', roof: 'flach', roofc: '#f4f2ec', acc: '#c8322d' }, { jobs: 20, need: { sicher: 380 }, ext: G => { G.box(8, 0, -2, 4, 15, 4, '#b05a44'); G.box(8, 15, -2, 4.6, .4, 4.6, '#f4f2ec'); for (const x of [-7, -2.8]) { G.pane(x, .1, 5.58, 3.6, 3.4, '#c8322d'); for (let i = 1; i < 5; i++) G.pane(x, .1 + i * .68, 5.6, 3.6, .06, '#8c1f1b'); G.pane(x, 2.2, 5.61, 2.8, .5, GLASS, 1.0001); } } });
pub('polizei', 'Polizei', [2, 2], 95000, { w: 13, d: 10, f: 3, wall: '#dcd3c4', roofc: '#1f5f8b', acc: '#1f5f8b', roof: 'flach', x: ['antenne'] }, { jobs: 18, need: { sicher: 300 } });
pub('bibliothek', 'Bibliothek', [3, 2], 120000, { w: 18, d: 11, f: 2, fh: 4.2, wall: '#dcd3c4', roofc: '#3e5a6b', roof: 'walm', win: 'gross' }, { jobs: 10, need: { bildung: 130, spass: 50 } });
pub('museum', 'Museum', [3, 3], 210000, { w: 20, d: 13, f: 2, fh: 4.4, wall: '#f3ead8', roofc: '#5d8a80', roof: 'kuppel', win: 'gross' }, { jobs: 16, need: { spass: 170, bildung: 60 }, ext: G => { G.box(0, 0, 8.2, 15, .6, 3.6, STONE); for (let i = 0; i < 6; i++) { G.cyl(-6.5 + i * 2.6, .6, 9.2, .5, 7.2, '#f7f2e6', 0, .42, 12); } G.box(0, 7.8, 8.2, 15, 1, 3.4, '#f7f2e6'); G.poly([[-7.8, 8.8, 9.95], [7.8, 8.8, 9.95], [0, 11.6, 9.95]], '#f3ead8'); G.poly([[7.8, 8.8, 9.95], [7.8, 8.8, 6.3], [0, 11.6, 6.3], [0, 11.6, 9.95]], '#5d8a80'); G.poly([[-7.8, 8.8, 6.3], [-7.8, 8.8, 9.95], [0, 11.6, 9.95], [0, 11.6, 6.3]], '#5d8a80'); }, labelZ: 9.98, labelY: 7.9, labelW: 9 });
haus('stadt', 'kirche', 'Kirche', [2, 3], 140000, { w: 9, d: 15, f: 1, fh: 6.5, wall: '#f3ead8', roofc: '#8a3a2a', hof: 'pflaster', x: [] }, { jobs: 3, need: { spass: 90 }, ext: (G, p) => { const h = 15; G.at(0, 0, 8, 0, g => { g.box(0, 0, 0, 5, h, 5, p.wall); roof(g, { ...p, roof: 'spitz', x: [] }, h, 5, 5); g.box(0, h + 6.6, 0, .16, 1.9, .16, '#d9b44a'); g.box(0, h + 7.6, 0, 1, .16, .16, '#d9b44a'); g.pane(0, 0, 2.53, 1.9, 3, p.acc); for (let r = 0; r < 4; r++) g.at(0, 0, 0, r * Math.PI / 2, q => { q.pane(0, 11.5, 2.53, 1.3, 2.2, '#4a3a30'); q.at(0, 9.6, 2.53, 0, k => { k.cyl(0, 0, 0, 1, .1, '#fffbe8', 1, 1, 18); k.box(0, .1, -.3, .1, .05, .6, '#222'); }, Math.PI / 2); }); }); } });
pub('bahnhof', 'Bahnhof', [4, 2], 170000, { w: 26, d: 9, f: 2, wall: '#c56b52', roofc: '#4b4f57', roof: 'walm', x: ['uhr', 'gaube'] }, { jobs: 20, need: { spass: 40, laden: 40 } });
platz('stadt', 'wasserturm', 'Wasserturm', [1, 1], 30000, (G, c) => { for (let i = 0; i < 4; i++) G.at(0, 0, 0, i * Math.PI / 2 + .78, g => g.at(2.2, 0, 0, 0, q => q.box(0, 0, 0, .3, 11, .3, IRON), 0, .06)); G.cyl(0, 10.5, 0, 3, 4, c, 0, 3, 18); G.cyl(0, 14.5, 0, 3.3, 1.8, ROOFS[3], 0, .1, 18); G.cyl(0, 0, 0, .3, 10.5, '#8a8f96'); }, { c: '#8a5a34', jobs: 1, need: { gesund: 60 } });
platz('stadt', 'parkplatz', 'Parkplatz', [2, 2], 9000, G => { G.box(0, 0, 0, 15.6, .05, 15.6, '#55585d', 6); for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) G.flat(-7 + i * 2.8, .07, s * 5, .14, 5, '#fff', 6); [['#2b7fc0', -5.6, 1], ['#c8322d', 0, 1], ['#f4f2ec', 2.8, -1], ['#4a9a4f', -2.8, -1]].forEach(([c, x, s]) => G.at(x, .05, s * 5, s > 0 ? 0 : Math.PI, g => B.car(g, c, 'auto'))); }, { need: { laden: 20 } });

// Freizeit
const Shift = Object.create(null); // schiebt eine fertige Form an eine Stelle auf dem Grundstück
for (const k of ['box', 'cyl', 'ball', 'ring', 'pane', 'flat', 'at']) Shift[k] = function (x, y, z, ...a) { this.G[k](x + this.x, y, z + this.z, ...a); return this; };
Shift.rnd = () => .5;
platz('spass', 'park', 'Stadtpark', [3, 3], 26000, G => { G.cyl(0, 0, 0, 3, .08, '#d8cbb0', 6, 3, 24); for (let i = 0; i < 4; i++) G.at(0, 0, 0, i * Math.PI / 2, g => { g.flat(0, .05, 7.4, 2, 9.2, '#d8cbb0', 6); B.tree(g, 5.5, 5.5, 6 + i * .5, ['#4f8a3a', '#6aa045', '#3f7a3a', '#5d9440'][i]); B.tree(g, 9, 4, 5, '#5d9440'); B.bush(g, 3.6, 3.6, .8); g.at(1.9, 0, 6, -Math.PI / 2, q => DEF.bank.b(q, WOOD)); for (let k = 0; k < 12; k++) B.flower(g, 4 + (k % 4) * .5, 9 + Math.floor(k / 4) * .5, COLS[(k * 5 + i) % 7]); }); DEF.brunnen.b(G, STONE); }, { need: { gruen: 260, spass: 60 } });
platz('spass', 'fussball', 'Fußballplatz', [5, 3], 38000, G => { for (let i = 0; i < 10; i++) G.box(-16.2 + i * 3.6, 0, 0, 3.6, .05, 22, i % 2 ? '#5c9a43' : '#69a84d', 6); const L = (x, z, w, d) => G.flat(x, .08, z, w, d, '#fff', 6); L(0, 10, 34, .15); L(0, -10, 34, .15); L(-17, 0, .15, 20); L(17, 0, .15, 20); L(0, 0, .15, 20); for (const s of [-1, 1]) { L(s * 13, 0, .15, 10); L(s * 15, 5, 4, .15); L(s * 15, -5, 4, .15); G.at(s * 17.2, 0, 0, s * Math.PI / 2, g => DEF.tor.b(g)); for (const z of [-11, 11]) { G.cyl(s * 14, 0, z, .12, 9, '#c9ccd1'); G.box(s * 14, 9, z, 1.6, .7, .3, '#fff6d8', 1); } } G.at(0, .07, 0, 0, g => g.ring(0, 0, 0, 3, .07, '#fff', 6), Math.PI / 2); G.ball(1, .25, .6, .2, '#fff'); }, { need: { spass: 170 } });
platz('spass', 'freibad', 'Freibad', [3, 2], 90000, G => { G.box(0, 0, 0, 23.4, .12, 15.4, '#e4dccb', 6); G.box(-2, .1, 0, 15, .06, 8.4, '#f7f4ee', 6); G.box(-2, .13, 0, 14, .06, 7.4, '#3fb4d8', 6); for (let i = -1; i < 2; i++) G.box(-2, .16, i * 1.8, 14, .05, .1, '#fff', 6); G.at(8.6, 0, 1, Math.PI * 1.5, g => { g.box(0, 0, -1.4, 1.2, 3.4, 1.2, '#f2c531'); g.at(0, 1.8, 1.4, 0, q => q.box(0, 0, 0, 1.1, .12, 5.4, '#2b7fc0'), .62); }); for (let i = 0; i < 5; i++) { const x = -9 + i * 3; G.box(x, .3, 6.2, .8, .12, 1.9, COLS[i]); G.cyl(x + 1, .1, 6.4, .05, 2.2, '#eee'); G.cyl(x + 1, 2.1, 6.4, 1.2, .5, COLS[(i + 3) % 7], 0, .05, 10); } }, { jobs: 6, need: { spass: 190, gesund: 30 } });
platz('spass', 'riesenrad', 'Riesenrad', [3, 2], 85000, G => { G.box(0, 0, 0, 14, .3, 9, '#cbc3b6', 6); for (const z of [-1.6, 1.6]) for (const s of [-1, 1]) G.at(s * 3.2, 0, z, 0, g => g.box(0, 0, 0, .4, 12.8, .4, '#f4f2ec'), 0, s * .26); G.at(0, 12, 0, 0, g => g.cyl(0, -2, 0, .5, 4, '#c8322d'), Math.PI / 2); G.box(6, .3, 3, 2, 2.4, 2, '#f2c531'); G.box(6, 2.7, 3, 2.6, .3, 2.6, '#c8322d'); }, { jobs: 6, need: { spass: 200 }, anim: { y: 12, z: 0, axis: 'z', v: .22, b: G => { for (const z of [-1, 1]) G.ring(0, 0, z, 10, .16, '#f4f2ec', 0, 32); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; G.at(0, 0, 0, 0, g => { g.box(0, 0, -1, .14, 10, .14, '#f4f2ec'); g.box(0, 0, 1, .14, 10, .14, '#f4f2ec'); g.ball(0, 10, 1.25, .2, '#ffe28a', 1, 1, 0); g.ball(0, 6, 1.2, .16, '#ff7a5c', 1, 1, 0); }, 0, a); G.ball(Math.sin(a) * 10, Math.cos(a) * 10, 0, 1.05, COLS[i % 7], 0, .95); } } } });
platz('spass', 'karussell', 'Karussell', [1, 1], 28000, G => { G.cyl(0, 0, 0, 3.7, .35, '#a8322d', 0, 3.7, 20); G.cyl(0, .35, 0, .6, 3.4, '#f2c531'); G.cyl(0, 3.7, 0, 4, 1.7, '#c8322d', 0, .15, 16); G.ball(0, 5.5, 0, .25, '#f2c531'); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; G.ball(Math.cos(a) * 3.9, 3.65, Math.sin(a) * 3.9, .14, '#ffe28a', 1, 1, 0); } }, { need: { spass: 80 }, anim: { y: .35, z: 0, axis: 'y', v: .8, b: G => { for (let i = 0; i < 6; i++) G.at(0, 0, 0, i * Math.PI / 3, g => { g.cyl(2.6, 0, 0, .05, 3.3, '#f2c531'); g.at(2.6, .5, 0, 0, q => B.animal(q, ['#f4f2ec', '#8a5a34', '#e9c98f'][i % 3], 1.2, 1, 0, .1)); }); } } });
// Spielplatz: alle Geräte zusammen auf einem Platz; welche davon stehen, wird im Fenster angetippt
const GERAETE = { klettern: 'Klettergerüst', rutsche: 'Rutsche', schaukel: 'Schaukel', sandkasten: 'Sandkasten', wippe: 'Wippe', bank: 'Bänke', baum: 'Bäume' };
platz('spass', 'spielplatz', 'Spielplatz', [2, 2], 9000, (G, c, x = Object.keys(GERAETE)) => {
  const put = (t, px, pz, r, col) => { if (x.includes(t)) G.at(px, .1, pz, r, g => DEF[t].b(g, col || DEF[t].c)); };
  G.box(0, 0, 0, 15.2, .1, 15.2, '#e3cf9c', 6); G.flat(0, .11, 5.6, 2.2, 4, '#d8cbb0', 6); B.fence(G, 15.2, 15.2, c, 2.6);
  put('klettern', -4.6, -4); put('rutsche', 0, -4.2, 0, c); put('schaukel', 4.4, -4); put('sandkasten', -4.4, 2.2); put('wippe', 4.2, 1.6, .35);
  put('bank', -4.4, 6.5, Math.PI); put('bank', 4.4, 6.5, Math.PI);
  if (x.includes('baum')) for (const [a, b, h] of [[-6.4, -6.5, 5], [6.4, -6.6, 5.6], [6.5, 5.2, 4.6]]) B.tree(G, a, b, h, '#5d9440');
}, { c: '#c8322d', p: { x: Object.keys(GERAETE) }, parts: GERAETE, need: { spass: 90 } });
deco('spass', 'rutsche', 'Rutsche', 1200, (G, c) => { for (const x of [-.5, .5]) for (const z of [-1.5, -.6]) G.box(x, 0, z, .1, 2.6, .1, WOOD); G.box(0, 1.7, -1.05, 1.1, .1, 1, WOOD); G.at(0, .98, .75, 0, g => { g.box(0, 0, 0, .8, .08, 3.2, c); g.box(-.4, .05, 0, .07, .28, 3.2, c); g.box(.4, .05, 0, .07, .28, 3.2, c); }, .52); for (let i = 1; i < 5; i++) G.box(0, i * .38, -1.6, .9, .07, .07, WOOD); G.box(0, 2.6, -1.05, 1.4, .1, 1.3, c); }, { c: '#c8322d', need: { spass: 12 } });
deco('spass', 'schaukel', 'Schaukel', 900, (G, c) => { for (const x of [-1.7, 1.7]) for (const s of [-1, 1]) G.at(x, 0, s * .8, 0, g => g.box(0, 0, 0, .12, 2.6, .12, c), -s * .3); G.box(0, 2.45, 0, 3.7, .13, .13, c); for (const x of [-.8, .8]) { for (const q of [-.25, .25]) G.box(x + q, .55, 0, .03, 1.95, .03, '#777'); G.box(x, .5, 0, .6, .06, .28, '#2e3138'); } }, { c: '#2b7fc0', need: { spass: 10 } });
deco('spass', 'wippe', 'Wippe', 500, (G, c) => { G.box(0, 0, 0, .4, .5, .4, IRON); G.at(0, .55, 0, 0, g => { g.box(0, 0, 0, 3.4, .1, .32, c); for (const s of [-1, 1]) g.box(s * 1.3, .1, 0, .06, .4, .3, IRON); }, 0, .18); }, { c: '#4a9a4f', need: { spass: 6 } });
deco('spass', 'sandkasten', 'Sandkasten', 400, (G, c) => { G.box(0, 0, 0, 2.6, .18, 2.6, '#e6cf96', 6); for (let i = 0; i < 4; i++) G.at(0, 0, 0, i * Math.PI / 2, g => g.box(0, 0, 1.35, 2.9, .3, .22, WOOD)); G.cyl(.4, .18, .3, .28, .3, '#d9bf80', 0, .18); G.cyl(-.6, .18, -.4, .14, .22, c, 0, .18); }, { c: '#c8322d', need: { spass: 6 } });
deco('spass', 'klettern', 'Klettergerüst', 1500, (G, c) => { for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) G.cyl(x, 0, z, .05, 2.2, c); for (const y of [.7, 1.4, 2.15]) for (const k of [-1, 0, 1]) { G.box(k, y, 0, .08, .08, 2, c); G.box(0, y, k, 2, .08, .08, c); } }, { c: '#e58a1f', need: { spass: 12 } });
deco('spass', 'tor', 'Fußballtor', 300, G => { for (const x of [-1.8, 1.8]) G.box(x, 0, 0, .12, 2.1, .12, '#fff'); G.box(0, 2.05, 0, 3.72, .12, .12, '#fff'); for (let i = 0; i < 9; i++) G.box(-1.8 + i * .45, 0, -.9, .02, 2, .02, '#dedede'); for (let i = 0; i < 5; i++) G.box(0, i * .45, -.9, 3.6, .02, .02, '#dedede'); }, { need: { spass: 5 } });
deco('spass', 'tischtennis', 'Tischtennis', 700, (G, c) => { G.box(0, .72, 0, 1.5, .08, 2.7, c); G.box(0, .8, 0, .05, .02, 2.7, '#fff'); G.box(0, .8, 0, 1.6, .16, .03, '#eee'); for (const z of [-.8, .8]) G.box(0, 0, z, .9, .72, .15, STONE); }, { c: '#2b7fc0', need: { spass: 8 } });
deco('spass', 'brunnen', 'Brunnen', 6000, (G, c) => { G.cyl(0, 0, 0, 2.3, .6, c, 0, 2.3, 18); G.cyl(0, .5, 0, 2.05, .13, '#4fb4d6', 6, 2.05, 18); G.cyl(0, .5, 0, .3, 1.3, c); G.cyl(0, 1.7, 0, .4, .35, c, 0, 1.05, 14); G.cyl(0, 1.95, 0, .95, .12, '#4fb4d6', 6, .95, 14); G.cyl(0, 2, 0, .12, 1, '#d8f0f7', 0, .02, 6); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; G.at(Math.cos(a) * 1.25, .6, Math.sin(a) * 1.25, 0, g => g.box(0, 0, 0, .06, 1.4, .06, '#d8f0f7')); } }, { c: STONE, need: { spass: 25, gruen: 10 } });
deco('spass', 'statue', 'Statue', 5000, (G, c) => { G.box(0, 0, 0, 1.7, .3, 1.7, STONE); G.box(0, .3, 0, 1.2, 1.5, 1.2, STONE); G.at(0, 1.8, 0, 0, g => { B.person(g, c, c, c, c); g.at(.26, 1.35, 0, 0, q => q.box(0, 0, 0, .1, .7, .12, c), 0, -.3); }); G.pane(0, .8, .62, .7, .4, '#d9b44a'); }, { c: '#5d8a80', need: { spass: 15 } });
deco('spass', 'pavillon', 'Pavillon', 7000, (G, c) => { G.cyl(0, 0, 0, 2.6, .3, STONE, 0, 2.6, 8); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; G.cyl(Math.sin(a) * 2.2, .3, Math.cos(a) * 2.2, .08, 2.6, '#f7f4ee'); } G.cyl(0, 2.9, 0, 3, 1.6, c, 0, .15, 8); G.ball(0, 4.6, 0, .2, '#d9b44a'); }, { c: '#5d8a80', need: { spass: 20 } });
deco('spass', 'marktstand', 'Marktstand', 1800, (G, c) => { for (const x of [-1.3, 1.3]) for (const z of [-.8, .8]) G.box(x, 0, z, .08, 2.3, .08, WOOD); G.box(0, .8, .3, 2.6, .1, 1.1, WOOD); G.box(0, 0, .8, 2.6, .8, .06, WOOD); for (let i = 0; i < 6; i++) G.at(-1.25 + i * .5, 2.35, 0, 0, g => g.box(0, 0, 0, .5, .06, 2.2, i % 2 ? '#fff' : c), .16); for (let i = 0; i < 12; i++) G.ball(-1.1 + (i % 6) * .44, 1, .1 + Math.floor(i / 6) * .4, .14, ['#c8322d', '#e58a1f', '#4a9a4f'][Math.floor((i % 6) / 2)], 0, 1, 0); }, { c: '#c8322d', cs: COLS.slice(0, 6), need: { laden: 10, spass: 5 } });
deco('spass', 'zelt', 'Zelt', 200, (G, c) => { G.poly([[-1.1, 0, 1.4], [1.1, 0, 1.4], [0, 1.5, 1.4]], c).poly([[1.1, 0, -1.4], [-1.1, 0, -1.4], [0, 1.5, -1.4]], c).poly([[1.1, 0, 1.4], [1.1, 0, -1.4], [0, 1.5, -1.4], [0, 1.5, 1.4]], c).poly([[-1.1, 0, -1.4], [-1.1, 0, 1.4], [0, 1.5, 1.4], [0, 1.5, -1.4]], c).poly([[-.35, 0, 1.42], [.35, 0, 1.42], [0, 1.1, 1.42]], '#2e3138'); }, { c: '#e58a1f', cs: COLS.slice(0, 5) });
deco('spass', 'feuer', 'Lagerfeuer', 80, G => { for (let i = 0; i < 9; i++) G.ball(Math.cos(i * .7) * .6, .1, Math.sin(i * .7) * .6, .16, '#8a8a86', 0, .8, 0); for (let i = 0; i < 3; i++) G.box(0, .08, 0, .9, .14, .14, WOOD, 0, i * 1.05); G.cyl(0, .15, 0, .28, .8, '#ff8a1f', 1, .02, 6); G.cyl(.08, .15, .05, .16, .5, '#ffd23a', 1, .02, 6); });
deco('spass', 'schneemann', 'Schneemann', 50, G => { G.ball(0, .45, 0, .52, '#fbfdff'); G.ball(0, 1.15, 0, .37, '#fbfdff'); G.ball(0, 1.68, 0, .26, '#fbfdff'); G.at(0, 1.66, .24, 0, g => g.cyl(0, 0, 0, .06, .35, '#e58a1f', 0, .01, 6), Math.PI / 2); G.cyl(0, 1.85, 0, .33, .05, '#222'); G.cyl(0, 1.88, 0, .21, .35, '#222'); for (const x of [-.09, .09]) G.ball(x, 1.76, .23, .035, '#111', 0, 1, 0); for (const y of [1, 1.2]) G.ball(0, y, .37, .04, '#111', 0, 1, 0); G.box(0, 1.42, 0, .62, .12, .6, '#c8322d'); });

// Straßenmöbel
deco('strasse', 'laterne', 'Laterne', 350, (G, c) => { G.cyl(0, 0, 0, .14, .5, c); G.cyl(0, 0, 0, .07, 5, c, 0, .05, 8); G.box(0, 5, .45, .09, .09, 1.1, c); G.box(0, 4.88, .95, .3, .12, .65, c); G.box(0, 4.83, .95, .24, .06, .55, '#ffe6b0', 1); }, { c: IRON, lamp: [0, .95], step: 14 });
deco('strasse', 'laterne2', 'Alte Laterne', 480, (G, c) => { G.cyl(0, 0, 0, .2, .6, c, 0, .12, 8); G.cyl(0, .5, 0, .06, 2.6, c); G.cyl(0, 3.1, 0, .14, .5, '#ffdf9a', 1, .22, 6); G.cyl(0, 3.6, 0, .3, .28, c, 0, .03, 6); }, { c: '#26402f', lamp: [0, 0], step: 10 });
deco('strasse', 'ampel', 'Ampel', 1500, G => { G.cyl(0, 0, 0, .08, 3.6, IRON); G.box(0, 2.6, .12, .36, 1.05, .26, '#1c1e22'); [['#ff3020', 2], ['#ffb020', 3], ['#30e060', 4]].forEach(([c, g], i) => G.ball(0, 3.45 - i * .32, .27, .12, c, g)); });
deco('strasse', 'bank', 'Parkbank', 200, (G, c) => { for (let i = 0; i < 3; i++) G.box(0, .44, -.16 + i * .16, 1.8, .05, .13, c); for (let i = 0; i < 2; i++) G.box(0, .64 + i * .2, -.26 - i * .04, 1.8, .13, .05, c); for (const x of [-.7, .7]) { G.box(x, 0, 0, .07, .44, .46, IRON); G.box(x, .44, -.25, .07, .5, .06, IRON); } }, { c: WOOD, step: 6, need: { gruen: 2 } });
deco('strasse', 'muell', 'Mülleimer', 90, (G, c) => { G.cyl(0, .15, 0, .24, .7, c, 0, .28, 10); G.cyl(0, .85, 0, .3, .08, '#222'); G.cyl(0, 0, 0, .05, .2, IRON); }, { c: '#e58a1f', step: 10 });
deco('strasse', 'recycling', 'Müllcontainer', 400, G => ['#2b7fc0', '#4a9a4f', '#f2c531'].forEach((c, i) => { G.box(-1.3 + i * 1.3, .12, 0, 1.1, 1, .9, c); G.box(-1.3 + i * 1.3, 1.12, 0, 1.16, .12, .96, '#33373d'); }));
deco('strasse', 'briefkasten', 'Briefkasten', 120, G => { G.box(0, 0, 0, .1, .8, .1, IRON); G.box(0, .8, 0, .55, .75, .4, '#f7c600'); G.pane(0, 1.35, .21, .4, .05, '#222'); G.pane(0, .95, .21, .3, .25, '#fff'); });
deco('strasse', 'hydrant', 'Hydrant', 150, (G, c) => { G.cyl(0, 0, 0, .18, .75, c); G.ball(0, .75, 0, .18, c); G.box(0, .42, 0, .55, .15, .15, c); }, { c: '#c8322d' });
deco('strasse', 'telefon', 'Telefonzelle', 900, (G, c) => { for (const x of [-.45, .45]) for (const z of [-.45, .45]) G.box(x, 0, z, .1, 2.4, .1, c); G.box(0, 2.3, 0, 1.05, .3, 1.05, c); G.box(0, 0, 0, 1, .15, 1, c); for (let i = 0; i < 4; i++) G.at(0, 0, 0, i * Math.PI / 2, g => { g.pane(0, .2, .44, .8, 2.1, '#9cb8c0', 1); g.box(0, .9, .45, .8, .05, .04, c); g.box(0, 1.5, .45, .8, .05, .04, c); }); }, { c: '#c8322d' });
deco('strasse', 'haltestelle', 'Bushaltestelle', 2500, (G, c) => { for (const x of [-1.8, 1.8]) G.box(x, 0, -.6, .1, 2.4, .1, IRON); G.box(0, 2.4, 0, 4.1, .12, 1.7, c); G.pane(0, .4, -.55, 3.5, 1.8, '#9cc0c8', 1); G.box(0, .45, -.3, 2.6, .07, .4, WOOD); G.box(2.5, 0, .5, .07, 2.8, .07, IRON); G.at(2.5, 2.6, .5, 0, g => { g.cyl(0, 0, 0, .35, .06, '#f7c600', 0, .35, 16); g.cyl(0, .02, 0, .27, .06, '#1f7a3d', 0, .27, 16); }, Math.PI / 2); }, { c: '#4b4f57', need: { spass: 5 } });
platz('strasse', 'bahnsteig', 'Bahnsteig', [3, 1], 12000, (G, c) => {
  G.box(0, 0, .6, 23.4, .75, 6.4, '#bdb7ab', 6); G.flat(0, .76, 3.3, 23.4, .3, '#f4f2ec', 6); for (const x of [-8, -2.7, 2.7, 8]) G.box(x, .75, -.6, .16, 3, .16, IRON); G.box(0, 3.75, -.2, 19, .16, 4, c); G.box(0, 3.6, -.2, 18, .1, .3, '#fff6d8', 1);
  for (const x of [-5.4, 5.4]) G.at(x, .75, -.9, 0, g => DEF.bank.b(g, WOOD)); for (const x of [-10.6, 10.6]) G.at(x, .75, -.4, 0, g => DEF.laterne2.b(g, IRON)); for (const x of [-1.1, 1.1]) G.box(x, .75, -1.4, .08, 1.9, .08, '#9aa0a6'); G.box(0, 1.9, -1.4, 2.6, .8, .06, '#1f5f8b'); G.box(-11.9, 0, .6, .6, .35, 3, '#bdb7ab', 6); G.box(11.9, 0, .6, .6, .35, 3, '#bdb7ab', 6);
}, { c: '#4b4f57', rail: 1, need: { spass: 40 }, txt: 'Bahnhof', label: { y: 1.94, z: -1.36, w: 2.5, h: .72, bg: '#1f5f8b', fg: '#ffffff' } });
deco('strasse', 'schild', 'Schild mit Text', 100, G => { for (const x of [-1, 1]) G.box(x, 0, 0, .08, 1.9, .08, '#9aa0a6'); G.box(0, 1.15, 0, 2.5, .85, .06, '#f7c600'); }, { txt: 'Willkommen', label: { y: 1.18, z: .04, w: 2.4, h: .78, bg: '#ffcc00', fg: '#141414', both: 1 } });
deco('strasse', 'stop', 'Stoppschild', 90, G => { G.box(0, 0, 0, .07, 2.6, .07, '#9aa0a6'); G.at(0, 2.5, .05, 0, g => { g.cyl(0, 0, 0, .46, .04, '#fff', 0, .46, 8); g.cyl(0, .02, 0, .41, .04, '#c8101a', 0, .41, 8); }, Math.PI / 2); G.box(0, 2.45, .1, .55, .1, .02, '#fff'); });
deco('strasse', 'litfass', 'Litfaßsäule', 800, G => { G.cyl(0, 0, 0, .75, .3, '#8a8f96', 0, .75, 16); G.cyl(0, .3, 0, .65, 2.6, '#f3ead8', 0, .65, 16); G.cyl(0, 2.9, 0, .85, .5, '#2f6b4f', 0, .1, 16); for (let i = 0; i < 6; i++) G.at(0, 0, 0, i * Math.PI / 3, g => g.box(0, .7 + (i % 2) * .9, .62, .6, .85, .06, COLS[i])); });
deco('strasse', 'fahrradst', 'Fahrradständer', 250, (G, c) => { for (let i = 0; i < 5; i++) G.at(-1.4 + i * .7, 0, 0, Math.PI / 2, g => { g.box(-.35, 0, 0, .06, .75, .06, '#b9bdc2'); g.box(.35, 0, 0, .06, .75, .06, '#b9bdc2'); g.box(0, .72, 0, .76, .06, .06, '#b9bdc2'); }); G.at(-1.05, 0, 0, 0, g => DEF.fahrrad.b(g, c)); G.at(.35, 0, 0, 0, g => DEF.fahrrad.b(g, '#2b7fc0')); }, { c: '#c8322d' });
deco('strasse', 'poller', 'Poller', 60, G => { G.cyl(0, 0, 0, .1, .9, '#33373d'); G.cyl(0, .65, 0, .105, .12, '#fff'); }, { step: 1.8 });
deco('strasse', 'zaun', 'Zaun', 60, (G, c) => { for (let i = 0; i < 6; i++) G.box(-1 + i * .4, 0, 0, .13, 1, .07, c); G.box(0, .3, -.04, 2.05, .09, .05, c); G.box(0, .7, -.04, 2.05, .09, .05, c); }, { c: '#f4f1ea', step: 2, dir: 1 });
deco('strasse', 'mauer', 'Mauer', 120, (G, c) => { G.box(0, 0, 0, 2.05, 1.2, .35, c); G.box(0, 1.2, 0, 2.05, .12, .5, STONE); }, { c: '#a5614c', step: 2, dir: 1 });
deco('strasse', 'kuebel', 'Blumenkübel', 130, (G, c) => { G.cyl(0, 0, 0, .45, .6, c, 0, .6, 10); for (let i = 0; i < 9; i++) G.ball(Math.cos(i * 2.4) * .12 * Math.sqrt(i) * 1.2, .72, Math.sin(i * 2.4) * .12 * Math.sqrt(i) * 1.2, .16, i % 3 ? COLS[(i * 2) % 7] : '#4f8a3a', 0, 1, 0); }, { c: '#a5614c', step: 4, need: { gruen: 2 } });
deco('strasse', 'cafetisch', 'Cafétisch', 220, (G, c) => { G.cyl(0, 0, 0, .05, 2.5, '#eee'); G.cyl(0, .72, 0, .55, .05, '#f7f4ee', 0, .55, 14); G.cyl(0, 2.2, 0, 1.4, .55, c, 0, .05, 8); for (const s of [-1, 1]) { G.box(s * .85, .42, 0, .4, .05, .4, WOOD); G.box(s * 1.03, .45, 0, .05, .45, .4, WOOD); G.box(s * .85, 0, 0, .3, .42, .3, IRON); } }, { c: '#c8322d', cs: COLS.slice(0, 5), need: { spass: 3 } });
deco('strasse', 'ladesaeule', 'E-Ladesäule', 900, G => { G.box(0, 0, 0, .5, 1.6, .35, '#f4f2ec'); G.pane(0, 1.05, .19, .36, .35, '#4ad07a', 1); G.box(0, 1.6, 0, .54, .1, .4, '#4a9a4f'); G.box(.3, .5, .1, .07, .6, .07, '#222'); });
deco('strasse', 'xmas', 'Weihnachtsbaum', 1200, G => { G.cyl(0, 0, 0, .3, .8, WOOD); for (let i = 0; i < 5; i++) G.cyl(0, .7 + i * 1.25, 0, 2.3 - i * .42, 2, '#2c6138', 0, .1, 12); const cs = ['#ff4b3a', '#ffd23a', '#4aa8ff', '#ff8ad0']; for (let i = 0; i < 46; i++) { const h = i / 46, y = .95 + h * 6, r = (2.25 * (1 - h) + .12); G.ball(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r, .12, cs[i % 4], 1, 1, 0); } G.ball(0, 7.8, 0, .32, '#ffe26a', 1, 1, 0); }, { need: { spass: 15 } });

// Natur
const G5 = ['#4f8a3a', '#6aa045', '#3f7a3a', '#5d9440', '#79a848'];
deco('natur', 'baum', 'Laubbaum', 120, (G, c) => B.tree(G, 0, 0, 7, c), { c: G5[0], cs: G5, step: 6, vary: 1, need: { gruen: 3 } });
deco('natur', 'eiche', 'Große Eiche', 260, (G, c) => { G.cyl(0, 0, 0, .5, 4, '#5f4430', 0, .3, 8); for (const [x, y, z, r] of [[0, 6.6, 0, 2.7], [2, 5.4, .6, 1.9], [-2, 5.6, -.4, 2], [.4, 5.4, -2, 1.8], [-.3, 5.2, 2, 1.8]]) G.ball(x, y, z, r, c, 5, .9); }, { c: '#46783a', cs: ['#46783a', '#5b8a3e'], step: 9, vary: 1, need: { gruen: 6 } });
deco('natur', 'birke', 'Birke', 130, (G, c) => { G.cyl(0, 0, 0, .15, 6.4, '#ece9e2', 0, .07, 7); for (let i = 0; i < 6; i++) G.box(0, .5 + i * .7, .1, .16, .07, .1, '#3a3a38'); for (const [x, y, z, r] of [[0, 6.6, 0, 1.15], [.5, 5.4, .3, 1.1], [-.5, 5, -.2, 1.05], [0, 4.2, .1, .9]]) G.ball(x, y, z, r, c, 5, 1.2); }, { c: '#8ab54e', step: 5, vary: 1, need: { gruen: 3 } });
deco('natur', 'tanne', 'Tanne', 110, (G, c) => { G.cyl(0, 0, 0, .22, 1.4, '#5f4430'); for (let i = 0; i < 4; i++) G.cyl(0, 1 + i * 1.55, 0, 1.9 - i * .4, 2.4, c, 0, .08, 9); }, { c: '#2f6440', cs: ['#2f6440', '#38704a', '#29583a'], step: 5, vary: 1, need: { gruen: 3 } });
deco('natur', 'kirsche', 'Kirschbaum', 220, G => B.tree(G, 0, 0, 5.4, '#f0a9c0'), { step: 6, vary: 1, need: { gruen: 4 } });
deco('natur', 'palme', 'Palme', 260, G => { for (let i = 0; i < 6; i++) G.cyl(i * i * .03, i * 1.05, 0, .2 - i * .012, 1.1, i % 2 ? '#8d6b48' : '#9a7751', 0, .17 - i * .012, 7); for (let i = 0; i < 8; i++) G.at(1, 6.3, 0, i * Math.PI / 4, g => { g.at(0, 0, .8, 0, q => q.box(0, 0, 0, .5, .05, 1.7, '#4f9a48'), .15); g.at(0, -.45, 2.1, 0, q => q.box(0, 0, 0, .38, .05, 1.4, '#5aa552'), .75); }); G.ball(.9, 6.1, .2, .17, '#6b4a2a'); G.ball(1.2, 6.1, -.1, .17, '#6b4a2a'); }, { step: 6, vary: 1, need: { gruen: 3 } });
deco('natur', 'busch', 'Busch', 40, (G, c) => { B.bush(G, 0, 0, .8, c); G.ball(-.5, .4, .3, .5, c, 5, .8); }, { c: '#4f7f3c', cs: G5, step: 2.4, vary: 1, need: { gruen: 1 } });
deco('natur', 'hecke', 'Hecke', 50, (G, c) => { G.box(0, 0, 0, 2.05, 1.15, .7, c, 5); G.box(0, 1.1, 0, 1.95, .12, .55, '#6a9a48', 5); }, { c: '#47763a', step: 2, dir: 1, need: { gruen: 1 } });
deco('natur', 'beet', 'Blumenbeet', 80, (G, c) => { G.box(0, 0, 0, 2.4, .14, 1.4, '#6b4a33'); for (let i = 0; i < 24; i++) B.flower(G, -1 + (i % 8) * .29, -.45 + Math.floor(i / 8) * .45, i % 2 ? c : ['#fff', '#f2c531'][i % 4 / 2 | 0], .4 + (i % 3) * .06); }, { c: '#d8354a', cs: ['#d8354a', '#e58fb0', '#8a5fc0', '#f2c531', '#e58a1f'], step: 2.5, dir: 1, need: { gruen: 2 } });
deco('natur', 'sonnenblume', 'Sonnenblumen', 60, G => { for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .5 + (i > 2 ? .2 : 0), z = i > 2 ? .4 : -.1, h = 1.5 + (i % 3) * .2; G.box(x, 0, z, .06, h, .06, '#4c8a3a'); G.box(x + .1, h * .5, z, .3, .03, .16, '#5c9a43'); G.at(x, h, z + .06, 0, g => { g.cyl(0, 0, 0, .27, .05, '#f7c21f', 0, .27, 10); g.cyl(0, .03, 0, .13, .05, '#5a3a1e', 0, .13, 8); }, 1.3); } }, { step: 1.6, need: { gruen: 1 } });
deco('natur', 'fels', 'Felsen', 50, (G, c) => { G.ball(0, .35, 0, .95, c, 0, .75, 0); G.ball(.9, .2, .4, .5, c, 0, .75, 0); G.ball(-.6, .15, .7, .35, c, 0, .8, 0); }, { c: '#8f8d88', vary: 1, step: 3 });
deco('natur', 'stumpf', 'Baumstumpf', 20, G => { G.cyl(0, 0, 0, .45, .5, '#6b4a33', 0, .38, 10); G.cyl(0, .5, 0, .34, .02, '#d8b98a', 0, .34, 10); G.at(.6, .15, .5, .6, g => { g.box(0, 0, 0, .06, .7, .06, WOOD); g.box(.1, .62, 0, .3, .16, .06, '#b9bdc2'); }, 0, .5); });
deco('natur', 'pilze', 'Pilze', 10, G => { for (const [x, z, h] of [[0, 0, .35], [.3, .15, .24], [-.22, .2, .2]]) { G.cyl(x, 0, z, .06, h, '#f3ead8'); G.ball(x, h, z, h * .55, '#c8322d', 0, .55); G.ball(x, h * 1.3, z + .02, .03, '#fff', 0, 1, 0); } });
deco('natur', 'schilf', 'Schilf', 30, G => { for (let i = 0; i < 14; i++) { const x = Math.cos(i * 2.4) * .14 * Math.sqrt(i), z = Math.sin(i * 2.4) * .14 * Math.sqrt(i), h = 1.3 + (i % 4) * .2; G.box(x, -.4, z, .04, h, .04, '#6f8a3e'); if (i % 2) G.cyl(x, h - .4, z, .06, .3, '#6b4a2a', 0, .06, 6); } }, { water: 2, step: 1.4, need: { gruen: 1 } });
deco('natur', 'seerose', 'Seerosen', 30, G => { for (const [x, z, r] of [[0, 0, .5], [.9, .4, .38], [-.5, .8, .42]]) G.cyl(x, .02, z, r, .03, '#4f8a3a', 0, r, 12); G.ball(0, .12, 0, .18, '#f0a9c0', 0, .8, 0); G.ball(.9, .1, .4, .13, '#fff', 0, .8, 0); }, { water: 1, step: 2, need: { gruen: 1 } });

// Fahrzeuge & Tiere
deco('leben', 'auto', 'Auto', 900, (G, c) => B.car(G, c, 'auto'), { c: '#c8322d', cs: COLS });
deco('leben', 'van', 'Lieferwagen', 1400, (G, c) => B.car(G, c, 'van'), { c: '#f4f2ec', cs: COLS });
deco('leben', 'bus', 'Bus', 5000, (G, c) => B.car(G, c, 'bus'), { c: '#c8322d' });
deco('leben', 'loeschzug', 'Feuerwehrauto', 7000, G => { G.box(0, .5, -.8, 2.2, 2.1, 5, '#c8322d'); G.box(0, .5, 2.6, 2.2, 1.9, 1.8, '#c8322d'); G.box(0, 1.5, 2.85, 2.1, .75, 1.4, '#2b3a47'); G.box(0, 1.1, -.8, 2.24, .2, 5, '#fff'); G.at(0, 2.8, -.6, 0, g => { for (const x of [-.35, .35]) g.box(x, 0, 0, .1, .12, 5.4, '#c9ccd1'); for (let i = 0; i < 9; i++) g.box(0, 0, -2.5 + i * .6, .7, .08, .08, '#c9ccd1'); }, -.05); for (const x of [-.6, .6]) G.box(x, 2.4, 2.6, .4, .25, .3, '#2f7bff', 1); for (const x of [-1, 1]) for (const z of [-2.2, 2.2]) B.wheel(G, x, .5, z, .5); });
deco('leben', 'trecker', 'Traktor', 3500, (G, c) => { G.box(0, .8, .8, .9, .8, 1.9, c); G.box(0, .7, -.6, 1.2, .6, 1.2, c); for (const x of [-.55, .55]) for (const z of [-1, 0]) G.box(x, 1.3, z, .07, 1.2, .07, '#222'); G.box(0, 2.5, -.5, 1.4, .1, 1.4, c); for (const x of [-.8, .8]) { B.wheel(G, x, .8, -.6, .8, .35); B.wheel(G, x * .85, .45, 1.4, .45, .25); } G.cyl(.25, 1.6, 1.3, .05, .7, '#222'); }, { c: '#4a9a4f' });
deco('leben', 'fahrrad', 'Fahrrad', 80, (G, c) => { for (const z of [-.5, .5]) G.at(0, .34, z, Math.PI / 2, g => g.ring(0, 0, 0, .32, .03, '#222', 0, 14)); G.at(0, .5, 0, 0, g => g.box(0, 0, 0, .05, .05, .75, c), .15); G.box(0, .34, 0, .05, .5, .05, c); G.box(0, .84, -.05, .14, .06, .26, '#222'); G.box(0, .34, .42, .04, .6, .04, c); G.box(0, .92, .42, .5, .04, .04, '#222'); }, { c: '#2b7fc0', cs: COLS.slice(0, 6) });
deco('leben', 'boot', 'Ruderboot', 400, (G, c) => { G.box(0, -.15, 0, 1.3, .5, 2.8, c); G.at(0, -.15, 1.4, Math.PI / 4, g => g.box(0, 0, 0, .92, .5, .92, c)); G.box(0, .3, 0, 1, .06, 2.6, '#6b4a2a'); for (const z of [-.7, .5]) G.box(0, .38, z, 1.2, .07, .3, '#d8b98a'); G.box(0, .42, 0, 3.4, .05, .08, '#d8b98a', 0, .5); }, { c: '#f4f2ec', cs: COLS, water: 1 });
deco('leben', 'segelboot', 'Segelboot', 6000, (G, c) => { G.box(0, -.3, -.3, 1.8, .8, 4.6, '#f4f2ec'); G.at(0, -.3, 2, Math.PI / 4, g => g.box(0, 0, 0, 1.27, .8, 1.27, '#f4f2ec')); G.box(0, .25, -.3, 1.84, .14, 4.6, c); G.box(0, .5, .2, 1.1, .4, 1.6, WOOD); G.cyl(0, .4, .5, .07, 6.6, '#d8b98a'); for (const s of [0, 1]) { const q = s ? [[.02, 1.2, .4], [.02, 1.2, -2.4], [.02, 6.7, .4]] : [[-.02, 1.2, -2.4], [-.02, 1.2, .4], [-.02, 6.7, .4]]; G.poly(q, '#fffdf6'); const k = s ? [[.02, 1.1, 2.6], [.02, 1.1, .7], [.02, 5.6, .6]] : [[-.02, 1.1, .7], [-.02, 1.1, 2.6], [-.02, 5.6, .6]]; G.poly(k, c); } }, { c: '#c8322d', cs: COLS.slice(0, 6), water: 1 });
const tier = (id, name, cost, b, o) => deco('leben', id, name, cost, b, { need: { gruen: 1 }, animal: 1, ...o });
tier('hund', 'Hund', 60, (G, c) => B.animal(G, c, .75, .55, 0, .08), { c: '#8a5a34', cs: ['#8a5a34', '#e9c98f', '#2e3138', '#f4f2ec'] });
tier('katze', 'Katze', 40, (G, c) => B.animal(G, c, .5, .36, 0, .05), { c: '#e58a1f', cs: ['#e58a1f', '#2e3138', '#8a8f96', '#f4f2ec'] });
tier('kuh', 'Kuh', 400, G => { B.animal(G, '#f4f2ec', 2, 1.5, '#4a3a30', .18); G.box(.38, .95, .2, .1, .45, .6, '#4a3a30'); G.box(-.38, 1, -.4, .1, .4, .55, '#4a3a30'); G.box(0, 1.34, .5, .6, .06, .5, '#4a3a30'); });
tier('schaf', 'Schaf', 150, G => { for (const x of [-.18, .18]) for (const z of [-.3, .3]) G.box(x, 0, z, .08, .4, .08, '#33302e'); G.ball(0, .65, 0, .45, '#f7f3e8', 0, .85); G.ball(0, .65, -.3, .38, '#f7f3e8', 0, .85); G.box(0, .7, .5, .22, .26, .3, '#33302e'); });
tier('pferd', 'Pferd', 600, (G, c) => { B.animal(G, c, 1.8, 1.45, 0, .15); G.at(0, 1.25, .85, 0, g => g.box(0, 0, 0, .28, .8, .35, c), .4); G.box(0, 1.5, .8, .1, .5, .35, '#33302e'); }, { c: '#8a5a34', cs: ['#8a5a34', '#4a3224', '#e9d9bd'] });
tier('huhn', 'Huhn', 20, G => { G.ball(0, .28, 0, .2, '#f7f3e8', 0, .9); G.ball(0, .5, .16, .1, '#f7f3e8', 0, 1, 0); G.box(0, .57, .16, .04, .1, .12, '#c8322d'); G.box(0, .46, .28, .05, .05, .1, '#e58a1f'); for (const x of [-.07, .07]) G.box(x, 0, 0, .03, .14, .03, '#e58a1f'); });
tier('ente', 'Ente', 25, (G, c) => { G.ball(0, .12, 0, .22, c, 0, .7); G.ball(0, .4, .2, .11, '#2c6138', 0, 1, 0); G.box(0, .34, .34, .08, .04, .14, '#e58a1f'); }, { c: '#8f8578', water: 1 });
