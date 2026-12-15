import { useCallback, useState } from 'react';
import { crearAlmacen, crearMemoria } from './dominio/almacen.js';
import { semilla } from './dominio/semilla.js';
import { confirmar, restaurar } from './dominio/servicio.js';

function iniciar() {
  let storage;
  let aviso = null;
  try {
    const prueba = '__altura_films_prueba';
    localStorage.setItem(prueba, '1');
    localStorage.removeItem(prueba);
    storage = localStorage;
  } catch {
    storage = crearMemoria();
    aviso = 'Este navegador no permite guardar datos. Lo que envíes queda solo mientras esta pestaña esté abierta.';
  }
  const almacen = crearAlmacen(storage);
  const leido = almacen.leer();

  if (leido.tipo === 'vacio') {
    const inicial = semilla();
    try { almacen.guardar(inicial); } catch { /* se sigue en memoria */ }
    return { almacen, estado: inicial, aviso, bloqueo: null };
  }
  if (leido.tipo === 'invalido') {
    return { almacen, estado: semilla(), aviso, bloqueo: leido.error };
  }
  if (leido.migrado) {
    try { almacen.guardar(leido.estado); } catch { /* la copia v1 queda intacta */ }
  }
  return { almacen, estado: leido.estado, aviso, bloqueo: null };
}

export function useDominio() {
  const [inicio] = useState(iniciar);
  const { almacen } = inicio;
  const [estado, setEstado] = useState(inicio.estado);
  const [bloqueo, setBloqueo] = useState(inicio.bloqueo);
  const [fallaSimulada, setFallaSimulada] = useState(false);

  const despachar = useCallback((cmd) => {
    if (bloqueo) {
      return { ok: false, codigo: 'BLOQUEADO', error: 'La copia guardada en este navegador está dañada. Resolvelo desde el panel antes de guardar.' };
    }
    const r = confirmar(estado, cmd, almacen);
    if (r.estado && r.estado !== estado) setEstado(r.estado);
    return r;
  }, [estado, bloqueo, almacen]);

  const cambiarFalla = (valor) => {
    almacen.fallaSimulada = valor;
    setFallaSimulada(valor);
  };

  const restaurarCopia = (texto) => {
    const r = restaurar(texto, almacen);
    if (r.ok) { setEstado(r.estado); setBloqueo(null); }
    return r;
  };

  const descartarCopiaDanada = () => {
    const inicial = semilla();
    try { almacen.guardar(inicial); } catch {
      return { ok: false, error: 'No pudimos guardar. La copia dañada sigue intacta.' };
    }
    setEstado(inicial);
    setBloqueo(null);
    return { ok: true };
  };

  return { estado, aviso: inicio.aviso, bloqueo, despachar, fallaSimulada, cambiarFalla, restaurarCopia, descartarCopiaDanada };
}
