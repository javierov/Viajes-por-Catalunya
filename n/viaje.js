// Viaje guiado: con el GPS dice qué tren coger, cuál es la próxima parada y cuándo bajar. Sin GPS se avanza con un botón. «Ver un ejemplo» lo recorre solo.
window.Viaje = (() => {
const K = window.Mapa, { V, X, S, C, cam } = K, $ = i => document.getElementById(i), todo = $('todo'), R = Math.PI / 180;
const aM = (la, lo) => [(lo - 1.8) * R * 1e4, -(Math.log(Math.tan(Math.PI / 4 + la * R / 2)) - Math.log(Math.tan(Math.PI / 4 + 41.6 * R / 2))) * 1e4];
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos(a[0] * R)), metros = k => k < .97 ? Math.max(50, Math.round(k * 20) * 50) + ' m' : k.toFixed(1).replace('.', ',') + ' km';
const corta = n => n.replace(/^Barcelona-/, '').replace('Estació del Nord', 'Nord').replace(' / Vallbona', '').replace(/ de Mont$/, '');
let alto = 0; new ResizeObserver(() => { const h = document.getElementById('viaje').offsetHeight; if (vj && Math.abs(h - alto) > 8) { alto = h; camara(500); } }).observe(document.getElementById('viaje'));
let vj = null, T = [], yo = null, gps = null, demo = null, clave = '', pos = null, camT = 0;

function arma() { // tramos con sus paradas y la distancia recorrida hasta cada una
  T = K.tramos(vj.d); if (vj.v) T = T.reverse().map(t => ({ ...t, a: t.z, z: t.a }));
  for (const t of T) { let p = X.P[t.s]; if (p) { p = p.map(i => ({ n: corta(X.E[i][1]), la: X.E[i][2], lo: X.E[i][3] })); if (vj.v) p.reverse(); } else p = [t.a, t.z].map(k => ({ n: V.ST[k], la: X.ST[k][0], lo: X.ST[k][1] }));
    p[0].n = V.ST[t.a]; p.at(-1).n = V.ST[t.z]; let c = 0; p.forEach((o, i) => { [o.x, o.y] = aM(o.la, o.lo); if (i) c += km([p[i - 1].la, p[i - 1].lo], [o.la, o.lo]); o.c = c; }); t.p = p; t.L = c; }
}
const tramo = () => T[vj.li], tren = t => t.k === 'train', linea = t => V.LN[t.ln][0], subir = t => t.k === 'walk' ? 'Ya he llegado' : tren(t) ? 'Ya estoy en el tren' : t.k === 'metro' ? 'Ya estoy en el metro' : t.k === 'taxi' ? 'Ya estoy en el taxi' : 'Ya estoy en el bus';
const guarda = () => K.guarda('vc-prueba-viaje', vj && !demo ? JSON.stringify({ d: vj.d.id, v: vj.v, li: vj.li, on: vj.on, i: vj.i, fin: vj.fin, o: K.ori.id, t: Date.now() }) : '');

function empieza(d, v = false, est) {
  para(true); vj = { d, v: !!v, li: 0, on: false, i: 1, fin: false, ...est }; arma(); clave = ''; pos = null; yo = null; todo.classList.add('viaje'); $('viaje').hidden = false; pinta(); guarda(); escucha(); camara(900);
}
function para(calla) { if (gps != null) navigator.geolocation.clearWatch(gps); gps = null; demo = null; if (!vj) return; vj = null; todo.classList.remove('viaje'); $('viaje').hidden = true; if (!calla) { guarda(); K.mide(); K.general(); } K.pide(); }

// ---------- posición
function escucha() { if (demo || gps != null || !navigator.geolocation) { vj.sin = !navigator.geolocation; return; } gps = navigator.geolocation.watchPosition(p => { vj && (vj.sin = false); mueve([p.coords.latitude, p.coords.longitude], p.coords.speed || 0, p.coords.accuracy); }, () => { if (!vj || yo) return; vj.sin = true; pinta(); }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 20000 }); }
function sobre(t, ll) { // punto más cercano del recorrido: a qué distancia queda y cuánto se ha avanzado
  let m = { d: 1e9, c: 0 }; const f = Math.cos(ll[0] * R); for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i], x = (b.lo - a.lo) * f, y = b.la - a.la, u = Math.max(0, Math.min(1, ((ll[1] - a.lo) * f * x + (ll[0] - a.la) * y) / (x * x + y * y || 1))), d = Math.hypot((ll[1] - a.lo) * f - u * x, ll[0] - a.la - u * y) * 111.2; if (d < m.d) m = { d, c: a.c + (b.c - a.c) * u }; } return m;
}
function mueve(ll, v, ac = 20) {
  if (!vj || vj.fin || ac > 1500) return; yo = ll; pos = aM(...ll);
  for (let j = T.length - 1; j >= vj.li; j--) { const t = T[j], z = t.p.at(-1), r = tren(t) ? .4 : .2; if (km(ll, [z.la, z.lo]) < r && (j > vj.li || vj.on || km(ll, [t.p[0].la, t.p[0].lo]) > r)) { vj.li = j; return baja(); } }
  const t = tramo(), a = km(ll, [t.p[0].la, t.p[0].lo]), s = sobre(t, ll);
  if (!vj.on && s.d < .7 && s.c > .6 && a > .6 && (v > 5 || s.c > 2)) { vj.on = true; vj.i = 1; guarda(); }
  if (vj.on) { const i = t.p.findIndex((o, k) => k && o.c > s.c - .1); vj.i = Math.max(vj.i, i < 0 ? t.p.length - 1 : i); }
  pinta(); camara(700);
}
function baja() { vj.li++; vj.on = false; vj.i = 1; if (vj.li >= T.length) { vj.li = T.length - 1; vj.fin = true; } guarda(); pinta(); camara(900); }

