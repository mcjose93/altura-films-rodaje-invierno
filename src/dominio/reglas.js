import { CALENDARIO, PACKS } from './catalogo.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function diaSemana(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function esFechaReal(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d));
  return f.getUTCFullYear() === y && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

export function validarFecha(iso, cal = CALENDARIO) {
  if (!iso || !ISO.test(iso) || !esFechaReal(iso)) return 'Elegí una fecha tentativa válida.';
  if (iso < cal.ventana.inicio || iso > cal.ventana.fin) {
    return 'Esa fecha queda fuera de la ventana de rodaje: del 1 de abril al 15 de junio de 2027.';
  }
  if (cal.diasCerrados.includes(diaSemana(iso))) {
    return 'Los domingos el equipo no filma. Elegí un día de lunes a sábado.';
  }
  return null;
}

export function calcularPrecio(packId, dron, precios) {
  const base = precios.packs[packId];
  if (typeof base !== 'number') return null;
  return base + (dron ? precios.extras.dron : 0);
}

export function validarConsulta(d, cal = CALENDARIO) {
  const e = {};
  if (!PACKS.some((p) => p.id === d.pack)) e.pack = 'Elegí un pack.';
  const errorFecha = validarFecha(d.fecha, cal);
  if (errorFecha) e.fecha = errorFecha;
  if (!d.establecimiento?.trim()) e.establecimiento = 'Contanos cómo se llama tu lugar.';
  if (!d.tipo) e.tipo = 'Elegí el tipo de lugar.';
  if (!d.localidad?.trim()) e.localidad = 'Indicá la localidad.';
  if (!EMAIL.test(d.email?.trim() ?? '')) e.email = 'Revisá el email: falta algo.';
  return e;
}

export function siguienteCodigo(consultas) {
  const numeros = consultas
    .map((c) => Number.parseInt(String(c.codigo).slice(2), 10))
    .filter(Number.isFinite);
  const maximo = numeros.length ? Math.max(...numeros) : 0;
  return 'C-' + String(maximo + 1).padStart(3, '0');
}

export function huella(v) {
  if (Array.isArray(v)) return '[' + v.map(huella).join(',') + ']';
  if (v && typeof v === 'object') {
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + huella(v[k])).join(',') + '}';
  }
  return JSON.stringify(v ?? null);
}

export function versionConsulta(consultaId, ajustes) {
  return 1 + ajustes.filter((a) => a.consultaId === consultaId).length;
}

export function fechaVigente(consulta, ajustes) {
  const propios = ajustes.filter((a) => a.consultaId === consulta.id && a.campo === 'fecha');
  return propios.length ? propios[propios.length - 1].nuevo : consulta.fecha;
}

export function mesesDeVentana(cal = CALENDARIO) {
  const [yi, mi] = cal.ventana.inicio.split('-').map(Number);
  const [yf, mf] = cal.ventana.fin.split('-').map(Number);
  const dos = (n) => String(n).padStart(2, '0');
  const meses = [];
  let y = yi;
  let m = mi;
  while (y < yf || (y === yf && m <= mf)) {
    const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const primero = (diaSemana(`${y}-${dos(m)}-01`) + 6) % 7; // lunes = 0
    const dias = [];
    for (let d = 1; d <= total; d++) {
      const iso = `${y}-${dos(m)}-${dos(d)}`;
      let estado = 'habil';
      if (iso < cal.ventana.inicio || iso > cal.ventana.fin) estado = 'fuera';
      else if (cal.diasCerrados.includes(diaSemana(iso))) estado = 'cerrado';
      dias.push({ iso, dia: d, estado });
    }
    meses.push({ anio: y, mes: m, primero, dias });
    if (m === 12) { y += 1; m = 1; } else { m += 1; }
  }
  return meses;
}
