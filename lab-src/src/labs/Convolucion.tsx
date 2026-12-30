/**
 * Convolución: continua (cuadratura punto a punto frente a suma de Riemann por FFT y forma
 * cerrada), discreta (lineal frente a circular) y rendimiento (O(N²) frente a O(N log N)).
 */
import { useRef } from 'react';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import { compileReal } from '../core/expr';
import { Actions, Block, Busy, Failure, LabHeader, LevelTabs, MathInput, Md, Metrics, NumField, ParamSliders, Refs, Select, Slider, Tex, Warnings, useCompute, useHashState, type Level } from '../ui/kit';
import { coma, entero } from '../core/formato';

const PRESETS = [
  { label: 'rect * rect = triángulo', f: '1', g: '1', sf: [-1, 1], sg: [-1, 1], exact: '2*tri(t/2)' },
  { label: 'Gaussiana * gaussiana (las varianzas se suman)', f: 'exp(-t^2/(2*a^2))', g: 'exp(-t^2/(2*b^2))', sf: [-12, 12], sg: [-12, 12], exact: 'sqrt(2*pi)*a*b/sqrt(a^2+b^2)*exp(-t^2/(2*(a^2+b^2)))', params: { a: 1, b: 0.5 } },
  { label: 'Suavizar un salto: sign * núcleo gaussiano', f: 'sign(t)', g: 'exp(-t^2/(2*s^2))/(s*sqrt(2*pi))', sf: [-3, 3], sg: [-6, 6], exact: 'erf(t/(s*sqrt(2))) - erf((t+3)/(s*sqrt(2)))/2 - erf((t-3)/(s*sqrt(2)))/2', params: { s: 0.3 } },
  { label: 'Respuesta de un circuito RC a un pulso', f: 'exp(-t/tau)/tau', g: '1', sf: [0, 40], sg: [0, 1], exact: '(1-exp(-t/tau))*u(t)*u(1-t) + (exp(1/tau)-1)*exp(-t/tau)*u(t-1)', params: { tau: 0.5 } },
  { label: 'e^{−t}u * e^{−2t}u', f: 'exp(-t)', g: 'exp(-2*t)', sf: [0, 40], sg: [0, 40], exact: '(exp(-t)-exp(-2*t))*u(t)' },
  { label: 'Ruido de un borde: rect * coseno truncado (sin forma cerrada)', f: '1', g: 'cos(w*t)', sf: [-1, 1], sg: [-3, 3], exact: '', params: { w: 6 } },
];
const DEF = { mode: 'continua' as 'continua' | 'discreta' | 'rendimiento', f: '1', g: '1', sf: [-1, 1] as number[], sg: [-1, 1] as number[], exact: '2*tri(t/2)', params: {} as Record<string, number>, dt: 0.02, t0: 0.5,
  xs: '1, 2, 3, 4, 5', hs: '1, -1, 2', L: 5, maxPow: 15, level: 'visual' as Level };

const paramNames = (srcs: string[]) => { const s = new Set<string>(); for (const x of srcs) { try { if (x.trim()) compileReal(x).params.forEach((p) => s.add(p)); } catch { /* el error se muestra en el campo */ } } return [...s]; };
const parseSeq = (s: string) => s.split(/[,;\s]+/).filter(Boolean).map(Number);

export default function Convolucion() {
  const [st, set, reset] = useHashState(DEF);
  const names = paramNames([st.f, st.g, st.exact]);
  const params = Object.fromEntries(names.map((n) => [n, st.params[n] ?? 1]));
  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 6 · Convolución" title="Convolución: definición, cálculo y teorema"
        problem="$(f*g)(t)=\int f(\tau)g(t-\tau)\dd\tau$ promedia $f$ con el peso $g$ invertido y desplazado. ¿Cuándo existe? ¿Por qué la FFT la calcula en $O(N\log N)$ y cuándo da un resultado equivocado?"
        objective="Calcular convoluciones de funciones arbitrarias por cuadratura adaptativa y por FFT, compararlas con formas cerradas, verificar $\widehat{f*g}=\hat f\hat g$, y medir el error de la convolución circular y el costo de cada método." />
      <div className="seg big" role="radiogroup" aria-label="Modo">
        {(['continua', 'discreta', 'rendimiento'] as const).map((m) => <button key={m} role="radio" aria-checked={st.mode === m} className={st.mode === m ? 'on' : ''} onClick={() => set({ mode: m })}>{m === 'continua' ? 'Funciones' : m === 'discreta' ? 'Secuencias: lineal y circular' : 'Rendimiento'}</button>)}
      </div>
      {st.mode === 'continua' ? <Continua st={st} set={set} reset={reset} names={names} params={params} /> : st.mode === 'discreta' ? <Discreta st={st} set={set} /> : <Rendimiento st={st} set={set} />}
    </div>
  );
}

