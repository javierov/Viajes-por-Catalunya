// Tren interactivo: encadena los clips fotograma a fotograma, sin saltos.
//   A  costa (bucle de 4 s)      · se puede salir de él cada segundo exacto
//   B  frena y para en Badalona  · B1, B2 y B3 son los enlaces desde los segundos 1, 2 y 3 de A
//   C  parado, puertas abiertas (bucle de 4 s) · tocar el tren aquí es subirse: se entra al mapa. Si nadie sube en 16 s, se va solo (D)
//   D  cierra, arranca, se va y vuelve otro tren por la costa → A
//   E1 y E2  «Entrar»: la cámara sube sobre el agua (desde la costa o desde la estación) y acaba siempre en el mismo sitio
//   M  ese mar, en bucle, debajo del mapa
const FPS = 60, ENLACE = 1.5 * FPS, FUNDE = Math.round(.42 * FPS), VUELTA = 4 * FPS;
const $ = id => document.getElementById(id);
const todo = $('todo'), escena = $('escena'), lienzo = $('c'), fija = $('fija'), pista = $('pista'), estado = $('estado');
const g = lienzo.getContext('2d', { alpha: false });
const calmado = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- lectura del mp4: tamaños, claves y configuración del códec
async function abrir(n, ruta) {
  const resp = await (ruta ? fetch(ruta) : Luz.trae(n + '.mp4')); if (!resp.ok) throw 0; const b = await resp.arrayBuffer(), v = new DataView(b), r = { datos: new Uint8Array(b), tam: [], clave: new Set(), pos: [] };
  let ini = 0;
  const anda = (a, z) => {
    while (a < z - 8) {
      const t = v.getUint32(a), k = String.fromCharCode(...r.datos.subarray(a + 4, a + 8)); if (t < 8) break;
      if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(k)) anda(a + 8, a + t);
      else if (k === 'stsd') anda(a + 16, a + t);
      else if (k === 'avc1') { r.w = v.getUint16(a + 32); r.h = v.getUint16(a + 34); anda(a + 86, a + t); }
      else if (k === 'avcC') { r.desc = r.datos.slice(a + 8, a + t); r.codec = 'avc1.' + [...r.desc.subarray(1, 4)].map(x => x.toString(16).padStart(2, '0')).join(''); }
      else if (k === 'stsz') { const n = v.getUint32(a + 16); for (let i = 0; i < n; i++) r.tam.push(v.getUint32(a + 20 + i * 4)); }
      else if (k === 'stss') { const n = v.getUint32(a + 12); for (let i = 0; i < n; i++) r.clave.add(v.getUint32(a + 16 + i * 4) - 1); }
      else if (k === 'stco') ini = v.getUint32(a + 16);
      a += t;
    }
  };
  anda(0, b.byteLength); for (const t of r.tam) { r.pos.push(ini); ini += t; } return r;
}
const clips = {}, carga = {}; const pide = (n, ruta) => carga[n] ||= abrir(n, ruta).then(c => clips[n] = c);

// ---------- una pista descodifica por adelantado y entrega los fotogramas en orden
class Pista {
  constructor(mal = fallo) { this.mal = mal; this.cola = []; this.pend = 0; this.n = 0; this.meta = new Map(); this.nuevo(); }
  nuevo() { this.d = new VideoDecoder({ output: f => { const m = this.meta.get(f.timestamp); this.pend--; this.meta.delete(f.timestamp); !m || m.fuera ? f.close() : this.cola.push({ f, m }); }, error: e => { console.warn(e); this.mal(); } }); this.conf = null; }
  mete(clip, i, m) {
    const c = clips[clip]; if (this.conf !== c.codec + c.desc) { this.d.configure({ codec: c.codec, description: c.desc, codedWidth: c.w, codedHeight: c.h, optimizeForLatency: true }); this.conf = c.codec + c.desc; }
    const ts = Math.round(this.n++ * 1e6 / FPS); this.meta.set(ts, m); this.pend++; this.d.decode(new EncodedVideoChunk({ type: c.clave.has(i) ? 'key' : 'delta', timestamp: ts, data: c.datos.subarray(c.pos[i], c.pos[i] + c.tam[i]) }));
  }
  get llena() { return this.cola.length + this.pend; }
  recorta() { // devuelve el primer punto de encaje que aún no se ha visto y desecha lo que venía detrás
    const lista = [...this.cola.map(q => q.m), ...this.meta.values()].filter(m => !m.fuera), k = lista.findIndex(m => (m.c === 'A' || m.c === 'C') && m.i % FPS === 0 && m.mz === null); if (k < 0) return null;
    const c = k < this.cola.length ? this.cola.splice(k) : []; c.forEach(q => q.f.close()); for (const m of lista.slice(k)) m.fuera = true; return { c: lista[k].c, i: lista[k].i };
  }
  vacia() { for (const q of this.cola) q.f.close(); this.cola = []; }
}

