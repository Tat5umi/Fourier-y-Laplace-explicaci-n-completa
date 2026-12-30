/**
 * Ecuaciones en derivadas parciales: diferencias finitas contra la solución exacta (serie de
 * Fourier o d'Alembert). Estabilidad, orden de convergencia, oscilaciones espurias, energía,
 * dispersión numérica e iteraciones para Laplace.
 */
import { useEffect, useRef, useState } from 'react';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import { compileReal } from '../core/expr';
import { Edp2DTime, Fem2D } from './Edp2D';
import { Actions, Block, Busy, Failure, LabHeader, LevelTabs, MathInput, Md, Metrics, NumField, ParamSliders, Refs, Select, Slider, Tex, Warnings, useCompute, useHashState, type Level } from '../ui/kit';
import { coma, entero } from '../core/formato';

type Mode = 'calor' | 'ondas' | 'laplace' | 'dos_d' | 'fem2d';
const DEF = {
  mode: 'calor' as Mode, level: 'visual' as Level, params: {} as Record<string, number>,
  // calor
  hf: 'u(x-0.3)*u(0.6-x)', alpha: 1, hL: 1, hT: 0.05, hN: 80, r: 0.4, scheme: 'ftcs' as 'ftcs' | 'btcs' | 'cn', bc: 'dirichlet' as 'dirichlet' | 'neumann',
  // ondas
  wf: '0.1*(x<0.3 ? x/0.3 : (1-x)/0.7)', wg: '0', c: 1, wL: 1, wT: 2, wN: 100, nu: 0.9,
  // laplace
  lh: 'sin(pi*x) + 0.5*sin(3*pi*x)', lN: 32, method: 'sor' as 'jacobi' | 'gs' | 'sor', omega: 0, tol: 1e-10,
  // 2D
  p2kind: 'calor' as 'calor' | 'ondas', p2data: 'gauss', p2N: 32, p2s: 0.2, p2nu: 0.5, p2T: 0.02,
  femP: 'seno', femN: 16,
};
const HEAT_PRESETS = [
  { label: 'Escalón (bloque caliente)', f: 'u(x-0.3)*u(0.6-x)' },
  { label: 'Dos modos de Fourier', f: 'sin(pi*x) + 0.5*sin(3*pi*x)' },
  { label: 'Triángulo', f: '1 - abs(2*x - 1)' },
  { label: 'Pico estrecho', f: 'exp(-200*(x-0.4)^2)' },
  { label: 'Incompatible con el borde: f = 1', f: '1' },
];
const WAVE_PRESETS = [
  { label: 'Cuerda pulsada en x = 0,3', f: '0.1*(x<0.3 ? x/0.3 : (1-x)/0.7)', g: '0' },
  { label: 'Pulso gaussiano', f: 'exp(-300*(x-0.5)^2)', g: '0' },
  { label: 'Golpe (velocidad inicial)', f: '0', g: 'u(x-0.45)*u(0.55-x)' },
  { label: 'Modo normal n = 3', f: 'sin(3*pi*x)', g: '0' },
  { label: 'Pulso estrecho (dispersión numérica)', f: 'exp(-3000*(x-0.3)^2)', g: '0' },
];
const LAP_PRESETS = [
  { label: 'Dos modos', h: 'sin(pi*x) + 0.5*sin(3*pi*x)' },
  { label: 'Parábola x(1 − x)', h: '4*x*(1-x)' },
  { label: 'Tapa caliente con esquinas discontinuas', h: '1' },
  { label: 'Escalón en la tapa', h: 'u(x-0.5)' },
];
const HEAT = [[0, '#0e1726'], [0.25, '#1f4e8c'], [0.5, '#2e7d5b'], [0.75, '#f3c26b'], [1, '#c0392b']];
const DIV = [[0, '#1f4e8c'], [0.5, '#f5f7fa'], [1, '#c0392b']];
const sci = (x: number) => { if (!Number.isFinite(x)) return '\\infty'; const [m, e] = x.toExponential(2).split('e'); return `${m}\\cdot10^{${Number(e)}}`; };
const names = (srcs: string[]) => { const s = new Set<string>(); for (const x of srcs) { try { compileReal(x, 'x').params.forEach((p) => s.add(p)); } catch { /* se muestra en el campo */ } } return [...s]; };

export default function Edp() {
  const [st, set, reset] = useHashState(DEF);
  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 8 · Ecuaciones en derivadas parciales" title="Diferencias finitas frente a la solución exacta"
        problem="Un esquema de diferencias finitas reemplaza derivadas por cocientes. ¿Cuándo converge a la solución verdadera? ¿Por qué un paso de tiempo apenas mayor hace explotar el cálculo, y por qué un esquema «incondicionalmente estable» puede dar oscilaciones falsas?"
        objective="Resolver calor, ondas y Laplace con varios esquemas, compararlos con la serie de Fourier o la fórmula de d'Alembert, y medir órdenes de convergencia, estabilidad (von Neumann, CFL), conservación de energía, dispersión y velocidad de las iteraciones; en dos dimensiones, calor y ondas en el cuadrado y elementos finitos lineales." />
      <div className="seg big" role="radiogroup" aria-label="Ecuación">
        {(['calor', 'ondas', 'laplace', 'dos_d', 'fem2d'] as const).map((m) => <button key={m} role="radio" aria-checked={st.mode === m} className={st.mode === m ? 'on' : ''} onClick={() => set({ mode: m })}>{m === 'calor' ? 'Calor  uₜ = α uₓₓ' : m === 'ondas' ? 'Ondas  uₜₜ = c² uₓₓ' : m === 'laplace' ? 'Laplace  Δu = 0' : m === 'dos_d' ? 'Calor y ondas en 2D' : 'Elementos finitos 2D'}</button>)}
      </div>
      {st.mode === 'calor' ? <Calor st={st} set={set} reset={reset} /> : st.mode === 'ondas' ? <Ondas st={st} set={set} reset={reset} /> : st.mode === 'laplace' ? <LaplaceLab st={st} set={set} reset={reset} /> : st.mode === 'dos_d' ? <Edp2DTime st={st} set={set} /> : <Fem2D st={st} set={set} />}
    </div>
  );
}

