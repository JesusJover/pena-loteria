// historial/AAAA-sorteo.txt (lo que jugamos) + .json (lista completa de premios) -> public/historial.js
// Cada línea del .txt: terminación, nombre, número y, opcional, "comun" (no es de nadie en concreto)
// o "distinta" (el número no acaba en su terminación y ya está comprobado que es así).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import { calcular, calcularNino } from '../public/premios.js';
import { DECIMOS } from '../public/decimos.js';

const raiz = join(import.meta.dirname, '..');
const dir = join(raiz, 'historial');
const conocidos = new Set(DECIMOS.map((d) => d.nombre));
const sorteos = readdirSync(dir).filter((f) => f.endsWith('.txt')).map((f) => {
  const id = parse(f).name;
  const { nombre, fecha, mayores, nino, premios } = JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
  const decimos = readFileSync(join(dir, f), 'utf8').trim().split('\n').map((linea) => {
    const m = /^([\dX]) (.+?) (\d{5})(?: (comun|distinta))?$/.exec(linea.trim());
    if (!m) throw new Error(`${f}: no entiendo "${linea}"`);
    const [, terminacion, quien, numero, nota] = m;
    const comun = nota === 'comun';
    if (nota !== 'distinta' && terminacion !== 'X' && numero.at(-1) !== terminacion) throw new Error(`${f}: ${quien} ${numero} no acaba en ${terminacion}`);
    if (!comun && !conocidos.has(quien)) console.warn(`Aviso, nombre nuevo en ${f}: ${quien}`);
    const enLista = premios[numero] ?? 0;
    const p = nino ? calcularNino(numero, nino) : calcular(numero, mayores, enLista);
    if (p.total !== enLista) throw new Error(`${f}: ${numero} da ${p.total} €, pero la lista dice ${enLista} €`);
    return { terminacion, nombre: quien, numero, ...(comun && { comun: true }), total: p.total, motivo: p.conceptos.map((c) => c[0]).join(' + ') };
  });
  return { id, nombre, fecha, primero: { titulo: nino ? 'Primer premio' : 'El Gordo', numero: (nino?.mayores ?? mayores)[0] }, jugado: decimos.length * 20, ganado: decimos.reduce((s, d) => s + d.total, 0), decimos };
}).sort((a, b) => b.fecha.localeCompare(a.fecha));
writeFileSync(join(raiz, 'public/historial.js'), `// Generado por "npm run historial"\nexport default ${JSON.stringify(sorteos, null, 1)};\n`);
for (const s of sorteos) console.log(`${s.nombre}: ${s.decimos.length} décimos, ${s.ganado} € ganados`);
