// Idiomas. La app está escrita en castellano; en otro idioma, este archivo cambia cada texto justo antes de que se vea.
// Los diccionarios están en n/i/<idioma>.js, con el castellano como clave. {0}, {1}… son los huecos (nombres, horas, números).
// En castellano no hace nada. Idioma.pon('ca') cambia la app abierta, sin recargarla, y avisa con el evento «idioma». ?idioma=en lo fuerza; ?idioma=en&faltan apunta en window.__faltan lo que no tiene traducción.
window.Idioma = (() => {
const LISTA = { es: ['Castellano', 'es-ES'], en: ['English', 'en-GB'], ca: ['Català', 'ca-ES'] }, q = new URLSearchParams((parent !== window && window.__n ? parent : window).location.search);
const lee = () => { try { return localStorage.getItem('vc-idioma'); } catch { return null; } };
let id = q.get('idioma'); if (LISTA[id]) { try { localStorage.setItem('vc-idioma', id); } catch { } } else id = lee();
// sin elegir todavía: el idioma del teléfono; si no es ninguno de los tres, inglés (gallego y euskera, castellano)
if (!LISTA[id]) id = (navigator.languages?.length ? navigator.languages : [navigator.language || 'es']).map(l => l.slice(0, 2).toLowerCase()).map(l => l === 'gl' || l === 'eu' ? 'es' : l).find(l => LISTA[l]) || 'en';
const yo = { id, LISTA, loc: LISTA[id][1], t: s => s, lista: a => a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a.at(-1) : a[0], };
const faltan = q.has('faltan') ? (window.__faltan = new Set()) : null;
let D = null, P = []; const DIC = {}; const mem = new Map(), hueco = /\{([\dAB])\}/g, NOMBRE = '([A-ZÀ-Ý\\d][^.:;]{0,45}?)', /* {A} y {B}: solo nombres propios */ HUECO = '((?:(?!(?<!\\bPl)[.!?] [A-ZÁÉÍÓÚÑ¿¡]).)+?)', /* un hueco no pasa de una frase a otra */ esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
window.__idioma = d => { DIC[cargando] = d; }; let cargando = id;
const usa = d => { D = d; mem.clear(); P = !d ? [] : Object.keys(d).filter(k => /\{[\dAB]\}/.test(k)).map(k => { const n = []; const r = k.split(/(\{[\dAB]\})/).map(p => /^\{[\dAB]\}$/.test(p) ? (n.push(p[1]), /\d/.test(p[1]) ? HUECO : NOMBRE) : esc(p)).join(''); return { r: new RegExp('^' + r + '$', 's'), n, v: d[k], f: k.replace(hueco, '').length }; }).sort((a, b) => b.f - a.f); }; // primero las frases más concretas
// en catalán el artículo y las vocales se juntan con el nombre: «a El Masnou» → «al Masnou», «de Arenys» → «d'Arenys»
const junta = s => id !== 'ca' ? s : s.replace(/\b([Aa]|[Dd]e) El /g, (_, p) => p + 'l ').replace(/\b([Aa]|[Dd]es de|[Dd]e) (La |L')/g, (_, p, a) => p + ' ' + a.toLowerCase()).replace(/\b([Dd])e (?=[AEIOUÀÈÉÍÒÓÚ]|H[aeiouàèéíòóú])/g, "$1'");
const cifra = s => id === 'en' && /^(≈ )?\d+,\d+( (km|€))?$/.test(s); // en inglés, los decimales con punto
const una = s => { if (cifra(s)) return s.replace(',', '.'); if (Object.hasOwn(D, s)) return D[s]; for (const p of P) { const m = p.r.exec(s); if (m) return junta(p.v.replace(hueco, (_, i) => t(m[p.n.indexOf(i) + 1]))); } return null; };
function t(s) {
  if (!D && DIC[id]) usa(DIC[id]); if (!D || typeof s !== 'string' || !(/[a-záéíóúñü]/i.test(s) || cifra(s.replace(/^\s*·\s*/, '').trim()))) return s; if (mem.has(s)) return mem.get(s);
  const [, a, x0, z] = /^(\s*(?:·\s+)?)(.*?)((?:\s+·)?\s*)$/s.exec(s), x = x0.replace(/\s+/g, ' '); let r = una(x);
  if (r === null) { // frase a frase
    const F = x.split(/(?<=[.!?…:]) (?=[«¿¡(]?[A-ZÁÉÍÓÚÑ\d≈])| · /), sep = x.match(/(?<=[.!?…:]) (?=[«¿¡(]?[A-ZÁÉÍÓÚÑ\d≈])| · /g) || [];
    if (F.length > 1) r = F.map((f, i) => (una(f) ?? (falta(f), f)) + (sep[i] || '')).join(''); else { falta(x); r = x; } }
  r = a + r + z; if (mem.size > 4000) mem.clear(); mem.set(s, r); return r;
}
const falta = f => faltan && faltan.add(f);
yo.t = t; yo.lista = a => { a = a.map(t); if (id === 'es') return a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a.at(-1) : a[0]; return a.length > 1 ? a.slice(0, -1).join(', ') + ({ en: ' and ', ca: ' i ' }[id] || ' ') + a.at(-1) : a[0]; };
// lo que se pinta: textos y etiquetas para lectores de pantalla
const AT = ['aria-label', 'placeholder', 'title', 'alt'], puesto = new WeakMap(), no = 'SCRIPT,STYLE,[translate=no]';
// se guarda el castellano de cada texto, para poder pasar de un idioma a otro con la app abierta
function nodo(n, otra) { const p = puesto.get(n), ya = p && p.r === n.data; if (ya && !otra || n.parentElement?.closest(no)) return; const o = ya ? p.o : n.data, r = t(o); if (r !== n.data || ya) puesto.set(n, { o, r }); if (r !== n.data) n.data = r; }
function attr(e, a, otra) { const v = e.getAttribute(a); if (!v || e.closest(no)) return; const T = puesto.get(e) || {}, p = T[a], ya = p && p.r === v; if (ya && !otra) return; const o = ya ? p.o : v, r = t(o); if (r !== v || ya) puesto.set(e, { ...T, [a]: { o, r } }); if (r !== v) e.setAttribute(a, r); }
function rama(e, otra) { if (e.nodeType === 3) return nodo(e, otra); if (e.nodeType !== 1 || e.matches(no)) return; for (const a of AT) if (e.hasAttribute(a)) attr(e, a, otra); for (const h of e.childNodes) rama(h, otra); }
const ojo = new MutationObserver(L => { for (const m of L) if (m.type === 'attributes') attr(m.target, m.attributeName); else if (m.type === 'characterData') nodo(m.target); else m.addedNodes.forEach(n => rama(n)); });
const mira = () => { document.documentElement.lang = id; ojo.disconnect(); if (id !== 'es') ojo.observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT }); };
const trae = i => i === 'es' || DIC[i] ? Promise.resolve() : new Promise((ok, mal) => { const s = document.createElement('script'); cargando = i; s.src = `n/i/${i}.js`; s.onload = () => DIC[i] ? ok() : mal(); s.onerror = mal; document.head.append(s); });
let cola = Promise.resolve();
yo.pon = i => cola = cola.catch(() => { }).then(async () => { if (!LISTA[i] || i === id) return; await trae(i); try { localStorage.setItem('vc-idioma', i); } catch { } id = yo.id = i; yo.loc = LISTA[i][1]; usa(DIC[i] || null); mira(); rama(document.documentElement, true); dispatchEvent(new Event('idioma')); });
if (id !== 'es') { mira(); document.write(`<script src="n/i/${id}.js"><\/script>`); }
return yo;
})();
