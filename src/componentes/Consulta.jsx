import { useEffect, useRef, useState } from 'react';
import { PACKS, TIPOS_LUGAR, ACTORES, CALENDARIO, nombrePack } from '../dominio/catalogo.js';
import { calcularPrecio, validarConsulta, validarFecha, huella } from '../dominio/reglas.js';
import { formatoPesos, fechaLarga, instanteLegible } from '../dominio/formato.js';
import { nuevoId } from '../util.js';
import { Contenedor, Antetitulo, Aviso } from './ui.jsx';

const camposVacios = (pack = '') => ({
  pack, dron: false, fecha: '', establecimiento: '', tipo: '', localidad: '', email: '', comentario: '',
});

const crearBorrador = (versionPrecios, pack) => ({
  idTemporal: nuevoId('tmp'), versionPrecios, actualizadoEn: new Date().toISOString(), campos: camposVacios(pack),
});

const limpiar = (c, precioAceptado) => ({
  pack: c.pack, dron: c.dron, fecha: c.fecha, establecimiento: c.establecimiento.trim(), tipo: c.tipo,
  localidad: c.localidad.trim(), email: c.email.trim(), comentario: c.comentario.trim(), precioAceptado,
});

function Campo({ id, etiqueta, error, children }) {
  return (
    <div>
      <label htmlFor={`f-${id}`} className="mb-1.5 block text-sm text-piedra">{etiqueta}</label>
      {children}
      <p id={`e-${id}`} className="mt-1 min-h-0 text-sm text-error">{error}</p>
    </div>
  );
}

