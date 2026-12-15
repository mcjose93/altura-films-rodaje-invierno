import { describe, it, expect } from 'vitest';
import { semilla, copiaV1DeEjemplo } from './semilla.js';
import { ejecutar } from './motor.js';
import { validarFecha, calcularPrecio, fechaVigente, mesesDeVentana } from './reglas.js';
import { crearAlmacen, crearMemoria, interpretar, validarEstado, CLAVE } from './almacen.js';
import { confirmar, restaurar } from './servicio.js';
import { indicadores, conciliar, exportarCSV } from './conciliacion.js';

const RELOJ = '2026-12-20T15:00:00.000Z';

const datos = (extra = {}) => ({
  pack: 'alojamiento', dron: true, fecha: '2027-04-13', establecimiento: 'Cabañas Prueba',
  tipo: 'Complejo de cabañas', localidad: 'Villa La Angostura', email: 'prueba@ejemplo.test',
  comentario: '', precioAceptado: 1280000, ...extra,
});

const crear = (estado, extra = {}) => ({
  id: 'op-prueba-1', tipo: 'CREAR_CONSULTA', actor: 'demo:visitante', instante: RELOJ,
  revisionEsperada: estado.revision, datos: datos(), ...extra,
});

describe('Rodaje de invierno y límites de temporada', () => {
  it('rechaza un domingo dentro de la temporada sin tocar el estado', () => {
    const e = semilla();
    expect(validarFecha('2027-04-18')).toMatch(/domingo/i);
    const r = ejecutar(e, crear(e, { datos: datos({ fecha: '2027-04-18' }) }));
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/domingo/i);
    expect(e).toEqual(semilla());
  });

  it('una fecha válida conserva su precio confirmado aunque cambie el valor del pack', () => {
    let e = semilla();
    const r1 = ejecutar(e, crear(e));
    expect(r1.ok).toBe(true);
    expect(r1.resultado.codigo).toBe('C-003');
    e = r1.estado;

    const r2 = ejecutar(e, {
      id: 'op-precio', tipo: 'ACTUALIZAR_PRECIO', actor: 'demo:productora', instante: RELOJ,
      revisionEsperada: e.revision, datos: { item: 'alojamiento', precio: 1300000 },
    });
    expect(r2.ok).toBe(true);
    e = r2.estado;

    const c = e.consultas.find((x) => x.codigo === 'C-003');
    expect(c.precioCongelado.total).toBe(1280000);
    expect(c.precioCongelado.pack).toBe(1100000);
    expect(calcularPrecio('alojamiento', true, e.precios)).toBe(1480000);

    const viejo = ejecutar(e, crear(e, { id: 'op-prueba-2' }));
    expect(viejo.codigo).toBe('PRECIO_CAMBIADO');
  });

  it('respeta los límites inclusivos de la ventana', () => {
    expect(validarFecha('2027-04-01')).toBeNull();
    expect(validarFecha('2027-06-15')).toBeNull();
    expect(validarFecha('2027-03-31')).toMatch(/fuera de la ventana/);
    expect(validarFecha('2027-06-16')).toMatch(/fuera de la ventana/);
    expect(validarFecha('2027-02-30')).toMatch(/válida/);
  });

  it('numera de forma correlativa a partir de las guardadas', () => {
    let e = semilla();
    e = ejecutar(e, crear(e)).estado;
    const r = ejecutar(e, crear(e, { id: 'op-prueba-2', datos: datos({ establecimiento: 'Otro lugar' }) }));
    expect(r.resultado.codigo).toBe('C-004');
  });
});

describe('Idempotencia y revisiones', () => {
  it('el mismo id con los mismos datos produce un solo efecto y el mismo resultado', () => {
    const e = semilla();
    const cmd = crear(e);
    const a = ejecutar(e, cmd);
    const b = ejecutar(a.estado, cmd);
    expect(b.repetido).toBe(true);
    expect(b.resultado).toEqual(a.resultado);
    expect(b.estado).toBe(a.estado);
    expect(a.estado.consultas).toHaveLength(3);
  });

  it('el mismo id con otros datos se rechaza sin escrituras', () => {
    const e = semilla();
    const cmd = crear(e);
    const a = ejecutar(e, cmd);
    const otro = ejecutar(a.estado, { ...cmd, datos: datos({ localidad: 'Bariloche' }) });
    expect(otro.ok).toBe(false);
    expect(otro.codigo).toBe('ID_REUTILIZADO');
    expect(otro.estado).toBeUndefined();
  });

  it('una revisión desactualizada da conflicto y no escribe; al actualizarla funciona', () => {
    const e = semilla();
    const r = ejecutar(e, crear(e, { revisionEsperada: 4 }));
    expect(r.codigo).toBe('CONFLICTO');
    expect(e).toEqual(semilla());
    expect(ejecutar(e, crear(e, { id: 'op-prueba-2' })).ok).toBe(true);
  });
});

