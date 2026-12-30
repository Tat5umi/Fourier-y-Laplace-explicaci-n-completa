/**
 * Principio de incertidumbre: σ_t σ_ω ≥ 1/2, medido por dos caminos independientes, con las
 * hipótesis explícitas y contraejemplos donde la dispersión en frecuencia es infinita.
 */
import { useRef } from 'react';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import { compileReal } from '../core/expr';
import { Actions, Block, Busy, Failure, LabHeader, LevelTabs, MathInput, Md, Metrics, NumField, ParamSliders, Refs, Select, Tex, Warnings, useCompute, useHashState, type Level } from '../ui/kit';
import { coma, entero } from '../core/formato';

const PRESETS: { label: string; f: string; a: number; b: number; params?: Record<string, number>; exact?: string; value?: (p: Record<string, number>) => number }[] = [
  { label: 'Gaussiana (igualdad, para todo σ)', f: 'exp(-t^2/(2*s^2))', a: -12, b: 12, params: { s: 1 }, exact: '\\tfrac12', value: () => 0.5 },
  { label: 'Hermite h₁ = t e^{−t²/2}', f: 't*exp(-t^2/2)', a: -14, b: 14, exact: '\\tfrac32', value: () => 1.5 },
  { label: 'Hermite h₂ = (4t² − 2) e^{−t²/2}', f: '(4*t^2-2)*exp(-t^2/2)', a: -14, b: 14, exact: '\\tfrac52', value: () => 2.5 },
  { label: 'Hermite h₃ = (8t³ − 12t) e^{−t²/2}', f: '(8*t^3-12*t)*exp(-t^2/2)', a: -14, b: 14, exact: '\\tfrac72', value: () => 3.5 },
  { label: 'e^{−|t|} (esquina en 0)', f: 'exp(-abs(t))', a: -40, b: 40, exact: '\\tfrac{1}{\\sqrt2}', value: () => Math.SQRT1_2 },
  { label: 'Triángulo', f: 'tri(t)', a: -1.5, b: 1.5, exact: '\\sqrt{3/10}', value: () => Math.sqrt(0.3) },
  { label: 'sech t', f: 'sech(t)', a: -40, b: 40, exact: '\\tfrac{\\pi}{6}', value: () => Math.PI / 6 },
  { label: 'Rectángulo: σ_ω = ∞ (contraejemplo)', f: 'u(t+1)-u(t-1)', a: -2, b: 2, exact: '\\infty', value: () => Infinity },
  { label: 'Gaussiana modulada e^{−t²/2} cos ωt (señal real)', f: 'exp(-t^2/2)*cos(w*t)', a: -12, b: 12, params: { w: 3 } },
];
const DEF = { f: 'exp(-t^2/(2*s^2))', a: -12, b: 12, Omega: 40, params: { s: 1 } as Record<string, number>, preset: '0', level: 'visual' as Level };

