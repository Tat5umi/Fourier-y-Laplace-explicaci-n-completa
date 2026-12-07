/**
 * Laboratorio de verificación: comparar métodos, medir errores y órdenes de convergencia,
 * y ver qué pasa cuando no se cumplen las hipótesis de los teoremas de error.
 */
import { useMemo, useRef } from 'react';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import { compileReal, compileComplex } from '../core/expr';
import { Actions, Block, Busy, Failure, LabHeader, LevelTabs, MathInput, Md, Metrics, NumField, Refs, Select, Tex, Warnings, useCompute, useHashState, type Level } from '../ui/kit';

type Exp = 'cuadratura' | 'series' | 'inversion' | 'fft';
const DEF = {
  exp: 'cuadratura' as Exp, level: 'visual' as Level,
  qf: 'exp(t)*cos(t)', qa: 0, qb: 2, qexact: '',
  F: '1/((s+1)^2+4)', Fexact: 'exp(-t)*sin(2*t)/2', tMax: 10, talbotM: 32, stehfestN: 16, bromK: 4000, bromGamma: 1,
};
const QPRESETS = [
  { label: 'Suave: eᵗ cos t en [0, 2]', f: 'exp(t)*cos(t)', a: 0, b: 2, exact: '' },
  { label: 'Periódica y analítica en un periodo: e^{cos t} en [0, 2π] (el trapecio converge exponencialmente)', f: 'exp(cos(t))', a: 0, b: 6.283185307179586, exact: '' },
  { label: 'Derivada no acotada: √t en [0, 1] (orden reducido)', f: 'sqrt(t)', a: 0, b: 1, exact: '2/3' },
  { label: 'Discontinua: escalón en t = 0.3 (orden 1)', f: 'u(t-0.3)', a: 0, b: 1, exact: '0.7' },
  { label: 'Pico estrecho: 1/(1+100t²) en [−1, 1]', f: '1/(1+100*t^2)', a: -1, b: 1, exact: '0.2*atan(10)' },
];
const IPRESETS = [
  { label: 'Oscilante amortiguada: 1/((s+1)²+4)', F: '1/((s+1)^2+4)', exact: 'exp(-t)*sin(2*t)/2' },
  { label: 'Polo doble: 1/(s+1)²', F: '1/(s+1)^2', exact: 't*exp(-t)' },
  { label: 'Resonancia: 1/(s²+1)² (crece como t)', F: '1/(s^2+1)^2', exact: '(sin(t)-t*cos(t))/2' },
  { label: 'No racional: 1/√s', F: '1/sqrt(s)', exact: '1/sqrt(pi*t)' },
  { label: 'Retardo: e^{−2s}/(s+1) (salto en t = 2)', F: 'exp(-2*s)/(s+1)', exact: 'u(t-2)*exp(-(t-2))' },
  { label: 'Inestable: 1/(s−0.5)', F: '1/(s-0.5)', exact: 'exp(0.5*t)' },
];

export default function Verificacion() {
  const [st, set, reset] = useHashState(DEF);
  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 2 · Verificación matemática" title="¿Cuánto podemos confiar en cada número?"
        problem="Todo resultado numérico es una aproximación. ¿Con qué velocidad converge cada método, de qué hipótesis depende esa velocidad, y qué pasa cuando no se cumplen?"
        objective="Medir errores contra valores exactos, estimar órdenes de convergencia en escala log-log y contrastar métodos independientes sobre el mismo problema." />
      <div className="seg big" role="radiogroup" aria-label="Experimento">
        {([['cuadratura', 'Cuadratura numérica'], ['series', 'Hipótesis de convergencia de series'], ['inversion', 'Inversión de Laplace: 4 métodos'], ['fft', 'FFT frente a DFT']] as [Exp, string][]).map(([k, l]) => (
          <button key={k} role="radio" aria-checked={st.exp === k} className={st.exp === k ? 'on' : ''} onClick={() => set({ exp: k })}>{l}</button>
        ))}
      </div>
      <LevelTabs level={st.level} onChange={(level) => set({ level })} />
      {st.exp === 'cuadratura' && <Quadrature st={st} set={set} reset={reset} />}
      {st.exp === 'series' && <SeriesHyp st={st} reset={reset} />}
      {st.exp === 'inversion' && <Inversion st={st} set={set} reset={reset} />}
      {st.exp === 'fft' && <FFTBench st={st} reset={reset} />}
    </div>
  );
}

