// Kamera, Eingabe, Bauen, Rückgängig
const view = { x: 0, z: 20, yaw: .6, pitch: .72, dist: 260 }, goalV = { ...view };
let tool = null; // null = ansehen | {erase} | {t, p, move}
let sel = null, ghostRot = 0, brush = 1, phase = 'title';
const walk = { x: 0, z: 0, yaw: 0, pitch: 0, mx: 0, mz: 0 }, keys = {};
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(UP, 0);
function setRay(cx, cy) { ndc.set(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2); ray.setFromCamera(ndc, camera); }
function groundPt(cx, cy) { setRay(cx, cy); const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) && p.distanceTo(camera.position) < 2000 ? p : null; }
function objAt(cx, cy) { setRay(cx, cy); const h = ray.intersectObjects(objGroup.children.filter(m => m.userData.b), false)[0]; return h ? h.object.userData.b.arr[h.instanceId] : null; }

// ---------- Rückgängig ----------
let past = [], future = [];
const snap = () => ({ g: S.g.slice(), r: S.r.slice(), o: new Map(S.objs.map(o => { const a = packObj(o), n = a[6]; a[6] = 0; return [o.id, { j: JSON.stringify(a), n }]; })) });
let pending = null;
const beginEdit = () => { pending = snap(); };
function changed() { if (pending) { past.push(pending); if (past.length > 60) past.shift(); future = []; pending = null; } tStat = 0; uiDirty(); saveSoon(); }
function restore(s) {
  const now = snap(); for (const o of S.objs.slice()) { const q = s.o.get(o.id); if (!q || q.j !== now.o.get(o.id).j) removeObj(o); }
  for (let k = 0; k < N * N; k++) if (S.g[k] !== s.g[k] || S.r[k] !== s.r[k]) { S.g[k] = s.g[k]; S.r[k] = s.r[k]; groundChanged(k % N, Math.floor(k / N)); }
  for (const [id, q] of s.o) if (!byId.has(id)) { const a = JSON.parse(q.j); addObj({ id: a[0], t: a[1], x: a[2], z: a[3], a: a[4], p: a[5], n: now.o.get(id)?.n ?? q.n, ...(a[7] ? { free: 1 } : {}) }); }
  for (const l of [...labels.keys()]) makeLabel(l); select(null); tStat = 0; uiDirty(); saveSoon();
}
function undo() { if (past.length) { future.push(snap()); restore(past.pop()); snd(260); } }
function redo() { if (future.length) { past.push(snap()); restore(future.pop()); snd(330); } }

