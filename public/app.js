import { DECIMOS, SORTEO } from './decimos.js';
import { calcular } from './premios.js';
import { claveFoto } from './clave.js';
import FOTOS from './fotos.js';
import HISTORIAL from './historial.js';
import { clasificar } from './fama.js';

const $ = (id) => document.getElementById(id);
const prueba = new URLSearchParams(location.search).has('prueba');
const euros = (n) => `${n.toLocaleString('es-ES', { useGrouping: 'always', maximumFractionDigits: 2 })}\u00a0€`;
const inicio = new Date(SORTEO.inicio), fin = new Date(SORTEO.fin);
const jugados = DECIMOS.filter((d) => d.numero);
let datos = null, fallo = false, soloPremiados = false;

/* ---------- Fuentes ---------- */
const json = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), cache: 'no-cache' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
};

// Respaldo si /api no responde: JSON público de github.com/pclemente/NumerosLoteriaNavidad.
// Conserva el sorteo anterior hasta que empieza el nuevo, así que hay que mirar el año.
async function respaldo() {
  const base = 'https://api-loteria.pabloclementeperez.com/output/LoteriaNavidad';
  const estado = await json(`${base}CurrentStatus.json`);
  if (estado.year !== SORTEO.anio) throw new Error('Respaldo de otro año');
  const nada = { mayores: Array(13).fill(null), lista: {}, sinLista: [], empezado: false, actualizado: Date.now() };
  if (!estado.status) return nada;
  const [res, lista] = await Promise.all([json(`${base}Resumen.json`), json(`${base}.json`)]);
  if (Number(res.year) !== SORTEO.anio || Number(lista.year) !== SORTEO.anio) throw new Error('Respaldo de otro año');
  return {
    ...nada, empezado: true,
    mayores: nada.mayores.map((_, i) => {
      const n = Number(res[`numero${i + 1}`] ?? -1);
      return n >= 0 ? String(n).padStart(5, '0') : null;
    }),
    lista: Object.fromEntries(jugados.map((d) => [d.numero, Number(lista[Number(d.numero)] ?? 0) / 10])),
    actualizado: res.timestamp ? res.timestamp * 1000 : Date.now(),
  };
}

async function cargar() {
  $('actualizar').disabled = true;
  $('bombo').classList.add('girando');
  try {
    datos = prueba ? await json('2025.json') : await json('api/resultados').catch(respaldo);
    fallo = false;
  } catch (e) {
    console.error(e);
    fallo = true;
  }
  $('actualizar').disabled = false;
  $('bombo').classList.remove('girando');
  pintar();
}

/* ---------- Estado ---------- */
function situacion() {
  if (!datos) return fallo ? 'error' : 'cargando';
  if (prueba) return 'terminado';
  if (!datos.empezado) return 'pendiente';
  const completo = datos.mayores.every(Boolean) && !datos.sinLista.length;
  return completo && Date.now() > fin ? 'terminado' : 'jugando';
}
const evaluar = () => DECIMOS.map((d) => ({
  ...d, premio: d.numero && datos ? calcular(d.numero, datos.mayores, datos.lista[d.numero] ?? 0) : null,
}));

/* ---------- Pintado ---------- */
function cuentaAtras() {
  const s = Math.max(0, Math.floor((inicio - Date.now()) / 1000));
  if (!s) return 'Ya empieza';
  const dos = (n) => String(n).padStart(2, '0');
  const dias = Math.floor(s / 86400);
  return `${dias ? `${dias} d ` : ''}${dos(Math.floor(s / 3600) % 24)}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`;
}

