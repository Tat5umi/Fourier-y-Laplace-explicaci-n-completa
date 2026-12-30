/**
 * EDP en dos dimensiones: calor y ondas en el cuadrado (diferencias finitas frente a la serie doble
 * de senos) y elementos finitos lineales para −Δu = f con estudio de convergencia.
 */
import { useMemo } from 'react';
import { Plot, theme } from '../viz/Plot';
import { Block, Md, Select, Tex } from '../ui/kit';
import { sine2Coeffs, exact2D, heat2D, wave2D, heatAmp2D, maxDiff, waveEnergy2D, femPoisson2D, FEM_PROBLEMS, PDE2D_DATA, type Grid } from '../core/edp2d';
import { coma } from '../core/formato';

const HEAT = [[0, '#0e1726'], [0.25, '#1f4e8c'], [0.5, '#2e7d5b'], [0.75, '#f3c26b'], [1, '#c0392b']];
const DIV = [[0, '#1f4e8c'], [0.5, '#f5f7fa'], [1, '#c0392b']];
const sci = (x: number) => { if (!Number.isFinite(x)) return '\\infty'; const [m, e] = x.toExponential(2).split('e'); return `${m}\\cdot10^{${Number(e)}}`; };
const transpose = (g: Grid) => g[0].map((_, j) => g.map((r) => r[j]));
const heat = (g: Grid, N: number, title: string, scale: any = HEAT, sym = false) => {
  const xs = Array.from({ length: N + 1 }, (_, i) => i / N), m = Math.max(1e-12, ...g.flat().map(Math.abs));
  return <Plot ariaLabel={title} height={380} data={[{ type: 'heatmap', x: xs, y: xs, z: transpose(g), colorscale: scale, zmin: sym ? -m : undefined, zmax: sym ? m : undefined, colorbar: { thickness: 10 } } as any]} layout={{ xaxis: { title: 'x', constrain: 'domain', range: [0, 1] }, yaxis: { title: 'y', scaleanchor: 'x', constrain: 'domain', range: [0, 1] }, margin: { r: 50 } }} />;
};