// ---------- Vorschau ----------
const ghost = new THREE.Group(); scene.add(ghost); let ghostMesh = null, ghostKey = '';
const pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .4, depthWrite: false })); ghost.add(pad);
const cells = new THREE.InstancedMesh(new THREE.PlaneGeometry(T - .3, T - .3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false }), 300); cells.count = 0; cells.frustumCulled = false; scene.add(cells);
const selBox = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffcc00', depthTest: false, transparent: true })); selBox.visible = false; selBox.renderOrder = 5; scene.add(selBox);
let gh = null;
// Vorderseite zur Straße (oder zum Weg) drehen, solange nicht von Hand gedreht wurde
function faceRoad(o) {
  let best = o.a, most = 0;
  for (const v of DEF[o.t].rail ? [3] : [1, 2]) { if (most) break; for (let r = 0; r < 4; r++) { const q = { ...o, a: r * Math.PI / 2 }; snapLot(q); if (blocked(q)) continue; const dx = Math.round(Math.sin(q.a)), dz = Math.round(Math.cos(q.a)), own = new Set(tilesOf(q).map(([i, j]) => i + ',' + j)); let n = 0; for (const [i, j] of tilesOf(q)) if (!own.has((i + dx) + ',' + (j + dz)) && inMap(i + dx, j + dz) && S.r[idx(i + dx, j + dz)] === v) n++; if (n > most) { most = n; best = q.a; } } }
  return best;
}
function showGhost(p) {
  const d = tool && tool.t && DEF[tool.t]; ghost.visible = !!(d && !d.ground && p); if (!ghost.visible) { gh = null; return; }
  const o = gh = { id: tool.move ? tool.move.id : 0, t: tool.t, x: p.x, z: p.z, a: ghostRot, p: tool.p }; if (d.lot) { o.a = Math.round(ghostRot / (Math.PI / 2)) * Math.PI / 2; if (!tool.turned && !tool.move) o.a = faceRoad(o); snapLot(o); } else { o.x = Math.round(o.x * 2) / 2; o.z = Math.round(o.z * 2) / 2; }
  const k = keyOf(o); if (k !== ghostKey) { if (ghostMesh) ghost.remove(ghostMesh); ghostMesh = new THREE.Mesh(geoOf(o), GHOST); ghost.add(ghostMesh); ghostKey = k; }
  const bad = blocked(o), y = groundY(o.x, o.z); GHOST.color.set(bad ? '#ff7a6a' : '#ffffff'); pad.material.color.set(bad ? '#ff3a2a' : '#ffe14a');
  ghostMesh.position.set(0, 0, 0); ghostMesh.rotation.y = o.a; ghostMesh.scale.setScalar(o.p.s || 1); ghost.position.set(o.x, y, o.z); const [w, l] = d.lot ? lotOf(o) : [.35, .35]; pad.scale.set(w * T, 1, l * T); pad.position.y = .2 - (d.lot ? 0 : .1);
}
function showCells(list, bad) { cells.count = Math.min(300, list.length); cells.material.color.set(bad ? '#ff3a2a' : '#ffe14a'); list.slice(0, 300).forEach(([i, j], n) => cells.setMatrixAt(n, _m.makeTranslation(toPos(i), .25, toPos(j)))); cells.instanceMatrix.needsUpdate = true; }
function drawSel() { selBox.visible = !!sel; if (!sel) return; const b = geoOf(sel).boundingBox, w = b.max.x - b.min.x + .4, h = b.max.y - b.min.y + .4, d = b.max.z - b.min.z + .4; selBox.geometry.dispose(); selBox.geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d).translate((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2)); selBox.position.set(sel.x, groundY(sel.x, sel.z), sel.z); selBox.rotation.y = sel.a; selBox.scale.setScalar(sel.p.s || 1); }

