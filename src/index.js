import { DECIMOS, SORTEO } from '../public/decimos.js';
import { consultar } from './rtve.js';

// Los archivos de /public los sirve Cloudflare directamente; aquí solo llega /api/*.
export default {
  async fetch(req, env, ctx) {
    const { origin, pathname } = new URL(req.url);
    if (pathname !== '/api/resultados') return new Response('No encontrado', { status: 404 });
    if (req.method !== 'GET') return new Response(null, { status: 405 });

    // Una sola respuesta compartida: a RTVE se le pregunta como mucho cada 20 s por centro de datos.
    const clave = new Request(`${origin}/api/resultados`);
    const guardada = await caches.default.match(clave);
    if (guardada) return guardada;
    try {
      const datos = await consultar(DECIMOS.map((d) => d.numero).filter(Boolean), SORTEO.anio);
      const res = Response.json(datos, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=20' } });
      ctx.waitUntil(caches.default.put(clave, res.clone()));
      return res;
    } catch (e) {
      console.error(e);
      return Response.json({ error: 'No se han podido leer los resultados' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
  },
};
