/**
 * Sistemas dinámicos lineales: a_n y⁽ⁿ⁾ + … + a_0 y = g(t) con condiciones iniciales.
 * Solución por Laplace (forma cerrada por fracciones parciales) contrastada con dos
 * integradores numéricos independientes (Dormand–Prince y RK4).
 */
import { useRef } from 'react';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import { Actions, Block, Busy, Failure, LabHeader, LevelTabs, MathInput, Md, Metrics, NumField, Refs, Select, Tex, Warnings, useCompute, useHashState, type Level } from '../ui/kit';
import { coma } from '../core/formato';

const PRESETS = [
  { label: 'Oscilador amortiguado forzado: y″ + 0,4y′ + 4y = sen t', coeffs: [1, 0.4, 4], g: 'sin(t)', y0: [1, 0], impulse: false },
  { label: 'Resonancia pura: y″ + y = sen t (polo doble en ±i)', coeffs: [1, 0, 1], g: 'sin(t)', y0: [0, 0], impulse: false },
  { label: 'Golpe: y″ + 0,2y′ + y = δ(t)', coeffs: [1, 0.2, 1], g: '0', y0: [0, 0], impulse: true },
  { label: 'Sobreamortiguado al escalón: y″ + 5y′ + 4y = u(t)', coeffs: [1, 5, 4], g: '1', y0: [0, 0], impulse: false },
  { label: 'Circuito RC: y′ + 2y = cos 3t', coeffs: [1, 2], g: 'cos(3*t)', y0: [0], impulse: false },
  { label: 'Tercer orden: y‴ + 2y″ + 2y′ + y = e^{−t}', coeffs: [1, 2, 2, 1], g: 'exp(-t)', y0: [0, 1, 0], impulse: false },
  { label: 'Inestable: y″ − 0,1y′ + y = 0', coeffs: [1, -0.1, 1], g: '0', y0: [1, 0], impulse: false },
  { label: 'Ejemplo del sitio: y″ + 3y′ + 2y = 6, y(0) = 1', coeffs: [1, 3, 2], g: '6', y0: [1, 0], impulse: false },
];
const DEF = { coeffs: [1, 0.4, 4] as number[], g: 'sin(t)', y0: [1, 0] as number[], impulse: false, tMax: 30, level: 'visual' as Level };