// ---------- Bauen ----------
function canGround(id, i, j) { return inMap(i, j) && !occ[idx(i, j)] && !(id === 'wasser' && S.r[idx(i, j)]); }
function setGround(id, i, j) {
  let [w, v] = DEF[id].ground, k = idx(i, j); if (!canGround(id, i, j)) return false;
  if (w === 'g' && v !== 5 && S.r[k]) { // Rasen, Sand usw. über einer Straße oder Schiene: die kommt weg, unter einer Brücke bleibt das Wasser
    const wet = S.g[k] === 5; S.r[k] = 0; if (!wet) S.g[k] = v; groundChanged(i, j); for (const o of S.objs.slice()) if (!DEF[o.t].lot && toTile(o.x) === i && toTile(o.z) === j) { if (blocked(o) || /^(ampel|laterne|stop$)/.test(o.t)) removeObj(o); else refresh(o); } return true;
  }
  if (S[w][k] === v) return false;
  if (w === 'r') { const c = S.r[k]; if (c === 4 || (v === 2 && c === 3)) return false; if ((v === 1 && c === 3) || (v === 3 && c === 1)) v = 4; } /* Straße trifft Schiene: Bahnübergang */ S[w][k] = v; groundChanged(i, j);
  if (w === 'r' || v >= 2) for (const o of S.objs.slice()) if (!DEF[o.t].lot && toTile(o.x) === i && toTile(o.z) === j && (v === 5 && w === 'g' ? !DEF[o.t].water : w === 'g' ? DEF[o.t].water || o.free : DEF[o.t].cat === 'natur' && (Math.abs(o.x - toPos(i)) < 2.6 || Math.abs(o.z - toPos(j)) < 2.6 || o.free))) removeObj(o); // Pflanzen im Weg verschwinden
  for (const o of S.objs) if (!DEF[o.t].lot && toTile(o.x) === i && toTile(o.z) === j) refresh(o); return true;
}
// Pflanzen, die jetzt mitten auf der Kurve stünden, verschwinden; der Rest rutscht auf die richtige Höhe
function clearCurve(cells) {
  solveCurves(); const x0 = Math.min(...cells.map(c => c[0])) - 5, x1 = Math.max(...cells.map(c => c[0])) + 5, z0 = Math.min(...cells.map(c => c[1])) - 5, z1 = Math.max(...cells.map(c => c[1])) + 5;
  for (const o of S.objs.slice()) { const d = DEF[o.t], i = toTile(o.x), j = toTile(o.z); if (d.lot || i < x0 || i > x1 || j < z0 || j > z1) continue; if (d.cat === 'natur' && (curveDist(o.x, o.z, 1) < 4.3 || curveDist(o.x, o.z, 3) < 2 || curveDist(o.x, o.z, 2) < 1.8)) removeObj(o); else refresh(o); }
}
// einzelnes quer stehendes Endfeld einer freihändigen Linie weglassen, außer es schließt an etwas an
function trimHooks(c) {
  const [, v] = DEF[tool.t].ground, hook = (a, b, e) => c.length > 4 && (a[0] - b[0]) * (b[0] - e[0]) + (a[1] - b[1]) * (b[1] - e[1]) === 0 && ![0, 1, 2, 3].some(d => { const x = a[0] + DX[d], y = a[1] + DZ[d]; return inMap(x, y) && S.r[idx(x, y)] === v; });
  if (hook(c[0], c[1], c[2])) c.shift(); const n = c.length; if (hook(c[n - 1], c[n - 2], c[n - 3])) c.pop();
}
function lineCells(a, b) { const out = [], hor = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]), s = Math.sign; let [i, j] = a; out.push([i, j]); const go = (k, to) => { while ((k ? j : i) !== to) { if (k) j += s(to - j); else i += s(to - i); out.push([i, j]); } }; if (hor) { go(0, b[0]); go(1, b[1]); } else { go(1, b[1]); go(0, b[0]); } return out; }
function place() {
  if (!gh) return false; const why = blocked(gh); if (why) { toast(why); snd(120, .15); return false; }
  if (tool.move) { const o = tool.move; beginEdit(); removeObj(o); const q = { ...o, x: gh.x, z: gh.z, a: gh.a }; delete q._k; addObj(q, true); changed(); setTool(null); select(q); snd(300); return true; }
  const o = { t: tool.t, x: gh.x, z: gh.z, a: gh.a, p: structuredClone(tool.p) }; addObj(o, true); snd(DEF[o.t].lot ? 200 : 420); if (!tool.keep) tool.p = freshP(tool.t); ghostKey = ''; return o;
}
function demolish(o) { if (sel === o) select(null); removeObj(o); snd(150, .12); }
const freshP = t => randomP(t);
function setTool(t) { tool = t; ghostKey = ''; if (t && t.t && !t.p) t.p = freshP(t.t); if (t) select(null); showGhost(null); showCells([]); canvas.style.cursor = t ? 'crosshair' : 'grab'; uiTools(); }
function select(o) { sel = o; drawSel(); uiInspect(); }

