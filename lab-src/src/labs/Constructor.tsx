/**
 * Constructor universal: escribe f(t), elige Fourier (transformada o serie) o Laplace,
 * y experimenta. Todo el cálculo ocurre en el worker (src/worker/jobs.ts).
 */
import { useMemo, useRef, useState } from 'react';
import { compileReal } from '../core/expr';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import {
  Actions, Block, Busy, Failure, LabHeader, LevelTabs, MathInput, Md, Metrics, NumField, ParamSliders, Refs, Select, Tex, Warnings,
  useCompute, useHashState, type Level,
} from '../ui/kit';
import { coma } from '../core/formato';

type Mode = 'fourier' | 'serie' | 'laplace';
const PRESETS: { label: string; f: string; mode?: Mode; params?: Record<string, number>; note: string }[] = [
  { label: 'Oscilación amortiguada', f: 'exp(-a*t)*sin(b*t)*u(t)', params: { a: 1, b: 3 }, note: 'causal; Laplace con polos en −a ± bi' },
  { label: 'Gaussiana', f: 'exp(-t^2/(2*s0^2))', params: { s0: 1 }, note: 'el caso de igualdad en Heisenberg' },
  { label: 'Pulso rectangular', f: 'rect(t/w)', params: { w: 2 }, note: 'discontinua: decaimiento 1/ω' },
  { label: 'Triángulo', f: 'tri(t)', note: 'continua con esquinas: 1/ω²' },
  { label: 'Exponencial bilateral', f: 'exp(-a*abs(t))', params: { a: 1 }, note: 'transformada lorentziana' },
  { label: 'Onda cuadrada', f: 'sign(sin(t))', mode: 'serie', note: 'Gibbs en cada salto' },
  { label: 'Diente de sierra', f: 't', mode: 'serie', note: 'salto en ±L de la extensión periódica' },
  { label: 'Parábola', f: 't^2', mode: 'serie', note: 'continua y periódica: convergencia uniforme' },
  { label: 'Raíz no acotada', f: 'abs(t)^(-1/3)', mode: 'serie', note: 'en L² pero no acotada: L∞ no tiene sentido' },
  { label: 'Chirp', f: 'cos(t^2)*exp(-t^2/20)', note: 'frecuencia que cambia en el tiempo' },
  { label: 'Seno cardinal', f: 'sinc(3*t)', note: 'banda limitada: |F| es un pulso' },
  { label: 't e^{−2t}', f: 't*exp(-2*t)', mode: 'laplace', note: 'polo doble en −2' },
  { label: 'Escalón retrasado', f: 'u(t-1)', mode: 'laplace', note: 'traslación: e^{−s}/s' },
  { label: 'e^{t²} (contraejemplo)', f: 'exp(t^2)', mode: 'laplace', note: 'no es de orden exponencial' },
];

const DEF = { f: 'exp(-a*t)*sin(b*t)*u(t)', mode: 'fourier' as Mode, params: { a: 1, b: 3 } as Record<string, number>, t0: -4, t1: 16, Omega: 100, nOmega: 2001, fftN: 1024, L: Math.PI, N: 25, sMax: 6, tMax: 10, level: 'visual' as Level };

