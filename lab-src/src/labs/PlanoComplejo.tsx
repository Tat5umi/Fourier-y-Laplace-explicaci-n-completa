/**
 * Plano complejo: |F(s)| como superficie 3D coloreada por la fase, polos, ceros,
 * regiones de convergencia posibles (transformada bilateral) y la señal que corresponde a
 * cada una (calculada por residuos).
 */
import { useMemo, useRef } from 'react';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import { compileComplex } from '../core/expr';
import { Actions, Block, Busy, Failure, LabHeader, LevelTabs, MathInput, Md, Metrics, NumField, ParamSliders, Refs, Select, Tex, useCompute, useHashState, type Level } from '../ui/kit';
import { coma } from '../core/formato';

const PHASE_SCALE = [[0, '#e0435c'], [1 / 6, '#f2a541'], [2 / 6, '#e9e15b'], [3 / 6, '#4cc38a'], [4 / 6, '#3ba7e0'], [5 / 6, '#8a63d2'], [1, '#e0435c']];
const PRESETS = [
  { label: 'Racional: (s²+1)/(s²−1)', F: '(s^2+1)/(s^2-1)' },
  { label: 'Oscilador amortiguado: 1/(s²+2ζs+1)', F: '1/(s^2+2*z*s+1)', params: { z: 0.2 } },
  { label: 'Dos polos reales: 1/((s+1)(s−2))', F: '1/((s+1)*(s-2))' },
  { label: 'Polo triple: 1/(s+1)³', F: '1/(s+1)^3' },
  { label: 'Retardo: e^{−s}/s', F: 'exp(-s)/s' },
  { label: 'Corte de rama: 1/√s', F: '1/sqrt(s)' },
  { label: 'Función Gamma Γ(s): polos en 0, −1, −2, …', F: 'gamma(s)' },
  { label: 'Singularidad esencial: e^{1/s}', F: 'exp(1/s)' },
];
const DEF = { F: '1/(s^2+2*z*s+1)', params: { z: 0.2 } as Record<string, number>, reMin: -3, reMax: 3, imMin: -3, imMax: 3, n: 81, roc: -1, view: '3d', level: 'visual' as Level };