let act = null; // laufende Aktion mit dem Werkzeug
function toolDown(e) {
  const p = groundPt(e.clientX, e.clientY); if (!p) return; const d = tool.t && DEF[tool.t]; act = { x: e.clientX, y: e.clientY, n: 0, touch: e.pointerType === 'touch' }; if (!tool.move) beginEdit();
  if (tool.erase) { act.mode = objAt(e.clientX, e.clientY) ? 'o' : 'g'; eraseAt(e, p); }
  else if (d.ground) { act.a = [toTile(p.x), toTile(p.z)]; if (d.line) { act.cells = [act.a]; previewLine(); } else brushAt(p); }
  else { showGhost(p); act.last = p; }
}
function previewLine() { const ok = act.cells.filter(([i, j]) => canGround(tool.t, i, j)); showCells(ok); }
function brushAt(p) { const b = brush - 1, i = toTile(p.x), j = toTile(p.z); if (!inMap(i, j)) return; /* außerhalb des Baulands malt der Pinsel nichts */ for (let a = -b; a <= b; a++) for (let q = -b; q <= b; q++) if (a * a + q * q <= b * b + 1 || !b) { if (!b && (a || q)) continue; if (setGround(tool.t, i + a, j + q)) act.n++; } }
function eraseAt(e, p) {
  if (act.mode === 'o') { const o = objAt(e.clientX, e.clientY); if (o) { demolish(o); flush(); act.n++; } return; }
  const i = toTile(p.x), j = toTile(p.z); if (!inMap(i, j) || occ[idx(i, j)]) return; const k = idx(i, j); if (S.r[k]) { S.r[k] = 0; } else if (S.g[k] > 1) { S.g[k] = 0; } else return; for (const o of S.objs.slice()) if (!DEF[o.t].lot && toTile(o.x) === i && toTile(o.z) === j) { if (blocked(o)) removeObj(o); else refresh(o); } groundChanged(i, j); snd(150, .1); act.n++;
}
function toolMove(e) {
  const p = groundPt(e.clientX, e.clientY); if (!p) return; const d = tool.t && DEF[tool.t];
  if (!act) { if (d && !d.ground) showGhost(p); else if (d || tool.erase) { const i = toTile(p.x), j = toTile(p.z), o = tool.erase && objAt(e.clientX, e.clientY); showCells(o && DEF[o.t].lot ? tilesOf(o) : inMap(i, j) ? [[i, j]] : [], tool.erase || !canGround(tool.t, i, j)); } return; }
  if (tool.erase) return eraseAt(e, p);
  if (d.ground) { if (d.line) { const to = [toTile(p.x), toTile(p.z)]; if (wavy) { if (inMap(...act.a)) followCells(act.cells, to); } else act.cells = lineCells(act.a, to).filter(([i, j]) => inMap(i, j)); previewLine(); } else brushAt(p); return; }
  if (!d.lot && !tool.move && d.step && Math.hypot(e.clientX - act.x, e.clientY - act.y) > 8) { // Reihe ziehen: Bäume, Laternen, Hecken …
    let g = 0; while (Math.hypot(p.x - act.last.x, p.z - act.last.z) >= d.step && g++ < 60) { const dx = p.x - act.last.x, dz = p.z - act.last.z, L = Math.hypot(dx, dz); if (d.dir) ghostRot = wavy ? -Math.atan2(dz, dx) : Math.round(-Math.atan2(dz, dx) / (Math.PI / 4)) * Math.PI / 4;
      const mid = d.dir ? d.step / 2 : 0; if (!act.n && !d.dir) { showGhost(act.last); if (place()) act.n++; } const q = { x: act.last.x + dx / L * (d.step - mid), z: act.last.z + dz / L * (d.step - mid) }; if (d.dir) { gh = { id: 0, t: tool.t, x: q.x, z: q.z, a: ghostRot, p: tool.p }; const ux = Math.cos(ghostRot), uz = -Math.sin(ghostRot); gh.x = act.last.x + ux * d.step / 2; gh.z = act.last.z + uz * d.step / 2; act.last = { x: act.last.x + ux * d.step, z: act.last.z + uz * d.step }; } else { showGhost(q); act.last = q; }
      if (place()) act.n++; else break; } }
  showGhost(p);
}
function toolUp(e, cancel) {
  if (!act) return; const d = tool && tool.t && DEF[tool.t], a = act; act = null;
  if (!cancel && d) { if (d.line && d.ground) { let ok = 0; if (wavy) trimHooks(a.cells); for (const [i, j] of a.cells) { if (setGround(tool.t, i, j)) ok++; } if (ok) { a.n += ok; snd(240); clearCurve(a.cells); } } else if (!d.ground && !a.n) { const mv = tool.move, p = groundPt(e.clientX, e.clientY); if (p) { showGhost(p); if (place() && !mv) a.n++; } } }
  showCells([]); if (a.n) changed(); else pending = null; if (a.touch) showGhost(null);
}

