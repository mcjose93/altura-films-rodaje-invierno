import { PRECIOS_INICIALES, ACTORES } from './catalogo.js';
import { huella } from './reglas.js';

const clonar = (o) => JSON.parse(JSON.stringify(o));

const C1 = {
  id: 'cons-s1', codigo: 'C-001', estado: 'Nueva',
  establecimiento: 'Cabañas Lenga Alta', tipo: 'Complejo de cabañas', localidad: 'Villa La Angostura',
  pack: 'alojamiento', dron: false, fecha: '2027-04-13', email: 'lenga.alta@ejemplo.test',
  comentario: 'Queremos mostrar el quincho y la vista al lago.', enviadaEn: '2026-11-03T17:20:00.000Z',
  precioCongelado: { pack: 1100000, dron: 0, total: 1100000, versionPrecios: 1 },
};

const C2 = {
  id: 'cons-s2', codigo: 'C-002', estado: 'Nueva',
  establecimiento: 'Fogón del Cerro', tipo: 'Restaurante', localidad: 'San Martín de los Andes',
  pack: 'gastronomia', dron: true, fecha: '2027-05-08', email: 'fogon.del.cerro@ejemplo.test',
  comentario: '', enviadaEn: '2026-11-10T13:05:00.000Z',
  precioCongelado: { pack: 520000, dron: 180000, total: 680000, versionPrecios: 1 },
};

const datosDe = (c) => ({
  pack: c.pack, dron: c.dron, fecha: c.fecha, establecimiento: c.establecimiento, tipo: c.tipo,
  localidad: c.localidad, email: c.email, comentario: c.comentario, precioAceptado: c.precioCongelado.total,
});

function comando(id, tipo, entidad, actor, instante, revisionEsperada, datos, estado, resultado, motivo = null) {
  return { id, tipo, entidad, actor, instante, revisionEsperada, datos, huella: huella(datos), estado, resultado, motivo };
}

function evento(n, tipo, entidad, instante, estadoAnterior, estadoNuevo, efecto, motivo = null) {
  return { id: `ev-s${n}`, comando: `cmd-s${n}`, revision: n, instante, tipo, entidad, estadoAnterior, estadoNuevo, efecto, motivo };
}

export function semilla() {
  const propuestas = [
    {
      id: 'prop-s2', registro: 'cons-s2', versionPartida: 1, cambios: { fecha: '2027-05-15' },
      motivo: 'El restaurante pidió pasar al sábado siguiente.', creador: ACTORES.productora,
      creadaEn: '2026-11-12T14:00:00.000Z', decision: 'rechazada', decisor: ACTORES.revisora,
      decididaEn: '2026-11-13T15:30:00.000Z', motivoDecision: 'Ese sábado ya hay tres rodajes en agenda.',
    },
    {
      id: 'prop-s1', registro: 'cons-s1', versionPartida: 1, cambios: { fecha: '2027-04-20' },
      motivo: 'Pronóstico de lluvia para el 13 de abril.', creador: ACTORES.productora,
      creadaEn: '2026-11-20T12:10:00.000Z', decision: 'pendiente', decisor: null, decididaEn: null, motivoDecision: null,
    },
  ];

  const comandos = [
    comando('cmd-s1', 'CREAR_CONSULTA', 'cons-s1', ACTORES.visitante, C1.enviadaEn, 0, datosDe(C1), 'aplicado',
      { codigo: 'C-001', consultaId: 'cons-s1', packNombre: 'Pack alojamiento', dron: false, fecha: C1.fecha, total: 1100000 }),
    comando('cmd-s2', 'CREAR_CONSULTA', 'cons-s2', ACTORES.visitante, C2.enviadaEn, 1, datosDe(C2), 'aplicado',
      { codigo: 'C-002', consultaId: 'cons-s2', packNombre: 'Pack gastronomía', dron: true, fecha: C2.fecha, total: 680000 }),
    comando('cmd-s3', 'CREAR_PROPUESTA', 'prop-s2', ACTORES.productora, '2026-11-12T14:00:00.000Z', 2,
      { consultaId: 'cons-s2', fecha: '2027-05-15', motivo: propuestas[0].motivo }, 'aplicado', { propuestaId: 'prop-s2' }),
    comando('cmd-s4', 'DECIDIR_PROPUESTA', 'prop-s2', ACTORES.revisora, '2026-11-13T15:30:00.000Z', 3,
      { propuestaId: 'prop-s2', decision: 'rechazada', motivo: propuestas[0].motivoDecision }, 'aplicado',
      { propuestaId: 'prop-s2', decision: 'rechazada' }),
    comando('cmd-s5', 'CREAR_PROPUESTA', 'prop-s1', ACTORES.productora, '2026-11-20T12:10:00.000Z', 4,
      { consultaId: 'cons-s1', fecha: '2027-04-20', motivo: propuestas[1].motivo }, 'aplicado', { propuestaId: 'prop-s1' }),
    comando('cmd-s6', 'CREAR_CONSULTA', null, ACTORES.visitante, '2026-11-24T19:45:00.000Z', 5,
      { pack: 'reel', dron: false, fecha: '2027-04-18', establecimiento: 'Hostería Ñire', tipo: 'Hostería',
        localidad: 'El Bolsón', email: 'nire@ejemplo.test', comentario: '', precioAceptado: 450000 },
      'rechazado', null, 'Los domingos el equipo no filma (2027-04-18).'),
  ];

  const eventos = [
    evento(1, 'CONSULTA_CREADA', 'cons-s1', C1.enviadaEn, null, 'Nueva', { codigo: 'C-001', total: 1100000 }),
    evento(2, 'CONSULTA_CREADA', 'cons-s2', C2.enviadaEn, null, 'Nueva', { codigo: 'C-002', total: 680000 }),
    evento(3, 'PROPUESTA_CREADA', 'prop-s2', '2026-11-12T14:00:00.000Z', null, 'pendiente', { consultaId: 'cons-s2', fecha: '2027-05-15' }),
    evento(4, 'PROPUESTA_DECIDIDA', 'prop-s2', '2026-11-13T15:30:00.000Z', 'pendiente', 'rechazada', { consultaId: 'cons-s2' }, propuestas[0].motivoDecision),
    evento(5, 'PROPUESTA_CREADA', 'prop-s1', '2026-11-20T12:10:00.000Z', null, 'pendiente', { consultaId: 'cons-s1', fecha: '2027-04-20' }),
  ];

  return {
    schemaVersion: 2,
    revision: 5,
    precios: clonar(PRECIOS_INICIALES),
    consultas: [clonar(C1), clonar(C2)],
    propuestas,
    ajustes: [],
    eventos,
    comandos,
  };
}

export function copiaV1DeEjemplo() {
  return { schemaVersion: 1, precios: clonar(PRECIOS_INICIALES), consultas: [clonar(C1), clonar(C2)] };
}