// -------------------------------------------------------------- cuadratura
function Quadrature({ st, set, reset }: any) {
  const ok = useMemo(() => { try { compileReal(st.qf); return null; } catch (e: any) { return e.message; } }, [st.qf]);
  const Ns = [4, 8, 16, 32, 64, 128, 256, 512, 1024];
  const q = useCompute(() => ok ? Promise.reject(new Error(ok)) : compute('quadConvergenceJob', { f: st.qf, params: {}, a: st.qa, b: st.qb, Ns, exact: st.qexact }), [st.qf, st.qa, st.qb, st.qexact]);
  const r: any = q.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);
  if (st.level === 'teorico') return <QuadTheory />;
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Integral">
          <MathInput id="qf" label="Integrando f(t)" variable="t" value={st.qf} onChange={(qf) => set({ qf })} />
          <div className="row2"><NumField id="qa" label="a" value={st.qa} onChange={(qa) => set({ qa })} /><NumField id="qb" label="b" value={st.qb} onChange={(qb) => set({ qb })} /></div>
          <MathInput id="qe" label="Valor exacto (opcional)" variable="t" value={st.qexact || '0'} onChange={(v) => set({ qexact: v === '0' ? '' : v })} hint="Si lo dejas en 0, la referencia es Gauss–Kronrod con tolerancia 1e−14." />
          <Select id="qp" label="Casos de estudio" value={''} onChange={(v) => { const p = QPRESETS[Number(v)]; if (p) set({ qf: p.f, qa: p.a, qb: p.b, qexact: p.exact }); }} options={[{ value: '', label: '—' }, ...QPRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
        </Block>
      </aside>
      <div className="results-panel">
        {q.error && <Failure message={q.error} />}
        {!r && !q.error && <Busy />}
        {r && <>
          <Block title="Error contra número de evaluaciones">
            <Plot ariaLabel="convergencia de cuadraturas" height={360} onReady={(el) => (plotRef.current = el)} data={[
              ...Object.entries(r.methods).map(([k, e]: any, i) => ({ x: r.evals[k], y: e.map((v: number) => Math.max(v, 1e-17)), name: `${k} (orden ≈ ${Number.isFinite(r.orders[k].p) ? r.orders[k].p.toFixed(2) : '—'})`, mode: 'lines+markers', line: { color: [t.c1, t.c3, t.c2][i] }, marker: { symbol: ['circle', 'square', 'triangle-up'][i], size: 7 } })),
              { x: [r.gk.evals], y: [Math.max(r.gk.err, 1e-17)], name: 'Gauss–Kronrod adaptativa', mode: 'markers', marker: { color: t.c4, size: 12, symbol: 'star' } },
              { x: [4, 1024], y: [1e-1, 1e-1 * (4 / 1024) ** 2], name: 'pendiente −2', mode: 'lines', line: { color: t.axis, dash: 'dot', width: 1 } },
              { x: [4, 1024], y: [1e-2, 1e-2 * (4 / 1024) ** 4], name: 'pendiente −4', mode: 'lines', line: { color: t.axis, dash: 'dash', width: 1 } },
            ]} layout={{ xaxis: { title: 'evaluaciones de f', type: 'log' }, yaxis: { title: 'error absoluto', type: 'log', exponentformat: 'power' } }} />
            <Md>{`Referencia: ${r.refNote}, valor ${r.ref.toPrecision(16)}. Los errores por debajo de $10^{-15}$ son redondeo y no cuentan para el orden.`}</Md>
          </Block>
          {st.level === 'computacional' && <>
            <Metrics rows={[
              ...Object.entries(r.orders).map(([k, o]: any) => ({ label: `Orden empírico de ${k}`, value: o.p, note: `ajuste con ${o.used} puntos`, kind: 'approx' as const })),
              { label: 'Gauss–Kronrod adaptativa: error real', value: r.gk.err, kind: 'error', note: `estimado ${r.gk.estimated.toExponential(2)} con ${r.gk.evals} evaluaciones` },
            ]} />
            <Actions lab="verificacion-cuadratura" title={`∫ ${st.qf} en [${st.qa}, ${st.qb}]`} method="Trapecio, Simpson, Gauss–Legendre, GK 7–15"
              params={{ f: st.qf, a: st.qa, b: st.qb }} plotEl={() => plotRef.current}
              metrics={Object.fromEntries(Object.entries(r.orders).map(([k, o]: any) => ['orden ' + k, o.p]))}
              csv={() => ({ columns: ['N', 'err_trapecio', 'err_simpson', 'err_gauss'], rows: Ns.map((n, i) => [n, r.methods['Trapecio'][i], r.methods['Simpson'][i], r.methods['Gauss–Legendre'][i] ?? NaN]) })} onReset={reset} />
          </>}
        </>}
      </div>
    </div>
  );
}