// ---------- Zeiger ----------
let ptrTouch = false; const ptr = new Map(); let drag = null, pinch = null;
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  document.activeElement?.blur?.(); closePops(); ptrTouch = e.pointerType === 'touch'; try { canvas.setPointerCapture(e.pointerId); } catch { } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); audioOn();
  if (phase === 'title') return;
  if (ptr.size === 2) { toolUp(e, true); drag = null; pinch = pinchState(); return; } if (ptr.size > 2) return;
  if (phase === 'walk') { drag = { k: 'look', x: e.clientX, y: e.clientY }; return; }
  const k = e.button === 2 || (e.button === 0 && e.ctrlKey) ? 'rot' : e.button === 1 || !tool ? 'pan' : 'tool';
  if (k === 'tool') toolDown(e); drag = { k, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, g: groundPt(e.clientX, e.clientY) };
});
// Übersicht: rückt die Kamera so, dass das ganze Bauland zwischen Kopfzeile und Leiste passt
let maxDist = 620, before = null; const fitCam = new THREE.PerspectiveCamera();
function fitView(yaw) {
  const top = $('topbar').getBoundingClientRect().bottom + 8, bot = $('tray').getBoundingClientRect().top - 8, H = innerHeight, W = innerWidth, v = { x: 0, z: 0, yaw, pitch: 1.15, dist: 300 };
  const box = () => { const cp = Math.cos(v.pitch); fitCam.fov = camera.fov; fitCam.aspect = W / H; fitCam.updateProjectionMatrix(); fitCam.position.set(v.x + Math.sin(yaw) * cp * v.dist, 1.5 + Math.sin(v.pitch) * v.dist, v.z + Math.cos(yaw) * cp * v.dist); fitCam.lookAt(v.x, 1.5, v.z); fitCam.updateMatrixWorld(); const X = [], Y = []; for (const a of [-HALF, HALF]) for (const b of [-HALF, HALF]) { _v.set(a, 0, b).project(fitCam); X.push((_v.x + 1) / 2 * W); Y.push((1 - _v.y) / 2 * H); } return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; };
  for (let n = 0; n < 12; n++) { let b = box(); v.dist = Math.min(1500, v.dist * Math.max((b[1] - b[0]) / (W - 24), (b[3] - b[2]) / Math.max(120, bot - top))); b = box(); const dy = (b[2] + b[3]) / 2 - (top + bot) / 2, m = 2 * v.dist * Math.tan(camera.fov * Math.PI / 360) / H; v.x += Math.sin(yaw) * dy * m; v.z += Math.cos(yaw) * dy * m; }
  return v;
}
function zoomLimit() { maxDist = Math.min(1700, Math.max(620, fitView(0).dist * 1.2)); }
function overview() {
  if (before) { Object.assign(goalV, before); before = null; return; }
  before = { ...goalV }; zoomLimit(); Object.assign(goalV, fitView(Math.round(goalV.yaw / (Math.PI / 2)) * Math.PI / 2)); clampV();
}
const pinchState = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
function panPx(dx, dy) { const s = goalV.dist * .0016 * 620 / innerHeight * 1.05, c = Math.cos(goalV.yaw), n = Math.sin(goalV.yaw), fy = dy / Math.max(.45, Math.sin(goalV.pitch)); goalV.x -= (dx * c + fy * n) * s; goalV.z -= (-dx * n + fy * c) * s; clampV(); }
function clampV() { if (before && goalV.dist < maxDist * .55) before = null;  goalV.x = Math.max(-HALF, Math.min(HALF, goalV.x)); goalV.z = Math.max(-HALF, Math.min(HALF, goalV.z)); goalV.dist = Math.max(14, Math.min(maxDist, goalV.dist)); goalV.pitch = Math.max(.12, Math.min(1.5, goalV.pitch)); }
addEventListener('pointermove', e => {
  const q = ptr.get(e.pointerId); if (!q) { if (e.target === canvas && tool && phase === 'play') toolMove(e); return; } q.x = e.clientX; q.y = e.clientY; if (pinch && ptr.size >= 2) { const n = pinchState(); goalV.dist *= pinch.d / Math.max(20, n.d); goalV.yaw += Math.atan2(Math.sin(n.a - pinch.a), Math.cos(n.a - pinch.a)); panPx(n.x - pinch.x, n.y - pinch.y); if (Math.abs(n.d - pinch.d) < 1.5) goalV.pitch += (n.y - pinch.y) * .002; pinch = n; clampV(); return; }
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.k === 'look' && (drive || ride)) (drive || ride).look -= dx * .005; else if (drag.k === 'look') { walk.yaw -= dx * .005; walk.pitch = Math.max(-1.2, Math.min(1.2, walk.pitch - dy * .004)); } else if (drag.k === 'rot') { goalV.yaw -= dx * .006; goalV.pitch += dy * .005; clampV(); } else if (drag.k === 'pan') panPx(dx, dy); else toolMove(e);
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => {
  if (!ptr.delete(e.pointerId)) return; if (pinch) { if (ptr.size < 2) pinch = null; drag = null; return; } if (!drag) return; const d = drag; drag = null; if (d.k === 'tool') toolUp(e, t === 'pointercancel'); else if (d.k === 'pan' && t === 'pointerup' && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 7 && e.button === 0) clickAt(e.clientX, e.clientY);
});
function clickAt(x, y) { let best = null, bd = ptrTouch ? 40 : 26; for (const p of peds) { _v.set(p.x, .95, p.z).project(camera); if (_v.z > 1) continue; const d = Math.hypot((_v.x + 1) / 2 * innerWidth - x, (1 - _v.y) / 2 * innerHeight - y); if (d < bd) { bd = d; best = p; } } if (best && view.dist < 300) { sayPed(best); return; } talk = null; const o = objAt(x, y); select(o || null); if (o) snd(500, .04); }
canvas.addEventListener('wheel', e => { e.preventDefault(); if (phase !== 'play') return; const b = groundPt(e.clientX, e.clientY), k = Math.exp(Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 20 : 1))) * .0016), old = goalV.dist; goalV.dist *= k; clampV(); if (b) { const f = 1 - goalV.dist / old; goalV.x += (b.x - goalV.x) * f; goalV.z += (b.z - goalV.z) * f; clampV(); } }, { passive: false });

