import { fechaVigente } from './reglas.js';

export function filtrarConsultas(consultas, filtro) {
  return consultas.filter((c) => !filtro.pack || c.pack === filtro.pack);
}

export function indicadores(consultas) {
  const n = consultas.length;
  const suma = consultas.reduce((s, c) => s + c.precioCongelado.total, 0);
  return {
    cantidad: n,
    porcentajeDron: n ? Math.round((consultas.filter((c) => c.dron).length * 100) / n) : null,
    promedio: n ? Math.round(suma / n) : null,
    suma: n ? suma : null,
  };
}

export function conciliar(estado, consultas) {
  const ids = new Set(consultas.map((c) => c.id));
  const creados = estado.eventos.filter((e) => e.tipo === 'CONSULTA_CREADA' && ids.has(e.entidad));
  const conEvento = new Set(creados.map((e) => e.entidad));
  const desdeRegistros = consultas.reduce((s, c) => s + c.precioCongelado.total, 0);
  const desdeEventos = creados.reduce((s, e) => s + e.efecto.total, 0);
  return {
    cantidadRegistros: consultas.length,
    cantidadEventos: creados.length,
    desdeRegistros,
    desdeEventos,
    diferencia: desdeRegistros - desdeEventos,
    sinEvento: consultas.filter((c) => !conEvento.has(c.id)).map((c) => c.codigo),
  };
}

const celda = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function exportarCSV(consultas, ajustes) {
  const cabecera = ['codigo', 'establecimiento', 'tipo', 'localidad', 'pack', 'dron', 'fecha_original', 'fecha_vigente',
    'email', 'precio_pack', 'precio_dron', 'precio_total', 'version_precios', 'estado', 'enviada_en'];
  const filas = consultas.map((c) => [
    c.codigo, c.establecimiento, c.tipo, c.localidad, c.pack, c.dron ? 'si' : 'no', c.fecha, fechaVigente(c, ajustes),
    c.email, c.precioCongelado.pack, c.precioCongelado.dron, c.precioCongelado.total, c.precioCongelado.versionPrecios,
    c.estado, c.enviadaEn,
  ]);
  const total = consultas.reduce((s, c) => s + c.precioCongelado.total, 0);
  const pie = ['TOTAL', `${consultas.length} consultas`, '', '', '', '', '', '', '', '', '', total, '', '', ''];
  return '\uFEFF' + [cabecera, ...filas, pie].map((f) => f.map(celda).join(',')).join('\r\n');
}