function QuadTheory() {
  return (
    <div className="theory">
      <h3>Teorema (error del trapecio y de Simpson)</h3>
      <Md>{'**Hipótesis:** $f\\in C^2[a,b]$. **Conclusión:** $T_n-\\int_a^bf=\\frac{(b-a)h^2}{12}f\'\'(\\xi)$ para algún $\\xi$; el error es $O(h^2)=O(n^{-2})$. Si $f\\in C^4$, Simpson tiene error $-\\frac{(b-a)h^4}{180}f^{(4)}(\\xi)=O(n^{-4})$.'}</Md>
      <details><summary>Demostración para el trapecio</summary><div>
        <Md>{'En un subintervalo $[x_0,x_0+h]$, sea $p$ la recta que interpola $f$ en los extremos. El error de interpolación es $f(x)-p(x)=\\frac{f\'\'(\\eta_x)}{2}(x-x_0)(x-x_0-h)$. Como $(x-x_0)(x-x_0-h)\\le0$ no cambia de signo, el teorema del valor medio integral da $\\int(f-p)=\\frac{f\'\'(\\xi)}{2}\\int_{x_0}^{x_0+h}(x-x_0)(x-x_0-h)dx=-\\frac{h^3}{12}f\'\'(\\xi)$. Sumando los $n$ subintervalos y usando el teorema del valor intermedio para $f\'\'$ continua se obtiene $-\\frac{(b-a)h^2}{12}f\'\'(\\xi)$. ∎'}</Md>
      </div></details>
      <Md>{'**Qué pasa si falla la hipótesis:** con $f=\\sqrt t$, $f\'\'$ no está acotada en $0$ y el orden observado baja a $1.5$. Con un salto, ambos métodos caen a orden $1$. Esto se ve en los casos de estudio.'}</Md>
      <h3>Teorema (Gauss–Legendre)</h3>
      <Md>{'La regla de $n$ nodos (raíces de $P_n$) es exacta para polinomios de grado $\\le 2n-1$, el máximo posible con $n$ nodos. Si $f$ es analítica en una elipse de Bernstein que contiene $[a,b]$, el error decae geométricamente en $n$.'}</Md>
      <h3>Teorema (trapecio para funciones periódicas)</h3>
      <Md>{'Si $f$ es periódica y analítica, la regla del trapecio en un periodo converge **exponencialmente**: es la serie de Fourier de $f$ evaluada con aliasing, y $c_n$ decae exponencialmente. Por eso la FFT es tan precisa para calcular coeficientes de funciones suaves. Pruébalo con $e^{\\cos t}$.'}</Md>
      <h3>Gauss–Kronrod adaptativa</h3>
      <Md>{'Usa 15 nodos de Kronrod que contienen los 7 de Gauss; $|K_{15}-G_7|$ estima el error y se subdivide siempre el subintervalo con mayor error (estrategia de QUADPACK). Es un **estimador**, no una cota garantizada.'}</Md>
      <Refs items={[REF.NUM, REF.SS_7]} />
    </div>
  );
}

