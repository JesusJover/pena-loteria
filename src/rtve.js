// Lectura de los resultados que publica RTVE (datos de SELAE).
const BASE = 'https://www.rtve.es/loterias/loteria-navidad/';
const FRAGMENTO = 'https://www.rtve.es/aplicaciones/infografias/loteria-navidad-new/index.php';
const CUANTOS = { p1: 1, p2: 1, p3: 1, p4: 2, p5: 8 };

/** Premios mayores. Falla si el contenedor no es del año pedido. */
export function leerMayores(html, anio) {
  const ini = html.indexOf(`id="viewLoteria${anio}"`);
  if (ini < 0) throw new Error(`RTVE no tiene el resumen de ${anio}`);
  const trozo = html.slice(ini, ini + 30000);
  return Object.entries(CUANTOS).flatMap(([clase, cuantos]) => {
    const desde = trozo.indexOf(`<li class="${clase}">`);
    if (desde < 0) throw new Error(`Falta ${clase} en el resumen`);
    const resto = trozo.slice(desde + 5);
    const fin = resto.search(/<li class="p\d">/);
    const spans = [...(fin < 0 ? resto : resto.slice(0, fin)).matchAll(/<span>([^<]*)<\/span>/g)]
      .slice(0, cuantos)
      .map((m) => m[1].replace(/\D/g, ''));
    return Array.from({ length: cuantos }, (_, i) => (spans[i] ? spans[i].padStart(5, '0') : null));
  });
}

/** Lista de un tramo de 5.000 números -> Map(número, euros por décimo). */
export function leerLista(html, anio) {
  const titulo = /<title>([^<]*)/.exec(html)?.[1] ?? '';
  if (!titulo.includes(String(anio))) throw new Error(`La lista no es de ${anio}`);
  const ini = html.indexOf('id="millares"');
  if (ini < 0) throw new Error('Falta la tabla de premios');
  const lista = new Map();
  for (const m of html.slice(ini).matchAll(/class="n">([\d.]+)<(?:(?!class="n")[\s\S])*?class="p">([\d.]+)/g)) {
    // RTVE da el importe por billete (10 décimos)
    lista.set(m[1].replace(/\./g, '').padStart(5, '0'), Number(m[2].replace(/\./g, '')) / 10);
  }
  return lista;
}

async function bajar(url) {
  const r = await fetch(url, { headers: { accept: 'text/html' }, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return recortar(Buffer.from(await r.arrayBuffer()));
}

// Las páginas pesan ~600 KB y se leen 13 por consulta: decodificar solo el título
// y la tabla mantiene la CPU lejos del límite de 10 ms de Workers gratis.
export function recortar(bytes) {
  const ini = bytes.indexOf('id="millares"');
  if (ini < 0) return bytes.toString('latin1');
  const t = bytes.indexOf('<title>');
  const fin = bytes.indexOf('<!-- Fin', ini);
  return bytes.toString('latin1', t, t + 300) + bytes.toString('latin1', ini, fin < 0 ? undefined : fin);
}

export async function consultar(numeros, anio) {
  const mayores = await bajar(FRAGMENTO).then((h) => leerMayores(h, anio))
    .catch(() => bajar(BASE).then((h) => leerMayores(h, anio)));
  const tramo = (n) => String(Math.floor(Number(n) / 5000) * 5000).padStart(5, '0');
  const tramos = [...new Set(numeros.map(tramo))];
  const listas = await Promise.allSettled(
    tramos.map((t) => bajar(`${BASE}Loteria_${t}.shtml`).then((h) => leerLista(h, anio))));
  const lista = {}, sinLista = [];
  let publicados = 0;
  listas.forEach((l) => { if (l.status === 'fulfilled') publicados += l.value.size; });
  for (const n of new Set(numeros)) {
    const l = listas[tramos.indexOf(tramo(n))];
    if (l.status === 'fulfilled') lista[n] = l.value.get(n) ?? 0;
    else sinLista.push(n);
  }
  return { anio, mayores, lista, sinLista, empezado: publicados > 0 || mayores.some(Boolean), actualizado: Date.now() };
}