export default function Constructor() {
  const [st, set, reset] = useHashState(DEF);
  const comp = useMemo(() => { try { return { c: compileReal(st.f, 't'), err: null as string | null }; } catch (e: any) { return { c: null, err: e.message as string }; } }, [st.f]);
  const params = useMemo(() => { const o: Record<string, number> = {}; comp.c?.params.forEach((p) => (o[p] = st.params[p] ?? 1)); return o; }, [comp.c, st.params]);
  const valid = !!comp.c;

  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 1 · Constructor universal" title="Escribe una función y transfórmala"
        problem="Dada una función $f$ escrita por ti, ¿cómo es su transformada de Fourier, su serie de Fourier o su transformada de Laplace? ¿Existen? ¿Con qué precisión las podemos calcular y cómo lo comprobamos?"
        objective="Calcular cada transformada con dos métodos independientes, medir su discrepancia, verificar las identidades exactas (Plancherel, Parseval, inversión) y ver qué pasa cuando una hipótesis deja de cumplirse." />
      <div className="lab-grid">
        <aside className="controls-panel" aria-label="Controles del experimento">
          <Block title="Definición del experimento">
            <MathInput id="fx" label="Función f(t)" variable="t" value={st.f} onChange={(f) => set({ f })}
              hint="Ejemplos: exp(-t^2), sin(3*t)*u(t), rect(t/2), t^2*exp(-t), abs(t)^(-1/3). Se puede escribir sin o sen. Disponibles: u, rect, tri, sinc(x)=sin(x)/x, sign, abs, erf, gamma, condicionales (t<0 ? 0 : 1)." />
            <Select id="preset" label="O elige un ejemplo" value={''} onChange={(v) => { const p = PRESETS[Number(v)]; if (p) set({ f: p.f, params: { ...(p.params ?? {}) }, ...(p.mode ? { mode: p.mode } : {}) }); }}
              options={[{ value: '', label: '—' }, ...PRESETS.map((p, i) => ({ value: String(i), label: `${p.label} · ${p.note}` }))]} />
            <ParamSliders idp="p" names={comp.c?.params ?? []} values={params} onChange={(p) => set({ params: p })} />
            <div className="seg" role="radiogroup" aria-label="Transformada">
              {([['fourier', 'Transformada de Fourier'], ['serie', 'Serie de Fourier'], ['laplace', 'Transformada de Laplace']] as [Mode, string][]).map(([m, t]) => (
                <button key={m} role="radio" aria-checked={st.mode === m} className={st.mode === m ? 'on' : ''} onClick={() => set({ mode: m })}>{t}</button>
              ))}
            </div>
          </Block>
          <Block title="Dominio y resolución">
            {st.mode === 'fourier' && <>
              <div className="row2"><NumField id="t0" label={<Tex tex="t_0" />} value={st.t0} onChange={(t0) => set({ t0 })} /><NumField id="t1" label={<Tex tex="t_1" />} value={st.t1} onChange={(t1) => set({ t1 })} /></div>
              <NumField id="om" label={<Tex tex="\Omega\ (|\omega|\le\Omega)" />} value={st.Omega} min={0.5} onChange={(Omega) => set({ Omega })} />
              <NumField id="nom" label="Frecuencias (cuadratura)" value={st.nOmega} step={1} min={21} max={2001} onChange={(nOmega) => set({ nOmega: Math.round(nOmega) })} />
              <NumField id="fftn" label="Muestras N (FFT)" value={st.fftN} step={1} min={16} max={65536} onChange={(fftN) => set({ fftN: Math.round(fftN) })} />
              <div className="hint"><Md as="span">{"Se supone que $f$ es despreciable fuera de $[t_0, t_1]$; si no lo es, el laboratorio lo advierte."}</Md></div>
            </>}
            {st.mode === 'serie' && <>
              <NumField id="L" label={<Tex tex="L\ \text{(periodo } 2L)" />} value={st.L} min={0.1} onChange={(L) => set({ L })} />
              <NumField id="N" label={<Tex tex="N\ \text{(armónicos)}" />} value={st.N} step={1} min={1} max={400} onChange={(N) => set({ N: Math.round(N) })} />
            </>}
            {st.mode === 'laplace' && <>
              <NumField id="smax" label={<Tex tex="s_{\max}" />} value={st.sMax} min={0.5} onChange={(sMax) => set({ sMax })} />
              <NumField id="tmax" label={<Tex tex="t_{\max}" />} value={st.tMax} min={0.5} onChange={(tMax) => set({ tMax })} />
            </>}
          </Block>
          {comp.err && <Failure message={comp.err} />}
        </aside>
        <div className="results-panel">
          <LevelTabs level={st.level} onChange={(level) => set({ level })} />
          {valid && st.mode === 'fourier' && <FourierView st={st} params={params} onReset={reset} />}
          {valid && st.mode === 'serie' && <SeriesView st={st} params={params} onReset={reset} />}
          {valid && st.mode === 'laplace' && <LaplaceView st={st} params={params} onReset={reset} />}
        </div>
      </div>
    </div>
  );
}

