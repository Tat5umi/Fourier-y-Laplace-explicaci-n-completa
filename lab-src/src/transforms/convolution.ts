/**
 * Convolución discreta (directa, por FFT con relleno, circular sin relleno) y continua
 * (cuadratura adaptativa punto a punto, y suma de Riemann por FFT).
 *
 * Teorema: si a tiene N muestras y b tiene M, la convolución lineal tiene N+M−1. La FFT
 * calcula convoluciones circulares de longitud L; coinciden con la lineal si y sólo si
 * L ≥ N+M−1. Con L menor, las últimas muestras se "doblan" sobre las primeras.
 */
import { fft, nextPow2 } from '../numeric/fft';
import { integrate } from '../numeric/quad';
import { detectJumps } from './fourier';

type RealFn = (t: number) => number;

export function convDirect(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const N = a.length, M = b.length, y = new Float64Array(N + M - 1);
  for (let i = 0; i < N; i++) { const ai = a[i]; if (ai === 0) continue; for (let j = 0; j < M; j++) y[i + j] += ai * b[j]; }
  return y;
}

/** Convolución circular de longitud L (a y b se truncan o rellenan a L). */
export function convCircular(a: ArrayLike<number>, b: ArrayLike<number>, L: number): Float64Array {
  const ar = new Float64Array(L), ai = new Float64Array(L), br = new Float64Array(L), bi = new Float64Array(L);
  for (let i = 0; i < Math.min(L, a.length); i++) ar[i] = a[i];
  for (let i = 0; i < Math.min(L, b.length); i++) br[i] = b[i];
  // Si a o b son más largas que L, sus colas se suman módulo L (definición de la circular)
  for (let i = L; i < a.length; i++) ar[i % L] += a[i];
  for (let i = L; i < b.length; i++) br[i % L] += b[i];
  fft(ar, ai); fft(br, bi);
  for (let k = 0; k < L; k++) { const r = ar[k] * br[k] - ai[k] * bi[k], m = ar[k] * bi[k] + ai[k] * br[k]; ar[k] = r; ai[k] = m; }
  fft(ar, ai, true);
  return ar;
}

/** Convolución lineal por FFT: rellena a una potencia de 2 ≥ N+M−1 (O((N+M) log(N+M))). */
export function convFFT(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const n = a.length + b.length - 1, y = convCircular(a, b, nextPow2(n));
  return y.slice(0, n);
}

export interface ContConv { ts: number[]; values: number[]; errors: number[]; evals: number; allConverged: boolean }
/**
 * (f*g)(t) = ∫ f(τ) g(t−τ) dτ, con f soportada en [a1,b1] y g en [a2,b2]: el integrando vive en
 * τ ∈ [max(a1, t−b2), min(b1, t−a2)]. Se integra con Gauss–Kronrod adaptativa partiendo en
 * los saltos de f y en t − (saltos de g), donde el integrando no es suave.
 */
export function convContinuous(f: RealFn, g: RealFn, sf: [number, number], sg: [number, number], ts: number[]): ContConv {
  const jf = detectJumps(f, sf[0], sf[1]), jg = detectJumps(g, sg[0], sg[1]);
  const values: number[] = [], errors: number[] = [];
  let evals = 0, allConverged = true;
  for (const t of ts) { const r = convAt(f, g, sf, sg, jf, jg, t); values.push(r.value); errors.push(r.error); evals += r.evals; allConverged &&= r.converged; }
  return { ts, values, errors, evals, allConverged };
}

/** (f*g)(t) en un punto, con los saltos de f y g ya conocidos. */
export function convAt(f: RealFn, g: RealFn, sf: [number, number], sg: [number, number], jf: number[], jg: number[], t: number, tol = 1e-11) {
  const lo = Math.max(sf[0], t - sg[1]), hi = Math.min(sf[1], t - sg[0]);
  if (!(hi > lo)) return { value: 0, error: 0, evals: 0, converged: true };
  const cuts = [lo, ...jf, ...jg.map((j) => t - j), hi].filter((c) => c >= lo && c <= hi).sort((u, v) => u - v);
  let v = 0, e = 0, evals = 0, converged = true;
  for (let i = 0; i + 1 < cuts.length; i++) {
    if (cuts[i + 1] - cuts[i] < 1e-14) continue;
    const r = integrate((tau) => [f(tau) * g(t - tau)], cuts[i], cuts[i + 1], { absTol: tol, relTol: tol * 10, maxEval: 20000 });
    v += r.value[0]; e += r.error; evals += r.evals; converged &&= r.converged;
  }
  return { value: v, error: e, evals, converged };
}

/** Puntos donde f*g puede no ser suave: sumas de extremos y saltos de f con los de g. */
export function convBreakpoints(f: RealFn, g: RealFn, sf: [number, number], sg: [number, number]) {
  const pf = [sf[0], sf[1], ...detectJumps(f, sf[0], sf[1])], pg = [sg[0], sg[1], ...detectJumps(g, sg[0], sg[1])];
  return [...new Set(pf.flatMap((a) => pg.map((b) => a + b)))].sort((a, b) => a - b);
}

/** Aproximación por muestreo: (f*g)(t_k) ≈ Δt Σ f(τ_i) g(t_k − τ_i), calculada con convFFT. */
export function convSampled(f: RealFn, g: RealFn, sf: [number, number], sg: [number, number], dt: number) {
  // celdas de ancho Δt que cubren cada soporte; si el soporte no es múltiplo de Δt, la última celda sobresale (error O(Δt))
  const nf = Math.max(1, Math.round((sf[1] - sf[0]) / dt)), ng = Math.max(1, Math.round((sg[1] - sg[0]) / dt));
  if (nf + ng > 4_000_000) throw new Error('Δt demasiado pequeño para el soporte dado (más de 4 millones de muestras).');
  // Regla del punto medio: muestras en el centro de cada celda (evita el sesgo en los saltos de los extremos)
  const a = Float64Array.from({ length: nf }, (_, i) => f(sf[0] + (i + 0.5) * dt));
  const b = Float64Array.from({ length: ng }, (_, i) => g(sg[0] + (i + 0.5) * dt));
  const y = convFFT(a, b).map((v) => v * dt);
  const ts = Array.from({ length: y.length }, (_, k) => sf[0] + sg[0] + (k + 1) * dt);
  return { ts, values: Array.from(y) };
}

/** Tiempos (ms) de convDirect y convFFT para tamaños crecientes: dónde se cruzan O(N²) y O(N log N). */
export function convBenchmark(sizes: number[], reps = 3) {
  const out: { n: number; direct: number; fft: number; err: number }[] = [];
  for (const n of sizes) {
    const a = Float64Array.from({ length: n }, (_, i) => Math.sin(0.37 * i) + 0.1 * ((i * 7919) % 13));
    const b = Float64Array.from({ length: n }, (_, i) => Math.cos(0.11 * i * i));
    const time = (fn: () => Float64Array) => { let best = Infinity, r: Float64Array | null = null; for (let k = 0; k < reps; k++) { const t0 = performance.now(); r = fn(); best = Math.min(best, performance.now() - t0); } return { best, r: r! }; };
    const d = n <= 16384 ? time(() => convDirect(a, b)) : null, f = time(() => convFFT(a, b));
    let err = NaN;
    if (d) { let m = 0, s = 0; for (let i = 0; i < d.r.length; i++) { m = Math.max(m, Math.abs(d.r[i] - f.r[i])); s = Math.max(s, Math.abs(d.r[i])); } err = m / s; }
    out.push({ n, direct: d ? d.best : NaN, fft: f.best, err });
  }
  return out;
}