// ---------- ejemplo: recorre el viaje entero a cámara rápida
function ejemplo() { if (gps != null) navigator.geolocation.clearWatch(gps); gps = null; Object.assign(vj, { li: 0, on: false, i: 1, fin: false, sin: false }); demo = { t0: 0 }; clave = ''; pos = [T[0].p[0].x, T[0].p[0].y]; pinta(); camara(900); K.pide(); }
function paso(t) {
  if (!demo || !vj || vj.fin || K.pila.length || document.hidden) { if (demo) demo.u = 0; return false; } demo.u ||= t; const dt = Math.min(60, t - demo.u) * (K.calmado.matches ? 3 : 1); demo.u = t; demo.t0 += dt; const q = tramo();
  if (!vj.on) { if (demo.t0 > 3200) { vj.on = true; vj.i = 1; demo.t0 = 0; pinta(); camara(1100); } return true; }
  const n = q.p.length - 1, h = Math.max(620, Math.min(1500, 15000 / n)), e = tren(q) ? 260 : 0, k = Math.min(n - 1, Math.floor(demo.t0 / (h + e))), u = Math.min(1, (demo.t0 - k * (h + e)) / h), s = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, a = q.p[k], b = q.p[k + 1];
  pos = [a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s]; if (vj.i !== k + 1) { vj.i = k + 1; pinta(); }
  if (u >= 1 && k === n - 1) { demo.t0 = 0; baja(); } else sigue(dt); return true;
}

// ---------- cámara: enseña dónde estás y las próximas paradas
function marco() { const t = tramo(); let L = vj.on ? [...(pos ? [pos] : []), ...t.p.slice(Math.max(0, vj.i - 1), vj.i + 3).map(o => [o.x, o.y])] : vj.fin ? [[t.p.at(-1).x, t.p.at(-1).y]] : t.p.map(o => [o.x, o.y]); if (!vj.on && yo && !vj.fin && km(yo, [t.p[0].la, t.p[0].lo]) < 6) L = [pos, [t.p[0].x, t.p[0].y]]; return K.encaja(L, vj.fin ? 5 : 7); }
function camara(ms) { K.alto = $('viaje').offsetHeight; if (demo && vj.on) return K.pide(); K.vuela(marco(), ms); }
function sigue(dt) { const m = marco(), f = 1 - Math.exp(-dt / 420); cam.k *= (m.k / cam.k) ** f; cam.x += (m.x - cam.x) * f; cam.y += (m.y - cam.y) * f; }

