// Mapa a pantalla completa sobre el mar de la portada, con los lugares en fotos grandes.
(() => {
const V = window.VC, X = window.VX, S = window.Serv, C = window.Luz.pal, $ = i => document.getElementById(i), todo = $('todo'), cv = $('mapa'), g = cv.getContext('2d'), carril = $('carril'), calmado = matchMedia('(prefers-reduced-motion: reduce)');
const D = V.D.map((d, i) => ({ id: d[0], n: d[1], z: d[2], x: d[3], y: d[4], plan: d[5], med: d[6], pas: d[7], des: d[8], cur: d[9], i })), O = V.O.map(o => ({ id: o[0], n: o[1], x: o[2], y: o[3], la: o[4], lo: o[5] }));
// lo de hoy: pueblos a los que da tiempo a ir y volver antes de las 21:00; después de las 17:00 se piensa ya en mañana
const AHORA = new Date(), MAN = AHORA.getHours() >= 17, DIA = new Date(+AHORA + (MAN ? 864e5 : 0)), SALGO = MAN ? 540 : Math.max(420, Math.ceil((AHORA.getHours() * 60 + AHORA.getMinutes() + 15) / 5) * 5), VUELVO = 1260;
const clave = DIA.getFullYear() + '-' + String(DIA.getMonth() + 1).padStart(2, '0') + '-' + String(DIA.getDate()).padStart(2, '0'), hm = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
const eseDia = d => [...V.EV.agenda.filter(a => a[0] === d.id && a[1] <= clave && clave <= a[2]).map(a => a[3]), ...V.EV.mercados.filter(m => m[0] === d.id && m[1].includes(DIA.getDay())).map(m => m[2].split(' · ')[0])];
const eseMes = d => V.EV.mes.filter(m => m[0] === DIA.getMonth() + 1 && m[3] === d.id && !(m[1] && m[1] < DIA.getDate() - 3)).map(m => m[4].replace(' · ', ', '));
const plan = d => { const r = V.R[ori.id][d.i]; if (!r) return null; const ar = SALGO + r[0], lv = VUELVO - r[0]; return d.plan !== 'noche' && lv - ar >= (d.plan === 'largo' ? 300 : d.z === 'c' ? 90 : 150) ? { ar, lv, est: lv - ar } : null; };
const GL = V.GL.map((g, i) => ({ ...g, i, dulce: true })), DT = new Set(GL.flatMap(g => g.tw)); // glosario pastelero
// el dulce de cada pueblo de la ruta pastelera; donde no hay uno propio, el haba de la Fava de Cacau (pastelerías premiadas)
const DULCE = {}; for (const d of D) if (d.pas) DULCE[d.id] = GL.find(g => g.tw.includes(d.id) && !['fava', 'obrador'].includes(g.a)) || GL.find(g => g.tw.includes(d.id)) || GL.find(g => g.a === 'forn');
const FD = {}; let fdYa = 0; const fotosDulces = () => { if (fdYa) return; fdYa = 1; for (const k of new Set([...Object.values(DULCE), ...GL.filter(g => g.tw.length)].map(g => g.a))) { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 112; const s = Math.min(i.width, i.height) * .86, x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, (i.width - s) / 2, (i.height - s) * .58, s, s, 0, 0, 112, 112); FD[k] = c; pide(); }; i.src = `img/g/${k}.jpg`; } };
const suyo = d => zona === 'pas' ? DULCE[d.id] : zona === 'dulces' ? dul && dul.tw.includes(d.id) ? dul : GL.find(g => g.tw.includes(d.id) && !['fava', 'obrador'].includes(g.a)) || GL.find(g => g.tw.includes(d.id)) : null;
const ZONAS = [['todos', 'Todos', () => 1], ['hoy', MAN ? 'Mañana' : 'Hoy', d => plan(d)], ['sol', 'Buen tiempo', d => ruta(d) && S.cl], ['abono', 'Con mi abono', d => ruta(d) && S.entra(tramos(d))], ['corto', 'Menos de 1 h 30', d => ruta(d) && ruta(d)[0] <= 90], ['dulces', 'Dulces', d => DT.has(d.id)], ['n', 'Costa norte', d => d.z === 'n'], ['s', 'Costa sur', d => d.z === 's'], ['med', 'Medievales', d => d.med], ['pas', 'Ruta pastelera', d => d.pas], ['i', 'Interior', d => d.z === 'i'], ['c', 'Cerca de Barcelona', d => d.z === 'c']];
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { } }, lee = k => { try { return localStorage.getItem(k); } catch { } };
let ori = O.find(o => o.id === S.lee('vc-orig')), sinOri = !ori, zona = 'todos', sel = null, dul = null, foco = new Set(), vuelta = false, dpr = 1, W = 1, H = 1; ori ||= O[0];
const ruta = d => V.R[ori.id][d.i], tramos = d => { const r = ruta(d), T = []; if (r) for (let i = 0; i < r[3].length; i += 2) { const s = V.S[r[3][i]]; T.push({ s: r[3][i], a: s[0], z: s[1], ln: s[2], k: s[3], m: r[3][i + 1] }); } return T; }, diaT = d => { const j = S.cual(clave); return S.cl && j >= 0 ? S.dia(d.i, j) : null; }, dura = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
const trans = r => { const n = r[1]; return n === 0 ? 'directo' : n === 1 ? 'un transbordo' : n + ' transbordos'; };

// ---------- trazados
const trazo = (r, cierra, P = new Path2D()) => { // las curvas pasan por los puntos medios: la costa sale suave
  const n = r.length / 2, p = i => [r[(i % n) * 2], r[(i % n) * 2 + 1]]; if (n < 3) { P.moveTo(...p(0)); for (let i = 1; i < n; i++) P.lineTo(...p(i)); return P; }
  if (cierra) { const a = p(0), b = p(1); P.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 1; i <= n; i++) { const q = p(i), s = p(i + 1); P.quadraticCurveTo(q[0], q[1], (q[0] + s[0]) / 2, (q[1] + s[1]) / 2); } P.closePath(); }
  else { P.moveTo(...p(0)); for (let i = 1; i < n - 1; i++) { const q = p(i), s = i === n - 2 ? p(n - 1) : [(q[0] + p(i + 1)[0]) / 2, (q[1] + p(i + 1)[1]) / 2]; P.quadraticCurveTo(q[0], q[1], ...s); } } return P;
};
const junta = (rs, c) => { const P = new Path2D(); rs.forEach(r => trazo(r, c, P)); return P; };
const pCat = junta(V.cat, 1), pEsp = junta(V.esp, 1), pOtros = junta(V.otros, 1), pMuni = junta(V.muni, 0), pSeg = V.S.map(s => trazo(s[4], 0));
let pRed, pRedBus; function red() { pRed = new Path2D(); pRedBus = new Path2D(); const ya = new Set(); V.R[ori.id].forEach(r => { if (r) for (let i = 0; i < r[3].length; i += 2) { const s = r[3][i]; if (!ya.has(s)) { ya.add(s); (V.S[s][3] === 'train' ? pRed : pRedBus).addPath(pSeg[s]); } } }); }
// puntos de la ruta elegida, con su largo, para dibujarla de principio a fin
red(); let RT = null, dib = 1; function armar(d) {
  const r = ruta(d); if (!r) { RT = null; return; } const T = []; let L = 0, u = null;
  for (let i = 0; i < r[3].length; i += 2) { const s = V.S[r[3][i]], p = s[4], q = []; for (let k = 0; k < p.length; k += 2) { const a = [p[k], p[k + 1]]; if (u) L += Math.hypot(a[0] - u[0], a[1] - u[1]); u = a; q.push([a[0], a[1], L]); } T.push({ tren: s[3] === 'train', q, pie: s[3] === 'walk' }); }
  RT = { T, L };
}

// ---------- mar del mapa: fondo marino por profundidades, pintado una vez a partir de la costa real
const MB = [-1190, -960, 1260, 980], ME = .7, marG = document.createElement('canvas'); marG.width = (MB[2] - MB[0]) * ME; marG.height = (MB[3] - MB[1]) * ME;
{ const h = marG.getContext('2d'), b = h.createLinearGradient(0, marG.height * .28, marG.width * .25, marG.height * .75); b.addColorStop(0, C.mar[0]); b.addColorStop(1, C.mar[1]); h.fillStyle = b; h.fillRect(0, 0, marG.width, marG.height); h.scale(ME, ME); h.translate(-MB[0], -MB[1]); h.lineJoin = h.lineCap = 'round';
  for (const [w, c] of [250, 186, 132, 86, 48, 20].map((w, i) => [w, C.hondo[i]])) for (const p of [pOtros, pEsp, pCat]) { h.strokeStyle = c; h.lineWidth = w; h.stroke(p); } }
