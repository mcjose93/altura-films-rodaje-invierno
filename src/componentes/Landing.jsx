import { PACKS, CALENDARIO, FOTOS_ADICIONALES } from '../dominio/catalogo.js';
import { formatoPesos, nombreMes } from '../dominio/formato.js';
import { mesesDeVentana } from '../dominio/reglas.js';
import { Contenedor, Antetitulo, Cordillera, Cielo, Montanas, Icono } from './ui.jsx';

export function Cabecera({ ir }) {
  return (
    <header className="bg-noche">
      <Contenedor className="flex h-16 items-center justify-between">
        <a
          href="#"
          className="font-titulo text-lg tracking-[0.18em] text-nieve"
          onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        >
          ALTURA<span className="text-niebla">·</span>FILMS
        </a>
        <nav aria-label="Secciones" className="flex items-center gap-6 text-sm">
          <button className="hidden cursor-pointer text-niebla hover:text-nieve sm:inline" onClick={() => ir('packs')}>Packs</button>
          <button className="hidden cursor-pointer text-niebla hover:text-nieve sm:inline" onClick={() => ir('ventana')}>Ventana</button>
          <button className="btn-ambar !px-4 !py-2 !text-sm" onClick={() => ir('consulta')}>Pedí tu pack</button>
        </nav>
      </Contenedor>
    </header>
  );
}

export function Portada({ ir }) {
  return (
    <section className="relative overflow-hidden bg-linear-to-b from-noche via-lago via-70% to-piedra text-nieve">
      <Cielo />
      <Montanas className="absolute inset-x-0 bottom-0 h-[300px] w-full sm:h-[440px]" />
      <Contenedor className="relative z-10 pt-14 pb-48 sm:pt-20 sm:pb-72">
        <Antetitulo claro>TEMPORADA DE INVIERNO 2027</Antetitulo>
        <h1 className="max-w-2xl font-titulo text-[40px] leading-[1.02] font-medium sm:text-6xl lg:text-7xl">
          Tu lugar. Su mejor momento. En pantalla.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-niebla">
          Video y foto para alojamientos y gastronomía de montaña. Filmamos en otoño para que llegues a las vacaciones con material nuevo.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button className="btn-ambar" onClick={() => ir('packs')}>Ver los packs</button>
          <button className="btn-borde border-niebla text-nieve hover:bg-white/10" onClick={() => ir('ventana')}>Cuándo filmamos</button>
        </div>
      </Contenedor>
    </section>
  );
}

