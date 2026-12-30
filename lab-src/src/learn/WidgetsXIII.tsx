/**
 * Widgets de los experimentos de la fase XIII-C: modos de convergencia de Fourier y comparación
 * de métodos de inversión de Laplace. Los cálculos están en curriculum/experiments_xiii.ts.
 */
import { useMemo, useState } from 'react';
import { Md, Tex } from '../ui/kit';
import { Plot, theme } from '../viz/Plot';
import { MODE_FAMILIES, modeErrors, logSlope, INV_FAMILIES, INV_METHODS, inversionTable, meshStudy, observedOrders, type InvMethod } from '../curriculum/experiments_xiii';

const fmt = (x: number) => (Number.isFinite(x) ? x.toExponential(1).replace('.', ',') : '∞');
const slopeTxt = (x: number) => (Number.isFinite(x) ? x.toFixed(2).replace('.', ',') : '—');

export function ModesWidget() {
  const [fam, setFam] = useState('cuadrada'), [x0, setX0] = useState(1), t = theme();
  const f = MODE_FAMILIES.find((q) => q.id === fam)!;
  const Ns = [4, 8, 16, 32, 64, 128, 256];
  const rows = useMemo(() => modeErrors(f, Ns, x0), [f, x0]);
  const series = [
    { key: 'l2', name: '‖f − S_N f‖₂ (Parseval, exacta)', color: t.c1 },
    { key: 'l1', name: '‖f − S_N f‖₁', color: t.c2 },
    { key: 'supAll', name: 'sup en todo el período', color: t.c3 },
    { key: 'supAway', name: 'sup lejos de los saltos (δ = 0,5)', color: t.c4 },
    { key: 'point', name: '|f*(x₀) − S_N f(x₀)|', color: t.axis },
  ] as const;
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{MODE_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Punto x₀<select value={x0} onChange={(e) => setX0(+e.target.value)}>{[[1, '1'], [Math.PI / 2, 'π/2'], [0, '0']].map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />. <Md as="span">{f.note}</Md></p>
      <Plot ariaLabel="errores de la suma parcial en cuatro sentidos" height={300} data={series.map((s) => ({
        x: rows.filter((r) => Number.isFinite(r[s.key]) && r[s.key] > 0).map((r) => r.N),
        y: rows.filter((r) => Number.isFinite(r[s.key]) && r[s.key] > 0).map((r) => r[s.key]),
        mode: 'lines+markers', name: s.name, line: { color: s.color } }))}
        layout={{ xaxis: { title: 'N', type: 'log' }, yaxis: { type: 'log', exponentformat: 'power' } }} />
      <div className="tablewrap"><table className="metrics"><thead><tr><th><Tex tex="N" /></th><th><Tex tex="\\|\\cdot\\|_2" /></th><th><Tex tex="\\|\\cdot\\|_1" /></th><th>sup total</th><th>sup lejos</th><th>en <Tex tex="x_0" /></th><th><Tex tex="S_Nf(x_0)" /></th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.N}><th>{r.N}</th><td>{fmt(r.l2)}</td><td>{fmt(r.l1)}</td><td>{fmt(r.supAll)}</td><td>{fmt(r.supAway)}</td><td>{fmt(r.point)}</td><td>{r.sAt.toFixed(4).replace('.', ',')}</td></tr>)}
          <tr><th>pendiente</th><td>{slopeTxt(logSlope(Ns, rows.map((r) => r.l2)))}</td><td>{slopeTxt(logSlope(Ns, rows.map((r) => r.l1)))}</td><td>{f.bounded ? slopeTxt(logSlope(Ns, rows.map((r) => r.supAll))) : '—'}</td><td>{slopeTxt(logSlope(Ns, rows.map((r) => r.supAway)))}</td><td>{slopeTxt(logSlope(Ns, rows.map((r) => r.point)))}</td><td /></tr>
        </tbody></table></div>
      <Md>{'La pendiente es el orden observado en $\\log$–$\\log$ (por ejemplo, $-0{,}5$ significa error $\\sim N^{-1/2}$). Una pendiente cercana a $0$ en el supremo indica que **no** hay convergencia uniforme. Los órdenes observados no demuestran nada: la unidad los explica con Parseval (la cola $\\sum_{|n|>N}|\\hat f(n)|^2$) y con los criterios de Dini y de coeficientes sumables.'}</Md>
    </div>
  );
}

