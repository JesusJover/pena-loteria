import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular } from '../public/premios.js';
import { DECIMOS } from '../public/decimos.js';
import { leerLista, leerMayores } from '../src/rtve.js';

const leer = (f) => readFileSync(new URL(`fixtures/${f}`, import.meta.url), 'latin1');
const { mayores } = JSON.parse(readFileSync(new URL('../historial/2025-navidad.json', import.meta.url)));

test('los décimos tienen 5 cifras y su terminación', () => {
  for (const d of DECIMOS) {
    if (!d.numero) continue;
    assert.match(d.numero, /^\d{5}$/);
    if (d.terminacion !== 'X') assert.equal(d.numero.at(-1), d.terminacion, d.nombre);
  }
});

test('resumen a mitad de sorteo: huecos en su sitio', () => {
  assert.deepEqual(leerMayores(leer('resumen-en-directo-2025.html'), 2025).slice(0, 8),
    ['79432', '70048', '90693', '78477', null, '23112', '60649', '77715']);
});

test('rechaza datos de otro año', () => {
  assert.throws(() => leerMayores(leer('resumen-en-directo-2025.html'), 2026));
  assert.throws(() => leerLista(leer('lista-75000-2025.html'), 2026));
});

test('motor = lista real de RTVE de 2025 en 75000-79999, salvo la pedrea', () => {
  const lista = leerLista(leer('lista-75000-2025.html'), 2025);
  assert.equal(lista.get('79432'), 400000);
  let pedreas = 0;
  for (let n = 75000; n < 80000; n++) {
    const num = String(n), real = lista.get(num) ?? 0;
    const dif = real - calcular(num, mayores).total;
    if (dif) { assert.equal(dif, 100, num); pedreas++; }
    assert.equal(calcular(num, mayores, real).total, real);
  }
  assert.ok(pedreas > 50 && pedreas < 130, `pedreas: ${pedreas}`);
});

test('números con cero delante y neto', () => {
  assert.equal(calcular('01234', Array(13).fill(null), 100).conceptos[0][0], 'Pedrea');
  assert.equal(calcular('79432', mayores).neto, 328000);
});

test('historial y clasificación con empates', async () => {
  const { default: historial } = await import('../public/historial.js');
  const { clasificar } = await import('../public/fama.js');
  for (const s of historial) {
    assert.equal(s.jugado, s.decimos.length * 20);
    assert.equal(s.ganado, s.decimos.reduce((t, x) => t + x.total, 0));
  }
  const d = (nombre, total, comun) => ({ nombre, total, comun });
  const r = clasificar([{ decimos: [d('A', 20), d('B', 20), d('C', 100), d('D', 0), d('Z', 500, true)] }, { decimos: [d('A', 20), d('B', 20), d('E', 40)] }]);
  assert.deepEqual(r.map((g) => [g.nombre, g.puesto, g.premios, g.euros]), [['C', 1, 1, 100], ['A', 2, 2, 40], ['B', 2, 2, 40], ['E', 2, 1, 40], ['D', 5, 0, 0]]);
});

for (const anio of [2025, 2026]) test(`reglas de El Niño ${anio} = lista completa, los 100.000 números`, async () => {
  const { calcularNino } = await import('../public/premios.js');
  const { nino, premios } = JSON.parse(readFileSync(new URL(`../historial/${anio}-nino.json`, import.meta.url)));
  for (let n = 0; n < 1e5; n++) {
    const num = String(n).padStart(5, '0');
    if (calcularNino(num, nino).total !== (premios[num] ?? 0)) assert.fail(`${num}: ${calcularNino(num, nino).total} / ${premios[num]}`);
  }
});
