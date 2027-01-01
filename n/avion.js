// Avión con «Desarrollado por Javier Ovalle». Sale la primera vez que se abre la app y después 1 de cada 2, una sola pasada, con la luz y el tiempo de la portada.
// n/avion/<momento>.mp4: 374 fotogramas a 30 por segundo; arriba el color ya multiplicado, abajo la opacidad. Se hizo con la cámara del clip A, así que arranca en su fotograma 220 y avanza con él.
// Pasa por detrás de los cables: el hueco va hecho en el vídeo, así que su sitio (n/casa.css) no se puede cambiar sin volver a hacerlos.
// Al tocarlo (toca) da la vuelta y pasa otra vez con el pueblo del día; al tocar ese mensaje se abre su ficha.
//   El avión y la cuerda son el mismo vídeo, cortado donde empiezan las letras. Las letras, una a una, salen de n/avion/letras-<momento>.webp (arriba color, abajo opacidad)
//   y se colocan con n/avion/mensaje.json: por dónde va cada casilla cada 4 fotogramas (c) y dónde está cada letra en la imagen (l). cables.webp: cables y postes, para pasar por detrás.
// Para verlo siempre: ?avion. En la web de prueba sale siempre
window.Avion = (() => {
const LARGO = 374, INICIO = 220, lee = (s, k) => { try { return s.getItem(k); } catch { } }, pon = (s, k, v) => { try { s.setItem(k, v); } catch { } };
// la primera apertura, siempre; después, una sí y una no. Si se va sin haberlo visto, se le debe para la próxima. Recargar no cuenta como abrir
const CAJA = 'vc-avion2', guarda = a => pon(localStorage, CAJA, JSON.stringify(a)), caja = () => { try { return JSON.parse(lee(localStorage, CAJA)); } catch { } return null; };
function toca(otra) {
  if (/^viajes-catalunya-prueba\./.test(location.hostname) || (!otra && new URLSearchParams(location.search).has('avion'))) return true;
  let a = caja(); if (a && a.debe) return true; if (!otra && lee(sessionStorage, 'vc-avion-ya')) return false; pon(sessionStorage, 'vc-avion-ya', '1');
  const si = !a?.salio; guarda(si ? { salio: 1, debe: 1 } : { salio: 0 }); return si;
}
function visto() { const a = caja(); if (a && a.debe) { delete a.debe; guarda(a); } } // ya se ha leído el nombre
let oculta = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) oculta = Date.now(); else if (oculta && Date.now() - oculta > 6e4 && !vuelo && !espera) espera = toca(true); }); // volver al rato también es abrirla
let espera = toca(), vuelo = null, lz = null, gl = null, tex = null, pr1 = null, pr2 = null, buf = null, tl = null, tc = null;
// ---------- el segundo mensaje
const MAX = 32, FIN2 = 396; let men = null, kit = null;
const foto = u => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = u; });
const suya = () => Luz.base === 'noche-clara' ? 'noche' : Luz.base; // de noche, con nubes o sin ellas, el avión es el mismo
function equipa() { const b = suya(); return kit ||= Promise.all([fetch('n/avion/mensaje.json').then(r => r.ok ? r.json() : Promise.reject()), foto(`n/avion/letras-${b}.webp`), foto('n/avion/cables.webp')]).then(([d, letras, cables]) => ({ ...d[b.startsWith('lluvia') ? 'lluvia' : 'seco'], cam: d.cam, letras, cables })).catch(() => kit = null); }
function escribe(d, man) { // casillas [fila, columna]: la frase en oscuro y el pueblo en rojo
  const s = Idioma.t(man ? `¿Y si mañana vas a ${d.n}?` : `¿Y si hoy vas a ${d.n}?`), b = s.toLowerCase(), N = d.n.toLowerCase(), n = b.includes(N) ? N : N.replace(/^(el|la|l')\s?/, ''), a = b.lastIndexOf(n); let z = a < 0 ? a : a + n.length; if (z === s.length - 1) z++;
  return { d, c: [...s.toLocaleUpperCase(Idioma.loc)].slice(0, MAX).map((h, i) => [h, i >= a && i < z]) };
}
function casillas(k, c) { // triángulos: x, y en la franja de 720 × 106,7 y u, v en la imagen de las letras
  const C = k.c, q = Math.min(vuelo.k / 4, C.length - 1.001), a = C[q | 0], b = C[(q | 0) + 1], f = q % 1, P = i => a[i] + (b[i] - a[i]) * f, o = [];
  c.forEach(([h, rojo], i) => {
    let j = rojo ? 1 : 0, u = k.l[j].t.indexOf(h); if (u < 0 && rojo) { j = 2; u = k.l[2].t.indexOf(h); } if (u < 0) { j = 0; u = k.l[0].t.length - 1; } const A = k.l[j].q[u], B = k.l[j].q[u + 1], e = i * 4;
    const v = (p, t, w) => o.push(P(e + p) / 10, P(e + p + 1) / 10, t[w], t[w + 1]); v(0, A, 0); v(2, A, 2); v(4, B, 0); v(4, B, 0); v(2, A, 2); v(6, B, 2);
  }); return new Float32Array(o);
}
// El vídeo del avión se hizo con la cámara del clip A. Cuando la portada pasa a otro clip (el tren para: la cámara baja la vista y vuelve a subirla), el avión se queda en su sitio del cielo:
// se deshace el giro de la cámara A y se aplica el de la cámara que se está viendo. mensaje.json › cam: giro e inclinación de cada clip, cada 6 fotogramas.
const FP = 1072.2, DY = .1306; let giro = [1, 0, 0, 1, 0, 0];
function gira(cam, c, i) { const L = cam[c]; if (!L) return null; const q = Math.min(i / 6, L.length / 2 - 1.001), a = (q | 0) * 2, f = q % 1; const y = (L[a] + (L[a + 2] - L[a]) * f) / 1e4, p = (L[a + 1] + (L[a + 3] - L[a + 1]) * f) / 1e4, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p); return [[cy, -sy, 0], [-sy * sp, -cy * sp, cp], [sy * cp, cy * cp, sp]]; } // derecha, arriba y adelante
function mira(m) {
  const cam = (vuelo.men?.k || vuelo.kit)?.cam; if (!cam) return; const A = gira(cam, 'A', (INICIO + 2 * vuelo.k) % 240), B = gira(cam, m.c, m.i); if (!B) return;
  const x0 = vuelo.men || vuelo.kit ? Math.min(560, Math.max(160, filo(vuelo.men?.k || vuelo.kit, 0))) : 360, pr = (x, y) => { const u = (x - 360) / FP, w = (640 - y) / FP + DY, d = [0, 1, 2].map(j => A[0][j] * u + A[1][j] * w + A[2][j]), z = B[2].reduce((s, b, j) => s + b * d[j], 0), e = v => v.reduce((s, b, j) => s + b * d[j], 0) / z; return [360 + FP * e(B[0]), 640 - FP * (e(B[1]) - DY)]; };
  const o = pr(x0, 505), h = pr(x0 + 100, 505), v = pr(x0, 555), a = (h[0] - o[0]) / 100, b = (h[1] - o[1]) / 100, c = (v[0] - o[0]) / 50, d = (v[1] - o[1]) / 50, g = [a, b, c, d, o[0] - a * x0 - c * 37, o[1] - 468 - b * x0 - d * 37]; // en la franja de 720 × 106,7
  giro = g; const s = lz.clientWidth / 720; lz.style.transform = `matrix(${a},${b},${c},${d},${g[4] * s},${g[5] * s})`;
}
const filo = (k, i) => { const C = k.c, q = Math.min(Math.max(0, vuelo.k) / 4, C.length - 1.001), f = q % 1; return (C[q | 0][i * 4] * (1 - f) + C[(q | 0) + 1][i * 4] * f) / 10; };
function lienzo() {
  lz = document.createElement('canvas'); lz.id = 'avion'; lz.width = 1080; lz.height = 160; gl = lz.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return false;
  const hace = (V, F) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, 'precision highp float;' + F]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); } gl.linkProgram(pr); return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null; };
  pr1 = hace('attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}', 'varying vec2 u;uniform sampler2D t;uniform float fin;void main(){if(u.x>fin)discard;float y=clamp(u.y,.005,.995)*.5;vec3 c=max(texture2D(t,vec2(u.x,y)).rgb-.014,0.)*1.0142;float a=max(texture2D(t,vec2(u.x,y+.5)).g-.014,0.)*1.0142;gl_FragColor=vec4(c,max(a,max(c.r,max(c.g,c.b))));}');
  pr2 = hace('attribute vec4 p;varying vec2 u,s;void main(){s=vec2(p.x/720.,p.y/106.667);u=p.zw/vec2(1080.,936.);gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.);}', 'varying vec2 u,s;uniform sampler2D t,m;uniform vec2 q;void main(){vec3 c=max(texture2D(t,u).rgb-.006,0.)*1.006;float a=max(texture2D(t,u+vec2(0.,.5)).g-.006,0.)*1.006,w=texture2D(m,(q+clamp(s,vec2(.003,.02),vec2(.997,.98)))/vec2(6.,20.)).g;gl_FragColor=vec4(c,max(a,max(c.r,max(c.g,c.b))))*(1.-w);}');
  if (!pr1 || !pr2) return false; buf = [gl.createBuffer(), gl.createBuffer()]; gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const textura = im => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); return x; };
  tex = textura(); tl = tc = null; if (men) { tl = textura(men.k.letras); tc = textura(men.k.cables); }
  document.getElementById('escena').append(lz); return true;
}
function pinta2(f) {
  const m = vuelo.men; gl.viewport(0, 0, 1080, 160); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0);
  if (f) { gl.useProgram(pr1); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f); gl.uniform1f(gl.getUniformLocation(pr1, 'fin'), m ? (filo(m.k, 0) + 1) / 720 : 2); gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.enableVertexAttribArray(gl.getAttribLocation(pr1, 'p')); gl.vertexAttribPointer(gl.getAttribLocation(pr1, 'p'), 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  if (!m) return; const L = casillas(m.k, m.c), c = vuelo.k % 120, u = n => gl.getUniformLocation(pr2, n); gl.useProgram(pr2); gl.bindTexture(gl.TEXTURE_2D, tl); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tc); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(u('t'), 0); gl.uniform1i(u('m'), 1); gl.uniform2f(u('q'), c % 6, c / 6 | 0); gl.bindBuffer(gl.ARRAY_BUFFER, buf[1]); gl.bufferData(gl.ARRAY_BUFFER, L, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(gl.getAttribLocation(pr2, 'p')); gl.vertexAttribPointer(gl.getAttribLocation(pr2, 'p'), 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, L.length / 4);
}
const despega = Pista => { try { if (!lienzo()) return suelta(); if (!men) equipa().then(k => { if (vuelo && k) vuelo.kit = k; }); vuelo = { n: -1, k: -1, sig: 0, P: new Pista(suelta), men, fin: men ? FIN2 : LARGO }; men = null; giro = [1, 0, 0, 1, 0, 0]; lz.style.transform = ''; } catch { vuelo = vuelo || {}; suelta(); } };
function suelta() { if (!vuelo) return; vuelo.P?.vacia(); try { vuelo.P?.d.close(); } catch { } vuelo = null; gl?.getExtension('WEBGL_lose_context')?.loseContext(); lz?.remove(); lz = gl = null; }
return {
  get vuela() { return !!vuelo; }, get espera() { return espera; }, get k() { return vuelo ? vuelo.k : -1; },
  // tren.js llama aquí con cada fotograma de la portada que pasa, se pinte o no
  paso(m, pinta, abre, Pista) {
    if (espera) {
      if (espera === true) { espera = 'baja'; abre('avion', `n/avion/${suya()}.mp4`).then(() => espera = 'listo').catch(() => espera = false); return; }
      if (m.c !== 'A' || m.i !== INICIO) return; // casi a los 4 s de abrir: el título ya se ha armado
      const c = document.getElementById('updBox'); if (espera !== 'listo' || (c && !c.hidden)) return; // con el aviso de versión nueva en el cielo, espera
      espera = false; despega(Pista); if (!vuelo) return;
    }
    if (men && m.c === 'A' && m.i === INICIO && (!vuelo || vuelo.n >= 690)) { suelta(); despega(Pista); } // da la vuelta: el vídeo del avión va al compás del clip A
    if (!vuelo) return; const v = vuelo; v.n++; if (v.n >= v.fin * 2) return suelta();
    while (vuelo && v.sig < LARGO && v.P.llena < 7) { v.P.mete('avion', v.sig, { i: v.sig }); v.sig++; } if (!vuelo || !pinta) return;
    const k = v.n >> 1; if (v.k >= 0) mira(m); let q = null; while (v.P.cola.length && v.P.cola[0].m.i <= k) { q?.f.close(); q = v.P.cola.shift(); } if (!q && (!v.men || k < LARGO || v.k === k)) return;
    v.k = q ? q.m.i : k; pinta2(q?.f); q?.f.close(); if (v.k >= 170 && !v.visto) { v.visto = true; visto(); }
  },
  toca(x, y) { // x, y de 0 a 1 en la portada. Devuelve 'vuelve' al pedir el mensaje y el pueblo al tocar el mensaje
    const v = vuelo; if (!v || v.k < 0) return; { const [a, b, c, d, e, f] = giro, X = x * 720 - e, Y = y * 1280 - 468 - f, D = a * d - b * c; x = (d * X - c * Y) / D / 720; y = ((a * Y - b * X) / D + 468) / 1280; } if (y < .35 || y > .445) return; const K = v.men?.k || v.kit; if (!K) return; const a = filo(K, 0) - 172, z = filo(K, v.men ? v.men.c.length : 29) + 14; if (x * 720 < a || x * 720 > z) return;
    if (v.men) return v.men.d; if (men || v.pide) return 'vuelve'; v.pide = true; const e = Casa.delDia(); if (!e) return; men = { ...escribe(e.d, e.man), k: K }; return 'vuelve';
  },
  get dice() { return men ? 'El avión da la vuelta' : vuelo?.men && vuelo.k > 60 && vuelo.k < 340 ? `Toca el avión y verás ${vuelo.men.d.n}` : vuelo?.kit && !vuelo.men && !vuelo.pide && vuelo.k > 40 && vuelo.k < 330 ? 'Toca el avión y te propone un viaje' : ''; },
  fuera() { men = null; if (vuelo) { lz.style.opacity = 0; setTimeout(suelta, 320); } }, // al entrar en el mapa
  vuelve(recarga) { if (recarga) { try { sessionStorage.removeItem('vc-avion-ya'); } catch { } return; } suelta(); if (!espera) espera = toca(true); }, // volver del mapa a la portada cuenta como abrirla
  suelta
};
})();