function Continua({ st, set, reset, names, params }: any) {
  const t = theme(), plotRef = useRef<HTMLElement | null>(null);
  const q = useCompute(() => compute('convolutionJob', { f: st.f, g: st.g, params, sf: st.sf, sg: st.sg, exact: st.exact, dt: st.dt, nPts: 401 }, 90000), [st.f, st.g, JSON.stringify(params), JSON.stringify(st.sf), JSON.stringify(st.sg), st.exact, st.dt]);
  const tlo = st.sf[0] + st.sg[0], thi = st.sf[1] + st.sg[1];
  const t0 = Math.min(thi, Math.max(tlo, st.t0));
  const sq = useCompute(() => compute('convSlideJob', { f: st.f, g: st.g, params, sf: st.sf, sg: st.sg, t0, n: 600 }), [st.f, st.g, JSON.stringify(params), JSON.stringify(st.sf), JSON.stringify(st.sg), t0]);
  const r: any = q.data, s: any = sq.data;
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Funciones">
          <MathInput id="cf" label="f(t)" variable="t" value={st.f} onChange={(f: string) => set({ f })} />
          <div className="row2"><NumField id="fa" label="soporte de f: desde" value={st.sf[0]} onChange={(v: number) => set({ sf: [v, st.sf[1]] })} /><NumField id="fb" label="hasta" value={st.sf[1]} onChange={(v: number) => set({ sf: [st.sf[0], v] })} /></div>
          <MathInput id="cg" label="g(t)" variable="t" value={st.g} onChange={(g: string) => set({ g })} />
          <div className="row2"><NumField id="ga" label="soporte de g: desde" value={st.sg[0]} onChange={(v: number) => set({ sg: [v, st.sg[1]] })} /><NumField id="gb" label="hasta" value={st.sg[1]} onChange={(v: number) => set({ sg: [st.sg[0], v] })} /></div>
          <div className="hint">Fuera de su soporte cada función vale 0: se convolucionan las funciones truncadas.</div>
          <MathInput id="ce" label="Forma cerrada de f*g (opcional, para medir el error)" variable="t" value={st.exact} onChange={(exact: string) => set({ exact })} />
          {names.length > 0 && <ParamSliders idp="cp" names={names} values={params} onChange={(p) => set({ params: p })} />}
          <Select id="cpre" label="Ejemplos" value="" onChange={(v) => { const p = PRESETS[Number(v)]; if (p) set({ f: p.f, g: p.g, sf: p.sf, sg: p.sg, exact: p.exact, params: p.params ?? {} }); }} options={[{ value: '', label: '—' }, ...PRESETS.map((p, i) => ({ value: String(i), label: p.label }))]} />
          <NumField id="cdt" label="Paso Δt de la suma de Riemann (FFT)" value={st.dt} step={0.005} min={0.0005} onChange={(dt: number) => set({ dt })} />
        </Block>
      </aside>
      <div className="results-panel">
        <LevelTabs level={st.level} onChange={(level) => set({ level })} />
        {st.level === 'teorico' ? <ConvTheory /> : <>
          {q.error && <Failure message={q.error} />}
          {!r && !q.error && <Busy />}
          {r && <>
            <Warnings items={r.warnings} />
            <Block title="La convolución como área que se desliza">
              <Slider id="t0" label={<span>desplazamiento <Tex tex={`t_0 = ${t0.toFixed(3)}`} /></span>} value={t0} min={tlo} max={thi} step={(thi - tlo) / 400} onChange={(v) => set({ t0: v })} />
              {s && <Plot ariaLabel="deslizamiento" height={250} data={[
                { x: s.tau, y: s.prod, fill: 'tozeroy', fillcolor: t.c3 + '44', line: { color: t.c3, width: 1 }, name: 'f(τ)·g(t₀−τ)' },
                { x: s.tau, y: s.fv, name: 'f(τ)', line: { color: t.c1, width: 2 } },
                { x: s.tau, y: s.gv, name: 'g(t₀−τ)', line: { color: t.c2, width: 2 } },
              ]} layout={{ xaxis: { title: 'τ' } }} />}
              {s && <Md>{`El área verde es $(f*g)(t_0)=${s.value.toPrecision(8)}$ (cuadratura adaptativa, error estimado ${coma(s.error.toExponential(1))}). Al mover $t_0$, el punto recorre la curva de abajo.`}</Md>}
              <Plot ariaLabel="convolución" height={290} onReady={(el) => (plotRef.current = el)} data={[
                ...(r.exact ? [{ x: r.ts, y: r.exact, name: 'forma cerrada', line: { color: t.axis, width: 5 } }] : []),
                { x: r.ts, y: r.quad, name: 'cuadratura adaptativa', line: { color: t.c1, width: 2 } },
                { x: r.sampled.ts, y: r.sampled.values, name: `suma de Riemann por FFT (Δt = ${coma(st.dt)})`, line: { color: t.c2, width: 1.3, dash: 'dot' } },
                ...(s ? [{ x: [t0], y: [s.value], mode: 'markers', marker: { color: t.c3, size: 11 }, name: '(f*g)(t₀)' }] : []),
              ]} layout={{ xaxis: { title: 't', range: [r.ts[0], r.ts[r.ts.length - 1]] } }} />
            </Block>
            <Block title="Teorema de convolución">
              <Md>{'Se calcula $\\widehat{f*g}(\\omega)$ integrando la convolución misma (cuadratura sobre cuadratura) y se compara con $\\hat f(\\omega)\\,\\hat g(\\omega)$, calculadas por separado.'}</Md>
              <div className="tablewrap"><table className="metrics"><thead><tr><th>ω</th><th>F(f*g)</th><th>F(f)·F(g)</th><th>error relativo</th></tr></thead><tbody>
                {r.thm.map((x: any) => <tr key={x.omega}><td>{coma(x.omega)}</td><td>{coma(x.lhsRe.toPrecision(10))} {x.lhsIm < 0 ? '−' : '+'} {coma(Math.abs(x.lhsIm).toPrecision(10))}i</td><td>{coma(x.rhsRe.toPrecision(10))} {x.rhsIm < 0 ? '−' : '+'} {coma(Math.abs(x.rhsIm).toPrecision(10))}i</td><td>{coma(x.err.toExponential(2))}</td></tr>)}
              </tbody></table></div>
            </Block>
            {st.level === 'computacional' && <Block title="Errores y costo">
              <Metrics rows={[
                ...(r.exact ? [{ label: '$\\|$cuadratura $-$ exacta$\\|_\\infty$', value: r.errQ, kind: 'error' as const, note: `${entero(r.evals)} evaluaciones, ${coma(r.timing.quad.toFixed(1))} ms` },
                  { label: '$\\|$Riemann $-$ exacta$\\|_\\infty$', value: r.errS, kind: 'error' as const, note: `${coma(r.timing.sampled.toFixed(1))} ms. Punto medio: $O(\\Delta t^2)$ si los saltos caen en bordes de celda, $O(\\Delta t)$ si caen dentro` }] : []),
                { label: '$\\|$Riemann $-$ cuadratura$\\|_\\infty$', value: r.errSQ, kind: 'error', note: 'Reduce Δt a la mitad y mide cómo baja' },
                { label: 'Error estimado máximo de la cuadratura', value: Math.max(...r.quadErr), kind: 'approx' },
              ]} />
              <Actions lab="convolucion" title={`(${st.f}) * (${st.g})`} method={`Gauss–Kronrod punto a punto; Riemann por FFT con Δt = ${coma(st.dt)}`} params={{ f: st.f, g: st.g, sf: st.sf.join('..'), sg: st.sg.join('..'), dt: st.dt, ...params }}
                metrics={{ errCuadratura: r.errQ, errRiemann: r.errS, errRiemannVsCuad: r.errSQ, errTeorema: Math.max(...r.thm.map((x: any) => x.err)) }}
                csv={() => ({ columns: ['t', 'cuadratura', ...(r.exact ? ['exacta'] : [])], rows: r.ts.map((x: number, i: number) => [x, r.quad[i], ...(r.exact ? [r.exact[i]] : [])]) })} plotEl={() => plotRef.current} onReset={reset} />
            </Block>}
          </>}
        </>}
      </div>
    </div>
  );
}