describe('Persistencia y recuperación', () => {
  it('un fallo real del adaptador conserva el estado y reintentar guarda una sola vez', () => {
    const memoria = crearMemoria();
    const almacen = crearAlmacen(memoria);
    const e = semilla();
    almacen.guardar(e);
    const antes = memoria.getItem(CLAVE);

    const roto = crearAlmacen({ ...memoria, setItem() { throw new Error('QuotaExceededError'); } });
    const cmd = crear(e);
    const r = confirmar(e, cmd, roto);
    expect(r.ok).toBe(false);
    expect(r.codigo).toBe('GUARDADO');
    expect(r.estado).toBe(e);
    expect(memoria.getItem(CLAVE)).toBe(antes);

    expect(confirmar(e, cmd, almacen).ok).toBe(true);
    expect(confirmar(e, cmd, almacen).repetido).toBe(true);

    const guardado = JSON.parse(memoria.getItem(CLAVE));
    expect(guardado.consultas.filter((x) => x.codigo === 'C-003')).toHaveLength(1);
    expect(guardado.comandos.filter((x) => x.id === cmd.id)).toHaveLength(1);
  });

  it('migrar una copia v1 válida conserva ids, cantidades y precios', () => {
    const v1 = copiaV1DeEjemplo();
    const l = interpretar(JSON.stringify(v1));
    expect(l.tipo).toBe('ok');
    expect(l.migrado).toBe(true);
    expect(l.estado.schemaVersion).toBe(2);
    expect(l.estado.revision).toBe(1);
    expect(l.estado.eventos).toEqual([]);
    expect(l.estado.comandos).toEqual([]);
    expect(l.estado.consultas.map((c) => c.id)).toEqual(v1.consultas.map((c) => c.id));
    expect(l.estado.consultas.map((c) => c.precioCongelado.total)).toEqual(v1.consultas.map((c) => c.precioCongelado.total));
    expect(l.estado.precios).toEqual(v1.precios);
  });

  it('una copia con referencia inexistente, truncada o con ids duplicados no toca el estado previo', () => {
    const memoria = crearMemoria();
    const almacen = crearAlmacen(memoria);
    almacen.guardar(semilla());
    const antes = memoria.getItem(CLAVE);

    const conReferenciaRota = semilla();
    conReferenciaRota.propuestas[0] = { ...conReferenciaRota.propuestas[0], registro: 'cons-inexistente' };
    expect(restaurar(JSON.stringify(conReferenciaRota), almacen).ok).toBe(false);

    const texto = JSON.stringify(semilla());
    expect(restaurar(texto.slice(0, Math.floor(texto.length / 2)), almacen).ok).toBe(false);

    const duplicada = semilla();
    duplicada.consultas = [duplicada.consultas[0], duplicada.consultas[0]];
    expect(restaurar(JSON.stringify(duplicada), almacen).ok).toBe(false);

    expect(memoria.getItem(CLAVE)).toBe(antes);
  });
});

describe('Propuestas, ajustes y conciliación', () => {
  it('la semilla trae 6 comandos: 5 aplicados consecutivos y 1 rechazado sin evento', () => {
    const e = semilla();
    expect(validarEstado(e)).toBeNull();
    expect(e.comandos).toHaveLength(6);
    const aplicados = e.comandos.filter((c) => c.estado === 'aplicado');
    expect(aplicados.map((c) => c.revisionEsperada)).toEqual([0, 1, 2, 3, 4]);
    expect(e.eventos.map((ev) => ev.revision)).toEqual([1, 2, 3, 4, 5]);
    const rechazado = e.comandos.find((c) => c.estado === 'rechazado');
    expect(e.eventos.some((ev) => ev.comando === rechazado.id)).toBe(false);
    expect(new Set(e.propuestas.map((p) => p.decision))).toEqual(new Set(['pendiente', 'rechazada']));
  });

  it('quien crea no decide; una aprobación crea un ajuste vinculado sin reescribir la consulta', () => {
    let e = semilla();
    const pendiente = e.propuestas.find((p) => p.decision === 'pendiente');
    const base = {
      id: 'op-decidir', tipo: 'DECIDIR_PROPUESTA', instante: RELOJ, revisionEsperada: e.revision,
      datos: { propuestaId: pendiente.id, decision: 'aprobada' },
    };
    expect(ejecutar(e, { ...base, actor: pendiente.creador }).codigo).toBe('ACTOR');

    const r = ejecutar(e, { ...base, actor: 'demo:revisora' });
    expect(r.ok).toBe(true);
    e = r.estado;
    const c = e.consultas.find((x) => x.id === pendiente.registro);
    expect(c.fecha).toBe('2027-04-13');
    expect(fechaVigente(c, e.ajustes)).toBe('2027-04-20');
    expect(e.ajustes[0].propuestaId).toBe(pendiente.id);
    expect(c.precioCongelado.total).toBe(1100000);
  });

  it('sin datos no hay 0% ni promedio 0, y los totales concilian con eventos y exportación', () => {
    expect(indicadores([])).toEqual({ cantidad: 0, porcentajeDron: null, promedio: null, suma: null });
    const e = semilla();
    const k = conciliar(e, e.consultas);
    expect(k.desdeRegistros).toBe(1780000);
    expect(k.diferencia).toBe(0);
    const csv = exportarCSV(e.consultas, e.ajustes);
    expect(csv.trim().split('\r\n').pop()).toContain('1780000');
  });
});

describe('Calendario visual', () => {
  it('coincide con la validación: un día es hábil solo si validarFecha lo acepta', () => {
    const meses = mesesDeVentana();
    expect(meses.map((m) => m.mes)).toEqual([4, 5, 6]);
    const dias = meses.flatMap((m) => m.dias);
    for (const d of dias) {
      expect(d.estado === 'habil').toBe(validarFecha(d.iso) === null);
    }
    expect(dias.filter((d) => d.estado === 'cerrado')).toHaveLength(11);
    expect(dias.filter((d) => d.estado === 'habil')).toHaveLength(65);
    expect(meses[0].primero).toBe(3); // el 1/4/2027 es jueves
    expect(dias.find((d) => d.iso === '2027-06-15').estado).toBe('habil');
    expect(dias.find((d) => d.iso === '2027-06-16').estado).toBe('fuera');
  });
});
