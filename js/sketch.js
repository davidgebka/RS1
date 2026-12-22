// Das Blatt Papier: Striche liegen in Kartenkoordinaten (-0.5 … 0.5 ist das Bauland)
const $ = id => document.getElementById(id);
const PENS = [['Stift', '#22252a', .004], ['Straße', '#8a8f96', .02], ['Häuser', '#c8322d', .008], ['Wasser', '#2b7fc0', .02], ['Grün', '#4a9a4f', .02], ['Läden', '#e58a1f', .008]];
let pen = 0, thick = 1, wipe = false; const sheetC = $('draw'), sheetX = sheetC.getContext('2d');
let landImg = null;
function landPaper() { // blasse Karte des Geländes als Vorlage
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = S.g[idx(i, j)]; g.fillStyle = v === 5 ? '#cfe5f0' : v === 2 ? '#f5edd2' : '#f3f6ea'; g.fillRect(i, j, 1, 1); }
  g.fillStyle = '#dcebcf'; for (const o of S.objs) if (o.free) g.fillRect(toTile(o.x), toTile(o.z), 1, 1); landImg = c;
}
function strokes(g, cx, cy, M, only) {
  g.lineCap = g.lineJoin = 'round';
  for (const s of S.sketch) { if (only && s !== only) continue; g.strokeStyle = s.c; g.lineWidth = Math.max(1, s.w * M); g.globalAlpha = s.w > .012 ? .75 : 1; g.beginPath(); const p = s.p; g.moveTo(cx + p[0] * M, cy + p[1] * M); if (p.length < 3) g.lineTo(cx + p[0] * M + .1, cy + p[1] * M); for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(cx + p[i] * M, cy + p[i + 1] * M, cx + (p[i] + p[i + 2]) / 2 * M, cy + (p[i + 1] + p[i + 3]) / 2 * M); if (p.length > 2) g.lineTo(cx + p[p.length - 2] * M, cy + p[p.length - 1] * M); g.stroke(); }
  g.globalAlpha = 1;
}
function sheetDraw(g, W, H, cx, cy, M) {
  g.fillStyle = '#fffef9'; g.fillRect(0, 0, W, H); if (landImg) { g.imageSmoothingEnabled = true; g.drawImage(landImg, cx - M / 2, cy - M / 2, M, M); }
  g.strokeStyle = '#1d3b5a14'; g.lineWidth = 1; g.beginPath(); const q = M / 16; for (let x = cx % q; x < W; x += q) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = cy % q; y < H; y += q) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  g.strokeStyle = '#16181b66'; g.lineWidth = Math.max(1, M / 500); g.strokeRect(cx - M / 2, cy - M / 2, M, M); strokes(g, cx, cy, M);
}
let sv = { cx: 0, cy: 0, M: 1 };
function sheetRender() { const r = sheetC.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; const W = sheetC.width = r.width * d, H = sheetC.height = r.height * d; sv = { cx: W / 2, cy: H / 2, M: Math.min(W, H) * .95, d }; sheetDraw(sheetX, W, H, sv.cx, sv.cy, sv.M); }
function miniRender() {
  const c = $('minic'), g = c.getContext('2d'); c.width = 432; c.height = 320; // zeigt alles, auch Notizen neben der Karte
  let x = .52, y = .52; for (const s of S.sketch) for (let i = 0; i < s.p.length; i += 2) { x = Math.max(x, Math.abs(s.p[i]) + .02); y = Math.max(y, Math.abs(s.p[i + 1]) + .02); }
  sheetDraw(g, 432, 320, 216, 160, Math.min(216 / x, 160 / y)); $('mini').classList.toggle('none', !S.sketch.length); $('lay').textContent = S.sketch.length ? 'Auf den Boden legen' : 'Skizze zeichnen'; layRender();
}
// Skizze durchscheinend auf dem Gelände
let lay = null, layOn = false;
function layRender() {
  if (lay) { scene.remove(lay); lay.material.map.dispose(); lay.material.dispose(); lay.geometry.dispose(); lay = null; } $('lay').classList.toggle('on', layOn && !!S.sketch.length); $('lay').setAttribute('aria-pressed', layOn);
  if (!layOn || !S.sketch.length) return; const c = document.createElement('canvas'); c.width = c.height = 1024; strokes(c.getContext('2d'), 512, 512, 1024); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  lay = new THREE.Mesh(new THREE.PlaneGeometry(N * T, N * T).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .8, depthWrite: false })); lay.position.y = .3; scene.add(lay);
}
let cur = null, wiping = false; const sundo = [];
const sp = e => { const r = sheetC.getBoundingClientRect(); return [((e.clientX - r.left) * sv.d - sv.cx) / sv.M, ((e.clientY - r.top) * sv.d - sv.cy) / sv.M].map(v => Math.round(v * 2000) / 2000); };
function wipeAt(e) { const [x, y] = sp(e), n = S.sketch.length; S.sketch = S.sketch.filter(s => { for (let i = 0; i < s.p.length; i += 2) if (Math.hypot(s.p[i] - x, s.p[i + 1] - y) < .018 + s.w / 2) return false; return true; }); if (S.sketch.length !== n) sheetRender(); }
sheetC.addEventListener('pointerdown', e => { if (cur || wiping || e.button) return; try { sheetC.setPointerCapture(e.pointerId); } catch { } sundo.push(S.sketch.slice()); if (sundo.length > 80) sundo.shift(); if (wipe) { wiping = true; wipeAt(e); return; } cur = { c: PENS[pen][1], w: PENS[pen][2] * [.6, 1, 2][thick], p: sp(e), id: e.pointerId }; S.sketch.push(cur); strokes(sheetX, sv.cx, sv.cy, sv.M, cur); });
sheetC.addEventListener('pointermove', e => { if (wiping) return wipeAt(e); if (!cur || cur.id !== e.pointerId) return; for (const q of e.getCoalescedEvents?.() || [e]) { const [x, y] = sp(q), p = cur.p; if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) > .0025) p.push(x, y); } sheetRender(); });
for (const t of ['pointerup', 'pointercancel']) sheetC.addEventListener(t, e => { wiping = false; if (cur && cur.id === e.pointerId) { delete cur.id; cur = null; } });
function pensDraw() {
  $('pens').innerHTML = PENS.map((p, i) => `<button data-p="${i}" class="${!wipe && i === pen ? 'on' : ''}"><i style="--c:${p[1]}"></i>${p[0]}</button>`).join('') + '<hr>' + ['Dünn', 'Mittel', 'Dick'].map((n, i) => `<button data-w="${i}" class="${i === thick ? 'on' : ''}">${n}</button>`).join('') + `<hr><button data-x="wipe" class="${wipe ? 'on' : ''}">Radiergummi</button><button data-x="undo">Zurück</button><button data-x="clear">Alles weg</button>`;
}
$('pens').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.p) { pen = +d.p; wipe = false; } if (d.w) thick = +d.w; if (d.x === 'wipe') wipe = !wipe; if (d.x === 'undo' && sundo.length) { S.sketch = sundo.pop(); sheetRender(); } if (d.x === 'clear' && S.sketch.length) { sundo.push(S.sketch.slice()); S.sketch = []; sheetRender(); } pensDraw(); });