/** Deslizador de tiempo con reproducción (sólo se mueve si el usuario pulsa ▶). */
function TimeScrub({ n, k, setK, times }: { n: number; k: number; setK: (k: number) => void; times: number[] }) {
  const [playing, setPlaying] = useState(false);
  const kRef = useRef(k); kRef.current = k;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => { const nk = kRef.current + 1; if (nk >= n) { setPlaying(false); return; } setK(nk); }, 60);
    return () => clearInterval(id);
  }, [playing, n]);
  return (
    <div className="scrub">
      <button onClick={() => { if (k >= n - 1) setK(0); setPlaying(!playing); }} aria-label={playing ? 'Pausa' : 'Reproducir'}>{playing ? '❚❚' : '▶'}</button>
      <Slider id="tk" label={<span>tiempo <Tex tex={`t = ${times[k]?.toPrecision(4) ?? 0}`} /></span>} value={k} min={0} max={n - 1} step={1} onChange={(v) => { setPlaying(false); setK(Math.round(v)); }} />
    </div>
  );
}

function ConvStudy({ args, label }: { args: any; label: string }) {
  const [go, setGo] = useState(0);
  const q = useCompute(() => (go ? compute('pdeConvergenceJob', args, 120000) : Promise.resolve(null)), [go, JSON.stringify(args)]);
  const r: any = q.data, t = theme();
  return (
    <Block title="Orden de convergencia en malla">
      <Md>{label}</Md>
      <div className="actions"><button className="primary" onClick={() => setGo(go + 1)} disabled={q.busy && go > 0}>Medir el orden</button></div>
      {q.busy && go > 0 && <Busy label="Refinando la malla…" />}
      {q.error && <Failure message={q.error} />}
      {r && <>
        <Plot ariaLabel="error según N" height={260} data={[{ x: r.rows.map((x: any) => x.N), y: r.rows.map((x: any) => (Number.isFinite(x.err) ? x.err : null)), mode: 'lines+markers', line: { color: t.c1 }, name: 'error ‖·‖∞' }]}
          layout={{ xaxis: { title: 'N', type: 'log' }, yaxis: { title: 'error', type: 'log', exponentformat: 'power' } }} />
        <Metrics rows={[{ label: 'Orden medido (pendiente de los tres últimos puntos)', value: r.order, kind: 'approx' }, ...r.rows.map((x: any) => ({ label: `N = ${x.N}`, value: x.err, kind: 'error' as const, note: `${x.ms.toFixed(0)} ms` }))]} />
      </>}
    </Block>
  );
}

