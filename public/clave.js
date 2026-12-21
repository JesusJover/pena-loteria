/** Identifica la foto de un décimo: "12340-ana". */
export const claveFoto = (d) => `${d.numero}-${d.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
