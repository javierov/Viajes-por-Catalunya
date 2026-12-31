// Clima, trenes en vivo y abonos. En la app pregunta por internet; en esta página de prueba, que no tiene salida, usa lo guardado de los mismos servicios.
window.Serv = (() => {
const V = window.VC, X = window.VX, G = X.G, lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const dos = n => String(n).padStart(2, '0'), fecha = d => d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()), min = h => { const [a, b] = h.split(':'); return a * 60 + +b; }, hora = m => Math.floor(m / 60) % 24 + ':' + dos(m % 60);
const trae = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw 0; return r.json(); };

// ---------- clima (Open-Meteo): por pueblo, 7 días de [código, máx, mín, % lluvia, mm, viento, nieve]
let cl = null, clP = null, avisa = [];
function clima() {
  if (cl) return Promise.resolve(cl); const c = lee('vc-n-clima'); if (c && Date.now() - c.t < 36e5 && c.r.length === X.LL.length) return Promise.resolve(cl = c);
  return clP ||= trae(`https://api.open-meteo.com/v1/forecast?latitude=${X.LL.map(p => p[0]).join()}&longitude=${X.LL.map(p => p[1]).join()}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,snowfall_sum&timezone=Europe%2FMadrid&forecast_days=7&wind_speed_unit=kmh`)
    .then(j => { cl = { t: Date.now(), vivo: 1, d: j[0].daily.time, r: j.map(x => { const d = x.daily; return d.time.flatMap((_, i) => [d.weather_code[i], Math.round(d.temperature_2m_max[i]), Math.round(d.temperature_2m_min[i]), d.precipitation_probability_max[i] || 0, d.precipitation_sum[i] || 0, Math.round(d.wind_speed_10m_max[i] || 0), d.snowfall_sum[i] || 0]); }) }; guarda('vc-n-clima', cl); return cl; })
    .catch(() => { const h = fecha(new Date()); return cl = G.w.d.at(-1) >= h ? { ...G.w } : null; }).finally(() => { clP = null; avisa.forEach(f => f()); avisa = []; });
}
const CIELO = c => c === 0 ? 'despejado' : c === 1 ? 'casi despejado' : c === 2 ? 'nubes y claros' : c === 3 ? 'nublado' : c < 50 ? 'niebla' : c < 58 ? 'llovizna' : c < 68 ? 'lluvia' : c < 78 ? 'nieve' : c < 83 ? 'chubascos' : c < 87 ? 'nevadas' : 'tormenta';
const dia = (i, j) => { const r = cl.r[i], o = j * 7; return { f: cl.d[j], c: r[o], mx: r[o + 1], mn: r[o + 2], p: r[o + 3], mm: r[o + 4], w: r[o + 5], sn: r[o + 6] }; };
const nota = x => 100 - x.p * .6 - Math.min(x.mm, 10) * 4 - Math.min(x.sn, 10) * 3 - Math.max(0, x.w - 20) * .8 - Math.abs(x.mx - 17) * 1.5 - (x.mn < 0 ? 10 : 0) - (x.c === 3 ? 4 : x.c > 44 && x.c < 50 ? 16 : 0);
const cual = f => cl ? cl.d.indexOf(f) : -1;
const deLluvia = x => x.p < 20 && x.mm < 1 ? 'sin lluvia' : `lluvia ${x.p} %`;
const lleva = x => { const o = [x.mn <= 0 ? 'guantes y gorro' : x.mx <= 16 || x.mn <= 5 ? 'abrigo' : x.mx <= 21 ? 'una capa de más' : 'ropa ligera']; if (x.sn >= .5) o.push('calzado con agarre'); if (x.p >= 40 || x.mm >= 1) o.push('paraguas'); if (x.w >= 30) o.push('cortaviento'); if (x.c < 2 && x.mx >= 12) o.push('gafas de sol'); return 'Lleva ' + Idioma.lista(o) + '.'; };
const sem = (f, l) => { const d = new Date(f + 'T12:00'); return f === fecha(new Date()) ? 'hoy' : d.toLocaleDateString(Idioma.loc, l ? { weekday: 'long', day: 'numeric' } : { weekday: 'short' }).replace('.', ''); };
const May = s => s[0].toUpperCase() + s.slice(1);

