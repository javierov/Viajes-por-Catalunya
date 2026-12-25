// Carga: primero el nombre sobre la portada borrosa, luego la foto nítida. El contorno del botón se va cerrando y, cuando está todo, pone «Entrar». Los vídeos llegan después, por detrás.
(() => {
const $ = i => document.getElementById(i), b = $('entrar'), txt = $('entrarT'), fija = $('fija'), anillo = $('anillo'), pista = $('pista'); let meta = 0, ve = 0, listo = false, quiere = false, u = 0;
const todoE = $('todo');
function medir() { // a pantalla completa: la imagen llena el ancho y se apoya abajo; si sobra alto, recorta por la derecha
  const W = todoE.clientWidth, H = todoE.clientHeight, w = Math.max(W, Math.min(W * 1.32, H * .5625)), h = w / .5625, t = H - h;
  const s = todoE.style; s.setProperty('--w', w + 'px'); s.setProperty('--h', h + 'px'); s.setProperty('--t', t + 'px'); s.setProperty('--y', H * .29 + 'px'); s.setProperty('--m', t > 1 ? '14%' : '0%');
}
medir(); new ResizeObserver(medir).observe(todoE);
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('ya')));
$('escena').style.setProperty('--mini', `url(${window.VCMINI[Luz.base === 'atardecer' ? '' : Luz.base + '/']})`);
const guion = (s, m) => new Promise((ok, no) => { const e = document.createElement('script'); if (m) e.type = 'module'; e.src = 'n/' + s; e.onload = ok; e.onerror = () => { e.remove(); no(s); }; document.head.append(e); });
const foto = () => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode?.() || Promise.resolve()).catch(() => 0).then(ok); i.onerror = no; i.src = Luz.url('costa.jpg'); }).then(() => { fija.src = Luz.url('costa.jpg'); fija.classList.add('ya'); if (!todoE.classList.contains('dentro')) setTimeout(Titulo.sale, 150); });
const letra = Promise.all(['Cond', 'Texto'].map(f => document.fonts.load(`700 20px ${f}`))).catch(() => 0);
const hecho = p => r => { meta += p; return r; };
function anima(t) { const dt = u ? Math.min(60, t - u) : 16; u = t; ve += (meta - ve) * (1 - Math.exp(-dt / 130)); if (meta >= 100 && ve > 99) ve = 100; anillo.style.strokeDashoffset = 100 - ve; if (ve < 100) return requestAnimationFrame(anima); listo = true; b.classList.remove('cargando'); b.removeAttribute('aria-busy'); txt.textContent = 'Entrar'; pista.classList.remove('no'); if (quiere) window.Portada.pasar(true); }
requestAnimationFrame(anima); meta = 6; const lento = setTimeout(() => { if (!listo) { pista.textContent = 'La conexión va lenta, un momento'; pista.classList.remove('no'); } }, 7000);
b.addEventListener('pointerdown', () => { if (!listo) quiere = true; });
async function todo() {
  if (Motor.pendiente()) { quiere = true; Motor.carga(); } // con un viaje en marcha se abre directamente el viaje
  await Luz.mira(); Luz.decide(); $('escena').style.setProperty('--mini', `url(${window.VCMINI[Luz.base === 'atardecer' ? '' : Luz.base + '/']})`);
  await Promise.all([foto().then(hecho(26)), letra.then(hecho(10)), guion('datos.js').then(hecho(28)), guion('extra.js').then(hecho(10))]);
  await guion('servicios.js'); await guion('casa.js'); hecho(10)(); await guion('viaje.js'); await guion('tren.js', true); guion('lluvia.js'); hecho(10)(); clearTimeout(lento); pista.textContent = 'Toca el tren'; setTimeout(() => Luz.repasa().then(Luz.precarga), 6000); Motor.carga();
}
todo().catch(() => { clearTimeout(lento); pista.textContent = 'No se pudo cargar. Toca el botón para probar otra vez.'; pista.classList.remove('no'); txt.textContent = 'Reintentar'; b.onclick = () => location.reload(); });
})();