// -------------------------------------------------------------- hipótesis de convergencia de series
const FAMILIES = [
  { key: 'salto', f: 'sign(t)', label: 'Con saltos: sign(t)', hyp: 'Dirichlet sí; Teorema 3 (uniforme) no' },
  { key: 'esquina', f: 'abs(t)', label: 'Continua con esquinas: |t|', hyp: 'continua, periódica y C¹ a trozos: uniforme' },
  { key: 'suave', f: 'exp(cos(t))', label: 'Analítica y periódica: e^{cos t}', hyp: 'decaimiento exponencial' },
  { key: 'noacotada', f: 'abs(t)^(-1/3)', label: 'En L² pero no acotada: |t|^{−1/3}', hyp: 'sólo convergencia en L²' },
];
function SeriesHyp({ st, reset }: any) {
  const Ns = [4, 8, 16, 32, 64, 128, 256];
  const q = useCompute(() => Promise.all(FAMILIES.map((F) => compute('fourierSeriesJob', { f: F.f, params: {}, L: Math.PI, N: 16, Ns }))), []);
  const t = theme(), cols = [t.c2, t.c1, t.c3, t.c4], plotRef = useRef<HTMLElement | null>(null);
  if (st.level === 'teorico') return <div className="theory"><Md>{'Este experimento contrasta las hipótesis de los teoremas de convergencia de la pestaña Teórico del **Constructor → Serie de Fourier**: Dirichlet (C¹ a trozos, convergencia puntual al promedio), convergencia absoluta y uniforme (continua, periódica y C¹ a trozos), Parseval ($L^2$) y la relación suavidad–decaimiento.'}</Md><Refs items={[REF.SS_3, REF.APO_11, REF.MH_10]} /></div>;
  if (q.error) return <Failure message={q.error} />;
  const rs: any[] | null = q.data as any;
  if (!rs) return <Busy label="Calculando cuatro familias de funciones…" />;
  return (
    <>
      <Block title="Mismo método, cuatro funciones con distinta regularidad">
        <div className="grid2">
          <Plot ariaLabel="L infinito" height={320} onReady={(el) => (plotRef.current = el)} data={rs.map((r, i) => ({ x: r.rows.map((q: any) => q.N), y: r.rows.map((q: any) => Math.max(q.LinfS, 1e-16)), name: FAMILIES[i].label, mode: 'lines+markers', line: { color: cols[i] } }))}
            layout={{ title: { text: '‖f − S_N‖∞', font: { size: 13 } }, xaxis: { type: 'log', title: 'N' }, yaxis: { type: 'log', exponentformat: 'power' }, showlegend: false }} />
          <Plot ariaLabel="L2" height={320} data={rs.map((r, i) => ({ x: r.rows.map((q: any) => q.N), y: r.rows.map((q: any) => Math.max(q.L2S, 1e-16)), name: FAMILIES[i].label, mode: 'lines+markers', line: { color: cols[i] } }))}
            layout={{ title: { text: '‖f − S_N‖₂', font: { size: 13 } }, xaxis: { type: 'log', title: 'N' }, yaxis: { type: 'log', exponentformat: 'power' } }} />
        </div>
      </Block>
      <Block title="Lectura">
        <table className="metrics"><thead><tr><th>Función</th><th>Orden L∞</th><th>Orden L²</th><th>|c_n| ~ n^−p</th><th>Hipótesis</th></tr></thead>
          <tbody>{rs.map((r, i) => <tr key={i}><td>{FAMILIES[i].label}</td><td>{Number.isFinite(r.orders.LinfS) ? r.orders.LinfS.toFixed(2) : '—'}</td><td>{r.orders.L2S.toFixed(2)}</td><td>{Number.isFinite(r.decay.p) ? r.decay.p.toFixed(2) : 'exp.'}</td><td>{FAMILIES[i].hyp}</td></tr>)}</tbody></table>
        <Md>{'Observa: (1) con saltos, el orden en $L^\\infty$ es $\\approx0$ (no hay convergencia uniforme) pero en $L^2$ es $\\approx1/2$; (2) con esquinas, $L^\\infty$ decae como $N^{-1}$; (3) la función analítica alcanza el redondeo con pocos términos; (4) para $|t|^{-1/3}$ el error $L^\\infty$ es infinito (la función no está acotada) y sólo tiene sentido $L^2$. Las cifras exactas dependen de la malla; lo que importa son las pendientes.'}</Md>
      </Block>
      {st.level === 'computacional' && <Actions lab="verificacion-series" title="Hipótesis de convergencia (4 familias)" method="c_n por GK; normas en 1601 puntos"
        params={{ familias: FAMILIES.map((f) => f.f).join(' | ') }} plotEl={() => plotRef.current}
        metrics={Object.fromEntries(rs.map((r, i) => [FAMILIES[i].key + ' ordenL2', r.orders.L2S]))}
        csv={() => ({ columns: ['N', ...FAMILIES.flatMap((f) => [f.key + '_Linf', f.key + '_L2'])], rows: Ns.map((n, j) => [n, ...rs.flatMap((r) => [r.rows[j].LinfS, r.rows[j].L2S])]) })} onReset={reset} />}
    </>
  );
}