// =============================================================== Transformada de Fourier
function FourierView({ st, params, onReset }: { st: typeof DEF; params: Record<string, number>; onReset: () => void }) {
  const q = useCompute(() => compute('fourierTransformJob', { f: st.f, params, t0: st.t0, t1: st.t1, Omega: st.Omega, nOmega: st.nOmega, fftN: st.fftN }), [st.f, JSON.stringify(params), st.t0, st.t1, st.Omega, st.nOmega, st.fftN]);
  const plotRef = useRef<HTMLElement | null>(null);
  const [showFFT, setShowFFT] = useState(true);
  const r: any = q.data;
  const t = theme();
  if (st.level === 'teorico') return <FourierTheory />;
  if (q.error) return <Failure message={q.error} />;
  if (!r) return <Busy />;
  const mag = r.Fre.map((v: number, i: number) => Math.hypot(v, r.Fim[i]));
  const inBand = r.fft.omega.map((w: number, i: number) => [w, i]).filter((p: number[]) => Math.abs(p[0]) <= st.Omega);
  return (
    <>
      {q.busy && <Busy />}
      <Warnings items={r.warnings} />
      {st.level === 'visual' && <>
        <Block title="Señal">
          <Plot ariaLabel="f(t)" height={240} data={[{ x: r.ts, y: r.ft, name: 'f(t)', line: { color: t.c3, width: 2 } }, ...r.jumps.map((j: number) => ({ x: [j, j], y: [Math.min(...r.ft), Math.max(...r.ft)], mode: 'lines', line: { dash: 'dot', color: t.c2, width: 1 }, name: 'salto detectado', showlegend: false }))]} layout={{ xaxis: { title: 't' } }} />
        </Block>
        <Block title="Espectro">
          <label className="chk"><input type="checkbox" checked={showFFT} onChange={(e) => setShowFFT(e.target.checked)} /> superponer la aproximación por FFT</label>
          <Plot ariaLabel="F(ω)" height={330} onReady={(el) => (plotRef.current = el)} data={[
            { x: r.omegas, y: mag, name: '|F(ω)| (cuadratura)', line: { color: t.fg, width: 1.4, dash: 'dot' } },
            { x: r.omegas, y: r.Fre, name: 'Re F', line: { color: t.c1, width: 2 } },
            { x: r.omegas, y: r.Fim, name: 'Im F', line: { color: t.c2, width: 2 } },
            ...(showFFT ? [{ x: inBand.map((p: number[]) => p[0]), y: inBand.map((p: number[]) => r.fft.re[p[1]]), name: 'Re F (FFT)', mode: 'markers', marker: { size: 4, color: t.c4 } }] : []),
          ]} layout={{ xaxis: { title: 'ω' } }} />
          <Md>{`La curva punteada es $|F(\\omega)|$. Con la convención $F(\\omega)=\\int f(t)e^{-i\\omega t}\\dd t$; para pasar a la de Stein–Shakarchi u Osgood, $\\hat f(\\xi)=F(2\\pi\\xi)$.`}</Md>
        </Block>
        <Block title="Reconstrucción por la fórmula de inversión">
          <Plot ariaLabel="reconstrucción" height={240} data={[{ x: r.ts, y: r.ft, name: 'f', line: { color: t.axis, width: 3 } }, { x: r.recon.ts, y: r.recon.fr, name: '(1/2π)∫F e^{iωt}dω (|ω| ≤ Ω)', line: { color: t.c1, width: 1.6 } }]} layout={{ xaxis: { title: 't' } }} />
        </Block>
      </>}
      {st.level === 'computacional' && <>
        <Block title="Discrepancia entre los dos métodos">
          <Plot ariaLabel="error FFT" height={260} onReady={(el) => (plotRef.current = el)} data={[{
            x: inBand.map((p: number[]) => p[0]),
            y: inBand.map((p: number[]) => { const w = p[0], x = ((w + st.Omega) / (2 * st.Omega)) * (st.nOmega - 1), k = Math.min(st.nOmega - 2, Math.max(0, Math.floor(x))), u = x - k;
              return Math.hypot(r.fft.re[p[1]] - (r.Fre[k] * (1 - u) + r.Fre[k + 1] * u), r.fft.im[p[1]] - (r.Fim[k] * (1 - u) + r.Fim[k + 1] * u)); }),
            name: '|F_FFT − F_cuadratura|', mode: 'markers', marker: { color: t.c2, size: 4 },
          }]} layout={{ xaxis: { title: 'ω' }, yaxis: { type: 'log', exponentformat: 'power' } }} />
          <Md>{'Incluye el error de interpolar la cuadratura en las frecuencias de la FFT. Si la diferencia crece cerca de $\\pm\\pi/\\Delta t$, es aliasing: aumenta $N$.'}</Md>
        </Block>
        <Block title="Resultados">
          <Metrics rows={[
            { label: 'Energía en el tiempo $\\int|f|^2$', value: r.dispersions.energyT, kind: 'approx' },
            { label: 'Energía en frecuencia $\\frac1{2\\pi}\\int_{-\\Omega}^{\\Omega}|F|^2$', value: r.dispersions.energyW, kind: 'approx' },
            { label: 'Discrepancia de Plancherel (relativa)', value: Math.abs(r.dispersions.energyT - r.dispersions.energyW) / Math.max(1e-300, r.dispersions.energyT), kind: 'error', note: 'debe tender a 0 si $\\Omega\\to\\infty$ y $f\\in L^2$' },
            { label: '$\\sigma_t$', value: r.dispersions.sigmaT }, { label: '$\\sigma_\\omega$', value: r.dispersions.sigmaW },
            { label: '$\\sigma_t\\,\\sigma_\\omega$ (Heisenberg exige $\\ge 1/2$)', value: r.dispersions.product, kind: r.dispersions.product < 0.5 - 1e-6 ? 'error' : 'info', note: r.dispersions.product < 0.5 - 1e-6 ? 'menor que 1/2: el truncamiento en $\\Omega$ o en $[t_0,t_1]$ invalida la medición' : undefined },
            { label: 'Error estimado de la cuadratura', value: r.quadError, kind: 'error', note: `${r.quadEvals} evaluaciones de f · ${r.quadConverged ? 'convergió' : 'NO convergió'}` },
            { label: 'Máx. $|F_{\\rm FFT}-F_{\\rm cuad}|$ en $|\\omega|\\le\\Omega$', value: r.fftErr, kind: 'error', note: `Nyquist $\\pi/\\Delta t$ = ${coma(r.fft.nyquist.toFixed(2))}, resolución $\\Delta\\omega$ = ${coma(r.fft.dOmega.toExponential(2))}` },
            { label: 'Error de reconstrucción $\\|f-f_\\Omega\\|_\\infty$ (lejos de saltos)', value: r.recon.err.Linf, kind: 'error' },
            { label: 'Tiempos', value: `${r.timings.quad.toFixed(0)} ms cuadratura · ${coma(r.timings.fft.toFixed(1))} ms FFT`, kind: 'info' },
          ]} />
        </Block>
        <Block title="Método">
          <Md>{`**Cuadratura:** Gauss–Kronrod 7–15 adaptativa sobre $[t_0,t_1]$, separando en los saltos detectados (${r.jumps.length}). **FFT:** $F(\\omega_k)\\approx\\Delta t\\,e^{-i\\omega_k t_0}\\,\\mathrm{DFT}(f)_k$ con $N=${st.fftN}$; sus errores son aliasing, truncamiento y la regla del rectángulo. Que ambos coincidan es evidencia (no prueba) de que el resultado es correcto.`}</Md>
        </Block>
        <Actions lab="constructor-fourier" title={`F{${st.f}}`} method="GK 7–15 adaptativa + FFT"
          params={{ f: st.f, ...params, t0: st.t0, t1: st.t1, Omega: st.Omega }} plotEl={() => plotRef.current}
          metrics={{ plancherel: Math.abs(r.dispersions.energyT - r.dispersions.energyW) / r.dispersions.energyT, sigmaT: r.dispersions.sigmaT, sigmaW: r.dispersions.sigmaW, producto: r.dispersions.product, errFFT: r.fftErr, errReconst: r.recon.err.Linf }}
          csv={() => ({ columns: ['omega', 'ReF', 'ImF', 'absF'], rows: r.omegas.map((w: number, i: number) => [w, r.Fre[i], r.Fim[i], mag[i]]) })} onReset={onReset} />
      </>}
    </>
  );
}

