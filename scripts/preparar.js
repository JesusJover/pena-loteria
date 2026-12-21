// Deja lista la carpeta public/ a partir de los datos de la peña. Se ejecuta solo antes de dev, test y deploy.
// Los datos privados no están en git: si faltan, se copian los de ejemplo/. Nunca pisa los que ya existen.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..');
const r = (...p) => join(raiz, ...p);
const copiar = (de, a) => {
  if (existsSync(r(a))) return;
  copyFileSync(r(de), r(a));
  console.log(`Creado ${a} a partir del ejemplo`);
};
mkdirSync(r('fotos'), { recursive: true });
copiar('ejemplo/decimos.js', 'public/decimos.js');
copiar('ejemplo/og.jpg', 'public/og.jpg');
copiar('ejemplo/wrangler.jsonc', 'wrangler.jsonc');
if (!readdirSync(r('historial')).some((f) => f.endsWith('.txt'))) copiar('ejemplo/historial/2025-navidad.txt', 'historial/2025-navidad.txt');
if (!existsSync(r('public/fotos.js'))) writeFileSync(r('public/fotos.js'), 'export default {};\n');

const { DECIMOS, WEB = '' } = await import('../public/decimos.js');

// index.html con la dirección de la web en las etiquetas de vista previa
const web = WEB.replace(/\/+$/, '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
writeFileSync(r('public/index.html'), readFileSync(r('plantillas/index.html'), 'utf8').replaceAll('{{WEB}}', web));

// Simulación de /?prueba: los números de este año en el sorteo de 2025
const { mayores, premios } = JSON.parse(readFileSync(r('historial/2025-navidad.json'), 'utf8'));
const lista = Object.fromEntries(DECIMOS.filter((d) => d.numero).map((d) => [d.numero, premios[d.numero] ?? 0]));
writeFileSync(r('public/2025.json'), JSON.stringify({ anio: 2025, mayores, lista, sinLista: [], empezado: true }));

await import('./historial.js');