// -------------------------------------------------------------- inversión de Laplace
function Inversion({ st, set, reset }: any) {
  const ok = useMemo(() => { try { compileComplex(st.F, 's'); if (st.Fexact) compileReal(st.Fexact); return null; } catch (e: any) { return e.message; } }, [st.F, st.Fexact]);
  const q = useCompute(() => ok ? Promise.reject(new Error(ok)) : compute('inverseCompareJob', { F: st.F, params: {}, exact: st.Fexact, tMax: st.tMax, talbotM: st.talbotM, stehfestN: st.stehfestN, bromK: st.bromK, bromGamma: st.bromGamma }, 90000),
    [st.F, st.Fexact, st.tMax, st.talbotM, st.stehfestN, st.bromK, st.bromGamma]);
  const r: any = q.data, t = theme(), cols = [t.c1, t.c3, t.c2, t.c4], plotRef = useRef<HTMLElement | null>(null);
  if (st.level === 'teorico') return <InversionTheory />;
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Transformada a invertir">
          <MathInput id="F" label="F(s)" variable="s" value={st.F} onChange={(F) => set({ F })} />
          <MathInput id="Fx" label="f(t) exacta (para medir errores)" variable="t" value={st.Fexact || '0'} onChange={(v) => set({ Fexact: v === '0' ? '' : v })} />
          <Select id="ip" label="Casos de estudio" value={''} onChange={(v) => { const p = IPRESETS[Number(v)]; if (p) set({ F: p.F, Fexact: p.exact }); }} options={[{ value: '', label: '—' }, ...IPRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
        </Block>
        <Block title="Parámetros de los métodos">
          <NumField id="tm" label={<Tex tex="t_{\max}" />} value={st.tMax} min={0.5} onChange={(tMax) => set({ tMax })} />
          <NumField id="tal" label="Talbot: M" value={st.talbotM} step={2} min={4} max={80} onChange={(v) => set({ talbotM: Math.round(v) })} />
          <NumField id="ste" label="Stehfest: N (par)" value={st.stehfestN} step={2} min={4} max={30} onChange={(v) => set({ stehfestN: 2 * Math.round(v / 2) })} />
          <NumField id="bk" label="Bromwich: K términos" value={st.bromK} step={500} min={50} max={50000} onChange={(v) => set({ bromK: Math.round(v) })} />
          <NumField id="bg" label={<Tex tex="\gamma\ \text{(Bromwich)}" />} value={st.bromGamma} step={0.1} onChange={(bromGamma) => set({ bromGamma })} />
        </Block>
      </aside>
      <div className="results-panel">
        {q.error && <Failure message={q.error} />}
        {!r && !q.error && <Busy label="Invirtiendo con cuatro métodos…" />}
        {r && <>
          <Warnings items={r.warnings} />
          <Block title="Las cuatro inversas">
            <Plot ariaLabel="inversas" height={330} onReady={(el) => (plotRef.current = el)} data={[
              ...(r.exact ? [{ x: r.ts, y: r.exact, name: 'exacta', line: { color: t.axis, width: 4 } }] : []),
              ...r.methods.map((m: any, i: number) => ({ x: r.ts, y: m.vals.map((v: number) => (Math.abs(v) < 1e6 ? v : NaN)), name: m.name, mode: 'lines', line: { color: cols[i % 4], width: 1.6, dash: ['solid', 'dash', 'dot', 'dashdot'][i % 4] } })),
            ]} layout={{ xaxis: { title: 't' } }} />
            {r.closed && <div className="result-tex"><Tex display tex={`f(t) = ${r.closed.tex}`} /><span className="tag exact">por residuos</span></div>}
          </Block>
          {(st.level === 'computacional' || st.level === 'visual') && r.exact && <Block title="Error de cada método">
            <Plot ariaLabel="errores" height={300} data={r.methods.map((m: any, i: number) => ({ x: r.ts, y: m.vals.map((v: number, k: number) => Math.max(Math.abs(v - (r.exact ?? r.symVals)[k]), 1e-17)), name: m.name, line: { color: cols[i % 4] } }))}
              layout={{ xaxis: { title: 't' }, yaxis: { type: 'log', exponentformat: 'power', title: '|error|' } }} />
          </Block>}
          {st.level === 'computacional' && <>
            <Metrics rows={[
              ...r.errors.map((e: any) => ({ label: e.name, value: e.maxAbs, note: `${e.note} · ${e.ms.toFixed(1)} ms`, kind: 'error' as const })),
              { label: 'Referencia', value: r.refSource ?? 'ninguna (escribe la f exacta)', kind: 'info' },
              { label: 'Polos encontrados', value: r.poles.length ? r.poles.map((p: any) => `${p.p[0].toFixed(4)}${p.p[1] >= 0 ? '+' : '−'}${Math.abs(p.p[1]).toFixed(4)}i${p.mult > 1 ? ` (×${p.mult})` : ''}`).join(', ') : '—', kind: 'info' },
            ]} />
            <Actions lab="verificacion-inversion" title={`L⁻¹{${st.F}}`} method="Residuos, Talbot, Stehfest, Bromwich-trapecio"
              params={{ F: st.F, exacta: st.Fexact, M: st.talbotM, N: st.stehfestN, K: st.bromK }} plotEl={() => plotRef.current}
              metrics={Object.fromEntries(r.errors.map((e: any) => [e.name, e.maxAbs]))}
              csv={() => ({ columns: ['t', 'exacta', ...r.methods.map((m: any) => m.name)], rows: r.ts.map((tt: number, i: number) => [tt, r.exact ? r.exact[i] : NaN, ...r.methods.map((m: any) => m.vals[i])]) })} onReset={reset} />
          </>}
        </>}
      </div>
    </div>
  );
}

function InversionTheory() {
  return (
    <div className="theory">
      <h3>Fórmula de Bromwich</h3>
      <Md>{'Si $f$ es continua a trozos, de orden exponencial $\\alpha$ y de variación acotada cerca de $t$, entonces para $\\gamma>\\alpha$: $\\frac{f(t^+)+f(t^-)}{2}=\\lim_{R\\to\\infty}\\frac{1}{2\\pi i}\\int_{\\gamma-iR}^{\\gamma+iR}F(s)e^{st}ds$. Es la inversión de Fourier aplicada a $f(t)e^{-\\gamma t}$.'}</Md>
      <h3>Residuos</h3>
      <Md>{'Si $F$ es racional propia, $F(s)e^{st}\\to0$ sobre semicírculos grandes a la izquierda (lema de Jordan, $t>0$), y el teorema de los residuos da $f(t)=\\sum_k\\mathrm{Res}(F(s)e^{st},p_k)$. El laboratorio calcula cada residuo como integral sobre una circunferencia pequeña con la regla del trapecio, que converge geométricamente porque el integrando es analítico en un anillo; así no hace falta derivar para polos múltiples. **Hipótesis que se usan:** $F$ racional, propia (si no, aparecen deltas), polos conocidos.'}</Md>
      <h3>Talbot fijo (Abate–Valkó)</h3>
      <Md>{'Deforma la recta de Bromwich en $s(\\theta)=r\\theta(\\cot\\theta+i)$, $-\\pi<\\theta<\\pi$, $r=\\frac{2M}{5t}$, donde $e^{st}$ decae rápido, y aplica el trapecio en $\\theta$. **Hipótesis:** las singularidades de $F$ deben quedar dentro del contorno (cerca del eje real negativo). Con polos complejos de parte imaginaria grande, o $t$ grande, el contorno puede pasar cerca de un polo y la precisión cae: es lo que se ve con $1/((s+1)^2+4)$ a $t$ grandes.'}</Md>
      <h3>Gaver–Stehfest</h3>
      <Md>{'$f(t)\\approx\\frac{\\ln2}{t}\\sum_{k=1}^{N}V_kF\\left(\\frac{k\\ln2}{t}\\right)$ sólo con $F$ en reales. Los $V_k$ alternan y crecen enormemente, por lo que con doble precisión el óptimo es $N\\approx14$–$18$; aumentar $N$ **empeora** el resultado por cancelación. **Falla con funciones oscilantes**: $F$ en el eje real no "ve" bien las oscilaciones.'}</Md>
      <h3>Bromwich discretizado (Dubner–Abate)</h3>
      <Md>{'Aproxima la integral sobre $\\mathrm{Re}\\,s=\\gamma$ por una serie de Fourier de periodo $2T$: error de discretización $\\sim e^{-2\\gamma T}$ y error de truncamiento lento (como $1/K$ si $F\\sim1/s$). Es el más simple y el más lento: sirve de referencia independiente.'}</Md>
      <Refs items={[REF.SCH_4, REF.APO_16, REF.BC_6, REF.OW_9, REF.NUM]} />
    </div>
  );
}

// -------------------------------------------------------------- FFT vs DFT
function FFTBench({ st, reset }: any) {
  const Ns = [16, 32, 64, 100, 128, 256, 500, 512, 1024, 2048, 4096, 8192, 16384, 65536];
  const q = useCompute(() => compute('fftBenchJob', { Ns }, 120000), []);
  const r: any = q.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);
  if (st.level === 'teorico') return (
    <div className="theory">
      <h3>DFT y FFT</h3>
      <Md>{'$X_k=\\sum_{n=0}^{N-1}x_ne^{-2\\pi ikn/N}$. La matriz $\\frac1{\\sqrt N}(e^{-2\\pi ikn/N})$ es unitaria, así que la DFT es un cambio de base ortonormal en $\\mathbb C^N$ (Parseval discreto). La FFT de Cooley–Tukey separa índices pares e impares: $X_k=E_k+e^{-2\\pi ik/N}O_k$, $X_{k+N/2}=E_k-e^{-2\\pi ik/N}O_k$, y resuelve $T(N)=2T(N/2)+O(N)$, es decir $O(N\\log N)$. Para $N$ que no es potencia de 2 se usa Bluestein: $2kn=k^2+n^2-(k-n)^2$ convierte la DFT en una convolución, que se calcula con FFT de tamaño potencia de 2.'}</Md>
      <Refs items={[REF.SS_7, REF.OSG_6, REF.BRI]} />
    </div>);
  if (q.error) return <Failure message={q.error} />;
  if (!r) return <Busy label="Midiendo tiempos (esto tarda unos segundos)…" />;
  const rows = r.rows;
  return (
    <>
      <Block title="Tiempo de ejecución en tu dispositivo">
        <Plot ariaLabel="tiempos" height={340} onReady={(el) => (plotRef.current = el)} data={[
          { x: rows.map((q: any) => q.n), y: rows.map((q: any) => q.fft), name: 'FFT (radix-2 o Bluestein)', mode: 'lines+markers', line: { color: t.c1 } },
          { x: rows.filter((q: any) => Number.isFinite(q.dft)).map((q: any) => q.n), y: rows.filter((q: any) => Number.isFinite(q.dft)).map((q: any) => q.dft), name: 'DFT directa', mode: 'lines+markers', line: { color: t.c2 } },
        ]} layout={{ xaxis: { type: 'log', title: 'N' }, yaxis: { type: 'log', title: 'ms', exponentformat: 'power' } }} />
        <Md>{'La pendiente de la DFT directa es $\\approx2$ ($N^2$); la de la FFT, $\\approx1$ (con el factor $\\log N$). Los tamaños 100 y 500 no son potencias de 2 y usan Bluestein.'}</Md>
      </Block>
      {st.level === 'computacional' && <>
        <table className="metrics"><thead><tr><th>N</th><th>FFT (ms)</th><th>DFT (ms)</th><th>DFT/FFT</th><th>máx |FFT − DFT|</th></tr></thead>
          <tbody>{rows.map((q: any) => <tr key={q.n}><td>{q.n}</td><td>{q.fft.toFixed(4)}</td><td>{Number.isFinite(q.dft) ? q.dft.toFixed(2) : '—'}</td><td>{Number.isFinite(q.ratio) ? q.ratio.toFixed(0) : '—'}</td><td>{Number.isFinite(q.err) ? q.err.toExponential(1) : '—'}</td></tr>)}</tbody></table>
        <Actions lab="verificacion-fft" title="FFT frente a DFT" method="Radix-2 iterativa, Bluestein, DFT directa"
          params={{ Ns: Ns.join(',') }} plotEl={() => plotRef.current} metrics={Object.fromEntries(rows.filter((q: any) => Number.isFinite(q.ratio)).map((q: any) => ['N=' + q.n, q.ratio]))}
          csv={() => ({ columns: ['N', 'fft_ms', 'dft_ms', 'max_err'], rows: rows.map((q: any) => [q.n, q.fft, q.dft, q.err]) })} onReset={reset} />
      </>}
    </>
  );
}