let marV = 0; // 0 = se ve el mar de la portada · 1 = solo el del mapa
// ---------- cámara: c = centro en el mundo, k = píxeles por unidad
const cam = { x: 0, y: 0, k: .5 }; let vuelo = null, sucio = true, tierra = 0;
// con un pueblo elegido salen dos botones encima de las fotos: ni el punto ni su nombre quedan debajo
const botones = () => todo.classList.contains('fuera') && !todo.classList.contains('viaje') ? 38 : 0, zonaLibre = () => ({ a: 118, b: H - (arribaDe || H * .5) - 30 - botones() / 2, l: 30, r: 40 }); let arribaDe = 0;
function encaja(pts, kmax = 1.9) { const z = zonaLibre(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  const w = W - z.l - z.r, h = z.b - z.a - 34, k = Math.min(kmax, w / Math.max(1, c - a), h / Math.max(1, d - b)); return { k, x: (a + c) / 2, y: (b + d) / 2 + (H / 2 - (z.a + 14 + z.b) / 2) / k }; }
function vuela(a, ms = 750) { if (calmado.matches) ms = 1; vuelo = { a: { ...cam }, b: a, t0: 0, ms }; pide(); }
const P2 = (x, y) => [(x - cam.x) * cam.k + W / 2, (y - cam.y) * cam.k + H / 2];

// ---------- dibujo
const mini = new Image(); mini.src = 'n/mini.jpg'; mini.onload = () => { sucio = true; pide(); };
const IMP = ['girona', 'sitges', 'montserrat', 'cadaques', 'tarragona', 'vic', 'santpol', 'besalu', 'nuria', 'puigcerda', 'tossa', 'lleida', 'tortosa', 'cardona', 'montblanc', 'rupit', 'figueres', 'ripoll', 'olot', 'pals', 'blanes', 'manresa', 'camprodon', 'calella'];
let modo = 'fotos'; 
const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const h = halo.getContext('2d'), r = h.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#ffe2b0'); r.addColorStop(.1, '#ffc880d0'); r.addColorStop(.3, '#ff9d4a58'); r.addColorStop(.62, '#ff7a2b16'); r.addColorStop(1, '#ff7a2b00'); h.fillStyle = r; h.fillRect(0, 0, 128, 128); }
const BCN = (O.find(o => o.id === 'pcat') || O[0]), _b = [BCN.x, BCN.y];
let marcas = [], raf = 0, dibT = 0;
function pide() { if (!raf) raf = requestAnimationFrame(pinta); }
function pinta(t) {
  raf = 0; let mas = false; modo = foco.size ? 'luces' : 'fotos'; // vista general con fotos; con un pueblo elegido, luces
  if (vuelo) { vuelo.t0 ||= t; const u = Math.min(1, (t - vuelo.t0) / vuelo.ms), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, { a, b } = vuelo; const k = a.k * (b.k / a.k) ** e, m = Math.abs(b.k - a.k) < 1e-4 ? e : (1 / a.k - 1 / k) / (1 / a.k - 1 / b.k); cam.k = k; cam.x = a.x + (b.x - a.x) * m; cam.y = a.y + (b.y - a.y) * m; if (u >= 1) { Object.assign(cam, b); vuelo = null; } else mas = true; }
  if (dib < 1) { dibT ||= t; dib = calmado.matches ? 1 : Math.min(1, (t - dibT) / dibMs); mas = mas || dib < 1; }
  if (tierra < 1 && todo.classList.contains('mapa')) { tierra = Math.min(1, tierra + (calmado.matches ? 1 : .035)); mas = true; }
  if (marV < 1 && tierra > .45 && todo.classList.contains('mapa')) { marV = Math.min(1, marV + (calmado.matches ? 1 : .014)); mas = true; if (marV === 1) window.Portada?.descansa(); }
  const VJ = window.Viaje?.vivo; if (VJ && Viaje.paso(t)) mas = true;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const s = cam.k; g.save(); g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-cam.x, -cam.y); g.lineJoin = g.lineCap = 'round';
  if (marV) { g.globalAlpha = marV; g.fillStyle = C.mar[1]; g.fillRect(-4e3, -4e3, 8e3, 8e3); g.drawImage(marG, MB[0], MB[1], MB[2] - MB[0], MB[3] - MB[1]); }
  g.globalAlpha = tierra; // tierra con el sol bajo del oeste: canto claro en la costa y agua más clara junto a ella
  g.strokeStyle = C.orilla; for (const w of [18, 9]) { g.lineWidth = w / s; g.stroke(pCat); }
  g.fillStyle = C.fuera; g.fill(pOtros); g.fill(pEsp); g.strokeStyle = C.fuera; g.lineWidth = 9; g.stroke(pOtros);
  const gr = g.createLinearGradient(-290, 260, 260, -200); C.tierra.forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; g.fill(pCat);
  g.strokeStyle = C.muni; g.globalAlpha = tierra * Math.min(.13, .05 + s * .05); g.lineWidth = .7 / s; g.stroke(pMuni); g.globalAlpha = tierra;
  g.strokeStyle = C.costa; g.lineWidth = 1.3 / s; g.stroke(pCat);
  g.globalAlpha = tierra * (foco.size ? .34 : .8); g.strokeStyle = C.via; g.lineWidth = 2 / s; g.stroke(pRed); g.setLineDash([4 / s, 5 / s]); g.lineWidth = 1.5 / s; g.stroke(pRedBus); g.setLineDash([]); g.globalAlpha = tierra;
  let punta = null;
  if (sel && RT && !VJ) { const L0 = RT.L * dib; const dibuja = () => { for (const { tren, q } of RT.T) { if (q[0][2] > L0) break; g.beginPath(); g.moveTo(q[0][0], q[0][1]); punta = q[0]; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i]; if (b[2] <= L0) { g.lineTo(b[0], b[1]); punta = b; } else { const u = (L0 - a[2]) / (b[2] - a[2] || 1); punta = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; g.lineTo(...punta); break; } } g.setLineDash(tren ? [] : [1 / s, 9 / s]); g.stroke(); } g.setLineDash([]); };
    g.strokeStyle = C.borde; g.lineWidth = 9 / s; dibuja(); g.strokeStyle = C.ruta; g.lineWidth = 5 / s; dibuja(); if (vuelta && RT) { /* de vuelta: se dibuja igual, desde el lugar */ } }
  g.restore();
  if (VJ) { Viaje.pinta(g, P2, tierra); g.globalAlpha = 1; if (mas) pide(); return; }
  // pueblos: foto redonda si cabe; si no, un punto
  marcas = []; const cajas = [], choca = (a, b, c, d) => cajas.some(q => a < q[2] && c > q[0] && b < q[3] && d > q[1]), Z = ZONAS.find(z => z[0] === zona)[2];
  const [ox, oy] = P2(ori.x, ori.y); cajas.push([ox - 9, oy - 9, ox + 9, oy + 9]); g.globalAlpha = tierra; g.textBaseline = 'middle';
  const fz = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, letra = (n, x, y, tam, peso) => { g.font = `${peso} ${tam * fz}px Cond,"Arial Narrow",sans-serif`; g.lineWidth = 3.5; g.strokeStyle = C.halo; g.lineJoin = 'round'; g.strokeText(n, x, y); g.fillStyle = C.tinta; g.fillText(n, x, y); };
  const orden = D.filter(d => Z(d) || foco.has(d.id)).sort((a, b) => foco.has(b.id) - foco.has(a.id) || (IMP.includes(a.id) ? IMP.indexOf(a.id) : 99) - (IMP.includes(b.id) ? IMP.indexOf(b.id) : 99));
  const quien = [];
  for (const d of orden) { const [x, y] = P2(d.x, d.y); if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue; const es = foco.has(d.id), im = IMP.indexOf(d.id), R = modo === 'fotos' ? (es ? 25 : Math.min(17, 11 + cam.k * 5)) : es ? 9 : im >= 0 && im < 14 ? 6 : 4; marcas.push([x, y, d]); const lib = es || !choca(x - R - 1, y - R - 1, x + R + 1, y + R + 1); if (lib) cajas.push([x - R, y - R, x + R, y + R]); quien.push([d, x, y, es, R, lib]); }
  for (const [d, x, y, es, R, lib] of quien.reverse()) { const a = foco.size && !es ? .62 : 1; g.globalAlpha = tierra * a;
    if (modo === 'luces') { const L = (es ? 46 : R > 5 ? 25 : 15) * Math.min(1.35, .85 + cam.k * .22); let n = 1; for (const q of quien) if (q[0] !== d && Math.hypot(q[1] - x, q[2] - y) < 26) n++; /* donde hay muchos pueblos juntos, cada luz brilla menos y no se quema */ g.globalAlpha = tierra * a * (es ? 1 : 1 / n ** .85); g.globalCompositeOperation = C.claro ? 'source-over' : 'lighter'; if (!C.claro || es) g.drawImage(halo, x - L, y - L, L * 2, L * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = tierra * a; g.beginPath(); g.arc(x, y, es ? 5.5 : (R > 5 ? 2.6 : 1.8) + (C.claro ? .8 : 0), 0, 7); g.fillStyle = es ? '#fff' : C.claro ? '#ffffff' : '#fff1d6'; g.fill(); if (es) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.lineWidth = 2; g.strokeStyle = '#ff7a2b'; g.stroke(); } }
    else if (modo === 'fotos' && lib && mini.complete) { g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = es ? C.ruta : C.aro; g.fill(); g.beginPath(); g.arc(x, y, R - (es ? 3 : 1.6), 0, 7); g.clip(); const du = suyo(d), fd = du && FD[du.a]; if (fd) g.drawImage(fd, x - R, y - R, R * 2, R * 2); else g.drawImage(mini, d.i % 9 * 112, Math.floor(d.i / 9) * 112, 112, 112, x - R, y - R, R * 2, R * 2); g.restore(); }
    else { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fillStyle = C.aro; g.fill(); } }
  g.globalAlpha = tierra; const pon = (n, x, y, R, tam, peso, fz_) => { g.font = `${peso} ${tam * fz}px Cond,"Arial Narrow",sans-serif`; const w = g.measureText(n).width, h = tam * fz * .62; for (const [a, b] of [[x + R + 5, y], [x - R - 5 - w, y], [x - w / 2, y + R + h + 3], [x - w / 2, y - R - h - 3]]) { const q = [a - 2, b - h, a + w + 2, b + h]; if (q[0] < 4 || q[2] > W - 4 || q[1] < 112 || q[3] > H - arribaDe - 2 - botones() || choca(...q)) continue; cajas.push(q); letra(n, a, b, tam, peso); return; } if (fz_) { const a = Math.max(6, Math.min(W - w - 6, x - w * .2)); let b = y + R + h + 5; if (b + h > H - arribaDe - botones()) b = y - R - h - 5; cajas.push([a - 2, b - h, a + w + 2, b + h]); letra(n, a, b, tam, peso); } };
  g.fillStyle = C.ruta; g.strokeStyle = C.aro; g.lineWidth = 2.5; g.beginPath(); g.arc(ox, oy, 6.5, 0, 7); g.fill(); g.stroke();
  for (const q of quien) if (q[3]) pon(q[0].n, q[1], q[2], q[4], foco.size > 3 ? 16 : 19, 700, foco.size < 4); pon(ori.n, ox, oy, 7, 17, 700, 1);
  if (sel && RT) for (const { q } of RT.T) for (let i = 1; i < q.length; i++) { const a = P2(...q[i - 1]), b = P2(...q[i]), n = Math.min(60, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; cajas.push([x - 4, y - 4, x + 4, y + 4]); } } // los nombres no pisan la ruta
  { const [x, y] = P2(..._b); pon('Barcelona', x, y, 3, 16, 700); }
  g.globalAlpha = tierra * (foco.size ? .75 : 1); for (const [d, x, y, es, R, lib] of quien.reverse()) if (!es && lib && (cam.k > .95 || IMP.includes(d.id))) pon(d.n, x, y, R, 14.5, 600);
  if (punta && dib < 1) { const [x, y] = P2(...punta); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#fff'; g.fill(); }
  g.globalAlpha = 1; if (mas) pide();
}
let dibMs = 900;