export function Edp2DTime({ st, set }: any) {
  const D = PDE2D_DATA.find((d) => d.id === st.p2data) ?? PDE2D_DATA[0];
  const kind: 'calor' | 'ondas' = st.p2kind;
  const b = useMemo(() => sine2Coeffs(D.f, 30, 96), [D]);
  const run = useMemo(() => (kind === 'calor' ? heat2D(D.f, st.p2N, st.p2s, st.p2T) : wave2D(D.f, st.p2N, st.p2nu, st.p2T)), [D, kind, st.p2N, st.p2s, st.p2nu, st.p2T]);
  const ex = useMemo(() => exact2D(b, st.p2N, run.t, kind), [b, st.p2N, run.t, kind]);
  const err = maxDiff(run.u, ex), stable = kind === 'calor' ? st.p2s <= 0.25 : st.p2nu <= Math.SQRT1_2 + 1e-12;
  const blown = !Number.isFinite(err) || err > 10;
  const t = theme();
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Problema">
          <div className="result-tex"><Tex display tex={kind === 'calor' ? '\\begin{gathered}u_t=\\Delta u\\ \\text{en }(0,1)^2\\\\ u=0\\ \\text{en el borde},\\quad u(\\cdot,0)=f\\end{gathered}' : '\\begin{gathered}u_{tt}=\\Delta u\\ \\text{en }(0,1)^2\\\\ u=0\\ \\text{en el borde}\\\\ u=f,\\ u_t=0\\ \\text{en }t=0\\end{gathered}'} /></div>
          <Select id="p2k" label="Ecuación" value={st.p2kind} onChange={(p2kind) => set({ p2kind })} options={[{ value: 'calor', label: 'Calor' }, { value: 'ondas', label: 'Ondas (membrana)' }]} />
          <Select id="p2d" label="Dato inicial" value={st.p2data} onChange={(p2data) => set({ p2data })} options={PDE2D_DATA.map((d) => ({ value: d.id, label: d.label }))} />
        </Block>
        <Block title="Esquema">
          <Select id="p2N" label="N (intervalos por lado)" value={String(st.p2N)} onChange={(v) => set({ p2N: Number(v) })} options={['16', '24', '32', '48', '64'].map((v) => ({ value: v, label: v }))} />
          {kind === 'calor'
            ? <Select id="p2s" label="s = Δt/h²" value={String(st.p2s)} onChange={(v) => set({ p2s: Number(v) })} options={['0.1', '0.2', '0.25', '0.26', '0.3'].map((v) => ({ value: v, label: v }))} />
            : <Select id="p2nu" label="ν = Δt/h" value={String(st.p2nu)} onChange={(v) => set({ p2nu: Number(v) })} options={['0.3', '0.5', '0.7', '0.71', '0.75'].map((v) => ({ value: v, label: v }))} />}
          <Select id="p2T" label="T final" value={String(st.p2T)} onChange={(v) => set({ p2T: Number(v) })} options={(kind === 'calor' ? ['0.005', '0.02', '0.05', '0.1'] : ['0.25', '0.5', '1', '2']).map((v) => ({ value: v, label: v }))} />
          <div className="hint">{kind === 'calor' ? 'En 2D el esquema explícito es estable sólo con s ≤ 1/4 (la mitad que en 1D). Prueba 0,25 y 0,26 con T = 0,1.' : 'Condición CFL en 2D: ν ≤ 1/√2 ≈ 0,707. Prueba 0,7 y 0,75 con T = 2.'}</div>
        </Block>
      </aside>
      <div className="results-panel">
        <Block title={`Esquema en t = ${coma(run.t.toFixed(4))} (${run.steps} pasos)`}>{heat(run.u.map((r) => r.map((v) => (Number.isFinite(v) ? Math.max(-1e3, Math.min(1e3, v)) : 0))), st.p2N, 'esquema', kind === 'calor' ? HEAT : DIV, kind === 'ondas')}</Block>
        <Block title="Serie doble de senos (30 × 30 modos)">{heat(ex, st.p2N, 'exacta', kind === 'calor' ? HEAT : DIV, kind === 'ondas')}</Block>
        <Block title="Medidas">
          <Md>{`Error $\\max|u_{\\rm num}-u|=${blown ? '\\text{explosión}' : sci(err)}$. ${kind === 'calor' ? `Factor del peor modo $1-8s=${heatAmp2D(st.p2s).toFixed(3)}$ (${stable ? 'estable' : 'inestable: $|\\xi|>1$'}).` : `CFL: $\\nu\\sqrt2=${(st.p2nu * Math.SQRT2).toFixed(3)}$ (${stable ? 'estable' : 'inestable'}). Energía exacta (constante): $${waveEnergy2D(b).toFixed(4)}$.`}`}</Md>
          {kind === 'calor' && <Plot ariaLabel="máximo en el tiempo" height={200} data={[{ y: (run as any).maxHist ?? [], mode: 'lines+markers', name: 'max |u|', line: { color: t.c1 } }]} layout={{ xaxis: { title: 'instante guardado' }, yaxis: { type: 'log' } }} />}
        </Block>
        <Block title="Teoría">
          <Md>{'Separando variables, los modos $\\sin m\\pi x\\sin n\\pi y$ tienen autovalor $\\pi^2(m^2+n^2)$: el calor los amortigua con $e^{-\\pi^2(m^2+n^2)t}$ y la membrana los hace vibrar con frecuencia $\\pi\\sqrt{m^2+n^2}$, que **no** son múltiplos enteros de una fundamental (por eso un tambor no «afina» como una cuerda). En el esquema de cinco puntos, el modo más oscilante se multiplica por $1-8s$ (calor) y la condición de von Neumann exige $s\\le\\frac14$; para ondas, $\\nu\\le\\frac1{\\sqrt2}$, que es a la vez la condición de von Neumann (decide la estabilidad) y la condición geométrica de que el rombo de dependencia numérico contenga al círculo físico (necesaria para converger). Con el dato «bloque», la membrana no tiene solución clásica: la serie es una solución débil con saltos que viajan por las características, y el error máximo frente a ella no tiende a $0$ (además, la serie de referencia está truncada en $30\\times30$ modos y sus coeficientes se calculan con punto medio, con error del orden del $1\\%$ para un dato discontinuo). Pruebas: unidad de esquemas numéricos (estabilidad en 2D, $O(\\Delta t+h^2)$ para el calor) y unidad de calor y ondas (solución débil). Ver Strauss §10.1–10.2 (Fourier en 2D, tambor) y §8.2–8.4 (esquemas).'}</Md>
        </Block>
      </div>
    </div>
  );
}