function pintar() {
  const sit = situacion(), todos = evaluar();
  const ganan = todos.filter((d) => d.premio?.total);
  const total = ganan.reduce((s, d) => s + d.premio.total, 0);
  const neto = ganan.reduce((s, d) => s + d.premio.neto, 0);
  const premiados = ganan.length === 1 ? '1 décimo premiado' : `${ganan.length} décimos premiados`;
  const antes = sit === 'pendiente' || sit === 'cargando' || sit === 'error';

  $('estado').textContent = {
    cargando: 'Consultando resultados…',
    error: 'No se han podido leer los resultados',
    pendiente: 'El sorteo empieza el 22 de diciembre a las 9:00',
    jugando: 'Sorteo en marcha: la peña lleva',
    terminado: prueba ? 'Prueba con el sorteo de 2025: habríamos ganado' : 'Sorteo terminado: hemos ganado',
  }[sit];
  $('cifra').textContent = sit === 'pendiente' || (sit === 'cargando' && Date.now() < inicio) ? cuentaAtras() : antes ? '—' : euros(total);
  $('cifra').style.setProperty('--n', $('cifra').textContent.length);
  $('detalle').textContent = sit === 'error' ? 'Lo volvemos a intentar solos en unos segundos.'
    : antes ? `Jugamos ${jugados.length} décimos (${euros(jugados.length * 20)}). Los resultados saldrán aquí solos.`
    : `${premiados} de ${jugados.length}, con ${euros(jugados.length * 20)} jugados.${neto < total ? ` Tras Hacienda quedan ${euros(neto)}.` : ''}`;
  $('hora').textContent = [
    datos?.actualizado && `Actualizado a las ${new Date(datos.actualizado).toLocaleTimeString('es-ES')}`,
    fallo && datos && 'La última consulta ha fallado; estos datos pueden estar atrasados',
  ].filter(Boolean).join('. ');

  const visibles = soloPremiados ? ganan.sort((a, b) => b.premio.total - a.premio.total) : todos;
  $('lista').innerHTML = visibles.map((d) => {
    let clase = '', texto;
    if (!d.numero) texto = 'Falta su número';
    else if (d.premio?.total) {
      clase = 'premiado';
      texto = `<strong>${euros(d.premio.total)}</strong>${d.premio.conceptos.map((c) => c[0]).join(' + ')}`;
    } else if (antes) texto = sit === 'pendiente' ? 'Esperando al sorteo' : 'Sin datos todavía';
    else if (datos.sinLista.includes(d.numero)) texto = 'Pendiente de la lista';
    else if (sit === 'terminado') { clase = 'nada'; texto = 'Sin premio'; }
    else texto = 'Sin premio por ahora';
    return `<li class="decimo ${clase}"><div class="talon"><span class="bola">${d.terminacion}</span></div>
      <div class="cuerpo"><p class="nombre">${d.nombre}</p><p class="numero">${d.numero ?? '·····'}</p><p class="resultado">${texto}</p>${
        FOTOS[claveFoto(d)] ? `<button class="ver" data-clave="${claveFoto(d)}" aria-label="Ver el décimo de ${d.nombre}">Ver décimo</button>` : ''}</div></li>`;
  }).join('');
  $('vacio').hidden = visibles.length > 0;
  $('vacio').textContent = antes ? 'Aún no hay premios: el sorteo no ha empezado.' : sit === 'terminado' ? 'Este año no ha habido suerte.' : 'Ningún décimo premiado por ahora.';

  pintarBolas(ganan.map((d) => d.numero));
}