export default function PlanoComplejo() {
  const [st, set, reset] = useHashState(DEF);
  const comp = useMemo(() => { try { return { c: compileComplex(st.F, 's'), err: null as string | null }; } catch (e: any) { return { c: null, err: e.message as string }; } }, [st.F]);
  const params = useMemo(() => { const o: Record<string, number> = {}; comp.c?.params.forEach((p) => (o[p] = st.params[p] ?? 1)); return o; }, [comp.c, st.params]);
  const q = useCompute(() => comp.err ? Promise.reject(new Error(comp.err)) : compute('complexPlaneJob', { F: st.F, params, re: [st.reMin, st.reMax], im: [st.imMin, st.imMax], n: st.n, roc: st.roc >= 0 ? st.roc : undefined }),
    [st.F, JSON.stringify(params), st.reMin, st.reMax, st.imMin, st.imMax, st.n, st.roc]);
  const r: any = q.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);

  const zClip = (v: number) => (Number.isFinite(v) ? Math.max(-2.5, Math.min(2.5, v)) : NaN);
  const surface = r && {
    type: 'surface', x: r.xs, y: r.ys, z: r.logAbs.map((row: number[]) => row.map(zClip)), surfacecolor: r.phase, cmin: -Math.PI, cmax: Math.PI,
    colorscale: PHASE_SCALE, showscale: true, colorbar: { title: { text: 'arg F' }, tickvals: [-Math.PI, 0, Math.PI], ticktext: ['−π', '0', 'π'], len: 0.6 },
    contours: { z: { show: true, usecolormap: false, color: 'rgba(255,255,255,0.75)', width: 2, start: -2.5, end: 2.5, size: 0.5 } },
    hovertemplate: 's = %{x:.3f} + %{y:.3f}i<br>log₁₀|F| = %{z:.3f}<extra></extra>', lighting: { ambient: 0.75, diffuse: 0.5, specular: 0.15 },
  };
  const markers = r ? [
    { type: 'scatter3d', mode: 'markers', x: r.poles.map((p: any) => p.p[0]), y: r.poles.map((p: any) => p.p[1]), z: r.poles.map(() => 2.6), marker: { size: 5, color: '#111', symbol: 'x' }, name: 'polos' },
    { type: 'scatter3d', mode: 'markers', x: r.zeros.map((p: any) => p.p[0]), y: r.zeros.map((p: any) => p.p[1]), z: r.zeros.map(() => -2.6), marker: { size: 5, color: '#fff', line: { color: '#111', width: 1 } }, name: 'ceros' },
    { type: 'scatter3d', mode: 'lines', x: r.ys.map(() => 0), y: r.ys, z: r.ys.map((_: number, i: number) => zClip(Math.log10(r.axis[i]))), line: { color: '#ffffff', width: 6 }, name: 'eje imaginario: |F(iω)| (Fourier)' },
  ] : [];

  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 3 · Plano complejo" title="F(s) como paisaje: polos, ceros y convergencia"
        problem="Una transformada de Laplace es una función analítica de $s$. ¿Dónde está definida? ¿Qué determinan sus polos? ¿Por qué la misma fórmula $F(s)$ puede corresponder a señales distintas?"
        objective="Ver $\log_{10}|F(s)|$ como superficie coloreada por $\arg F$, ubicar polos y ceros, elegir una región de convergencia y obtener la señal correspondiente por residuos." />
      <div className="lab-grid">
        <aside className="controls-panel">
          <Block title="Función">
            <MathInput id="F" label="F(s)" variable="s" value={st.F} onChange={(F) => set({ F, roc: -1 })} hint="Variable compleja s; la unidad imaginaria es i. Funciones: exp, log, sqrt (rama principal), sin, cos, sinh, cosh, gamma, pow." />
            <Select id="pp" label="Ejemplos" value={''} onChange={(v) => { const p = PRESETS[Number(v)]; if (p) set({ F: p.F, params: { ...(p.params ?? {}) }, roc: -1 }); }} options={[{ value: '', label: '—' }, ...PRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
            <ParamSliders idp="cp" names={comp.c?.params ?? []} values={params} onChange={(p) => set({ params: p })} />
          </Block>
          <Block title="Ventana">
            <div className="row2"><NumField id="r0" label="Re mín" value={st.reMin} onChange={(reMin) => set({ reMin })} /><NumField id="r1" label="Re máx" value={st.reMax} onChange={(reMax) => set({ reMax })} /></div>
            <div className="row2"><NumField id="i0" label="Im mín" value={st.imMin} onChange={(imMin) => set({ imMin })} /><NumField id="i1" label="Im máx" value={st.imMax} onChange={(imMax) => set({ imMax })} /></div>
            <NumField id="nn" label="Resolución (puntos por lado)" value={st.n} step={10} min={21} max={201} onChange={(n) => set({ n: Math.round(n) })} />
            <div className="seg"><button aria-pressed={st.view === '3d'} className={st.view === '3d' ? 'on' : ''} onClick={() => set({ view: '3d' })}>Superficie 3D</button><button aria-pressed={st.view === '2d'} className={st.view === '2d' ? 'on' : ''} onClick={() => set({ view: '2d' })}>Coloreado de dominio 2D</button></div>
          </Block>
          {comp.err && <Failure message={comp.err} />}
        </aside>
        <div className="results-panel">
          <LevelTabs level={st.level} onChange={(level) => set({ level })} />
          {st.level === 'teorico' ? <PlaneTheory /> : <>
            {q.error && <Failure message={q.error} />}
            {!r && !q.error && <Busy />}
            {r && <>
              <Block title="Paisaje de F">
                <div className="result-tex"><Tex display tex={`F(s) = ${r.tex}`} /></div>
                {st.view === '3d'
                  ? <Plot ariaLabel="superficie" height={520} onReady={(el) => (plotRef.current = el)} data={[surface, ...markers]}
                    layout={{ margin: { l: 0, r: 0, t: 10, b: 0 }, scene: { xaxis: { title: 'Re s' }, yaxis: { title: 'Im s' }, zaxis: { title: 'log₁₀|F|', range: [-2.7, 2.7] }, aspectratio: { x: 1, y: 1, z: 0.6 }, camera: { eye: { x: 1.5, y: -1.5, z: 1.1 } } }, showlegend: true, legend: { y: 0 } }} />
                  : <Plot ariaLabel="dominio" height={480} onReady={(el) => (plotRef.current = el)} data={[
                    { type: 'heatmap', x: r.xs, y: r.ys, z: r.phase, colorscale: PHASE_SCALE, zmin: -Math.PI, zmax: Math.PI, colorbar: { title: { text: 'arg F' } }, hovertemplate: 's = %{x:.3f} + %{y:.3f}i<br>arg F = %{z:.3f}<extra></extra>' },
                    { type: 'contour', x: r.xs, y: r.ys, z: r.logAbs.map((row: number[]) => row.map(zClip)), contours: { coloring: 'none', start: -2.5, end: 2.5, size: 0.25 }, line: { color: 'rgba(0,0,0,0.45)', width: 1 }, showscale: false, hoverinfo: 'skip' },
                    { x: r.poles.map((p: any) => p.p[0]), y: r.poles.map((p: any) => p.p[1]), mode: 'markers', marker: { symbol: 'x', size: 11, color: '#111' }, name: 'polos' },
                    { x: r.zeros.map((p: any) => p.p[0]), y: r.zeros.map((p: any) => p.p[1]), mode: 'markers', marker: { symbol: 'circle-open', size: 11, color: '#111', line: { width: 2 } }, name: 'ceros' },
                  ]} layout={{ xaxis: { title: 'Re s', scaleanchor: 'y' }, yaxis: { title: 'Im s' } }} />}
                <Md>{'Cada color es un argumento de $F$: alrededor de un **cero** de orden $m$ los colores giran $m$ veces en sentido positivo; alrededor de un **polo**, en sentido contrario. Las curvas blancas son niveles de $\\log_{10}|F|$. La curva blanca gruesa sobre el eje imaginario es $|F(i\\omega)|$: la transformada de Fourier, cuando el eje está en la región de convergencia.'}</Md>
              </Block>
              {r.rational ? <Block title="Regiones de convergencia posibles (transformada bilateral)">
                <Md>{'Para una $F$ racional, la región de convergencia es una franja vertical sin polos. Las rectas verticales por los polos dividen el plano: **cada franja corresponde a una señal distinta** con la misma fórmula $F(s)$. La transformada unilateral (señales causales) usa siempre la franja de la derecha.'}</Md>
                <div className="roc-list" role="radiogroup">
                  {r.strips.map((s: any, i: number) => (
                    <button key={i} role="radio" aria-checked={st.roc === i} className={st.roc === i ? 'on' : ''} onClick={() => set({ roc: i })}>
                      <Tex tex={`${s.lo === -Infinity ? '-\\infty' : s.lo.toFixed(3)} < \\mathrm{Re}\\,s < ${s.hi === Infinity ? '\\infty' : s.hi.toFixed(3)}`} />
                      <small>{s.kind}{s.stable ? ' · incluye el eje imaginario: estable' : ' · no incluye el eje: inestable'}</small>
                    </button>))}
                </div>
                {r.ft && <Plot ariaLabel="señal" height={260} data={[{ x: r.ft.ts, y: r.ft.f, name: 'f(t) por residuos', line: { color: t.c1, width: 2.4 } }]} layout={{ xaxis: { title: 't' }, shapes: [{ type: 'line', x0: 0, x1: 0, yref: 'paper', y0: 0, y1: 1, line: { color: t.axis, dash: 'dot' } }] }} />}
                {r.ft && <Md>{'Polos a la **izquierda** de la franja aportan a $t>0$ con $+\\mathrm{Res}$; polos a la **derecha** aportan a $t<0$ con $-\\mathrm{Res}$ (el contorno se cierra hacia el otro lado).'}</Md>}
              </Block> : <div className="note-box"><Md>{'**F no es racional** (o el motor simbólico no la reconoce como tal): no se listan regiones de convergencia automáticamente. Para $e^{-s}/s$ la región es $\\mathrm{Re}\\,s>0$; para $1/\\sqrt s$ hay un corte de rama sobre el semieje real negativo y la región es $\\mathrm{Re}\\,s>0$.'}</Md></div>}
              {st.level === 'computacional' && <>
                <Metrics rows={[
                  { label: 'Polos', value: r.poles.length ? r.poles.map((p: any) => `${coma(p.p[0].toFixed(5))}${p.p[1] >= 0 ? '+' : '−'}${coma(Math.abs(p.p[1]).toFixed(5))}i (orden ${p.mult})`).join('; ') : 'ninguno detectado', kind: 'info' },
                  { label: 'Ceros', value: r.zeros.length ? r.zeros.map((p: any) => `${coma(p.p[0].toFixed(5))}${p.p[1] >= 0 ? '+' : '−'}${coma(Math.abs(p.p[1]).toFixed(5))}i (orden ${p.mult})`).join('; ') : 'ninguno', kind: 'info' },
                  { label: 'Método', value: 'Raíces del denominador por Aberth–Ehrlich; multiplicidades por agrupamiento; f(t) por integrales de contorno', kind: 'info' },
                ]} />
                <Actions lab="plano-complejo" title={`F(s) = ${st.F}`} method="Evaluación compleja en malla; Aberth; residuos por contorno"
                  params={{ F: st.F, ...params, roc: st.roc }} plotEl={() => plotRef.current}
                  metrics={{ polos: r.poles.length, ceros: r.zeros.length }}
                  csv={() => ({ columns: ['Re_s', 'Im_s', 'log10_absF', 'argF'], rows: r.ys.flatMap((y: number, j: number) => r.xs.map((x: number, i: number) => [x, y, r.logAbs[j][i], r.phase[j][i]])) })} onReset={reset} />
              </>}
            </>}
          </>}
        </div>
      </div>
    </div>
  );
}

