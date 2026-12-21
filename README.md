# Peña de Lotería

Web para una peña de amigos que juega a la Lotería de Navidad. El día del sorteo comprueba sola todos los décimos y dice cuáles tienen premio, cuánto y por qué.

![Bombo dorado con los números de una peña](ejemplo/og.jpg)

- **Décimos en directo:** total ganado, motivo de cada premio, filtro de premiados y foto de cada décimo.
- **Museo de la fama:** quién ha ganado más en los sorteos anteriores.
- **Historial:** lo jugado y lo ganado en cada sorteo, de Navidad o de El Niño.

Es HTML, CSS y JavaScript sin framework, más un Cloudflare Worker pequeño. Cabe en el plan gratuito.

> **Los datos de tu peña no se suben a git.** Nombres, números, fotos, historial, dominio e imagen de compartir están en `.gitignore`. Los datos de `ejemplo/` son inventados.

## Haz tu propia versión

Necesitas [Node.js](https://nodejs.org) 20 o posterior y una cuenta de [Cloudflare](https://dash.cloudflare.com/sign-up).

1. Pulsa **Fork** arriba a la derecha y clona tu copia:

   ```sh
   git clone https://github.com/TU-USUARIO/pena-loteria.git
   cd pena-loteria
   npm install
   ```

2. Arranca la web con los datos de ejemplo y abre http://localhost:8787:

   ```sh
   npm run dev
   ```

   La primera vez se crean tus archivos privados a partir de `ejemplo/`. En http://localhost:8787/?prueba puedes ver tus números con los premios de 2025.

3. Pon los datos de tu peña en `public/decimos.js`: nombres, números y fechas del sorteo.

4. Publica:

   ```sh
   npx wrangler login
   npm run deploy
   ```

   Al terminar te da la dirección, del tipo `https://pena-loteria.tu-subdominio.workers.dev`. Cópiala en `WEB`, dentro de `public/decimos.js`, y publica otra vez para que salga la vista previa al compartir el enlace.

La web publicada es **pública**: quien tenga el enlace ve los nombres, los números y las fotos. La página pide a los buscadores que no la indexen, pero no lleva contraseña.

### Opcional

**Dominio propio.** Descomenta `routes` en `wrangler.jsonc` y pon el tuyo. Tiene que estar en tu misma cuenta de Cloudflare.

**Fotos de los décimos.** Déjalas en `fotos/` con el número como nombre (`12340.jpg`) y ejecuta `npm run fotos`. Se reducen y se les quitan los metadatos, incluida la ubicación. Si dos personas llevan el mismo número, añade el nombre: `12340-ana.jpg`. Las fotos HEIC del iPhone solo se convierten en macOS. Plantéate tapar los códigos de barras y QR antes de publicarlas.

**Imagen de compartir.** `public/og.jpg` empieza siendo la de este proyecto, con los números de otra peña. Cámbiala por la tuya, de 1200 × 630 píxeles.

**Sorteos anteriores.** Crea un `.txt` en `historial/` con el mismo nombre que su lista de premios (`2024-navidad`, `2025-navidad`, `2025-nino` o `2026-nino`) y borra el de ejemplo si no lo usas. Una línea por décimo, con terminación, nombre y número:

```
0 Ana 11110
X Karla 20202
5 Bar de la plaza 30305 comun
```

`X` es un número libre. `comun` marca un décimo que no es de nadie en concreto: suma en el total, pero no en el museo. Si un número no acaba en su terminación, el programa avisa con un error; si es correcto, añade `distinta` al final de la línea.

## Cómo funciona

1. Con la página abierta, el navegador pide `/api/resultados` cada 30 segundos durante el sorteo.
2. El Worker lee los resultados que publica RTVE, con datos de Loterías: los 13 premios mayores y las listas de los tramos donde hay décimos de la peña. Guarda la respuesta 20 segundos para no saturar a RTVE.
3. El navegador calcula cada premio. Las aproximaciones, centenas, terminaciones y el reintegro se deducen de los premios mayores; la pedrea solo se puede leer de la lista.
4. Si el Worker falla, se usa el JSON público de [pclemente/NumerosLoteriaNavidad](https://github.com/pclemente/NumerosLoteriaNavidad), que también sale de RTVE.

Las dos fuentes se descartan si no son del año configurado. El museo y el historial se calculan al publicar y no consultan nada.

| Archivo | Qué hace |
| --- | --- |
| `public/premios.js` | Reglas de premios de Navidad y El Niño |
| `public/app.js`, `public/style.css` | La página |
| `public/fama.js` | Clasificación del museo |
| `plantillas/index.html` | HTML de partida; `public/index.html` se genera a partir de él |
| `src/` | Worker y lectura de RTVE |
| `scripts/` | Preparación de datos, historial y fotos |
| `historial/*.json` | Listas completas de premios de sorteos pasados |

`npm test` contrasta las reglas de El Niño con las listas completas de 2025 y 2026, número a número, y las de Navidad con un tramo de la lista de 2025.

### Cada año

En `public/decimos.js`, cambia los números y las fechas de `SORTEO`. Revisa también las fechas y años escritos en `public/app.js` y `plantillas/index.html`, y que los importes de `public/premios.js` sigan vigentes.

## Limitaciones

- Depende de que RTVE no cambie sus páginas. No hay API oficial abierta.
- Los resultados son provisionales. Antes de cobrar o tirar un décimo, confírmalo en la [web oficial de Loterías](https://www.loteriasyapuestas.es).
- En directo solo comprueba el sorteo de Navidad. El Niño solo está en el historial.

Proyecto sin relación con Loterías y Apuestas del Estado ni con RTVE.

## Licencia

[MIT](LICENSE).