function Discreta({ st, set }: any) {
  const t = theme(), x = parseSeq(st.xs), h = parseSeq(st.hs), bad = [...x, ...h].some((v) => !Number.isFinite(v));
  const q = useCompute(() => bad ? Promise.reject(new Error('Las secuencias deben ser números separados por comas.')) : compute('discreteConvJob', { x, h, L: st.L }), [st.xs, st.hs, st.L]);
  const r: any = q.data, n = r ? r.lin.length : 0;
  const stem = (ys: number[], name: string, color: string, off = 0) => ({ x: ys.map((_, i) => i + off), y: ys, mode: 'markers', name, marker: { color, size: 9 }, error_y: { type: 'data', symmetric: false, array: ys.map(() => 0), arrayminus: ys, width: 0, color, thickness: 1.5 } });
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Secuencias">
          <label className="numfield">x[n]<input value={st.xs} onChange={(e) => set({ xs: e.target.value })} /></label>
          <label className="numfield">h[n]<input value={st.hs} onChange={(e) => set({ hs: e.target.value })} /></label>
          <Slider id="L" label={<span>longitud de la circular <Tex tex={`L=${st.L}`} /></span>} value={st.L} min={1} max={Math.max(2, x.length + h.length + 3)} step={1} onChange={(L) => set({ L })} />
          {r && <Md>{`$N+M-1 = ${r.need}$. ${r.aliased ? `Con $L=${st.L}<${r.need}$ la circular **no** es la lineal.` : `Con $L\\ge ${r.need}$ coinciden.`}`}</Md>}
        </Block>
      </aside>
      <div className="results-panel">
        <LevelTabs level={st.level} onChange={(level) => set({ level })} />
        {st.level === 'teorico' ? <ConvTheory /> : <>
          {q.error && <Failure message={q.error} />}
          {r && <>
            <Block title="Lineal y circular">
              <Plot ariaLabel="convoluciones" height={300} data={[stem(r.lin, 'lineal x*h', t.c1), stem(r.circ, `circular de longitud ${st.L}`, t.c2, 0.15)]} layout={{ xaxis: { title: 'n', dtick: 1, range: [-0.6, n - 0.4] } }} />
              <div className="tablewrap"><table className="metrics"><thead><tr><th>n</th>{r.lin.map((_: any, i: number) => <th key={i}>{i}</th>)}</tr></thead><tbody>
                <tr><th>lineal</th>{r.lin.map((v: number, i: number) => <td key={i}>{coma(+v.toPrecision(10))}</td>)}</tr>
                <tr><th>circular</th>{r.lin.map((_: any, i: number) => <td key={i}>{i < r.circ.length ? coma(+r.circ[i].toPrecision(10)) : ''}</td>)}</tr>
              </tbody></table></div>
              {r.aliased && <Md>{`Cada término $n\\ge L$ de la lineal se suma al término $n-L$: la circular es la lineal **doblada módulo $L$**. Diferencia máxima entre la circular calculada con la FFT y la lineal doblada: ${coma(r.errFold.toExponential(1))}.`}</Md>}
            </Block>
            {st.level === 'computacional' && <Metrics rows={[
              { label: '$\\|$FFT con relleno $-$ directa$\\|_\\infty$', value: r.errFFT, kind: 'error' },
              { label: '$\\|$circular $-$ lineal doblada$\\|_\\infty$', value: r.errFold, kind: 'error' },
            ]} />}
          </>}
        </>}
      </div>
    </div>
  );
}

