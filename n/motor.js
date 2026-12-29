// Pasarela con el motor del viaje (motor.html): GPS en segundo plano, voz, avisos, trenes en vivo y cambios de plan.
// Vive en su propio marco, siempre en marcha; se ve solo durante un viaje o al pedir «Volver a casa».
window.Motor = (() => {
const $ = i => document.getElementById(i), f = $('motor'), todo = $('todo'), cola = []; let M = null, viaje = null, pend = null, modo = '', carga = null;
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const pide = (n, ...a) => M ? M[n](...a) : (cola.push([n, a]), arranca()); // lo que se pide antes de tiempo se hace al cargar
function arranca() { return carga ||= new Promise(ok => { window.__motorListo = m => { M = m; for (const [n, a] of cola.splice(0)) M[n](...a); ok(m); }; f.src = 'motor.html'; }); }
addEventListener('idioma', () => { try { f.contentWindow.Idioma?.pon(Idioma.id); } catch { } });
function ver(m) { if (modo === m) return; const antes = modo; modo = m; f.hidden = !m; f.className = m; M?.modo?.(m); margenes(); f.style.pointerEvents = m ? 'auto' : 'none'; $('casa').inert = !!m || !todo.classList.contains('mapa'); if (m && !antes) try { history[window.Mapa?.toma() ? 'replaceState' : 'pushState']({ motor: 1 }, ''); } catch { } if (m) f.contentWindow.focus(); pastilla(); }
const alDia = async () => { const m = await arranca(), I = f.contentWindow.Idioma; if (I && I.id !== Idioma.id) await I.pon(Idioma.id); return m; }; // que el motor hable ya en el idioma recién elegido
let ignora = 0; function cierra() { if (!modo) return; ver(''); if (history.state?.motor) { ignora++; history.back(); } window.Mapa?.pide(); }
addEventListener('popstate', e => { if (ignora) { ignora--; e.stopImmediatePropagation(); return; } if (modo) { e.stopImmediatePropagation(); if (modo === 'hoja') M?.cierraHojas(); ver(''); window.Mapa?.pide(); } }, true);
function pastilla() { const b = $('sigueV'); b.hidden = !(viaje || pend) || modo === 'viaje' || !todo.classList.contains('mapa') || !$('sigo').hidden; if (viaje || pend) b.textContent = viaje ? viaje.t : pend.home ? `Volver a ${pend.n}, sin terminar` : `Viaje a ${pend.n}, sin terminar`; todo.classList.toggle('en-viaje', !!viaje); }
$('sigueV').onclick = () => viaje ? ver('viaje') : pregunta();
// un viaje que quedó sin terminar: no se retoma solo, se pregunta en el mapa
function pregunta() {
  arranca().then(() => { if (!pend || viaje || modo || !todo.classList.contains('mapa')) return; const c = $('sigo'), d = new Date(pend.t0), ayer = d.toDateString() !== new Date().toDateString(), h = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    c.innerHTML = '<h2></h2><p></p><div class="dos"><button class="enmapa pri" data-s="si" type="button">Seguir el viaje</button><button class="enmapa" data-s="no" type="button">Terminarlo</button></div>'; c.children[0].textContent = pend.home ? `¿Sigues la vuelta a ${pend.n}?` : `¿Sigues el viaje a ${pend.n}?`; c.children[1].textContent = ayer ? `Lo empezaste ayer a las ${h} y quedó sin terminar.` : `Lo empezaste hoy a las ${h} y quedó sin terminar.`; c.hidden = false; pastilla(); });
}
const calla2 = () => { $('sigo').hidden = true; pastilla(); };
$('sigo').onclick = e => { const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return; calla2(); if (s === 'si') { ver('viaje'); M.sigue(); } else M.deja(); };
addEventListener('pointerdown', e => { if (!$('sigo').hidden && !$('sigo').contains(e.target)) calla2(); }, true); // tocar fuera la recoge; queda el botón de arriba
// el marco no sabe cuánto ocupan las barras de Android: se lo dice la portada
const mide = document.createElement('div'); mide.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'; document.body.append(mide);
function margenes() { try { const e = f.contentDocument?.documentElement, s = getComputedStyle(mide); if (e) { e.style.setProperty('--sat', s.paddingTop); e.style.setProperty('--sab', s.paddingBottom); } } catch { } }
f.addEventListener('load', margenes); new ResizeObserver(margenes).observe(mide, { box: 'border-box' }); addEventListener('resize', margenes);
// iconos de la barra de estado: oscuros sobre el mapa de día, blancos sobre la portada y de noche
let barraEs = ''; function barra() { const c = window.Capacitor, s = document.documentElement.dataset.luz === 'dia' && todo.classList.contains('mapa') ? 'LIGHT' : 'DARK'; if (s === barraEs || !c?.isNativePlatform?.() || !c.nativePromise) return; barraEs = s; c.nativePromise('SystemBars', 'setStyle', { style: s, bar: 'StatusBar' }).catch(() => { }); }
{ const o = new MutationObserver(barra); o.observe(todo, { attributes: true, attributeFilter: ['class'] }); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-luz'] }); barra(); }
return {
  carga: arranca, muestra: () => ver('viaje'), get viaje() { return viaje; }, get modo() { return modo; }, get listo() { return !!M; }, pastilla,
  empieza(id) { arranca().then(() => { ver('viaje'); M.empieza(id); }); }, casa() { arranca().then(() => { ver('hoja'); M.casa(); }); },
  di: t => alDia().then(m => m.di(t)), calla() { M?.calla(); }, voces: () => alDia().then(m => m.voces()), vozPon: v => arranca().then(m => m.vozPon(v)),
  calles(id) { arranca().then(() => { ver('calles'); M.calles(id); Motor.ev('calles y GPS'); }); },
  salida: o => M && M.salida(o), tengo: t => M && M.tengo(t), duermo: x => arranca().then(m => m.duermo(x)), visto: id => M ? M.visto(id) : 0, info: id => arranca().then(m => m.info(id)), alojado: () => arranca().then(m => m.alojado()), opina() { arranca().then(() => { ver('hoja'); M.opina(); }); }, ev: (...a) => pide('ev', ...a),
  // lo que avisa el motor
  pregunta, get pendienteDe() { return pend; },
  estado(v, p) { const habia = !!viaje; viaje = v; pend = v ? null : p || null; if (!pend) $('sigo').hidden = true; if (!v && modo === 'viaje') cierra(); if (v && !habia && !modo && todo.classList.contains('mapa')) ver('viaje'); pastilla(); },
  sinHojas() { if (modo === 'hoja') cierra(); }, conHoja() { if (!modo && todo.classList.contains('mapa')) ver('hoja'); }, esconde: cierra, aviso(t) { window.Mapa?.avisa(t); },
  pendiente: () => !!lee('vc-viaje', null)
};
})();
