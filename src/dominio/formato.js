import { diaSemana } from './reglas.js';

const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const nombreMes = (m) => MESES[m - 1];

export const formatoPesos = (n) => (typeof n === 'number' && Number.isFinite(n) ? pesos.format(n) : 'Sin datos');

export function fechaLarga(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${DIAS[diaSemana(iso)]} ${d} de ${MESES[m - 1]} de ${y}`;
}

export function fechaCorta(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function instanteLegible(iso) {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(new Date(iso));
}
