export function Contenedor({ className = '', angosto = false, children }) {
  return (
    <div className={`mx-auto w-full px-5 sm:px-8 ${angosto ? 'max-w-3xl' : 'max-w-6xl'} ${className}`}>
      {children}
    </div>
  );
}

export function Antetitulo({ children, claro = false }) {
  return <p className={`mb-2 text-xs tracking-[0.24em] ${claro ? 'text-niebla' : 'text-piedra'}`}>{children}</p>;
}

export function Aviso({ tipo = 'aviso', children }) {
  if (!children) return null;
  const estilos = {
    aviso: 'bg-[#FBF1DE] text-[#6B4508]',
    error: 'bg-[#FBEAE8] text-error',
    ok: 'bg-[#E6F2EC] text-[#1E5B3A]',
  };
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={`mb-5 rounded-md px-4 py-3 text-sm ${estilos[tipo]}`}>
      {children}
    </p>
  );
}

// Separador de montañas: se apoya sobre el fondo de la sección anterior y se rellena con el color de la siguiente.
export function Cordillera({ className = '', relleno = '#FFFFFF' }) {
  return (
    <svg viewBox="0 0 1200 160" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M0 160 L0 98 L110 56 L190 88 L300 24 L400 80 L480 50 L590 104 L700 34 L810 90 L900 62 L1010 96 L1100 58 L1200 76 L1200 160 Z" fill={relleno} fillOpacity="0.3" />
      <path d="M0 160 L0 124 L150 88 L250 116 L380 72 L510 120 L640 84 L770 122 L900 92 L1020 120 L1120 100 L1200 108 L1200 160 Z" fill={relleno} />
    </svg>
  );
}

const ESTRELLAS = [[90, 40], [210, 92], [330, 34], [460, 72], [560, 26], [700, 62], [820, 30], [1010, 52], [1120, 98], [150, 150], [640, 122], [1080, 28], [400, 140], [760, 100]];

// Escena de la portada: cielo con estrellas, luna y tres capas de montañas. La última es blanca y empalma con la sección siguiente.
export function Escena({ className = '' }) {
  return (
    <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      {ESTRELLAS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.9 : 1.2} fill="#FFFFFF" fillOpacity={0.45 + (i % 4) * 0.12} />
      ))}
      <circle cx="930" cy="150" r="58" fill="#E9EFF3" fillOpacity="0.07" />
      <circle cx="930" cy="150" r="36" fill="#E9EFF3" fillOpacity="0.12" />
      <circle cx="930" cy="150" r="20" fill="#E9EFF3" fillOpacity="0.92" />
      <path d="M0 420 L0 250 L120 190 L220 240 L340 150 L450 230 L560 170 L690 250 L800 180 L920 240 L1030 190 L1120 230 L1200 200 L1200 420 Z" fill="#E9EFF3" fillOpacity="0.12" />
      <path d="M0 420 L0 300 L100 250 L200 292 L330 210 L430 280 L540 236 L660 306 L780 232 L890 290 L1000 244 L1110 296 L1200 262 L1200 420 Z" fill="#E9EFF3" fillOpacity="0.26" />
      <path d="M0 420 L0 350 L140 306 L260 346 L400 286 L520 340 L650 300 L780 348 L910 304 L1040 344 L1200 312 L1200 420 Z" fill="#FFFFFF" />
    </svg>
  );
}

const trazo = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };

export function Icono({ nombre, className = 'h-6 w-6' }) {
  const formas = {
    reel: (
      <>
        <rect x="7" y="3" width="10" height="18" rx="2.2" />
        <path d="M10.6 9.4 L14.2 12 L10.6 14.6 Z" />
      </>
    ),
    alojamiento: (
      <>
        <path d="M3 11.5 L12 4 L21 11.5" />
        <path d="M5.5 10 V20 H18.5 V10" />
        <path d="M10 20 V14.5 H14 V20" />
      </>
    ),
    gastronomia: (
      <>
        <path d="M5 3.5 V9 a2 2 0 0 0 0 0 M3.2 3.5 V8.5 a1.8 1.8 0 0 0 3.6 0 V3.5 M5 10.3 V20.5" />
        <path d="M19.5 3.5 c-2 1.5 -2.8 3.8 -2.8 7 h2.8 V20.5" />
      </>
    ),
    dron: (
      <>
        <circle cx="12" cy="12" r="2.2" />
        <path d="M10.2 10.2 L6.6 6.8 M13.8 10.2 L17.4 6.8 M10.2 13.8 L6.6 17.2 M13.8 13.8 L17.4 17.2" />
        <circle cx="5.2" cy="5.6" r="2.4" />
        <circle cx="18.8" cy="5.6" r="2.4" />
        <circle cx="5.2" cy="18.4" r="2.4" />
        <circle cx="18.8" cy="18.4" r="2.4" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...trazo}>
      {formas[nombre]}
    </svg>
  );
}