export default function Sistemas() {
  const [st, set, reset] = useHashState(DEF);
  const order = st.coeffs.length - 1;
  const q = useCompute(() => compute('odeJob', { coeffs: st.coeffs, g: st.g, params: {}, y0: st.y0, tMax: st.tMax, impulse: st.impulse }, 90000), [JSON.stringify(st.coeffs), st.g, JSON.stringify(st.y0), st.impulse, st.tMax]);
  const r: any = q.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);
  const lhs = st.coeffs.map((c, i) => { const k = order - i; const d = k === 0 ? 'y' : k <= 3 ? 'y' + "'".repeat(k) : `y^{(${k})}`; return `${c === 1 ? '' : c === -1 ? '-' : c}${d}`; }).join(' + ').replace(/\+ -/g, '- ');
  const setOrder = (n: number) => { const c = [...st.coeffs]; while (c.length - 1 < n) c.push(1); while (c.length - 1 > n) c.pop(); const y = [...st.y0]; while (y.length < n) y.push(0); y.length = n; set({ coeffs: c, y0: y }); };
  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 4 · Sistemas dinámicos" title="Ecuaciones diferenciales lineales con Laplace"
        problem="Para $a_ny^{(n)}+\dots+a_0y=g(t)$ con condiciones iniciales, Laplace da $Y(s)=\frac{G(s)+Q(s)}{P(s)}$. ¿Coincide esa solución con una integración numérica independiente? ¿Qué parte es transitoria y cuál estacionaria? ¿Cuándo es estable?"
        objective="Construir la ecuación, obtener la solución en forma cerrada por fracciones parciales, compararla con Dormand–Prince y RK4, y separar la respuesta según el origen de cada polo." />
      <div className="lab-grid">
        <aside className="controls-panel">
          <Block title="Ecuación">
            <div className="result-tex"><Tex display tex={`${lhs} = ${st.impulse ? '\\delta(t)' : 'g(t)'}`} /></div>
            <NumField id="ord" label="Orden n" value={order} step={1} min={1} max={4} onChange={(n) => setOrder(Math.round(n))} />
            <div className="coeffs">{st.coeffs.map((c, i) => <NumField key={i} id={`a${i}`} label={<Tex tex={`a_${order - i}`} />} value={c} step={0.1} onChange={(v) => { const cc = [...st.coeffs]; cc[i] = v; set({ coeffs: cc }); }} />)}</div>
            <label className="chk"><input type="checkbox" checked={st.impulse} onChange={(e) => set({ impulse: e.target.checked })} /> entrada impulso <Tex tex="g=\delta(t)" /></label>
            {!st.impulse && <MathInput id="g" label="Forzamiento g(t)" variable="t" value={st.g} onChange={(g) => set({ g })} hint="Con g racional en Laplace (polinomios, exponenciales, senos, cosenos y sus productos) se obtiene la forma cerrada." />}
            <div className="coeffs">{st.y0.map((v, j) => <NumField key={j} id={`y${j}`} label={<Tex tex={j === 0 ? 'y(0)' : `y^{(${j})}(0)`} />} value={v} step={0.1} onChange={(x) => { const y = [...st.y0]; y[j] = x; set({ y0: y }); }} />)}</div>
            <NumField id="tmx" label={<Tex tex="t_{\max}" />} value={st.tMax} min={1} max={200} onChange={(tMax) => set({ tMax })} />
            <Select id="sp" label="Casos de estudio" value={''} onChange={(v) => { const p = PRESETS[Number(v)]; if (p) set({ coeffs: p.coeffs, g: p.g, y0: p.y0, impulse: p.impulse }); }} options={[{ value: '', label: '—' }, ...PRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
          </Block>
        </aside>
        <div className="results-panel">
          <LevelTabs level={st.level} onChange={(level) => set({ level })} />
          {st.level === 'teorico' ? <OdeTheory /> : <>
            {q.error && <Failure message={q.error} />}
            {!r && !q.error && <Busy />}
            {r && <>
              <Warnings items={r.warnings} />
              <Block title="Solución">
                <Md>{`**Estabilidad:** ${r.stability}.`}</Md>
                {r.sym.ok ? <div className="result-tex"><Tex display tex={`y(t) = ${r.sym.tex}`} /><span className="tag exact">{r.sym.method}</span></div>
                  : <div className="note-box"><b>Sin forma cerrada.</b> {r.sym.reason} Se muestran las soluciones numéricas.</div>}
                <Plot ariaLabel="solución" height={320} onReady={(el) => (plotRef.current = el)} data={[
                  ...(r.symVals ? [{ x: r.ts, y: r.symVals, name: 'forma cerrada (Laplace)', line: { color: t.axis, width: 4 } }] : []),
                  { x: r.ts, y: r.yD, name: 'Dormand–Prince', line: { color: t.c1, width: 1.8 } },
                  { x: r.ts, y: r.yR, name: 'RK4 (h fijo)', line: { color: t.c2, width: 1.4, dash: 'dot' } },
                ]} layout={{ xaxis: { title: 't' } }} />
              </Block>
              {r.parts && <Block title="Transitorio y respuesta forzada">
                <Plot ariaLabel="partes de la solución" height={260} data={[
                  { x: r.ts, y: r.parts.transient, name: 'residuos en los polos de P(s) (naturales)', line: { color: t.c4 } },
                  { x: r.ts, y: r.parts.steady, name: 'residuos en los polos de G(s) (forzados)', line: { color: t.c3 } },
                ]} layout={{ xaxis: { title: 't' } }} />
                <Md>{'Si el sistema es estable, la parte natural decae y queda la forzada (régimen permanente). En resonancia, $G$ y $P$ comparten polos: el residuo de un polo doble produce un término $t\\cdot\\sin$ que crece.'}</Md>
              </Block>}
              <Block title="Polos de P(s)">
                <Plot ariaLabel="polos en el plano s" height={240} data={[{ x: r.poles.map((p: any) => p.p[0]), y: r.poles.map((p: any) => p.p[1]), mode: 'markers+text', text: r.poles.map((p: any) => (p.mult > 1 ? `×${p.mult}` : '')), textposition: 'top center', marker: { symbol: 'x', size: 12, color: t.c2 }, name: 'polos' }]}
                  layout={{ xaxis: { title: 'Re s', zeroline: true }, yaxis: { title: 'Im s', scaleanchor: 'x' }, shapes: [{ type: 'rect', x0: 0, x1: 100, y0: -100, y1: 100, fillcolor: 'rgba(192,57,43,0.06)', line: { width: 0 } }] }} />
              </Block>
              {st.level === 'computacional' && <>
                <Metrics rows={[
                  { label: '$\\|y_{\\rm DOPRI}-y_{\\rm cerrada}\\|_\\infty$', value: r.errs.dopriVsSym, kind: 'error', note: `${r.stats.dopriSteps} pasos aceptados, ${r.stats.dopriRejected} rechazados, ${coma(r.stats.msD.toFixed(1))} ms` },
                  { label: '$\\|y_{\\rm RK4}-y_{\\rm cerrada}\\|_\\infty$', value: r.errs.rk4VsSym, kind: 'error', note: `400 pasos fijos, ${coma(r.stats.msR.toFixed(1))} ms` },
                  { label: '$\\|y_{\\rm RK4}-y_{\\rm DOPRI}\\|_\\infty$', value: r.errs.rk4VsDopri, kind: 'error', note: 'sin solución exacta, esta es la única comparación posible' },
                  { label: '$P(s)$', value: r.P, kind: 'info' }, { label: '$Q(s)$ (condiciones iniciales)', value: r.Q, kind: 'info' }, { label: '$G(s)$', value: r.Gs || '—', kind: 'info' },
                ]} />
                <Actions lab="sistemas-edo" title={`${lhs} = ${st.impulse ? 'δ' : st.g}`} method="Laplace + fracciones parciales por residuos; Dormand–Prince 5(4); RK4"
                  params={{ coeficientes: st.coeffs.join(','), g: st.impulse ? 'delta' : st.g, y0: st.y0.join(',') }} plotEl={() => plotRef.current}
                  metrics={{ estabilidad: r.stability, errDopri: r.errs.dopriVsSym, errRK4: r.errs.rk4VsSym }}
                  csv={() => ({ columns: ['t', 'cerrada', 'dopri', 'rk4'], rows: r.ts.map((tt: number, i: number) => [tt, r.symVals ? r.symVals[i] : NaN, r.yD[i], r.yR[i]]) })} onReset={reset} />
              </>}
            </>}
          </>}
        </div>
      </div>
    </div>
  );
}

