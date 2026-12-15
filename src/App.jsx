import { useEffect, useState } from 'react';
import { useDominio } from './useDominio.js';
import { Cordillera } from './componentes/ui.jsx';
import { Cabecera, Portada, Packs, Pasos, Ventana, Cierre } from './componentes/Landing.jsx';
import { Consulta } from './componentes/Consulta.jsx';
import { Panel } from './componentes/Panel.jsx';

function useVista() {
  const leer = () => (window.location.hash === '#panel' ? 'panel' : 'landing');
  const [vista, setVista] = useState(leer);
  useEffect(() => {
    const alCambiar = () => setVista(leer());
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);
  return vista;
}

export default function App() {
  const dominio = useDominio();
  const vista = useVista();
  const [seleccion, setSeleccion] = useState({ pack: '', n: 0 });

  useEffect(() => { window.scrollTo(0, 0); }, [vista]);

  const ir = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const elegirPack = (pack) => {
    setSeleccion((s) => ({ pack, n: s.n + 1 }));
    ir('consulta');
    setTimeout(() => document.getElementById('f-fecha')?.focus({ preventScroll: true }), 500);
  };

  return (
    <>
      {/* La landing queda montada (oculta) al entrar al panel, para no perder el borrador de la consulta. */}
      <div hidden={vista === 'panel'}>
        <Cabecera ir={ir} />
        <main>
          <Portada ir={ir} />
          <Packs precios={dominio.estado.precios} elegirPack={elegirPack} />
          <div className="bg-nieve"><Cordillera relleno="#0F2233" className="block h-10 w-full sm:h-16" /></div>
          <Pasos />
          <div className="bg-noche"><Cordillera relleno="#E9EFF3" className="block h-10 w-full sm:h-16" /></div>
          <Ventana />
          <div className="bg-niebla"><Cordillera relleno="#FFFFFF" className="block h-10 w-full sm:h-16" /></div>
          <Consulta dominio={dominio} seleccion={seleccion} />
        </main>
        <div className="bg-nieve"><Cordillera relleno="#0F2233" className="block h-10 w-full sm:h-16" /></div>
        <Cierre ir={ir} />
      </div>
      {vista === 'panel' && <Panel dominio={dominio} />}
    </>
  );
}