function pintaClima(caja, i, nombre) { // tira de 7 días: la barra va de la mínima a la máxima, en la misma escala
  const ini = Math.max(0, cl.d.findIndex(f => f >= fecha(new Date()))), L = []; for (let j = ini; j < cl.d.length; j++) L.push(dia(i, j));
  const a = Math.min(...L.map(x => x.mn)), b = Math.max(...L.map(x => x.mx)), tarde = new Date().getHours() >= 15 && L.length > 1, mejor = L.slice(tarde ? 1 : 0).reduce((m, x) => nota(x) > nota(m) ? x : m); let sel = mejor;
  const ver = () => { caja.innerHTML = `<h3>El tiempo</h3><p>${nota(mejor) < 35 ? 'Semana complicada. El menos malo es' : 'El mejor día para ir:'} <strong>${sem(mejor.f, 1)}</strong>.</p><div class="sem">${L.map((x, j) => `<button type="button" data-j="${j}" aria-pressed="${x === sel}" aria-label="${sem(x.f, 1)}: ${CIELO(x.c)}, de ${x.mn} a ${x.mx} grados, ${deLluvia(x)}"><span>${sem(x.f)}</span><i style="--a:${((b - x.mx) / (b - a || 1)).toFixed(3)};--b:${((x.mn - a) / (b - a || 1)).toFixed(3)}"><em>${x.mx}°</em><u class="${x.p >= 40 || x.mm >= 1 ? 'll' : x.c < 2 ? 'so' : ''}"></u><em>${x.mn}°</em></i></button>`).join('')}</div><p><strong>${May(sem(sel.f, 1))}:</strong> ${CIELO(sel.c)}, ${deLluvia(sel)}, viento hasta ${sel.w} km/h. ${lleva(sel)}</p><p class="pie">Previsión de Open-Meteo.com (CC BY 4.0)${cl.vivo ? '' : ', guardada el ' + new Date(cl.t).toLocaleString(Idioma.loc, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}.</p>`;
    for (const q of caja.querySelectorAll('.sem button')) q.onclick = () => { sel = L[+q.dataset.j]; ver(); caja.querySelector(`[data-j="${q.dataset.j}"]`).focus({ preventScroll: true }); }; };
  ver();
}