function OdeTheory() {
  return (
    <div className="theory">
      <h2>Teorema (existencia y unicidad)</h2>
      <Md>{'**Hipótesis:** $a_n\\ne0$ y $g$ continua a trozos en $[0,\\infty)$. **Conclusión:** existe una única solución $y\\in C^{n-1}$ (con $y^{(n)}$ continua a trozos) para cada vector de condiciones iniciales. Se prueba escribiendo la ecuación como sistema de primer orden $Y\'=AY+b(t)$, que es Lipschitz en $Y$, y aplicando el método de aproximaciones sucesivas de Picard.'}</Md>
      <h2>Solución por Laplace</h2>
      <Md>{'Si $g$ es de orden exponencial, también lo es $y$ (por Grönwall) y se puede transformar. Con $\\mathcal L\\{y^{(k)}\\}=s^kY-\\sum_{j<k}s^{k-1-j}y^{(j)}(0)$:'}</Md>
      <Md>{'$$P(s)Y(s)=G(s)+Q(s),\\qquad P(s)=\\sum_ka_ks^k,\\qquad Q(s)=\\sum_{k=1}^{n}a_k\\sum_{j=0}^{k-1}s^{k-1-j}y^{(j)}(0).$$'}</Md>
      <Md>{'Por la unicidad de la transformada (Lerch), $y=\\mathcal L^{-1}\\{(G+Q)/P\\}$. Si $G$ es racional, $Y$ es racional y $y(t)=\\sum\\mathrm{Res}(Y(s)e^{st})$.'}</Md>
      <h2>Teorema (estabilidad)</h2>
      <Md>{'La solución homogénea tiende a $0$ para toda condición inicial si y sólo si todas las raíces de $P$ tienen parte real negativa. Si hay raíces simples con parte real $0$ (y ninguna positiva), las soluciones quedan acotadas (estabilidad marginal); una raíz múltiple sobre el eje imaginario produce términos $t^ke^{i\\omega t}$ que crecen.'}</Md>
      <h2>Impulso</h2>
      <Md>{'Con $g=\\delta(t)$ y condiciones nulas, $Y=1/P$: es la **función de transferencia**, y su inversa $h(t)$ es la respuesta al impulso. Numéricamente, la delta se implementa como el salto $y^{(n-1)}(0^+)=y^{(n-1)}(0^-)+1/a_n$, que es lo que exige integrar la ecuación a través de $t=0$.'}</Md>
      <h2>Los métodos numéricos</h2>
      <Md>{'**Dormand–Prince 5(4):** paso adaptativo con error local estimado por la diferencia entre fórmulas de orden 5 y 4; tolerancia relativa $10^{-10}$. **RK4:** paso fijo, error global $O(h^4)$. Que los tres resultados coincidan no es una prueba, pero dos métodos independientes que concuerdan con una forma cerrada hacen muy improbable un error.'}</Md>
      <Refs items={[REF.BD_6, REF.BD_8, REF.SCH_2, REF.ROS_8, REF.OGA_5, REF.KRE_6]} />
    </div>
  );
}
