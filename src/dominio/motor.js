import { PACKS } from './catalogo.js';
import {
  validarConsulta, validarFecha, calcularPrecio, siguienteCodigo,
  huella, versionConsulta, fechaVigente,
} from './reglas.js';
import { formatoPesos } from './formato.js';

const ITEMS_PRECIO = ['reel', 'alojamiento', 'gastronomia', 'dron'];

function rechazo(codigo, error, extra = {}) {
  return { ok: false, codigo, error, ...extra };
}

const MANEJADORES = {
  CREAR_CONSULTA(estado, cmd) {
    const d = cmd.datos;
    const errores = validarConsulta(d);
    if (Object.keys(errores).length) return rechazo('DATOS_INVALIDOS', Object.values(errores)[0], { errores });
    const total = calcularPrecio(d.pack, d.dron, estado.precios);
    if (d.precioAceptado !== total) {
      return rechazo('PRECIO_CAMBIADO', `El precio cambió mientras revisabas: ahora es ${formatoPesos(total)}. Revisá y confirmá de nuevo.`);
    }
    const codigo = siguienteCodigo(estado.consultas);
    const id = 'cons-' + cmd.id;
    const pack = PACKS.find((p) => p.id === d.pack);
    const consulta = {
      id, codigo, estado: 'Nueva',
      establecimiento: d.establecimiento, tipo: d.tipo, localidad: d.localidad,
      pack: d.pack, dron: !!d.dron, fecha: d.fecha, email: d.email, comentario: d.comentario || '',
      enviadaEn: cmd.instante,
      precioCongelado: {
        pack: estado.precios.packs[d.pack],
        dron: d.dron ? estado.precios.extras.dron : 0,
        total,
        versionPrecios: estado.precios.version,
      },
    };
    const resultado = { codigo, consultaId: id, packNombre: pack.nombre, dron: !!d.dron, fecha: d.fecha, total };
    return {
      ok: true, entidad: id, resultado,
      cambios: { consultas: [...estado.consultas, consulta] },
      eventos: [{ tipo: 'CONSULTA_CREADA', entidad: id, estadoAnterior: null, estadoNuevo: 'Nueva', efecto: { codigo, total } }],
    };
  },

  CREAR_PROPUESTA(estado, cmd) {
    const { consultaId, fecha, motivo } = cmd.datos;
    const consulta = estado.consultas.find((c) => c.id === consultaId);
    if (!consulta) return rechazo('REFERENCIA', 'La consulta no existe.');
    if (!motivo?.trim()) return rechazo('DATOS_INVALIDOS', 'Indicá el motivo del cambio.');
    const errorFecha = validarFecha(fecha);
    if (errorFecha) return rechazo('DATOS_INVALIDOS', errorFecha);
    if (fecha === fechaVigente(consulta, estado.ajustes)) return rechazo('DATOS_INVALIDOS', 'La fecha propuesta es igual a la vigente.');
    if (estado.propuestas.some((p) => p.registro === consultaId && p.decision === 'pendiente')) {
      return rechazo('PENDIENTE', 'Esta consulta ya tiene una propuesta pendiente. Decidila antes de crear otra.');
    }
    const id = 'prop-' + cmd.id;
    const propuesta = {
      id, registro: consultaId, versionPartida: versionConsulta(consultaId, estado.ajustes),
      cambios: { fecha }, motivo: motivo.trim(), creador: cmd.actor, creadaEn: cmd.instante,
      decision: 'pendiente', decisor: null, decididaEn: null, motivoDecision: null,
    };
    return {
      ok: true, entidad: id, resultado: { propuestaId: id },
      cambios: { propuestas: [...estado.propuestas, propuesta] },
      eventos: [{ tipo: 'PROPUESTA_CREADA', entidad: id, estadoAnterior: null, estadoNuevo: 'pendiente', efecto: { consultaId, fecha } }],
    };
  },

  DECIDIR_PROPUESTA(estado, cmd) {
    const { propuestaId, decision, motivo } = cmd.datos;
    const p = estado.propuestas.find((x) => x.id === propuestaId);
    if (!p) return rechazo('REFERENCIA', 'La propuesta no existe.');
    if (p.decision !== 'pendiente') return rechazo('ESTADO', `Esta propuesta ya fue ${p.decision}.`);
    if (!['aprobada', 'rechazada'].includes(decision)) return rechazo('DATOS_INVALIDOS', 'Decisión desconocida.');
    if (p.creador === cmd.actor) return rechazo('ACTOR', 'Quien crea una propuesta no puede decidirla. Cambiá de actor.');
    const consulta = estado.consultas.find((c) => c.id === p.registro);
    if (!consulta) return rechazo('REFERENCIA', 'La consulta de la propuesta no existe.');

    const motivoDecision = motivo?.trim() || null;
    const propuestas = estado.propuestas.map((x) =>
      x.id === p.id ? { ...x, decision, decisor: cmd.actor, decididaEn: cmd.instante, motivoDecision } : x
    );
    const eventos = [{
      tipo: 'PROPUESTA_DECIDIDA', entidad: p.id, estadoAnterior: 'pendiente', estadoNuevo: decision,
      efecto: { consultaId: p.registro }, motivo: motivoDecision,
    }];
    let ajustes = estado.ajustes;
    if (decision === 'aprobada') {
      if (versionConsulta(p.registro, estado.ajustes) !== p.versionPartida) {
        return rechazo('CONFLICTO', 'La consulta cambió desde que se hizo esta propuesta. Rechazala y creá una nueva.');
      }
      const errorFecha = validarFecha(p.cambios.fecha);
      if (errorFecha) return rechazo('DATOS_INVALIDOS', errorFecha);
      const anterior = fechaVigente(consulta, estado.ajustes);
      const ajuste = {
        id: 'aj-' + cmd.id, consultaId: p.registro, propuestaId: p.id, campo: 'fecha',
        anterior, nuevo: p.cambios.fecha, motivo: p.motivo, aplicadoEn: cmd.instante, autorizadoPor: cmd.actor,
      };
      ajustes = [...ajustes, ajuste];
      eventos.push({
        tipo: 'AJUSTE_APLICADO', entidad: ajuste.id, estadoAnterior: anterior, estadoNuevo: ajuste.nuevo,
        efecto: { consultaId: p.registro, campo: 'fecha' }, motivo: p.motivo,
      });
    }
    return { ok: true, entidad: p.id, resultado: { propuestaId: p.id, decision }, cambios: { propuestas, ajustes }, eventos };
  },

  ACTUALIZAR_PRECIO(estado, cmd) {
    const { item, precio } = cmd.datos;
    if (!ITEMS_PRECIO.includes(item)) return rechazo('DATOS_INVALIDOS', 'Ese ítem no existe en la lista de precios.');
    if (!Number.isInteger(precio) || precio <= 0) return rechazo('DATOS_INVALIDOS', 'El precio tiene que ser un número entero mayor que cero.');
    const esExtra = item === 'dron';
    const anterior = esExtra ? estado.precios.extras.dron : estado.precios.packs[item];
    if (anterior === precio) return rechazo('DATOS_INVALIDOS', 'Ese ya es el precio vigente.');
    const precios = {
      version: estado.precios.version + 1,
      packs: esExtra ? estado.precios.packs : { ...estado.precios.packs, [item]: precio },
      extras: esExtra ? { ...estado.precios.extras, dron: precio } : estado.precios.extras,
    };
    return {
      ok: true, entidad: 'precio:' + item, resultado: { item, precio, version: precios.version },
      cambios: { precios },
      eventos: [{ tipo: 'PRECIO_ACTUALIZADO', entidad: 'precio:' + item, estadoAnterior: anterior, estadoNuevo: precio, efecto: { version: precios.version } }],
    };
  },
};

