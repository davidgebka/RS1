// Das Blatt Papier: Striche liegen in Kartenkoordinaten (-0.5 … 0.5 ist das Bauland)
const $ = id => document.getElementById(id);
// Ein Eintrag ist ein Strich {c: Farbe, w: Breite, p: [x, y, …]} oder ein Bildchen {t: Teil aus dem Katalog, p: [x, y]}
const PENS = [['Schwarz', '#22252a'], ['Rot', '#c8322d'], ['Orange', '#e58a1f'], ['Gelb', '#e8b400'], ['Grün', '#3f8a45'], ['Blau', '#2b7fc0'], ['Lila', '#7a4fae'], ['Braun', '#8a5a34'], ['Grau', '#8a8f96']];
const GROUNDPEN = { strasse: '#7d828a', weg: '#cdb27e', platz: '#b7a994', gras: '#7fb356', schiene: '#5f4a38', wiese: '#e08fa8', acker: '#8a6242', sand: '#e0c882', wasser: '#4a9cc8' };
let pcat = 'stifte', pick1 = { pen: 0 }, thick = 1, wipe = false; const sheetC = $('draw'), sheetX = sheetC.getContext('2d'), baseC = document.createElement('canvas'), baseX = baseC.getContext('2d');
let landImg = null;
function landPaper() { // blasse Karte des Geländes als Vorlage
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = S.g[idx(i, j)]; g.fillStyle = v === 5 ? '#cfe5f0' : v === 2 ? '#f5edd2' : '#f3f6ea'; g.fillRect(i, j, 1, 1); }
  g.fillStyle = '#dcebcf'; for (const o of S.objs) if (o.free) g.fillRect(toTile(o.x), toTile(o.z), 1, 1); landImg = c;
}
const stampSize = t => { const L = DEF[t].lot; return L ? Math.max(.075, Math.max(...L) / N * 1.6) : .052; };
const stampImg = {}, picWant = new Set(); let redrawT = null;
function imgOf(t) {
  const q = stampImg[t]; if (q) return q.ready ? q : null; if (!pics[t]) { picWant.add(t); return null; }
  const m = stampImg[t] = new Image(); m.onload = () => { m.ready = 1; clearTimeout(redrawT); redrawT = setTimeout(() => phase === 'paper' ? sheetRender() : phase === 'play' && miniRender(), 60); }; m.src = pics[t]; return null;
}
function drawOne(g, s, cx, cy, M, names) {
  const p = s.p;
  if (s.t) { const z = stampSize(s.t) * M, x = cx + p[0] * M, y = cy + p[1] * M, m = imgOf(s.t); if (m) g.drawImage(m, x - z / 2 * 4 / 3, y - z / 2, z * 4 / 3, z); else { g.fillStyle = '#c9ccd1'; g.fillRect(x - z / 3, y - z / 3, z / 1.5, z / 1.5); } if (names && DEF[s.t].lot) { g.font = `600 ${Math.max(11, M * .015)}px Barlow, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineWidth = 4; g.strokeStyle = '#fffef9'; g.strokeText(DEF[s.t].name, x, y + z * .46); g.fillStyle = '#22252a'; g.fillText(DEF[s.t].name, x, y + z * .46); } return; }
  g.strokeStyle = s.c; g.lineWidth = Math.max(1, s.w * M); g.globalAlpha = s.w > .012 ? .75 : 1; g.beginPath(); g.moveTo(cx + p[0] * M, cy + p[1] * M); if (p.length < 3) g.lineTo(cx + p[0] * M + .1, cy + p[1] * M);
  for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(cx + p[i] * M, cy + p[i + 1] * M, cx + (p[i] + p[i + 2]) / 2 * M, cy + (p[i + 1] + p[i + 3]) / 2 * M);
  if (p.length > 2) g.lineTo(cx + p[p.length - 2] * M, cy + p[p.length - 1] * M); g.stroke(); g.globalAlpha = 1;
}
// erst Flächen und Linien, dann die Bildchen, damit Häuser nie unter einer Straße verschwinden
function strokes(g, cx, cy, M, names, skip) { g.lineCap = g.lineJoin = 'round'; for (const st of [0, 1]) for (const s of S.sketch) if (!!s.t === !!st && !(skip && skip.has(s))) drawOne(g, s, cx, cy, M, names); }
function sheetDraw(g, W, H, cx, cy, M, names, skip) {
  g.fillStyle = '#fffef9'; g.fillRect(0, 0, W, H); if (landImg) { g.imageSmoothingEnabled = true; g.drawImage(landImg, cx - M / 2, cy - M / 2, M, M); }
  g.strokeStyle = '#1d3b5a14'; g.lineWidth = 1; g.beginPath(); const q = M / 16; for (let x = cx % q; x < W; x += q) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = cy % q; y < H; y += q) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  g.strokeStyle = '#16181b66'; g.lineWidth = Math.max(1, M / 500); g.strokeRect(cx - M / 2, cy - M / 2, M, M); strokes(g, cx, cy, M, names, skip);
}
let sv = { cx: 0, cy: 0, M: 1, d: 1 };
// Fertige Striche liegen auf einem eigenen Blatt; beim Malen kommt nur der laufende Strich dazu.
const active = new Map(); let paintQ = false;
function sheetRender() {
  const r = sheetC.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; const W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (sheetC.width !== W || sheetC.height !== H) { sheetC.width = baseC.width = W; sheetC.height = baseC.height = H; } sv = { cx: W / 2, cy: H / 2, M: Math.min(W, H) * .95, d };
  sheetDraw(baseX, W, H, sv.cx, sv.cy, sv.M, true, new Set([...active.values()].map(a => a.s)));
  if (!S.sketch.length) { const lines = ['Zeichne, wie deine Stadt werden soll.', 'Daraus wird dann deine Startstadt.', 'Das Quadrat ist dein Bauland.'], z = Math.min(34 * d, W / 15); baseX.font = `600 ${z}px Barlow, Arial, sans-serif`; baseX.textAlign = 'center'; baseX.textBaseline = 'middle'; baseX.fillStyle = '#4b5258'; lines.forEach((t, i) => baseX.fillText(t, W / 2, H / 2 + (i - 1) * z * 1.35)); }
  sheetPaint();
}
function sheetPaint() { paintQ = false; sheetX.drawImage(baseC, 0, 0); sheetX.lineCap = sheetX.lineJoin = 'round'; for (const a of active.values()) if (a.s) drawOne(sheetX, a.s, sv.cx, sv.cy, sv.M, true); }
const paintSoon = () => { if (!paintQ) { paintQ = true; requestAnimationFrame(sheetPaint); } };
function miniRender() {
  const c = $('minic'), g = c.getContext('2d'); c.width = 432; c.height = 320; // zeigt alles, auch Notizen neben der Karte
  let x = .52, y = .52; for (const s of S.sketch) for (let i = 0; i < s.p.length; i += 2) { x = Math.max(x, Math.abs(s.p[i]) + .02); y = Math.max(y, Math.abs(s.p[i + 1]) + .02); }
  sheetDraw(g, 432, 320, 216, 160, Math.min(216 / x, 160 / y)); $('mini').classList.toggle('none', !S.sketch.length); $('lay').textContent = S.sketch.length ? 'Auf den Boden legen' : 'Skizze zeichnen'; layRender();
}
// Skizze durchscheinend auf dem Gelände
let lay = null, layOn = false;
function layRender() {
  if (lay) { scene.remove(lay); lay.material.map.dispose(); lay.material.dispose(); lay.geometry.dispose(); lay = null; } $('lay').classList.toggle('on', layOn && !!S.sketch.length); $('lay').setAttribute('aria-pressed', layOn);
  if (!layOn || !S.sketch.length) return; const c = document.createElement('canvas'); c.width = c.height = 1024; strokes(c.getContext('2d'), 512, 512, 1024, true); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  lay = new THREE.Mesh(new THREE.PlaneGeometry(N * T, N * T).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .8, depthWrite: false })); lay.position.y = .3; scene.add(lay);
}
const sundo = []; let penAt = -1e9;
const sp = e => { const r = sheetC.getBoundingClientRect(); return [((e.clientX - r.left) * sv.d - sv.cx) / sv.M, ((e.clientY - r.top) * sv.d - sv.cy) / sv.M].map(v => Math.round(v * 2000) / 2000); };
const remember = () => { sundo.push(S.sketch.slice()); if (sundo.length > 80) sundo.shift(); };
function sketchUndo() { if (sundo.length) { active.clear(); S.sketch = sundo.pop(); sheetRender(); saveSoon(); } }
function wipeAt(e) { const [x, y] = sp(e), n = S.sketch.length; S.sketch = S.sketch.filter(s => { const q = .018 + (s.t ? stampSize(s.t) * .4 : s.w / 2); for (let i = 0; i < s.p.length; i += 2) if (Math.hypot(s.p[i] - x, s.p[i + 1] - y) < q) return false; return true; }); if (S.sketch.length !== n) sheetRender(); }
// Jeder Finger zeichnet für sich. So kann weder ein aufliegender Handballen noch ein
// verlorenes Loslassen den nächsten Strich verhindern.
function endStroke(id) { const a = active.get(id); if (!a) return; active.delete(id); sheetRender(); saveSoon(); }
sheetC.addEventListener('pointerdown', e => {
  e.preventDefault(); if (e.button > 0) return; if (e.pointerType === 'pen') penAt = performance.now(); else if (e.pointerType === 'touch' && (Math.max(e.width || 0, e.height || 0) > 80 || performance.now() - penAt < 700)) return; // Handballen
  if (e.pointerType !== 'touch' || e.isPrimary) for (const [id, a] of active) if (a.type === e.pointerType) endStroke(id); endStroke(e.pointerId);
  try { sheetC.setPointerCapture(e.pointerId); } catch { } remember(); const a = { type: e.pointerType }; active.set(e.pointerId, a);
  if (wipe) { a.wipe = 1; return wipeAt(e); } const first = !S.sketch.length, id = pick1.t;
  if (id && !DEF[id].ground) a.s = { t: id, p: sp(e) }; else a.s = { c: id ? GROUNDPEN[id] : PENS[pick1.pen][1], w: (id ? DEF[id].line ? .0156 : .032 : .005) * [.6, 1, 2.2][thick], p: sp(e) };
  S.sketch.push(a.s); if (first) sheetRender(); else paintSoon();
});
sheetC.addEventListener('pointermove', e => {
  const a = active.get(e.pointerId); if (!a) return; if (e.pointerType === 'pen') penAt = performance.now(); if (e.pointerType === 'mouse' && !e.buttons) return endStroke(e.pointerId); if (a.wipe) return wipeAt(e);
  const [x, y] = sp(e), p = a.s.p;
  if (a.s.t) { if (DEF[a.s.t].lot) { a.s.p = [x, y]; } else if (Math.hypot(x - p[0], y - p[1]) > stampSize(a.s.t) * .95) { a.s = { t: a.s.t, p: [x, y] }; S.sketch.push(a.s); sheetRender(); } return paintSoon(); } // Kleinteile beim Ziehen als Reihe
  let list = []; try { list = e.getCoalescedEvents(); } catch { } if (!list.length) list = [e]; // manche Browser liefern hier eine leere Liste
  for (const q of list) { const [x, y] = sp(q); if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) > .0025) p.push(x, y); } paintSoon();
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) sheetC.addEventListener(t, e => endStroke(e.pointerId));
for (const t of ['touchstart', 'touchmove']) sheetC.addEventListener(t, e => e.preventDefault(), { passive: false }); // kein Scrollen, keine Lupe
function pensDraw() {
  $('ptabs').innerHTML = [['stifte', 'Stifte'], ...CATS].map(([k, n]) => `<button data-c="${k}" class="${k === pcat ? 'on' : ''}">${n}</button>`).join('');
  $('pitems').innerHTML = pcat === 'stifte' ? PENS.map((p, i) => `<button data-p="${i}"><i style="--c:${p[1]}"></i>${p[0]}</button>`).join('') : ORDER.filter(id => DEF[id].cat === pcat).map(id => `<button data-t="${id}">${DEF[id].ground ? `<i style="--c:${GROUNDPEN[id]}"></i>` : `<span class="pic" style="${pics[id] ? `background-image:url(${pics[id]})` : ''}"></span>`}${DEF[id].name}</button>`).join('');
  picQ = ORDER.filter(id => DEF[id].cat === pcat && !DEF[id].ground && !pics[id]); pensMark();
}
function pensMark() {
  for (const b of $('pitems').children) b.classList.toggle('on', !wipe && (b.dataset.t ? b.dataset.t === pick1.t : pick1.pen === +b.dataset.p && !pick1.t));
  $('ptools').innerHTML = ['Dünn', 'Mittel', 'Dick'].map((n, i) => `<button data-w="${i}" class="${i === thick ? 'on' : ''}">${n}</button>`).join('') + `<button data-x="wipe" class="${wipe ? 'on' : ''}">Radiergummi</button><button data-x="undo">Zurück</button><button data-x="clear">Alles weg</button>`;
}
$('ptabs').onclick = e => { const k = e.target.closest('button')?.dataset.c; if (k) { pcat = k; pensDraw(); $('pitems').scrollLeft = 0; } };
$('pitems').onclick = e => { const b = e.target.closest('button'); if (!b) return; pick1 = b.dataset.t ? { t: b.dataset.t } : { pen: +b.dataset.p }; wipe = false; pensMark(); };
$('ptools').onclick = e => { const d = e.target.closest('button')?.dataset; if (!d) return; if (d.w) thick = +d.w; if (d.x === 'wipe') wipe = !wipe; if (d.x === 'undo') sketchUndo(); if (d.x === 'clear' && S.sketch.length) { remember(); active.clear(); S.sketch = []; sheetRender(); saveSoon(); } pensMark(); };