// ---------- lugares
const texto = d => { if (zona === 'sol') { const x = diaT(d); if (x) return `${x.mx}°, ${S.CIELO(x.c)}, ${S.deLluvia(x)}`; } if (zona === 'pas' && DULCE[d.id] && ruta(d)) return `${DULCE[d.id].a === 'fava' ? 'Pastelería premiada' : DULCE[d.id].a === 'forn' ? 'Pastelerías' : DULCE[d.id].n.replace(/ \(.*| de Cadaqués/, '')}, a ${dura(ruta(d)[0])}`; const h = zona === 'hoy' && plan(d), c5 = m => Math.round(m / 5) * 5; if (h) return `Llegas ≈${hm(c5(h.ar))}, vuelves ≈${hm(c5(h.lv))}`; const r = ruta(d); return r ? dura(r[0]) + ', ' + trans(r) : 'Ya estás aquí'; };
const tarjeta = d => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lug'; b.dataset.id = d.id; b.innerHTML = `<img src="img/p/${d.id}.jpg" alt="" loading="lazy" decoding="async" draggable="false"><b></b><span></span>`; b.children[1].textContent = d.n; b.children[2].textContent = texto(d); const du = DULCE[d.id]; if (du) { const i = document.createElement('i'); i.className = 'dul'; i.style.backgroundImage = `url(img/g/${du.a}.jpg)`; i.setAttribute('role', 'img'); i.setAttribute('aria-label', 'Ruta pastelera: ' + du.n); b.append(i); } return b; };
const tarjetaD = g => { const b = document.createElement('button'); b.type = 'button'; b.className = 'lug'; b.dataset.id = 'g' + g.i; b.innerHTML = `<img src="img/g/${g.a}.jpg" alt="" loading="lazy" decoding="async" draggable="false"><b></b><span></span>`; b.children[1].textContent = g.n; b.children[2].textContent = donde(g); return b; };
const donde = g => { const t = g.tw.map(k => D.find(d => d.id === k).n); return !t.length ? 'En toda Catalunya' : t.length === 1 ? t[0] : t.length === 2 ? t.join(' y ') : t.length + ' pueblos del mapa'; };
const de = id => id[0] === 'g' && GL[+id.slice(1)]?.a && zona === 'dulces' ? GL[+id.slice(1)] : D.find(d => d.id === id);
const orden = () => D.filter(ZONAS.find(z => z[0] === zona)[2]).sort((a, b) => { const r = ruta(a), s = ruta(b); if (zona === 'sol') { const n = d => { const x = diaT(d); return x ? S.nota(x) - ruta(d)[0] / 30 : 0; }; return n(b) - n(a); } if (zona === 'hoy') { const n = d => (eseDia(d).length ? 900 : 0) + (eseMes(d).length ? 120 : 0) - Math.abs(ruta(d)[0] - 60); return n(b) - n(a); } return (r ? r[0] : 0) - (s ? s[0] : 0); });
let hijos = [], mudo = 0;
function llena(mant) {
  if (zona === 'pas' || zona === 'dulces') fotosDulces();
  const L = orden(); if (!L.length) { const antes = zona; zona = 'todos'; for (const h of $('zonas').children) h.setAttribute('aria-pressed', h.dataset.k === 'todos'); avisa(antes === 'abono' ? 'Con lo que tienes no hay ningún pueblo incluido del todo' : antes === 'sol' ? 'Todavía no tengo el tiempo de los pueblos' : 'Hoy ya no da tiempo a ir y volver desde aquí'); return llena(mant); } dul = null; if (!mant || !L.includes(sel) || zona === 'dulces') sel = null; foco = new Set(sel ? [sel.id] : []); carril.replaceChildren(...(zona === 'dulces' ? GL.map(tarjetaD) : L.map(tarjeta))); hijos = [...carril.children];
  if (sel) lleva(sel, false); else { carril.scrollLeft = 0; marca(null); }
  red(); if (sel) armar(sel); mide(); general();
}
function marca(d) { const id = d && (d.dulce ? 'g' + d.i : d.id); todo.classList.toggle('fuera', !!d && !d.dulce && !!ruta(d)); todo.classList.toggle('conlugar', !!d); if (todo.classList.contains('plegado')) mide(); $('volver').tabIndex = d ? 0 : -1; for (const h of hijos) h.classList.toggle('on', d ? h.dataset.id === id : true); }
// a la tarjeta de al lado se desliza; a una lejana va de golpe, sin que pase toda la fila corriendo
function lleva(d, suave = true) { const j = hijos.findIndex(h => h.dataset.id === (d.dulce ? 'g' + d.i : d.id)), h = hijos[j]; if (!h) return; for (const v of hijos.slice(Math.max(0, j - 1), j + 3)) v.firstChild.loading = 'eager'; suave &&= Math.abs(h.offsetLeft - 14 - carril.scrollLeft) < h.offsetWidth * 1.6; mudo = performance.now() + (suave ? 700 : 150); carril.scrollTo({ left: h.offsetLeft - 14, behavior: suave && !calmado.matches ? 'smooth' : 'auto' }); marca(d); }
function elige(d, desde) {
  if (!d) { sel = dul = null; foco = new Set(); RT = null; marca(null); general(); return; }
  if (zona === 'dulces') { // un dulce enciende los pueblos donde se encuentra; si es de uno solo, dibuja también la ruta
    const g = d.dulce ? d : GL.find(g => g.tw.includes(d.id)); if (!g || dul === g) return; dul = g; foco = new Set(g.tw); marca(g); if (desde !== 'carril') lleva(g, desde !== 'mapa');
    sel = g.tw.length === 1 ? D.find(d => d.id === g.tw[0]) : null; if (sel && ruta(sel)) { armar(sel); dib = 0; dibT = 0; dibMs = 1100; vuela(encaja([...RT.T.flatMap(t => t.q), [sel.x, sel.y]])); } else { RT = null; const p = g.tw.map(k => D.find(d => d.id === k)).map(d => [d.x, d.y]); p.length ? vuela(encaja([...p, [ori.x, ori.y]], 1.5)) : general(); } pide(); return;
  }
  if (desde === 'mapa') pliega(true); if (sel === d && desde !== 'mapa') return; sel = d; foco = new Set([d.id]); vuelta = false; armar(d); dib = 0; dibT = 0; marca(d); if (desde !== 'carril') lleva(d, desde !== 'mapa');
  const pts = [[ori.x, ori.y], [d.x, d.y]]; if (RT) RT.T.forEach(t => t.q.forEach(q => pts.push(q))); dibMs = 700 + Math.min(700, (RT ? RT.L : 0) * 1.4); vuela(encaja(pts)); pide();
}
function general(ms) { const L = orden(), pts = L.map(d => [d.x, d.y]); pts.push([ori.x, ori.y]); if (sel && RT) return vuela(encaja([...RT.T.flatMap(t => t.q), [sel.x, sel.y]]), ms); vuela(encaja(pts, 1.5), ms); }
// al pasar las tarjetas se enciende enseguida la que queda primera; el mapa dibuja la ruta cuando la fila se para
const alFrente = () => { const m = carril.scrollLeft + 14; let b = null, bd = 1e9; for (const h of hijos) { const e = Math.abs(h.offsetLeft - m); if (e < bd) { bd = e; b = h; } } return b; };
let espera; carril.addEventListener('pointerdown', () => { mudo = 0; }); carril.addEventListener('scroll', () => { if (performance.now() < mudo) return; const b = alFrente(); if (b) for (const h of hijos) h.classList.toggle('on', h === b); clearTimeout(espera); espera = setTimeout(() => { if (performance.now() < mudo) return; const b = alFrente(); if (b) elige(de(b.dataset.id), 'carril'); }, 90); }, { passive: true });
carril.addEventListener('click', e => { const h = e.target.closest('.lug'); if (!h) return; const d = de(h.dataset.id); if (d.dulce) { if (dul !== d) elige(d); return fichaD(d); } if (sel !== d) return elige(d); ficha(d); });