function FourierTheory() {
  return (
    <div className="theory">
      <h2>Definición</h2>
      <Md>{'Para $f\\in L^1(\\mathbb R)$ se define $F(\\omega)=\\int_{-\\infty}^{\\infty} f(t)\\,e^{-i\\omega t}\\dd t$. La integral converge absolutamente porque $|f(t)e^{-i\\omega t}|=|f(t)|$.'}</Md>
      <h2>Teorema 1 (Riemann–Lebesgue)</h2>
      <Md>{'**Hipótesis:** $f\\in L^1(\\mathbb R)$. **Conclusión:** $F$ es continua, $|F(\\omega)|\\le\\|f\\|_1$ y $F(\\omega)\\to0$ cuando $|\\omega|\\to\\infty$.'}</Md>
      <details><summary>Demostración</summary><div>
        <Md>{'La cota es inmediata. Continuidad: $|F(\\omega+h)-F(\\omega)|\\le\\int|f(t)|\\,|e^{-iht}-1|\\dd t$; el integrando está dominado por $2|f|\\in L^1$ y tiende a $0$ puntualmente, así que por convergencia dominada la integral tiende a $0$. Límite en el infinito: para $f=\\mathbf 1_{[a,b]}$, $|F(\\omega)|=|e^{-i\\omega a}-e^{-i\\omega b}|/|\\omega|\\le 2/|\\omega|$; por linealidad vale para funciones escalonadas, que son densas en $L^1$; si $\\|f-\\varphi\\|_1<\\varepsilon$ entonces $|F(\\omega)|\\le\\varepsilon+|\\Phi(\\omega)|<2\\varepsilon$ para $|\\omega|$ grande. ∎'}</Md>
      </div></details>
      <h2>Teorema 2 (inversión)</h2>
      <Md>{'**Hipótesis:** $f\\in L^1$ y $F\\in L^1$. **Conclusión:** $f(t)=\\frac{1}{2\\pi}\\int F(\\omega)e^{i\\omega t}\\dd\\omega$ en casi todo punto, y en todo punto donde $f$ es continua.'}</Md>
      <Md>{'**Contraejemplo de hipótesis:** el pulso $\\mathrm{rect}$ está en $L^1$ pero $F(\\omega)=2\\sin\\omega/\\omega\\notin L^1$. La integral de inversión no converge absolutamente; su límite simétrico $\\lim_{\\Omega\\to\\infty}\\frac1{2\\pi}\\int_{-\\Omega}^{\\Omega}$ existe y en el salto vale el **promedio** $1/2$. En el laboratorio, la reconstrucción del pulso muestra oscilaciones de Gibbs cerca del salto que no desaparecen al aumentar $\\Omega$.'}</Md>
      <h2>Teorema 3 (Plancherel)</h2>
      <Md>{'**Hipótesis:** $f\\in L^1\\cap L^2$. **Conclusión:** $\\int|f|^2=\\frac{1}{2\\pi}\\int|F|^2$. La aplicación $f\\mapsto F/\\sqrt{2\\pi}$ se extiende de manera única a una isometría sobreyectiva de $L^2$ en $L^2$ (definida como límite en $L^2$, no por la integral).'}</Md>
      <h2>Teorema 4 (desigualdad de Heisenberg)</h2>
      <Md>{'**Hipótesis:** $f$ en la clase de Schwartz $\\mathcal S(\\mathbb R)$ (basta $f$, $tf$, $f\'\\in L^2$), $\\|f\\|_2=1$. Con $\\sigma_t^2=\\int t^2|f|^2$ y $\\sigma_\\omega^2=\\frac1{2\\pi}\\int\\omega^2|F|^2$ (centradas en 0): $\\sigma_t\\sigma_\\omega\\ge\\tfrac12$, con igualdad si y sólo si $f(t)=Ce^{-at^2}$, $a>0$.'}</Md>
      <details><summary>Demostración</summary><div>
        <Md>{'Integrando por partes (el término de borde se anula porque $f\\in\\mathcal S$): $1=\\int|f|^2=-\\int t\\,\\frac{\\dd}{\\dd t}|f|^2\\dd t=-2\\,\\mathrm{Re}\\int t\\,f\\,\\overline{f\'}\\dd t$. Por Cauchy–Schwarz, $1\\le 2\\left(\\int t^2|f|^2\\right)^{1/2}\\left(\\int|f\'|^2\\right)^{1/2}$. Por Plancherel y $\\widehat{f\'}=i\\omega F$, $\\int|f\'|^2=\\frac1{2\\pi}\\int\\omega^2|F|^2=\\sigma_\\omega^2$. Luego $1\\le2\\sigma_t\\sigma_\\omega$. La igualdad en Cauchy–Schwarz exige $f\'=-2atf$ con $a>0$ real, cuya solución es la gaussiana. ∎'}</Md>
      </div></details>
      <Md>{'**Experimento sugerido:** con la gaussiana el producto medido es $1/2$ hasta ~$10^{-8}$. Con el pulso rectangular $\\sigma_\\omega=\\infty$ (porque $\\omega^2|F|^2\\sim4\\sin^2\\omega$ no es integrable): el valor medido crece con $\\Omega$ sin estabilizarse. La medición numérica sólo **sugiere**; la demostración es la de arriba.'}</Md>
      <h2>Lo que calcula el laboratorio y sus límites</h2>
      <Md>{'Se integra en $[t_0,t_1]$: si $f$ no es despreciable fuera, se obtiene la transformada de $f\\cdot\\mathbf 1_{[t_0,t_1]}$ (el laboratorio lo advierte). Las normas en frecuencia se truncan a $|\\omega|\\le\\Omega$. La FFT añade aliasing si $|F|$ no es pequeña más allá de $\\pi/\\Delta t$.'}</Md>
      <h2>Bibliografía</h2>
      <Refs items={[REF.SS_5_1, REF.SS_5_4, REF.APO_11, REF.OSG_2_3, REF.OW_4, REF.MH_10]} />
    </div>
  );
}

