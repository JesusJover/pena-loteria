// Motor de premios. Importes por décimo, brutos.
// `mayores`: 13 posiciones [gordo, 2º, 3º, 4º×2, 5º×8]; null si aún no ha salido.
export const CATEGORIAS = [
  ['El Gordo', 400000], ['Segundo premio', 125000], ['Tercer premio', 50000],
  ...Array(2).fill(['Cuarto premio', 20000]),
  ...Array(8).fill(['Quinto premio', 6000]),
];
const NOMBRE = ['Gordo', 'segundo', 'tercero', 'cuarto', 'cuarto'];
const APROX = [2000, 1250, 960];

/**
 * Premio de un décimo. `enLista` es lo que da la lista de RTVE a ese número
 * (por décimo; 0 si no aparece). La pedrea solo se puede saber por la lista;
 * el resto se deduce de los premios mayores, por si la lista va con retraso.
 */
export function calcular(numero, mayores, enLista = 0) {
  const n = Number(numero);
  const conceptos = [];
  mayores.forEach((m, i) => {
    if (m == null) return;
    const g = Number(m);
    if (g === n) return conceptos.push([CATEGORIAS[i][0], CATEGORIAS[i][1]]);
    if (i < 3 && Math.abs(g - n) === 1) conceptos.push([`Aproximación al ${NOMBRE[i]}`, APROX[i]]);
    if (i < 5 && Math.floor(g / 100) === Math.floor(n / 100)) conceptos.push([`Centena del ${NOMBRE[i]}`, 100]);
    if (i < 3 && g % 100 === n % 100) conceptos.push([`Dos últimas cifras del ${NOMBRE[i]}`, 100]);
    if (i === 0 && g % 10 === n % 10) conceptos.push(['Reintegro', 20]);
  });
  const deducido = conceptos.reduce((s, c) => s + c[1], 0);
  if (enLista > deducido) {
    const resto = enLista - deducido;
    conceptos.push([resto === 100 ? 'Pedrea' : 'Según la lista de premios', resto]);
  }
  const total = Math.max(deducido, enLista);
  return { total, neto: total - Math.max(0, total - 40000) * 0.2, conceptos };
}

/** Premio de un décimo de El Niño a partir de los números y extracciones del sorteo. */
export function calcularNino(numero, { mayores, cuatro, tres, dos, reintegros }) {
  const n = Number(numero), c = [];
  const orden = ['primero', 'segundo', 'tercero'];
  mayores.forEach((m, i) => {
    if (m === numero) return c.push([['Primer premio', 'Segundo premio', 'Tercer premio'][i], [200000, 75000, 25000][i]]);
    if (i < 2 && Math.abs(Number(m) - n) === 1) c.push([`Aproximación al ${orden[i]}`, [1200, 610][i]]);
    if (m.slice(0, 3) === numero.slice(0, 3)) c.push([`Centena del ${orden[i]}`, 100]);
    if (i < 2 && m.slice(2) === numero.slice(2)) c.push([`Tres últimas cifras del ${orden[i]}`, 100]);
    if (i === 0 && m.slice(3) === numero.slice(3)) c.push(['Dos últimas cifras del primero', 100]);
  });
  for (const x of cuatro) if (numero.endsWith(x)) c.push([`Extracción de cuatro cifras (${x})`, 350]);
  for (const x of tres) if (numero.endsWith(x)) c.push([`Extracción de tres cifras (${x})`, 100]);
  for (const x of dos) if (numero.endsWith(x)) c.push([`Extracción de dos cifras (${x})`, 40]);
  if (mayores[0] !== numero) for (const x of reintegros) if (numero.endsWith(x)) c.push(['Reintegro', 20]);
  const total = c.reduce((s, x) => s + x[1], 0);
  return { total, neto: total - Math.max(0, total - 40000) * 0.2, conceptos: c };
}
