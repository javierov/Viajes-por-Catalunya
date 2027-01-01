// Avión con «Desarrollado por Javier Ovalle». Sale la primera vez que se abre la app y después 1 de cada 5, una sola pasada, con la luz y el tiempo de la portada.
// n/avion/<momento>.mp4: 374 fotogramas a 30 por segundo; arriba el color ya multiplicado, abajo la opacidad. Se hizo con la cámara del clip A, así que arranca en su fotograma 220 y avanza con él.
// Pasa por detrás de los cables: el hueco va hecho en el vídeo, así que su sitio (n/casa.css) no se puede cambiar sin volver a hacerlos.
// Para verlo siempre: ?avion
window.Avion = (() => {
const LARGO = 374, INICIO = 220, lee = (s, k) => { try { return s.getItem(k); } catch { } }, pon = (s, k, v) => { try { s.setItem(k, v); } catch { } };
// la primera apertura, siempre; después, una de cada cinco, al azar. Si se va sin haberlo visto, se le debe para la próxima. Recargar no cuenta como abrir
const CAJA = 'vc-avion2', guarda = a => pon(localStorage, CAJA, JSON.stringify(a)), caja = () => { try { return JSON.parse(lee(localStorage, CAJA)); } catch { } return null; };
function toca(otra) {
  if (!otra && new URLSearchParams(location.search).has('avion')) return true;
  let a = caja(); if (a && a.debe) return true; if (!otra && lee(sessionStorage, 'vc-avion-ya')) return false; pon(sessionStorage, 'vc-avion-ya', '1');
  if (!a) { guarda({ n: 0, en: 1 + (Math.random() * 4 | 0), debe: 1 }); return true; }
  if (!(a.n < 5)) a = { n: 0, en: Math.random() * 5 | 0 }; const si = a.n === a.en; a.n++; if (si) a.debe = 1; guarda(a); return si;
}
function visto() { const a = caja(); if (a && a.debe) { delete a.debe; guarda(a); } } // ya se ha leído el nombre
let oculta = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) oculta = Date.now(); else if (oculta && Date.now() - oculta > 6e4 && !vuelo && !espera) espera = toca(true); }); // volver al rato también es abrirla
let espera = toca(), vuelo = null, lz = null, gl = null, tex = null;
function lienzo() {
  lz = document.createElement('canvas'); lz.id = 'avion'; lz.width = 1080; lz.height = 160; gl = lz.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) return false;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){float y=clamp(u.y,.005,.995)*.5;vec3 c=max(texture2D(t,vec2(u.x,y)).rgb-.014,0.)*1.0142;float a=max(texture2D(t,vec2(u.x,y+.5)).g-.014,0.)*1.0142;gl_FragColor=vec4(c,max(a,max(c.r,max(c.g,c.b))));}']]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  document.getElementById('escena').append(lz); return true;
}
function suelta() { if (!vuelo) return; vuelo.P?.vacia(); try { vuelo.P?.d.close(); } catch { } vuelo = null; gl?.getExtension('WEBGL_lose_context')?.loseContext(); lz?.remove(); lz = gl = null; }
return {
  get vuela() { return !!vuelo; }, get espera() { return espera; }, get k() { return vuelo ? vuelo.k : -1; },
  // tren.js llama aquí con cada fotograma de la portada que pasa, se pinte o no
  paso(m, pinta, abre, Pista) {
    if (espera) {
      if (espera === true) { espera = 'baja'; abre('avion', `n/avion/${Luz.base}.mp4`).then(() => espera = 'listo').catch(() => espera = false); return; }
      if (m.c !== 'A' || m.i !== INICIO) return; // casi a los 4 s de abrir: el título ya se ha armado
      const c = document.getElementById('updBox'); if (espera !== 'listo' || (c && !c.hidden)) return; // con el aviso de versión nueva en el cielo, espera
      espera = false; try { if (!lienzo()) return suelta(); vuelo = { n: -1, k: -1, sig: 0, P: new Pista(suelta) }; } catch { vuelo = vuelo || {}; return suelta(); }
    }
    if (!vuelo) return; const v = vuelo; v.n++; if (v.n >= LARGO * 2) return suelta();
    while (vuelo && v.sig < LARGO && v.P.llena < 7) { v.P.mete('avion', v.sig, { i: v.sig }); v.sig++; } if (!vuelo || !pinta) return;
    const k = v.n >> 1; let q = null; while (v.P.cola.length && v.P.cola[0].m.i <= k) { q?.f.close(); q = v.P.cola.shift(); } if (!q) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, q.f); gl.drawArrays(gl.TRIANGLES, 0, 3); v.k = q.m.i; q.f.close(); if (v.k >= 170 && !v.visto) { v.visto = true; visto(); }
  },
  fuera() { if (vuelo) { lz.style.opacity = 0; setTimeout(suelta, 320); } }, // al entrar en el mapa
  suelta
};
})();
