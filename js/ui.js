// Oberfläche, Ablauf der Runde, Spielschleife
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const eur = v => nf.format(v) + ' €';
const ic = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { person: '<svg viewBox="0 0 16 20" aria-hidden="true"><circle cx="8" cy="5" r="4"/><path d="M1 20c0-7 3-10 7-10s7 3 7 10z"/></svg>', pause: ic('<path d="M8 5v14M16 5v14"/>'), play: ic('<path d="M7 4l12 8-12 8z"/>'), fast: ic('<path d="M3 5l8 7-8 7zM13 5l8 7-8 7z"/>'), undo: ic('<path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 8"/>'), redo: ic('<path d="M15 7l5 5-5 5M20 12H10a6 6 0 000 8"/>'), sky: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'), walk: ic('<circle cx="13" cy="4" r="2"/><path d="M9 21l3-7-2-3 1-4 4 3 3 1M12 14l4 3 1 4M10 8l-4 3v3"/>'), all: ic('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), menu: ic('<path d="M4 6h16M4 12h16M4 18h16"/>'), hand: ic('<path d="M5 3l6 17 2.5-7L21 10z"/>'), del: ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>') };
let speed = 1, cycle = true, sound = true, cat = 'boden', query = '', uiT = 0;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const uiDirty = () => { uiT = 0; };
let saveT = null, saveOk = true;
function saveNow() { clearTimeout(saveT); saveT = null; if (phase === 'title') return; saveOk = store.set('rs1-stadt', save()); }
function saveSoon() { if (!saveT) saveT = setTimeout(saveNow, 1200); }
addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => document.hidden && saveNow());
// Töne
let ac = null; function audioOn() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { } if (ac && ac.state === 'suspended') ac.resume().catch(() => { }); }
function snd(f, d = .08) { if (!sound || !ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d); g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.0005, t + d + .06); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .08); }
let toastT; function toast(s, quick) { const t = $('toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), quick ? 900 : 2800); }
function setPhase(p) { phase = p; document.body.dataset.phase = p; ghost.visible = false; closePops(); border.visible = p === 'play'; if (p === 'play') { miniRender(); uiAll(); zoomLimit(); } if (p !== 'walk') { dropRoom(); dropDrive(); ride = null; } doorOf = carOf = rideOf = null; placeDraw(); }

// ---------- Stadtverkauf ----------
// Im Sparschwein sammelt sich der Erlös aller verkauften Städte
let carry = Math.max(0, Number(store.get('rs1-startgeld')) || 0);
function setCarry(v) { carry = Math.round(v); store.set('rs1-startgeld', carry); }
// 50 % des Bauwerts, bis zu 100 % bei voll bewohnter, zufriedener Stadt
function salePrice() {
  let v = 0; for (const o of S.objs) v += costOf(o); for (let k = 0; k < N * N; k++) if (S.r[k]) v += (S.r[k] === 1 ? DEF.strasse : S.r[k] === 2 ? DEF.weg : DEF.schiene).cost * (S.g[k] === 5 ? 6 : 1);
  return Math.round(v * (.5 + .5 * stats.happy / 100 * (stats.cap ? Math.min(1, stats.pop / stats.cap) : 0)) / 100) * 100;
}
// ---------- Titel ----------
let land = 'fluss', level = 'dorf'; const LANDS = { wiese: 'Wiese', fluss: 'Fluss', see: 'Seen', insel: 'Insel' };
function titleDraw() {
  $('lands').innerHTML = Object.entries(LANDS).map(([k, n]) => `<button type="button" data-k="${k}" class="${k === land ? 'on' : ''}" aria-pressed="${k === land}">${n}</button>`).join('');
  $('levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<button type="button" data-k="${k}" class="${k === level ? 'on' : ''}" aria-pressed="${k === level}">${l.name}</button>`).join('');
  const L = LEVELS[level]; $('levelinfo').textContent = (L.goal ? `${nf.format(L.goal)} Einwohner anlocken.` : 'Einfach drauflosbauen.') + ' Bauen kostet nichts.' + (carry ? ` In deinem Sparschwein sind ${eur(carry)}.` : '');
  const s = store.get('rs1-stadt'); $('resume').hidden = !s; if (s) $('resume').textContent = `${s.name} weiterspielen`;
  $('rounds').innerHTML = (store.get('rs1-runden') || []).slice(0, 4).map(r => `<div><b>${esc(r.name)}</b><span>${nf.format(r.pop)} Einwohner, ${eur(r.earned)} verdient</span></div>`).join('');
}
$('lands').onclick = e => { const k = e.target.dataset.k; if (k) { land = k; titleDraw(); } }; $('levels').onclick = e => { const k = e.target.dataset.k; if (k) { level = k; titleDraw(); } };
function resetView() { before = null; calcStats(); select(null); setTool(null); past = []; future = []; peds.length = cars.length = 0; talk = null; floats.length = 0; vans = 0; speed = 1; layOn = false; $('feed').innerHTML = ''; $('goal').hidden = true; Object.assign(goalV, { x: 0, z: 10, yaw: 0, pitch: .85, dist: 330 }); }
$('new').onsubmit = e => { e.preventDefault(); audioOn(); const go = () => { clearAll(); Object.assign(S, { name: $('cname').value.trim() || 'Neustadt', level, land, earned: 0, sec: 0, tod: 9, season: 1, weather: 'klar', sketch: [], goalSeen: false }); landscape(land, Math.floor(Math.random() * 1e6)); groundAll(); resetView(); openPaper(true); saveNow(); }; const s = store.get('rs1-stadt'); s ? ask(`${s.name} überschreiben?`, 'Es gibt schon eine gespeicherte Stadt. Eine neue Runde ersetzt sie.', 'Neue Runde starten', go) : go(); };
$('resume').onclick = () => { audioOn(); const s = store.get('rs1-stadt'); if (!s) return; load(s); resetView(); setPhase('play'); };
$('demo').onclick = () => { audioOn(); const go = () => { resetView(); Object.assign(goalV, { x: -40, z: -20, yaw: .5, pitch: .62, dist: 190 }); setPhase('play'); saveSoon(); toast('Klick auf ein Haus, um es umzugestalten.'); }, s = store.get('rs1-stadt'); s ? ask(`${s.name} überschreiben?`, 'Wenn du die Beispielstadt weiterbaust, ersetzt sie deine gespeicherte Stadt.', 'Beispielstadt öffnen', go) : go(); };
function toTitle(sold) { if (sold) { phase = 'title'; try { localStorage.removeItem('rs1-stadt'); } catch { } } saveNow(); setTool(null); select(null); demoCity(); S.tod = 16.6; peds.length = cars.length = 0; Object.assign(goalV, { x: -34, z: -6, yaw: .55, pitch: .5, dist: 205 }); Object.assign(view, goalV); speed = 1; titleDraw(); setPhase('title'); }

// ---------- Papier ----------
let firstPaper = false;
function openPaper(first) { firstPaper = first; landPaper(); sundo.length = 0; active.clear(); wipe = false; setPhase('paper'); pensDraw(); $('paperdone').textContent = first ? 'Fertig' : 'Zurück zur Stadt'; sheetRender(); }
$('paperdone').onclick = () => { setPhase('play'); saveSoon(); if (firstPaper && !startFromSketch()) { cat = 'boden'; setTool({ t: 'strasse' }); if (!S.sketch.length) toast('Zieh zuerst eine Straße. Häuser kommen dann direkt daneben.'); } };
$('miniopen').onclick = () => openPaper(false); $('lay').onclick = () => { if (!S.sketch.length) return openPaper(false); layOn = !layOn; layRender(); };

// ---------- Kopfzeile ----------
function closePops() { $('sky').hidden = true; }
$('topbar').onclick = e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (a === 'pause') speed = speed ? 0 : 1; if (a === 'play') speed = 1; if (a === 'fast') speed = 4; if (a === 'undo') undo(); if (a === 'redo') redo(); if (a === 'all') overview(); if (a === 'walk') return startWalk(); if (a === 'menu') return menu(); if (a === 'sky') { $('sky').hidden = !$('sky').hidden; if (!$('sky').hidden) helpToggle(false); skyDraw(); } topDraw(); };
let topHtml = '';
function topDraw() { const b = (a, i, t, on, dis) => `<button data-a="${a}" class="${on ? 'on' : ''}" ${dis ? 'disabled' : ''} title="${t}" aria-label="${t}">${i}</button>`; const html = b('pause', I.pause, 'Pause', speed === 0) + b('play', I.play, 'Normale Geschwindigkeit', speed === 1) + b('fast', I.fast, 'Schnell', speed === 4) + b('undo', I.undo, 'Rückgängig (Strg+Z)', 0, !past.length) + b('redo', I.redo, 'Wiederholen (Strg+Y)', 0, !future.length) + b('sky', I.sky, 'Tageszeit, Jahreszeit und Wetter') + b('all', I.all, before ? 'Zurück zur vorigen Ansicht' : 'Ganzes Bauland zeigen', before) + b('walk', I.walk, 'In der Stadt spazieren') + b('menu', I.menu, 'Menü'); if (html !== topHtml) $('topbar').innerHTML = topHtml = html; } // nur bei Änderung, sonst gehen Klicks verloren
const SEAS = ['Frühling', 'Sommer', 'Herbst', 'Winter'], WET = { klar: 'Klar', regen: 'Regen', schnee: 'Schnee' };
function skyDraw() { const h = Math.floor(S.tod), m = String(Math.floor(S.tod % 1 * 60)).padStart(2, '0'); $('sky').innerHTML = `<label class="f" style="margin:0" for="tod">Uhrzeit <output id="todo">${h}:${m} Uhr</output></label><input id="tod" type="range" min="0" max="23.9" step=".1" value="${S.tod}"><div class="chips"><button data-c class="${cycle ? 'on' : ''}">Zeit läuft weiter</button></div><div class="f">Jahreszeit</div><div class="seg">${SEAS.map((s, i) => `<button data-s="${i}" class="${S.season === i ? 'on' : ''}">${s}</button>`).join('')}</div><div class="f">Wetter</div><div class="seg c3">${Object.entries(WET).map(([k, n]) => `<button data-w="${k}" class="${S.weather === k ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
$('sky').oninput = e => { S.tod = +e.target.value; $('todo').textContent = `${Math.floor(S.tod)}:${String(Math.floor(S.tod % 1 * 60)).padStart(2, '0')} Uhr`; };
$('sky').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.s) S.season = +d.s; if (d.w) S.weather = d.w; if ('c' in d) cycle = !cycle; skyDraw(); saveSoon(); };
let showPeople = false; $('plate').onclick = () => { showPeople = !showPeople; if (showPeople) helpToggle(false); $('people').hidden = !showPeople; $('plate').setAttribute('aria-expanded', showPeople); uiT = 0; };
$('people').onclick = e => { const k = e.target.dataset.help; if (k) showHelp(k); };
let peopleHtml = '';
function hudDraw() {
  const L = LEVELS[S.level]; $('pname').textContent = S.name; $('ppop').textContent = `${nf.format(stats.pop)}${L.goal ? ' von ' + nf.format(L.goal) : ''} Einwohner`; $('earned').textContent = eur(S.earned); $('rate').textContent = `+${eur(stats.income * 6)} pro Minute`;
  if (showPeople) { const html = `<div class="need"><b>${stats.pop ? stats.happy + ' % zufrieden' : 'Noch wohnt hier niemand'}</b><span>${nf.format(stats.pop)} von ${nf.format(stats.cap)} Plätzen bewohnt, ${nf.format(stats.jobs)} Arbeitsplätze</span></div>` + Object.entries(NEEDS).map(([k, n]) => `<div class="need"><span>${n}</span><div class="meter ${stats.need[k] < .5 ? 'low' : ''}"><i style="width:${Math.round((stats.need[k] || 0) * 100)}%"></i></div></div>`).join('') + (stats.low && stats.pop ? `<p>„${WISH[stats.low][0]}“</p><button data-help="${stats.low}">Zeig mir, was hilft</button>` : ''); if (html !== peopleHtml) $('people').innerHTML = peopleHtml = html; }
  if (L.goal && !S.goalSeen && stats.pop >= L.goal) { S.goalSeen = true; saveSoon(); $('goal').hidden = false; $('goal').innerHTML = `<b>Ziel geschafft: ${nf.format(L.goal)} Einwohner!</b><button class="go" data-g="end">Runde beenden</button><button data-g="on">Weiterbauen</button>`; [523, 659, 784].forEach((f, i) => setTimeout(() => snd(f, .16), i * 150)); }
}
$('goal').onclick = e => { const g = e.target.dataset.g; if (!g) return; $('goal').hidden = true; if (g === 'end') finish(); };

// ---------- Katalog ----------
const GP = { strasse: 'linear-gradient(90deg,#bdb7ab 18%,#55585d 18% 47%,#f4f2ec 47% 53%,#55585d 53% 82%,#bdb7ab 82%)', schiene: 'linear-gradient(90deg,#0000 36%,#b4babf 36% 40%,#0000 40% 60%,#b4babf 60% 64%,#0000 64%),repeating-linear-gradient(0deg,#5f4a38 0 6px,#8f8a82 6px 13px)', weg: 'linear-gradient(90deg,#75a64d 30%,#d8cbb0 30% 70%,#75a64d 70%)', platz: 'repeating-conic-gradient(#cfc6b8 0 25%,#bfb4a3 0 50%) 0 0/26px 26px', gras: '#75a64d', wiese: 'radial-gradient(#d8354a 18%,#0000 22%) 0 0/22px 20px,radial-gradient(#f7e04a 18%,#0000 22%) 11px 9px/22px 20px,#75a64d', acker: 'repeating-linear-gradient(90deg,#7a5638 0 9px,#5d4028 9px 15px)', sand: '#e6d7a7', wasser: 'repeating-linear-gradient(170deg,#3f94b8 0 9px,#4fa5c8 9px 14px)' };
const pics = {}; let picQ = [], pr = null;
function picture(id) {
  if (!pr) { const c = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(208, 156, false); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(), d = new THREE.DirectionalLight('#fff4e0', 3.4); d.position.set(3, 5, 6); s.add(d, new THREE.HemisphereLight('#e8f2ff', '#a89c80', 2)); pr = { r, s, c: new THREE.PerspectiveCamera(24, 208 / 156, .05, 900), mat: makeMat() }; }
  const d = DEF[id], o = { t: id, p: {} }, g = geoOf(o), grp = new THREE.Group(); grp.add(new THREE.Mesh(g, pr.mat)); if (d.anim) { if (!animGeo[id]) { const G = new Geo(3); d.anim.b(G); animGeo[id] = G.build(); } const m = new THREE.Mesh(animGeo[id], pr.mat); m.position.set(0, d.anim.y, d.anim.z); grp.add(m); }
  const b = new THREE.Box3().setFromObject(grp), sp = b.getBoundingSphere(new THREE.Sphere()), c = pr.c; const v = new THREE.Vector3(.62, .5, 1).normalize().multiplyScalar(sp.radius / Math.sin(12.6 * Math.PI / 180) * .92); c.position.copy(sp.center).add(v); c.lookAt(sp.center); pr.s.add(grp);
  const keep = [U.uNight.value, U.uSnow.value, U.uSeason.value]; U.uNight.value = U.uSnow.value = 0; U.uSeason.value = 1; pr.r.render(pr.s, c);[U.uNight.value, U.uSnow.value, U.uSeason.value] = keep; pr.s.remove(grp); pics[id] = pr.r.domElement.toDataURL();
}
function picStep() { for (let n = 0; n < 2 && (picWant.size || picQ.length); n++) { const want = picWant.values().next().value, id = want || picQ.shift(); if (!pics[id]) picture(id); if (want) { picWant.delete(want); imgOf(want); } for (const el of document.querySelectorAll(`#items [data-t="${id}"] .pic, #pitems [data-t="${id}"] .pic`)) el.style.backgroundImage = `url(${pics[id]})`; } }
function tabsDraw() { $('tabs').innerHTML = `<button data-m="view" class="tool">${I.hand}Ansehen</button><button data-m="erase" class="tool">${I.del}Abreißen</button>` + CATS.map(([k, n]) => `<button data-c="${k}">${n}</button>`).join('') + `<input id="search" type="text" placeholder="Suchen" aria-label="Im Katalog suchen" autocomplete="off">`; }
function itemsDraw() {
  const q = query.toLowerCase(), list = ORDER.filter(id => q ? DEF[id].name.toLowerCase().includes(q) : DEF[id].cat === cat);
  $('items').innerHTML = (list.map(id => { const d = DEF[id]; return `<button data-t="${id}"><span class="pic" style="${d.ground ? 'background:' + GP[id] : pics[id] ? `background-image:url(${pics[id]})` : ''}"></span><span>${d.name}${d.pop ? `<small>Platz für ${d.pop}</small>` : d.jobs ? `<small>${d.jobs === 1 ? '1 Arbeitsplatz' : d.jobs + ' Arbeitsplätze'}</small>` : ''}</span></button>`; }).join('')) || '<p>Dazu gibt es nichts im Katalog.</p>';
  picQ = list.filter(id => !DEF[id].ground && !pics[id]); $('items').scrollLeft = 0; uiTools();
}
const lineMode = () => `<div class="f">Linie</div><div class="chips"><button data-i="wavy" data-v="1" class="${wavy ? 'on' : ''}" aria-pressed="${wavy}">Kurven und Wellen</button><button data-i="wavy" data-v="" class="${wavy ? '' : 'on'}" aria-pressed="${!wavy}">Gerade</button></div>`;
function uiTools() {
  for (const b of $('tabs').querySelectorAll('button')) b.classList.toggle('on', b.dataset.m === 'view' ? !tool : b.dataset.m === 'erase' ? !!tool?.erase : !query && b.dataset.c === cat);
  for (const b of $('items').querySelectorAll('button')) b.classList.toggle('on', b.dataset.t === tool?.t); $('inspect').hidden = !sel && !(tool?.t);
  if (tool?.t && !sel) { const d = DEF[tool.t]; $('inspect').innerHTML = `<div class="head"><h2>${d.name}</h2><button data-i="close" aria-label="Schließen">×</button></div>` + (d.ground ? `<p>${d.line ? 'Drücken, ziehen, loslassen. Kreuzungen und Brücken entstehen von selbst.' + (wavy ? ' Mal ruhig Kurven und Wellen.' : '') : 'Wie mit einem Pinsel malen.'}</p>` + (d.line ? lineMode() + (tool.t === 'schiene' ? `<div class="f">Welche Züge fahren</div><div class="chips">${Object.entries(ZUEGE).map(([k, z]) => `<button data-i="zug" data-v="${k}" class="${S.zuege.includes(k) ? 'on' : ''}" aria-pressed="${S.zuege.includes(k)}">${z.name}</button>`).join('')}</div><p>Bau einen Bahnsteig direkt daneben, dann halten sie dort.</p>` : '') : `<div class="f">Pinsel</div><div class="chips">${['Klein', 'Mittel', 'Groß'].map((n, i) => `<button data-i="brush" data-v="${i + 1}" class="${brush === i + 1 ? 'on' : ''}">${n}</button>`).join('')}</div>`) : `<p>${tool.move ? 'Klick auf den neuen Platz.' : d.lot ? 'Klick auf einen freien Platz neben einer Straße. Danach kannst du alles umgestalten.' : d.step ? 'Klick für ein Stück, ziehen für eine ganze Reihe.' : 'Klick auf den Platz, wo es stehen soll.'}</p><div class="acts"><button data-i="rot">Drehen (R)</button><button data-i="close">Fertig</button></div>` + (d.dir && !tool.move ? lineMode() : '') + (d.c && !tool.move ? colorField('c', 'Farbe', d.cs || COLS, tool.p.c || d.c) : '')); }
}
$('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) return setTool(b.dataset.m === 'erase' ? { erase: 1 } : null); cat = b.dataset.c; query = ''; $('search').value = ''; itemsDraw(); };
$('tabs').oninput = e => { query = e.target.value.trim(); itemsDraw(); };
$('items').onclick = e => { const b = e.target.closest('button'); if (!b) return; audioOn(); setTool(tool?.t === b.dataset.t ? null : { t: b.dataset.t }); };
for (const id of ['items', 'tabs', 'ptabs', 'pitems', 'ptools']) $(id).addEventListener('wheel', e => { if (!e.deltaX && $(id).scrollWidth > $(id).clientWidth) { $(id).scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

// ---------- Eigenschaften ----------
const colorField = (k, n, pal, v) => `<div class="f">${n}</div><div class="sw">${pal.map(c => `<button data-i="col" data-k="${k}" data-v="${c}" style="--c:${c}" class="${c === v ? 'on' : ''}" aria-label="${n} ${c}"></button>`).join('')}<input type="color" data-k="${k}" value="${v}" aria-label="${n} frei wählen"></div>`;
const slider = (k, n, v, a, b, s, u) => `<label class="f">${n}<output>${String(v).replace('.', ',')}${u}</output><input type="range" data-k="${k}" data-u="${u}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
function statusOf(o) { const d = DEF[o.t]; if (d.pop) return connected(o) ? [`${o.n || 0} von ${popOf(o)} Plätzen bewohnt`] : ['Hier zieht niemand ein: Es fehlt eine Straße oder ein Weg.', 1]; if (d.jobs) return [`${jobsOf(o)} Arbeitsplätze`]; return [d.need ? 'Gut für: ' + Object.keys(d.need).map(k => NEEDS[k]).join(', ') : 'Schmückt die Stadt']; }
function uiInspect() {
  const el = $('inspect'); if (!sel) { uiTools(); return; } el.hidden = false; const o = sel, d = DEF[o.t], [st, warn] = statusOf(o); let h = `<div class="head"><h2>${esc(o.p.name || d.name)}</h2><button data-i="close" aria-label="Schließen">×</button></div><p id="ostat" class="${warn ? 'warn' : ''}">${st}</p><div class="acts"><button data-i="rot">Drehen</button><button data-i="move">Verschieben</button><button data-i="copy">Nochmal bauen</button><button data-i="del">Abreißen</button></div>`;
  if (d.gen) { const p = full(o), [a, b] = d.lot;
    h += `<label class="f">Name<input type="text" data-k="name" maxlength="40" placeholder="${d.name}" value="${esc(o.p.name || '')}"></label><label class="f">Schild am Haus<input type="text" data-k="txt" maxlength="24" placeholder="Kein Schild" value="${esc(p.txt || '')}"></label>` + slider('f', 'Stockwerke', p.f, 1, 40, 1, '') + colorField('wall', 'Wände', WALLS, p.wall) + colorField('roofc', 'Dach', ROOFS, p.roofc) + colorField('acc', 'Tür und Akzente', ACCS, p.acc)
      + `<label class="f">Dachform<select data-k="roof">${Object.entries(ROOF_NAMES).map(([k, n]) => `<option value="${k}" ${k === p.roof ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Fenster<select data-k="win">${Object.entries(WIN_NAMES).map(([k, n]) => `<option value="${k}" ${k === p.win ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div class="f">Extras</div><div class="chips">${Object.entries(EXTRAS).map(([k, n]) => `<button data-i="x" data-v="${k}" class="${p.x.includes(k) ? 'on' : ''}" aria-pressed="${p.x.includes(k)}">${n}</button>`).join('')}</div>` + slider('w', 'Breite', p.w, 5, Math.floor((a * T - .4) * 2) / 2, .5, ' m') + slider('d', 'Tiefe', p.d, 5, b * T - 2, .5, ' m');
  } else { if (d.parts) { const x = full(o).x; h += `<div class="f">Das steht hier</div><div class="chips">${Object.entries(d.parts).map(([k, n]) => `<button data-i="x" data-v="${k}" class="${x.includes(k) ? 'on' : ''}" aria-pressed="${x.includes(k)}">${n}</button>`).join('')}</div>`; } if (d.label) h += `<label class="f">Text<input type="text" data-k="txt" maxlength="24" value="${esc(o.p.txt ?? d.txt)}"></label>`; if (d.c) h += colorField('c', 'Farbe', d.cs || COLS, o.p.c || d.c); if (!d.lot) h += slider('s', 'Größe', Math.round((o.p.s || 1) * 100), 50, 250, 5, ' %'); }
  el.innerHTML = h; uiTools();
}
let editKey = '', editAt = 0;
function edit(k, v) { // zusammenhängende Änderungen (Schieberegler) werden ein Schritt beim Rückgängigmachen
  const o = sel; if (!o) return false; const id = o.id + k, now = performance.now(), fresh = id !== editKey || now - editAt > 1200; if (fresh) beginEdit(); o.p = cleanP(o.t, { ...o.p, [k]: v }); if (k === 'txt') o.p.txt = String(v).slice(0, 24); if (k === 'x') o.p.x = v;
  editKey = id; editAt = now; if (o.n) o.n = Math.min(o.n, popOf(o)); refresh(o); changed(); drawSel(); const [s, w] = statusOf(o); if ($('ostat')) { $('ostat').textContent = s; $('ostat').className = w ? 'warn' : ''; } return true;
}
$('inspect').addEventListener('input', e => { const t = e.target, k = t.dataset.k; if (!k) return; if (!sel) { if (tool?.p) { tool.p.c = t.value; tool.keep = 1; ghostKey = ''; } return; } if (t.type === 'range') { t.parentNode.querySelector('output').textContent = t.value.replace('.', ',') + t.dataset.u; edit(k, k === 's' ? t.value / 100 : +t.value); } else edit(k, t.value); });
$('inspect').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { i, k, v } = b.dataset; if (i === 'close') { setTool(null); select(null); } if (i === 'rot') rotate(); if (i === 'move') moveSel(); if (i === 'copy') copySel(); if (i === 'del') removeSel(); if (i === 'zug') { const n = Object.keys(ZUEGE).filter(q => q === v ? !S.zuege.includes(q) : S.zuege.includes(q)); if (n.length) { S.zuege = n; netDirty = true; saveSoon(); uiTools(); } } if (i === 'wavy') { wavy = !!v; uiTools(); } if (i === 'brush') { brush = +v; uiTools(); }
  if (i === 'col') { if (sel) { if (edit(k, v)) { b.parentNode.querySelectorAll('.on').forEach(q => q.classList.remove('on')); b.classList.add('on'); } } else if (tool) { tool.p.c = v; tool.keep = 1; ghostKey = ''; uiTools(); } } if (i === 'x') { const x = full(sel).x, n = x.includes(v) ? x.filter(q => q !== v) : [...x, v]; if (edit('x', n)) { b.classList.toggle('on'); b.setAttribute('aria-pressed', n.includes(v)); } } });

// ---------- Einzug und Sprechblasen ----------
const floats = []; let feedT = 0;
onMoveIn = (o, n) => { const name = pick(FIRST) + ' ' + pick(LAST), visit = () => meet(o, name); floats.push({ o, t: 0, txt: `+${n}`, go: visit }); if (floats.length > 6) floats.shift(); if (phase !== 'play') return; const now = performance.now(); if (now - feedT < 2600) return; feedT = now; const w = o.p.name || DEF[o.t].name; news(n > 1 ? `Familie ${name.split(' ')[1]} zieht ein (${w})` : `${name} zieht ein (${w})`, visit); };
// Kamera fliegt zur Person, die gerade eingezogen ist, und sie stellt sich vor
function meet(o, name) {
  if (!byId.has(o.id)) return; setTool(null); let p = peds.find(q => q.name === name);
  if (!p) { let at = null, bd = 1e9; for (const [i, j] of walks) { const d = Math.hypot(toPos(i) - o.x, toPos(j) - o.z); if (d < bd) { bd = d; at = [i, j]; } } if (!at) { flyTo(o.x, o.z); return select(byId.get(o.id)); } p = makePed(...at, name); peds.unshift(p); }
  greet(p, `Hallo! Ich bin gerade hier eingezogen. ${stats.low ? pick(WISH[stats.low]) : pick(HAPPY)}`);
}
// Blickrichtung, bei der kein Haus und kein Baum vor der Person steht
function clearYaw(p, yaw) {
  const ms = objGroup.children.filter(m => m.userData.b), from = new THREE.Vector3(p.x, 1.3, p.z), dir = new THREE.Vector3(); let best = yaw, far = -1;
  for (const a of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI]) { const c = Math.cos(.5); dir.set(Math.sin(yaw + a) * c, Math.sin(.5), Math.cos(yaw + a) * c); ray.set(from, dir); ray.far = 26; const h = ray.intersectObjects(ms, false)[0]; if (!h) { best = yaw + a; break; } if (h.distance > far) { far = h.distance; best = yaw + a; } }
  ray.far = Infinity; return best;
}
function greet(p, txt) { flyTo(p.x, p.z); goalV.dist = 24; goalV.pitch = .5; goalV.yaw = clearYaw(p, goalV.yaw); talk = p; say = { p, t: 0, txt, long: 1 }; snd(620, .05); }
// Meldungen links: ein Klick führt zum Haus, zur Person oder zum passenden Teil im Katalog
function news(text, fn, wish) { const d = document.createElement('button'); d.textContent = text; if (wish) d.className = 'wish'; d.onclick = () => { d.remove(); fn(); }; $('feed').append(d); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => d.remove(), wish ? 14000 : 8000); }
function flyTo(x, z) { before = null; goalV.x = x; goalV.z = z; goalV.dist = Math.min(goalV.dist, 75); clampV(); }
const HELP = { gruen: 'natur', laden: 'laden', bildung: 'stadt', gesund: 'stadt', sicher: 'stadt', spass: 'spass', arbeit: 'laden' };
function showHelp(k) { cat = HELP[k]; query = ''; $('search').value = ''; setTool(null); itemsDraw(); const good = b => { const d = DEF[b.dataset.t]; return k === 'arbeit' ? d.jobs > 5 : d.need && d.need[k]; }; let first = null; for (const b of $('items').querySelectorAll('button')) if (good(b)) { b.classList.add('tip'); first = first || b; } first?.scrollIntoView({ inline: 'start', block: 'nearest' }); toast(`${NEEDS[k]}: Gelb umrandet ist, was hilft.`); }
let wishT = 25; function wishes(dt) { if ((wishT -= dt) > 0 || !stats.low || !peds.length) return; wishT = 45; const p = pick(peds), k = stats.low, t = pick(WISH[k]); news(`${p.name}: „${t}“`, () => { showHelp(k); if (peds.includes(p)) greet(p, t); }, true); }
let say = null; function sayPed(p) { talk = p; say = { p, t: 0, txt: Math.random() < .55 && stats.low ? pick(WISH[stats.low]) : S.weather === 'regen' ? 'Zum Glück habe ich meinen Schirm dabei.' : S.season === 3 && Math.random() < .5 ? 'Brr, ist das kalt heute!' : pick(HAPPY) }; snd(620, .05); }
function floatDraw(dt) {
  const box = $('floats'), list = []; for (const f of floats) { f.t += dt; if (inside) continue; const p = f.o, h = DEF[p.t].gen ? full(p).f * full(p).fh + 7 : 4; list.push([p.x, h + f.t * 1.4, p.z, f.txt, '', Math.max(0, Math.min(1, 5 - f.t)), f.go]); } while (floats.length && floats[0].t > 5) floats.shift();
  if (say) { say.t += dt; if (say.t > (say.long ? 14 : 7) || talk !== say.p) { if (talk === say.p) talk = null; say = null; } else list.push([say.p.x, 2.3 * pedScale + .3, say.p.z, say.txt, say.p.name, 1]); }
  while (box.children.length < list.length) box.append(document.createElement('div')); while (box.children.length > list.length) box.lastChild.remove();
  list.forEach(([x, y, z, t, name, a, go], i) => { const el = box.children[i]; el._go = go; _v.set(x, y, z).project(camera); el.className = name ? 'say' : ''; const want = name + t; if (el._t !== want) { el._t = want; el.textContent = ''; if (name) { const b = document.createElement('b'); b.textContent = name; el.append(b); } else el.innerHTML = I.person; el.append(t); } el.style.opacity = _v.z > 1 ? 0 : a; el.style.transform = `translate(${(_v.x + 1) / 2 * innerWidth}px,${(1 - _v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; });
}

$('floats').addEventListener('pointerdown', e => { const g = e.target.closest('#floats > div')?._go; if (g && phase === 'play') { e.preventDefault(); audioOn(); g(); } });

// ---------- Dialoge ----------
let lastFocus = null;
function dialog(html, on) { lastFocus = document.activeElement; const b = $('dialog').firstElementChild; b.innerHTML = html; b.onclick = e => { const q = e.target.closest('button'); if (q) on(q.dataset.d, b); }; $('dialog').hidden = false; b.querySelector('button')?.focus(); }
function closeDialog() { $('dialog').hidden = true; lastFocus?.focus?.(); }
$('dialog').onclick = e => { if (e.target === $('dialog')) closeDialog(); };
function ask(t, s, yes, fn) { dialog(`<h2>${esc(t)}</h2><p>${esc(s)}</p><div class="row"><button class="go" data-d="y">${yes}</button><button data-d="n">Abbrechen</button></div>`, d => { closeDialog(); if (d === 'y') fn(); }); }
function menu() {
  saveNow(); dialog(`<h2>Menü</h2><p>${saveOk ? 'Deine Stadt wird in diesem Browser automatisch gespeichert.' : 'Dieser Browser kann nicht speichern. Kopiere den Stadt-Code, bevor du gehst.'}</p><label class="f" style="margin:0">Name der Stadt<input type="text" id="rename" maxlength="24" value="${esc(S.name)}"></label><div class="row"><button data-d="sound">Ton ${sound ? 'ausschalten' : 'einschalten'}</button><button data-d="end">Runde beenden</button><button data-d="title">Zum Startbild</button></div>
  <label class="f" style="margin:0">Stadt-Code zum Sichern oder Weitergeben<textarea id="code" spellcheck="false"></textarea></label><div class="row"><button data-d="copy">Code kopieren</button><button data-d="load">Eingefügten Code laden</button></div>
  <p><kbd>W A S D</kbd> bewegen, <kbd>Q E</kbd> oder rechte Maustaste drehen, Mausrad zoomt, <kbd>R</kbd> dreht das Gebäude, <kbd>X</kbd> abreißen, <kbd>Esc</kbd> abbrechen. Auf dem Tablet: zwei Finger drehen und zoomen.</p><button class="go" data-d="x">Weiterspielen</button>`, async (d, b) => {
    if (d === 'x') closeDialog(); if (d === 'sound') { sound = !sound; b.querySelector('[data-d=sound]').textContent = `Ton ${sound ? 'ausschalten' : 'einschalten'}`; } if (d === 'end') { closeDialog(); finish(); } if (d === 'title') { closeDialog(); toTitle(); }
    if (d === 'copy') { const t = $('code'); t.value = JSON.stringify(save()); t.select(); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { try { ok = document.execCommand('copy'); } catch { } } const q = b.querySelector('[data-d=copy]'); if (q) q.textContent = ok ? 'Kopiert' : 'Bitte markierten Text kopieren'; }
    if (d === 'load') { let j; try { j = JSON.parse($('code').value); if (!j || typeof j.g !== 'string' || !Array.isArray(j.objs)) throw 0; } catch { b.querySelector('[data-d=load]').textContent = 'Das ist kein Stadt-Code'; return; } closeDialog(); load(j); resetView(); setPhase('play'); saveSoon(); }
  }); $('rename').oninput = e => { S.name = e.target.value.trim() || 'Neustadt'; hudDraw(); saveSoon(); };
}
$('finish').onclick = () => finish();
function finish() {
  calcStats(); setTool(null); select(null); const L = LEVELS[S.level], price = salePrice(), cash = Math.round(S.earned), blds = S.objs.filter(o => DEF[o.t].lot).length, stars = [[L.goal ? stats.pop >= L.goal : stats.pop >= 100, L.goal ? `${nf.format(L.goal)} Einwohner erreicht` : 'Mindestens 100 Einwohner'], [stats.pop > 0 && stats.happy >= 75, 'Mindestens 75 % zufrieden'], [S.earned >= 100000, 'Mindestens 100.000 € verdient']];
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z"/></svg>';
  dialog(`<div class="sign"><b>${esc(S.name)}</b><span>${stars.filter(s => s[0]).length} von 3 Sternen</span></div><dl><dt>Einwohner</dt><dd>${nf.format(stats.pop)}</dd><dt>Geld verdient</dt><dd>${eur(S.earned)}</dd><dt>Zufriedenheit</dt><dd>${stats.pop ? stats.happy + ' %' : 'niemand da'}</dd><dt>Gebäude</dt><dd>${nf.format(blds)}</dd><dt>Bäume, Bänke und Kleinigkeiten</dt><dd>${nf.format(S.objs.filter(o => !DEF[o.t].lot && !o.free).length)}</dd><dt>Wert deiner Stadt</dt><dd>${eur(price)}</dd></dl><div class="stars">${stars.map(([g, t]) => `<span class="${g ? 'got' : ''}">${star}${t}${g ? '' : ' (nicht geschafft)'}</span>`).join('')}</div><p>Beim Verkauf kommen ${eur(price + cash)} in dein Sparschwein: der Wert deiner Stadt und das verdiente Geld. Viele zufriedene Bewohner machen die Stadt wertvoller.</p><button class="go" data-d="sell">Stadt verkaufen</button><div class="row"><button data-d="new">Neue Runde</button><button data-d="on">Weiter zuschauen</button><button data-d="quit">Aufhören</button></div>`, d => {
    closeDialog(); if (d !== 'new' && d !== 'quit' && d !== 'sell') return; if (d === 'sell') return ask(`${S.name} verkaufen?`, `${eur(price + cash)} kommen in dein Sparschwein. Die Stadt gehört dir danach nicht mehr.`, 'Verkaufen', () => { note(); setCarry(carry + price + cash); toTitle(true); [523, 659, 784].forEach((f, i) => setTimeout(() => snd(f, .16), i * 150)); }); note(); toTitle(); if (d === 'new') $('cname').select();
  });
  function note() { const r = store.get('rs1-runden') || []; r.unshift({ name: S.name, pop: stats.pop, earned: Math.round(S.earned), happy: stats.happy }); store.set('rs1-runden', r.slice(0, 20)); }
}
function uiAll() { topDraw(); tabsDraw(); itemsDraw(); uiInspect(); hudDraw(); }

// Steuerkreuz für Touch
{ const s = $('stick'), k = s.firstElementChild, mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / 65 - 1, y = (e.clientY - r.top) / 65 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } walk.mx = x; walk.mz = y; k.style.transform = `translate(${x * 36}px,${y * 36}px)`; }, up = () => { walk.mx = walk.mz = 0; k.style.transform = ''; }; let on = false; s.onpointerdown = e => { on = true; s.setPointerCapture(e.pointerId); mv(e); }; s.onpointermove = e => on && mv(e); s.onpointerup = s.onpointercancel = () => { on = false; up(); }; }
$('unwalk').onclick = endWalk;

// ---------- Schleife ----------
let quality = Math.min(2, devicePixelRatio || 1), slow = 0, last = performance.now(), simTime = 0, wall = 0;
function resize() { renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = inside ? camera.aspect < .8 ? 78 : 62 : camera.aspect < .8 ? 56 : 42; camera.updateProjectionMatrix(); if (phase === 'paper') sheetRender(); if (phase === 'play') zoomLimit(); }
addEventListener('resize', resize);
const focusV = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (phase === 'paper') { picStep(); return; }
  slow = slow * .97 + raw * .03; if (slow > .034 && quality > .8 && now > 9000 && raw < .5) { quality = Math.max(.8, quality - .25); slow = .02; resize(); } // schwächere Geräte: etwas gröber zeichnen
  pedScale = phase === 'walk' ? 1 : Math.max(1, Math.min(3, 1 + (view.dist - 50) / 130)); const run = !$('dialog').hidden ? 0 : speed, sd = dt * run; wall += dt; flush(); if (dirtyCh.size) flushGround(); if (scenery) sceneryChanged(); if (netDirty) buildNet();
  if (phase !== 'title') { let left = sd; while (left > 0) { economy(Math.min(.2, left)); left -= .2; } } else if ((tStat -= dt) <= 0) { calcStats(); tStat = 2; }
  if (run) { for (let q = 0; q < run; q++) { simTime += dt; traffic(dt, simTime); runTrains(dt); people(dt, simTime); } if (cycle && phase !== 'title') S.tod = (S.tod + sd * 24 / 420) % 24; }
  animate(dt, simTime); moveCam(dt); const w = phase === 'walk', near = w ? inside ? .08 : .3 : Math.max(.3, view.dist * .02), fd = w ? 0 : Math.max(0, view.dist - 300) * 1.5; if (Math.abs(near - camera.near) > camera.near * .1) { camera.near = near; camera.updateProjectionMatrix(); } scene.fog.near = 500 + fd; scene.fog.far = 1700 + fd; focusV.set(w ? walk.x - Math.sin(walk.yaw) * 30 : view.x, 0, w ? walk.z - Math.cos(walk.yaw) * 30 : view.z); atmosphere(dt, simTime + (run ? 0 : 0), focusV, w ? 70 : view.dist);
  if (phase === 'play') { uiT -= dt; if (uiT <= 0) { uiT = .5; hudDraw(); topDraw(); if (sel && $('ostat')) { const [s] = statusOf(sel); $('ostat').textContent = s; } if (!$('sky').hidden && cycle && document.activeElement?.id !== 'tod') { $('tod').value = S.tod; $('todo').textContent = `${Math.floor(S.tod)}:${String(Math.floor(S.tod % 1 * 60)).padStart(2, '0')} Uhr`; } } picStep(); }
  if (phase === 'play' && run) wishes(dt); floatDraw(dt); renderer.render(inside ? roomScene : scene, camera);
}
setInterval(() => phase !== 'title' && saveNow(), 10000);
document.fonts?.load?.('700 40px Barlow').then(() => { for (const o of [...labels.keys()]) makeLabel(o); }).catch(() => { });
const hot = window.claude?.hot; hot?.snapshot?.(() => phase === 'title' ? {} : { city: save() });
function boot(d) { resize(); toTitle(); if (d && d.city) { load(d.city); resetView(); setPhase('play'); } requestAnimationFrame(frame); }
hot?.ready ? hot.ready(boot) : boot({});
