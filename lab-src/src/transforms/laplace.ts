/**
 * Transformada de Laplace numérica e inversión.
 *
 * F(s) = ∫_0^∞ f(t) e^{−st} dt  (unilateral). Existe para Re s > σ_c si f es continua a
 * trozos y de orden exponencial (Schiff §1.2–1.4; Boyce §6.1). Numéricamente no podemos
 * probar la existencia: se estima la tasa de crecimiento de f y se compara la integral
 * truncada en T y en 2T. Si no se estabiliza, se informa que no converge.
 *
 * Inversión (se comparan entre sí en el laboratorio de verificación):
 *   - Residuos (F racional): f(t) = Σ Res(F(s)e^{st}, p_k), cada residuo calculado como
 *     integral de contorno sobre una circunferencia pequeña alrededor del polo, con la regla
 *     del trapecio (convergencia geométrica para integrandos analíticos en el anillo).
 *     Vale para polos de cualquier multiplicidad. Fundamento: teorema de los residuos
 *     (Brown y Churchill §53–54; Apostol, Análisis §16.22, §16.26).
 *   - Talbot fijo (Abate y Valkó, 2004): deforma la recta de Bromwich en un contorno
 *     s(θ) = rθ(cot θ + i), r = 2M/(5t), que hace decaer e^{st}. Requiere evaluar F en ℂ y
 *     que las singularidades no estén lejos del eje real negativo.
 *   - Gaver–Stehfest: sólo usa F en reales s = k ln2/t. Muy preciso para f suaves y no
 *     oscilantes; falla para funciones oscilantes (es un contraejemplo útil).
 *   - Bromwich por serie de Fourier (Dubner–Abate/Durbin): trapecio sobre Re s = γ,
 *     f(t) ≈ (e^{γt}/T)[F(γ)/2 + Σ_{k=1}^{K} Re(F(γ + ikπ/T) e^{ikπt/T})], 0 < t < 2T.
 */
import { type Cx, mul, exp as cexp, add, scale, div, abs } from '../core/complex';
import { integrateToInfinity, integrate } from '../numeric/quad';
import { clusterRoots, polyRoots, horner } from '../numeric/roots';

export type RealFn = (t: number) => number;
export type CxFn = (s: Cx) => Cx;

/**
 * Estima σ tal que |f(t)| ≲ C e^{σt} ajustando la envolvente de log|f| en [T/2, T].
 * Señala crecimiento superexponencial (sin orden exponencial: no hay transformada)
 * cuando la pendiente sigue creciendo entre [T/4, T/2] y [T/2, T].
 */
export function growthRate(f: RealFn, T = 40): { sigma: number; superExp: boolean } {
  // si hay desbordes, se reduce T hasta que log|f| sea finito en toda la ventana
  for (let k = 0; k < 30; k++) { let ok = true; for (let i = 0; i <= 20; i++) if (!Number.isFinite(Math.log(Math.abs(f((T * i) / 20)) || 1e-300))) { ok = false; break; } if (ok) break; T *= 0.7; }
  const slope = (a: number, b: number): number => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 40; i++) { const t = a + ((b - a) * i) / 40, v = Math.abs(f(t)); if (v > 0 && Number.isFinite(v)) pts.push([t, Math.log(v)]); }
    if (pts.length < 5) return -Infinity;
    const env = pts.filter((p, i) => i === 0 || i === pts.length - 1 || (p[1] >= pts[i - 1][1] && p[1] >= pts[i + 1][1]));
    const use = env.length >= 3 ? env : pts;
    const mx = use.reduce((q, p) => q + p[0], 0) / use.length, my = use.reduce((q, p) => q + p[1], 0) / use.length;
    let num = 0, den = 0; for (const [x, y] of use) { num += (x - mx) * (y - my); den += (x - mx) ** 2; }
    return num / den;
  };
  const s1 = slope(T / 4, T / 2), sigma = slope(T / 2, T);
  const superExp = Number.isFinite(s1) && sigma > 1 && sigma > 1.5 * Math.max(s1, 0.1);
  return { sigma, superExp };
}

export interface LaplacePoint { s: Cx; F: Cx; error: number; converged: boolean }

/** F(s) numérico para un s complejo. */
export function laplaceAt(f: RealFn, s: Cx, breakpoints: number[] = []): LaplacePoint {
  const g = (t: number) => { const v = f(t); if (v === 0) return [0, 0]; const e = cexp([-s[0] * t, -s[1] * t]); return [v * e[0], v * e[1]]; };
  const pts = [0, ...breakpoints.filter((b) => b > 0).sort((a, b) => a - b)];
  let re = 0, im = 0, err = 0, ok = true;
  for (let i = 0; i < pts.length - 1; i++) {
    const r = integrate(g, pts[i], pts[i + 1], { absTol: 1e-12, relTol: 1e-10 });
    re += r.value[0]; im += r.value[1]; err += r.error; ok = ok && r.converged;
  }
  const r = integrateToInfinity(g, pts[pts.length - 1], { absTol: 1e-12, relTol: 1e-10, maxEval: 300000 });
  re += r.value[0]; im += r.value[1]; err += r.error; ok = ok && r.converged;
  return { s, F: [re, im], error: err, converged: ok && Number.isFinite(re) && Number.isFinite(im) };
}

