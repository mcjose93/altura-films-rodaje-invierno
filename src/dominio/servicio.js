import { ejecutar } from './motor.js';
import { interpretar } from './almacen.js';

export function confirmar(estadoActual, cmd, almacen) {
  let base = estadoActual;
  try {
    const leido = almacen.leer();
    if (leido.tipo === 'ok' && leido.estado.revision !== base.revision) base = leido.estado;
  } catch {
    /* si no se puede leer, seguimos con el estado en memoria */
  }

  const r = ejecutar(base, cmd);
  if (!r.ok || r.repetido) return { ...r, estado: base };

  try {
    almacen.guardar(r.estado);
  } catch {
    return {
      ok: false,
      codigo: 'GUARDADO',
      error: 'No pudimos guardar en este navegador. No se perdió nada de lo que escribiste: probá de nuevo.',
      estado: base,
    };
  }
  return r;
}

export function restaurar(texto, almacen) {
  const leido = interpretar(texto);
  if (leido.tipo !== 'ok') return { ok: false, error: leido.error };
  try {
    almacen.guardar(leido.estado);
  } catch {
    return { ok: false, error: 'No pudimos guardar la copia restaurada. El estado anterior sigue intacto.' };
  }
  return { ok: true, estado: leido.estado, migrado: leido.migrado };
}
