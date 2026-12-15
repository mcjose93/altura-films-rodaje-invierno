export const CALENDARIO = {
  zonaHoraria: 'America/Argentina/Buenos_Aires',
  ventana: { inicio: '2027-04-01', fin: '2027-06-15' },
  diasCerrados: [0],
  rodajesPorSemana: 3,
};

export const PACKS = [
  {
    id: 'reel',
    nombre: 'Reel de temporada',
    jornada: 'Media jornada · 4 h',
    incluye: ['3 reels verticales de hasta 30 s'],
    tono: ['#1F4E6B', '#5B6B78'],
  },
  {
    id: 'alojamiento',
    nombre: 'Pack alojamiento',
    jornada: 'Jornada completa · 8 h',
    incluye: ['Video institucional de 90 s', '4 reels verticales', '25 fotos editadas'],
    tono: ['#0F2233', '#1F4E6B'],
  },
  {
    id: 'gastronomia',
    nombre: 'Pack gastronomía',
    jornada: 'Media jornada · 4 h',
    incluye: ['2 reels de platos y ambiente', '15 fotos de producto'],
    tono: ['#1F4E6B', '#0F2233'],
  },
];

export const FOTOS_ADICIONALES = { cantidad: 10, precio: 90000 };

export const PRECIOS_INICIALES = {
  version: 1,
  packs: { reel: 450000, alojamiento: 1100000, gastronomia: 520000 },
  extras: { dron: 180000 },
};

export const TIPOS_LUGAR = ['Complejo de cabañas', 'Hotel', 'Hostería', 'Restaurante', 'Otro'];

export const ACTORES = {
  visitante: 'demo:visitante',
  productora: 'demo:productora',
  revisora: 'demo:revisora',
};

export const nombrePack = (id) => PACKS.find((p) => p.id === id)?.nombre ?? id;