// ------------------------------------------------------------------ calor
function Calor({ st, set, reset }: any) {
  const ps = names([st.hf]), params = Object.fromEntries(ps.map((n) => [n, st.params[n] ?? 1]));
  const q = useCompute(() => compute('heatJob', { f: st.hf.replace(/\bx\b/g, 't'), params, alpha: st.alpha, L: st.hL, T: st.hT, N: st.hN, r: st.r, scheme: st.scheme, bc: st.bc }, 90000), [st.hf, JSON.stringify(params), st.alpha, st.hL, st.hT, st.hN, st.r, st.scheme, st.bc]);
  const r: any = q.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);
  const [k, setK] = useState(0); const kk = r ? Math.min(k, r.snapT.length - 1) : 0;
  useEffect(() => setK(r ? r.snapT.length - 1 : 0), [r]);
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Problema">
          <div className="result-tex"><Tex display tex={`\\begin{gathered}u_t=${st.alpha}\\,u_{xx},\\quad 0<x<${st.hL},\\quad u(x,0)=f(x)\\\\ ${st.bc === 'dirichlet' ? `u(0,t)=u(${st.hL},t)=0` : `u_x(0,t)=u_x(${st.hL},t)=0`}\\end{gathered}`} /></div>
          <MathInput id="hf" label="f(x)" variable="x" value={st.hf} onChange={(hf) => set({ hf })} hint="Escribe en x. Saltos permitidos: u(x−a), sign, abs…" />
          {ps.length > 0 && <ParamSliders idp="hp" names={ps} values={params} onChange={(p) => set({ params: p })} />}
          <Select id="hpre" label="Ejemplos" value="" onChange={(v) => { const p = HEAT_PRESETS[Number(v)]; if (p) set({ hf: p.f }); }} options={[{ value: '', label: '—' }, ...HEAT_PRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
          <Select id="bc" label="Condición de borde" value={st.bc} onChange={(bc) => set({ bc })} options={[{ value: 'dirichlet', label: 'Dirichlet: extremos a 0' }, { value: 'neumann', label: 'Neumann: extremos aislados' }]} />
          <div className="row2"><NumField id="al" label="α" value={st.alpha} step={0.1} min={0.001} onChange={(alpha) => set({ alpha })} /><NumField id="hT" label="T final" value={st.hT} step={0.01} min={0.0001} onChange={(hT) => set({ hT })} /></div>
        </Block>
        <Block title="Esquema">
          <Select id="sch" label="Método" value={st.scheme} onChange={(scheme) => set({ scheme })} options={[{ value: 'ftcs', label: 'FTCS (explícito)' }, { value: 'btcs', label: 'BTCS (implícito)' }, { value: 'cn', label: 'Crank–Nicolson' }]} />
          <NumField id="hN" label="N (intervalos en x)" value={st.hN} step={10} min={4} max={2000} onChange={(hN) => set({ hN: Math.round(hN) })} />
          <NumField id="r" label="r = αΔt/Δx²" value={st.r} step={0.02} min={0.001} onChange={(r_) => set({ r: r_ })} />
          <div className="hint">FTCS es estable sólo con r ≤ 1/2. Prueba 0,48 y luego 0,52. Con Crank–Nicolson y el escalón, prueba r = 20.</div>
        </Block>
      </aside>
      <div className="results-panel">
        <LevelTabs level={st.level} onChange={(level) => set({ level })} />
        {st.level === 'teorico' ? <HeatTheory /> : <>
          {q.error && <Failure message={q.error} />}
          {!r && !q.error && <Busy />}
          {r && <>
            <Warnings items={r.warnings} />
            <Block title="Solución en el espacio-tiempo">
              <Plot ariaLabel="u(x,t)" height={300} data={[{ type: 'heatmap', x: r.xs.filter((_: any, j: number) => j % r.stride === 0), y: r.snapT, z: r.snapU.map((row: number[]) => row.filter((_, j) => j % r.stride === 0)), colorscale: HEAT, colorbar: { title: 'u', thickness: 10 } }]} layout={{ xaxis: { title: 'x' }, yaxis: { title: 't' }, margin: { r: 60 } }} />
            </Block>
            <Block title="Corte en un instante: esquema frente a solución exacta">
              <TimeScrub n={r.snapT.length} k={kk} setK={setK} times={r.snapT} />
              <Plot ariaLabel="perfil en un instante" height={280} onReady={(el) => (plotRef.current = el)} data={[
                { x: r.xsS, y: r.exSnap[kk], name: kk === 0 ? 'f(x)' : 'exacta (serie de Fourier)', line: { color: t.axis, width: 5 } },
                { x: r.xs, y: r.snapU[kk], name: r.scheme, mode: r.xs.length <= 120 ? 'lines+markers' : 'lines', marker: { size: 4 }, line: { color: t.c2, width: 1.6 } },
              ]} layout={{ xaxis: { title: 'x' } }} />
              <Md>{`$\\Delta x=${r.dx.toPrecision(3)}$, $\\Delta t=${r.dt.toPrecision(3)}$, $r=${r.r.toPrecision(4)}$, ${r.steps} pasos. Error final $\\|u_{\\rm num}-u\\|_\\infty=${sci(r.errFinal)}$.`}</Md>
            </Block>
            {st.level === 'computacional' && <>
              <Block title="Estabilidad: factor de amplificación de von Neumann">
                <Plot ariaLabel="factor de amplificación G" height={260} data={[{ x: r.thetas, y: r.G, name: 'G(θ)', line: { color: t.c1, width: 2 } }]}
                  layout={{ xaxis: { title: 'θ = kΔx' }, yaxis: { title: 'G', range: [-1.6, 1.1] }, shapes: [{ type: 'rect', x0: 0, x1: Math.PI, y0: -1, y1: 1, fillcolor: t.c3 + '18', line: { width: 0 } }] }} />
                <Md>{'Cada modo $e^{ijθ}$ se multiplica por $G(θ)$ en cada paso. El esquema es estable si $|G|\\le1$ para todo $θ$ (banda verde).'}</Md>
                <Metrics rows={[
                  { label: '$\\max_θ|G(θ)|$', value: r.Gmax, kind: r.Gmax > 1 + 1e-12 ? 'error' : 'info' },
                  { label: 'Error final $\\|\\cdot\\|_\\infty$', value: r.errFinal, kind: 'error' },
                  { label: 'Violación del principio del máximo (relativa)', value: r.maxViolation, kind: r.maxViolation > 1e-12 ? 'error' : 'info' },
                  { label: 'Máximo de TV(uⁿ)/TV(u⁰)', value: r.tvMax, kind: r.tvMax > 1 + 1e-9 ? 'error' : 'info', note: 'la ecuación exacta da ≤ 1' },
                  { label: 'Cota de la cola de la serie exacta', value: r.tail, kind: 'approx', note: 'modos despreciados, en el primer instante guardado' },
                  { label: 'Tiempo total / de la serie exacta', value: `${r.timing.total.toFixed(0)} ms / ${r.timing.exact.toFixed(0)} ms`, kind: 'info' },
                ]} />
                <Plot ariaLabel="error en el tiempo" height={220} data={[{ x: r.errHist.map((e: any) => e.t), y: r.errHist.map((e: any) => e.err), mode: 'lines+markers', line: { color: t.c2 }, name: 'error' }]} layout={{ xaxis: { title: 't' }, yaxis: { title: '‖u_num − u‖∞', type: 'log', exponentformat: 'power' } }} />
                <Actions lab="edp-calor" title={`Calor: ${st.hf}, ${r.scheme}`} method={`${r.scheme}, N = ${st.hN}, r = ${coma(r.r.toPrecision(4))}`} params={{ f: st.hf, alpha: st.alpha, T: st.hT, N: st.hN, r: st.r, esquema: st.scheme, borde: st.bc, ...params }}
                  metrics={{ error_final: r.errFinal, Gmax: r.Gmax, tv_max: r.tvMax, violacion_max: r.maxViolation, pasos: r.steps }}
                  csv={() => ({ columns: ['x', 'u_num', 'u_exacta'], rows: r.xsS.map((x: number, i: number) => [x, r.uFinalS[i], r.exFinal[i]]) })} plotEl={() => plotRef.current} onReset={reset} />
              </Block>
              <ConvStudy args={{ kind: 'calor', f: st.hf.replace(/\bx\b/g, 't'), params, scheme: st.scheme, ratio: st.scheme === 'ftcs' ? 'r' : 'lambda', value: st.scheme === 'ftcs' ? Math.min(st.r, 0.5) : st.hT / 10, alpha: st.alpha, L: st.hL, T: st.hT }}
                label={st.scheme === 'ftcs' ? 'Con $r$ fijo ($\\Delta t\\propto\\Delta x^2$), FTCS tiene error $O(\\Delta t+\\Delta x^2)=O(\\Delta x^2)$: se espera orden 2 si $f$ es suave y compatible con el borde.' : `Con $\\Delta t=\\lambda\\,\\Delta x$ ($\\lambda=T/10$), ${st.scheme === 'btcs' ? 'BTCS tiene error $O(\\Delta t+\\Delta x^2)=O(\\Delta x)$: orden 1' : 'Crank–Nicolson tiene error $O(\\Delta t^2+\\Delta x^2)$: orden 2'} si $f$ es suave. Con datos discontinuos el orden observado baja.`} />
            </>}
          </>}
        </>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ ondas
function Ondas({ st, set, reset }: any) {
  const ps = names([st.wf, st.wg]), params = Object.fromEntries(ps.map((n) => [n, st.params[n] ?? 1]));
  const tx = (s: string) => s.replace(/\bx\b/g, 't');
  const q = useCompute(() => compute('waveJob', { f: tx(st.wf), g: tx(st.wg), params, c: st.c, L: st.wL, T: st.wT, N: st.wN, nu: st.nu }, 90000), [st.wf, st.wg, JSON.stringify(params), st.c, st.wL, st.wT, st.wN, st.nu]);
  const r: any = q.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);
  const [k, setK] = useState(0); const kk = r ? Math.min(k, r.snapT.length - 1) : 0;
  useEffect(() => setK(0), [r]);
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Problema">
          <div className="result-tex"><Tex display tex={`\\begin{gathered}u_{tt}=${st.c}^2u_{xx},\\quad u(0,t)=u(${st.wL},t)=0\\\\ u(x,0)=f(x),\\quad u_t(x,0)=g(x)\\end{gathered}`} /></div>
          <MathInput id="wf" label="f(x) (posición inicial)" variable="x" value={st.wf} onChange={(wf) => set({ wf })} />
          <MathInput id="wg" label="g(x) (velocidad inicial)" variable="x" value={st.wg} onChange={(wg) => set({ wg })} />
          {ps.length > 0 && <ParamSliders idp="wp" names={ps} values={params} onChange={(p) => set({ params: p })} />}
          <Select id="wpre" label="Ejemplos" value="" onChange={(v) => { const p = WAVE_PRESETS[Number(v)]; if (p) set({ wf: p.f, wg: p.g }); }} options={[{ value: '', label: '—' }, ...WAVE_PRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
          <div className="row2"><NumField id="c" label="c" value={st.c} step={0.1} min={0.01} onChange={(c) => set({ c })} /><NumField id="wT" label="T final" value={st.wT} step={0.1} min={0.01} onChange={(wT) => set({ wT })} /></div>
        </Block>
        <Block title="Esquema: salto de rana">
          <NumField id="wN" label="N (intervalos en x)" value={st.wN} step={10} min={4} max={4000} onChange={(wN) => set({ wN: Math.round(wN) })} />
          <NumField id="nu" label="ν = cΔt/Δx (número de Courant)" value={st.nu} step={0.05} min={0.01} onChange={(nu) => set({ nu })} />
          <div className="hint">CFL: estable si ν ≤ 1. Con ν = 1 el esquema es exacto en los nodos. Prueba 1,02.</div>
        </Block>
      </aside>
      <div className="results-panel">
        <LevelTabs level={st.level} onChange={(level) => set({ level })} />
        {st.level === 'teorico' ? <WaveTheory /> : <>
          {q.error && <Failure message={q.error} />}
          {!r && !q.error && <Busy />}
          {r && <>
            <Warnings items={r.warnings} />
            <Block title="Solución en el espacio-tiempo">
              <Plot ariaLabel="u(x,t)" height={300} data={[{ type: 'heatmap', x: r.xs, y: r.snapT, z: r.snapU, colorscale: DIV, zmid: 0, colorbar: { title: 'u', thickness: 10 } }]} layout={{ xaxis: { title: 'x' }, yaxis: { title: 't' }, margin: { r: 60 } }} />
              <Md>{'Las diagonales son las características $x\\pm ct=$ constante: las ondas viajan a velocidad $c$ y se reflejan invertidas en los extremos fijos.'}</Md>
            </Block>
            <Block title="La cuerda en un instante">
              <TimeScrub n={r.snapT.length} k={kk} setK={setK} times={r.snapT} />
              <Plot ariaLabel="forma de la cuerda" height={260} onReady={(el) => (plotRef.current = el)} data={[
                { x: r.xs, y: r.exSnap[kk], name: "exacta (d'Alembert)", line: { color: t.axis, width: 5 } },
                { x: r.xs, y: r.snapU[kk], name: 'salto de rana', line: { color: t.c1, width: 1.6 } },
              ]} layout={{ xaxis: { title: 'x' } }} />
              <Md>{`$\\nu=${r.nu.toPrecision(4)}$, ${r.steps} pasos. Error final ${Number.isFinite(r.errFinal) ? coma(r.errFinal.toExponential(2)) : '$\\infty$'}.`}</Md>
            </Block>
            {st.level === 'computacional' && <>
              <Block title="Energía y dispersión">
                <Metrics rows={[
                  { label: 'Error final $\\|\\cdot\\|_\\infty$', value: r.errFinal, kind: 'error' },
                  { label: 'Deriva relativa de la energía discreta', value: r.energyDrift, kind: 'error', note: 'el salto de rana la conserva exactamente (salvo redondeo) si ν ≤ 1' },
                  { label: 'Tiempo', value: `${r.ms.toFixed(0)} ms`, kind: 'info' },
                ]} />
                <Plot ariaLabel="dispersión" height={260} data={[{ x: r.thetas, y: r.disp, name: `ν = ${coma(r.nu.toPrecision(3))}`, line: { color: t.c1, width: 2 } }, { x: [0, Math.PI], y: [1, 1], name: 'exacto', line: { color: t.axis, dash: 'dash' } }]}
                  layout={{ xaxis: { title: 'kΔx (π = la onda más corta de la malla)' }, yaxis: { title: 'velocidad de fase numérica / c' } }} />
                <Md>{'Las ondas cortas viajan más despacio que $c$ en la malla: un pulso estrecho se deforma y deja una estela de oscilaciones detrás. Es **dispersión numérica**, no difusión: la energía se conserva. Con $\\nu=1$ la curva es exactamente $1$.'}</Md>
                <Plot ariaLabel="error en el tiempo" height={220} data={[{ x: r.errHist.map((e: any) => e.t), y: r.errHist.map((e: any) => e.err), mode: 'lines+markers', line: { color: t.c2 }, name: 'error' }]} layout={{ xaxis: { title: 't' }, yaxis: { title: '‖u_num − u‖∞', type: 'log', exponentformat: 'power' } }} />
                <Actions lab="edp-ondas" title={`Ondas: f = ${st.wf}, g = ${st.wg}`} method={`Salto de rana, N = ${st.wN}, ν = ${coma(r.nu.toPrecision(4))}`} params={{ f: st.wf, g: st.wg, c: st.c, T: st.wT, N: st.wN, nu: st.nu, ...params }}
                  metrics={{ error_final: r.errFinal, deriva_energia: r.energyDrift, pasos: r.steps }}
                  csv={() => ({ columns: ['x', 'u_num', 'u_exacta'], rows: r.xs.map((x: number, i: number) => [x, r.u[i], r.exFinal[i]]) })} plotEl={() => plotRef.current} onReset={reset} />
              </Block>
              <ConvStudy args={{ kind: 'ondas', f: tx(st.wf), g: tx(st.wg), params, ratio: 'lambda', value: Math.min(st.nu, 1), c: st.c, L: st.wL, T: st.wT }}
                label={'Con $\\nu$ fijo, el salto de rana tiene error $O(\\Delta x^2)$ para datos suaves. Para la cuerda pulsada (con esquinas) el orden observado es menor; con $\\nu=1$ el error es de redondeo.'} />
            </>}
          </>}
        </>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Laplace
function LaplaceLab({ st, set, reset }: any) {
  const ps = names([st.lh]), params = Object.fromEntries(ps.map((n) => [n, st.params[n] ?? 1]));
  const omega = st.omega > 0 ? st.omega : 2 / (1 + Math.sin(Math.PI / st.lN));
  const q = useCompute(() => compute('laplacePdeJob', { h: st.lh.replace(/\bx\b/g, 't'), params, N: st.lN, method: st.method, omega, tol: st.tol }, 120000), [st.lh, JSON.stringify(params), st.lN, st.method, omega, st.tol]);
  const [sweep, setSweep] = useState(0);
  const sq = useCompute(() => (sweep ? compute('sorSweepJob', { h: st.lh.replace(/\bx\b/g, 't'), params, N: st.lN }, 120000) : Promise.resolve(null)), [sweep, st.lh, st.lN, JSON.stringify(params)]);
  const r: any = q.data, s: any = sq.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);
  const axis = r ? Array.from({ length: r.N + 1 }, (_, i) => i / r.N) : [];
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Problema">
          <div className="result-tex"><Tex display tex={`\\begin{gathered}\\Delta u=0\\ \\text{en}\\ (0,1)^2\\\\ u(x,1)=h(x),\\ u=0\\ \\text{en los otros lados}\\end{gathered}`} /></div>
          <MathInput id="lh" label="h(x)" variable="x" value={st.lh} onChange={(lh) => set({ lh })} />
          {ps.length > 0 && <ParamSliders idp="lp" names={ps} values={params} onChange={(p) => set({ params: p })} />}
          <Select id="lpre" label="Ejemplos" value="" onChange={(v) => { const p = LAP_PRESETS[Number(v)]; if (p) set({ lh: p.h }); }} options={[{ value: '', label: '—' }, ...LAP_PRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
        </Block>
        <Block title="Iteración">
          <Select id="met" label="Método" value={st.method} onChange={(method) => set({ method })} options={[{ value: 'jacobi', label: 'Jacobi' }, { value: 'gs', label: 'Gauss–Seidel' }, { value: 'sor', label: 'SOR (sobrerrelajación)' }]} />
          <NumField id="lN" label="N (malla N×N)" value={st.lN} step={8} min={4} max={256} onChange={(lN) => set({ lN: Math.round(lN) })} />
          {st.method === 'sor' && <NumField id="om" label={`ω (0 = óptimo ${coma((2 / (1 + Math.sin(Math.PI / st.lN))).toFixed(4))})`} value={st.omega} step={0.05} min={0} max={1.999} onChange={(o) => set({ omega: o })} />}
          <Select id="tol" label="Tolerancia (corrección máxima)" value={String(st.tol)} onChange={(v) => set({ tol: Number(v) })} options={[1e-6, 1e-8, 1e-10, 1e-12].map((x) => ({ value: String(x), label: x.toExponential(0) }))} />
        </Block>
      </aside>
      <div className="results-panel">
        <LevelTabs level={st.level} onChange={(level) => set({ level })} />
        {st.level === 'teorico' ? <LaplaceTheory /> : <>
          {q.error && <Failure message={q.error} />}
          {q.busy && <Busy label="Iterando…" />}
          {r && <>
            <Warnings items={r.warnings} />
            <Block title="Solución">
              <Plot ariaLabel="u(x,y)" height={380} onReady={(el) => (plotRef.current = el)} data={[{ type: 'surface', x: axis, y: axis, z: r.u, colorscale: HEAT, showscale: false, contours: { z: { show: true, usecolormap: true, project: { z: true } } } }]}
                layout={{ margin: { l: 0, r: 0, t: 10, b: 0 }, scene: { xaxis: { title: 'x', gridcolor: t.grid }, yaxis: { title: 'y', gridcolor: t.grid }, zaxis: { title: 'u', gridcolor: t.grid }, camera: { eye: { x: 1.5, y: -1.5, z: 1.1 } } } }} />
              <Md>{`${entero(r.iterations)} iteraciones de ${r.method === 'jacobi' ? 'Jacobi' : r.method === 'gs' ? 'Gauss–Seidel' : `SOR (ω = ${coma(omega.toFixed(4))})`}, ${r.ms.toFixed(0)} ms. Error frente a la serie exacta: ${coma(r.err.toExponential(2))}.`}</Md>
            </Block>
            <Block title="Error frente a la solución exacta">
              <Plot ariaLabel="error" height={300} data={[{ type: 'heatmap', x: axis, y: axis, z: r.u.map((row: number[], j: number) => row.map((v, i) => v - r.exact[j][i])), colorscale: DIV, zmid: 0, colorbar: { title: 'error', thickness: 10, exponentformat: 'power' } }]} layout={{ xaxis: { title: 'x', range: [0, 1] }, yaxis: { title: 'y', range: [0, 1] }, margin: { r: 60 } }} />
            </Block>
            {st.level === 'computacional' && <>
              <Block title="Velocidad de la iteración">
                <Plot ariaLabel="corrección máxima según la iteración" height={260} data={[{ x: r.history.map((h: any) => h[0]), y: r.history.map((h: any) => h[1]), line: { color: t.c1 }, name: 'corrección máxima' }]} layout={{ xaxis: { title: 'iteración' }, yaxis: { title: 'max |uᵏ⁺¹ − uᵏ|', type: 'log', exponentformat: 'power' } }} />
                <Metrics rows={[
                  { label: 'Radio espectral medido (cociente de correcciones)', value: r.rho, kind: 'approx', note: r.method === 'sor' && Math.abs(omega - r.omegaOpt) < 0.02 ? 'en ω óptimo la matriz de iteración no es diagonalizable: el cociente oscila y converge despacio a ρ. Compara lejos de ω_opt' : '' },
                  { label: 'Radio espectral teórico', value: r.rhoTheory, kind: 'exact', note: r.method === 'jacobi' ? '$\\cos\\pi h$' : r.method === 'gs' ? '$\\cos^2\\pi h$' : 'Young' },
                  { label: 'Iteraciones previstas $\\approx\\ln(\\mathrm{tol})/\\ln\\rho$', value: Math.log(st.tol) / Math.log(r.rhoTheory), kind: 'approx' },
                  { label: 'Iteraciones realizadas', value: r.iterations, kind: 'info' },
                  { label: '$\\omega_{\\rm opt}=2/(1+\\sin\\pi h)$', value: r.omegaOpt, kind: 'exact' },
                  { label: 'Error máximo frente a la serie exacta', value: r.err, kind: 'error', note: 'error de discretización $O(h^2)$ + tolerancia' },
                ]} />
                <div className="actions"><button onClick={() => setSweep(sweep + 1)} disabled={st.lN > 64}>Barrer ω (SOR, N ≤ 64)</button></div>
                {sweep > 0 && sq.busy && <Busy label="Resolviendo con 16 valores de ω…" />}
                {s && <Plot ariaLabel="iteraciones según omega" height={260} data={[{ x: s.rows.map((x: any) => x.omega), y: s.rows.map((x: any) => x.iterations), mode: 'lines+markers', line: { color: t.c2 }, name: 'iteraciones' }]}
                  layout={{ xaxis: { title: 'ω' }, yaxis: { title: 'iteraciones (tol 1e−8)', type: 'log' }, shapes: [{ type: 'line', x0: s.omegaOpt, x1: s.omegaOpt, y0: 0, y1: 1, yref: 'paper', line: { color: t.c3, dash: 'dash' } }] }} />}
                <Actions lab="edp-laplace" title={`Laplace: h = ${st.lh}`} method={`${st.method}${st.method === 'sor' ? ` ω = ${coma(omega.toFixed(4))}` : ''}, N = ${st.lN}`} params={{ h: st.lh, N: st.lN, metodo: st.method, omega, tol: st.tol, ...params }}
                  metrics={{ iteraciones: r.iterations, rho_medido: r.rho, rho_teorico: r.rhoTheory, error: r.err }} plotEl={() => plotRef.current} onReset={reset} />
              </Block>
              <ConvStudy args={{ kind: 'laplace', f: st.lh.replace(/\bx\b/g, 't'), params, ratio: 'r', value: 0 }} label={'El esquema de cinco puntos tiene error $O(h^2)$ si la solución es $C^4$ hasta el borde (dato $h$ suave y nulo en las esquinas).'} />
            </>}
          </>}
        </>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ teoría
function HeatTheory() {
  return (
    <div className="theory">
      <h2>La solución exacta</h2>
      <Md>{'Separando variables (ver la página EDP del sitio), con $u=0$ en los extremos: $u(x,t)=\\sum_{n\\ge1}b_ne^{-\\alpha(n\\pi/L)^2t}\\sin\\frac{n\\pi x}{L}$, con $b_n=\\frac2L\\int_0^Lf(x)\\sin\\frac{n\\pi x}{L}\\dd x$. Con $u_x=0$ se usan cosenos y el término $a_0/2$, que es el promedio y se conserva. El laboratorio calcula los $b_n$ por cuadratura adaptativa partiendo en los saltos de $f$ y suma hasta 600 modos; para $t>0$ la cola decae como $e^{-\\alpha(n\\pi/L)^2t}$ y su cota se informa.'}</Md>
      <Md>{'**Principio del máximo.** Si $u$ resuelve la ecuación del calor en $[0,L]\\times[0,T]$, su máximo y su mínimo se alcanzan en $t=0$ o en los extremos. La versión discreta vale para FTCS con $r\\le\\frac12$ (cada valor nuevo es una media ponderada con pesos $r,1-2r,r\\ge0$) y para BTCS con cualquier $r$. Crank–Nicolson **no** la cumple si $r>1$.'}</Md>
      <h2>Los tres esquemas</h2>
      <Md>{'Con $u_j^n\\approx u(j\\Delta x,n\\Delta t)$, $\\delta^2u_j=u_{j+1}-2u_j+u_{j-1}$ y $r=\\alpha\\Delta t/\\Delta x^2$: **FTCS** $u^{n+1}=u^n+r\\,\\delta^2u^n$; **BTCS** $u^{n+1}-r\\,\\delta^2u^{n+1}=u^n$ (sistema tridiagonal, algoritmo de Thomas); **Crank–Nicolson** $u^{n+1}-\\frac r2\\delta^2u^{n+1}=u^n+\\frac r2\\delta^2u^n$. Errores de truncamiento: $O(\\Delta t+\\Delta x^2)$, $O(\\Delta t+\\Delta x^2)$ y $O(\\Delta t^2+\\Delta x^2)$.'}</Md>
      <h2>Estabilidad de von Neumann</h2>
      <Md>{'Sustituyendo $u_j^n=G^ne^{ij\\theta}$ y usando $\\delta^2e^{ij\\theta}=-4\\sin^2\\frac\\theta2\\,e^{ij\\theta}$, con $s=4r\\sin^2\\frac\\theta2$: $G_{\\rm FTCS}=1-s$, $G_{\\rm BTCS}=\\frac1{1+s}$, $G_{\\rm CN}=\\frac{1-s/2}{1+s/2}$. **FTCS** cumple $|G|\\le1$ para todo $\\theta$ si y sólo si $r\\le\\frac12$; los otros dos, para todo $r$.'}</Md>
      <Md>{'**Pero «estable» no es «bueno».** En Crank–Nicolson, $G(\\pi)\\to-1$ cuando $r\\to\\infty$: las frecuencias altas de un dato discontinuo cambian de signo en cada paso y apenas se amortiguan, mientras que en la ecuación exacta desaparecen casi al instante ($e^{-\\alpha k^2t}$). El laboratorio lo detecta porque la variación total crece, cosa que la solución exacta nunca hace.'}</Md>
      <h2>Teorema de equivalencia de Lax</h2>
      <Md>{'Para un problema lineal bien planteado y un esquema **consistente**, el esquema **converge** si y sólo si es **estable**. Consistencia (el error de truncamiento tiende a $0$) es fácil de comprobar; la estabilidad es la condición real. FTCS con $r=0{,}52$ es consistente y no converge.'}</Md>
      <Refs items={[REF.STR_2, REF.STR_4, REF.STR_8, REF.BD_10]} />
    </div>
  );
}
function WaveTheory() {
  return (
    <div className="theory">
      <h2>La solución exacta: d'Alembert</h2>
      <Md>{'En la recta, $u(x,t)=\\frac12[f(x-ct)+f(x+ct)]+\\frac1{2c}\\int_{x-ct}^{x+ct}g(s)\\dd s$. Con extremos fijos en $[0,L]$, la misma fórmula vale con las **extensiones impares y $2L$-periódicas** de $f$ y $g$: la imparidad fuerza $u(0,t)=0$ y la periodicidad, $u(L,t)=0$. Esta es la referencia del laboratorio. Es exacta para cualquier $f$, incluso con esquinas, sin truncar ninguna serie.'}</Md>
      <h2>El salto de rana y la condición CFL</h2>
      <Md>{'$u_j^{n+1}=2u_j^n-u_j^{n-1}+\\nu^2\\delta^2u_j^n$, con $\\nu=c\\Delta t/\\Delta x$. Von Neumann da $G^2-2(1-2\\nu^2\\sin^2\\frac\\theta2)G+1=0$; el producto de las raíces es $1$, así que $|G|=1$ (estable, sin disipación) si y sólo si $\\nu\\sin\\frac\\theta2\\le1$ para todo $\\theta$, es decir, $\\nu\\le1$.'}</Md>
      <Md>{'**Interpretación (Courant, Friedrichs, Lewy, 1928).** $u_j^n$ depende de los datos en $[x_j-n\\Delta x,x_j+n\\Delta x]$; la solución exacta, de $[x_j-ct,x_j+ct]$. Si $\\nu>1$, el dominio numérico no contiene al físico: el esquema no puede «ver» datos de los que la solución depende, y no puede converger.'}</Md>
      <Md>{'**$\\nu=1$ es exacto.** Entonces $u_j^{n+1}=u_{j+1}^n+u_{j-1}^n-u_j^{n-1}$, una identidad que cumple cualquier $F(x-ct)+G(x+ct)$ en los nodos. El laboratorio lo verifica con error $\\sim10^{-16}$.'}</Md>
      <h2>Energía y dispersión</h2>
      <Md>{'La ecuación conserva $E=\\frac12\\int(u_t^2+c^2u_x^2)$ (Strauss §2.2). El salto de rana conserva exactamente una versión discreta, $E^{n+\\frac12}=\\frac{\\Delta x}2\\sum_j\\left[\\left(\\frac{u_j^{n+1}-u_j^n}{\\Delta t}\\right)^2+c^2\\frac{(u_{j+1}^{n+1}-u_j^{n+1})(u_{j+1}^n-u_j^n)}{\\Delta x^2}\\right]$, que es positiva si $\\nu\\le1$. Lo que no conserva es la **velocidad**: de $\\sin\\frac{\\omega\\Delta t}2=\\nu\\sin\\frac{k\\Delta x}2$ sale que la onda de número $k$ viaja a $\\frac{2\\arcsin(\\nu\\sin(k\\Delta x/2))}{\\nu k\\Delta x}\\,c<c$.'}</Md>
      <Refs items={[REF.STR_2, REF.STR_4, REF.STR_8]} />
    </div>
  );
}
function LaplaceTheory() {
  return (
    <div className="theory">
      <h2>La solución exacta</h2>
      <Md>{'Separando variables en el cuadrado con $u(x,1)=h(x)$ y $u=0$ en los otros lados: $u(x,y)=\\sum_{n\\ge1}b_n\\frac{\\sinh n\\pi y}{\\sinh n\\pi}\\sin n\\pi x$, con $b_n=2\\int_0^1h\\sin n\\pi x$. El cociente de senos hiperbólicos se evalúa como $e^{n\\pi(y-1)}\\frac{1-e^{-2n\\pi y}}{1-e^{-2n\\pi}}$ para que no haya desbordamiento.'}</Md>
      <Md>{'**Principio del máximo** (Strauss §6.1): una función armónica en un dominio acotado alcanza su máximo y su mínimo en el borde. El esquema de cinco puntos, $u_{i,j}=\\frac14(u_{i\\pm1,j}+u_{i,j\\pm1})$, lo hereda: cada valor es un promedio de sus vecinos.'}</Md>
      <h2>Tres iteraciones</h2>
      <Md>{'**Jacobi** usa sólo valores viejos; **Gauss–Seidel** usa los nuevos en cuanto los tiene; **SOR** extrapola la corrección de Gauss–Seidel: $u\\leftarrow u+\\omega(u_{\\rm GS}-u)$. En la malla $N\\times N$ con $h=1/N$: $\\rho_J=\\cos\\pi h$, $\\rho_{GS}=\\rho_J^2$ y, por el teorema de Young, $\\omega_{\\rm opt}=\\frac{2}{1+\\sqrt{1-\\rho_J^2}}=\\frac2{1+\\sin\\pi h}$ con $\\rho_{\\rm SOR}=\\omega_{\\rm opt}-1$.'}</Md>
      <Md>{'Como $\\rho_J\\approx1-\\frac{\\pi^2h^2}2$, Jacobi necesita $O(N^2)$ iteraciones para reducir el error en un factor fijo, mientras que SOR óptimo necesita $O(N)$: con $N=64$, unas 30 veces menos. El laboratorio mide $\\rho$ como el cociente entre correcciones sucesivas, y debe coincidir con la teoría.'}</Md>
      <Md>{'**Dos errores distintos.** La tolerancia controla el error de la iteración (qué tan cerca estamos de la solución del sistema discreto); el error de discretización, $O(h^2)$, es la distancia entre ese sistema y la ecuación. No sirve iterar hasta $10^{-12}$ si $h^2\\approx10^{-3}$.'}</Md>
      <Refs items={[REF.STR_6, REF.STR_8]} />
    </div>
  );
}
