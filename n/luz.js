// La luz de la portada y del mapa: sale de la altura real del sol y, si llueve, de la lluvia.
window.Luz = (() => {
const lee = k => { try { return localStorage.getItem(k); } catch { } }, R = Math.PI / 180;
function altura(t = Date.now(), la = 41.45, lo = 2.25) { // altura del sol en grados
  const d = t / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * R, l = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  const de = Math.asin(Math.sin(e) * Math.sin(l)), ar = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), h = (18.697374558 + 24.06570982441908 * d) * 15 * R + lo * R - ar;
  return Math.asin(Math.sin(la * R) * Math.sin(de) + Math.cos(la * R) * Math.cos(de) * Math.cos(h)) / R;
}
const limpio = c => c === 0 || c === 1; // cielo despejado o casi; 2 y 3 ya llevan nubes
const moja = c => (c >= 51 && c <= 67) || (c >= 71 && c <= 77) || (c >= 80 && c <= 86) || c >= 95;
// El atardecer va dentro de la app. Las demás portadas están en Cloudflare: se bajan una vez y quedan guardadas.
const NUBE = 'https://portada-trenes.viajesdisenadosamano.workers.dev/p1/', CLIPS = 'A E1 M B B1 B2 B3 C E2 D'.split(' '), CAJA = 'portada-1', TODAS = ['dia', 'despejado', 'atardecer', 'noche', 'noche-clara', 'lluvia', 'lluvia-noche'];
// el día despejado (1.2.2) y la noche despejada (1.2.5) están aparte, para no tocar los vídeos que ya usa la app publicada
const NUBE2 = 'https://viajes-disenados-a-mano.pages.dev/viajes-por-catalunya/p1/', nube = b => b === 'despejado' || b === 'noche-clara' ? NUBE2 : NUBE;
const fuerza = (q => TODAS.includes(q) ? q : null)(new URLSearchParams(location.search).get('luz')); // para enseñarla: ?luz=despejado, ?luz=dia, ?luz=noche…
const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, dato = (k, d) => { try { return JSON.parse(lee(k)) ?? d; } catch { return d; } };
const sitio = () => dato('vc-n-sitio', [41.4456, 2.2488]), pocos = () => { const r = navigator.connection; return !navigator.onLine || !!r?.saveData || r?.type === 'cellular'; }; // con datos móviles no se bajan vídeos
const tiempo = () => { const a = dato('vc-n-ahora'), p = sitio(); return a && Date.now() - a.t < 36e5 && a.p[0] === p[0] && a.p[1] === p[1] ? a : null; };
const sale = () => { if (fuerza) { const n = fuerza.includes('noche'), ll = fuerza.startsWith('lluvia'), h = n ? 'noche' : fuerza === 'atardecer' ? fuerza : 'dia'; return { hora: h, llueve: ll, tono: ll && !n ? 'lluvia' : h, quiere: fuerza }; } const h = altura(Date.now(), ...sitio()), hora = h > 9 ? 'dia' : h > -5 ? 'atardecer' : 'noche', t = tiempo(), llueve = !!t && moja(t.c); return { hora, llueve, tono: llueve ? (hora === 'noche' ? 'noche' : 'lluvia') : hora, quiere: llueve ? (hora === 'noche' ? 'lluvia-noche' : 'lluvia') : t && limpio(t.c) && hora !== 'atardecer' ? (hora === 'dia' ? 'despejado' : 'noche-clara') : hora }; };
const tengo = b => b === 'atardecer' || dato('vc-n-listas', []).includes(CAJA + b); let E = {};
function decide() { E = sale(); E.base = fuerza || tengo(E.quiere) || !pocos() ? E.quiere : E.quiere === 'despejado' && tengo('dia') ? 'dia' : E.quiere === 'noche-clara' && tengo('noche') ? 'noche' : 'atardecer'; document.documentElement.dataset.luz = E.tono; document.querySelector('meta[name=theme-color]')?.setAttribute('content', { dia: '#f3f8f6', atardecer: '#0c2329', noche: '#091123', lluvia: '#18242b' }[E.tono]); }
// el tiempo en la estación de salida: si llueve allí, llueve en la portada. Se espera poco: si la red va lenta, sale sin lluvia
async function mira(ms = 1500) { const p = sitio(); if (!tiempo() && navigator.onLine) try { const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p[0]}&longitude=${p[1]}&current=weather_code`, { signal: AbortSignal.timeout(ms) })).json(); guarda('vc-n-ahora', { t: Date.now(), c: j.current.weather_code, p }); } catch { } }
const url = (f, b = E.base) => b === 'atardecer' || f.endsWith('.jpg') ? `n/${b}/${f}` : nube(b) + b + '/' + f;
const PAL = {
  atardecer: { mar: ['#173f48', '#0d2930'], hondo: ['#14363f', '#183f48', '#1d4953', '#23545d', '#2b616a', '#357078'], orilla: '#8fd6cc12', fuera: '#2b2a3d', tierra: ['#6b4d55', '#554560', '#40405f'], muni: '#fff4e6', costa: '#ffc78f', via: '#ffdcb4', ruta: '#ff7a2b', borde: '#1d1a2ccc', tinta: '#fff4e6', halo: '#2a2438d0', aro: '#fff4e6' },
  dia: { mar: ['#3b90ab', '#2a7a98'], hondo: ['#4899b1', '#55a5ba', '#66b1c1', '#7bbfc9', '#95ced1', '#b3deda'], orilla: '#ffffff30', fuera: '#b4c79c', tierra: ['#c3d683', '#9ccb70', '#76b757'], muni: '#2f5a1e', costa: '#ffffff', via: '#6b4226', ruta: '#f0560f', borde: '#fffffff0', tinta: '#12323a', halo: '#fffaf0e0', aro: '#ffffff', claro: 1 },
  noche: { mar: ['#0c1f38', '#071325'], hondo: ['#0c203a', '#0f2744', '#122e50', '#16375e', '#1b416d', '#234e80'], orilla: '#8fb4ff14', fuera: '#10172b', tierra: ['#2d3257', '#252b4f', '#1e2648'], muni: '#d5dcff', costa: '#8ea6e8', via: '#ffcf87', ruta: '#ff7a2b', borde: '#0a1022d8', tinta: '#fff4e6', halo: '#0b1226d8', aro: '#fff4e6' },
  lluvia: { mar: ['#33505c', '#203843'], hondo: ['#2d4955', '#345260', '#3c5c69', '#466974', '#537882', '#648a92'], orilla: '#d5eef012', fuera: '#2c353a', tierra: ['#66746f', '#586a6b', '#4c5e66'], muni: '#ffffff', costa: '#d3e3e4', via: '#ffe3c2', ruta: '#ff7a2b', borde: '#1a2429d8', tinta: '#fff8ee', halo: '#222d32d8', aro: '#fff8ee' }
};
async function trae(f, b = E.base) { const u = url(f, b); if (!u.startsWith('http')) return fetch(u); try { const c = await caches.open(CAJA), r = await c.match(u); if (r) return r; const n = await fetch(u); if (n.ok) await c.put(u, n.clone()).catch(() => 0); return n; } catch { return fetch(u); } }
async function precarga() { // las demás portadas, por detrás y una a una: primero las que tocan antes
  try { for (const k of await caches.keys()) if (k.startsWith('portada-') && k !== CAJA) await caches.delete(k); } catch { return; }
  const D = ['dia', 'atardecer', 'noche'], s = [0, 1, 2].map(i => D[(D.indexOf(E.hora) + i) % 3]), ll = E.hora === 'noche' ? ['lluvia-noche', 'lluvia'] : ['lluvia', 'lluvia-noche'];
  for (const b of new Set([E.base, E.quiere, ...[s[0], s[1], ll[0], s[2], ll[1]].flatMap(b => b === 'dia' ? ['dia', 'despejado'] : b === 'noche' ? ['noche', 'noche-clara'] : b)])) { if (tengo(b)) continue; let n = 0;
    for (const f of CLIPS) { try { const c = await caches.open(CAJA), u = url(f + '.mp4', b); if (!await c.match(u)) { if (pocos()) return; const r = await fetch(u, { priority: 'low' }); if (!r.ok) return; await c.put(u, r); } n++; } catch { return; } }
    if (n === CLIPS.length) guarda('vc-n-listas', [...dato('vc-n-listas', []).filter(k => k.startsWith(CAJA)), CAJA + b]); }
}
async function repasa() { for (const k of dato('vc-n-listas', [])) { const b = k.slice(CAJA.length); try { const c = await caches.open(CAJA); if (!k.startsWith(CAJA) || !await c.match(url('A.mp4', b)) || !await c.match(url('D.mp4', b))) guarda('vc-n-listas', dato('vc-n-listas', []).filter(x => x !== k)); } catch { } } } // si el móvil borró la copia, se vuelve a bajar
const cambia = () => { const s = sale(); return s.quiere !== E.quiere && (tengo(s.quiere) || !pocos() || s.tono !== E.tono); }; // ¿ha cambiado la luz o el tiempo desde que se abrió?
decide();
return { url, trae, baja() { if (E.base === 'atardecer') return false; E.base = 'atardecer'; return true; }, precarga, repasa, cambia, altura, moja, mira, decide, sitio(la, lo) { guarda('vc-n-sitio', [la, lo]); mira(6000); }, get hora() { return E.hora; }, get llueve() { return E.base.startsWith('lluvia'); }, get tono() { return E.tono; }, get pal() { return PAL[E.tono]; }, get base() { return E.base; }, hay: true, momentos: TODAS };
})();