// ---------- zonas
$('zonas').append(...ZONAS.map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.k = k; if (k === 'pas' || k === 'dulces') { const i = document.createElement('i'); i.style.backgroundImage = `url(img/g/${k === 'pas' ? 'xuixo' : 'merlets'}.jpg)`; b.prepend(i); } b.setAttribute('aria-pressed', k === zona); b.onclick = () => { pliega(false); if (zona === k) return; zona = k; Motor.ev('zona: ' + n); for (const h of $('zonas').children) h.setAttribute('aria-pressed', h.dataset.k === k); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calmado.matches ? 'auto' : 'smooth' }); llena(); }; return b; }));

// ---------- ficha
const cruz = '<svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7"/></svg>'; let volverA = null, pila = [], ignora = 0, hueco = false;
$('ficha').addEventListener('scroll', () => { const f = $('ficha'), g = f.querySelector('figure'); f.classList.toggle('baja', f.scrollTop > (g ? g.offsetHeight - 34 : 0)); }, { passive: true }); // ya no hay foto detrás de la hora
function abre(c) { volverA = document.activeElement; c.hidden = false; c.scrollTop = 0; c.classList.remove('abre'); void c.offsetWidth; c.classList.add('abre'); $('casa').inert = true; pila.push(c); if (hueco) hueco = false; else try { history.pushState({ capa: 1 }, ''); } catch { } c.tabIndex = -1; c.focus({ preventScroll: true }); }
// sigue = se abre otra ficha enseguida y aprovecha la misma entrada del historial
function cierra(por, sigue) { const c = pila.pop(); if (!c) return; c.hidden = true; $('casa').inert = pila.length > 0; volverA?.focus?.({ preventScroll: true }); if (sigue) hueco = true; else if (!por) try { ignora++; history.back(); } catch { ignora--; } }
addEventListener('popstate', () => { if (ignora) { ignora--; return; } if (pila.length) cierra(true); }); // el «atrás» del móvil cierra la ficha
addEventListener('keydown', e => e.key === 'Escape' && cierra());
const COL = { R1: '#6bb5ea', R2S: '#4fb05a', R2N: '#4fb05a', R4: '#f5b921', R3: '#e8483f', BUS3: '#e8483f', BUSV: '#e8483f', L1: '#e8483f' };
function pasos(d, r, alreves) { // cada parada lleva el color de la línea que sale de ella
  let L = []; for (let i = 0; i < r[3].length; i += 2) L.push([V.S[r[3][i]], r[3][i + 1]]); if (alreves) L = L.reverse().map(([s, m]) => [[s[1], s[0], s[2], s[3]], m]); const N = k => V.ST[k] || k;
  return '<ol class="ruta">' + L.map(([s, m]) => { const n = V.LN[s[2]][0], pie = s[3] === 'walk', bus = s[3] !== 'train' && s[3] !== 'metro'; return `<li class="${bus ? 'bus' : ''}" style="--k:${COL[s[2]] || '#b9b3c6'}"><b>${N(s[0])}</b><small>${pie ? 'A pie' : (s[3] === 'metro' ? 'Metro ' : bus ? '' : 'Tren ') + n}, ${dura(m)}</small></li>`; }).join('') + `<li style="--k:${COL[L.at(-1)[0][2]] || '#b9b3c6'}"><b>${N(L.at(-1)[0][1])}</b></li></ol>`;
}
function ficha(d, casa) {
  const r = ruta(d), T = tramos(d), f = $('ficha'); Motor.info(d.id).then(x => { if (r && x.pasos && !casa && mia()) detalla(f, x); }); const otro = GL.some(g => g.tw.includes(d.id) && g.a !== 'fava'); if (casa) T.reverse().forEach(t => [t.a, t.z] = [t.z, t.a]);
  f.innerHTML = `<button class="cerrar" type="button" aria-label="Volver al mapa">${cruz}</button><figure><img src="img/p/${d.id}.jpg" alt=""></figure><div class="cuerpo"><h2 id="fN"></h2><p class="dur"></p>${r ? `<div class="dos"><button class="enmapa pri" id="fIr" type="button">${casa ? 'Empezar la vuelta' : 'Empezar viaje'}</button><button class="enmapa" id="fMapa" type="button">Ver en el mapa</button><button class="enmapa" id="fEj" type="button">Ver un ejemplo</button></div>` : ''}${casa ? '' : `<p>${d.des}</p><p class="cur">${d.cur || ''}</p>` + [...eseDia(d).map(t => (MAN ? 'Mañana: ' : 'Hoy: ') + t), ...eseMes(d).map(t => 'Este mes: ' + t)].map(t => `<p class="ev">${t}</p>`).join('')}<div id="fAv"></div>${r ? '<section id="fTren" hidden></section>' : ''}${r ? `<h3>${casa ? 'La vuelta, paso a paso' : 'Cómo llegar'}</h3>` + pasos(d, r, casa) + '<section id="fPaga"></section>' : ''}${casa ? '' : '<section id="fClima" hidden></section>'}${!casa && otro ? '<h3>Dulces de aquí</h3><div class="reja pu dz"></div>' : ''}<section id="fMas"></section></div>`; Motor.ev('pueblo: ' + d.n);
  const q = s => f.querySelector(s); q('h2').textContent = casa ? `De ${d.n} a ${ori.n}` : d.n; q('.dur').textContent = r ? dura(r[0]) + ', ' + trans(r) : 'Sales desde aquí mismo';
  q('.dz')?.append(...GL.filter(g => g.tw.includes(d.id) && g.a !== 'fava').map(g => { const b = tarjetaD(g); b.children[2].textContent = g.t; b.onclick = () => { cierra(false, true); cambiaZona('dulces'); elige(g); fichaD(g); }; return b; }));
  q('.cerrar').onclick = () => cierra(); if (r) { q('#fMapa').onclick = () => { cierra(); if (sel !== d) { cambiaZona('todos'); elige(d); } dib = 0; dibT = 0; general(); }; q('#fIr').onclick = () => { cierra(false, true); Motor.ev('empezó un viaje a ' + d.n); Motor.empieza(d.id); }; q('#fEj').onclick = () => { cierra(); window.Viaje.muestra(d); }; paga(T); }
  abre(f); const id = f.dataset.v = d.id + (casa ? '-v' : '') + ori.id, mia = () => f.dataset.v === id && !f.hidden;
  if (!casa) Motor.info(d.id).then(x => mia() && mas(q('#fMas'), d, x));
  if (!casa) S.clima().then(c => { if (c && mia()) { q('#fClima').hidden = false; S.pintaClima(q('#fClima'), d.i, d.n); } });
  if (r) { trenes(T, casa, mia); S.avisos(T).then(A => { if (A.length && mia()) q('#fAv').innerHTML = `<details class="av"><summary>${A.length === 1 ? 'Aviso' : A.length + ' avisos'} de Rodalies en esta ruta</summary>${A.map(a => '<p>' + a[1].replace(/</g, '&lt;') + '</p>').join('')}</details>`; }); }
}
// lo que ya contaba la app de cada pueblo: paseo, fiestas, pastelerías, vuelta, dónde dormir y visitados
const fuera = (n, u, c = 'enlace') => u ? `<a class="${c}" href="${u.replace(/"/g, '&quot;')}" target="_blank" rel="noopener">${n}</a>` : '';
function mas(c, d, x) {
  const p = (t, v) => v ? `<h3>${t}</h3><p>${v}</p>` : '', v = x.vuelta;
  c.innerHTML = p('Paseo a pie', x.paseo) + p('Para probar', x.probar) + p('Mercados y fiestas', x.fiestas) + p('Combínalo con', x.combina)
    + (x.past.length ? `<h3>Pastelerías para visitar</h3><ul class="past">${x.past.map(([n, t, u]) => `<li><b>${n}</b><span>${t}</span>${fuera('Ver en Google Maps', u)}</li>`).join('')}</ul><p class="pie">Mira el horario antes de ir: muchas cierran por la tarde o algún día de la semana.</p>` : '')
    + (v && ruta(d) ? `<h3>${['La vuelta', 'Ojo con la vuelta', 'Planifica bien la vuelta'][v.w]}</h3><p>${v.t}</p><p class="enl">${v.l.map(([n, u]) => fuera(n, u)).join('')}</p>` : '')
    + (x.dormir ? `<h3>${x.noche ? 'Dónde dormir' : 'Si quieres quedarte a dormir'}</h3><p>${x.dormir.t}</p><p class="enl">${x.dormir.l.map(([n, u]) => fuera(n, u)).join('')}</p>` : '')
    + `<div class="dos">${fuera('Abrir en Google Maps', x.mapa, 'enmapa')}<button class="enmapa" id="fVis" type="button" aria-pressed="${x.visto}"></button></div>`;
  const b = c.querySelector('#fVis'); let si = x.visto, n = x.vistos; const pon = () => { b.textContent = si ? `Visitado, llevas ${n} de ${x.total}` : 'Marcar como visitado'; b.setAttribute('aria-pressed', si); }; pon();
  b.onclick = () => { n = Motor.visto(d.id); si = !si; pon(); if (si) Motor.ev('marcó el pueblo como visitado'); };
}
function paga(T) { const c = $('fPaga'), P = S.pagas(T); c.innerHTML = `<h3>Qué pagas</h3>${P.length ? `<ul class="paga">${P.map(p => `<li><span>${p.n}</span><b>${p.p}</b></li>`).join('')}</ul><p class="pie">Ida, por persona. Precios aproximados: compruébalos al comprar.</p>` : '<p>Nada: todo el viaje entra en lo que tienes.</p>'}<button class="enmapa" type="button">Mis abonos</button>`; c.querySelector('button').onclick = () => abonos(() => paga(T)); }
async function trenes(T, casa, mia) { // próximos trenes del primer tramo en tren, de ida y de vuelta
  const c = $('fTren'), V_ = [...T].reverse().map(t => ({ ...t, a: t.z, z: t.a })), P = [T, V_].map(L => L.find(t => t.k === 'train' && X.RK[t.a] && X.RK[t.z])); if (!P[0]) return; let lado = 0;
  const ver = async () => { const t = P[lado], R = await S.salidas(t.a, t.z); if (!mia()) return; c.hidden = false; const L = R ? R.L.slice(0, 3) : [];
    c.innerHTML = `<h3>Próximos trenes</h3>${casa ? '' : `<div class="lados" role="group" aria-label="Sentido">${['Ida', 'Vuelta'].map((n, i) => `<button type="button" aria-pressed="${i === lado}">${n}</button>`).join('')}</div>`}<p class="de">De ${V.ST[t.a]} a ${V.ST[t.z]}</p>${L.length ? `<ul class="tren">${L.map(S.filaTren).join('')}</ul>` : '<p>No encuentro trenes directos en las próximas horas.</p>'}${R ? S.pieTren(R) : ''}`;
    c.querySelectorAll('.lados button').forEach((b, i) => b.onclick = () => { if (lado !== i) { lado = i; ver(); } }); };
  await ver(); clearInterval(trenes.t); trenes.t = setInterval(() => { if (!mia()) return clearInterval(trenes.t); if (!document.hidden) ver(); }, 45e3);
}
function abonos(hecho) { // lo que tienes: cambia los precios y la lista «Con mi abono»
  const l = $('lista'), t = { ...S.ten }, F = [['rod', 'Abono de Rodalies', '20 € al mes. Trenes de Rodalies (R1, R2, R3, R4…) y buses que sustituyen a la R3.'], ['unico', 'Abono Único', '60 € cada 30 días. Suma los regionales de Renfe y los autobuses de concesión estatal. No incluye metro ni FGC.'], ['tm', 'T-usual, T-jove o T-casual', 'Para los tramos de metro en Barcelona.']];
  const pon = () => { const n = D.filter(d => ruta(d) && !S.pagas(tramos(d), t).length).length; l.querySelector('#aN').innerHTML = `Con esto tienes <strong>${n} pueblos</strong> sin pagar nada más, saliendo desde ${ori.n}.`; };
  const era = l.hidden ? null : [...l.childNodes]; l.innerHTML = `<div class="barra"><button class="cerrar" type="button" aria-label="Volver">${cruz}</button></div><div class="hola"><h2>¿Qué tienes?</h2><p id="aN"></p>${F.map(([k, n, x]) => `<button class="tengo" type="button" role="switch" data-k="${k}" aria-checked="${!!t[k]}"><span><b>${n}</b><small>${x}</small></span><i></i></button>`).join('')}<p class="pie">Precios comprobados en noviembre de 2026.</p></div>`; pon();
  l.querySelectorAll('.tengo').forEach(b => b.onclick = () => { const k = b.dataset.k; t[k] = !t[k]; b.setAttribute('aria-checked', t[k]); S.ten = { ...t }; pon(); if (zona === 'abono') llena(); hecho?.(); }); l.querySelector('.cerrar').onclick = () => cierra(); if (!era) abre(l);
}
function fichaD(g) {
  const f = $('ficha'), x = g.x, P = g.tw.map(k => D.find(d => d.id === k)), sec = (t, c) => c ? `<h3>${t}</h3><p>${c}</p>` : '';
  f.innerHTML = `<button class="cerrar" type="button" aria-label="Volver al mapa">${cruz}</button><figure class="cua"><img src="img/g/${g.a}.jpg" alt=""></figure><div class="cuerpo"><h2 id="fN"></h2>${g.p ? `<p class="dur">Se dice ${g.p}</p>` : ''}<p>${g.d}</p>${sec('Ingredientes', x.i)}${sec(x.i ? 'Cómo se hace' : 'Qué es', x.c)}${sec('Cuándo se come', x.w)}${sec('Consejo', x.t)}${sec('Dónde probarlo', g.w)}<div class="reja pu"></div><button class="enmapa" type="button">Ver en el mapa</button></div>`;
  f.querySelector('h2').textContent = g.n; f.querySelector('.pu').append(...P.map(d => { const b = tarjeta(d); b.onclick = () => { cierra(false, true); cambiaZona('todos'); elige(d); ficha(d); }; return b; }));
  f.querySelector('.cerrar').onclick = () => cierra(); f.querySelector('.enmapa').onclick = () => cierra(); abre(f);
}
const cambiaZona = k => { zona = k; for (const h of $('zonas').children) { h.setAttribute('aria-pressed', h.dataset.k === k); if (h.dataset.k === k) h.scrollIntoView({ inline: 'center', block: 'nearest' }); } llena(); };
$('volver').onclick = () => Motor.casa();