// ---------- guion
let dentro = false, P, Q, toque = false, espera = 0, paradoEn = 0, sig = { c: 'A', i: 0 }, funde = null, avisado = '';
const LARGO = { A: VUELTA, B: 11 * FPS, B1: ENLACE, B2: ENLACE, B3: ENLACE, C: VUELTA, D: 13 * FPS, E1: 2.5 * FPS, E2: 2.5 * FPS, M: VUELTA };
function salida() { // ¿el siguiente fotograma es un punto de encaje y hay un toque esperando?
  const { c, i } = sig; if (!toque || i % FPS) return;
  if (c === 'C' && clips.D) { toque = false; funde = i ? { k: 0, i } : null; sig = { c: 'D', i: 0 }; return; } // le han dicho que siga
  if (c === 'A' && clips.B) { const k = i / FPS % 4, n = k ? 'B' + k : 'B'; if (!clips[n]) return; toque = false; sig = { c: n, i: 0 }; }
}
function avanza() { // programa un fotograma más
  if (sig.i >= LARGO[sig.c]) { const c = sig.c; if (c === 'B') espera = 0; sig = c === 'C' && ++espera >= 4 && clips.D ? { c: 'D', i: 0 } : c === 'E1' ? { c: 'M', i: 2.5 * FPS } : c === 'E2' ? { c: 'M', i: 1.5 * FPS } : c === 'M' ? { c: 'M', i: 0 } : c === 'A' || c === 'D' ? { c: 'A', i: 0 } : c === 'B' || c === 'C' ? { c: 'C', i: 0 } : { c: 'B', i: ENLACE }; }
  salida(); if (!clips[sig.c]) return false;
  let mz = null; if (funde && funde.k < FUNDE) mz = funde.k; P.mete(sig.c, sig.i, { c: sig.c, i: sig.i, mz });
  if (mz !== null) { if (mz === 0) for (let j = funde.i - funde.i % FPS; j < funde.i; j++) Q.mete('C', j, { tira: true }); Q.mete('C', (funde.i + mz) % VUELTA, { mz }); if (++funde.k >= FUNDE) funde = null; }
  sig.i++; return true;
}
const VISTO = 'Parando en la próxima estación', late = () => calmado.matches || pista.animate([{ scale: .86, opacity: .3 }, { scale: 1.1, opacity: 1, offset: .55 }, { scale: 1, opacity: 1 }], { duration: 420, easing: 'ease-out' }); // el texto contesta al momento
function decir(c, i) {
  if (c[0] === 'E' || c === 'M') return;
  const t = c === 'A' ? 'El tren va junto al mar. Tócalo para que pare.' : c[0] === 'B' ? 'El tren llega a Badalona.' : c === 'C' ? 'Puertas abiertas. Tócalo para que siga.' : i > 9.6 * FPS ? 'Viene otro tren.' : 'El tren cierra puertas y sale.';
  let p = (c === 'C' && (toque || sig.c === 'D')) || (c === 'D' && i < 3 * FPS) ? 'Cerrando puertas' : toque || (c === 'A' && sig.c[0] === 'B') ? VISTO : c === 'A' ? 'Toca el tren para que pare' : c[0] === 'B' ? VISTO : c === 'C' ? 'Toca el tren para que siga' : i < 11 * FPS ? 'Ahora viene otro' : '', av = c === 'A' && !toque && sig.c === 'A' && window.Avion?.dice; if (av) p = av; if (p && pista.dataset.p !== p) { pista.dataset.p = p; pista.textContent = p; if (p !== 'Toca el tren para que pare') late(); } pista.classList.toggle('no', !p);
  if (t !== avisado) { estado.textContent = avisado = t; escena.setAttribute('aria-label', t); }
}
let t0 = 0, dados = 0, falta = 0, raf = 0, ver = { c: '', i: -1 }, fallos = 0;
function cuadro(t) {
  raf = requestAnimationFrame(cuadro);
  const alto = P.cola.length ? 8 : 10; while (P.llena < alto && avanza());
  if (!t0) { if (P.cola.length < 5) { if (despide.length > 5) { const q = despide.shift(); g.drawImage(q, 0, 0, 720, 1280); q.close(); } return; } t0 = t; dados = 0; } // mientras llega la subida, el tren sigue andando
  if (t - t0 < dados * 1000 / FPS - 6) return; // margen: la pantalla no marca el paso exacto
  if (!P.cola.length) { t0 = t - dados * 1000 / FPS; return; } // si la red o el móvil se atrasan, espera: nunca salta
  while (t - t0 > (dados + 1.6) * 1000 / FPS && P.cola.length > 2 && P.cola[0].m.mz === null && P.cola[1].m.mz === null) { const q = P.cola.shift(); q.f.close(); dados++; window.Avion?.paso(q.m, false, pide, Pista); } // si el móvil se retrasa, recupera el paso
  if (t - t0 > (dados + 12) * 1000 / FPS) t0 = t - dados * 1000 / FPS;
  if (P.cola[0].m.mz !== null && !Q.cola.length && Q.pend && ++falta < 15) { t0 = t - dados * 1000 / FPS; return; } falta = 0; // sin su pareja, el fundido daría un parpadeo
  const { f, m } = P.cola.shift(); dados++; g.globalAlpha = 1; g.drawImage(f, 0, 0, 720, 1280); f.close(); if (!dentro) window.Avion?.paso(m, true, pide, Pista);
  if (despide.length) { g.globalAlpha = 1 - ++fk / 13; g.drawImage(despide[0], 0, 0, 720, 1280); g.globalAlpha = 1; if (despide.length > 1) despide.shift().close(); if (fk >= 12) limpiaDespide(); }
  if (m.mz !== null) { while (Q.cola.length && (Q.cola[0].m.tira || Q.cola[0].m.mz < m.mz)) Q.cola.shift().f.close(); if (Q.cola.length) { const q = Q.cola.shift(); g.globalAlpha = 1 - (m.mz + 1) / (FUNDE + 1); g.drawImage(q.f, 0, 0, 720, 1280); q.f.close(); g.globalAlpha = 1; } }
  else if (Q.cola.length && ![...P.cola.map(q => q.m), ...P.meta.values()].some(x => x.mz !== null)) Q.vacia(); // los del fundido llegan antes de que toque pintarlos: no se tiran
  if (m.c === 'C' && ver.c !== 'C') paradoEn = performance.now(); ver = m; if (m.c === 'M' || (m.c[0] === 'E' && m.i >= 78)) abre();  decir(m.c, m.i);
  if (lienzo.hidden) { lienzo.hidden = false; fija.style.opacity = 0; }
}
window.Portada = { descansa: () => dentro && para(), get ver() { return quieto ? { c: enEst ? 'C' : 'A', i: 0, quieto } : ver; }, get dentro() { return dentro; }, pasar }; // con el mar del mapa a la vista, el vídeo se para y no gasta batería
function anda() { if (!raf && P && !document.hidden && !(dentro && Casa.quieta)) { t0 = 0; raf = requestAnimationFrame(cuadro); } }
function para() { cancelAnimationFrame(raf); raf = 0; }
document.addEventListener('visibilitychange', () => { if (P) document.hidden ? para() : anda(); });