/** Integral truncada ∫_0^T f e^{−σt} para mostrar convergencia o divergencia. */
export function truncatedLaplace(f: RealFn, sigma: number, Ts: number[]) {
  return Ts.map((T) => integrate((t) => [f(t) * Math.exp(-sigma * t)], 0, T, { absTol: 1e-12, relTol: 1e-10 }).value[0]);
}

// ---------------- Inversión ----------------

/** Talbot fijo (Abate–Valkó). M ≈ 16–64; precisión ~10^(−0.6M) en aritmética exacta, limitada por el redondeo. */
export function talbot(F: CxFn, t: number, M = 32): number {
  if (t <= 0) return NaN;
  const r = (2 * M) / (5 * t);
  let sum = 0.5 * Math.exp(r * t) * F([r, 0])[0];
  for (let k = 1; k < M; k++) {
    const th = (k * Math.PI) / M, cot = Math.cos(th) / Math.sin(th);
    const s: Cx = [r * th * cot, r * th];
    const sigma = th + (th * cot - 1) * cot;
    const term = mul(mul(cexp(scale(s, t)), F(s)), [1, sigma]);
    sum += term[0];
  }
  return (r / M) * sum;
}

const stehCache = new Map<number, number[]>();
export function stehfestWeights(N: number): number[] {
  const c = stehCache.get(N); if (c) return c;
  const fact = (n: number) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  const V: number[] = [], H = N / 2;
  for (let k = 1; k <= N; k++) {
    let s = 0;
    for (let j = Math.floor((k + 1) / 2); j <= Math.min(k, H); j++)
      s += (Math.pow(j, H) * fact(2 * j)) / (fact(H - j) * fact(j) * fact(j - 1) * fact(k - j) * fact(2 * j - k));
    V.push(Math.pow(-1, k + H) * s);
  }
  stehCache.set(N, V); return V;
}
/** Gaver–Stehfest con N par (óptimo ≈ 14–18 en doble precisión). Usa sólo F real. */
export function stehfest(F: CxFn, t: number, N = 16): number {
  if (t <= 0) return NaN;
  const V = stehfestWeights(N), a = Math.LN2 / t;
  let s = 0;
  for (let k = 1; k <= N; k++) s += V[k - 1] * F([k * a, 0])[0];
  return a * s;
}

/** Bromwich discretizado (Dubner–Abate). gamma a la derecha de todas las singularidades; válido para 0 < t < 2T. */
export function bromwichFourier(F: CxFn, t: number, opts: { gamma?: number; T?: number; K?: number } = {}): number {
  const T = opts.T ?? Math.max(2 * t, 1), K = opts.K ?? 2000, gamma = opts.gamma ?? 1;
  let s = 0.5 * F([gamma, 0])[0];
  for (let k = 1; k <= K; k++) {
    const w = (k * Math.PI) / T, Fv = F([gamma, w]);
    s += Fv[0] * Math.cos(w * t) - Fv[1] * Math.sin(w * t);
  }
  return (Math.exp(gamma * t) / T) * s;
}

export interface Pole { p: Cx; mult: number }
/** Polos de una función racional N(s)/D(s) dada por coeficientes reales (mayor a menor). */
export function polesOf(den: number[]): Pole[] {
  return clusterRoots(polyRoots(den.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult }));
}

/**
 * Residuo de F(s)e^{st} en p por integral de contorno:
 *   Res = (1/2πi)∮ F(s)e^{st} ds ≈ (1/M) Σ_k F(p + ρe^{iθ_k}) e^{(p+ρe^{iθ_k})t} ρe^{iθ_k}.
 * ρ debe ser menor que la distancia al polo más cercano.
 */
export function contourResidue(F: CxFn, p: Cx, t: number, rho: number, M = 256): Cx {
  let acc: Cx = [0, 0];
  for (let k = 0; k < M; k++) {
    const th = (2 * Math.PI * (k + 0.5)) / M, d: Cx = [rho * Math.cos(th), rho * Math.sin(th)];
    const s = add(p, d);
    acc = add(acc, mul(mul(F(s), cexp(scale(s, t))), d));
  }
  return scale(acc, 1 / M);
}

