/**
 * Batería de validación del motor. La misma lista la ejecutan Vitest (npm test) y la
 * página "Pruebas" del laboratorio, para que cualquiera pueda comprobar en su navegador
 * que los algoritmos dan lo que deben.
 * Cada prueba compara contra un valor exacto (fórmula cerrada) con una tolerancia
 * justificada por el método.
 */
import { compileReal, compileComplex, referenceEval, ExprError } from '../core/expr';
import { gamma, erf, erfc, besselJ } from '../core/special';
import { fft, dft } from '../numeric/fft';
import { integrate, integrateToInfinity, quad, trapezoid, simpson, gaussLegendre } from '../numeric/quad';
import { convergenceOrder, linspace } from '../numeric/norms';
import { rk4, dopri5 } from '../numeric/ode';
import { polyRoots, clusterRoots, brent } from '../numeric/roots';
import { seriesCoefficients, gibbsOvershoot, ctftQuad, ctftFFT, dispersions, partialSum } from '../transforms/fourier';
import { laplaceAt, talbot, stehfest, bromwichFourier, polesOf, inverseByResidues, growthRate } from '../transforms/laplace';
import type { Cx } from '../core/complex';
import { windowMetrics, amplitudeSpectrum, findPeaks, parsevalCheck, synth, matchTruth, aliasOf } from '../transforms/spectral';
import { convDirect, convFFT, convCircular, convContinuous } from '../transforms/convolution';
import { uncertainty } from '../transforms/uncertainty';
import { parseSignalCSV } from '../core/csv';
import { heatSolve, heatExactFactory, waveSolve, waveExactFactory, waveDispersion, laplaceSolve, laplaceExactFactory } from '../transforms/pde';
import { coma } from '../core/formato';

export interface TestOutcome { value: number; expected: number; error: number; tol: number; pass: boolean; detail?: string }
export interface TestCase { id: string; group: string; name: string; method: string; run: () => TestOutcome; symbolic?: boolean }

const res = (value: number, expected: number, tol: number, detail?: string, relative = false): TestOutcome => {
  const error = relative ? Math.abs(value - expected) / Math.max(1e-300, Math.abs(expected)) : Math.abs(value - expected);
  return { value, expected, error, tol, pass: Number.isFinite(error) && error <= tol, detail };
};
const maxErr = (a: ArrayLike<number>, b: ArrayLike<number>) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 - 0.5; }; }

