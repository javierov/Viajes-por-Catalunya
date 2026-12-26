// Idiomas. La app está escrita en castellano; en otro idioma, este archivo cambia cada texto justo antes de que se vea.
// Los diccionarios están en n/i/<idioma>.js, con el castellano como clave. {0}, {1}… son los huecos (nombres, horas, números).
// En castellano no hace nada. ?idioma=en lo fuerza; ?idioma=en&faltan apunta en window.__faltan lo que no tiene traducción.
window.Idioma = (() => {
const LISTA = { es: ['Castellano', 'es-ES'], en: ['English', 'en-GB'] }, q = new URLSearchParams((parent !== window && window.__n ? parent : window).location.search);
const lee = () => { try { return localStorage.getItem('vc-idioma'); } catch { return null; } };
let id = q.get('idioma'); if (LISTA[id]) { try { localStorage.setItem('vc-idioma', id); } catch { } } else id = lee(); if (!LISTA[id]) id = 'es';
const yo = { id, LISTA, loc: LISTA[id][1], t: s => s, lista: a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a.at(-1) : a[0], pon(i) { try { localStorage.setItem('vc-idioma', i); } catch { } const u = new URL(location); u.searchParams.delete('idioma'); location.replace(u); } };
if (id === 'es') return yo;
document.documentElement.lang = id; const faltan = q.has('faltan') ? (window.__faltan = new Set()) : null;
let D = null, P = []; const mem = new Map(), hueco = /\{([\dAB])\}/g, NOMBRE = '([A-ZÀ-Ý\\d][^.:;]{0,45}?)', /* {A} y {B}: solo nombres propios */ HUECO = '((?:(?!(?<!\\bPl)[.!?] [A-ZÁÉÍÓÚÑ¿¡]).)+?)', /* un hueco no pasa de una frase a otra */ esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
window.__idioma = d => { D = d; P = Object.keys(d).filter(k => /\{[\dAB]\}/.test(k)).map(k => { const n = []; const r = k.split(/(\{[\dAB]\})/).map(p => /^\{[\dAB]\}$/.test(p) ? (n.push(p[1]), /\d/.test(p[1]) ? HUECO : NOMBRE) : esc(p)).join(''); return { r: new RegExp('^' + r + '$', 's'), n, v: d[k], f: k.replace(hueco, '').length }; }).sort((a, b) => b.f - a.f); }; // primero las frases más concretas
const una = s => { if (Object.hasOwn(D, s)) return D[s]; for (const p of P) { const m = p.r.exec(s); if (m) return p.v.replace(hueco, (_, i) => t(m[p.n.indexOf(i) + 1])); } return null; };
function t(s) {
  if (!D || typeof s !== 'string' || !/[a-záéíóúñü]/i.test(s)) return s; if (mem.has(s)) return mem.get(s);
  const [, a, x0, z] = /^(\s*)(.*?)(\s*)$/s.exec(s), x = x0.replace(/\s+/g, ' '); let r = id === 'en' && /^(≈ )?\d+,\d+ (km|€)$/.test(x) ? x.replace(',', '.') : una(x);
  if (r === null) { // frase a frase
    const F = x.split(/(?<=[.!?…:]) (?=[«¿¡(]?[A-ZÁÉÍÓÚÑ\d≈])| · /), sep = x.match(/(?<=[.!?…:]) (?=[«¿¡(]?[A-ZÁÉÍÓÚÑ\d≈])| · /g) || [];
    if (F.length > 1) r = F.map((f, i) => (una(f) ?? (falta(f), f)) + (sep[i] || '')).join(''); else { falta(x); r = x; } }
  r = a + r + z; if (mem.size > 4000) mem.clear(); mem.set(s, r); return r;
}
const falta = f => faltan && faltan.add(f);
yo.t = t; yo.lista = a => { a = a.map(t); return a.length > 1 ? a.slice(0, -1).join(', ') + ({ en: ' and ' }[id] || ' ') + a.at(-1) : a[0]; };
// lo que se pinta: textos y etiquetas para lectores de pantalla
const AT = ['aria-label', 'placeholder', 'title', 'alt'], puesto = new WeakMap(), no = 'SCRIPT,STYLE,[translate=no]';
function nodo(n) { if (puesto.get(n) === n.data || n.parentElement?.closest(no)) return; const r = t(n.data); if (r !== n.data) { puesto.set(n, r); n.data = r; } }
function attr(e, a) { const v = e.getAttribute(a); if (!v) return; const k = (puesto.get(e) || {})[a]; if (k === v) return; const r = t(v); if (r !== v) { puesto.set(e, { ...puesto.get(e), [a]: r }); e.setAttribute(a, r); } }
function rama(e) { if (e.nodeType === 3) return nodo(e); if (e.nodeType !== 1 || e.matches(no)) return; for (const a of AT) if (e.hasAttribute(a)) attr(e, a); for (const h of e.childNodes) rama(h); }
new MutationObserver(L => { for (const m of L) if (m.type === 'attributes') attr(m.target, m.attributeName); else if (m.type === 'characterData') nodo(m.target); else m.addedNodes.forEach(rama); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT });
document.write(`<script src="n/i/${id}.js"><\/script>`);
return yo;
})();