// =============================================================== Serie de Fourier
function SeriesView({ st, params, onReset }: { st: typeof DEF; params: Record<string, number>; onReset: () => void }) {
  const Ns = useMemo(() => { const a: number[] = []; for (let n = 4; n <= Math.max(256, st.N); n *= 2) a.push(n); return a; }, [st.N]);
  const q = useCompute(() => compute('fourierSeriesJob', { f: st.f, params, L: st.L, N: st.N, Ns }), [st.f, JSON.stringify(params), st.L, st.N]);
  const plotRef = useRef<HTMLElement | null>(null);
  const r: any = q.data; const t = theme();
  if (st.level === 'teorico') return <SeriesTheory />;
  if (q.error) return <Failure message={q.error} />;
  if (!r) return <Busy />;
  const n = r.mags.map((_: number, i: number) => i);
  return (
    <>
      {q.busy && <Busy />}
      <Warnings items={r.warnings} />
      {st.level === 'visual' && <>
        <Block title={`Suma parcial S_${st.N} y media de Fejér σ_${st.N}`}>
          <Plot ariaLabel="serie" height={330} onReady={(el) => (plotRef.current = el)} data={[
            { x: r.xs, y: r.fx, name: 'f', line: { color: t.axis, width: 3 } },
            { x: r.xs, y: r.SN, name: `S_${st.N}`, line: { color: t.c1, width: 1.8 } },
            { x: r.xs, y: r.FN, name: `σ_${st.N} (Fejér)`, line: { color: t.c2, width: 1.8, dash: 'dash' } },
          ]} layout={{ xaxis: { title: 't' } }} />
        </Block>
        <Block title="Coeficientes: |c_n| en escala logarítmica">
          <Plot ariaLabel="coeficientes" height={260} data={[
            { x: n.slice(1), y: r.mags.slice(1), mode: 'markers', name: '|c_n|', marker: { color: t.c4, size: 5 } },
            ...(Number.isFinite(r.decay.p) ? [{ x: n.slice(1), y: n.slice(1).map((k: number) => r.decay.C * k ** -r.decay.p), name: `ajuste C·n^(−${coma(r.decay.p.toFixed(2))})`, line: { color: t.c2, dash: 'dot' } }] : []),
          ]} layout={{ xaxis: { title: 'n', type: 'log' }, yaxis: { type: 'log', exponentformat: 'power' } }} />
          <Md>{`Decaimiento medido: $|c_n|\\approx C\\,n^{-${Number.isFinite(r.decay.p) ? r.decay.p.toFixed(2) : '?'}}$. Un salto da exponente 1; una esquina, 2; cada derivada continua adicional suma 1; una función analítica decae exponencialmente (la recta se curva hacia abajo).`}</Md>
        </Block>
      </>}
      {st.level === 'computacional' && <>
        <Block title="Convergencia: normas del error contra N">
          <Plot ariaLabel="convergencia" height={330} onReady={(el) => (plotRef.current = el)} data={[
            { x: r.rows.map((q: any) => q.N), y: r.rows.map((q: any) => q.L2S), name: '‖f − S_N‖₂', mode: 'lines+markers', line: { color: t.c1 } },
            { x: r.rows.map((q: any) => q.N), y: r.rows.map((q: any) => q.LinfS), name: '‖f − S_N‖∞', mode: 'lines+markers', line: { color: t.c2 } },
            { x: r.rows.map((q: any) => q.N), y: r.rows.map((q: any) => q.LinfAwayS), name: '‖f − S_N‖∞ lejos de saltos', mode: 'lines+markers', line: { color: t.c3, dash: 'dot' } },
            { x: r.rows.map((q: any) => q.N), y: r.rows.map((q: any) => q.L2F), name: '‖f − σ_N‖₂ (Fejér)', mode: 'lines+markers', line: { color: t.c4, dash: 'dash' } },
          ]} layout={{ xaxis: { title: 'N', type: 'log' }, yaxis: { type: 'log', exponentformat: 'power' } }} />
          <Metrics rows={[
            { label: 'Orden en $L^2$: $\\|f-S_N\\|_2\\sim N^{-p}$', value: r.orders.L2S },
            { label: 'Orden en $L^\\infty$', value: r.orders.LinfS, note: Math.abs(r.orders.LinfS) < 0.1 ? '≈ 0: **no hay convergencia uniforme**' : undefined },
            { label: 'Orden en $L^\\infty$ lejos de saltos', value: r.orders.LinfAwayS },
            { label: 'Orden de Fejér en $L^2$', value: r.orders.L2F, note: 'Fejér converge más lento en $L^2$ pero sin sobreimpulso' },
            ...r.gibbs.map((g: any) => ({ label: `Sobreimpulso de Gibbs en $t=${g.x0.toFixed(4)}$`, value: g.overshoot, kind: 'approx' as const, note: 'límite teórico $\\frac1\\pi\\mathrm{Si}(\\pi)-\\frac12\\approx0.08949$ del salto' })),
            { label: 'Energía $\\frac1{2L}\\int_{-L}^{L}|f|^2$', value: r.energy },
            { label: `Parseval: $\\sum_{|n|\\le${st.N}}|c_n|^2$`, value: r.parseval[st.N], note: `falta ${coma((r.energy - r.parseval[st.N]).toExponential(2))} (desigualdad de Bessel: nunca negativo salvo redondeo)` },
            { label: 'Error estimado en los coeficientes', value: r.coefError, kind: 'error' },
          ]} />
        </Block>
        <Block title="Desigualdad de Bessel e identidad de Parseval">
          <Plot ariaLabel="parseval" height={240} data={[
            { x: r.parseval.map((_: number, i: number) => i), y: r.parseval, name: 'Σ_{|n|≤N}|c_n|²', line: { color: t.c1 } },
            { x: [0, r.parseval.length - 1], y: [r.energy, r.energy], name: '(1/2L)∫|f|²', line: { color: t.c2, dash: 'dash' } },
          ]} layout={{ xaxis: { title: 'N' } }} />
        </Block>
        <Actions lab="constructor-serie" title={`Serie de ${st.f}`} method="c_n por GK adaptativa; normas por trapecio en 1601 puntos"
          params={{ f: st.f, ...params, L: st.L, N: st.N }} plotEl={() => plotRef.current}
          metrics={{ ordenL2: r.orders.L2S, ordenLinf: r.orders.LinfS, decaimiento: r.decay.p, gibbs: r.gibbs[0]?.overshoot ?? null }}
          csv={() => ({ columns: ['N', 'L2_SN', 'Linf_SN', 'Linf_lejos', 'L2_Fejer', 'Linf_Fejer'], rows: r.rows.map((q: any) => [q.N, q.L2S, q.LinfS, q.LinfAwayS, q.L2F, q.LinfF]) })} onReset={onReset} />
      </>}
    </>
  );
}

