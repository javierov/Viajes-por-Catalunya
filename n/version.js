// Aviso «Hay una versión nueva». Quien la busca es motor.html (Google Play o ultima-version.json); aquí solo se enseña, porque el marco del motor está escondido en la portada y en el mapa.
// Se ve en la portada (en el cielo, debajo de «Toca el tren») y en el mapa (debajo de «Desde»). Con una ficha, una lista, una pregunta o un viaje delante, espera.
window.Version = (() => {
const $ = i => document.getElementById(i), todo = $('todo'), capas = ['ficha', 'lista', 'sigo', 'motor'].map($); let c = null;
function sitio() {
  if (!c) return; const k = todo.classList, mapa = k.contains('lista'), portada = !k.contains('dentro') && !k.contains('mapa');
  c.hidden = !(mapa || portada) || k.contains('viaje') || capas.some(e => !e.hidden); if (c.hidden) return;
  const b = e => e.offsetTop + e.offsetHeight, s = $('sigueV'); // offset: no cuenta los deslizamientos de entrada
  c.style.top = (mapa ? (s.hidden ? b($('arriba')) : b(s)) + 10 : b($('pista')) + 12) + 'px';
}
const ojo = new MutationObserver(sitio), ro = new ResizeObserver(sitio);
return {
  pon(si, no) {
    if (c) return; c = document.createElement('section'); c.id = 'updBox'; c.setAttribute('role', 'alert'); c.hidden = true;
    c.innerHTML = '<h2>Hay una versión nueva</h2><p>Actualiza para tener los últimos pueblos y mejoras.</p><div class="dos"><button class="enmapa pri" id="updGo" type="button">Actualizar</button><button class="enmapa" id="updNo" type="button">Ahora no</button></div>';
    todo.append(c); $('updGo').onclick = si; $('updNo').onclick = no;
    for (const e of [todo, $('sigueV'), ...capas]) ojo.observe(e, { attributes: true, attributeFilter: ['class', 'hidden'] }); for (const e of [todo, $('pista'), $('arriba')]) ro.observe(e); sitio();
  },
  quita() { if (!c) return; ojo.disconnect(); ro.disconnect(); c.remove(); c = null; }
};
})();
