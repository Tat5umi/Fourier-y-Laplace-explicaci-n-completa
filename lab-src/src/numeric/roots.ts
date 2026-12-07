/**
 * Raíces.
 * - polyRoots: Aberth–Ehrlich (todas las raíces complejas simultáneamente, convergencia
 *   cúbica para raíces simples). Las raíces múltiples convergen más lento y aparecen como
 *   cúmulos; clusterRoots las agrupa y estima la multiplicidad.
 * - brent: raíz real en un intervalo con cambio de signo (garantizada).
 */
import { type Cx, add, sub, mul, div, abs } from '../core/complex';

/** Evalúa p(z) y p'(z) por Horner; coef de mayor a menor grado. */
export function horner(coef: Cx[], z: Cx): { p: Cx; dp: Cx } {
  let p: Cx = coef[0], dp: Cx = [0, 0];
  for (let i = 1; i < coef.length; i++) { dp = add(mul(dp, z), p); p = add(mul(p, z), coef[i]); }
  return { p, dp };
}

export function polyRoots(coefIn: Cx[], tol = 1e-14, maxIt = 500): Cx[] {
  let coef = coefIn.slice();
  while (coef.length > 1 && abs(coef[0]) === 0) coef = coef.slice(1);
  const n = coef.length - 1;
  if (n < 1) return [];
  const lead = coef[0];
  coef = coef.map((c) => div(c, lead));
  // cota de Cauchy para el radio inicial
  const R = 1 + Math.max(...coef.slice(1).map(abs));
  let z: Cx[] = Array.from({ length: n }, (_, k) => {
    const th = (2 * Math.PI * k) / n + 0.4;
    return [R * 0.5 * Math.cos(th), R * 0.5 * Math.sin(th)] as Cx;
  });
  for (let it = 0; it < maxIt; it++) {
    let maxCorr = 0;
    const nz = z.map((zi, i) => {
      const { p, dp } = horner(coef, zi);
      if (abs(p) === 0) return zi;
      const ratio = div(p, dp);
      let s: Cx = [0, 0];
      for (let j = 0; j < n; j++) if (j !== i) s = add(s, div([1, 0], sub(zi, z[j])));
      const w = div(ratio, sub([1, 0], mul(ratio, s)));
      maxCorr = Math.max(maxCorr, abs(w) / Math.max(1, abs(zi)));
      return sub(zi, w);
    });
    z = nz;
    if (maxCorr < tol) break;
  }
  return z;
}

export interface RootCluster { z: Cx; mult: number; spread: number }
/** Agrupa raíces cercanas (raíces múltiples numéricas) y promedia el cúmulo. */
export function clusterRoots(roots: Cx[], relTol = 1e-4): RootCluster[] {
  const used = new Array(roots.length).fill(false), out: RootCluster[] = [];
  for (let i = 0; i < roots.length; i++) {
    if (used[i]) continue;
    const group = [roots[i]]; used[i] = true;
    for (let j = i + 1; j < roots.length; j++) {
      if (!used[j] && abs(sub(roots[i], roots[j])) <= relTol * Math.max(1, abs(roots[i]))) { group.push(roots[j]); used[j] = true; }
    }
    const zc: Cx = [group.reduce((s, g) => s + g[0], 0) / group.length, group.reduce((s, g) => s + g[1], 0) / group.length];
    const spread = Math.max(...group.map((g) => abs(sub(g, zc))));
    out.push({ z: [Math.abs(zc[0]) < 1e-12 ? 0 : zc[0], Math.abs(zc[1]) < 1e-12 ? 0 : zc[1]], mult: group.length, spread });
  }
  return out;
}

/** Método de Brent (raíz real con cambio de signo garantizado). */
export function brent(f: (x: number) => number, a: number, b: number, tol = 1e-14, maxIt = 200): number {
  let fa = f(a), fb = f(b);
  if (fa * fb > 0) throw new Error('Brent: f(a) y f(b) tienen el mismo signo.');
  if (Math.abs(fa) < Math.abs(fb)) { [a, b] = [b, a]; [fa, fb] = [fb, fa]; }
  let c = a, fc = fa, mflag = true, d = 0;
  for (let i = 0; i < maxIt; i++) {
    if (fb === 0 || Math.abs(b - a) < tol) return b;
    let s: number;
    if (fa !== fc && fb !== fc) s = (a * fb * fc) / ((fa - fb) * (fa - fc)) + (b * fa * fc) / ((fb - fa) * (fb - fc)) + (c * fa * fb) / ((fc - fa) * (fc - fb));
    else s = b - (fb * (b - a)) / (fb - fa);
    const cond = (s - (3 * a + b) / 4) * (s - b) > 0 || (mflag && Math.abs(s - b) >= Math.abs(b - c) / 2) || (!mflag && Math.abs(s - b) >= Math.abs(c - d) / 2);
    if (cond) { s = (a + b) / 2; mflag = true; } else mflag = false;
    const fs = f(s); d = c; c = b; fc = fb;
    if (fa * fs < 0) { b = s; fb = fs; } else { a = s; fa = fs; }
    if (Math.abs(fa) < Math.abs(fb)) { [a, b] = [b, a]; [fa, fb] = [fb, fa]; }
  }
  return b;
}
