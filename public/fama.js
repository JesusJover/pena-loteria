/** Clasificación por euros ganados. Con los mismos euros se comparte puesto (el número de premios solo ordena). */
export function clasificar(sorteos) {
  const gente = new Map();
  for (const s of sorteos) for (const d of s.decimos) {
    if (d.comun) continue;
    const g = gente.get(d.nombre) ?? { nombre: d.nombre, premios: 0, euros: 0, jugados: 0, detalle: [] };
    g.jugados++;
    if (d.total) { g.premios++; g.euros += d.total; g.detalle.push({ sorteo: s.nombre, euros: d.total }); }
    gente.set(d.nombre, g);
  }
  const lista = [...gente.values()].sort((a, b) => b.euros - a.euros || b.premios - a.premios);
  lista.forEach((g, i) => {
    const antes = lista[i - 1];
    g.puesto = antes && antes.euros === g.euros ? antes.puesto : i + 1;
  });
  return lista;
}