/** f(t) = Σ residuos (F racional propia, polos dados). */
export function inverseByResidues(F: CxFn, poles: Pole[], t: number): number {
  let s: Cx = [0, 0];
  poles.forEach((P, i) => {
    let dmin = Infinity;
    poles.forEach((Q, j) => { if (j !== i) dmin = Math.min(dmin, abs([P.p[0] - Q.p[0], P.p[1] - Q.p[1]])); });
    const rho = Math.min(0.3 * (Number.isFinite(dmin) ? dmin : 1), 0.25);
    s = add(s, contourResidue(F, P.p, t, rho));
  });
  return s[0];
}

/** Residuos simbólicos-numéricos de N/D en polos simples: N(p)/D'(p). */
export function simpleResidue(num: number[], den: number[], p: Cx): Cx {
  const n = horner(num.map((c) => [c, 0] as Cx), p).p, d = horner(den.map((c) => [c, 0] as Cx), p).dp;
  return div(n, d);
}

/**
 * Fracciones parciales de una F racional con polos conocidos, por coeficientes de Laurent:
 *   a_{−j} = (1/2πi)∮ F(s)(s − p)^{j−1} ds,   j = 1..m
 * y entonces f(t) = Σ_p e^{pt} Σ_{j=1}^{m} a_{−j} t^{j−1}/(j−1)!.
 * Es una forma cerrada exacta en su estructura; sus coeficientes son numéricos (≈1e−13).
 */
export interface PFTerm { p: Cx; mult: number; coeffs: Cx[] }
export function partialFractions(F: CxFn, poles: Pole[], M = 512): PFTerm[] {
  return poles.map((P, i) => {
    let dmin = Infinity;
    poles.forEach((Q, j) => { if (j !== i) dmin = Math.min(dmin, abs([P.p[0] - Q.p[0], P.p[1] - Q.p[1]])); });
    const rho = Math.min(0.3 * (Number.isFinite(dmin) ? dmin : 1), 0.25);
    const coeffs: Cx[] = [];
    for (let j = 1; j <= P.mult; j++) {
      let acc: Cx = [0, 0];
      for (let k = 0; k < M; k++) {
        const th = (2 * Math.PI * (k + 0.5)) / M, d: Cx = [rho * Math.cos(th), rho * Math.sin(th)];
        let dj: Cx = [1, 0]; for (let q = 0; q < j; q++) dj = mul(dj, d);
        acc = add(acc, mul(F(add(P.p, d)), dj));
      }
      coeffs.push(scale(acc, 1 / M));
    }
    return { p: P.p, mult: P.mult, coeffs };
  });
}

const fmt = (x: number) => { const v = Math.abs(x) < 1e-12 ? 0 : x; return Number(v.toPrecision(10)).toString(); };

/** Expresión real f(t) (texto math.js y TeX) a partir de las fracciones parciales. */
export function closedForm(terms: PFTerm[]): { text: string; tex: string } {
  const parts: string[] = [], tex: string[] = [];
  const fact = (n: number) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  // En LaTeX se muestran 6 cifras significativas (el texto evaluable conserva todas).
  const ft = (x: number) => { const r = Number(x.toPrecision(6)); return Object.is(r, -0) ? '0' : String(r).replace(/e\+?(-?\d+)$/, '\\cdot 10^{$1}'); };
  const w = (b: number) => (Math.abs(b - 1) < 1e-9 ? '' : ft(b));
  for (const T of terms) {
    const [a, b] = T.p;
    if (b < -1e-9) continue; // el conjugado se suma con su pareja
    const real = Math.abs(b) <= 1e-9;
    T.coeffs.forEach((c, j) => {
      const k = j, kf = fact(k);
      const tpow = k === 0 ? '' : k === 1 ? 't*' : `t^${k}*`, tpowTex = k === 0 ? '' : k === 1 ? 't\\,' : `t^{${k}}\\,`;
      const ex = Math.abs(a) < 1e-12 ? '' : `exp(${fmt(a)}*t)*`, exTex = Math.abs(a) < 1e-12 ? '' : `e^{${Math.abs(a + 1) < 1e-9 ? '-' : w(a)}t}\\,`;
      if (real) {
        const C = c[0] / kf; if (Math.abs(C) < 1e-12) return;
        parts.push(`(${fmt(C)})*${tpow}${ex}1`); tex.push(`${ft(C)}\\,${tpowTex}${exTex}`);
      } else {
        const A = (2 * c[0]) / kf, B = (-2 * c[1]) / kf;
        if (Math.abs(A) < 1e-12 && Math.abs(B) < 1e-12) return;
        parts.push(`${tpow}${ex}((${fmt(A)})*cos(${fmt(b)}*t)+(${fmt(B)})*sin(${fmt(b)}*t))`);
        tex.push(`${tpowTex}${exTex}\\left(${ft(A)}\\cos ${w(b)}t ${B < 0 ? '-' : '+'} ${ft(Math.abs(B))}\\sin ${w(b)}t\\right)`);
      }
    });
  }
  return { text: parts.length ? parts.join(' + ') : '0', tex: tex.length ? tex.join(' + ').replace(/\+ -/g, '- ') : '0' };
}
