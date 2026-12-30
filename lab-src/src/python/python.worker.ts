/// <reference lib="webworker" />
/**
 * Ejecuta Python con Pyodide (CPython compilado a WebAssembly, licencia MPL-2.0) dentro de un worker.
 * Es lo único del laboratorio que se descarga de otro servidor, y sólo cuando el lector lo pide.
 */
import { PRELUDIO, PYODIDE_URL } from './config';

let listo: Promise<any> | null = null;
const cargar = () => (listo ??= import(/* @vite-ignore */ PYODIDE_URL + 'pyodide.mjs').then(async (m) => {
  const py = await m.loadPyodide({ indexURL: PYODIDE_URL });
  const linea = { batched: (s: string) => self.postMessage({ tipo: 'texto', texto: s + '\n' }) };
  py.setStdout(linea); py.setStderr(linea);
  return py;
}));

self.onmessage = async (e: MessageEvent<{ codigo: string }>) => {
  let py: any;
  try { py = await cargar(); }
  catch (err) { listo = null; self.postMessage({ tipo: 'sin-motor', texto: (err as Error).message }); return; }
  self.postMessage({ tipo: 'listo' });
  const espacio = py.globals.get('dict')(); // cada ejecución empieza limpia
  try {
    await py.loadPackagesFromImports(e.data.codigo);
    py.runPython(PRELUDIO, { globals: espacio });
    await py.runPythonAsync(e.data.codigo, { globals: espacio, filename: 'programa.py' });
    self.postMessage({ tipo: 'fin', graficas: JSON.parse(py.runPython('_json.dumps(_graficas)', { globals: espacio })) });
  } catch (err) {
    self.postMessage({ tipo: 'error', texto: recortarTraza((err as Error).message) });
  } finally { espacio.destroy(); }
};

/** Quita de la traza las líneas internas de Pyodide: empieza en el programa del lector. */
function recortarTraza(t: string): string {
  const i = t.indexOf('File "programa.py"');
  return (i < 0 ? t : 'Traceback:\n  ' + t.slice(i)).trim();
}