function SeriesTheory() {
  return (
    <div className="theory">
      <h2>Definiciones</h2>
      <Md>{'Para $f\\in L^1(-L,L)$: $c_n=\\frac{1}{2L}\\int_{-L}^{L}f(t)e^{-in\\pi t/L}\\dd t$, $S_N f(t)=\\sum_{|n|\\le N}c_ne^{in\\pi t/L}$ y $\\sigma_Nf=\\frac{1}{N+1}\\sum_{k=0}^{N}S_kf$ (medias de Cesàro o de Fejér).'}</Md>
      <h2>Teorema 1 (Bessel y Parseval)</h2>
      <Md>{'**Hipótesis:** $f\\in L^2(-L,L)$. **Conclusión:** $\\sum_n|c_n|^2\\le\\frac{1}{2L}\\int|f|^2$ (Bessel), y de hecho hay igualdad (Parseval), equivalente a $\\|f-S_Nf\\|_2\\to0$. La igualdad es la **completitud** del sistema $\\{e^{in\\pi t/L}\\}$.'}</Md>
      <h2>Teorema 2 (Dirichlet)</h2>
      <Md>{'**Hipótesis:** $f$ $2L$-periódica y $C^1$ a trozos. **Conclusión:** $S_Nf(t)\\to\\frac{f(t^+)+f(t^-)}{2}$ para todo $t$. **Atención:** la extensión periódica de $f$ puede tener un salto en $\\pm L$ aunque $f$ sea continua en $(-L,L)$ (por ejemplo $f(t)=t$); el laboratorio lo detecta.'}</Md>
      <h2>Teorema 3 (convergencia absoluta y uniforme)</h2>
      <Md>{'**Hipótesis:** $f$ continua, $2L$-periódica y $C^1$ a trozos. **Conclusión:** $\\sum|c_n|<\\infty$ y $S_Nf\\to f$ uniformemente.'}</Md>
      <details><summary>Demostración</summary><div>
        <Md>{'Integrando por partes (sin término de borde gracias a la continuidad y la periodicidad), los coeficientes de $f\'$ son $d_n=\\frac{in\\pi}{L}c_n$. Por Bessel aplicado a $f\'\\in L^2$, $\\sum|d_n|^2<\\infty$. Por Cauchy–Schwarz, $\\sum_{n\\ne0}|c_n|=\\frac{L}{\\pi}\\sum\\frac{|d_n|}{|n|}\\le\\frac L\\pi\\left(\\sum|d_n|^2\\right)^{1/2}\\left(\\sum\\frac1{n^2}\\right)^{1/2}<\\infty$. Por el criterio M de Weierstrass, $S_Nf$ converge uniformemente; su límite es continuo y tiene los mismos coeficientes que $f$, así que es $f$ (unicidad, consecuencia de Fejér). ∎'}</Md>
      </div></details>
      <Md>{'**Contraejemplo de hipótesis:** si $f$ tiene un salto, cada $S_Nf$ es continua y un límite uniforme de continuas sería continuo: la convergencia **no puede** ser uniforme. El laboratorio lo muestra con un orden $\\approx0$ en $L^\\infty$ y el sobreimpulso de Gibbs $\\approx0.0895$ del salto.'}</Md>
      <h2>Teorema 4 (Fejér)</h2>
      <Md>{'**Hipótesis:** $f$ continua y $2L$-periódica. **Conclusión:** $\\sigma_Nf\\to f$ uniformemente. La razón es que el núcleo de Fejér es positivo y de integral 1 (un "buen núcleo"), mientras que el de Dirichlet toma valores negativos y su norma $L^1$ crece como $\\log N$. Por eso, para $f$ acotada, $\\sigma_Nf$ nunca se sale del rango de $f$.'}</Md>
      <h2>Proposición (suavidad y decaimiento)</h2>
      <Md>{'Si $f$ es periódica, $C^{k-1}$ y $f^{(k)}$ es integrable, entonces $c_n=O(|n|^{-k})$: se integra por partes $k$ veces. El ajuste de $|c_n|$ en escala log-log del laboratorio estima ese exponente; es una **estimación numérica**, no una prueba de regularidad.'}</Md>
      <Md>{'**Un hecho que ningún experimento puede mostrar:** existe una función continua cuya serie de Fourier diverge en un punto (du Bois-Reymond, 1876). La continuidad sola no basta para la convergencia puntual.'}</Md>
      <h2>Bibliografía</h2>
      <Refs items={[REF.SS_2, REF.SS_3, REF.APO_11, REF.MH_10, REF.MH_5, REF.OSG_1, REF.STR_5, REF.BD_10, REF.LAY_6]} />
    </div>
  );
}