function Rendimiento({ st, set }: any) {
  const t = theme();
  const q = useCompute(() => compute('convBenchJob', { maxPow: st.maxPow }, 120000), [st.maxPow]);
  const r: any = q.data;
  return (
    <div className="lab-grid">
      <aside className="controls-panel">
        <Block title="Medición">
          <Slider id="mp" label={<span>tamaño máximo <Tex tex={`N=2^{${st.maxPow}}`} /></span>} value={st.maxPow} min={8} max={18} step={1} onChange={(maxPow) => set({ maxPow })} />
          <div className="hint">La directa se mide hasta 2¹⁴ (después tardaría segundos). Cada tiempo es el mejor de 3 repeticiones en tu dispositivo.</div>
        </Block>
      </aside>
      <div className="results-panel">
        <LevelTabs level={st.level} onChange={(level) => set({ level })} />
        {st.level === 'teorico' ? <ConvTheory /> : <>
          {q.error && <Failure message={q.error} />}
          {q.busy && <Busy label="Midiendo…" />}
          {r && <Block title="Directa O(N²) frente a FFT O(N log N)">
            <Plot ariaLabel="tiempos" height={320} data={[
              { x: r.rows.map((x: any) => x.n), y: r.rows.map((x: any) => x.direct), name: 'directa', mode: 'lines+markers', line: { color: t.c2 } },
              { x: r.rows.map((x: any) => x.n), y: r.rows.map((x: any) => x.fft), name: 'FFT con relleno', mode: 'lines+markers', line: { color: t.c1 } },
            ]} layout={{ xaxis: { title: 'N (ambas secuencias)', type: 'log' }, yaxis: { title: 'ms', type: 'log' } }} />
            <Metrics rows={[
              { label: 'N a partir del cual la FFT es más rápida', value: r.crossover ?? '—', kind: 'info' },
              { label: 'Exponente medido de la directa (esperado 2)', value: r.directExponent, kind: 'approx' },
              { label: 'Error relativo máximo FFT vs directa', value: Math.max(...r.rows.filter((x: any) => Number.isFinite(x.err)).map((x: any) => x.err)), kind: 'error' },
            ]} />
            <Md>{'Para tamaños pequeños la directa gana: la FFT tiene un costo fijo (rellenar, tres transformadas, multiplicar). El punto de cruce depende del dispositivo y del motor de JavaScript; el **exponente** no.'}</Md>
          </Block>}
        </>}
      </div>
    </div>
  );
}