// ---------- buscar y cambiar la salida
const limpia = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const busca = o => { const t = limpia(o.n + ' ' + (V.AL[o.id] || '')); return t + ' ' + t.replace(/\bsant /g, 'san '); }; // el nombre y cómo se dice en castellano: Llavaneras, Gerona, San Pol…
function lista(tipo, primera) {
  const l = $('lista'), est = tipo === 'salida'; l.innerHTML = `<div class="barra"><button class="cerrar" type="button" aria-label="Volver al mapa">${cruz}</button><input type="search" autocomplete="off" placeholder="${est ? 'Buscar estación' : 'Buscar pueblo o dulce'}" aria-label="${est ? 'Buscar estación de salida' : 'Buscar pueblo'}"></div><div></div>`;
  if (primera) { l.querySelector('.barra').innerHTML = l.querySelector('input').outerHTML; const c = document.createElement('div'); c.className = 'hola'; c.innerHTML = '<h2>¿Desde dónde sales?</h2><p>Los tiempos y las rutas se calculan desde tu estación. Se queda guardada, y la cambias cuando quieras en «Desde».</p><button class="enmapa cerca" type="button">Usar mi ubicación</button>'; l.prepend(c); c.querySelector('button').onclick = () => $('gps').onclick(); }
  const inp = l.querySelector('input'), caja = l.lastChild, ver = () => { const q = limpia(inp.value.trim());
    if (est) { const A = O.filter(o => busca(o).includes(q)); caja.className = ''; caja.replaceChildren(...A.map(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'esta'; b.innerHTML = '<b></b>'; b.firstChild.textContent = o.n; if (o === ori) b.setAttribute('aria-current', 'true'); b.onclick = () => salida(o); return b; })); }
    else { const A = [...D].sort((a, b) => a.n.localeCompare(b.n, 'es')).filter(d => busca(d).includes(q)); const B = q ? GL.filter(g => limpia(g.n + ' ' + g.t + ' ' + donde(g)).includes(q)) : []; caja.className = 'reja'; caja.replaceChildren(...A.map(d => { const b = tarjeta(d); b.onclick = () => { cierra(); if (!orden().includes(d)) { zona = 'todos'; for (const h of $('zonas').children) h.setAttribute('aria-pressed', h.dataset.k === 'todos'); llena(); } elige(d); }; return b; }), ...B.map(g => { const b = tarjetaD(g); b.onclick = () => { cierra(false, true); cambiaZona('dulces'); elige(g); fichaD(g); }; return b; })); }
    if (!caja.children.length) { caja.className = 'nada'; caja.textContent = est ? 'No hay ninguna estación con ese nombre. Prueba con otra cercana.' : 'No hay ningún pueblo ni dulce con ese nombre. Prueba con menos letras.'; } };
  if (est && !primera) { const c = document.createElement('div'); c.className = 'dos ajustes'; for (const [n, f] of [['Mis abonos', () => abonos()], ['Dónde duermes', () => duermes()], ['Ayuda y fuentes', () => ayuda()]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'enmapa'; b.textContent = n; b.onclick = () => { cierra(false, true); f(); }; c.append(b); } l.querySelector('.barra').after(c); const b = Lengua.fila(); c.after(b); b.after(vozAvisos()); }
  inp.oninput = ver; ver(); const x = l.querySelector('.cerrar'); if (x) x.onclick = () => cierra(); abre(l);
}
// «Voz de los avisos»: elegir la voz del idioma activo y oírla sin empezar un viaje
function vozAvisos() {
  const c = document.createElement('div'); c.className = 'vozA'; c.innerHTML = '<label for="vozS">Voz de los avisos</label><div><select id="vozS"></select><button class="enmapa" type="button">Probar voz</button></div><p class="pie" hidden></p>';
  const s = c.querySelector('select'), p = c.querySelector('p'), prueba = () => Motor.di('Próxima parada: Arenys de Mar');
  const ver = async () => { const r = await Motor.voces(), op = (v, n) => { const o = document.createElement('option'); o.value = v; o.textContent = n; return o; };
    const es = Idioma.id === 'es'; s.replaceChildren(op('', es ? 'La de la app' : 'La del teléfono'), ...r.L.map(x => op(x.v, Idioma.t(`Voz ${x.k}`) + (x.p ? ` (${x.p})` : '')))); s.value = r.cur; s.disabled = r.L.length < (es ? 1 : 2);
    p.hidden = es || (r.hay && !r.sin); p.textContent = r.sin ? 'Tu teléfono no tiene voz en catalán, así que los avisos se dicen en castellano. Puedes instalarla en los ajustes del teléfono, en «Texto a voz».' : 'Este teléfono no tiene ninguna voz instalada. Puedes instalarla en sus ajustes, en «Texto a voz».'; };
  s.onchange = () => Motor.vozPon(s.value).then(prueba); c.querySelector('button').onclick = prueba;
  const cambia = () => { if (c.isConnected) ver(); else removeEventListener('idioma', cambia); }; setTimeout(() => addEventListener('idioma', cambia)); ver(); return c;
}
const hoja = h => { const l = $('lista'), abierta = pila.includes(l); l.innerHTML = `<div class="barra"><button class="cerrar" type="button" aria-label="Volver">${cruz}</button></div><div class="hola">${h}</div>`; l.querySelector('.cerrar').onclick = () => cierra(); if (!abierta) abre(l); return l; };
const TIPOS = [['casa', 'Casa'], ['hotel', 'Hotel'], ['apto', 'Apartamento'], ['camping', 'Camping'], ['otro', 'Otro']];
async function duermes() { // a dónde te lleva «Volver a casa»
  const a = await Motor.alojado(), en = (O.find(o => o.id === a.home) || {}).n || V.ST[a.home] || 'Badalona';
  const l = hoja(`<h2>¿Dónde duermes?</h2><p>«${a.n}» te lleva allí con trenes en vivo, desde donde estés. Ahora: junto a <strong>${en}</strong>${a.pt ? ', en el punto que marcaste' : ''}.</p><div class="tipos" role="group" aria-label="Tipo de alojamiento">${TIPOS.map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === a.al}">${n}</button>`).join('')}</div><button class="enmapa cerca" type="button">Estoy ahí ahora</button><h3>O elige su estación</h3><input type="search" autocomplete="off" placeholder="Buscar estación" aria-label="Buscar la estación de tu alojamiento"><div class="ests"></div>`);
  l.querySelectorAll('.tipos button').forEach(b => b.onclick = async () => { await Motor.duermo({ al: b.dataset.k }); casaN(); duermes(); });
  l.querySelector('.cerca').onclick = e => { const b = e.currentTarget; b.textContent = 'Buscando dónde estás…'; navigator.geolocation?.getCurrentPosition(async p => { await Motor.duermo({ pt: [p.coords.latitude, p.coords.longitude] }); avisa('Guardado: te llevaré hasta aquí'); duermes(); }, () => { b.textContent = 'No tengo tu ubicación. Elige la estación'; }, { enableHighAccuracy: true, timeout: 10000 }); };
  const i = l.querySelector('input'), c = l.querySelector('.ests'), ver = () => { const q = limpia(i.value.trim()); c.replaceChildren(...O.filter(o => busca(o).includes(q)).map(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'esta'; b.innerHTML = '<b></b>'; b.firstChild.textContent = o.n; if (o.id === a.home) b.setAttribute('aria-current', 'true'); b.onclick = async () => { await Motor.duermo({ home: o.id }); avisa(`Guardado: junto a ${o.n}`); cierra(); }; return b; })); }; i.oninput = ver; ver();
}
const casaN = () => Motor.alojado().then(a => { $('volver').textContent = a.n; });
function ayuda() {
  const no = lee('vc-nostats') === '1', l = hoja(`<h2>Ayuda</h2>${/\(/.test(window.VCV) ? `<p class="pie">Versión ${window.VCV}</p>` : ''}
<h3>Cómo funciona</h3><p>Toca una foto o un pueblo del mapa y verás la ruta desde tu estación. Tócalo otra vez para abrir su ficha: trenes, precio, tiempo y qué hacer.</p><p>«Empezar viaje» te guía con el GPS: qué tren coger, en qué andén, cuándo bajar y cuándo volver. Sigue avisando con la pantalla bloqueada.</p><p>Si cambias de idea durante el viaje, usa «Algo cambió»: puedes bajarte en otra parada, cambiar de tren o volver.</p><p>Los tiempos son aproximados. Mira siempre la hora de vuelta antes de salir. La R3 tiene un tramo cortado antes de La Garriga por obras, previstas hasta enero de 2027; ese tramo se hace en bus de Renfe.</p>
<h3>Fuentes oficiales</h3><p>Los horarios, avisos y tarifas de tren vienen de estas webs. Consúltalas antes de viajar.</p><p class="enl">${fuera('Rodalies de Catalunya', 'https://rodalies.gencat.cat')}${fuera('Renfe', 'https://www.renfe.com')}${fuera('FGC', 'https://www.fgc.cat')}${fuera('ATM, tarifas', 'https://www.atm.cat')}</p>
<h3>App independiente</h3><p>Esta app no representa a ninguna entidad pública ni está asociada a la Generalitat de Catalunya, Renfe, Rodalies, FGC ni ATM.</p>
<h3>Tu opinión</h3><p>¿Algo falla o falta un pueblo? Cuéntalo en un minuto.</p><button class="enmapa" id="yOp" type="button">Dar mi opinión</button>
<h3>¿Quieres contactar conmigo?</h3><p>Desarrollado por Javier Ovalle, Lápiz Eléctrico.</p><a class="enmapa" id="yCo" href="mailto:viajesdisenadosamano@gmail.com?subject=Viajes%20por%20Catalunya">Escribir un correo</a><p class="pie" id="yCd" translate="no">viajesdisenadosamano@gmail.com</p>
<h3>Privacidad</h3><button class="tengo" id="yEs" type="button" role="switch" aria-checked="${!no}"><span><b>Estadísticas anónimas</b><small>Qué pantallas y botones se usan. Sin nombre, sin cuenta y sin tu ubicación exacta.</small></span><i></i></button>
<p class="enl">${fuera('Política de privacidad', 'https://viajes-disenados-a-mano.pages.dev/privacidad-viajes-por-catalunya/' + (Idioma.id === 'es' ? '' : Idioma.id + '/'))}</p>
<h3>Créditos</h3><p>Tiempo: ${fuera('Open-Meteo.com', 'https://open-meteo.com/')} (CC BY 4.0). Mapa de calles: ${fuera('OpenFreeMap', 'https://openfreemap.org/')}, ${fuera('© OpenMapTiles', 'https://openmaptiles.org/')} y ${fuera('© colaboradores de OpenStreetMap', 'https://www.openstreetmap.org/copyright')}. Rutas a pie: ${fuera('FOSSGIS', 'https://routing.openstreetmap.de/about.html')}. Icono de la casa: Lucide (ISC). Banderas: Circle Flags (MIT). Letra del título: Raleway (OFL). Voz grabada: hecha con inteligencia artificial (Muse). Foto de la Colònia Güell: ${fuera('Kent Wang', 'https://commons.wikimedia.org/wiki/File:Interior_of_Cripta_de_la_Col%C3%B2nia_G%C3%BCell_07.jpg')} (CC BY 4.0), retocada.</p><p class="pie">Viajes por Catalunya, una app de Lápiz Eléctrico. Precios comprobados en noviembre de 2026.</p>`);
  l.querySelector('#yOp').onclick = () => { cierra(false, true); Motor.opina(); }; l.querySelector('#yEs').onclick = e => { const b = e.currentTarget, si = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', si); try { si ? localStorage.removeItem('vc-nostats') : localStorage.setItem('vc-nostats', '1'); } catch { } };
}
function salida(o) { ori = o; sinOri = false; if (pila.includes($('lista'))) cierra(); S.guarda('vc-orig', o.id); Luz.sitio(o.la, o.lo); Motor.salida(o.id); $('desdeN').textContent = o.n; llena(true); if (sel) { dib = 0; dibT = 0; } if (traer) setTimeout(lleva1, 350); }
$('desde').onclick = () => lista('salida'); $('lupa').onclick = () => lista('pueblo');
let tA; function avisa(t) { const a = $('aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(tA); tA = setTimeout(() => a.classList.remove('si'), 3200); }
$('gps').onclick = () => { const no = () => { $('gps').classList.remove('on'); avisa('No se pudo leer tu ubicación. Elige la estación en la lista.'); }; if (!navigator.geolocation) return no(); $('gps').classList.add('on');
  navigator.geolocation.getCurrentPosition(p => { const { latitude: a, longitude: b } = p.coords, h = o => Math.hypot(o.la - a, (o.lo - b) * Math.cos(a * Math.PI / 180)) * 111.2, o = O.reduce((m, o) => h(o) < h(m) ? o : m); $('gps').classList.remove('on'); salida(o); const k = h(o); avisa(`Tu estación más cercana: ${o.n}, a ${k < 1 ? Math.round(k * 100) * 10 + ' m' : k.toFixed(1).replace('.', ',') + ' km'}`); }, no, { enableHighAccuracy: true, timeout: 9000 }); };

// ---------- mover el mapa con los dedos
const ded = new Map(); let mov = 0, pin = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ded.set(e.pointerId, [e.offsetX, e.offsetY]); vuelo = null; if (ded.size === 1) mov = 0; pin = null; });
cv.addEventListener('pointermove', e => { const a = ded.get(e.pointerId); if (!a) return; const n = [e.offsetX, e.offsetY];
  if (ded.size === 1) { mov += Math.hypot(n[0] - a[0], n[1] - a[1]); if (mov > 6) { cam.x -= (n[0] - a[0]) / cam.k; cam.y -= (n[1] - a[1]) / cam.k; } ded.set(e.pointerId, n); }
  else { mov = 99; ded.set(e.pointerId, n); const [p, q] = [...ded.values()], c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pin) { cam.x -= (c[0] - pin.c[0]) / cam.k; cam.y -= (c[1] - pin.c[1]) / cam.k; acerca(l / pin.l, c); } pin = { c, l }; } lim(); pide(); });
const suelta = e => { if (!ded.delete(e.pointerId)) return; pin = null; if (!ded.size && mov > 6) vuelve(); if (e.type === 'pointerup' && mov <= 6 && !ded.size) { let b = null, bd = 30; for (const [x, y, d] of marcas) { const h = Math.hypot(x - e.offsetX, y - e.offsetY); if (h < bd) { bd = h; b = d; } } if (window.Viaje?.vivo) return; if (b) { if (zona === 'dulces') { if (foco.has(b.id)) fichaD(dul); else elige(b, 'mapa'); } else if (b === sel) ficha(b); else elige(b, 'mapa'); } else if (foco.size || dul) elige(null); else pliega(true); } };
cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
cv.addEventListener('wheel', e => { e.preventDefault(); vuelo = null; acerca(Math.exp(-e.deltaY * .0015), [e.offsetX, e.offsetY]); { const t = tope(); cam.x = t.x; cam.y = t.y; } pide(); }, { passive: false });
const CB = (() => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const r of V.cat) for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a, b, c, d]; })();
const kmin = () => encaja(D.map(d => [d.x, d.y]), 1.5).k * .94;
function acerca(f, [x, y]) { const k = Math.max(kmin(), Math.min(9, cam.k * f)), a = (x - W / 2) / cam.k + cam.x, b = (y - H / 2) / cam.k + cam.y; cam.x = a - (x - W / 2) / k; cam.y = b - (y - H / 2) / k; cam.k = k; }
// tope: Catalunya no se puede sacar de la pantalla; al tirar de más cede un poco y vuelve sola
function tope() { const k = cam.k, F = [0, 110, W, H - arribaDe], m = 46, eje = (c, o, c0, c1, f0, f1) => { const s = (c1 - c0) * k, p = (c0 - c) * k + o, u = f0 + m, v = f1 - m - s; return c0 - (Math.max(Math.min(u, v), Math.min(Math.max(u, v), p)) - o) / k; }; return { k, x: eje(cam.x, W / 2, CB[0], CB[2], F[0], F[2]), y: eje(cam.y, H / 2, CB[1], CB[3], F[1], F[3]) }; }
function lim() { const t = tope(), g = (v, w) => { const d = (v - w) * cam.k; return w + Math.sign(d) * 60 * (1 - Math.exp(-Math.abs(d) / 60)) / cam.k; }; cam.x = g(cam.x, t.x); cam.y = g(cam.y, t.y); }
function vuelve() { const t = tope(); if (Math.hypot(t.x - cam.x, t.y - cam.y) * cam.k > .5) vuela(t, 320); }

// ---------- bajar las fotos: el mapa queda entero y el pueblo elegido, en una tira
function pliega(si, calla) {
  if (todo.classList.contains('plegado') === si) return; mudo = performance.now() + 900; todo.classList.toggle('plegado', si); const a = $('asa'); a.setAttribute('aria-expanded', !si); a.setAttribute('aria-label', si ? 'Subir las fotos de los pueblos' : 'Bajar las fotos para ver el mapa');
  mide(); const d = dul || sel; if (d) lleva(d, false); else if (!si) carril.scrollLeft = 0; if (!calla) general(520);
}
$('asa').onclick = () => { if (!tiro) pliega(!todo.classList.contains('plegado')); }; $('deja').onclick = () => elige(null);
let tiro = null; { const A = $('abajo'); let y0 = null, x0 = 0;
  A.addEventListener('pointerdown', e => { y0 = e.clientY; x0 = e.clientX; tiro = null; });
  addEventListener('pointermove', e => { if (y0 === null) return; const y = e.clientY - y0, x = Math.abs(e.clientX - x0); if (Math.abs(y) > 26 && Math.abs(y) > x * 1.3) { y0 = null; tiro = true; pliega(y > 0); } });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { y0 = null; setTimeout(() => tiro = null, 60); });
  A.addEventListener('click', e => { if (tiro) { e.stopPropagation(); e.preventDefault(); } }, true); }
// ---------- las indicaciones de cada tramo y el plan B
function detalla(f, x) {
  const L = [...f.querySelectorAll('.ruta li')]; x.pasos.forEach((p, i) => { const s = L[i]?.querySelector('small'); if (!s) return; s.insertAdjacentHTML('afterend', `<span class="ind">${p.t}</span><span class="pg${p.in ? ' in' : ''}">${p.pg}</span>`); });
  if (x.planb) f.querySelector('.ruta')?.insertAdjacentHTML('afterend', `<details class="av"><summary>Plan B si falla la R1</summary><p>${x.planb}</p></details>`);
}
// ---------- el tren recorre la ruta elegida (va aparte: no obliga a repintar el mapa)
{ const t = $('trenito'); let t0 = 0, de_ = null; const anda = ts => { requestAnimationFrame(anda); const ve = sel && RT && RT.L && dib >= 1 && !calmado.matches && !window.Viaje?.vivo && !pila.length && !Motor.modo && todo.classList.contains('lista') && marV > .9; if (t.hidden === !!ve) t.hidden = !ve; if (!ve) { t0 = 0; return; } if (de_ !== RT) { de_ = RT; t0 = 0; } t0 ||= ts;
    const du = Math.min(6500, 2400 + RT.L * 7), u = Math.min(1, ((ts - t0) % (du + 1100)) / du), l = RT.L * (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2); let p = null; for (const { q } of RT.T) { for (let i = 1; i < q.length; i++) if (q[i][2] >= l) { const a = q[i - 1], b = q[i], k = Math.max(0, Math.min(1, (l - a[2]) / (b[2] - a[2] || 1))); p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; break; } if (p) break; } p ||= RT.T.at(-1).q.at(-1); const [x, y] = P2(...p); t.style.transform = `translate(${x}px,${y}px)`; }; requestAnimationFrame(anda); }
$('calles').onclick = () => Motor.calles(sel && ruta(sel) ? sel.id : null);

function mide() { arribaDe = $('abajo').offsetHeight - 20; todo.style.setProperty('--ab', arribaDe + 'px'); }
new ResizeObserver(() => { const w = todo.clientWidth, h = todo.clientHeight; if (w === W && h === H) return; W = w; H = h; todo.style.setProperty('--cw', Math.min(290, Math.round(W * .65)) + 'px'); dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; mide(); if (todo.classList.contains('lista')) general(1); pide(); }).observe(todo);
document.fonts?.ready.then(() => { mide(); pide(); });

S.clima().then(() => { if (zona === 'sol') llena(); });
window.Mapa = { toma() { const h = hueco; hueco = false; return h; }, D, O, V, X, S, C, cam, tramos, dura, vuela, pide, avisa, ficha, elige, general, guarda, lee, pila, get ori() { return ori; }, set ori(o) { salida(o); }, get W() { return W; }, get H() { return H; }, set alto(v) { arribaDe = v; }, mide, encaja, calmado };
// ---------- lo que usa la portada
// el pueblo del día, para el mensaje del avión: se llega en menos de dos horas, da tiempo a ir y volver y hace buen tiempo. Cambia cada día; desde las 17 h, el de mañana
function delDia() {
  let L = D.filter(d => { const r = ruta(d); return r && r[0] >= 15 && r[0] <= 120 && d.n.length <= (MAN ? 11 : 13) && plan(d); }); if (L.some(d => d.z !== 'c')) L = L.filter(d => d.z !== 'c'); if (!L.length) return null; const n = d => { const x = diaT(d); return x ? S.nota(x) : 0; }, m = Math.max(...L.map(n)); L = L.filter(d => n(d) >= m - 10);
  return { d: L[Math.floor((DIA - DIA.getTimezoneOffset() * 6e4) / 864e5) * 7 % L.length], man: MAN };
}
let traer = null; const lleva1 = () => { const d = traer; if (!d || sinOri || Motor.viaje) return; traer = null; cambiaZona('todos'); elige(d); ficha(d); };
let tm = []; window.Casa = {
  delDia, trasEntrar(d) { traer = d; },
  get quieta() { return marV === 1 && todo.classList.contains('mapa'); },
  prepara() { if (!hijos.length) { $('desdeN').textContent = ori.n; llena(); } tierra = 0; marV = 0; elige(null); vuelo = null; const L = O.find(o => o.id === 'badalona'); cam.k = 6; cam.x = L.x + 26; cam.y = L.y + 34; },
  entra() { tm.forEach(clearTimeout); todo.classList.add('mapa'); casaN(); if (Motor.viaje) setTimeout(() => Motor.viaje && Motor.muestra(), 900); else { Motor.pastilla(); if (Motor.pendiente()) setTimeout(Motor.pregunta, 1300); } $('casa').inert = false; pliega(false, true); mide(); general(1700); tm = [setTimeout(() => { todo.classList.add('lista'); mide(); lleva1(); }, 900), ...(sinOri ? [setTimeout(() => sinOri && !pila.length && lista('salida', true), 2300)] : [])]; },
  sale() { traer = null; tm.forEach(clearTimeout); window.Viaje?.para(true); $('aviso').classList.remove('si'); while (pila.length) cierra(true); todo.classList.remove('mapa', 'lista'); $('casa').inert = true; }
};
})();