export function Packs({ precios, elegirPack }) {
  return (
    <section id="packs" className="scroll-mt-4 pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Contenedor>
        <Antetitulo>PACKS</Antetitulo>
        <h2 className="font-titulo text-3xl font-medium sm:text-4xl">Tres formas de mostrarte.</h2>
        <p className="mt-3 max-w-xl text-piedra">Precio cerrado por pack. Elegí el tuyo y contanos cuándo podemos ir.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PACKS.map((p) => (
            <article key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-niebla bg-nieve">
              <div className="relative h-36" style={{ background: `linear-gradient(165deg, ${p.tono[0]}, ${p.tono[1]})` }}>
                <span className="absolute top-5 left-6 grid h-12 w-12 place-items-center rounded-full bg-white/12 text-nieve ring-1 ring-white/25">
                  <Icono nombre={p.id === 'reel' ? 'reel' : p.id} className="h-6 w-6" />
                </span>
                <span className="absolute top-7 right-6 text-xs tracking-[0.2em] text-niebla">{p.jornada.split(' · ')[1].toUpperCase()}</span>
                <Cordillera relleno="#FFFFFF" className="absolute inset-x-0 bottom-0 h-16 w-full" />
              </div>
              <div className="flex flex-1 flex-col p-6 pt-4">
                <h3 className="font-titulo text-2xl font-medium">{p.nombre}</h3>
                <p className="mt-1 text-sm text-piedra">{p.jornada}</p>
                <ul className="mt-4 mb-6 list-disc space-y-1 pl-5 text-[15px]">
                  {p.incluye.map((i) => <li key={i}>{i}</li>)}
                </ul>
                <p className="mt-auto font-titulo text-3xl text-lago">{formatoPesos(precios.packs[p.id])}</p>
                <p className="mt-1 text-xs text-piedra">Rodaje del 1/4 al 15/6, de lunes a sábado</p>
                <button className="btn-ambar mt-5 w-full" onClick={() => elegirPack(p.id)} aria-label={`Quiero mi pack: ${p.nombre}`}>
                  Quiero mi pack
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8 grid gap-4 rounded-xl bg-niebla px-5 py-5 text-[15px] sm:grid-cols-2 sm:items-center">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lago text-nieve"><Icono nombre="dron" /></span>
            <p>Extra: toma aérea con dron<br /><span className="font-medium text-lago">{formatoPesos(precios.extras.dron)}</span></p>
          </div>
          <p className="text-piedra">Fotos adicionales: bloque de {FOTOS_ADICIONALES.cantidad} por {formatoPesos(FOTOS_ADICIONALES.precio)}. Pedilo en el comentario.</p>
        </div>
      </Contenedor>
    </section>
  );
}

export function Pasos() {
  const pasos = [
    ['1', 'Elegí tu pack', 'Tocá «Quiero mi pack» en el que te sirva. Si querés toma aérea, sumá el dron.'],
    ['2', 'Marcá la fecha', 'Elegí un día de lunes a sábado entre el 1 de abril y el 15 de junio.'],
    ['3', 'Recibí tu código', 'Te mostramos el resumen con el precio estimado y tu código de consulta.'],
  ];
  return (
    <section className="bg-noche py-16 text-nieve sm:py-24">
      <Contenedor>
        <Antetitulo claro>CÓMO FUNCIONA</Antetitulo>
        <h2 className="font-titulo text-3xl font-medium sm:text-4xl">Tres pasos y listo.</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-3">
          {pasos.map(([n, titulo, texto]) => (
            <li key={n} className="relative border-t border-white/20 pt-5">
              <span className="font-titulo text-6xl leading-none text-white/20" aria-hidden="true">{n}</span>
              <h3 className="mt-3 font-titulo text-2xl font-medium">{titulo}</h3>
              <p className="mt-2 text-niebla">{texto}</p>
            </li>
          ))}
        </ol>
      </Contenedor>
    </section>
  );
}

const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const NOMBRES_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

function Mes({ m }) {
  const celdas = [...Array(m.primero).fill(null), ...m.dias];
  while (celdas.length % 7) celdas.push(null);
  const filas = [];
  for (let i = 0; i < celdas.length; i += 7) filas.push(celdas.slice(i, i + 7));
  const { inicio, fin } = CALENDARIO.ventana;
  return (
    <table className="w-full border-separate border-spacing-y-1 text-center text-sm">
      <caption className="mb-2 text-left font-titulo text-xl font-medium capitalize">{nombreMes(m.mes)} {m.anio}</caption>
      <thead>
        <tr>
          {DIAS_CORTOS.map((d, i) => (
            <th key={d} scope="col" className="pb-1 text-xs font-normal text-piedra" abbr={NOMBRES_DIA[i]}>{d}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {filas.map((fila, i) => (
          <tr key={i}>
            {fila.map((d, j) => (
              <td key={j} className="p-0">
                {d && (
                  <span
                    className={
                      'inline-grid h-8 w-8 place-items-center rounded-full ' +
                      (d.estado === 'habil'
                        ? d.iso === inicio || d.iso === fin ? 'bg-lago text-nieve' : 'bg-niebla'
                        : d.estado === 'cerrado' ? 'text-piedra line-through decoration-piedra/70' : 'text-[#A9B6C0]')
                    }
                  >
                    {d.dia}
                    {d.estado === 'cerrado' && <span className="sr-only"> (domingo, sin rodaje)</span>}
                    {d.estado === 'fuera' && <span className="sr-only"> (fuera de la ventana)</span>}
                  </span>
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Ventana() {
  const datos = [
    ['1/4 – 15/6', 'Filmamos del 1 de abril al 15 de junio de 2027.'],
    ['Lun a sáb', 'Los domingos el equipo no filma.'],
    [`${CALENDARIO.rodajesPorSemana} por semana`, 'Hasta tres rodajes semanales. Cuanto antes consultes, mejor.'],
  ];
  const meses = mesesDeVentana();
  return (
    <section id="ventana" className="scroll-mt-4 bg-niebla pt-6 pb-16 sm:pt-10 sm:pb-24">
      <Contenedor>
        <Antetitulo>VENTANA DE RODAJE</Antetitulo>
        <h2 className="font-titulo text-3xl font-medium sm:text-4xl">La luz de otoño no espera.</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {datos.map(([titulo, texto]) => (
            <div key={titulo}>
              <p className="font-titulo text-4xl text-lago">{titulo}</p>
              <p className="mt-2 text-piedra">{texto}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 rounded-2xl bg-nieve p-5 sm:p-8">
          <div className="grid gap-8 sm:grid-cols-3">
            {meses.map((m) => <Mes key={`${m.anio}-${m.mes}`} m={m} />)}
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-niebla pt-4 text-xs text-piedra">
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-niebla ring-1 ring-[#C9D4DC]" aria-hidden="true" />Se puede filmar</li>
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-lago" aria-hidden="true" />Primer y último día de la ventana</li>
            <li className="flex items-center gap-2"><span className="line-through decoration-piedra">12</span>Domingo: sin rodaje</li>
            <li className="flex items-center gap-2"><span className="text-[#A9B6C0]">12</span>Fuera de la ventana</li>
          </ul>
        </div>
      </Contenedor>
    </section>
  );
}

export function Cierre({ ir }) {
  return (
    <footer className="bg-noche text-niebla">
      <Contenedor className="py-16 text-center sm:py-24">
        <p className="font-titulo text-3xl text-nieve sm:text-5xl">Antes del invierno, tu lugar en pantalla.</p>
        <button className="btn-ambar mt-8" onClick={() => ir('consulta')}>Quiero mi pack</button>
        <div className="mt-14 flex flex-col items-center gap-3 text-xs text-[#9FB0BD] sm:flex-row sm:justify-between">
          <span>Altura Films · Precios de ejemplo en pesos argentinos. Demo con datos sintéticos.</span>
          <a href="#panel" className="underline underline-offset-4 hover:text-nieve">Panel de la productora (demo)</a>
        </div>
      </Contenedor>
    </footer>
  );
}
