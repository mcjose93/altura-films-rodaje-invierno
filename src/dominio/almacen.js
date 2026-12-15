import { PACKS } from './catalogo.js';

export const CLAVE = 'altura-films:estado';
const LISTAS = ['consultas', 'propuestas', 'ajustes', 'comandos', 'eventos'];

export function validarEstado(e) {
  if (!e || typeof e !== 'object') return 'La copia no tiene el formato esperado.';
  if (e.schemaVersion !== 2) return 'La versión de la copia es desconocida.';
  if (!Number.isInteger(e.revision) || e.revision < 1) return 'La revisión de la copia no es válida.';
  for (const k of LISTAS) if (!Array.isArray(e[k])) return `Falta la lista «${k}»: la copia parece truncada.`;
  if (!e.precios || typeof e.precios.packs !== 'object' || typeof e.precios.extras?.dron !== 'number'
    || !PACKS.every((p) => typeof e.precios.packs[p.id] === 'number')) {
    return 'Faltan precios: la copia parece truncada.';
  }
  const ids = new Set();
  for (const k of LISTAS) {
    for (const x of e[k]) {
      if (!x || typeof x.id !== 'string') return `Hay un registro sin id en «${k}».`;
      if (ids.has(x.id)) return `El id ${x.id} está duplicado.`;
      ids.add(x.id);
    }
  }
  const codigos = new Set();
  for (const c of e.consultas) {
    if (codigos.has(c.codigo)) return `El código ${c.codigo} está duplicado.`;
    codigos.add(c.codigo);
    if (!PACKS.some((p) => p.id === c.pack)) return `La consulta ${c.codigo} apunta a un pack inexistente.`;
    if (typeof c.precioCongelado?.total !== 'number') return `La consulta ${c.codigo} no tiene precio congelado.`;
  }
  const consultas = new Set(e.consultas.map((c) => c.id));
  const propuestas = new Set(e.propuestas.map((p) => p.id));
  const comandos = new Set(e.comandos.map((c) => c.id));
  for (const p of e.propuestas) if (!consultas.has(p.registro)) return `La propuesta ${p.id} apunta a una consulta inexistente.`;
  for (const a of e.ajustes) {
    if (!consultas.has(a.consultaId) || !propuestas.has(a.propuestaId)) return `El ajuste ${a.id} apunta a un registro inexistente.`;
  }
  for (const ev of e.eventos) if (!comandos.has(ev.comando)) return `El evento ${ev.id} apunta a un comando inexistente.`;
  return null;
}

function migrarV1(v1) {
  return {
    schemaVersion: 2,
    revision: 1,
    precios: v1.precios,
    consultas: v1.consultas,
    propuestas: Array.isArray(v1.propuestas) ? v1.propuestas : [],
    ajustes: Array.isArray(v1.ajustes) ? v1.ajustes : [],
    eventos: [],
    comandos: [],
  };
}

export function interpretar(texto) {
  let obj;
  try {
    obj = JSON.parse(texto);
  } catch {
    return { tipo: 'invalido', error: 'La copia está truncada o no es un JSON válido.' };
  }
  let migrado = false;
  if (obj?.schemaVersion === 1) {
    if (!Array.isArray(obj.consultas) || !obj.precios) return { tipo: 'invalido', error: 'La copia v1 está incompleta.' };
    obj = migrarV1(obj);
    migrado = true;
  }
  const error = validarEstado(obj);
  if (error) return { tipo: 'invalido', error };
  return { tipo: 'ok', estado: obj, migrado };
}

export function crearMemoria() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}

export function crearAlmacen(storage, clave = CLAVE) {
  const almacen = {
    fallaSimulada: false,
    leer() {
      const raw = storage.getItem(clave);
      return raw == null ? { tipo: 'vacio' } : interpretar(raw);
    },
    guardar(estado) {
      if (almacen.fallaSimulada) throw new Error('Fallo simulado del adaptador de guardado');
      storage.setItem(clave, JSON.stringify(estado));
    },
  };
  return almacen;
}