function ConvTheory() {
  return (
    <div className="theory">
      <h2>Definición y existencia</h2>
      <Md>{'Para $f,g:\\mathbb R\\to\\mathbb C$ medibles, $(f*g)(t)=\\int_{\\mathbb R}f(\\tau)g(t-\\tau)\\dd\\tau$ cuando la integral converge.'}</Md>
      <Md>{'**Teorema.** (i) Si $f,g\\in L^1$, la integral converge absolutamente para casi todo $t$, $f*g\\in L^1$ y $\\|f*g\\|_1\\le\\|f\\|_1\\|g\\|_1$. (ii) Si $f\\in L^1$ y $g$ es acotada y uniformemente continua, $f*g$ es acotada y uniformemente continua. (iii) Si además $g\\in C^1$ con $g\'$ acotada, $(f*g)\'=f*g\'$. *Prueba de (i):* por Tonelli, $\\iint|f(\\tau)||g(t-\\tau)|\\dd\\tau\\dd t=\\|f\\|_1\\|g\\|_1<\\infty$. $\\square$'}</Md>
      <Md>{'**Contraejemplo** (por qué (i) no da continuidad): $f=g=|t|^{-1/2}\\mathbf 1_{(-1,1)}\\in L^1$, pero $(f*g)(0)=\\int_{-1}^1|\\tau|^{-1}\\dd\\tau=\\infty$. La convolución está en $L^1$ y no es acotada cerca de $0$.'}</Md>
      <h2>Teorema de convolución</h2>
      <Md>{'**Teorema.** Si $f,g\\in L^1(\\mathbb R)$, entonces $\\widehat{f*g}=\\hat f\\,\\hat g$ (con $\\hat f(\\omega)=\\int f(t)e^{-i\\omega t}\\dd t$).'}</Md>
      <Md>{'*Prueba.* $\\widehat{f*g}(\\omega)=\\int\\!\\!\\int f(\\tau)g(t-\\tau)e^{-i\\omega t}\\dd\\tau\\dd t$. El integrando es absolutamente integrable en $\\mathbb R^2$ por (i), así que Fubini permite cambiar el orden; con $u=t-\\tau$: $\\int f(\\tau)e^{-i\\omega\\tau}\\left(\\int g(u)e^{-i\\omega u}\\dd u\\right)\\dd\\tau=\\hat f(\\omega)\\hat g(\\omega)$. $\\square$'}</Md>
      <h2>Suavizar: identidades aproximadas</h2>
      <Md>{'Una familia $K_\\varepsilon\\ge0$ con $\\int K_\\varepsilon=1$ y $\\int_{|t|>\\delta}K_\\varepsilon\\to0$ para cada $\\delta>0$ es un **buen núcleo**. **Teorema:** si $f$ es acotada y continua en $t$, $(f*K_\\varepsilon)(t)\\to f(t)$; si $f$ es uniformemente continua, la convergencia es uniforme. El ejemplo «suavizar un salto» usa la gaussiana de desviación $s$: cada $f*K_s$ es $C^\\infty$, y en el salto el límite es el promedio $0$. Es el mismo mecanismo que las medias de Fejér en las series.'}</Md>
      <h2>Convolución discreta y FFT</h2>
      <Md>{'Para secuencias de longitud $N$ y $M$, $(x*h)[n]=\\sum_kx[k]h[n-k]$ tiene $N+M-1$ términos y cuesta $NM$ multiplicaciones. La **circular** de longitud $L$ es $(x\\circledast h)[n]=\\sum_{k=0}^{L-1}x[k]h[(n-k)\\bmod L]$.'}</Md>
      <Md>{'**Teorema (DFT).** $\\mathrm{DFT}_L(x\\circledast h)=\\mathrm{DFT}_L(x)\\cdot\\mathrm{DFT}_L(h)$. *Prueba:* sustituir la definición e intercambiar las sumas finitas; $e^{-2\\pi ik(n-m)/L}$ sólo depende de $n-m$ módulo $L$. $\\square$'}</Md>
      <Md>{'**Proposición.** $x\\circledast h=$ la convolución lineal doblada módulo $L$: $(x\\circledast h)[n]=\\sum_{j\\ge0}(x*h)[n+jL]$. Por tanto coinciden si y sólo si $L\\ge N+M-1$ (salvo cancelaciones accidentales). Por eso hay que rellenar con ceros: con la FFT de longitud $L=2^p\\ge N+M-1$ el costo es $O(L\\log L)$ en vez de $O(NM)$.'}</Md>
      <h2>De la integral a la suma</h2>
      <Md>{'La suma de Riemann $\\Delta t\\sum_if(\\tau_i)g(t-\\tau_i)$ es una regla de cuadratura: su error es $O(\\Delta t^2)$ si el integrando es $C^2$ (punto medio) y $O(\\Delta t)$ si tiene saltos que no caen en la malla. La cuadratura adaptativa de este laboratorio, en cambio, parte el intervalo en los saltos de $f$ y en $t-$(saltos de $g$), y alcanza error $\\sim10^{-12}$.'}</Md>
      <Refs items={[REF.SS_2, REF.SS_5_1, REF.OSG_2_3, REF.SS_7, REF.SCH_2, REF.BD_6, REF.BRI]} />
    </div>
  );
}