function dibuja(g, P, al) {
  if (!vj) return; g.save(); g.lineJoin = g.lineCap = 'round'; const traza = (t, w, c, a = 1) => { g.globalAlpha = al * a; g.strokeStyle = c; g.lineWidth = w; g.setLineDash(tren(t) || w > 7 ? [] : [1, 9]); g.beginPath(); t.p.forEach((o, i) => g[i ? 'lineTo' : 'moveTo'](...P(o.x, o.y))); g.stroke(); g.setLineDash([]); };
  T.forEach(t => traza(t, 10, C.borde)); T.forEach((t, j) => traza(t, 5, C.ruta, j < vj.li ? .4 : 1));
  const fz = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, cajas = [], t = tramo(), W = K.W, H = K.H, techo = $('viaje').offsetTop, me = pos && P(...pos); if (me) cajas.push([me[0] - 13, me[1] - 13, me[0] + 13, me[1] + 13]);
  const rot = (o, tam, peso, a = 1) => { const [x, y] = P(o.x, o.y); if (x < 0 || x > W || y < 70 || y > techo) return; g.font = `${peso} ${tam * fz}px Cond,"Arial Narrow",sans-serif`; const w = g.measureText(o.n).width, h = tam * fz * .6; for (const [p, q] of [[x + 13, y], [x - 13 - w, y], [x - w / 2, y + h + 13], [x - w / 2, y - h - 13]]) { const c = [p - 3, q - h, p + w + 3, q + h]; if (c[0] < 6 || c[2] > W - 6 || c[1] < 66 || c[3] > techo - 4 || cajas.some(k => c[0] < k[2] && c[2] > k[0] && c[1] < k[3] && c[3] > k[1])) continue; cajas.push(c); g.globalAlpha = al * a; g.lineWidth = 4; g.strokeStyle = C.halo; g.strokeText(o.n, p, q); g.fillStyle = C.tinta; g.fillText(o.n, p, q); return; } };
  g.textBaseline = 'middle'; for (const q of T) for (const o of q === t || !tren(q) ? q.p : [q.p[0], q.p.at(-1)]) { const [x, y] = P(o.x, o.y); g.globalAlpha = al; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = C.ruta; g.stroke(); }
  const pr = vj.on ? vj.i : 0; if (!vj.fin) { const o = t.p[pr], [x, y] = P(o.x, o.y); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = C.ruta; g.stroke(); rot(o, 21, 740); }
  if (vj.fin || pr < t.p.length - 1) rot(t.p.at(-1), 19, 700); if (cam.k > 2.2) t.p.forEach((o, i) => i > pr && i < t.p.length - 1 && rot(o, 16, 600, .85));
  if (me) { g.globalAlpha = al; g.beginPath(); g.arc(...me, 15, 0, 7); g.fillStyle = '#2f7bff40'; g.fill(); g.beginPath(); g.arc(...me, 7.5, 0, 7); g.fillStyle = '#2f7bff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); } g.restore();
}

// ---------- panel
const esc = s => s.replace(/</g, '&lt;');
function pinta() {
  if (!vj) return; const t = tramo(), c = [vj.li, vj.on, vj.i, vj.fin, vj.sin, !!demo, vj.v].join(); const lejos = !vj.on && yo ? km(yo, [t.p[0].la, t.p[0].lo]) : null; if (c === clave && lejos === null) return; const nuevo = c !== clave; clave = c;
  const caja = $('viaje'), n = t.p.length - 1, q = n - vj.i, z = esc(t.p[n].n), ult = vj.on && tren(t) && q === 0; let h, s = '', b = '', alerta = false;
  if (vj.fin) { h = vj.v ? 'Ya estás en casa' : `Has llegado a ${esc(vj.d.n)}`; s = vj.v ? `Fin del viaje en ${z}.` : '<span id="vUlt">Cuando quieras volver, te guío igual que a la ida.</span>'; b = vj.v ? '' : '<button class="enmapa pri" data-a="vuelta" type="button">Empezar la vuelta</button>'; }
  else if (vj.on) { alerta = ult && n > 1; h = !tren(t) ? `Vas a ${z}` : alerta ? `Bájate en la próxima: ${z}` : `Próxima parada: ${esc(t.p[vj.i].n)}`; s = !tren(t) ? `${linea(t)}, unos ${K.dura(t.m)}.` : ult ? 'Prepárate y acércate a la puerta.' : `Te bajas en ${z}, ${q === 1 ? 'la siguiente' : q + ' paradas después'}.`; b = demo ? '' : (yo || !tren(t) || q === 0 ? '' : '<button class="enmapa" data-a="sig" type="button">Siguiente parada</button>') + `<button class="enmapa ${ult || !tren(t) ? 'pri' : ''}" data-a="baja" type="button">Ya he bajado</button>`; }
  else { const a = esc(t.p[0].n), ve = lejos !== null && lejos > .4; h = t.k === 'walk' ? `Camina hasta ${z}` : ve ? `Ve a la estación de ${a}` : `${vj.li ? 'Cambia al' : 'Coge el'} ${tren(t) ? 'tren ' : t.k === 'metro' ? 'metro ' : ''}${linea(t)} a ${z}`; s = ve ? `Estás a ${metros(lejos)}${lejos < 4 ? `, unos ${Math.max(1, Math.round(lejos * 16.5))} min a pie` : ''}.` : t.k === 'walk' ? `Unos ${K.dura(t.m)}.` : `<span id="vSal">${tren(t) ? 'Desde ' + a : `Sale de ${a}, unos ${K.dura(t.m)}`}.</span>`; b = demo ? '' : `<button class="enmapa pri" data-a="${t.k === 'walk' ? 'baja' : 'sube'}" type="button">${subir(t)}</button>`; }
  const puntos = vj.on && tren(t) ? `<div class="linea" aria-hidden="true">${t.p.map((o, i) => `<i class="${i < vj.i ? 'ya' : i === vj.i ? 'es' : ''}${i === n ? ' fin' : ''}"></i>`).join('')}</div>` : '';
  caja.classList.toggle('alerta', alerta); caja.innerHTML = `<p class="vt">${esc(vj.v ? `De ${vj.d.n} a ${K.ori.n}` : `De ${K.ori.n} a ${vj.d.n}`)}${demo ? ', ejemplo' : T.length > 1 && !vj.fin ? `, tramo ${vj.li + 1} de ${T.length}` : ''}</p><h2>${h}</h2>${puntos}<p>${s}</p>${vj.sin && !demo && !vj.fin ? '<p class="pie">Sin GPS: avanza tú con los botones.</p>' : ''}<div class="dos">${b}${!demo && !vj.on && !vj.li && !vj.fin ? '<button class="enmapa" data-a="demo" type="button">Ver un ejemplo</button>' : ''}<button class="enmapa" data-a="fin" type="button">${vj.fin ? 'Cerrar' : 'Terminar'}</button></div>`;
  if (nuevo) { $('estado').textContent = caja.querySelector('h2').textContent; if (alerta && !demo) try { navigator.vibrate?.([300, 150, 300]); } catch { } K.alto = caja.offsetHeight; }
  if ($('vSal') && tren(t)) S.salidas(t.a, t.z).then(r => { const o = r?.L.find(x => !x.x), e = $('vSal'); if (!o || !e || !vj || tramo() !== t) return; const mm = S.min(o.h) + o.r; e.textContent = r.vivo ? `Sale a las ${S.hora(mm)}${o.a ? ` por el andén ${o.a}` : ''}${o.r ? `, con ${o.r} min de retraso` : ', puntual'}. Tren a ${o.dst}.` : `Desde ${t.p[0].n}, en el tren a ${o.dst}${o.a ? `, andén ${o.a}` : ''}.`; });
  if ($('vUlt')) { const w = [...T].reverse().find(x => tren(x)); if (w) S.ultimo(w.z, w.a).then(u => { const e = $('vUlt'); if (u && e) e.innerHTML = `El último tren de vuelta sale a las <strong>${u}</strong>.`; }); }
}
$('viaje').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'sube') { vj.on = true; vj.i = 1; guarda(); pinta(); camara(900); } else if (a === 'sig') { vj.i = Math.min(vj.i + 1, tramo().p.length - 1); guarda(); pinta(); camara(700); } else if (a === 'baja') baja(); else if (a === 'demo') ejemplo(); else if (a === 'vuelta') empieza(vj.d, true); else para(); });
function retoma() { try { const g = JSON.parse(K.lee('vc-prueba-viaje') || 'null'); if (!g || Date.now() - g.t > 6 * 36e5 || g.fin || g.o !== K.ori.id) return; const d = K.D.find(d => d.id === g.d); if (d) empieza(d, g.v, { li: g.li, on: g.on, i: g.i }); } catch { } }
return { get vivo() { return vj; }, empieza, para, paso, pinta: dibuja, retoma, get demo() { return demo; } };
})();