const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') && document.activeElement.type !== 'range';
addEventListener('keydown', e => {
  if (typing() || !$('dialog').hidden) { if (e.key === 'Escape') { if (!$('dialog').hidden) closeDialog(); else document.activeElement.blur(); } return; } const k = e.key.toLowerCase();
  if (phase === 'paper') { if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); sketchUndo(); } return; }
  if (phase === 'walk') { if (ride) { if (!e.repeat && (k === 'escape' || k === 'e' || k === 'enter')) getOff(); return; } if (k === 'escape') inside ? leave() : drive ? getOut() : endWalk(); if (!e.repeat) { if (k === 'e' || k === 'enter') inside ? leave() : drive ? getOut() : doorOf && enter(doorOf); else if (k === 'f' && !inside && !walk.swim) drive ? getOut() : getIn(carOf); else if (k === ' ' && drive) honk(); } keys[k] = 1; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); return; } if (phase !== 'play') return;
  if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } if (k === 'y') { e.preventDefault(); redo(); } return; }
  if (k === 'escape') { if (tool) setTool(null); else select(null); closePops(); } else if (k === 'r') rotate(e.shiftKey ? -1 : 1); else if ((k === 'delete' || k === 'backspace') && sel) removeSel(); else if (k === 'm' && sel) moveSel(); else if (k === 'c' && sel) copySel(); else if (k === 'x') setTool(tool?.erase ? null : { erase: 1 }); else keys[k] = 1; if (k.startsWith('arrow')) e.preventDefault();
});
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
function rotate(s = 1) { if (tool && tool.t) { if (DEF[tool.t].lot && !tool.turned && gh) ghostRot = gh.a; tool.turned = 1; ghostRot += s * (DEF[tool.t].lot ? Math.PI / 2 : Math.PI / 4); if (gh) showGhost(gh); return; } if (!sel) return; const o = sel, L = DEF[o.t].lot, q = { ...o, a: o.a + s * (L ? Math.PI / 2 : Math.PI / 12) }; if (L) { snapLot(q); const w = blocked(q); if (w) { toast('Gedreht passt es hier nicht.'); return; } } beginEdit(); removeObj(o); delete q._k; addObj(q); changed(); select(q); }
function removeSel() { const o = sel; beginEdit(); demolish(o); changed(); }
function moveSel() { const o = sel; ghostRot = o.a; setTool({ t: o.t, p: o.p, move: o }); toast('Klick auf den neuen Platz.'); }
function copySel() { const o = sel, p = structuredClone(o.p); delete p.name; ghostRot = o.a; setTool({ t: o.t, p, keep: 1, turned: DEF[o.t].lot ? 0 : 1 }); }

