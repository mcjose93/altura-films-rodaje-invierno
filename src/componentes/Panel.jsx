import { useMemo, useRef, useState } from 'react';
import { PACKS, ACTORES, CALENDARIO, nombrePack } from '../dominio/catalogo.js';
import { fechaVigente, validarFecha } from '../dominio/reglas.js';
import { formatoPesos, fechaLarga, fechaCorta, instanteLegible } from '../dominio/formato.js';
import { filtrarConsultas, indicadores, conciliar, exportarCSV } from '../dominio/conciliacion.js';
import { interpretar } from '../dominio/almacen.js';
import { copiaV1DeEjemplo } from '../dominio/semilla.js';
import { nuevoId, descargar } from '../util.js';
import { Contenedor, Aviso } from './ui.jsx';

const NOMBRE_ACTOR = {
  [ACTORES.productora]: 'Productora (demo)',
  [ACTORES.revisora]: 'Revisora (demo)',
  [ACTORES.visitante]: 'Visitante (demo)',
};

const PESTANAS = [
  ['consultas', 'Consultas'],
  ['propuestas', 'Propuestas'],
  ['precios', 'Precios'],
  ['historial', 'Historial'],
  ['conciliacion', 'Conciliación'],
  ['copias', 'Copias'],
];

function Seccion({ id, activa, titulo, descripcion, children }) {
  return (
    <section id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={activa !== id} className="py-8">
      <h2 className="font-titulo text-2xl font-medium">{titulo}</h2>
      {descripcion && <p className="mt-1 max-w-2xl text-sm text-piedra">{descripcion}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Metrica({ etiqueta, valor }) {
  return (
    <div className="rounded-lg bg-niebla p-4">
      <p className="text-xs text-piedra">{etiqueta}</p>
      <p className="mt-1 font-titulo text-2xl text-lago">{valor}</p>
    </div>
  );
}

function FilaConsulta({ c, ajustes, abierta, alternar, proponer }) {
  const [fecha, setFecha] = useState('');
  const [motivo, setMotivo] = useState('');
  const vigente = fechaVigente(c, ajustes);
  const errorFecha = fecha ? validarFecha(fecha) : null;
  const propios = ajustes.filter((a) => a.consultaId === c.id);

  return (
    <li className="rounded-lg border border-niebla p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-titulo text-xl text-lago">
          {c.codigo} <span className="font-sans text-base text-noche">{c.establecimiento}</span>
        </p>
        <p className="font-medium">{formatoPesos(c.precioCongelado.total)}</p>
      </div>
      <p className="mt-1 text-sm text-piedra">
        {c.tipo} · {c.localidad} · {nombrePack(c.pack)}{c.dron ? ' + dron' : ''} · {c.email}
      </p>
      <p className="mt-1 text-sm">
        Fecha vigente: {fechaLarga(vigente)}
        {vigente !== c.fecha && <span className="text-piedra"> (original: {fechaCorta(c.fecha)})</span>}
        {' · '}Estado: {c.estado}
      </p>
      {propios.length > 0 && (
        <ul className="mt-2 text-xs text-piedra">
          {propios.map((a) => (
            <li key={a.id}>Ajuste {a.id}: {fechaCorta(a.anterior)} → {fechaCorta(a.nuevo)} · {a.motivo} · autorizó {NOMBRE_ACTOR[a.autorizadoPor] ?? a.autorizadoPor}</li>
          ))}
        </ul>
      )}
      <button className="mt-3 cursor-pointer text-sm text-lago underline underline-offset-4" onClick={alternar} aria-expanded={abierta}>
        {abierta ? 'Cancelar propuesta' : 'Proponer cambio de fecha'}
      </button>
      {abierta && (
        <form
          className="mt-3 grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end"
          onSubmit={(e) => { e.preventDefault(); if (proponer(c.id, fecha, motivo)) { setFecha(''); setMotivo(''); } }}
        >
          <div>
            <label htmlFor={`pf-${c.id}`} className="mb-1 block text-xs text-piedra">Nueva fecha</label>
            <input id={`pf-${c.id}`} type="date" className="campo" min={CALENDARIO.ventana.inicio} max={CALENDARIO.ventana.fin}
              value={fecha} onChange={(e) => setFecha(e.target.value)} aria-invalid={!!errorFecha} />
          </div>
          <div>
            <label htmlFor={`pm-${c.id}`} className="mb-1 block text-xs text-piedra">Motivo</label>
            <input id={`pm-${c.id}`} className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Pronóstico de nevada" />
          </div>
          <button className="btn-ambar">Crear propuesta</button>
          {errorFecha && <p className="text-sm text-error sm:col-span-3">{errorFecha}</p>}
        </form>
      )}
    </li>
  );
}

function Precios({ precios, actualizar }) {
  const [valores, setValores] = useState({});
  const items = [
    ...PACKS.map((p) => ({ id: p.id, nombre: p.nombre, valor: precios.packs[p.id] })),
    { id: 'dron', nombre: 'Toma aérea con dron', valor: precios.extras.dron },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map((i) => (
        <form
          key={i.id}
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(String(valores[i.id] ?? '').replace(/\D/g, ''));
            if (actualizar(i.id, n)) setValores((v) => ({ ...v, [i.id]: '' }));
          }}
        >
          <div className="flex-1">
            <label htmlFor={`pr-${i.id}`} className="mb-1 block text-xs text-piedra">{i.nombre} · vigente {formatoPesos(i.valor)}</label>
            <input id={`pr-${i.id}`} className="campo" inputMode="numeric" placeholder={String(i.valor)}
              value={valores[i.id] ?? ''} onChange={(e) => setValores((v) => ({ ...v, [i.id]: e.target.value }))} />
          </div>
          <button className="btn-borde">Actualizar</button>
        </form>
      ))}
    </div>
  );
}