export default function Incertidumbre() {
  const [st, set, reset] = useHashState(DEF);
  let names: string[] = []; try { names = compileReal(st.f).params; } catch { /* error visible en el campo */ }
  const params = Object.fromEntries(names.map((n) => [n, st.params[n] ?? 1]));
  const q = useCompute(() => compute('uncertaintyJob', { f: st.f, params, a: st.a, b: st.b, Omega: st.Omega }, 90000), [st.f, JSON.stringify(params), st.a, st.b, st.Omega]);
  const r: any = q.data, t = theme(), plotRef = useRef<HTMLElement | null>(null);
  const pre = PRESETS[Number(st.preset)], matches = pre && pre.f === st.f;
  const exactVal = matches && pre.value ? pre.value(params) : null;
  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 7 · Incertidumbre" title="El principio de incertidumbre, medido"
        problem="Una señal no puede estar concentrada a la vez en el tiempo y en la frecuencia: $\sigma_t\,\sigma_\omega\ge\frac12$. ¿Qué funciones alcanzan la igualdad? ¿Qué pasa si $f$ tiene saltos? ¿Por qué una señal real modulada parece violar la intuición?"
        objective="Calcular $\sigma_t$ y $\sigma_\omega$ de cualquier $f$ por dos caminos independientes (identidad de la derivada y momentos de $|\hat f|^2$), comprobar la cota y la igualdad, y ver divergir $\sigma_\omega$ cuando $f'\notin L^2$." />
      <div className="lab-grid">
        <aside className="controls-panel">
          <Block title="Función">
            <Select id="upre" label="Casos de estudio" value={st.preset} onChange={(v) => { const p = PRESETS[Number(v)]; if (p) set({ preset: v, f: p.f, a: p.a, b: p.b, params: p.params ?? {} }); }} options={PRESETS.map((p, i) => ({ value: String(i), label: p.label }))} />
            <MathInput id="uf" label="f(t) (real)" variable="t" value={st.f} onChange={(f) => set({ f })} />
            <div className="row2"><NumField id="ua" label="t desde" value={st.a} onChange={(a) => set({ a })} /><NumField id="ub" label="hasta" value={st.b} onChange={(b) => set({ b })} /></div>
            <NumField id="uO" label="Ω (frecuencia máxima para el cálculo espectral)" value={st.Omega} step={10} min={1} onChange={(Omega) => set({ Omega })} />
            {names.length > 0 && <ParamSliders idp="up" names={names} values={params} onChange={(p) => set({ params: p })} />}
          </Block>
        </aside>
        <div className="results-panel">
          <LevelTabs level={st.level} onChange={(level) => set({ level })} />
          {st.level === 'teorico' ? <UncTheory /> : <>
            {q.error && <Failure message={q.error} />}
            {!r && !q.error && <Busy />}
            {r && <>
              <Warnings items={r.warnings} />
              <Block title="El producto">
                <div className="result-tex">
                  <Tex display tex={r.diverges ? `\\sigma_t\\,\\sigma_\\omega=\\infty` : `\\sigma_t\\,\\sigma_\\omega = ${r.productDeriv.toFixed(8)}\\;${r.productDeriv >= 0.5 - 1e-9 ? '\\ge' : '<'}\\;\\tfrac12`} />
                  {exactVal !== null && <span className="tag exact">teórico: <Tex tex={pre.exact!} /></span>}
                </div>
                {r.diverges && <Md>{r.jumps.length ? `$f$ tiene ${r.jumps.length} salto(s): $f'\\notin L^2$ y $\\int\\omega^2|\\hat f|^2=\\infty$. La dispersión espectral medida crece como $\\Omega^{${r.growth.toFixed(2)}}$ (la teoría da $\\Omega^{1/2}$).` : `$\\sigma_\\omega(\\Omega)$ crece como $\\Omega^{${r.growth.toFixed(2)}}$: no converge.`}</Md>}
              </Block>
              <div className="grid2">
                <Block title="Densidad en el tiempo |f|²/‖f‖²">
                  <Plot ariaLabel="densidad en t" height={240} onReady={(el) => (plotRef.current = el)} data={[{ x: r.ts, y: r.dens, fill: 'tozeroy', fillcolor: t.c1 + '33', line: { color: t.c1 }, name: '|f|²' }]}
                    layout={{ xaxis: { title: 't' }, showlegend: false, shapes: [{ type: 'rect', x0: r.tMean - r.sigmaT, x1: r.tMean + r.sigmaT, y0: 0, y1: 1, yref: 'paper', fillcolor: t.c2 + '22', line: { width: 0 } }] }} />
                  <Md>{`$\\bar t=${Math.abs(r.tMean) < 1e-10 * Math.max(1, r.sigmaT) ? '0' : r.tMean.toPrecision(5)}$, $\\sigma_t=${r.sigmaT.toPrecision(8)}$ (banda roja: $\\bar t\\pm\\sigma_t$).`}</Md>
                </Block>
                <Block title="Densidad en frecuencia |F|²/(2π‖f‖²)">
                  <Plot ariaLabel="densidad en omega" height={240} data={[{ x: r.omegas, y: r.densW, fill: 'tozeroy', fillcolor: t.c3 + '33', line: { color: t.c3 }, name: '|F|²' }]}
                    layout={{ xaxis: { title: 'ω' }, showlegend: false, shapes: r.diverges ? [] : [{ type: 'rect', x0: -r.sigmaW_deriv, x1: r.sigmaW_deriv, y0: 0, y1: 1, yref: 'paper', fillcolor: t.c2 + '22', line: { width: 0 } }] }} />
                  <Md>{r.diverges ? '$\\sigma_\\omega=\\infty$.' : `$\\sigma_\\omega=${r.sigmaW_deriv.toPrecision(8)}$. Como $f$ es real, $|\\hat f|$ es par y la media es $0$.`}</Md>
                </Block>
              </div>
              {st.level === 'computacional' && <>
                <Block title="Dos cálculos independientes de σ_ω">
                  <Metrics rows={[
                    { label: '(A) $\\sigma_\\omega^2=\\int|f\'|^2/\\int|f|^2$', value: r.sigmaW_deriv, kind: 'approx', note: r.jumps.length ? 'hay saltos: ∞' : 'derivada con Richardson, partida en las esquinas' },
                    { label: `(B) momentos de $|\\hat f|^2$ en $[-\\Omega,\\Omega]$, $\\Omega=${st.Omega}$`, value: r.sigmaW_spec, kind: 'approx', note: `energía capturada ${coma((100 * r.spectral[r.spectral.length - 1].captured).toFixed(5))} %` },
                    { label: '$|$(A) $-$ (B)$|$', value: Number.isFinite(r.sigmaW_deriv) ? Math.abs(r.sigmaW_deriv - r.sigmaW_spec) : null, kind: 'error' },
                    ...(exactVal !== null && Number.isFinite(exactVal) ? [{ label: '$|\\sigma_t\\sigma_\\omega-$ valor teórico$|$', value: Math.abs(r.productDeriv - exactVal), kind: 'error' as const }] : []),
                    { label: 'Evaluaciones de f / tiempo', value: `${entero(r.evals)} / ${r.ms.toFixed(0)} ms`, kind: 'info' },
                  ]} />
                  <Plot ariaLabel="sigma omega contra Omega" height={260} data={[{ x: r.spectral.map((s: any) => s.Omega), y: r.spectral.map((s: any) => s.sigmaW), mode: 'lines+markers', line: { color: t.c1 }, name: 'σ_ω(Ω)' },
                    ...(Number.isFinite(r.sigmaW_deriv) ? [{ x: [r.spectral[0].Omega, st.Omega], y: [r.sigmaW_deriv, r.sigmaW_deriv], line: { color: t.axis, dash: 'dash' }, name: 'identidad (A)' }] : [])]}
                    layout={{ xaxis: { title: 'Ω', type: 'log' }, yaxis: { title: 'σ_ω medida en [−Ω, Ω]', type: 'log' } }} />
                  <Md>{`Pendiente entre las dos últimas $\\Omega$: ${coma(r.growth.toFixed(3))}. Si $\\sigma_\\omega<\\infty$, la curva se aplana; con un salto crece como $\\Omega^{1/2}$ porque $|\\hat f|^2\\sim\\omega^{-2}$.`}</Md>
                  <Actions lab="incertidumbre" title={`Incertidumbre de ${st.f}`} method="Momentos por Gauss–Kronrod; σ_ω por la identidad de la derivada y por momentos espectrales" params={{ f: st.f, a: st.a, b: st.b, Omega: st.Omega, ...params }}
                    metrics={{ sigma_t: r.sigmaT, sigma_w: r.sigmaW_deriv, producto: r.productDeriv, producto_espectral: r.productSpec, pendiente: r.growth }}
                    csv={() => ({ columns: ['Omega', 'sigma_w'], rows: r.spectral.map((s: any) => [s.Omega, s.sigmaW]) })} plotEl={() => plotRef.current} onReset={reset} />
                </Block>
              </>}
            </>}
          </>}
        </div>
      </div>
    </div>
  );
}

