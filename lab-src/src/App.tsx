import { Component, lazy, Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Busy } from './ui/kit';
import { Impresion, useImpresion } from './ui/impresion';
import Inicio from './labs/Inicio';

const ROUTES: Record<string, { title: string; C: ComponentType; hidden?: boolean }> = {
  '': { title: 'Inicio', C: Inicio },
  ruta: { title: 'Ruta de estudio', C: lazy(() => import('./labs/Ruta')) },
  u: { title: 'Unidad', C: lazy(() => import('./labs/Unidad')), hidden: true },
  biblioteca: { title: 'Bibliografía', C: lazy(() => import('./labs/Biblioteca')), hidden: true },
  constructor: { title: 'Constructor', C: lazy(() => import('./labs/Constructor')) },
  verificacion: { title: 'Verificación', C: lazy(() => import('./labs/Verificacion')) },
  plano: { title: 'Plano complejo', C: lazy(() => import('./labs/PlanoComplejo')) },
  edo: { title: 'Sistemas', C: lazy(() => import('./labs/Sistemas')) },
  senales: { title: 'Señales', C: lazy(() => import('./labs/Senales')) },
  convolucion: { title: 'Convolución', C: lazy(() => import('./labs/Convolucion')) },
  edp: { title: 'EDP', C: lazy(() => import('./labs/Edp')) },
  incertidumbre: { title: 'Incertidumbre', C: lazy(() => import('./labs/Incertidumbre')) },
  python: { title: 'Python', C: lazy(() => import('./labs/Python')) },
  examen: { title: 'Examen', C: lazy(() => import('./labs/Examen')) },
  hoy: { title: 'Hoy', C: lazy(() => import('./labs/Hoy')) },
  formal: { title: 'Capa formal', C: lazy(() => import('./labs/Formal')) },
  estudio: { title: 'Estudio', C: lazy(() => import('./labs/Estudio')) },
  cuaderno: { title: 'Cuaderno', C: lazy(() => import('./labs/Cuaderno')) },
  pruebas: { title: 'Pruebas', C: lazy(() => import('./labs/Pruebas')) },
};
/** Si un laboratorio falla al dibujarse, se informa en lugar de dejar la página en blanco. */
class Guard extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() { return this.state.err ? <div className="fail" role="alert"><b>Error interno del laboratorio.</b> {this.state.err.message}. Recarga la página; si persiste, cambia los parámetros.</div> : this.props.children; }
}
const route = () => (location.hash.match(/^#\/([a-z]*)/)?.[1] ?? '');

const Logo = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg-lab" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a5ea8" /><stop offset="1" stopColor="#14213d" /></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#lg-lab)" /><path d="M5 41 C 13 23, 21 23, 29 36 S 45 50, 59 25" fill="none" stroke="#ff7a68" strokeWidth="3.2" strokeLinecap="round" /><path d="M44.5 12.5 C 41 7.5, 35 9, 34.2 17 L 29.6 47 C 28.6 55, 22.5 56.5, 19 51.5" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><circle cx="45" cy="14.8" r="3.3" fill="#fff" /><circle cx="19" cy="49.2" r="3.3" fill="#fff" /></svg>
);

export default function App() {
  const [r, setR] = useState(route());
  // Navegar (o pegar un enlace) dispara hashchange y vuelve a montar el laboratorio para leer su estado;
  // los cambios de estado internos usan replaceState y no lo disparan.
  const [nav, setNav] = useState(0);
  useEffect(() => { const h = () => { const n = route(); setR((o) => { if (o !== n) window.scrollTo(0, 0); return n; }); setNav((k) => k + 1); }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  const cur = ROUTES[r] ?? ROUTES[''];
  useEffect(() => { document.title = `${cur.title} · Laboratorio de Fourier y Laplace`; }, [cur]);
  // Al cambiar de vista, el foco pasa al contenido: si no, el lector de pantalla se queda en el menú.
  const main = useRef<HTMLElement>(null);
  useEffect(() => { if (nav && !main.current?.contains(document.activeElement)) main.current?.focus({ preventScroll: true }); }, [nav]);
  const C = cur.C;
  const imprimiendo = useImpresion();
  return (
    <Impresion.Provider value={imprimiendo}>
      <button className="saltar" onClick={() => main.current?.focus()}>Saltar al contenido</button>
      <header className="topbar"><div className="in">
        <a className="brand" href="../index.html" aria-label="Fourier y Laplace: volver al sitio"><Logo /><span>Fourier y Laplace</span></a>
        <nav className="nav" aria-label="Laboratorios">
          {Object.entries(ROUTES).filter(([, v]) => !v.hidden).map(([k, v]) => <a key={k} href={'#/' + k} className={k === r ? 'on' : ''} aria-current={k === r ? 'page' : undefined}>{k === '' ? 'Laboratorio' : v.title}</a>)}
          <a href="../index.html" className="back">Sitio</a>
        </nav>
      </div></header>
      <main className="lab-main" ref={main} tabIndex={-1} aria-label={cur.title}>
        <Guard key={r + ':' + nav}><Suspense fallback={<Busy label="Cargando el laboratorio…" />}><C /></Suspense></Guard>
      </main>
      <footer className="lab-foot"><p>Juan Pablo Vega Ruiz · Ingeniería Matemática, Universidad EAFIT. Cálculo local en el navegador; ningún dato sale de tu dispositivo. <a href="https://github.com/Tat5umi/Fourier-y-Laplace-explicaci-n-completa">Código</a></p></footer>
    </Impresion.Provider>
  );
}
