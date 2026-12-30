/** Ejecuta en el navegador la misma batería de validación que `npm test`. */
import { useState } from 'react';
import { compute } from '../worker/client';
import { Block, Busy, Failure, LabHeader, Md } from '../ui/kit';
import { toCSV, download } from '../storage/notebook';
import { coma } from '../core/formato';

export default function Pruebas() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => { setBusy(true); setErr(null); try { setRows(await compute('suiteJob', {}, 120000) as any); } catch (e: any) { setErr(e.message); } setBusy(false); };
  const groups = rows ? [...new Set(rows.map((r) => r.group))] : [];
  const pass = rows?.filter((r) => r.pass).length ?? 0;
  return (
    <div className="lab-page">
      <LabHeader kicker="Control de calidad" title="Pruebas automáticas del motor"
        problem="Una simulación puede verse convincente y estar mal. ¿Cómo sabemos que los algoritmos del laboratorio calculan lo que dicen?"
        objective="Comparar cada algoritmo contra resultados exactos conocidos, con una tolerancia justificada por el método, en tu propio navegador." />
      <div className="actions"><button className="primary" onClick={run} disabled={busy}>{rows ? 'Ejecutar de nuevo' : 'Ejecutar las pruebas'}</button>
        {rows && <button onClick={() => download('pruebas.csv', toCSV(['grupo', 'prueba', 'metodo', 'valor', 'esperado', 'error', 'tolerancia', 'pasa', 'ms'], rows.map((r) => [r.group, r.name, r.method, r.value, r.expected, r.error, r.tol, r.pass ? 'sí' : 'no', r.ms])), 'text/csv')}>Exportar CSV</button>}</div>
      {busy && <Busy label="Ejecutando la batería en el worker…" />}
      {err && <Failure message={err} />}
      {rows && <div className={'summary ' + (pass === rows.length ? 'ok' : 'bad')}><b>{pass} de {rows.length}</b> pruebas superadas.</div>}
      {rows && groups.map((g) => (
        <Block key={g} title={g}>
          <div className="tablewrap"><table className="metrics tests">
            <thead><tr><th></th><th>Prueba</th><th>Método</th><th>Error</th><th>Tolerancia</th><th>ms</th></tr></thead>
            <tbody>{rows.filter((r) => r.group === g).map((r) => (
              <tr key={r.id} className={r.pass ? 'pass' : 'failrow'}><td>{r.pass ? '✓' : '✗'}</td><td>{r.name}{r.detail && <div className="note">{r.detail}</div>}</td><td>{r.method}</td><td>{Number.isFinite(r.error) ? coma(r.error.toExponential(2)) : '—'}</td><td>{r.tol.toExponential(0)}</td><td>{coma(r.ms.toFixed(1))}</td></tr>))}</tbody>
          </table></div>
        </Block>))}
      {!rows && !busy && <Md>{'La batería incluye 86 pruebas: compilador de expresiones, funciones especiales, FFT contra DFT, cuadraturas y sus órdenes, coeficientes de Fourier, Gibbs, Parseval, transformadas conocidas, propiedades de desplazamiento, Plancherel, Heisenberg, transformadas de Laplace en puntos reales y complejos, cuatro métodos de inversión (incluido un caso donde Stehfest **debe** fallar), integradores de EDO, raíces de polinomios, ventanas espectrales (lóbulos laterales, ENBW, festoneo), fuga y aliasing, lectura de CSV, convolución discreta y continua, esquemas para EDP (órdenes, estabilidad, oscilaciones de Crank–Nicolson, conservación de energía, radio espectral de SOR), el principio de incertidumbre (incluido un caso donde la dispersión **debe** divergir) y el motor simbólico. El código está en `lab-src/src/validation/suite.ts` y también se ejecuta con `npm test`.'}</Md>}
    </div>
  );
}