export function InversionWidget() {
  const [eps, setEps] = useState(0), t = theme();
  const table = useMemo(() => inversionTable(eps), [eps]);
  const best = (errs: Record<InvMethod, number>) => INV_METHODS.reduce((b, m) => (errs[m.id] < errs[b] ? m.id : b), INV_METHODS[0].id);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Ruido relativo en F<select value={eps} onChange={(e) => setEps(+e.target.value)}>{[0, 1e-10, 1e-6].map((v) => <option key={v} value={v}>{v ? v.toExponential(0) : 'sin ruido'}</option>)}</select></label>
      </div>
      <div className="tablewrap"><table className="metrics"><thead><tr><th>f(t)</th>{INV_METHODS.map((m) => <th key={m.id} title={m.uses}>{m.label}</th>)}</tr></thead>
        <tbody>{table.map((r) => { const fam = INV_FAMILIES.find((q) => q.id === r.fam)!, b = best(r.errs); return (
          <tr key={r.fam}><th><Tex tex={fam.ftex} /></th>{INV_METHODS.map((m) => <td key={m.id} style={m.id === b ? { fontWeight: 700 } : undefined}>{Number.isFinite(r.errs[m.id]) ? fmt(r.errs[m.id]) : 'no aplica'}</td>)}</tr>); })}</tbody></table></div>
      <Plot ariaLabel="error por método y función" height={360} data={INV_METHODS.map((m, i) => ({
        type: 'bar', name: m.label, x: table.map((r) => INV_FAMILIES.find((q) => q.id === r.fam)!.label),
        y: table.map((r) => (Number.isFinite(r.errs[m.id]) ? r.errs[m.id] : null)), marker: { color: [t.c1, t.c2, t.c3, t.c4][i] } }))}
        layout={{ barmode: 'group', legend: { orientation: 'h', y: 1.02, yanchor: 'bottom', x: 0, font: { size: 11 } }, margin: { l: 56, r: 14, t: 64, b: 70 }, xaxis: { tickangle: -30, automargin: true }, yaxis: { type: 'log', title: 'error máximo', exponentformat: 'power' } }} />
      <Md>{'Error máximo en cuatro instantes por función (en negrita, el menor de cada fila). Con ruido, cada valor de $F$ se multiplica por $1+\\varepsilon g$ con $g$ gaussiana (media de tres semillas). «No aplica» significa que el método produjo valores no finitos: para $e^{-s}/s$, $F$ no tiende a $0$ a la izquierda y el contorno de Talbot viola su hipótesis.'}</Md>
      <ul className="note">{INV_FAMILIES.map((q) => <li key={q.id}><Tex tex={`F=${q.Ftex}`} />: <Md as="span">{q.note}</Md></li>)}</ul>
    </div>
  );
}

export function MeshWidget() {
  const t = theme();
  const rows = useMemo(() => meshStudy(), []);
  const cols = [
    { key: 'heat', name: 'calor, máx nodal (s = 0,2)', color: t.c1 },
    { key: 'waveL2', name: 'membrana, L² discreta (ν = 0,5)', color: t.c5 },
    { key: 'wave', name: 'membrana, máx nodal (ν = 0,5)', color: t.c2 },
    { key: 'femL2', name: 'elementos finitos, L²', color: t.c3 },
    { key: 'femH1', name: 'elementos finitos, H¹', color: t.c4 },
    { key: 'femNod', name: 'elementos finitos, máx nodal', color: t.axis },
  ] as const;
  return (
    <div className="widget">
      <Plot ariaLabel="error frente a h en escala logarítmica" height={300} data={cols.map((c) => ({ x: rows.map((r) => r.h), y: rows.map((r) => r[c.key]), mode: 'lines+markers', name: c.name, line: { color: c.color } }))}
        layout={{ xaxis: { title: 'h', type: 'log' }, yaxis: { type: 'log', exponentformat: 'power' } }} />
      <div className="tablewrap"><table className="metrics"><thead><tr><th>error</th>{rows.map((r) => <th key={r.N}>N = {r.N}</th>)}<th>órdenes observados</th><th>orden demostrado</th></tr></thead>
        <tbody>{cols.map((c) => <tr key={c.key}><th>{c.name}</th>{rows.map((r) => <td key={r.N}>{fmt(r[c.key])}</td>)}<td>{observedOrders(rows.map((r) => r[c.key])).map((v) => v.toFixed(2).replace('.', ',')).join(' · ')}</td>
          <td>{c.key === 'heat' ? '2 (teorema de la unidad)' : c.key === 'waveL2' ? '2 (teorema de la unidad)' : c.key === 'wave' ? '1 (se deduce de la cota L²); 2 no demostrado' : c.key === 'femNod' ? 'ninguno garantizado' : c.key === 'femL2' ? '2 (citado en 2D; probado en 1D)' : '1 (citado en 2D; probado en 1D)'}</td></tr>)}</tbody></table></div>
      <Md>{'Dato de dos modos, $f=\\sin\\pi x\\sin\\pi y+\\frac12\\sin3\\pi x\\sin2\\pi y$, cuya solución exacta es una suma de dos términos: el error medido es el del esquema, sin truncar ninguna serie de referencia. Elementos finitos con $u=\\sin\\pi x\\sin\\pi y$. Un orden observado igual al teórico es **consistente** con el teorema, no una prueba; y el error nodal de orden $2$ de los elementos finitos es un fenómeno de esta malla, no una consecuencia del teorema general.'}</Md>
    </div>
  );
}