export function Panel({ dominio }) {
  const { estado, despachar, bloqueo, aviso, fallaSimulada, cambiarFalla, restaurarCopia, descartarCopiaDanada } = dominio;
  const [actor, setActor] = useState(ACTORES.productora);
  const [filtroPack, setFiltroPack] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [pestana, setPestana] = useState('consultas');
  const enCurso = useRef(false);

  const consultas = useMemo(() => filtrarConsultas(estado.consultas, { pack: filtroPack }), [estado.consultas, filtroPack]);
  const ind = indicadores(consultas);
  const conc = conciliar(estado, consultas);
  const codigoDe = (id) => estado.consultas.find((x) => x.id === id)?.codigo ?? id;

  const ejecutarCmd = (tipo, datos, textoOk) => {
    if (enCurso.current) return false;
    enCurso.current = true;
    const r = despachar({ id: nuevoId('cmd'), tipo, actor, instante: new Date().toISOString(), revisionEsperada: estado.revision, datos });
    enCurso.current = false;
    setMensaje(r.ok ? { tipo: 'ok', texto: textoOk(r.resultado) } : { tipo: 'error', texto: r.error });
    return r.ok;
  };

  const proponer = (consultaId, fecha, motivo) => {
    const ok = ejecutarCmd('CREAR_PROPUESTA', { consultaId, fecha, motivo: motivo.trim() },
      (r) => `Propuesta ${r.propuestaId} creada. La tiene que decidir otra persona.`);
    if (ok) setAbierta(null);
    return ok;
  };

  const decidir = (propuestaId, decision) =>
    ejecutarCmd('DECIDIR_PROPUESTA', { propuestaId, decision },
      (r) => (r.decision === 'aprobada' ? 'Propuesta aprobada: se creó un ajuste vinculado.' : 'Propuesta rechazada.'));

  const actualizarPrecio = (item, precio) =>
    ejecutarCmd('ACTUALIZAR_PRECIO', { item, precio },
      (r) => `Precio actualizado a ${formatoPesos(r.precio)} (versión ${r.version}). Las consultas confirmadas conservan su precio.`);

  const leerArchivo = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    const texto = await archivo.text();
    const leido = interpretar(texto);
    if (leido.tipo !== 'ok') {
      setMensaje({ tipo: 'error', texto: `No restauramos la copia: ${leido.error} El estado actual sigue intacto.` });
      return;
    }
    const seguir = window.confirm(
      `Vas a reemplazar los datos de esta app en este navegador por la copia (${leido.estado.consultas.length} consultas${leido.migrado ? ', migrada de v1 a v2' : ''}). ¿Seguís?`
    );
    if (!seguir) return;
    const r = restaurarCopia(texto);
    setMensaje(r.ok
      ? { tipo: 'ok', texto: `Copia restaurada.${r.migrado ? ' Se migró de v1 a v2 conservando ids y precios.' : ''}` }
      : { tipo: 'error', texto: r.error });
  };

  const descartar = () => {
    if (!window.confirm('Vas a borrar la copia dañada de esta app y cargar los datos de ejemplo. ¿Seguís?')) return;
    const r = descartarCopiaDanada();
    setMensaje(r.ok ? { tipo: 'ok', texto: 'Cargamos los datos de ejemplo.' } : { tipo: 'error', texto: r.error });
  };

  const comandosRecientes = [...estado.comandos].reverse().slice(0, 15);

  return (
    <>
      <header className="bg-noche text-nieve">
        <Contenedor className="flex flex-wrap items-center justify-between gap-3 py-4">
          <p className="font-titulo text-lg tracking-[0.18em]">
            ALTURA<span className="text-niebla">·</span>FILMS
            <span className="ml-3 font-sans text-xs tracking-normal text-niebla">Panel de la productora · demo</span>
          </p>
          <a href="#" className="text-sm text-niebla underline underline-offset-4 hover:text-nieve">Volver a la landing</a>
        </Contenedor>
      </header>

      <main>
        <Contenedor className="py-8">
          <div className="sticky top-0 z-10 bg-nieve pt-2" aria-live="polite">
            <Aviso tipo={mensaje?.tipo === 'ok' ? 'ok' : 'error'}>{mensaje?.texto}</Aviso>
          </div>
          <Aviso tipo="aviso">{aviso}</Aviso>

          {bloqueo && (
            <div className="mb-6 rounded-md bg-[#FBEAE8] px-4 py-3 text-sm text-error" role="alert">
              <p>La copia guardada en este navegador no es válida: {bloqueo} No la modificamos.</p>
              <p className="mt-1">Podés restaurar una copia válida desde «Copias de seguridad» o descartarla.</p>
              <button className="btn-borde mt-3" onClick={descartar}>Descartar copia dañada</button>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-6">
            <div>
              <label htmlFor="actor" className="mb-1 block text-xs text-piedra">Actuar como</label>
              <select id="actor" className="campo w-auto" value={actor} onChange={(e) => setActor(e.target.value)}>
                <option value={ACTORES.productora}>Productora (demo)</option>
                <option value={ACTORES.revisora}>Revisora (demo)</option>
              </select>
            </div>
            <p className="text-sm text-piedra">Revisión vigente: <span className="font-medium text-noche">{estado.revision}</span></p>
            <label className="flex items-center gap-2 text-sm text-piedra">
              <input type="checkbox" className="h-4 w-4 accent-lago" checked={fallaSimulada} onChange={(e) => cambiarFalla(e.target.checked)} />
              Simular fallo de guardado
            </label>
          </div>
          <p className="mt-3 text-xs text-piedra">Perfiles de prueba locales: no son cuentas ni permisos reales. Los datos viven solo en este navegador.</p>

          <div role="tablist" aria-label="Secciones del panel" className="mt-8 flex gap-1 overflow-x-auto border-b border-niebla"
            onKeyDown={(e) => {
              const ids = PESTANAS.map((t) => t[0]);
              const i = ids.indexOf(pestana);
              const sig = e.key === 'ArrowRight' ? ids[(i + 1) % ids.length] : e.key === 'ArrowLeft' ? ids[(i + ids.length - 1) % ids.length] : null;
              if (sig) { e.preventDefault(); setPestana(sig); document.getElementById(`tab-${sig}`)?.focus(); }
            }}>
            {PESTANAS.map(([id, etiqueta]) => (
              <button key={id} id={`tab-${id}`} role="tab" aria-selected={pestana === id} aria-controls={`panel-${id}`} tabIndex={pestana === id ? 0 : -1}
                onClick={() => setPestana(id)}
                className={`-mb-px cursor-pointer whitespace-nowrap border-b-2 px-4 py-3 text-sm ${pestana === id ? 'border-lago font-medium text-lago' : 'border-transparent text-piedra hover:text-noche'}`}>
                {etiqueta}
                {id === 'propuestas' && estado.propuestas.some((p) => p.decision === 'pendiente') && (
                  <span className="ml-2 rounded-full bg-niebla px-2 py-0.5 text-xs text-lago">{estado.propuestas.filter((p) => p.decision === 'pendiente').length}</span>
                )}
              </button>
            ))}
          </div>

          <Seccion id="consultas" activa={pestana} titulo="Consultas" descripcion="Los indicadores se calculan siempre desde los registros, con el filtro aplicado.">
            <div className="mb-5 max-w-xs">
              <label htmlFor="filtro-pack" className="mb-1 block text-xs text-piedra">Filtrar por pack</label>
              <select id="filtro-pack" className="campo" value={filtroPack} onChange={(e) => setFiltroPack(e.target.value)}>
                <option value="">Todos los packs</option>
                {PACKS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metrica etiqueta="Consultas" valor={ind.cantidad} />
              <Metrica etiqueta="Con dron" valor={ind.porcentajeDron == null ? 'Sin datos' : `${ind.porcentajeDron}%`} />
              <Metrica etiqueta="Precio promedio" valor={formatoPesos(ind.promedio)} />
              <Metrica etiqueta="Total estimado" valor={formatoPesos(ind.suma)} />
            </div>
            {consultas.length === 0 ? (
              <p className="mt-6 text-piedra">No hay consultas para este filtro.</p>
            ) : (
              <ul className="mt-6 grid gap-3">
                {consultas.map((c) => (
                  <FilaConsulta
                    key={c.id}
                    c={c}
                    ajustes={estado.ajustes}
                    abierta={abierta === c.id}
                    alternar={() => setAbierta((a) => (a === c.id ? null : c.id))}
                    proponer={proponer}
                  />
                ))}
              </ul>
            )}
          </Seccion>

          <Seccion id="propuestas" activa={pestana} titulo="Propuestas de cambio" descripcion="Quien crea una propuesta no puede decidirla. Al aprobar se crea un ajuste vinculado y la consulta original no se reescribe.">
            {estado.propuestas.length === 0 ? (
              <p className="text-piedra">Todavía no hay propuestas.</p>
            ) : (
              <ul className="grid gap-3">
                {[...estado.propuestas].reverse().map((p) => (
                  <li key={p.id} className="rounded-lg border border-niebla p-4 text-sm">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-medium">{p.id} · {codigoDe(p.registro)} · versión {p.versionPartida}</span>
                      <span className={p.decision === 'pendiente' ? 'text-[#6B4508]' : p.decision === 'aprobada' ? 'text-lago' : 'text-error'}>{p.decision}</span>
                    </div>
                    <p className="mt-1">Nueva fecha: {fechaLarga(p.cambios.fecha)}</p>
                    <p className="text-piedra">Motivo: {p.motivo}</p>
                    <p className="text-xs text-piedra">
                      Creó {NOMBRE_ACTOR[p.creador] ?? p.creador} · {instanteLegible(p.creadaEn)}
                      {p.decisor && ` · Decidió ${NOMBRE_ACTOR[p.decisor] ?? p.decisor} · ${instanteLegible(p.decididaEn)}`}
                      {p.motivoDecision && ` · ${p.motivoDecision}`}
                    </p>
                    {p.decision === 'pendiente' && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button className="btn-ambar" onClick={() => decidir(p.id, 'aprobada')}>Aprobar</button>
                        <button className="btn-borde" onClick={() => decidir(p.id, 'rechazada')}>Rechazar</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Seccion>

          <Seccion id="precios" activa={pestana} titulo="Precios de lista" descripcion="Los cálculos nuevos usan el precio vigente. Las consultas confirmadas conservan el precio congelado al enviarlas.">
            <Precios precios={estado.precios} actualizar={actualizarPrecio} />
          </Seccion>

          <Seccion id="historial" activa={pestana} titulo="Historial de operaciones" descripcion="Últimos 15 comandos con sus eventos. Los rechazados no generan eventos.">
            <ul className="divide-y divide-niebla text-sm">
              {comandosRecientes.map((cmd) => {
                const eventos = estado.eventos.filter((ev) => ev.comando === cmd.id);
                return (
                  <li key={cmd.id} className="py-3">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-medium">{cmd.tipo}</span>
                      <span className={cmd.estado === 'aplicado' ? 'text-lago' : 'text-error'}>{cmd.estado}</span>
                    </div>
                    <p className="text-xs break-all text-piedra">
                      {cmd.id} · {NOMBRE_ACTOR[cmd.actor] ?? cmd.actor} · {instanteLegible(cmd.instante)} · revisión esperada {cmd.revisionEsperada}
                    </p>
                    {cmd.motivo && <p className="text-xs text-error">Motivo: {cmd.motivo}</p>}
                    {eventos.map((ev) => (
                      <p key={ev.id} className="text-xs">
                        → {ev.tipo} · {String(ev.estadoAnterior ?? '—')} → {String(ev.estadoNuevo)} · revisión {ev.revision}
                      </p>
                    ))}
                    {cmd.estado === 'aplicado' && eventos.length === 0 && <p className="text-xs text-error">Sin eventos registrados.</p>}
                  </li>
                );
              })}
            </ul>
          </Seccion>

          <Seccion id="conciliacion" activa={pestana} titulo="Conciliación y exportación" descripcion="Los totales se reconstruyen desde los eventos y se comparan con los registros y la exportación, con el filtro actual.">
            <div className="grid gap-3 sm:grid-cols-3">
              <Metrica etiqueta={`Desde registros (${conc.cantidadRegistros})`} valor={formatoPesos(conc.cantidadRegistros ? conc.desdeRegistros : null)} />
              <Metrica etiqueta={`Desde eventos (${conc.cantidadEventos})`} valor={formatoPesos(conc.cantidadEventos ? conc.desdeEventos : null)} />
              <Metrica etiqueta="Diferencia" valor={conc.cantidadRegistros || conc.cantidadEventos ? formatoPesos(conc.diferencia) : 'Sin datos'} />
            </div>
            <p className="mt-3 text-sm text-piedra">
              {conc.diferencia === 0
                ? 'Registros, eventos y exportación coinciden.'
                : `Hay una diferencia de ${formatoPesos(conc.diferencia)}. Consultas sin evento de origen: ${conc.sinEvento.join(', ') || 'ninguna'}.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn-borde" onClick={() => descargar('consultas-altura-films.csv', exportarCSV(consultas, estado.ajustes), 'text/csv;charset=utf-8')}>
                Exportar CSV
              </button>
            </div>
          </Seccion>

          <Seccion id="copias" activa={pestana} titulo="Copias de seguridad" descripcion="Restaurar valida la copia completa antes de reemplazar nada y solo toca la clave de esta app. Una copia inválida no se restaura parcialmente.">
            <div className="flex flex-wrap gap-3">
              <button className="btn-borde" onClick={() => descargar('copia-altura-films.json', JSON.stringify(estado, null, 2), 'application/json')}>
                Descargar copia actual
              </button>
              <label className="btn-borde focus-within:outline-2 focus-within:outline-ambar">
                Restaurar copia
                <input type="file" accept="application/json,.json" className="sr-only" onChange={leerArchivo} />
              </label>
              <button className="btn-borde" onClick={() => descargar('copia-v1-ejemplo.json', JSON.stringify(copiaV1DeEjemplo(), null, 2), 'application/json')}>
                Descargar copia v1 de ejemplo
              </button>
            </div>
          </Seccion>
        </Contenedor>
      </main>
    </>
  );
}
