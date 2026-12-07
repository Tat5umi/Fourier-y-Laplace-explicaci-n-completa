/**
 * Series y transformada de Fourier de una función dada como f: ℝ → ℝ.
 *
 * Convenciones (las del sitio, Oppenheim y Willsky, Kreyszig):
 *   Serie en [−L, L]:      c_n = (1/2L) ∫_{−L}^{L} f(t) e^{−inπt/L} dt
 *   Transformada:          F(ω) = ∫ f(t) e^{−iωt} dt,   f(t) = (1/2π) ∫ F(ω) e^{iωt} dω
 *   Plancherel:            ∫|f|² = (1/2π) ∫|F|²
 * Stein–Shakarchi y Osgood usan e^{−2πixξ}: F_SS(ξ) = F(2πξ).
 */
import { integrate } from '../numeric/quad';
import { fft } from '../numeric/fft';
import { normL2, normInf, linspace } from '../numeric/norms';

export type RealFn = (t: number) => number;

/** Coeficientes c_n, n = −N..N, por cuadratura adaptativa (una integral vectorial). */
export function seriesCoefficients(f: RealFn, L: number, N: number, breakpoints: number[] = []) {
  const w = Math.PI / L;
  const pts = [-L, ...breakpoints.filter((b) => b > -L && b < L).sort((a, b) => a - b), L];
  const acc = new Array(2 * (N + 1)).fill(0);
  let err = 0, evals = 0, converged = true;
  for (let s = 0; s < pts.length - 1; s++) {
    const r = integrate((t) => {
      const v = f(t), out = new Array(2 * (N + 1));
      for (let n = 0; n <= N; n++) { out[2 * n] = v * Math.cos(n * w * t); out[2 * n + 1] = -v * Math.sin(n * w * t); }
      return out;
    }, pts[s], pts[s + 1], { absTol: 1e-11, relTol: 1e-10, maxEval: 400000 });
    r.value.forEach((v, k) => (acc[k] += v)); err += r.error; evals += r.evals; converged = converged && r.converged;
  }
  // c_n = (1/2L)∫ f e^{−inωt};  c_{−n} = conj(c_n) porque f es real
  const cRe: number[] = [], cIm: number[] = [];
  for (let n = 0; n <= N; n++) { cRe.push(acc[2 * n] / (2 * L)); cIm.push(acc[2 * n + 1] / (2 * L)); }
  return { cRe, cIm, w, L, N, error: err / (2 * L), evals, converged };
}

/** a_n, b_n a partir de c_n (f real): a_n = 2 Re c_n, b_n = −2 Im c_n. */
export function realCoefficients(c: { cRe: number[]; cIm: number[] }) {
  return { a: c.cRe.map((v, n) => (n === 0 ? 2 * v : 2 * v)), b: c.cIm.map((v, n) => (n === 0 ? 0 : -2 * v)) };
}

/** Suma parcial S_N(t) o media de Fejér σ_N(t) (pesos 1 − n/(N+1)). */
export function partialSum(c: { cRe: number[]; cIm: number[]; w: number }, t: number, N: number, fejer = false) {
  let s = c.cRe[0];
  for (let n = 1; n <= N; n++) {
    const k = fejer ? 1 - n / (N + 1) : 1;
    s += 2 * k * (c.cRe[n] * Math.cos(n * c.w * t) - c.cIm[n] * Math.sin(n * c.w * t));
  }
  return s;
}

/** Busca saltos de f en [a, b] (para separar la integral y medir Gibbs). */
export function detectJumps(f: RealFn, a: number, b: number, n = 4000, thr = 0.05): number[] {
  const xs = linspace(a, b, n), ys = xs.map(f), out: number[] = [];
  const scale = Math.max(1e-12, normInf(ys));
  for (let i = 1; i < n; i++) {
    const d = Math.abs(ys[i] - ys[i - 1]);
    if (d > thr * scale && d > 20 * Math.abs((ys[i + 1] ?? ys[i]) - ys[i]) && d > 20 * Math.abs(ys[i - 1] - (ys[i - 2] ?? ys[i - 1]))) {
      // refinar por bisección
      let lo = xs[i - 1], hi = xs[i], flo = ys[i - 1];
      for (let k = 0; k < 50; k++) { const m = 0.5 * (lo + hi), fm = f(m); if (Math.abs(fm - flo) < 0.5 * d) { lo = m; flo = fm; } else hi = m; }
      out.push(0.5 * (lo + hi));
    }
  }
  return out;
}

/** Estudio de convergencia: normas del error f − S_N y f − σ_N para varios N. */
export function seriesConvergence(f: RealFn, L: number, Ns: number[], gridN = 2001) {
  const jumps = detectJumps(f, -L, L);
  const Nmax = Math.max(...Ns);
  const c = seriesCoefficients(f, L, Nmax, jumps);
  const xs = linspace(-L, L, gridN), h = xs[1] - xs[0], fx = xs.map(f);
  // lejos de los saltos para L∞ "puntual"
  const rows = Ns.map((N) => {
    const S = xs.map((t) => partialSum(c, t, N)), F = xs.map((t) => partialSum(c, t, N, true));
    const eS = S.map((v, i) => v - fx[i]), eF = F.map((v, i) => v - fx[i]);
    const away = xs.map((t) => jumps.every((j) => Math.abs(t - j) > 0.1 * L));
    return {
      N, L2: normL2(eS, h), Linf: normInf(eS), Linf_away: normInf(eS.filter((_, i) => away[i])),
      L2_fejer: normL2(eF, h), Linf_fejer: normInf(eF),
    };
  });
  const energy = normL2(fx, h) ** 2 / (2 * L); // (1/2L)∫|f|²
  let partial = c.cRe[0] ** 2;
  const parseval = [partial];
  for (let n = 1; n <= Nmax; n++) { partial += 2 * (c.cRe[n] ** 2 + c.cIm[n] ** 2); parseval.push(partial); }
  return { c, rows, jumps, energy, parseval, xs, fx };
}