// ---------- Spaziergang ----------
function startWalk() { setTool(null); select(null); let best = [0, 0], bd = 1e9; for (const [i, j] of walks) { const d = Math.hypot(toPos(i) - goalV.x, toPos(j) - goalV.z); if (d < bd) { bd = d; best = corner(i, j, 1, 1); } } if (bd > 1e8) best = [goalV.x, goalV.z]; walk.x = best[0]; walk.z = best[1]; walk.yaw = goalV.yaw; walk.pitch = 0; walk.swim = false; walk.h = undefined; setPhase('walk'); }
function endWalk() { if (inside) leave(); if (drive) getOut(); if (ride) getOff(); goalV.x = walk.x; goalV.z = walk.z; goalV.dist = Math.min(goalV.dist, 120); setPhase('play'); }
function free(x, z) { const i = toTile(x), j = toTile(z); if (!inMap(i, j)) return false; if (isWater(i, j) && !S.r[idx(i, j)] && curveDist(x, z, 1) > 3.7 && curveDist(x, z, 2) > 3.7 && curveDist(x, z, 3) > 3.7) return false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (inMap(i + a, j + b)) { const o = byId.get(occ[idx(i + a, j + b)]); if (o && insideBody(o, x, z, .5)) return false; } return true; }
// Baden: im Sommer geht es zu Fuß ins Wasser, bei Inseln auch ein Stück aufs Meer hinaus
const wet = (x, z) => { const i = toTile(x), j = toTile(z); return inMap(i, j) ? S.g[idx(i, j)] === 5 : outerWater(x, z) > 1 && Math.max(Math.abs(x), Math.abs(z)) < HALF + 70; };
const rings = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.position.y = -.68; scene.add(m); return m; }); let ringN = 0, ringT = 0, coldT = 0;
function ripple(x, z, big = 1) { const m = rings[ringN++ % rings.length]; m.position.x = x; m.position.z = z; m.userData = { t: 0, big }; m.visible = true; }
function ripples(dt) { for (const m of rings) if (m.visible) { const u = m.userData; u.t += dt; m.scale.setScalar(.3 + u.t * 1.1 * u.big); m.material.opacity = Math.max(0, .5 - u.t * .28); if (u.t > 1.8) m.visible = false; } }
const canGo = (x, z) => (free(x, z) && !(walk.swim && wet(x, z))) || (S.season === 1 && wet(x, z) && (walk.swim || !(wet(walk.x, walk.z) && free(walk.x, walk.z)))); // von Brücken fällt man nicht herunter
function swimStep(dt, moving) {
  const was = walk.swim; walk.swim = wet(walk.x, walk.z) && (was || !free(walk.x, walk.z)); if (walk.swim !== !!was) { placeDraw(); if (walk.swim) { snd(190, .25); for (const q of [.7, 1.2, 1.8]) ripple(walk.x, walk.z, q); } }
  if (walk.swim && moving && (ringT -= dt) < 0) { ringT = .45; ripple(walk.x - Math.sin(walk.yaw) * .9, walk.z - Math.cos(walk.yaw) * .9); }
}
function moveCam(dt) {
  ripples(dt);
  if (phase === 'walk') {
    if (ride) return rideStep(dt); if (drive) return driveStep(dt);
    let mx = walk.mx, mz = walk.mz; if (keys.w || keys.arrowup) mz -= 1; if (keys.s || keys.arrowdown) mz += 1; if (keys.a) mx -= 1; if (keys.d) mx += 1; if (keys.arrowleft) walk.yaw += dt * 1.8; if (keys.arrowright) walk.yaw -= dt * 1.8; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const s = dt * (keys.shift ? 11 : 5) * (walk.swim && !inside ? .45 : 1), c = Math.cos(walk.yaw), n = Math.sin(walk.yaw), dx = (mx * c + mz * n) * s, dz = (-mx * n + mz * c) * s;
    if (inside) { walkInside(dt, dx * .7, dz * .7); if (inside) { const sy = stairAt(inside, walk.x, walk.z); camera.position.set(walk.x, 1.6 + (sy ? sy.y : 0) + (l ? Math.sin(performance.now() * .011) * .025 : 0), walk.z); camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ'); return; } } else { walkOutside(dt, dx, dz); if (inside) return moveCam(0); }
    const stuck = !canGo(walk.x, walk.z) && !walk.swim, ox = walk.x, oz = walk.z; if (stuck || canGo(walk.x + dx, walk.z)) walk.x += dx; if (stuck || canGo(walk.x, walk.z + dz)) walk.z += dz;
    if (S.season !== 1 && l && (coldT -= dt) < 0 && Math.hypot(walk.x - ox, walk.z - oz) < s * .5 && wet(ox + dx * 6, oz + dz * 6)) { coldT = 6; $('place').hidden = false; $('place').innerHTML = '<b>Brrr, zu kalt!</b><span>Baden geht im Sommer.</span>'; setTimeout(placeDraw, 3500); }
    swimStep(dt, l); const t = performance.now(), ht = walk.swim ? -.28 + Math.sin(t * .0021) * .05 : groundY(walk.x, walk.z) + 1.7; walk.h = walk.h === undefined || Math.abs(walk.h - ht) > 4 ? ht : walk.h + (ht - walk.h) * (1 - Math.exp(-dt * 9));
    camera.position.set(walk.x, walk.h + (l && !walk.swim ? Math.sin(t * .011) * .035 : 0), walk.z); camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ'); return;
  }
  if (phase === 'play') { let x = 0, y = 0; if (keys.w || keys.arrowup) y += 1; if (keys.s || keys.arrowdown) y -= 1; if (keys.a || keys.arrowleft) x += 1; if (keys.d || keys.arrowright) x -= 1; if (x || y) panPx(x * dt * 620, y * dt * 620); if (keys.q) goalV.yaw -= dt * 1.5; if (keys.e) goalV.yaw += dt * 1.5; if (keys['+']) goalV.dist *= 1 - dt; if (keys['-']) goalV.dist *= 1 + dt; clampV(); }
  if (phase === 'title') goalV.yaw += dt * .018;
  const f = 1 - Math.exp(-dt * 11); for (const k in view) view[k] += (goalV[k] - view[k]) * f; const cp = Math.cos(view.pitch); camera.position.set(view.x + Math.sin(view.yaw) * cp * view.dist, 1.5 + Math.sin(view.pitch) * view.dist, view.z + Math.cos(view.yaw) * cp * view.dist); camera.lookAt(view.x, 1.5, view.z);
}