export function Fem2D({ st, set }: any) {
  const P = FEM_PROBLEMS.find((p) => p.id === st.femP) ?? FEM_PROBLEMS[0];
  const r = useMemo(() => femPoisson2D(P, st.femN), [P, st.femN]);
  const Ns = [8, 16, 32, 64];
  const study = useMemo(() => Ns.map((N) => femPoisson2D(P, N)), [P]);
  const t = theme();
  const errGrid = r.grid.map((row, i) => row.map((v, j) => v - P.u(i / st.femN, j / st.femN)));
  const ord = (a: number, b: number) => coma(Math.log2(a / b).toFixed(2));
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Problema">
          <div className="result-tex"><Tex display tex={'\\begin{gathered}-\\Delta u=f\\ \\text{en }(0,1)^2\\\\ u=0\\ \\text{en el borde}\\end{gathered}'} /></div>
          <Select id="femP" label="Solución exacta" value={st.femP} onChange={(femP) => set({ femP })} options={FEM_PROBLEMS.map((p) => ({ value: p.id, label: p.label }))} />
          <Select id="femN" label="N (malla N × N, 2N² triángulos)" value={String(st.femN)} onChange={(v) => set({ femN: Number(v) })} options={Ns.map((v) => ({ value: String(v), label: String(v) }))} />
          <div className="hint">Elementos lineales en triángulos rectángulos; el sistema se resuelve con gradiente conjugado.</div>
        </Block>
      </aside>
      <div className="results-panel">
        <Block title="Solución de elementos finitos">{heat(r.grid, st.femN, 'uₕ')}</Block>
        <Block title="Error nodal uₕ − u">{heat(errGrid, st.femN, 'error nodal', DIV, true)}</Block>
        <Block title="Convergencia">
          <Plot ariaLabel="errores según h" height={240} data={[
            { x: Ns.map((N) => 1 / N), y: study.map((q) => q.eL2), mode: 'lines+markers', name: '‖u − uₕ‖ en L²', line: { color: t.c1 } },
            { x: Ns.map((N) => 1 / N), y: study.map((q) => q.eH1), mode: 'lines+markers', name: '|u − uₕ| en H¹', line: { color: t.c3 } },
            { x: Ns.map((N) => 1 / N), y: study.map((q) => q.eNod), mode: 'lines+markers', name: 'máx error nodal', line: { color: t.c2, dash: 'dot' } }]}
            layout={{ xaxis: { title: 'h', type: 'log' }, yaxis: { type: 'log' } }} />
          <Md>{`Órdenes entre $N=32$ y $N=64$: $L^2$ ${ord(study[2].eL2, study[3].eL2)}, $H^1$ ${ord(study[2].eH1, study[3].eH1)}, nodal ${ord(study[2].eNod, study[3].eNod)}. Con $N=${st.femN}$: ${r.iterations} iteraciones de gradiente conjugado.`}</Md>
        </Block>
        <Block title="Teoría">
          <Md>{'Por el lema de Céa, el error en la seminorma $H^1$ es a lo sumo el de la mejor aproximación lineal a trozos: $O(h)$ si $u\\in H^2$ (la estimación de interpolación en triángulos se cita: teorema «Error de los elementos finitos lineales en 2D»). El argumento de dualidad de Aubin–Nitsche da $O(h^2)$ en $L^2$: está demostrado en 1D en la unidad de Sobolev; en el cuadrado necesita además la regularidad $H^2$ del problema dual (dominio convexo), que se cita sin prueba. A diferencia de 1D, los valores nodales **no** son exactos: la función de Green en 2D tiene una singularidad logarítmica y no está en el espacio de elementos finitos. En esta malla, la matriz de rigidez coincide con el laplaciano de cinco puntos; lo que cambia frente a diferencias finitas es la carga. Ver Strauss §8.5 y las unidades de Sobolev y de diferencias finitas.'}</Md>
        </Block>
      </div>
    </div>
  );
}