// =============================================================== Laplace
function LaplaceView({ st, params, onReset }: { st: typeof DEF; params: Record<string, number>; onReset: () => void }) {
  const q = useCompute(() => compute('laplaceJob', { f: st.f, params, sMax: st.sMax, tMax: st.tMax, checkInverse: true }, 90000), [st.f, JSON.stringify(params), st.sMax, st.tMax]);
  const plotRef = useRef<HTMLElement | null>(null);
  const r: any = q.data; const t = theme();
  if (st.level === 'teorico') return <LaplaceTheory />;
  if (q.error) return <Failure message={q.error} />;
  if (!r) return <Busy label="Calculando la transformada (simbólica y numérica)…" />;
  const planoHref = r.sym.ok ? `#/plano?F=${encodeURIComponent(r.sym.text.replace(/heaviside/g, 'u'))}` : null;
  return (
    <>
      {q.busy && <Busy />}
      <Warnings items={r.warnings} />
      <Block title="Transformada">
        {r.sym.ok ? <div className="result-tex"><Tex display tex={`F(s) = ${r.symTex || r.sym.text}`} /><span className="tag exact">forma cerrada (Nerdamer)</span></div>
          : <div className="note-box"><b>Sin forma cerrada.</b> {r.sym.reason} Se muestra sólo el cálculo numérico.</div>}
        <Md>{r.superExp ? '**Abscisa de convergencia:** no existe (crecimiento superexponencial).' : `**Abscisa de convergencia estimada:** $\\sigma_c\\approx${r.sigma === -Infinity ? '-\\infty' : r.sigma.toFixed(3)}$ (pendiente de la envolvente de $\\log|f|$). $F(s)$ existe para $\\mathrm{Re}\\,s>\\sigma_c$.`}</Md>
        {planoHref && <p><a href={planoHref}>Ver $F(s)$ en el plano complejo →</a></p>}
      </Block>
      {st.level === 'visual' && !r.superExp && <Block title="F(s) sobre el eje real">
        <Plot ariaLabel="F(s)" height={300} onReady={(el) => (plotRef.current = el)} data={[
          { x: r.ss, y: r.Fnum, name: 'numérica (GK)', mode: 'markers', marker: { color: t.c1, size: 6 } },
          ...(r.FsymVals ? [{ x: r.ss, y: r.FsymVals, name: 'simbólica', line: { color: t.c2, width: 2 } }] : []),
        ]} layout={{ xaxis: { title: 's (real)' } }} />
      </Block>}
      <Block title="¿Converge la integral? Integrales truncadas">
        <Plot ariaLabel="truncadas" height={260} data={[
          { x: r.truncated.Ts, y: r.truncated.below, name: `σ = ${coma(r.truncated.sBelow.toFixed(2))} (debajo de σ_c)`, line: { color: t.c2 } },
          { x: r.truncated.Ts, y: r.truncated.above, name: `σ = ${coma(r.truncated.sAbove.toFixed(2))} (encima)`, line: { color: t.c1 } },
        ]} layout={{ xaxis: { title: 'T' }, yaxis: { title: '∫₀ᵀ f e^{−σt} dt' } }} />
        <Md>{'Encima de la abscisa la integral truncada se estabiliza (converge); debajo, crece o oscila sin límite.'}</Md>
      </Block>
      {st.level === 'computacional' && <>
        {r.roundTrip && <Block title="Ida y vuelta: L⁻¹(L f) = f">
          <Plot ariaLabel="ida y vuelta" height={260} data={[
            { x: r.ts, y: r.ft, name: 'f', line: { color: t.axis, width: 3 } },
            { x: r.roundTrip.ts, y: r.roundTrip.finv, name: `inversa (${r.roundTrip.method})`, mode: 'markers', marker: { color: t.c1, size: 5 } },
          ]} layout={{ xaxis: { title: 't' } }} />
          <Md>{`Fuente: ${r.roundTrip.source}.`}</Md>
        </Block>}
        <Block title="Resultados">
          <Metrics rows={[
            { label: 'Máx. diferencia relativa simbólica vs. numérica', value: r.symVsNum, kind: 'error', note: r.symVsNum === null ? 'sin forma cerrada para comparar' : 'dos métodos independientes' },
            { label: 'Máx. error estimado de la cuadratura', value: r.numErr.length ? Math.max(...r.numErr) : null, kind: 'error' },
            { label: 'Error de ida y vuelta $\\|L^{-1}Lf-f\\|_\\infty$', value: r.roundTrip?.maxErr ?? null, kind: 'error' },
            { label: 'Tiempo total', value: `${(r.ms ?? 0).toFixed(0)} ms`, kind: 'info' },
          ]} />
        </Block>
        <Actions lab="constructor-laplace" title={`L{${st.f}}`} method="Nerdamer (simbólico) + GK semiinfinita + residuos/Talbot"
          params={{ f: st.f, ...params }} plotEl={() => plotRef.current}
          metrics={{ sigma_c: r.sigma, simbolica: r.sym.ok ? r.sym.text : null, errSimVsNum: r.symVsNum, errIdaVuelta: r.roundTrip?.maxErr ?? null }}
          csv={() => ({ columns: ['s', 'F_numerica', 'F_simbolica', 'error_estimado'], rows: r.ss.map((s: number, i: number) => [s, r.Fnum[i], r.FsymVals ? r.FsymVals[i] : NaN, r.numErr[i]]) })} onReset={onReset} />
      </>}
    </>
  );
}