// ---------- trenes (servicio propio «rodalies-en-vivo»)
const RP = 'https://rodalies-en-vivo.viajesdisenadosamano.workers.dev/', mem = {}; let sinRed = false;
async function pideT(q, ttl = 45e3) { const c = mem[q]; if (c && Date.now() - c.t < ttl) return c.j; if (sinRed) return null; try { const j = await trae(RP + q); if (j.error) throw 0; mem[q] = { t: Date.now(), j }; return j; } catch { if (!Object.keys(mem).length) sinRed = true; return c?.j || null; } }
async function salidas(a, z) { // próximos trenes directos de a hasta z
  const o = X.RK[a], d = X.RK[z]; if (!o || !d) return null; const j = await pideT('?a=dep&s=' + o), ah = new Date().getHours() * 60 + new Date().getMinutes();
  if (j?.trenes) { const L = j.trenes.map(t => { const io = t.p.findIndex(s => s[0] === o), id = t.p.findIndex(s => s[0] === d); if (io < 0 || id <= io) return; const q = t.r || 0, h0 = hora((min(t.h) - q + 1440) % 1440); /* 1.2.2: Renfe ya suma el retraso a las horas; h0 es la del horario */ let r = q, m = min(h0); if (m < ah - 720) m += 1440; const dep = min(t.p[0][2] || t.p[0][1]) - q; if (ah < dep && dep - ah < 720) r = 0; /* aún no ha salido de su origen: ese retraso es del tren anterior */ return m + r < ah - 1 ? null : { h: h0, m, r, a: t.a, l: t.l, dst: t.dst, x: t.x, ll: hora((min(t.p[id][1]) - q + 1440) % 1440) }; }).filter(Boolean).sort((p, q) => p.m - q.m); return { vivo: 1, L }; }
  const L = G.T.map(([l, dst, r, x, p, an]) => { const io = p.indexOf(o), id = p.indexOf(d); if (io < 0 || id <= io) return; return { h: p[io + 1], m: min(p[io + 1]), r, a: an[o], l, dst, x, ll: p[id + 1] }; }).filter(Boolean).sort((p, q) => p.m - q.m); return { t: G.t, L };
}
async function ultimo(a, z) { const o = X.RK[a], d = X.RK[z]; if (!o || !d) return null; const j = await pideT(`?a=tt&o=${o}&d=${d}&f=${fecha(new Date())}&h=19`, 6e5); return j?.viajes?.length ? j.viajes.map(v => v.s).sort((p, q) => min(p) - min(q)).at(-1) : null; }
async function avisos(tr) { // solo los que afectan a los tramos de este viaje
  const j = await pideT('?a=av', 6e5), A = j?.avisos ? j.avisos.map(a => [a.f, a.t, a.l]) : G.av; return A.filter(a => tr.some(t => { const c = X.LS[X.L[t.s]].split(' ').filter(Boolean); return c.length && c.every(x => a[2].includes(x)); }));
}
const filaTren = t => `<li class="${t.x ? 'no' : ''}"><b>${t.r && !t.x ? hora(min(t.h) + t.r) : t.h}</b><div><span>${t.l} ${Idioma.t('a')} ${t.dst}${t.a ? `, ${Idioma.t('andén')} ${t.a}` : ''}</span><small>${t.x ? 'Suprimido' : (t.r ? `<strong>${t.r} min tarde</strong> (era a las ${t.h}). ` : 'Puntual. ') + `Llega a las ${hora(min(t.ll) + (t.r || 0))}`}</small></div></li>`;
const pieTren = q => `<p class="pie">${q.vivo ? 'En vivo.' : `Trenes reales guardados el ${new Date(q.t).toLocaleString(Idioma.loc, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}. En la app son en vivo.`}</p>`;

// ---------- abonos y billetes
let ten = lee('vc-tengo', { rod: true, unico: false, tm: true });
const RODA = new Set(['R1', 'R2N', 'R2S', 'R3', 'R4', 'R7', 'R8', 'BUS3', 'BUSV']), REGI = new Set(['REG', 'R11', 'R13', 'R14', 'R15', 'R16', 'R17', 'REGT']), ZP = [0, 2.9, 3.35, 4.55, 5.5, 6.6, 8.25], eur = x => x.toFixed(2).replace('.', ',') + ' €';
const precio = (l, a, z) => X.PR[l + '|' + a + '|' + z] || X.PR[l + '|' + z + '|' + a] || '';
function pagas(T, t = ten) { // T: tramos {ln,k,a,z}
  const o = []; let g = null; for (const q of T) { if (q.k === 'walk') continue; const tr = V.ST[q.a] + ' – ' + V.ST[q.z];
    if (RODA.has(q.ln)) { if (t.rod || t.unico) continue; const z = Math.max(X.ZN[q.a] || 9, X.ZN[q.z] || 9); if (g) { g.z = Math.max(g.z, z); g.fin = q.z; } else o.push(g = { z, ini: q.a, fin: q.z }); continue; }
    g = null; if (q.k === 'metro') { if (!t.tm) o.push({ n: 'Metro, ' + tr, p: '2,90 €' }); continue; } if (q.ln === 'FGS') { if (!t.tm) o.push({ n: 'FGC, ' + tr, p: '2,90 €' }); continue; } /* FGC del área metropolitana: como el metro */ if (q.ln === 'BUSCOR' && t.tm) continue; /* bus metropolitano: entra en la T-usual */ if (REGI.has(q.ln) && t.unico) continue; o.push({ n: V.LN[q.ln][0] + ', ' + tr, p: precio(q.ln, q.a, q.z) || 'según trayecto' }); }
  return o.map(q => q.z ? { n: `Rodalies, ${V.ST[q.ini]} – ${V.ST[q.fin]}`, p: q.z <= 6 ? eur(ZP[q.z]) : 'según trayecto' } : q);
}
const entra = T => !pagas(T).length;
return { lee, guarda, min, hora, fecha, clima, get cl() { return cl; }, cual, dia, nota, CIELO, deLluvia, pintaClima, salidas, ultimo, avisos, filaTren, pieTren, pagas, entra, get ten() { return ten; }, set ten(v) { ten = v; guarda('vc-tengo', v); Motor.tengo(v); } };
})();
