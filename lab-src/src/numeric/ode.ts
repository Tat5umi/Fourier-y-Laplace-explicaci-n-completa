/**
 * Integradores de EDO y' = F(t, y), y ∈ ℝ^m.
 * - rk4: Runge–Kutta clásico de paso fijo, error global O(h⁴).
 * - dopri5: Dormand–Prince 5(4) con control de paso (el método de ode45 de MATLAB y de
 *   scipy RK45). Error local estimado con la diferencia entre los órdenes 5 y 4.
 * Fundamento: Boyce y DiPrima, §8.3–8.4 (Runge–Kutta); existencia y unicidad en
 * Rosenlicht, cap. VIII (aproximaciones sucesivas).
 */
export type RHS = (t: number, y: number[]) => number[];
export interface OdeResult { t: number[]; y: number[][]; steps: number; rejected: number; ok: boolean; message?: string }

export function rk4(F: RHS, y0: number[], t0: number, t1: number, n: number): OdeResult {
  const h = (t1 - t0) / n, m = y0.length;
  const T = [t0], Y = [y0.slice()];
  let y = y0.slice(), t = t0;
  const add = (a: number[], b: number[], k: number) => a.map((v, i) => v + k * b[i]);
  for (let i = 0; i < n; i++) {
    const k1 = F(t, y), k2 = F(t + h / 2, add(y, k1, h / 2)), k3 = F(t + h / 2, add(y, k2, h / 2)), k4 = F(t + h, add(y, k3, h));
    const ny = new Array(m);
    for (let j = 0; j < m; j++) ny[j] = y[j] + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
    y = ny; t = t0 + (i + 1) * h; T.push(t); Y.push(y);
  }
  const ok = Y.every((v) => v.every(Number.isFinite));
  return { t: T, y: Y, steps: n, rejected: 0, ok, message: ok ? undefined : 'La solución se volvió infinita o no numérica.' };
}

// Tabla de Butcher de Dormand–Prince
const c = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const A = [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]];
const b5 = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0];
const b4 = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40];

export function dopri5(F: RHS, y0: number[], t0: number, t1: number,
  opts: { rtol?: number; atol?: number; hmax?: number; maxSteps?: number; output?: number[] } = {}): OdeResult {
  const rtol = opts.rtol ?? 1e-9, atol = opts.atol ?? 1e-12, hmax = opts.hmax ?? (t1 - t0) / 10, maxSteps = opts.maxSteps ?? 200000;
  const m = y0.length;
  let t = t0, y = y0.slice(), h = Math.min(hmax, (t1 - t0) / 100);
  const T = [t], Y = [y.slice()];
  let steps = 0, rejected = 0;
  const outs = opts.output ? [...opts.output].sort((a, b) => a - b) : null;
  let oi = 0;
  if (outs) { T.length = 0; Y.length = 0; while (oi < outs.length && outs[oi] <= t0) { T.push(outs[oi]); Y.push(y.slice()); oi++; } }
  while (t < t1 && steps < maxSteps) {
    if (t + h > t1) h = t1 - t;
    const K: number[][] = [];
    for (let s = 0; s < 7; s++) {
      const ys = y.slice();
      for (let j = 0; j < s; j++) { const a = A[s][j]; if (a) for (let i = 0; i < m; i++) ys[i] += h * a * K[j][i]; }
      K.push(F(t + c[s] * h, ys));
    }
    const y5 = y.slice(), y4 = y.slice();
    for (let s = 0; s < 7; s++) for (let i = 0; i < m; i++) { y5[i] += h * b5[s] * K[s][i]; y4[i] += h * b4[s] * K[s][i]; }
    let err = 0;
    for (let i = 0; i < m; i++) { const sc = atol + rtol * Math.max(Math.abs(y[i]), Math.abs(y5[i])); err = Math.max(err, Math.abs(y5[i] - y4[i]) / sc); }
    if (!Number.isFinite(err)) return { t: T, y: Y, steps, rejected, ok: false, message: 'La solución explotó (valores no finitos).' };
    if (err <= 1) {
      const tn = t + h;
      if (outs) {
        // salida densa lineal-cúbica sencilla: interpolación de Hermite con las pendientes K[0] y K[6]
        while (oi < outs.length && outs[oi] <= tn + 1e-14) {
          const th = (outs[oi] - t) / h, h00 = 2 * th ** 3 - 3 * th ** 2 + 1, h10 = th ** 3 - 2 * th ** 2 + th, h01 = -2 * th ** 3 + 3 * th ** 2, h11 = th ** 3 - th ** 2;
          T.push(outs[oi]); Y.push(y.map((v, i) => h00 * v + h10 * h * K[0][i] + h01 * y5[i] + h11 * h * K[6][i])); oi++;
        }
      } else { T.push(tn); Y.push(y5.slice()); }
      t = tn; y = y5; steps++;
    } else rejected++;
    const fac = err === 0 ? 5 : Math.min(5, Math.max(0.2, 0.9 * Math.pow(err, -0.2)));
    h = Math.min(hmax, h * fac);
    if (h < 1e-14 * Math.max(1, Math.abs(t))) return { t: T, y: Y, steps, rejected, ok: false, message: 'El paso se volvió demasiado pequeño (posible singularidad o rigidez).' };
  }
  const ok = t >= t1 - 1e-12;
  return { t: T, y: Y, steps, rejected, ok, message: ok ? undefined : 'Se alcanzó el máximo de pasos.' };
}
