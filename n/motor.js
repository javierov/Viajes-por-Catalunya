// Pasarela con el motor del viaje (motor.html): GPS en segundo plano, voz, avisos, trenes en vivo y cambios de plan.
// Vive en su propio marco, siempre en marcha; se ve solo durante un viaje o al pedir «Volver a casa».
window.Motor = (() => {
const $ = i => document.getElementById(i), f = $('motor'), todo = $('todo'), cola = []; let M = null, viaje = null, modo = '', carga = null;
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const pide = (n, ...a) => M ? M[n](...a) : (cola.push([n, a]), arranca()); // lo que se pide antes de tiempo se hace al cargar
function arranca() { return carga ||= new Promise(ok => { window.__motorListo = m => { M = m; for (const [n, a] of cola.splice(0)) M[n](...a); ok(m); }; f.src = 'motor.html'; }); }
addEventListener('idioma', () => { try { f.contentWindow.Idioma?.pon(Idioma.id); } catch { } });
function ver(m) { if (modo === m) return; const antes = modo; modo = m; f.hidden = !m; f.className = m; M?.modo?.(m); f.style.pointerEvents = m ? 'auto' : 'none'; $('casa').inert = !!m || !todo.classList.contains('mapa'); if (m && !antes) try { history[window.Mapa?.toma() ? 'replaceState' : 'pushState']({ motor: 1 }, ''); } catch { } if (m) f.contentWindow.focus(); pastilla(); }
const alDia = async () => { const m = await arranca(), I = f.contentWindow.Idioma; if (I && I.id !== Idioma.id) await I.pon(Idioma.id); return m; }; // que el motor hable ya en el idioma recién elegido
let ignora = 0; function cierra() { if (!modo) return; ver(''); if (history.state?.motor) { ignora++; history.back(); } window.Mapa?.pide(); }
addEventListener('popstate', e => { if (ignora) { ignora--; e.stopImmediatePropagation(); return; } if (modo) { e.stopImmediatePropagation(); if (modo === 'hoja') M?.cierraHojas(); ver(''); window.Mapa?.pide(); } }, true);
function pastilla() { const b = $('sigueV'); b.hidden = !viaje || modo === 'viaje' || !todo.classList.contains('mapa'); if (viaje) b.textContent = viaje.t; todo.classList.toggle('en-viaje', !!viaje); }
$('sigueV').onclick = () => ver('viaje');
return {
  carga: arranca, muestra: () => ver('viaje'), get viaje() { return viaje; }, get modo() { return modo; }, get listo() { return !!M; }, pastilla,
  empieza(id) { arranca().then(() => { ver('viaje'); M.empieza(id); }); }, casa() { arranca().then(() => { ver('hoja'); M.casa(); }); },
  di: t => alDia().then(m => m.di(t)), calla() { M?.calla(); }, voces: () => alDia().then(m => m.voces()), vozPon: v => arranca().then(m => m.vozPon(v)),
  calles(id) { arranca().then(() => { ver('calles'); M.calles(id); Motor.ev('calles y GPS'); }); },
  salida: o => M && M.salida(o), tengo: t => M && M.tengo(t), duermo: x => arranca().then(m => m.duermo(x)), visto: id => M ? M.visto(id) : 0, info: id => arranca().then(m => m.info(id)), alojado: () => arranca().then(m => m.alojado()), opina() { arranca().then(() => { ver('hoja'); M.opina(); }); }, ev: (...a) => pide('ev', ...a),
  // lo que avisa el motor
  estado(v) { const habia = !!viaje; viaje = v; if (!v && modo === 'viaje') cierra(); if (v && !habia && !modo && todo.classList.contains('mapa')) ver('viaje'); pastilla(); },
  sinHojas() { if (modo === 'hoja') cierra(); }, conHoja() { if (!modo && todo.classList.contains('mapa')) ver('hoja'); }, esconde: cierra, aviso(t) { window.Mapa?.avisa(t); },
  pendiente: () => !!lee('vc-viaje', null)
};
})();