/* ---------- Bombo ---------- */
const [CX, CY, R] = [220, 200, 178];
$('bombo').innerHTML = `
  <defs>
    <linearGradient id="oro" x1="0" x2="1"><stop stop-color="#ffe08a"/><stop offset=".5" stop-color="#e9a820"/><stop offset="1" stop-color="#a86a08"/></linearGradient>
    <radialGradient id="boj" cx=".34" cy=".28" r=".8"><stop stop-color="#fbe0b0"/><stop offset=".5" stop-color="#e6b066"/><stop offset="1" stop-color="#b87732"/></radialGradient>
    <radialGradient id="luz" cx=".34" cy=".28" r=".8"><stop stop-color="#fff6cf"/><stop offset=".5" stop-color="#ffc52e"/><stop offset="1" stop-color="#d28f00"/></radialGradient>
  </defs>
  <ellipse cx="220" cy="452" rx="170" ry="13" fill="#4d0512" opacity=".55"/>
  <path d="M22 200h20l30 226h-34zM418 200h-20l-30 226h34z" fill="url(#oro)"/>
  <rect x="24" y="420" width="392" height="28" rx="6" fill="url(#oro)"/>
  <rect x="24" y="438" width="392" height="10" rx="5" fill="#8a5405" opacity=".5"/>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="#4d0512" opacity=".6"/>
    <g id="malla" class="rejilla" fill="none" stroke="url(#oro)" stroke-width="2.5">
    ${[60, 118, 160].map((rx) => `<ellipse cx="${CX}" cy="${CY}" rx="${rx}" ry="${R}"/>`).join('')}
    ${[-130, -80, -28, 28, 80, 130].map((dy) => {
      const w = Math.sqrt(R * R - dy * dy);
      return `<path d="M${CX - w} ${CY + dy}q${w} 22 ${2 * w} 0"/>`;
    }).join('')}
    <path d="M${CX} ${CY - R}v${2 * R}"/>
  </g>
  <g id="bolas"></g>
  <use href="#malla" opacity=".28"/>
  <circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="url(#oro)" stroke-width="9"/>
  <circle cx="32" cy="200" r="19" fill="url(#oro)"/><circle cx="408" cy="200" r="19" fill="url(#oro)"/>`;

// Huecos de abajo arriba. Las bolas encogen lo justo para que quepan todos los décimos.
let escala = 1.03, huecos;
do {
  escala -= 0.03;
  huecos = [];
  const radio = 28 * escala;
  for (let f = 0; f < 20; f++) for (let c = -9; c <= 9; c++) {
    const x = CX + (c * 58 + (f % 2 ? 0 : 29)) * escala, y = CY + R - 10 - radio - f * 50 * escala;
    if (Math.hypot(x - CX, y - CY) < R - 4 - radio) huecos.push([x, y]);
  }
} while (huecos.length < jugados.length);
function pintarBolas(ganadores) {
  // Los huecos se llenan de abajo arriba: las premiadas van al final para quedar a la vista
  const toca = (d) => Number(ganadores.includes(d.numero));
  $('bolas').innerHTML = [...jugados].sort((a, b) => toca(a) - toca(b)).map((d, i) => {
    const [x, y] = huecos[i];
    return `<g transform="translate(${x} ${y}) rotate(${(i * 47) % 40 - 20}) scale(${escala})"><circle r="28" fill="url(#${toca(d) ? 'luz' : 'boj'})"/>
      <text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#4a1a0c">${d.numero}</text></g>`;
  }).join('');
}

/* ---------- Museo e historial (estáticos) ---------- */
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const fama = clasificar(HISTORIAL);
const conCuadro = fama.filter((g) => g.premios);
const cuarto = conCuadro.findIndex((g) => g.puesto > 3); // a partir de aquí, fila nueva
$('cuadros').innerHTML = conCuadro.map((g, i) => `${i && i === cuarto ? '<li class="salto" role="presentation"></li>' : ''}<li class="cuadro p${Math.min(g.puesto, 4)}">
    <div class="marco"><div class="lienzo"><span class="bola">${g.nombre[0]}</span></div></div>
    <div class="placa"><p class="puesto">${g.puesto}.º puesto</p><p class="quien">${g.nombre}</p>
    <p>${plural(g.premios, 'premio', 'premios')}, ${euros(g.euros)}</p>
    <ul>${g.detalle.map((x) => `<li>${x.sorteo}${g.premios > 1 ? `: ${euros(x.euros)}` : ''}</li>`).join('')}</ul></div></li>`).join('');
const sinPremio = fama.filter((g) => !g.premios);
$('sin-estrenar').textContent = sinPremio.length ? `Aún sin cuadro: ${new Intl.ListFormat('es').format(sinPremio.map((g) => g.nombre))}.` : '';