/** Sobreimpulso de Gibbs de S_N cerca de un salto en x0 (fracción del salto). */
export function gibbsOvershoot(f: RealFn, c: ReturnType<typeof seriesCoefficients>, x0: number, N: number) {
  const eps = 1e-9, left = f(x0 - 1e-6), right = f(x0 + 1e-6), J = right - left;
  if (Math.abs(J) < 1e-12) return NaN;
  const width = (4 * Math.PI) / (N * c.w); // unos cuantos periodos de la oscilación de Gibbs
  let best = -Infinity;
  for (let k = 1; k <= 800; k++) {
    const t = x0 + Math.sign(J) * (eps + (width * k) / 800);
    best = Math.max(best, Math.sign(J) * (partialSum(c, t, N) - right));
  }
  return best / Math.abs(J);
}

/**
 * Transformada de Fourier continua por cuadratura adaptativa, f soportada (o despreciable)
 * fuera de [a, b]. Devuelve F(ω) en los ω pedidos y el error estimado de cada integral.
 */
export function ctftQuad(f: RealFn, a: number, b: number, omegas: number[], breakpoints: number[] = []) {
  const pts = [a, ...breakpoints.filter((x) => x > a && x < b).sort((x, y) => x - y), b];
  const re = new Array(omegas.length).fill(0), im = new Array(omegas.length).fill(0);
  let err = 0, evals = 0, converged = true;
  // se integra en bloques de frecuencias para mantener vectores de tamaño moderado
  const B = 64;
  for (let k0 = 0; k0 < omegas.length; k0 += B) {
    const ws = omegas.slice(k0, k0 + B);
    for (let s = 0; s < pts.length - 1; s++) {
      const r = integrate((t) => {
        const v = f(t), out = new Array(2 * ws.length);
        for (let k = 0; k < ws.length; k++) { out[2 * k] = v * Math.cos(ws[k] * t); out[2 * k + 1] = -v * Math.sin(ws[k] * t); }
        return out;
      }, pts[s], pts[s + 1], { absTol: 1e-11, relTol: 1e-9, maxEval: 300000 });
      for (let k = 0; k < ws.length; k++) { re[k0 + k] += r.value[2 * k]; im[k0 + k] += r.value[2 * k + 1]; }
      err = Math.max(err, r.error); evals += r.evals; converged = converged && r.converged;
    }
  }
  return { re, im, error: err, evals, converged };
}

/**
 * Aproximación de F(ω) con la FFT: muestrear f en N puntos de [a, b) con paso Δ,
 * F(ω_k) ≈ Δ · e^{−iω_k a} · DFT(f)_k,  ω_k = 2πk/(NΔ) (k centrado).
 * Error: aliasing (si F no es despreciable para |ω| > π/Δ) + truncamiento + cuadratura del rectángulo.
 */
export function ctftFFT(f: RealFn, a: number, b: number, N: number) {
  const d = (b - a) / N;
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let n = 0; n < N; n++) re[n] = f(a + n * d);
  fft(re, im);
  const w: number[] = [], Fr: number[] = [], Fi: number[] = [];
  for (let j = 0; j < N; j++) {
    const k = j < N / 2 ? j : j - N, om = (2 * Math.PI * k) / (N * d);
    const ph = -om * a, c = Math.cos(ph), s = Math.sin(ph);
    w.push(om); Fr.push(d * (re[j] * c - im[j] * s)); Fi.push(d * (re[j] * s + im[j] * c));
  }
  const idx = w.map((_, i) => i).sort((x, y) => w[x] - w[y]);
  return { omega: idx.map((i) => w[i]), re: idx.map((i) => Fr[i]), im: idx.map((i) => Fi[i]), nyquist: Math.PI / d, dOmega: (2 * Math.PI) / (N * d) };
}

/** Dispersiones σ_t, σ_ω de |f|² y |F|² (normalizadas) y su producto. */
export function dispersions(ts: number[], f: number[], omegas: number[], Fre: number[], Fim: number[]) {
  const mom = (x: number[], w: number[]) => {
    let m0 = 0, m1 = 0, m2 = 0;
    for (let i = 1; i < x.length; i++) {
      const h = x[i] - x[i - 1], a = w[i - 1], b = w[i];
      m0 += 0.5 * h * (a + b); m1 += 0.5 * h * (a * x[i - 1] + b * x[i]); m2 += 0.5 * h * (a * x[i - 1] ** 2 + b * x[i] ** 2);
    }
    const mu = m1 / m0; return { mu, sigma: Math.sqrt(Math.max(0, m2 / m0 - mu * mu)), mass: m0 };
  };
  const st = mom(ts, f.map((v) => v * v));
  const so = mom(omegas, Fre.map((r, i) => r * r + Fim[i] ** 2));
  return { sigmaT: st.sigma, sigmaW: so.sigma, product: st.sigma * so.sigma, energyT: st.mass, energyW: so.mass / (2 * Math.PI) };
}

/** Inversa de Fourier por cuadratura (regla del trapecio sobre la malla de ω dada). */
export function inverseFromSamples(omegas: number[], Fre: number[], Fim: number[], t: number) {
  let s = 0;
  for (let i = 1; i < omegas.length; i++) {
    const h = omegas[i] - omegas[i - 1];
    const g = (k: number) => Fre[k] * Math.cos(omegas[k] * t) - Fim[k] * Math.sin(omegas[k] * t);
    s += 0.5 * h * (g(i - 1) + g(i));
  }
  return s / (2 * Math.PI);
}
