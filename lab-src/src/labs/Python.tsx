/** Laboratorio de Python: programas propios en el navegador, con Pyodide en un worker que se puede detener. */
import { useEffect, useRef, useState } from 'react';
import { Block, Failure, LabHeader, Md } from '../ui/kit';
import { Plot, theme } from '../viz/Plot';
import { EJEMPLOS_PY } from '../python/ejemplos';
import { PYODIDE_VERSION } from '../python/config';

type Grafica = { x: (number | null)[]; y: (number | null)[]; nombre: string };
type Estado = 'quieto' | 'cargando' | 'corriendo';
const MAX_SALIDA = 20000;

export default function Python() {
  const [sel, setSel] = useState(0);
  const [codigo, setCodigo] = useState(EJEMPLOS_PY[0].codigo);
  const [estado, setEstado] = useState<Estado>('quieto');
  const [salida, setSalida] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [graficas, setGraficas] = useState<Grafica[]>([]);
  const worker = useRef<Worker | null>(null), cargado = useRef(false);

  const apagar = () => { worker.current?.terminate(); worker.current = null; cargado.current = false; };
  useEffect(() => apagar, []);

  const encender = () => {
    const w = new Worker(new URL('../python/python.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e) => {
      const m = e.data;
      if (m.tipo === 'listo') { cargado.current = true; setEstado('corriendo'); }
      else if (m.tipo === 'texto') setSalida((s) => (s.length > MAX_SALIDA ? s : s.length + m.texto.length > MAX_SALIDA ? s + '… (salida cortada)\n' : s + m.texto));
      else {
        setEstado('quieto');
        if (m.tipo === 'fin') { setGraficas(m.graficas); setAviso('Programa terminado.'); }
        else if (m.tipo === 'error') setError(m.texto);
        else { apagar(); setError('No se pudo descargar Python. Hace falta conexión a internet, y que tu red permita cdn.jsdelivr.net.'); }
      }
    };
    w.onerror = (e) => { apagar(); setEstado('quieto'); setError('El motor de Python falló: ' + (e.message || 'error desconocido')); };
    return w;
  };
  const ejecutar = () => {
    setSalida(''); setError(''); setAviso(''); setGraficas([]);
    setEstado(cargado.current ? 'corriendo' : 'cargando');
    (worker.current ??= encender()).postMessage({ codigo });
  };
  const detener = () => { apagar(); setEstado('quieto'); setAviso('Detenido. La próxima ejecución vuelve a arrancar Python.'); };
  const elegir = (i: number) => {
    if (codigo !== EJEMPLOS_PY[sel].codigo && !confirm('Se perderán los cambios del programa actual. ¿Continuar?')) return;
    setSel(i); setCodigo(EJEMPLOS_PY[i].codigo); setSalida(''); setError(''); setAviso(''); setGraficas([]);
  };
  const t = theme(), colores = [t.c1, t.c2, t.c3, t.c4, t.c5];
  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio · Python" title="Escribe tu propio experimento"
        problem="Los demás laboratorios traen el método ya elegido. Aquí el algoritmo lo escribes tú: la DFT desde su definición, una suma parcial, una integral truncada."
        objective="Pasar una fórmula a un programa, compararla con un valor exacto y ver de dónde sale el error." />
      <div className="seg big" role="group" aria-label="Programa de partida">
        {EJEMPLOS_PY.map((x, i) => <button key={x.id} aria-pressed={sel === i} className={sel === i ? 'on' : ''} onClick={() => elegir(i)}>{x.titulo}</button>)}
      </div>
      <Block title="Programa">
        <Md>{EJEMPLOS_PY[sel].que}</Md>
        <label className="py-editor"><span>Código Python (grafica(x, y, nombre) dibuja una curva)</span>
          <textarea value={codigo} onChange={(e) => setCodigo(e.target.value)} spellCheck={false} autoCapitalize="off" autoComplete="off" rows={Math.min(34, codigo.split('\n').length + 1)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && estado === 'quieto') { e.preventDefault(); ejecutar(); } }} /></label>
        <div className="actions">
          <button className="primary" onClick={ejecutar} disabled={estado !== 'quieto'}>Ejecutar</button>
          <button onClick={detener} disabled={estado === 'quieto'}>Detener</button>
          <button onClick={() => setCodigo(EJEMPLOS_PY[sel].codigo)} disabled={codigo === EJEMPLOS_PY[sel].codigo}>Restaurar el ejemplo</button>
          <span className="flash" role="status">{estado === 'cargando' ? 'Descargando Python…' : estado === 'corriendo' ? 'Ejecutando…' : aviso}</span>
        </div>
        <p className="note">Al pulsar «Ejecutar» por primera vez se descarga Python (Pyodide <code>{PYODIDE_VERSION}</code>, unos 13 MB) desde jsDelivr. El programa corre en tu navegador y no se envía a ningún sitio. Ctrl + Intro también ejecuta. Los programas no se guardan: copia el tuyo antes de salir. Si importas NumPy u otra biblioteca incluida en Pyodide, se descarga también.</p>
      </Block>
      {error && (error.startsWith('Traceback') ? <Block title="Error del programa"><pre className="py-salida mal" role="alert" tabIndex={0}>{error}</pre></Block> : <Failure message={error} />)}
      {salida && <Block title="Salida"><pre className="py-salida" tabIndex={0} aria-label="Salida del programa">{salida}</pre></Block>}
      {graficas.length > 0 && <Block title="Gráfica"><Plot ariaLabel="curvas del programa" height={340}
        data={graficas.map((g, i) => ({ x: g.x, y: g.y, name: g.nombre, mode: g.x.length < 30 ? 'lines+markers' : 'lines', line: { color: colores[i % 5] } }))} layout={{ showlegend: true }} /></Block>}
    </div>
  );
}