const suma = (campo) => HISTORIAL.reduce((s, x) => s + x[campo], 0);
$('balance').textContent = `En ${plural(HISTORIAL.length, 'sorteo', 'sorteos')} hemos ganado ${euros(suma('ganado'))} de ${euros(suma('jugado'))} jugados.`;
$('sorteos').innerHTML = HISTORIAL.map((s) => {
  const orden = [...s.decimos].sort((a, b) => b.total - a.total);
  return `<article class="sorteo"><h3>${s.nombre}</h3>
    <dl><div><dt>Ganado</dt><dd>${euros(s.ganado)}</dd></div><div><dt>Jugado</dt><dd>${euros(s.jugado)}</dd></div>${
      `<div><dt>${s.primero.titulo}</dt><dd>${s.primero.numero}</dd></div>`}</dl>
    <details><summary>Ver los ${s.decimos.length} décimos</summary><ul>${orden.map((d) => `<li class="${d.total ? 'toco' : ''}">
      <b>${d.numero}</b><span>${d.nombre}</span><span class="cuanto">${d.total ? `${euros(d.total)}<small>${d.motivo}</small>` : 'Sin premio'}</span></li>`).join('')}</ul></details></article>`;
}).join('');

/* ---------- Acciones ---------- */
$('actualizar').onclick = cargar;
$('lista').onclick = (e) => {
  const clave = e.target.closest('.ver')?.dataset.clave;
  if (!clave) return;
  const d = DECIMOS.find((x) => claveFoto(x) === clave);
  $('foto-titulo').textContent = `${d.numero}, ${d.nombre}`;
  $('foto-img').src = FOTOS[clave];
  $('foto-img').alt = `Foto del décimo ${d.numero} de ${d.nombre}`;
  $('foto').showModal();
};
// Se cierra también tocando fuera de la foto
$('foto').onclick = (e) => { if (e.target === $('foto')) $('foto').close(); };
$('foto').onclose = () => $('foto-img').removeAttribute('src');
for (const [id, valor] of [['f-todos', false], ['f-premiados', true]]) {
  $(id).onclick = () => {
    soloPremiados = valor;
    $('f-todos').setAttribute('aria-pressed', !valor);
    $('f-premiados').setAttribute('aria-pressed', valor);
    pintar();
  };
}
$('compartir').onclick = async () => {
  const ganan = evaluar().filter((d) => d.premio?.total);
  const texto = [
    `${$('estado').textContent}${situacion() === 'cargando' ? '' : ` ${$('cifra').textContent}`}`,
    ...ganan.map((d) => `${d.numero} ${d.nombre}: ${euros(d.premio.total)}`),
  ].join('\n');
  try {
    if (navigator.share) return await navigator.share({ text: texto, url: location.href });
    await navigator.clipboard.writeText(`${texto}\n${location.href}`);
    $('compartir').textContent = 'Copiado';
  } catch (e) {
    if (e.name === 'AbortError') return;
    $('compartir').textContent = 'No se ha podido copiar';
  }
  setTimeout(() => { $('compartir').textContent = 'Compartir resumen'; }, 2000);
};

if (prueba) { $('modo').textContent = 'Volver al sorteo de 2026'; $('modo').href = './'; }
pintar();
cargar();
if (!prueba) {
  setInterval(() => { if (situacion() === 'pendiente') $('cifra').textContent = cuentaAtras(); }, 1000);
  // Cada 30 s mientras se juega (o si hubo un fallo); si no, cada 5 min.
  let ultima = Date.now();
  setInterval(() => {
    if (document.hidden) return;
    const cerca = Date.now() > inicio - 6e5 && situacion() !== 'terminado';
    if (Date.now() - ultima >= (cerca || fallo ? 29e3 : 3e5)) { ultima = Date.now(); cargar(); }
  }, 5000);
}