function PlaneTheory() {
  return (
    <div className="theory">
      <h2>Región de convergencia y singularidades</h2>
      <Md>{'**No son lo mismo.** La región de convergencia (ROC) es donde la **integral** $\\int f(t)e^{-st}\\dd t$ converge; las singularidades son donde la **fórmula** analítica de $F$ deja de ser analítica. Para la transformada bilateral de una señal con transformada racional, la ROC es una franja $\\sigma_1<\\mathrm{Re}\\,s<\\sigma_2$ que no contiene polos y cuyos bordes pasan por polos. Fuera de la ROC la fórmula $F(s)$ sigue existiendo (es su prolongación analítica), pero ya no es la integral de nada.'}</Md>
      <div className="note-box" role="note"><Md>{'**Sin demostración en el laboratorio.** La transformada bilateral y sus regiones de convergencia en franja se usan aquí como herramienta de cálculo; el currículo sólo desarrolla la unilateral. Lo que sí está demostrado, y dónde: la región de convergencia unilateral es un semiplano (unidad de existencia de Laplace), la relación con Fourier cuando la región contiene el eje imaginario (Laplace como Fourier de la señal amortiguada) y el criterio de estabilidad por los polos para $H$ racional estrictamente propia (unidad de Laplace en EDO). El enunciado siguiente es correcto para transformadas racionales estrictamente propias, pero no se prueba aquí.'}</Md></div>
      <h2>Enunciado (causalidad y estabilidad, transformadas racionales estrictamente propias; sin demostración aquí)</h2>
      <Md>{'(i) La señal es causal ($f=0$ para $t<0$) si y sólo si la ROC es un semiplano derecho. (ii) Es absolutamente integrable (sistema BIBO estable) si y sólo si la ROC contiene el eje imaginario; entonces $F(i\\omega)$ es su transformada de Fourier. (iii) Causal **y** estable si y sólo si todos los polos tienen parte real negativa.'}</Md>
      <h2>Teorema de los residuos</h2>
      <Md>{'Si $g$ es analítica en un dominio salvo en singularidades aisladas $z_k$ interiores a una curva cerrada simple $C$ orientada positivamente, $\\oint_Cg=2\\pi i\\sum_k\\mathrm{Res}(g,z_k)$. Con $g(s)=F(s)e^{st}$, $t>0$, y $C$ formado por la recta de Bromwich y un semicírculo a la izquierda, el **lema de Jordan** (si $F(s)\\to0$ uniformemente cuando $|s|\\to\\infty$) anula la contribución del arco.'}</Md>
      <h2>Coloreado de dominio y principio del argumento</h2>
      <Md>{'Si $F=(s-z_0)^mh(s)$ con $h(z_0)\\ne0$, entonces $\\arg F$ aumenta $2\\pi m$ al dar una vuelta alrededor de $z_0$: los colores giran $m$ veces. En un polo de orden $m$, giran $m$ veces al revés. En general, la variación del argumento sobre una curva es $2\\pi(Z-P)$ (principio del argumento).'}</Md>
      <h2>Singularidades no polares</h2>
      <Md>{'$1/\\sqrt s$ tiene un **punto de ramificación** en $0$ y un corte (rama principal) sobre $(-\\infty,0]$: el color salta al cruzarlo. $e^{1/s}$ tiene una **singularidad esencial** en $0$: por el teorema de Casorati–Weierstrass toma valores arbitrariamente cercanos a cualquier número complejo en todo entorno de $0$. $\\Gamma(s)$ tiene polos simples en $0,-1,-2,\\dots$ con residuos $(-1)^n/n!$.'}</Md>
      <Refs items={[REF.OW_9, REF.BC_6, REF.APO_16, REF.SCH_4]} />
    </div>
  );
}