export function ejecutar(estado, cmd) {
  if (!cmd || typeof cmd.id !== 'string' || !cmd.id) return rechazo('COMANDO_INVALIDO', 'La operación no tiene id.');

  const previo = estado.comandos.find((c) => c.id === cmd.id);
  if (previo) {
    if (previo.tipo !== cmd.tipo || previo.huella !== huella(cmd.datos)) {
      return rechazo('ID_REUTILIZADO', 'Ese id de operación ya se usó con otros datos. No se guardó nada.');
    }
    if (previo.estado !== 'aplicado') return rechazo('YA_RECHAZADO', previo.motivo || 'Esa operación ya había sido rechazada.');
    return { ok: true, repetido: true, estado, resultado: previo.resultado };
  }

  if (cmd.revisionEsperada !== estado.revision) {
    return rechazo('CONFLICTO', `Los datos cambiaron mientras revisabas (esperabas la revisión ${cmd.revisionEsperada} y la vigente es ${estado.revision}). Revisá y confirmá de nuevo.`);
  }

  const manejador = MANEJADORES[cmd.tipo];
  if (!manejador) return rechazo('TIPO_DESCONOCIDO', `No existe la operación ${cmd.tipo}.`);

  const r = manejador(estado, cmd);
  if (!r.ok) return r;

  const revision = estado.revision + 1;
  const eventos = r.eventos.map((ev, i) => ({
    id: `ev-${cmd.id}-${i + 1}`, comando: cmd.id, revision, instante: cmd.instante, motivo: null, ...ev,
  }));
  const registro = {
    id: cmd.id, tipo: cmd.tipo, entidad: r.entidad, actor: cmd.actor, instante: cmd.instante,
    revisionEsperada: cmd.revisionEsperada, datos: cmd.datos, huella: huella(cmd.datos),
    estado: 'aplicado', resultado: r.resultado, motivo: null,
  };
  return {
    ok: true,
    resultado: r.resultado,
    estado: {
      ...estado, ...r.cambios, revision,
      eventos: [...estado.eventos, ...eventos],
      comandos: [...estado.comandos, registro],
    },
  };
}