export function Consulta({ dominio, seleccion }) {
  const { estado, despachar, aviso, bloqueo } = dominio;
  const [borrador, setBorrador] = useState(() => crearBorrador(estado.precios.version));
  const [paso, setPaso] = useState('form');
  const [op, setOp] = useState(null);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [resultado, setResultado] = useState(null);
  const enCurso = useRef(false);
  const titulo = useRef(null);
  const primerRender = useRef(true);
  const c = borrador.campos;

  useEffect(() => {
    if (!seleccion.n) return;
    setBorrador((b) => (paso === 'resumen'
      ? crearBorrador(estado.precios.version, seleccion.pack)
      : { ...b, actualizadoEn: new Date().toISOString(), campos: { ...b.campos, pack: seleccion.pack } }));
    setErrores((e) => ({ ...e, pack: undefined }));
    setOp(null);
    setErrorGeneral('');
    setResultado(null);
    setPaso('form');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccion.n]);

  useEffect(() => {
    if (primerRender.current) { primerRender.current = false; return; }
    if (paso !== 'form') titulo.current?.focus();
  }, [paso]);

  const actualizar = (k, v) => {
    setBorrador((b) => ({ ...b, actualizadoEn: new Date().toISOString(), campos: { ...b.campos, [k]: v } }));
    setErrores((e) => {
      if (k === 'fecha') return { ...e, fecha: v ? validarFecha(v) || undefined : undefined };
      return e[k] ? { ...e, [k]: undefined } : e;
    });
  };

  const precio = calcularPrecio(c.pack, c.dron, estado.precios);
  const preciosCambiaron = borrador.versionPrecios !== estado.precios.version;

  const revisar = (ev) => {
    ev.preventDefault();
    setErrorGeneral('');
    const errs = validarConsulta(c);
    const claves = Object.keys(errs);
    if (claves.length) {
      setErrores(errs);
      requestAnimationFrame(() => document.getElementById(`f-${claves[0]}`)?.focus());
      return;
    }
    const datos = limpiar(c, precio);
    const h = huella(datos);
    const desglose = { pack: estado.precios.packs[c.pack], dron: c.dron ? estado.precios.extras.dron : 0 };
    setOp((o) => (o && o.huella === h && o.revisionEsperada === estado.revision
      ? o
      : { id: nuevoId('op'), huella: h, revisionEsperada: estado.revision, datos, desglose }));
    setBorrador((b) => ({ ...b, versionPrecios: estado.precios.version }));
    setPaso('revision');
  };

  const confirmarEnvio = () => {
    if (enCurso.current || !op) return;
    enCurso.current = true;
    setErrorGeneral('');
    const errorFecha = validarFecha(op.datos.fecha);
    if (errorFecha) {
      setErrores({ fecha: errorFecha });
      setErrorGeneral(errorFecha);
      setPaso('form');
      enCurso.current = false;
      return;
    }
    const r = despachar({
      id: op.id, tipo: 'CREAR_CONSULTA', actor: ACTORES.visitante, instante: new Date().toISOString(),
      revisionEsperada: op.revisionEsperada, datos: op.datos,
    });
    enCurso.current = false;
    if (r.ok) {
      setResultado({ ...r.resultado, email: op.datos.email });
      setPaso('resumen');
      return;
    }
    setErrorGeneral(r.error);
    if (r.codigo === 'GUARDADO' || r.codigo === 'BLOQUEADO') return;
    if (r.errores) setErrores(r.errores);
    setOp(null);
    setPaso('form');
  };

  const otraConsulta = () => {
    setBorrador(crearBorrador(estado.precios.version));
    setOp(null);
    setErrores({});
    setErrorGeneral('');
    setResultado(null);
    setPaso('form');
  };

  const propsCampo = (id) => ({
    id: `f-${id}`,
    className: 'campo',
    'aria-invalid': !!errores[id],
    'aria-describedby': `e-${id}`,
  });

  return (
    <section id="consulta" className="scroll-mt-4 py-16 sm:py-24">
      <Contenedor angosto>
        <Antetitulo>CONSULTA</Antetitulo>
        <h2 className="font-titulo text-3xl font-medium sm:text-4xl">Pedí tu pack.</h2>
        <p className="mt-3 text-piedra">Con estos datos te cotizamos sin vueltas.</p>

        <div className="mt-10">
          <Aviso tipo="aviso">{aviso}</Aviso>
          <Aviso tipo="error">{bloqueo && 'La copia guardada en este navegador está dañada y no la tocamos. Resolvelo desde el panel de la productora antes de enviar.'}</Aviso>
          <Aviso tipo="error">{errorGeneral}</Aviso>

          {paso === 'form' && (
            <form noValidate onSubmit={revisar} className="grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Campo id="pack" etiqueta="Pack" error={errores.pack}>
                  <select {...propsCampo('pack')} value={c.pack} onChange={(e) => actualizar('pack', e.target.value)}>
                    <option value="">Elegí un pack</option>
                    {PACKS.map((p) => (
                      <option key={p.id} value={p.id}>{p.nombre} · {formatoPesos(estado.precios.packs[p.id])}</option>
                    ))}
                  </select>
                </Campo>
                <Campo id="fecha" etiqueta="Fecha tentativa (lunes a sábado, 1/4 al 15/6/2027)" error={errores.fecha}>
                  <input
                    {...propsCampo('fecha')} type="date"
                    min={CALENDARIO.ventana.inicio} max={CALENDARIO.ventana.fin}
                    value={c.fecha} onChange={(e) => actualizar('fecha', e.target.value)}
                  />
                </Campo>
              </div>

              <label htmlFor="f-dron" className="flex cursor-pointer items-center gap-3 rounded-md bg-niebla px-4 py-3">
                <input id="f-dron" type="checkbox" className="h-4 w-4 accent-lago" checked={c.dron} onChange={(e) => actualizar('dron', e.target.checked)} />
                <span>Sumar toma aérea con dron</span>
                <span className="ml-auto font-medium text-lago">+ {formatoPesos(estado.precios.extras.dron)}</span>
              </label>

              <div className="grid gap-5 sm:grid-cols-2">
                <Campo id="establecimiento" etiqueta="Nombre del establecimiento" error={errores.establecimiento}>
                  <input {...propsCampo('establecimiento')} autoComplete="organization" placeholder="Cabañas Los Coihues"
                    value={c.establecimiento} onChange={(e) => actualizar('establecimiento', e.target.value)} />
                </Campo>
                <Campo id="tipo" etiqueta="Tipo de lugar" error={errores.tipo}>
                  <select {...propsCampo('tipo')} value={c.tipo} onChange={(e) => actualizar('tipo', e.target.value)}>
                    <option value="">Elegí una opción</option>
                    {TIPOS_LUGAR.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Campo>
                <Campo id="localidad" etiqueta="Localidad" error={errores.localidad}>
                  <input {...propsCampo('localidad')} placeholder="Villa La Angostura"
                    value={c.localidad} onChange={(e) => actualizar('localidad', e.target.value)} />
                </Campo>
                <Campo id="email" etiqueta="Email" error={errores.email}>
                  <input {...propsCampo('email')} type="email" autoComplete="email" placeholder="reservas@tulugar.com"
                    value={c.email} onChange={(e) => actualizar('email', e.target.value)} />
                </Campo>
              </div>

              <Campo id="comentario" etiqueta="Comentario (opcional)">
                <textarea {...propsCampo('comentario')} rows={3} placeholder="Qué querés mostrar, mejores horarios, fotos adicionales…"
                  value={c.comentario} onChange={(e) => actualizar('comentario', e.target.value)} />
              </Campo>

              {preciosCambiaron && (
                <p className="text-sm text-piedra">Los precios se actualizaron mientras completabas el formulario. El estimado ya usa los vigentes.</p>
              )}

              <div className="flex flex-wrap items-end justify-between gap-4 border-t border-niebla pt-5">
                <div aria-live="polite">
                  <p className="text-sm text-piedra">Precio estimado</p>
                  <p className="font-titulo text-3xl text-lago">{precio == null ? 'Elegí un pack' : formatoPesos(precio)}</p>
                </div>
                <button type="submit" className="btn-ambar">Revisar consulta</button>
              </div>
            </form>
          )}

          {paso === 'revision' && op && (
            <div className="rounded-xl border border-niebla p-6">
              <h3 ref={titulo} tabIndex={-1} className="font-titulo text-2xl font-medium">Revisá antes de confirmar</h3>
              <dl className="mt-4 divide-y divide-niebla text-[15px]">
                {[
                  ['Pack', `${nombrePack(op.datos.pack)} · ${formatoPesos(op.desglose.pack)}`],
                  ['Extra', op.datos.dron ? `Toma aérea con dron · ${formatoPesos(op.desglose.dron)}` : 'Sin extras'],
                  ['Fecha tentativa', fechaLarga(op.datos.fecha)],
                  ['Establecimiento', op.datos.establecimiento],
                  ['Tipo', op.datos.tipo],
                  ['Localidad', op.datos.localidad],
                  ['Email', op.datos.email],
                  ...(op.datos.comentario ? [['Comentario', op.datos.comentario]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5">
                    <dt className="text-piedra">{k}</dt>
                    <dd className="text-right break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex items-baseline justify-between border-t border-niebla pt-4">
                <span>Precio estimado</span>
                <span className="font-titulo text-3xl text-lago">{formatoPesos(op.datos.precioAceptado)}</span>
              </div>
              <p className="mt-2 text-xs text-piedra">
                Al confirmar congelamos este precio. Borrador {borrador.idTemporal} · precios versión {borrador.versionPrecios} · actualizado {instanteLegible(borrador.actualizadoEn)}
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button type="button" className="btn-borde" onClick={() => { setPaso('form'); setErrorGeneral(''); }}>Volver</button>
                <button type="button" className="btn-ambar" onClick={confirmarEnvio}>Confirmar consulta</button>
              </div>
            </div>
          )}

          {paso === 'resumen' && resultado && (
            <div className="rounded-xl bg-linear-to-b from-noche to-lago p-6 text-nieve sm:p-8">
              <p className="text-xs tracking-[0.24em] text-niebla">CONSULTA RECIBIDA</p>
              <h3 ref={titulo} tabIndex={-1} className="mt-1 font-titulo text-6xl font-medium text-ambar">{resultado.codigo}</h3>
              <p className="mt-2 text-niebla">Guardamos tu consulta. Te escribimos a {resultado.email} con la cotización.</p>
              <dl className="mt-6 divide-y divide-white/15">
                {[
                  ['Pack', resultado.packNombre],
                  ['Extra', resultado.dron ? 'Toma aérea con dron' : 'Sin extras'],
                  ['Fecha', fechaLarga(resultado.fecha)],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                    <dt className="text-[#9FB0BD]">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
                <div className="flex items-baseline justify-between py-3">
                  <dt className="text-[#9FB0BD]">Precio estimado</dt>
                  <dd className="font-titulo text-3xl">{formatoPesos(resultado.total)}</dd>
                </div>
              </dl>
              <button type="button" className="btn-ambar mt-6" onClick={otraConsulta}>Hacer otra consulta</button>
            </div>
          )}
        </div>
      </Contenedor>
    </section>
  );
}
