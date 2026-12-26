// Idioma con banderas: un círculo en la portada y otro en el mapa; al tocarlo se separa en tres, se elige y vuelven a juntarse. En «Desde», las tres a la vista con su nombre.
// Banderas: Circle Flags (HatScripts), licencia MIT.
window.Lengua = (() => {
const L = Object.entries(Idioma.LISTA);
const boton = ([k, [n, loc]]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.lang = loc; b.innerHTML = `<img src="n/i/${k}.svg" alt="" width="34" height="34"><span>${n}</span>`; return b; };
const marca = c => { for (const b of c.children) b.setAttribute('aria-pressed', b.dataset.k === Idioma.id); };
function fila() { const c = document.createElement('div'); c.className = 'lenguas'; c.translate = false; c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Idioma · Language'); c.append(...L.map(boton)); marca(c); c.onclick = e => { const b = e.target.closest('button'); if (b) Idioma.pon(b.dataset.k).then(() => marca(c)); }; return c; }
function circulo(c) {
c.append(...L.map(boton)); let ab = false;
function pinta() { // la elegida, en su sitio; las otras salen de debajo hacia la izquierda
  marca(c); c.classList.toggle('ab', ab); let j = 0; for (const b of c.children) { const si = b.dataset.k === Idioma.id; b.style.setProperty('--i', si ? 0 : ++j); b.tabIndex = si || ab ? 0 : -1; b.setAttribute('aria-hidden', !(si || ab)); b.setAttribute('aria-label', si && !ab ? 'Idioma · Language · ' + b.textContent : b.textContent); if (si) b.setAttribute('aria-expanded', ab); else b.removeAttribute('aria-expanded'); }
}
const pon = v => { if (ab !== v) { ab = v; pinta(); } };
c.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (!ab) return pon(true); ab = false; if (b.dataset.k === Idioma.id) return pinta(); Idioma.pon(b.dataset.k).then(pinta); };
addEventListener('pointerdown', e => { if (ab && !c.contains(e.target)) { e.stopPropagation(); pon(false); } }, true); // tocar fuera solo las recoge
addEventListener('keydown', e => { if (e.key === 'Escape' && ab) pon(false); });
addEventListener('idioma', pinta); pinta();
}
document.querySelectorAll('.lengua').forEach(circulo);
return { fila };
})();