export const SUITE: TestCase[] = [
  // ---------- Expresiones ----------
  { id: 'expr-1', group: 'Expresiones', name: 'El compilador coincide con math.js', method: 'Comparación en 200 puntos al azar',
    run: () => {
      const src = 'exp(-t)*sin(3*t) + t^2/(1+t^2) - sqrt(abs(t))*cos(t) + u(t-1)*tri(t/3)', c = compileReal(src), r = rng(1);
      let m = 0;
      for (let i = 0; i < 200; i++) { const t = 10 * r(); m = Math.max(m, Math.abs(c.f(t) - referenceEval(src, { t }))); }
      return res(m, 0, 1e-12);
    } },
  { id: 'expr-2', group: 'Expresiones', name: 'Un símbolo desconocido produce un error explícito', method: 'Compilar «foo(t)»',
    run: () => { try { compileReal('foo(t)'); return res(1, 0, 0, 'No lanzó error'); } catch (e) { return res(e instanceof ExprError ? 0 : 1, 0, 0); } } },
  { id: 'expr-3', group: 'Expresiones', name: 'Evaluación compleja: e^{iπ} = −1', method: 'compileComplex',
    run: () => { const c = compileComplex('exp(i*s)'); const v = c.f([Math.PI, 0]); return res(Math.hypot(v[0] + 1, v[1]), 0, 1e-15); } },

  // ---------- Funciones especiales ----------
  { id: 'sp-1', group: 'Funciones especiales', name: 'Γ(1/2) = √π', method: 'Lanczos', run: () => res(gamma(0.5), Math.sqrt(Math.PI), 1e-14, undefined, true) },
  { id: 'sp-2', group: 'Funciones especiales', name: 'Γ(6) = 120', method: 'Lanczos', run: () => res(gamma(6), 120, 1e-13, undefined, true) },
  { id: 'sp-3', group: 'Funciones especiales', name: 'erf(1) = 0,8427007929497149', method: 'Serie de Taylor', run: () => res(erf(1), 0.8427007929497149, 1e-14) },
  { id: 'sp-4', group: 'Funciones especiales', name: 'erfc(3) = 2,209049699858544e−5', method: 'Fracción continua', run: () => res(erfc(3), 2.209049699858544e-5, 1e-12, undefined, true) },
  { id: 'sp-5', group: 'Funciones especiales', name: 'J₀(2,404825557695773) = 0 (primer cero)', method: 'Integral de Bessel + trapecio', run: () => res(besselJ(0, 2.404825557695773), 0, 1e-14) },

  // ---------- FFT ----------
  { id: 'fft-1', group: 'FFT', name: 'FFT = DFT directa (N = 256)', method: 'Radix-2',
    run: () => { const r = rng(2), n = 256, re = Float64Array.from({ length: n }, r), im = Float64Array.from({ length: n }, r); const d = dft(re, im); fft(re, im); return res(Math.max(maxErr(re, d.re), maxErr(im, d.im)), 0, 1e-11); } },
  { id: 'fft-2', group: 'FFT', name: 'FFT = DFT directa (N = 100, no potencia de 2)', method: 'Bluestein',
    run: () => { const r = rng(3), n = 100, re = Float64Array.from({ length: n }, r), im = Float64Array.from({ length: n }, r); const d = dft(re, im); fft(re, im); return res(Math.max(maxErr(re, d.re), maxErr(im, d.im)), 0, 1e-11); } },
  { id: 'fft-3', group: 'FFT', name: 'IFFT(FFT(x)) = x (N = 1000)', method: 'Bluestein ida y vuelta',
    run: () => { const r = rng(4), n = 1000, x = Float64Array.from({ length: n }, r), re = x.slice(), im = new Float64Array(n); fft(re, im); fft(re, im, true); return res(maxErr(re, x), 0, 1e-12); } },
  { id: 'fft-4', group: 'FFT', name: 'Parseval discreto: Σ|x|² = (1/N)Σ|X|²', method: 'Radix-2',
    run: () => { const r = rng(5), n = 512, re = Float64Array.from({ length: n }, r), im = new Float64Array(n); const e1 = re.reduce((s, v) => s + v * v, 0); fft(re, im); let e2 = 0; for (let k = 0; k < n; k++) e2 += re[k] ** 2 + im[k] ** 2; return res(e2 / n, e1, 1e-12, undefined, true); } },

  // ---------- Cuadratura ----------
  { id: 'q-1', group: 'Cuadratura', name: '∫₀¹ eˣ dx = e − 1', method: 'Gauss–Kronrod adaptativa', run: () => res(quad(Math.exp, 0, 1).value, Math.E - 1, 1e-14) },
  { id: 'q-2', group: 'Cuadratura', name: '∫₀^∞ e^{−t²} dt = √π/2', method: 'GK con t = x/(1−x)',
    run: () => res(integrateToInfinity((t) => [Math.exp(-t * t)], 0).value[0], Math.sqrt(Math.PI) / 2, 1e-11) },
  { id: 'q-3', group: 'Cuadratura', name: '∫₀^1 √x dx = 2/3 (derivada no acotada en 0)', method: 'GK adaptativa',
    run: () => res(quad(Math.sqrt, 0, 1).value, 2 / 3, 1e-11) },
  { id: 'q-4', group: 'Cuadratura', name: 'Gauss–Legendre de 5 puntos integra x⁹ exactamente', method: 'Exactitud de grado 2n−1',
    run: () => res(gaussLegendre((x) => x ** 9 + x ** 8, -1, 1, 5), 2 / 9, 1e-14) },
  { id: 'q-5', group: 'Cuadratura', name: 'Orden empírico del trapecio ≈ 2', method: 'Ajuste log-log, f = eˣ',
    run: () => { const Ns = [8, 16, 32, 64, 128]; const e = Ns.map((n) => Math.abs(trapezoid(Math.exp, 0, 1, n) - (Math.E - 1))); return res(convergenceOrder(Ns, e).p, 2, 0.05); } },
  { id: 'q-6', group: 'Cuadratura', name: 'Orden empírico de Simpson ≈ 4', method: 'Ajuste log-log, f = eˣ',
    run: () => { const Ns = [8, 16, 32, 64]; const e = Ns.map((n) => Math.abs(simpson(Math.exp, 0, 1, n) - (Math.E - 1))); return res(convergenceOrder(Ns, e).p, 4, 0.1); } },

  // ---------- Series de Fourier ----------
  { id: 'fs-1', group: 'Series de Fourier', name: 'Onda cuadrada: b₁ = 4/π', method: 'c_n por GK, separando en el salto',
    run: () => { const c = seriesCoefficients((t) => Math.sign(t), Math.PI, 3, [0]); return res(-2 * c.cIm[1], 4 / Math.PI, 1e-12); } },
  { id: 'fs-2', group: 'Series de Fourier', name: 'Onda cuadrada: b₂ = 0', method: 'c_n por GK',
    run: () => { const c = seriesCoefficients((t) => Math.sign(t), Math.PI, 3, [0]); return res(-2 * c.cIm[2], 0, 1e-12); } },
  { id: 'fs-3', group: 'Series de Fourier', name: 'Gibbs: sobreimpulso de S₄₀₀ ≈ 0,0895 del salto', method: 'Máximo de S_N junto al salto',
    run: () => { const f = (t: number) => Math.sign(t); const c = seriesCoefficients(f, Math.PI, 400, [0]); return res(gibbsOvershoot(f, c, 0, 400), 0.08948987223608362, 2e-4); } },
  { id: 'fs-4', group: 'Series de Fourier', name: 'Parseval: Σ|c_n|² → (1/2L)∫|f|² para f = t', method: 'Cola analítica añadida',
    run: () => { const L = Math.PI, N = 200, c = seriesCoefficients((t) => t, L, N); let s = c.cRe[0] ** 2; for (let n = 1; n <= N; n++) s += 2 * (c.cRe[n] ** 2 + c.cIm[n] ** 2);
      // cola exacta Σ_{n>N} 2/n² por Euler–Maclaurin (error ≈ 1/(42N⁷))
      const tail = 2 * (1 / N - 1 / (2 * N * N) + 1 / (6 * N ** 3) - 1 / (30 * N ** 5)); return res(s + tail, (L * L) / 3, 1e-9); } },
  { id: 'fs-5', group: 'Series de Fourier', name: 'Fejér no sobrepasa: max σ_N(sgn) ≤ 1', method: 'Medias de Cesàro',
    run: () => { const c = seriesCoefficients((t) => Math.sign(t), Math.PI, 100, [0]); let m = -Infinity; for (const t of linspace(-Math.PI, Math.PI, 4001)) m = Math.max(m, partialSum(c, t, 100, true)); return res(Math.max(0, m - 1), 0, 1e-12, `max σ₁₀₀ = ${coma(m.toFixed(6))}`); } },

  // ---------- Transformada de Fourier ----------
  { id: 'ft-1', group: 'Transformada de Fourier', name: 'F{e^{−t²/2}}(ω) = √(2π) e^{−ω²/2}', method: 'GK en [−12, 12]',
    run: () => { const om = linspace(-6, 6, 25); const F = ctftQuad((t) => Math.exp(-t * t / 2), -12, 12, om); return res(maxErr(F.re, om.map((w) => Math.sqrt(2 * Math.PI) * Math.exp(-w * w / 2))), 0, 1e-9); } },
  { id: 'ft-2', group: 'Transformada de Fourier', name: 'F{rect}(ω) = 2 sen(ω)/ω (|t| < 1)', method: 'GK separando en ±1',
    run: () => { const om = linspace(0.1, 20, 30); const F = ctftQuad((t) => (Math.abs(t) < 1 ? 1 : 0), -2, 2, om, [-1, 1]); return res(maxErr(F.re, om.map((w) => 2 * Math.sin(w) / w)), 0, 1e-10); } },
  { id: 'ft-3', group: 'Transformada de Fourier', name: 'F{e^{−t}u(t)}: parte imaginaria −ω/(1+ω²)', method: 'GK en [0, 60]',
    run: () => { const om = linspace(-5, 5, 21); const F = ctftQuad((t) => (t >= 0 ? Math.exp(-t) : 0), 0, 60, om); return res(maxErr(F.im, om.map((w) => -w / (1 + w * w))), 0, 1e-9); } },
  { id: 'ft-4', group: 'Transformada de Fourier', name: 'FFT aproxima la transformada de la gaussiana', method: 'N = 1024 en [−20, 20)',
    run: () => { const F = ctftFFT((t) => Math.exp(-t * t / 2), -20, 20, 1024); const k = F.omega.map((w, i) => [w, i]).filter((p) => Math.abs(p[0]) < 5); return res(Math.max(...k.map(([w, i]) => Math.abs(F.re[i] - Math.sqrt(2 * Math.PI) * Math.exp(-w * w / 2)))), 0, 1e-9); } },
  { id: 'ft-5', group: 'Transformada de Fourier', name: 'Desplazamiento: F{f(t−2)} = e^{−2iω}F{f}', method: 'GK, gaussiana',
    run: () => { const om = linspace(-4, 4, 17); const A = ctftQuad((t) => Math.exp(-((t - 2) ** 2) / 2), -12, 16, om), B = ctftQuad((t) => Math.exp(-t * t / 2), -14, 14, om);
      let m = 0; om.forEach((w, i) => { const er = B.re[i] * Math.cos(2 * w) + B.im[i] * Math.sin(2 * w), ei = -B.re[i] * Math.sin(2 * w) + B.im[i] * Math.cos(2 * w); m = Math.max(m, Math.hypot(A.re[i] - er, A.im[i] - ei)); }); return res(m, 0, 1e-9); } },
  { id: 'ft-6', group: 'Transformada de Fourier', name: 'Plancherel: ∫|f|² = (1/2π)∫|F|², f = e^{−|t|}', method: 'F = 2/(1+ω²) en malla ancha',
    run: () => { const om = linspace(-400, 400, 80001), ts = linspace(-30, 30, 6001); const d = dispersions(ts, ts.map((t) => Math.exp(-Math.abs(t))), om, om.map((w) => 2 / (1 + w * w)), om.map(() => 0)); return res(d.energyW, d.energyT, 2e-3, 'Diferencia por truncar ω a [−400, 400]'); } },
  { id: 'ft-7', group: 'Transformada de Fourier', name: 'Heisenberg: σ_t σ_ω = 1/2 para la gaussiana', method: 'Momentos con trapecio',
    run: () => { const ts = linspace(-12, 12, 4001), om = linspace(-12, 12, 4001); const d = dispersions(ts, ts.map((t) => Math.exp(-t * t / 2)), om, om.map((w) => Math.sqrt(2 * Math.PI) * Math.exp(-w * w / 2)), om.map(() => 0)); return res(d.product, 0.5, 1e-8); } },

  // ---------- Laplace ----------
  { id: 'lt-1', group: 'Laplace', name: 'L{e^{−t} sen 3t}(1) = 3/13', method: 'GK semiinfinita',
    run: () => res(laplaceAt((t) => Math.exp(-t) * Math.sin(3 * t), [1, 0]).F[0], 3 / 13, 1e-11) },
  { id: 'lt-2', group: 'Laplace', name: 'L{t²}(2) = 1/4', method: 'GK semiinfinita', run: () => res(laplaceAt((t) => t * t, [2, 0]).F[0], 0.25, 1e-11) },
  { id: 'lt-3', group: 'Laplace', name: 'L{cos t}(1 + 2i) = s/(s²+1)', method: 'GK con s complejo',
    run: () => { const s: Cx = [1, 2], r = laplaceAt(Math.cos, s).F; const den: Cx = [s[0] ** 2 - s[1] ** 2 + 1, 2 * s[0] * s[1]]; const d2 = den[0] ** 2 + den[1] ** 2; const ex: Cx = [(s[0] * den[0] + s[1] * den[1]) / d2, (s[1] * den[0] - s[0] * den[1]) / d2]; return res(Math.hypot(r[0] - ex[0], r[1] - ex[1]), 0, 1e-10); } },
  { id: 'lt-4', group: 'Laplace', name: 'L{u(t−1)}(2) = e^{−2}/2', method: 'GK separando en t = 1',
    run: () => res(laplaceAt((t) => (t >= 1 ? 1 : 0), [2, 0], [1]).F[0], Math.exp(-2) / 2, 1e-11) },
  { id: 'lt-5', group: 'Laplace', name: 'e^{t²} se detecta como superexponencial (sin transformada)', method: 'Ajuste de log|f|',
    run: () => { const g = growthRate((t) => Math.exp(t * t), 20); return res(g.superExp ? 1 : 0, 1, 0); } },
  { id: 'lt-6', group: 'Laplace', name: 'Tasa de crecimiento de e^{2t} cos 5t ≈ 2', method: 'Envolvente de log|f|',
    run: () => res(growthRate((t) => Math.exp(2 * t) * Math.cos(5 * t), 30).sigma, 2, 0.05) },

  // ---------- Inversión ----------
  { id: 'il-1', group: 'Inversión de Laplace', name: 'Talbot: L⁻¹{1/(s+1)²}(t) = t e^{−t}', method: 'Talbot fijo, M = 32, t ∈ [0,5; 8]',
    run: () => { const F = (s: Cx): Cx => { const d: Cx = [(s[0] + 1) ** 2 - s[1] ** 2, 2 * (s[0] + 1) * s[1]]; const m = d[0] ** 2 + d[1] ** 2; return [d[0] / m, -d[1] / m]; };
      const ts = linspace(0.5, 8, 16); return res(Math.max(...ts.map((t) => Math.abs(talbot(F, t, 32) - t * Math.exp(-t)))), 0, 1e-9); } },
  { id: 'il-2', group: 'Inversión de Laplace', name: 'Stehfest: L⁻¹{1/(s+1)} = e^{−t}', method: 'Gaver–Stehfest, N = 16',
    run: () => { const F = (s: Cx): Cx => [1 / (s[0] + 1), 0]; const ts = linspace(0.5, 5, 10); return res(Math.max(...ts.map((t) => Math.abs(stehfest(F, t, 16) - Math.exp(-t)))), 0, 1e-4); } },
  { id: 'il-3', group: 'Inversión de Laplace', name: 'Stehfest falla con funciones oscilantes (esperado)', method: 'L⁻¹{1/(s²+1)} = sen t en t = 10',
    run: () => { const F = (s: Cx): Cx => [1 / (s[0] * s[0] + 1), 0]; const e = Math.abs(stehfest(F, 10, 16) - Math.sin(10)); return res(e > 0.05 ? 1 : 0, 1, 0, `Error de Stehfest: ${coma(e.toExponential(2))} (debe ser grande: el método no sirve aquí)`); } },
  { id: 'il-4', group: 'Inversión de Laplace', name: 'Residuos: L⁻¹{(s+3)/(s²+2s+5)} = e^{−t}(cos 2t + sen 2t)', method: 'Integral de contorno alrededor de cada polo',
    run: () => { const F = compileComplex('(s+3)/(s^2+2*s+5)').f; const P = polesOf([1, 2, 5]); const ts = linspace(0, 6, 13);
      return res(Math.max(...ts.map((t) => Math.abs(inverseByResidues((s) => F(s), P, t) - Math.exp(-t) * (Math.cos(2 * t) + Math.sin(2 * t))))), 0, 1e-11); } },
  { id: 'il-5', group: 'Inversión de Laplace', name: 'Residuos con polo doble: L⁻¹{1/(s²+1)²} = (sen t − t cos t)/2', method: 'Contorno (sin fórmula de multiplicidad)',
    run: () => { const F = compileComplex('1/(s^2+1)^2').f; const P = polesOf([1, 0, 2, 0, 1]); const ts = linspace(0, 10, 11);
      return res(Math.max(...ts.map((t) => Math.abs(inverseByResidues((s) => F(s), P, t) - (Math.sin(t) - t * Math.cos(t)) / 2))), 0, 1e-9, `Polos hallados: ${P.map((p) => p.mult).join(', ')} (multiplicidades)`); } },
  { id: 'il-6', group: 'Inversión de Laplace', name: 'Bromwich discretizado: L⁻¹{1/(s+1)}(1) = e^{−1}', method: 'Dubner–Abate, K = 20000, γ = 1, T = 8',
    run: () => res(bromwichFourier((s) => { const d = (s[0] + 1) ** 2 + s[1] ** 2; return [(s[0] + 1) / d, -s[1] / d]; }, 1, { gamma: 1, T: 8, K: 20000 }), Math.exp(-1), 2e-3, 'Converge lento: es el método más simple, por eso se compara') },

  // ---------- EDO ----------
  { id: 'ode-1', group: 'EDO', name: 'RK4: y″ + y = 0, y(0)=1 → cos(10)', method: 'Paso h = 0,01',
    run: () => { const r = rk4((t, y) => [y[1], -y[0]], [1, 0], 0, 10, 1000); return res(r.y[1000][0], Math.cos(10), 1e-8); } },
  { id: 'ode-2', group: 'EDO', name: 'Orden de RK4 ≈ 4', method: 'Ajuste log-log',
    run: () => { const Ns = [20, 40, 80, 160]; const e = Ns.map((n) => Math.abs(rk4((t, y) => [-y[0]], [1], 0, 2, n).y[n][0] - Math.exp(-2))); return res(convergenceOrder(Ns, e).p, 4, 0.1); } },
  { id: 'ode-3', group: 'EDO', name: 'Dormand–Prince: y′ = −2ty → e^{−t²} en t = 3', method: 'rtol = 1e−10',
    run: () => { const r = dopri5((t, y) => [-2 * t * y[0]], [1], 0, 3, { rtol: 1e-10, atol: 1e-14 }); return res(r.y[r.y.length - 1][0], Math.exp(-9), 1e-10); } },

  // ---------- Raíces ----------
  { id: 'r-1', group: 'Raíces', name: 'Aberth: raíces de (s+1)(s+2)(s−3)', method: 'Aberth–Ehrlich',
    run: () => { const z = polyRoots([[1, 0], [0, 0], [-7, 0], [-6, 0]]).map((v) => v[0]).sort((a, b) => a - b); return res(maxErr(z, [-2, -1, 3]), 0, 1e-12); } },
  { id: 'r-2', group: 'Raíces', name: 'Raíz doble detectada como cúmulo de multiplicidad 2', method: '(s+1)²(s+3)',
    run: () => { const c = clusterRoots(polyRoots([[1, 0], [5, 0], [7, 0], [3, 0]]), 1e-5); const d = c.find((q) => Math.abs(q.z[0] + 1) < 1e-4); return res(d ? d.mult : 0, 2, 0); } },
  { id: 'r-3', group: 'Raíces', name: 'Brent: raíz de cos x − x = 0', method: 'Brent en [0, 1]', run: () => res(brent((x) => Math.cos(x) - x, 0, 1), 0.7390851332151607, 1e-14) },
  // ---------- Análisis espectral ----------
  { id: 'win-1', group: 'Análisis espectral', name: 'Lóbulo lateral máximo de la rectangular: −13,26 dB', method: 'Transformada de la ventana con relleno ×64',
    run: () => res(windowMetrics('rect').psl, -13.2615, 0.01, 'Valor clásico: |sen(πx)/(πx)| en su primer máximo lateral') },
  { id: 'win-2', group: 'Análisis espectral', name: 'Hann: lóbulo lateral −31,47 dB y ENBW = 1,5 casillas', method: 'Ídem',
    run: () => { const m = windowMetrics('hann'); return res(Math.abs(m.psl + 31.47) + Math.abs(m.enbw - 1.5), 0, 0.01); } },
  { id: 'win-3', group: 'Análisis espectral', name: 'Hamming: ENBW = (a₀² + a₁²/2)/a₀²', method: 'Σw² N/(Σw)² frente a la fórmula exacta',
    run: () => res(windowMetrics('hamming').enbw, (0.54 ** 2 + 0.46 ** 2 / 2) / 0.54 ** 2, 1e-12) },
  { id: 'win-4', group: 'Análisis espectral', name: 'Blackman: lóbulo lateral −58,11 dB, primer nulo a 3 casillas', method: 'Ídem',
    run: () => { const m = windowMetrics('blackman'); return res(Math.abs(m.psl + 58.11) + Math.abs(m.nullHalfWidth - 3), 0, 0.02); } },
  { id: 'win-5', group: 'Análisis espectral', name: 'Flat-top: pérdida por festoneo < 0,02 dB', method: 'Respuesta a media casilla',
    run: () => res(windowMetrics('flattop').scallop, 0, 0.02) },
  { id: 'spec-1', group: 'Análisis espectral', name: 'Amplitud exacta de un tono centrado en una casilla', method: 'FFT con Hann y corrección 2|X|/Σw',
    run: () => { const N = 4096, x = Float64Array.from({ length: N }, (_, n) => 0.7 * Math.cos(2 * Math.PI * 300 * n / N + 1)); const sp = amplitudeSpectrum(x, N, 'hann'); return res(sp.amp[300], 0.7, 1e-12); } },
  { id: 'spec-2', group: 'Análisis espectral', name: 'Frecuencia de un tono fuera de casilla por interpolación parabólica', method: 'Hann sin relleno, f₀ = 1000,37 Hz, Δf = 1 Hz',
    run: () => { const fs = 8000, f0 = 1000.37, x = Float64Array.from({ length: fs }, (_, n) => Math.cos(2 * Math.PI * f0 * n / fs)); return res(findPeaks(amplitudeSpectrum(x, fs, 'hann'), 1, -40)[0].f, f0, 0.02, 'Error en Hz (una casilla = 1 Hz)'); } },
  { id: 'spec-3', group: 'Análisis espectral', name: 'Parseval discreto: Σ|x|² = (1/M)Σ|X|²', method: 'Chirp de 8000 muestras',
    run: () => res(parsevalCheck(synth('chirp', 8000, 1).x).rel, 0, 1e-12) },
  { id: 'spec-4', group: 'Análisis espectral', name: 'Aliasing: un tono de 0,85·fs aparece en 0,15·fs', method: 'Muestreo y detección de picos',
    run: () => { const s = synth('alias', 8000, 1), pk = findPeaks(amplitudeSpectrum(s.x, s.fs, 'blackman', 4), 4, -40); const fa = aliasOf(0.85 * 8000, 8000); return res(Math.min(...pk.map((p) => Math.abs(p.f - fa))), 0, 1e-3); } },
  { id: 'spec-5', group: 'Análisis espectral', name: 'Fuga: el tono de −60 dB se ve con Blackman y no con la rectangular', method: 'Tono fuerte a media casilla + tono débil a 10 casillas',
    run: () => { const s = synth('fuga', 8000, 1), see = (w: 'rect' | 'blackman') => matchTruth(s.truth, findPeaks(amplitudeSpectrum(s.x, s.fs, w, 8), 16, -80), 3).rows[1].found;
      const ok = see('blackman') && !see('rect'); return res(ok ? 0 : 1, 0, 0, 'Esta prueba comprueba que el fenómeno ocurre, no sólo que el código corre'); } },
  { id: 'spec-6', group: 'Análisis espectral', name: 'Resolución: tonos a 1,2/T se separan con Hann (relleno ×8) y se funden con Blackman', method: 'Emparejamiento uno a uno de picos y componentes',
    run: () => { const s = synth('cercanos', 8000, 1), st = (w: 'hann' | 'blackman', pad: number) => matchTruth(s.truth, findPeaks(amplitudeSpectrum(s.x, s.fs, w, pad), 16, -40), 3).rows.map((r) => r.status);
      const ok = st('hann', 8).every((x) => x === 'ok') && st('blackman', 8).every((x) => x === 'merged') && st('hann', 1).every((x) => x === 'merged'); return res(ok ? 0 : 1, 0, 0, 'Sin relleno, ni Hann los separa: las casillas están a 1/T'); } },
  { id: 'csv-1', group: 'Análisis espectral', name: 'CSV con coma decimal y columna de tiempo: fs deducida', method: 'parseSignalCSV',
    run: () => { const txt = 't;x\n' + Array.from({ length: 40 }, (_, i) => `${(i / 250).toString().replace('.', ',')};${Math.sin(i).toFixed(4).replace('.', ',')}`).join('\n'); return res(parseSignalCSV(txt).fs, 250, 1e-9, '', true); } },
  { id: 'csv-2', group: 'Análisis espectral', name: 'Un muestreo no uniforme produce un error explícito', method: 'parseSignalCSV con un Δt distinto',
    run: () => { const txt = Array.from({ length: 40 }, (_, i) => `${i === 20 ? 20.5 : i},${i}`).join('\n'); try { parseSignalCSV(txt); return res(1, 0, 0, 'No lanzó error'); } catch (e: any) { return res(/no uniforme/.test(e.message) ? 0 : 1, 0, 0); } } },

  // ---------- Convolución ----------
  { id: 'conv-1', group: 'Convolución', name: 'Convolución por FFT = convolución directa', method: 'Secuencias de 1000 y 777 términos',
    run: () => { const r = rng(7), a = Array.from({ length: 1000 }, r), b = Array.from({ length: 777 }, r), d = convDirect(a, b), f = convFFT(a, b); return res(maxErr(d, f), 0, 1e-11); } },
  { id: 'conv-2', group: 'Convolución', name: 'Circular de longitud L < N+M−1 = lineal doblada módulo L', method: 'L = 600 para N+M−1 = 1776',
    run: () => { const r = rng(8), a = Array.from({ length: 1000 }, r), b = Array.from({ length: 777 }, r), d = convDirect(a, b), c = convCircular(a, b, 600), fo = new Float64Array(600); d.forEach((v, i) => (fo[i % 600] += v)); return res(maxErr(c, fo), 0, 1e-10); } },
  { id: 'conv-3', group: 'Convolución', name: 'rect * rect = triángulo', method: 'Gauss–Kronrod partiendo en los saltos',
    run: () => { const R = (t: number) => (Math.abs(t) < 1 ? 1 : Math.abs(t) === 1 ? 0.5 : 0), ts = linspace(-2.5, 2.5, 41), c = convContinuous(R, R, [-1, 1], [-1, 1], ts); return res(maxErr(c.values, ts.map((t) => Math.max(0, 2 - Math.abs(t)))), 0, 1e-12); } },
  { id: 'conv-4', group: 'Convolución', name: 'Gaussiana * gaussiana: las varianzas se suman', method: 'σ₁ = 1, σ₂ = 2 ⇒ σ² = 5',
    run: () => { const g1 = (t: number) => Math.exp(-t * t / 2), g2 = (t: number) => Math.exp(-t * t / 8), ts = [0, 1, 2, 3.5], c = convContinuous(g1, g2, [-12, 12], [-24, 24], ts);
      return res(maxErr(c.values, ts.map((t) => (2 * Math.sqrt(2 * Math.PI) / Math.sqrt(5)) * Math.exp(-t * t / 10))), 0, 1e-10); } },
  { id: 'conv-5', group: 'Convolución', name: 'e^{−t}u * e^{−2t}u = (e^{−t} − e^{−2t})u', method: 'Gauss–Kronrod',
    run: () => { const f = (t: number) => (t >= 0 ? Math.exp(-t) : 0), g = (t: number) => (t >= 0 ? Math.exp(-2 * t) : 0), ts = [0.1, 0.5, 1, 3, 7], c = convContinuous(f, g, [0, 40], [0, 40], ts); return res(maxErr(c.values, ts.map((t) => Math.exp(-t) - Math.exp(-2 * t))), 0, 1e-11); } },

  // ---------- Incertidumbre ----------
  { id: 'unc-1', group: 'Incertidumbre', name: 'Gaussiana: σ_t σ_ω = 1/2 (igualdad)', method: 'Momentos por cuadratura + identidad ∫|f′|²',
    run: () => res(uncertainty((t) => Math.exp(-t * t / 2), -12, 12, 40).productDeriv, 0.5, 1e-8) },
  { id: 'unc-2', group: 'Incertidumbre', name: 'Función de Hermite h₂: σ_t σ_ω = 5/2', method: 'h_n tiene producto n + 1/2',
    run: () => res(uncertainty((t) => (4 * t * t - 2) * Math.exp(-t * t / 2), -14, 14, 40).productDeriv, 2.5, 1e-7) },
  { id: 'unc-3', group: 'Incertidumbre', name: 'e^{−|t|}: σ_t σ_ω = 1/√2 (con una esquina en 0)', method: 'Derivada unilateral a cada lado de la esquina',
    run: () => res(uncertainty((t) => Math.exp(-Math.abs(t)), -40, 40, 40).productDeriv, Math.SQRT1_2, 1e-7) },
  { id: 'unc-4', group: 'Incertidumbre', name: 'Rectángulo: σ_ω = ∞, crece como Ω^{1/2}', method: 'Pendiente log-log de σ_ω(Ω)',
    run: () => { const r = uncertainty((t) => (Math.abs(t) < 1 ? 1 : 0), -2, 2, 60); return res(r.growth, 0.5, 0.05, `Identidad de la derivada: ${coma(r.productDeriv)} (hay saltos)`); } },
  // ---------- EDP ----------
  { id: 'pde-1', group: 'EDP', name: 'Calor, FTCS con r fijo: orden 2 en Δx', method: 'N = 20…160, r = 0,4, contra la serie exacta',
    run: () => { const f = (x: number) => Math.sin(Math.PI * x) + 0.5 * Math.sin(3 * Math.PI * x), o = { alpha: 1, L: 1, T: 0.1, bc: 'dirichlet' as const }, ex = heatExactFactory(f, o), Ns = [20, 40, 80, 160];
      const e = Ns.map((N) => { const s = heatSolve(f, { ...o, N, r: 0.4, scheme: 'ftcs' }); return maxErr(s.u, s.xs.map((x) => ex.at(x, 0.1))); }); return res(convergenceOrder(Ns, e).p, 2, 0.1); } },
  { id: 'pde-2', group: 'EDP', name: 'Calor, BTCS con Δt = Δx: orden 1 (domina el error en el tiempo)', method: 'Ídem con Δt ∝ Δx',
    run: () => { const f = (x: number) => Math.sin(Math.PI * x) + 0.5 * Math.sin(3 * Math.PI * x), o = { alpha: 1, L: 1, T: 0.1, bc: 'dirichlet' as const }, ex = heatExactFactory(f, o), Ns = [40, 80, 160, 320];
      const e = Ns.map((N) => { const s = heatSolve(f, { ...o, N, r: N, scheme: 'btcs' }); return maxErr(s.u, s.xs.map((x) => ex.at(x, 0.1))); }); return res(convergenceOrder(Ns, e).p, 1, 0.15); } },
  { id: 'pde-3', group: 'EDP', name: 'Calor, Crank–Nicolson con Δt = Δx: orden 2', method: 'Ídem',
    run: () => { const f = (x: number) => Math.sin(Math.PI * x) + 0.5 * Math.sin(3 * Math.PI * x), o = { alpha: 1, L: 1, T: 0.1, bc: 'dirichlet' as const }, ex = heatExactFactory(f, o), Ns = [40, 80, 160, 320];
      const e = Ns.map((N) => { const s = heatSolve(f, { ...o, N, r: N, scheme: 'cn' }); return maxErr(s.u, s.xs.map((x) => ex.at(x, 0.1))); }); return res(convergenceOrder(Ns, e).p, 2, 0.15); } },
  { id: 'pde-4', group: 'EDP', name: 'FTCS: estable con r = 0,48, explota con r = 0,52', method: 'Mismo dato suave, T = 0,3',
    run: () => { const f = (x: number) => Math.sin(Math.PI * x), o = { alpha: 1, L: 1, T: 0.3, N: 50, bc: 'dirichlet' as const };
      const a = heatSolve(f, { ...o, r: 0.48, scheme: 'ftcs' }), b = heatSolve(f, { ...o, r: 0.52, scheme: 'ftcs' }); return res(a.blewUp < 0 && b.blewUp > 0 ? 0 : 1, 0, 0, 'Esta prueba exige que la inestabilidad ocurra'); } },
  { id: 'pde-5', group: 'EDP', name: 'Crank–Nicolson con r = 50 crea oscilaciones; BTCS no', method: 'Variación total con dato escalón',
    run: () => { const f = (x: number) => (x > 0.3 && x < 0.6 ? 1 : 0), o = { alpha: 1, L: 1, T: 0.05, N: 100, r: 50, bc: 'dirichlet' as const };
      const cn = heatSolve(f, { ...o, scheme: 'cn' }), bt = heatSolve(f, { ...o, scheme: 'btcs' }); return res(cn.tvMax > 1.5 && bt.tvMax <= 1 + 1e-9 ? 0 : 1, 0, 0, `TV máx: CN ${coma(cn.tvMax.toFixed(2))}, BTCS ${coma(bt.tvMax.toFixed(4))}`); } },
  { id: 'pde-6', group: 'EDP', name: 'Calor con Neumann: el promedio se conserva', method: 'FTCS con nodos fantasma; suma trapezoidal',
    run: () => { const f = (x: number) => x * x, s = heatSolve(f, { alpha: 1, L: 1, T: 0.2, N: 64, r: 0.4, scheme: 'ftcs', bc: 'neumann' }); const m = (u: number[]) => (u.reduce((a, b) => a + b, 0) - 0.5 * (u[0] + u[u.length - 1])) / 64; return res(m(s.u), m(s.snapU[0]), 1e-13); } },
  { id: 'pde-7', group: 'EDP', name: 'Ondas, salto de rana con ν = 1: exacto en la malla', method: 'Cuerda pulsada contra d\'Alembert',
    run: () => { const f = (x: number) => 0.1 * (x < 0.3 ? x / 0.3 : (1 - x) / 0.7), ex = waveExactFactory(f, null, { c: 1, L: 1 }), s = waveSolve(f, null, { c: 1, L: 1, T: 1.37, N: 100, nu: 1 }); return res(maxErr(s.u, s.xs.map((x) => ex(x, s.tFinal))), 0, 1e-13); } },
  { id: 'pde-8', group: 'EDP', name: 'Salto de rana: la energía discreta se conserva', method: 'ν = 0,7, 2000 pasos',
    run: () => res(waveSolve((x) => Math.sin(Math.PI * x) * x, (x) => Math.sin(2 * Math.PI * x), { c: 1, L: 1, T: 10, N: 140, nu: 0.7 }).energyDrift, 0, 1e-11) },
  { id: 'pde-9', group: 'EDP', name: 'Ondas con velocidad inicial: orden 2', method: 'g = sen πx, ν = 0,8, N = 50…200',
    run: () => { const g = (x: number) => Math.sin(Math.PI * x), ex = waveExactFactory(() => 0, g, { c: 1, L: 1 }), Ns = [50, 100, 200];
      const e = Ns.map((N) => { const s = waveSolve(() => 0, g, { c: 1, L: 1, T: 0.7, N, nu: 0.8 }); return maxErr(s.u, s.xs.map((x) => ex(x, s.tFinal))); }); return res(convergenceOrder(Ns, e).p, 2, 0.1); } },
  { id: 'pde-10', group: 'EDP', name: 'Dispersión numérica: con ν = 1 la velocidad de fase es exacta', method: 'sen(ωΔt/2) = ν sen(kΔx/2)',
    run: () => res(Math.max(...waveDispersion(1, linspace(0.01, 3.1, 50)).map((v) => Math.abs(v - 1))), 0, 1e-12) },
  { id: 'pde-11', group: 'EDP', name: 'SOR: radio espectral medido = teoría de Young', method: 'N = 32, ω = 1,6 (subóptimo)',
    run: () => { const r = laplaceSolve((x) => Math.sin(Math.PI * x), 32, 'sor', 1.6, 1e-12); return res(r.rho, r.rhoTheory, 2e-3, '', true); } },
  { id: 'pde-12', group: 'EDP', name: 'Laplace: error de discretización de orden 2', method: 'h = x(1 − x)(1 + x), N = 8…32, SOR óptimo',
    run: () => { const h = (x: number) => x * (1 - x) * (1 + x), ex = laplaceExactFactory(h), Ns = [8, 16, 32];
      const e = Ns.map((N) => { const r = laplaceSolve(h, N, 'sor', 2 / (1 + Math.sin(Math.PI / N)), 1e-13), n = N + 1; let m = 0; for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) m = Math.max(m, Math.abs(r.u[j * n + i] - ex(i / N, j / N))); return m; });
      return res(convergenceOrder(Ns, e).p, 2, 0.15); } },
];

