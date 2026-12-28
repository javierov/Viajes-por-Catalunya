// «Ver un ejemplo»: recorre el viaje entero solo, a cámara rápida, y lo cuenta en voz alta en los momentos clave. El viaje de verdad (GPS, avisos, voz) lo lleva motor.html.
window.Viaje = (() => {
const K = window.Mapa, { V, X, S, C, cam } = K, $ = i => document.getElementById(i), todo = $('todo'), R = Math.PI / 180;
const aM = (la, lo) => [(lo - 1.8) * R * 1e4, -(Math.log(Math.tan(Math.PI / 4 + la * R / 2)) - Math.log(Math.tan(Math.PI / 4 + 41.6 * R / 2))) * 1e4];
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos(a[0] * R));
const corta = n => n.replace(/^Barcelona-/, '').replace('Estació del Nord', 'Nord').replace(' / Vallbona', '').replace(/ de Mont$/, '');
let alto = 0; new ResizeObserver(() => { const h = document.getElementById('viaje').offsetHeight; if (vj && Math.abs(h - alto) > 8) { alto = h; camara(500); } }).observe(document.getElementById('viaje'));
let voz = localStorage.getItem('vc-ej-voz') !== '0', hablando = 0, turno = 0;
// una frase cada vez: mientras habla, el ejemplo no pasa al siguiente aviso. Con un viaje de verdad en marcha, calla.
function di(t) { if (!voz || !demo || Motor.viaje) return; const yo = ++turno, fin = () => { if (yo === turno) hablando = 0; }; hablando = yo; const tope = setTimeout(fin, 1800 + t.length * 110); Motor.di(t).then(() => { clearTimeout(tope); setTimeout(fin, 250); }, fin); }
function calla() { if (hablando) Motor.calla(); turno++; hablando = 0; }
document.addEventListener('visibilitychange', () => { if (document.hidden) calla(); });
let vj = null, T = [], demo = null, clave = '', pos = null;

function arma() { // tramos con sus paradas y la distancia recorrida hasta cada una
  T = K.tramos(vj.d);
  for (const t of T) { let p = X.P[t.s]; if (p) { p = p.map(i => ({ n: corta(X.E[i][1]), la: X.E[i][2], lo: X.E[i][3] })); } else p = [t.a, t.z].map(k => ({ n: V.ST[k], la: X.ST[k][0], lo: X.ST[k][1] }));
    p[0].n = V.ST[t.a]; p.at(-1).n = V.ST[t.z]; let c = 0; p.forEach((o, i) => { [o.x, o.y] = aM(o.la, o.lo); if (i) c += km([p[i - 1].la, p[i - 1].lo], [o.la, o.lo]); o.c = c; }); t.p = p; t.L = c; }
}
const tramo = () => T[vj.li], tren = t => t.k === 'train', linea = t => V.LN[t.ln][0];

function empieza(d) {
  para(true); vj = { d, li: 0, on: false, i: 1, fin: false }; arma(); clave = ''; pos = null; todo.classList.add('viaje'); $('viaje').hidden = false;
}
function para(sinMover) { calla(); demo = null; if (!vj) return; vj = null; todo.classList.remove('viaje'); $('viaje').hidden = true; if (!sinMover) { K.mide(); K.general(); } K.pide(); }

function baja() { vj.li++; vj.on = false; vj.i = 1; if (vj.li >= T.length) { vj.li = T.length - 1; vj.fin = true; } pinta(); camara(900); }

// ---------- ejemplo: recorre el viaje entero a cámara rápida
function ejemplo() { demo = { t0: 0 }; clave = hoy = ''; pos = [T[0].p[0].x, T[0].p[0].y]; pinta(); camara(900); K.pide(); }
function paso(t) {
  if (!demo || !vj || vj.fin || K.pila.length || document.hidden) { if (demo) demo.u = 0; return false; } demo.u ||= t; const dt = Math.min(60, t - demo.u) * (K.calmado.matches ? 3 : 1); demo.u = t; demo.t0 += dt; const q = tramo();
  if (!vj.on) { if (demo.t0 > 3200 && !hablando) { vj.on = true; vj.i = 1; demo.t0 = 0; pinta(); camara(1100); } return true; }
  const n = q.p.length - 1, h = Math.max(620, Math.min(1500, 15000 / n)), e = tren(q) ? 260 : 0, k = Math.min(n - 1, Math.floor(demo.t0 / (h + e))), u = Math.min(1, (demo.t0 - k * (h + e)) / h), s = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, a = q.p[k], b = q.p[k + 1];
  if (hablando && (vj.i !== k + 1 ? k === n - 1 : u >= 1 && k === n - 1)) { demo.t0 -= dt; return true; } // espera a que acabe la frase
  pos = [a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s]; if (vj.i !== k + 1) { vj.i = k + 1; pinta(); }
  if (u >= 1 && k === n - 1) { demo.t0 = 0; baja(); } else sigue(dt); return true;
}

// ---------- cámara: enseña dónde estás y las próximas paradas
function marco() { const t = tramo(); let L = vj.on ? [...(pos ? [pos] : []), ...t.p.slice(Math.max(0, vj.i - 1), vj.i + 3).map(o => [o.x, o.y])] : vj.fin ? [[t.p.at(-1).x, t.p.at(-1).y]] : t.p.map(o => [o.x, o.y]); return K.encaja(L, vj.fin ? 5 : 7); }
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
let hoy = ''; // lo último que se ha dicho
function pinta() {
  if (!vj) return; const t = tramo(), c = [vj.li, vj.on, vj.i, vj.fin, +voz].join(); if (c === clave) return; clave = c;
  const caja = $('viaje'), n = t.p.length - 1, q = n - vj.i, z = esc(t.p[n].n), ult = vj.on && tren(t) && q === 0; let h, s = '', b = '', alerta = false;
  if (vj.fin) { h = `Has llegado a ${esc(vj.d.n)}`; s = 'Así funciona. En un viaje de verdad, el GPS lo avanza solo, incluso con el móvil bloqueado.'; b = '<button class="enmapa pri" data-a="ya" type="button">Empezar viaje</button>'; }
  else if (vj.on) { alerta = ult && n > 1; h = !tren(t) ? `Vas a ${z}` : alerta ? `Bájate en la próxima: ${z}` : `Próxima parada: ${esc(t.p[vj.i].n)}`; s = !tren(t) ? `${linea(t)}, unos ${K.dura(t.m)}.` : ult ? 'Prepárate y acércate a la puerta.' : `Te bajas en ${z}, ${q === 1 ? 'la siguiente' : q + ' paradas después'}.`; }
  else { const a = esc(t.p[0].n); h = t.k === 'walk' ? `Camina hasta ${z}` : `${vj.li ? 'Cambia al' : 'Coge el'} ${tren(t) ? 'tren ' : t.k === 'metro' ? 'metro ' : ''}${linea(t)} a ${z}`; s = t.k === 'walk' ? `Unos ${K.dura(t.m)}.` : `<span id="vSal">${tren(t) ? 'Desde ' + a : `Sale de ${a}, unos ${K.dura(t.m)}`}.</span>`; }
  const dicho = !vj.on || vj.fin || alerta || (tren(t) && vj.i === 1 && n > 2); if (dicho && hoy !== clave.replace(/,[01]$/, '')) { hoy = clave.replace(/,[01]$/, ''); const e = document.createElement('i'); e.innerHTML = vj.fin ? `Llegaste a ${esc(vj.d.n)}` : alerta ? `Prepárate: te bajas en ${z}` : h; di(e.textContent + '.'); /* las mismas frases que en el viaje de verdad */ }
  const puntos = vj.on && tren(t) ? `<div class="linea" aria-hidden="true">${t.p.map((o, i) => `<i class="${i < vj.i ? 'ya' : i === vj.i ? 'es' : ''}${i === n ? ' fin' : ''}"></i>`).join('')}</div>` : '';
  caja.classList.toggle('alerta', alerta); caja.innerHTML = `<p class="vt">${esc(`De ${K.ori.n} a ${vj.d.n}`)}, ejemplo</p><h2>${h}</h2>${puntos}<p>${s}</p><div class="dos">${b}<button class="enmapa" data-a="fin" type="button">${vj.fin ? 'Cerrar' : 'Terminar'}</button>${vj.fin || Motor.viaje ? '' : `<button class="enmapa" data-a="voz" type="button" aria-pressed="${voz}">${voz ? 'Quitar la voz' : 'Poner la voz'}</button>`}</div>`;
  $('estado').textContent = caja.querySelector('h2').textContent; K.alto = caja.offsetHeight;
  if ($('vSal') && tren(t)) S.salidas(t.a, t.z).then(r => { const o = r?.L.find(x => !x.x), e = $('vSal'); if (!o || !e || !vj || tramo() !== t) return; const mm = S.min(o.h) + o.r; e.textContent = r.vivo ? `Sale a las ${S.hora(mm)}${o.a ? ` por el andén ${o.a}` : ''}${o.r ? `, con ${o.r} min de retraso` : ', puntual'}. Tren a ${o.dst}.` : `Desde ${t.p[0].n}, en el tren a ${o.dst}${o.a ? `, andén ${o.a}` : ''}.`; });
}
$('viaje').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'voz') { voz = !voz; try { localStorage.setItem('vc-ej-voz', voz ? '1' : '0'); } catch { } if (voz) { hoy = ''; } else calla(); pinta(); return; } if (a === 'ya') { const d = vj.d; para(); Motor.empieza(d.id); } else para(); });
function muestra(d) { empieza(d); ejemplo(); } // «Ver un ejemplo»
return { get vivo() { return vj; }, para, muestra, paso, pinta: dibuja };
})();