// ---------- sin movimiento (o sin descodificador): dos imágenes fijas
let quieto = false, enEst = false;
function fijo() { window.Avion?.suelta(); if (dentro) abre(); quieto = true; para(); lienzo.hidden = true; fija.style.opacity = 1; decir(enEst ? 'C' : 'A', 0); }
function fallo() { if (fallos++ > 1 || !P) return fijo(); P.vacia(); Q.vacia(); P = new Pista(); Q = new Pista(); sig = { c: dentro && clips.M ? 'M' : 'A', i: 0 }; funde = null; t0 = 0; }

let ultimo = -1e9;
function atiende() { // el toque para el tren cuando circula; mientras frena o se va, no guarda nada
  const { c, i } = ver; return c === 'A' || (c === 'D' && i > 12 * FPS);
}
const CIELO = .4; // de los cables hacia abajo es el tren; por encima, cielo: no hace nada
function tocar(e) {
  if (!dentro && !quieto && e.clientX) { const b = escena.getBoundingClientRect(), q = window.Avion?.toca((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); if (q) { if (q !== 'vuelve') { Casa.trasEntrar(q); pasar(true); } else decir(ver.c, ver.i); return; } }
  if (e.clientX || e.clientY) { const b = escena.getBoundingClientRect(); if (e.clientY < b.top + b.height * CIELO) return; }
  const ya = performance.now(); if (ya - ultimo < 900) return; // un golpe doble es un solo toque
  const r = escena.getBoundingClientRect(), o = document.createElement('span'); o.className = 'onda';
  o.style.left = (e.clientX || e.clientY ? e.clientX - r.left : r.width * .42) + 'px'; o.style.top = (e.clientX || e.clientY ? e.clientY - r.top : r.height * .7) + 'px'; escena.append(o); setTimeout(() => o.remove(), 650);
  if (quieto) { if (dentro) return; ultimo = ya; enEst = !enEst; fija.src = Luz.url(enEst ? 'estacion.jpg' : 'costa.jpg'); decir(enEst ? 'C' : 'A', 0); return; }
  if (!dentro && P && ver.c === 'C') { // parado: cierra puertas y sigue. Al mapa solo se entra con «Entrar»
    if (toque || sig.c === 'D') return void late(); if (ya - paradoEn < 700 || sig.c !== 'C' || !clips.D) return;
    ultimo = ya; const p = P.recorta(); if (p) { sig = p; funde = null; } toque = true; decir(ver.c, ver.i); return;
  }
  if (!dentro && P && (toque || ver.c[0] === 'B')) return void late(); // ya va a parar: lo repite
  if (dentro || toque || !P || !atiende()) return;
  ultimo = ya; const p = sig.c === 'A' && sig.i > 0 && P.recorta(); if (p) sig = p;
  toque = true; decir(ver.c, ver.i);
}
escena.addEventListener('pointerdown', e => { if (e.isPrimary && !e.button) tocar(e); }); // responde al apoyar el dedo, no al levantarlo
escena.addEventListener('click', e => { if (!e.detail) tocar(e); }); // teclado
escena.addEventListener('contextmenu', e => e.preventDefault());

// ---------- entrar: la cámara sube, solo queda agua y el agua es el mar del mapa
const entrar = $('entrar'); let despide = [], fk = 0;
function limpiaDespide() { for (const q of despide) q.close(); despide = []; fk = 0; }
let tituloEn = 0, abierto = false, seguro = 0;
function abre() { if (!dentro || abierto) return; abierto = true; clearTimeout(seguro); Casa.entra(); } // una sola vez por entrada. No depende de un fotograma exacto: el móvil puede saltárselo
function pasar(si) {
  if (dentro === si) return; dentro = si; abierto = false; clearTimeout(seguro); if (si) seguro = setTimeout(abre, 3200); // si el vídeo se atasca, el mapa se abre igual
   toque = false; funde = null; if (si) { Casa.prepara(); window.Avion?.fuera(); } todo.classList.toggle('dentro', si); clearTimeout(tituloEn); if (!si) { Titulo.borra(); tituloEn = setTimeout(Titulo.sale, 450); } // el lienzo guarda el título de la vez anterior: se vacía antes de que la portada vuelva a verse
  limpiaDespide();
  if (si) {
    const { c, i } = ver, est = c === 'C' || (c === 'B' && i > 7.5 * FPS) || (c === 'D' && i < 5 * FPS), n = est ? 'E2' : 'E1';
    if (quieto || !P || !clips[n] || !clips.M) { para(); if (Luz.hay) fija.src = Luz.url('mar.jpg'); fija.style.opacity = 1; lienzo.style.transition = 'opacity .6s'; lienzo.style.opacity = 0; setTimeout(abre, 250); return; }
    para(); despide = P.cola.map(q => q.f); P.cola = []; P.d.close(); Q.vacia(); P = new Pista(); sig = { c: n, i: 0 }; anda();
  } else {
    if (Luz.cambia() && !window.Motor?.viaje) { window.Avion?.vuelve(true); return location.reload(); } // anocheció (o amaneció) con la app abierta
    Casa.sale(); lienzo.style.transition = 'opacity .5s'; lienzo.style.opacity = 1; entrar.focus({ preventScroll: true }); if (quieto) { enEst = false; fija.src = Luz.url('costa.jpg'); decir('A', 0); return; }
    if (!P) return; const foto = document.createElement('canvas'); foto.width = 720; foto.height = 1280; foto.getContext('2d').drawImage(lienzo, 0, 0); foto.style.transition = 'opacity .7s'; escena.append(foto); setTimeout(() => foto.style.opacity = 0, 150); setTimeout(() => foto.remove(), 950);
    para(); P.vacia(); P.d.close(); Q.vacia(); P = new Pista(); sig = { c: 'A', i: 0 }; window.Avion?.vuelve(); anda();
  }
}
entrar.addEventListener('pointerdown', e => { if (e.isPrimary && !e.button) pasar(true); }); entrar.addEventListener('click', () => pasar(true)); $('tituloB').addEventListener('pointerdown', e => { if (e.isPrimary && !e.button) pasar(true); }); $('logo').addEventListener('click', () => pasar(false));

(async () => {
  if (calmado.matches || !Luz.hay || !('VideoDecoder' in window)) return fijo();
  try {
    let a; try { a = await pide('A'); } catch (e) { if (!Luz.baja()) throw e; delete carga.A; fija.src = Luz.url('costa.jpg'); a = await pide('A'); } // sin conexión con los vídeos de fuera: el atardecer va dentro de la app
    const s = await VideoDecoder.isConfigSupported({ codec: a.codec, description: a.desc, codedWidth: 720, codedHeight: 1280 }); if (!s.supported) return fijo();
    P = new Pista(); Q = new Pista(); anda(); for (const n of ['E1', 'M', 'B', 'B1', 'B2', 'B3', 'C', 'E2', 'D']) await pide(n);
  } catch (e) { console.warn(e); fijo(); }
})();
calmado.addEventListener('change', () => calmado.matches ? fijo() : location.reload());
