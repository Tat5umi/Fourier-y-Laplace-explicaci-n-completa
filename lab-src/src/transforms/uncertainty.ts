/**
 * Principio de incertidumbre σ_t·σ_ω ≥ 1/2 (convención F(ω) = ∫ f e^{−iωt} dt, densidades
 * |f|²/‖f‖² y |F|²/‖F‖²). Para f real, |F| es par y la media en ω es 0.
 *
 * Dos cálculos independientes de σ_ω:
 *  (A) identidad de Plancherel: ∫ ω²|F|² dω = 2π ∫ |f′|² dt, así que σ_ω² = ∫|f′|² / ∫|f|².
 *      Exige f′ ∈ L²: si f tiene saltos, σ_ω = ∞.
 *  (B) espectral: momentos de |F(ω)|² calculada por cuadratura en [−Ω, Ω], para Ω creciente.
 *      Si σ_ω(Ω) no se estabiliza al crecer Ω, la dispersión es infinita.
 */
import { integrate } from '../numeric/quad';
import { detectJumps, ctftQuad } from './fourier';
import { linspace } from '../numeric/norms';

type RealFn = (t: number) => number;

function piecewise(fn: (t: number) => number[], cuts: number[]) {
  const acc: number[] = []; let err = 0, evals = 0, ok = true;
  for (let i = 0; i + 1 < cuts.length; i++) {
    if (cuts[i + 1] - cuts[i] < 1e-14) continue;
    const r = integrate(fn, cuts[i], cuts[i + 1], { absTol: 1e-13, relTol: 1e-11, maxEval: 60000 });
    r.value.forEach((v, k) => (acc[k] = (acc[k] ?? 0) + v)); err += r.error; evals += r.evals; ok &&= r.converged;
  }
  return { v: acc, err, evals, ok };
}

/**
 * Derivada con extrapolación de Richardson, usando sólo puntos de [lo, hi] (la pieza donde f es
 * suave): centrada en el interior (error O(h⁴)) y unilateral de 2º orden cerca de los bordes,
 * para no cruzar una esquina.
 */
function deriv(f: RealFn, t: number, h: number, lo = -Infinity, hi = Infinity) {
  if (t - h >= lo && t + h <= hi) { const d = (s: number) => (f(t + s) - f(t - s)) / (2 * s); return (4 * d(h / 2) - d(h)) / 3; }
  const sg = t - lo < hi - t ? 1 : -1;
  const d = (s: number) => (sg * (-3 * f(t) + 4 * f(t + sg * s) - f(t + 2 * sg * s))) / (2 * s);
  return (4 * d(h / 2) - d(h)) / 3;
}

export interface UncertaintyResult {
  energy: number; tMean: number; sigmaT: number;
  sigmaW_deriv: number; productDeriv: number; jumps: number[];
  spectral: { Omega: number; sigmaW: number; captured: number }[]; growth: number; diverges: boolean;
  sigmaW_spec: number; productSpec: number; edge: number; quadOk: boolean; evals: number;
}

export function uncertainty(f: RealFn, a: number, b: number, Omega: number, nOmega = 1601): UncertaintyResult {
  const jumps = detectJumps(f, a, b), cuts = [a, ...jumps, b];
  const m = piecewise((t) => { const v = f(t), v2 = v * v; return [v2, t * v2, t * t * v2]; }, cuts);
  const [E, M1, M2] = m.v;
  if (!(E > 0) || !Number.isFinite(E)) throw new Error('‖f‖₂ = 0 o no es finita en el intervalo: no hay densidad |f|²/‖f‖² que medir.');
  const tMean = M1 / E, sigmaT = Math.sqrt(Math.max(0, M2 / E - tMean * tMean));
  const xs = linspace(a, b, 2001), peak = Math.max(...xs.map((t) => Math.abs(f(t))));
  const edge = Math.max(Math.abs(f(a)), Math.abs(f(b))) / Math.max(1e-300, peak);

  // (A) identidad de la derivada (sólo si no hay saltos)
  let sigmaW_deriv = Infinity, evals = m.evals, ok = m.ok;
  if (!jumps.length) {
    const h = 1e-4 * Math.max(1, b - a);
    // los puntos de no derivabilidad (esquinas) se detectan como saltos de f′ y se integra por piezas
    const kinks = detectJumps((t) => deriv(f, t, h), a + 2 * h, b - 2 * h);
    const pcs = [a, ...kinks, b];
    let r = { v: [0], err: 0, evals: 0, ok: true };
    for (let i = 0; i + 1 < pcs.length; i++) {
      const lo = pcs[i], hi = pcs[i + 1], q = piecewise((t) => { const d = deriv(f, t, Math.min(h, (hi - lo) / 8), lo, hi); return [d * d]; }, [lo, hi]);
      r = { v: [r.v[0] + (q.v[0] ?? 0)], err: r.err + q.err, evals: r.evals + q.evals, ok: r.ok && q.ok };
    }
    sigmaW_deriv = Math.sqrt(r.v[0] / E); evals += r.evals; ok &&= r.ok;
  }

  // (B) espectral, con Ω creciente
  const om = linspace(0, Omega, nOmega), F = ctftQuad(f, a, b, om, jumps);
  const P = om.map((_, i) => F.re[i] ** 2 + F.im[i] ** 2);
  const levels = [Omega / 16, Omega / 8, Omega / 4, Omega / 2, Omega], spectral: UncertaintyResult['spectral'] = [];
  for (const W of levels) {
    let m0 = 0, m2 = 0;
    for (let i = 1; i < om.length && om[i] <= W + 1e-12; i++) { const h = om[i] - om[i - 1]; m0 += 0.5 * h * (P[i - 1] + P[i]); m2 += 0.5 * h * (om[i - 1] ** 2 * P[i - 1] + om[i] ** 2 * P[i]); }
    // |F| par: ∫_{−W}^{W} = 2∫_0^W, el factor se cancela en el cociente; energía capturada vs 2π‖f‖²
    spectral.push({ Omega: W, sigmaW: Math.sqrt(m2 / m0), captured: (2 * m0) / (2 * Math.PI * E) });
  }
  const s1 = spectral[3].sigmaW, s2 = spectral[4].sigmaW, growth = Math.log(s2 / s1) / Math.log(2);
  const diverges = !Number.isFinite(sigmaW_deriv) || growth > 0.25;
  return {
    energy: E, tMean, sigmaT, sigmaW_deriv, productDeriv: sigmaT * sigmaW_deriv, jumps,
    spectral, growth, diverges, sigmaW_spec: s2, productSpec: sigmaT * s2, edge, quadOk: ok && F.converged, evals,
  };
}
