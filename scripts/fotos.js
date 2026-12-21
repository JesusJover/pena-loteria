// fotos/ (originales, no se publican) -> public/fotos/ (reducidas y sin metadatos, tampoco GPS)
// Nombre del original: 12340.jpg, o 12340-ana.heic si dos personas llevan el mismo número.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';
import sharp from 'sharp';
import { DECIMOS } from '../public/decimos.js';
import { claveFoto } from '../public/clave.js';

const raiz = join(import.meta.dirname, '..');
const origen = process.argv[2] ?? join(raiz, 'fotos');
const destino = join(raiz, 'public/fotos');
const archivos = readdirSync(origen).filter((f) => /\.(jpe?g|png|webp|heic|heif)$/i.test(f));
const buscar = (clave) => archivos.find((f) => parse(f).name.toLowerCase().trim() === clave);

rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'fotos-'));
const indice = {}, usados = new Set(), faltan = [];
for (const d of DECIMOS) {
  const clave = claveFoto(d);
  const f = d.numero && (buscar(clave) ?? buscar(d.numero));
  if (!f) { faltan.push(`${d.numero ?? '?????'} ${d.nombre}`); continue; }
  let ruta = join(origen, f);
  if (/\.hei[cf]$/i.test(f)) { // sharp no abre HEIC; sips (macOS) sí
    const jpg = join(tmp, `${clave}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', ruta, '--out', jpg], { stdio: 'ignore' });
    ruta = jpg;
  }
  await sharp(ruta).rotate().resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(destino, `${clave}.webp`));
  indice[clave] = `fotos/${clave}.webp`;
  usados.add(f);
}
rmSync(tmp, { recursive: true });
writeFileSync(join(raiz, 'public/fotos.js'), `// Generado por "npm run fotos"\nexport default ${JSON.stringify(indice, null, 2)};\n`);
console.log(`${Object.keys(indice).length} décimos con foto.`);
if (faltan.length) console.log(`Sin foto: ${faltan.join(', ')}`);
const sobran = archivos.filter((f) => !usados.has(f));
if (sobran.length) console.log(`No corresponden a ningún décimo: ${sobran.join(', ')}`);