function LaplaceTheory() {
  return (
    <div className="theory">
      <h2>Definición</h2>
      <Md>{'$F(s)=\\int_0^\\infty f(t)e^{-st}\\dd t=\\lim_{T\\to\\infty}\\int_0^Tf(t)e^{-st}\\dd t$, para los $s\\in\\mathbb C$ donde el límite existe.'}</Md>
      <h2>Teorema 1 (existencia)</h2>
      <Md>{'**Hipótesis:** (i) $f$ es continua a trozos en cada $[0,T]$; (ii) $f$ es de orden exponencial: existen $M,\\alpha,T_0$ con $|f(t)|\\le Me^{\\alpha t}$ para $t\\ge T_0$. **Conclusión:** $F(s)$ converge absolutamente para $\\mathrm{Re}\\,s>\\alpha$, es analítica allí y $F(s)\\to0$ cuando $\\mathrm{Re}\\,s\\to\\infty$.'}</Md>
      <details><summary>Demostración</summary><div>
        <Md>{'Si $\\sigma=\\mathrm{Re}\\,s>\\alpha$: $\\int_{T_0}^\\infty|f e^{-st}|\\le M\\int_{T_0}^\\infty e^{-(\\sigma-\\alpha)t}\\dd t<\\infty$, y en $[0,T_0]$ la integral es finita por (i). En cada semiplano $\\mathrm{Re}\\,s\\ge\\sigma_0>\\alpha$ la convergencia es uniforme (cota independiente de $s$), así que $F$ es límite uniforme de las funciones enteras $F_T(s)=\\int_0^Tfe^{-st}$ y por el teorema de Weierstrass es analítica. Finalmente $|F(s)|\\le\\int_0^{T_0}|f|e^{-\\sigma t}+\\frac{M}{\\sigma-\\alpha}\\to0$. ∎'}</Md>
      </div></details>
      <Md>{'Las hipótesis son **suficientes, no necesarias**: $t^{-1/2}$ no es continua a trozos en $0$ (no está acotada) y aun así $\\mathcal L\\{t^{-1/2}\\}=\\sqrt{\\pi/s}$ existe. En cambio, $1/t$ no es integrable cerca de $0$ y su transformada no existe para ningún $s$.'}</Md>
      <h2>Contraejemplo: <Tex tex="e^{t^2}" /></h2>
      <Md>{'Para todo $s$ real, $e^{t^2-st}\\to\\infty$, así que la integral diverge. $e^{t^2}$ no es de orden exponencial porque $e^{t^2}/e^{\\alpha t}=e^{t(t-\\alpha)}\\to\\infty$ para todo $\\alpha$. En el laboratorio, la pendiente de $\\log|f|$ sigue creciendo y las integrales truncadas no se estabilizan.'}</Md>
      <h2>Abscisa de convergencia</h2>
      <Md>{'El conjunto donde la integral converge es un semiplano $\\mathrm{Re}\\,s>\\sigma_c$ (posiblemente sin borde, o todo $\\mathbb C$). **Numéricamente no se puede determinar $\\sigma_c$**: el laboratorio lo estima ajustando la envolvente de $\\log|f|$ en un intervalo finito, lo cual puede fallar si el crecimiento cambia después.'}</Md>
      <h2>Unicidad e inversión</h2>
      <Md>{'**Teorema (Lerch):** si $f,g$ son continuas a trozos, de orden exponencial y $F=G$ en un semiplano, entonces $f=g$ salvo en sus discontinuidades. **Fórmula de Bromwich:** $f(t)=\\frac{1}{2\\pi i}\\int_{\\gamma-i\\infty}^{\\gamma+i\\infty}F(s)e^{st}\\dd s$ con $\\gamma>\\sigma_c$, en los puntos de continuidad (con regularidad adicional). Si $F$ es racional estrictamente propia, cerrando el contorno a la izquierda (lema de Jordan), $f(t)=\\sum\\mathrm{Res}(F(s)e^{st},p_k)$.'}</Md>
      <h2>Bibliografía</h2>
      <Refs items={[REF.SCH_1, REF.SCH_2, REF.SCH_4, REF.BD_6, REF.APO_16, REF.BC_6, REF.OW_9]} />
    </div>
  );
}