/** Pruebas que usan el motor simbólico (se ejecutan sólo donde Nerdamer está cargado). */
export async function symbolicCases(): Promise<TestCase[]> {
  const { laplaceSym, iltSym, rationalCoefficients } = await import('../symbolic/symbolic');
  return [
    { id: 'sym-1', group: 'Simbólico', name: 'L{e^{−t} sen 3t} simbólica = numérica en s = 0,5; 2; 5', method: 'Nerdamer + GK', symbolic: true,
      run: () => { const r = laplaceSym('exp(-t)*sin(3*t)'); if (!r.ok) return res(1, 0, 0, r.reason); const F = compileComplex(r.text!).f;
        const m = Math.max(...[0.5, 2, 5].map((s) => Math.abs(F([s, 0])[0] - laplaceAt((t) => Math.exp(-t) * Math.sin(3 * t), [s, 0]).F[0]))); return res(m, 0, 1e-10, r.text); } },
    { id: 'sym-2', group: 'Simbólico', name: 'L⁻¹ simbólica de 1/(s²(s+1)) = t − 1 + e^{−t}', method: 'Nerdamer', symbolic: true,
      run: () => { const r = iltSym('1/(s^2*(s+1))'); if (!r.ok) return res(1, 0, 0, r.reason); const f = compileReal(r.text!).f; return res(Math.max(...[0.5, 1, 3].map((t) => Math.abs(f(t) - (t - 1 + Math.exp(-t))))), 0, 1e-12, r.text); } },
    { id: 'sym-3', group: 'Simbólico', name: 'L{e^{t²}} no tiene forma cerrada y se informa', method: 'Nerdamer', symbolic: true,
      run: () => { const r = laplaceSym('exp(t^2)'); return res(r.ok ? 1 : 0, 0, 0, r.reason); } },
    { id: 'sym-4', group: 'Simbólico', name: 'Coeficientes racionales de (s+3)/(s²+2s+5)', method: 'Nerdamer coeffs', symbolic: true,
      run: () => { const r = rationalCoefficients('(s+3)/(s^2+2*s+5)'); if (!r) return res(1, 0, 0, 'No reconoció la función racional'); return res(maxErr([...r.num, ...r.den], [1, 3, 1, 2, 5]), 0, 1e-14); } },
  ];
}

export function runCase(c: TestCase) {
  const t0 = performance.now();
  let out: TestOutcome;
  try { out = c.run(); } catch (e: any) { out = { value: NaN, expected: NaN, error: NaN, tol: 0, pass: false, detail: 'Excepción: ' + e.message }; }
  return { ...c, ...out, ms: performance.now() - t0 };
}
