/**
 * Normas, errores y órdenes de convergencia sobre mallas uniformes.
 * Las normas L¹ y L² se aproximan con la regla del trapecio en la malla dada,
 * así que su precisión depende de la resolución (se informa junto al resultado).
 */
export function normL1(y: ArrayLike<number>, h: number) { let s = 0; for (let i = 0; i < y.length; i++) s += (i === 0 || i === y.length - 1 ? 0.5 : 1) * Math.abs(y[i]); return s * h; }
export function normL2(y: ArrayLike<number>, h: number) { let s = 0; for (let i = 0; i < y.length; i++) s += (i === 0 || i === y.length - 1 ? 0.5 : 1) * y[i] * y[i]; return Math.sqrt(s * h); }
export function normInf(y: ArrayLike<number>) { let m = 0; for (let i = 0; i < y.length; i++) m = Math.max(m, Math.abs(y[i])); return m; }

export interface ErrorReport { abs: number; rel: number; L1: number; L2: number; Linf: number; relL2: number }
export function compare(approx: ArrayLike<number>, exact: ArrayLike<number>, h: number): ErrorReport {
  const d = Array.from(approx, (v, i) => v - exact[i]);
  const L2 = normL2(d, h), ref = normL2(exact, h), Linf = normInf(d), refInf = normInf(exact);
  return { abs: Linf, rel: refInf > 0 ? Linf / refInf : Linf, L1: normL1(d, h), L2, Linf, relL2: ref > 0 ? L2 / ref : L2 };
}

/**
 * Orden empírico p en err ≈ C·N^(−p): pendiente de mínimos cuadrados de log(err) contra log(N).
 * Se ignoran errores no positivos o al nivel del redondeo (< 1e-14).
 */
export function convergenceOrder(Ns: number[], errs: number[]): { p: number; C: number; used: number } {
  const pts = Ns.map((n, i) => [Math.log(n), Math.log(errs[i])]).filter((q, i) => errs[i] > 1e-14 && Number.isFinite(q[1]));
  if (pts.length < 2) return { p: NaN, C: NaN, used: pts.length };
  const mx = pts.reduce((s, q) => s + q[0], 0) / pts.length, my = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  let num = 0, den = 0;
  for (const [x, y] of pts) { num += (x - mx) * (y - my); den += (x - mx) ** 2; }
  const slope = num / den;
  return { p: -slope, C: Math.exp(my - slope * mx), used: pts.length };
}

export const linspace = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

/** Derivada central con extrapolación de Richardson (error O(h⁴)). */
export function derivative(f: (x: number) => number, x: number, h = 1e-3) {
  const d = (k: number) => (f(x + k) - f(x - k)) / (2 * k);
  return (4 * d(h / 2) - d(h)) / 3;
}

/** Interpolación lineal en una malla ordenada. */
export function interp1(xs: ArrayLike<number>, ys: ArrayLike<number>, x: number) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
  const t = (x - xs[lo]) / (xs[hi] - xs[lo]);
  return ys[lo] * (1 - t) + ys[hi] * t;
}

export function timeIt<T>(fn: () => T): { value: T; ms: number } {
  const t0 = performance.now(); const value = fn(); return { value, ms: performance.now() - t0 };
}