function UncTheory() {
  return (
    <div className="theory">
      <h2>Enunciado</h2>
      <Md>{'Para $f\\ne0$ con $\\|f\\|_2=1$ se definen $\\bar t=\\int t|f|^2$, $\\sigma_t^2=\\int(t-\\bar t)^2|f|^2$ y, con $\\hat f(\\omega)=\\int f(t)e^{-i\\omega t}\\dd t$, $\\bar\\omega$ y $\\sigma_\\omega^2$ como los momentos de la densidad $|\\hat f|^2/2\\pi$.'}</Md>
      <Md>{'**Teorema (Heisenberg–Weyl).** Si $f$, $tf$ y $f\'$ están en $L^2(\\mathbb R)$, entonces $\\sigma_t\\,\\sigma_\\omega\\ge\\frac12$, con igualdad si y sólo si $f(t)=A\\,e^{i\\bar\\omega t}e^{-(t-\\bar t)^2/(4\\sigma_t^2)}$ (una gaussiana, trasladada y modulada).'}</Md>
      <Md>{'*Prueba* (para $f$ de Schwartz y $\\bar t=\\bar\\omega=0$; el caso general se obtiene trasladando y modulando, y por densidad). Integrando por partes, $1=\\int|f|^2=-\\int t\\,(|f|^2)\'\\dd t=-2\\,\\mathrm{Re}\\int t\\,\\bar f f\'\\dd t$. Por Cauchy–Schwarz, $1\\le2\\left(\\int t^2|f|^2\\right)^{1/2}\\left(\\int|f\'|^2\\right)^{1/2}$. Por Plancherel, $\\int|f\'|^2=\\frac1{2\\pi}\\int\\omega^2|\\hat f|^2=\\sigma_\\omega^2$. Luego $\\sigma_t\\sigma_\\omega\\ge\\frac12$. Hay igualdad en Cauchy–Schwarz si y sólo si $f\'=-ct f$ con $c>0$ real, es decir, $f=Ae^{-ct^2/2}$. $\\square$'}</Md>
      <Md>{'La prueba da gratis la **identidad (A)** que usa el laboratorio: $\\sigma_\\omega^2=\\int|f\'|^2/\\int|f|^2$ para $f$ real. No necesita calcular $\\hat f$, y es mucho más precisa que integrar $\\omega^2|\\hat f|^2$, cuya cola converge lentamente.'}</Md>
      <h2>Las hipótesis importan</h2>
      <Md>{'**Contraejemplo (rectángulo).** $f=\\mathbf 1_{[-1,1]}$ tiene $\\sigma_t=1/\\sqrt3$, pero $\\hat f(\\omega)=2\\sin\\omega/\\omega$, así que $\\omega^2|\\hat f|^2=4\\sin^2\\omega$ no es integrable: $\\sigma_\\omega=\\infty$. Aquí $f\'$ (en sentido de distribuciones) son dos deltas, que no están en $L^2$. Medida en $[-\\Omega,\\Omega]$, $\\sigma_\\omega(\\Omega)^2\\approx\\int_{-\\Omega}^{\\Omega}4\\sin^2\\omega\\dd\\omega\\big/4\\pi\\approx\\Omega/\\pi$, es decir, crece como $\\Omega^{1/2}$: es lo que mide el laboratorio.'}</Md>
      <Md>{'**No contraejemplo (esquina).** $e^{-|t|}$ no es derivable en $0$, pero $f\'=-\\mathrm{sgn}(t)e^{-|t|}\\in L^2$: el teorema se aplica y $\\sigma_t\\sigma_\\omega=1/\\sqrt2$. Una esquina cuesta poco; un salto cuesta infinito.'}</Md>
      <h2>Las funciones de Hermite</h2>
      <Md>{'$h_n(t)=H_n(t)e^{-t^2/2}$ cumplen $\\hat h_n=\\sqrt{2\\pi}\\,(-i)^nh_n$: son autofunciones de la transformada. Por eso $\\sigma_t=\\sigma_\\omega$, y con la relación de recurrencia se obtiene $\\sigma_t^2=n+\\frac12$, de modo que $\\sigma_t\\sigma_\\omega=n+\\frac12$. Es el espectro del oscilador armónico cuántico.'}</Md>
      <h2>Una trampa: señales reales</h2>
      <Md>{'Si $f$ es real, $|\\hat f|$ es par: la energía está repartida en $\\pm\\omega_0$ y $\\bar\\omega=0$. Para $e^{-t^2/2}\\cos\\omega_0t$, la dispersión medida alrededor de $0$ incluye la distancia $\\omega_0$ entre las dos jorobas, y el producto crece con $\\omega_0$ aunque la señal no esté «menos concentrada». Gabor (1946) lo resolvió con la **señal analítica**, que suprime las frecuencias negativas: entonces $\\bar\\omega\\approx\\omega_0$ y, para $\\omega_0$ grande, el producto se acerca de nuevo a $\\frac12$.'}</Md>
      <h2>Qué es y qué no es</h2>
      <Md>{'Es una desigualdad sobre el ancho de una función y el de su transformada; no habla de errores de medición. En mecánica cuántica se vuelve física porque posición y momento son, salvo $\\hbar$, variables conjugadas por la transformada de Fourier.'}</Md>
      <Refs items={[REF.SS_5_4, REF.OSG_2_3, REF.SS_5_1, REF.GABOR]} />
    </div>
  );
}
