/**
 * Experimentos de la fase XIII-C (funciones puras, probadas en Vitest).
 * - modos de convergencia de la serie de Fourier sobre una misma función;
 * - comparación de métodos de inversión numérica de Laplace, con y sin ruido.
 * Ninguno demuestra nada: dan evidencia finita que la unidad contrasta con los teoremas.
 */
import type { Cx } from '../core/complex';
import { talbot, stehfest, bromwichFourier, type CxFn } from '../transforms/laplace';
import { noisyF } from '../transforms/noisy';
import { heat2D, wave2D, femPoisson2D, FEM_PROBLEMS, maxDiff, type Grid } from '../core/edp2d';

// ================================================================ modos de convergencia
export interface ModeFamily {
  id: string; label: string; tex: string;
  /** valor de f (para saltos, el promedio f*; ±Infinity si no está acotada) */
  f: (x: number) => number;
  /** suma parcial simétrica S_N f(x) */
  S: (N: number, x: number) => number;
  /** ‖f − S_N f‖₂² normalizado, exacto por Parseval (cola de la serie) */
  l2tail2: (N: number) => number;
  /** puntos singulares (saltos o singularidades) en (−π, π] */
  singular: number[];
  bounded: boolean;
  note: string;
}
const ZETA2 = Math.PI ** 2 / 6, ODD2 = Math.PI ** 2 / 8, ODD4 = Math.PI ** 4 / 96;
const oddSum = (N: number, p: number) => { let s = 0; for (let k = 1; k <= N; k += 2) s += 1 / k ** p; return s; };
const allSum = (N: number, p: number) => { let s = 0; for (let k = 1; k <= N; k++) s += 1 / k ** p; return s; };

export const MODE_FAMILIES: ModeFamily[] = [
  {
    id: 'triangular', label: 'onda triangular |x|', tex: 'f(x)=|x|',
    f: (x) => Math.abs(x),
    S: (N, x) => { let s = Math.PI / 2; for (let k = 1; k <= N; k += 2) s -= (4 / Math.PI) * Math.cos(k * x) / (k * k); return s; },
    l2tail2: (N) => (8 / Math.PI ** 2) * Math.max(0, ODD4 - oddSum(N, 4)),
    singular: [0, Math.PI], bounded: true,
    note: 'continua y primitiva de $\\operatorname{sgn}\\in L^2$: coeficientes sumables, convergencia uniforme (teorema de la unidad).',
  },
  {
    id: 'cuadrada', label: 'onda cuadrada sgn x', tex: 'f(x)=\\operatorname{sgn}x',
    f: (x) => (x === 0 || Math.abs(x) === Math.PI ? 0 : Math.sign(x)),
    S: (N, x) => { let s = 0; for (let k = 1; k <= N; k += 2) s += (4 / Math.PI) * Math.sin(k * x) / k; return s; },
    l2tail2: (N) => (8 / Math.PI ** 2) * Math.max(0, ODD2 - oddSum(N, 2)),
    singular: [0, Math.PI], bounded: true,
    note: 'converge en $L^2$ y en todo punto (a $f^*$, por Dini), pero $\\sup|f-S_Nf|\\ge 1$ para todo $N$: no uniformemente.',
  },
  {
    id: 'log', label: 'singularidad logarítmica', tex: 'f(x)=-\\log|2\\sin\\tfrac x2|=\\sum_{n\\ge1}\\tfrac{\\cos nx}n',
    f: (x) => (Math.abs(Math.sin(x / 2)) < 1e-300 ? Infinity : -Math.log(Math.abs(2 * Math.sin(x / 2)))),
    S: (N, x) => { let s = 0; for (let n = 1; n <= N; n++) s += Math.cos(n * x) / n; return s; },
    l2tail2: (N) => 0.5 * Math.max(0, ZETA2 - allSum(N, 2)),
    singular: [0], bounded: false,
    note: 'en $L^2$ pero no acotada: converge en $L^2$ y fuera de $0$, y $S_Nf(0)=1+\\tfrac12+\\dots+\\tfrac1N\\to\\infty$.',
  },
];

export interface ModeRow { N: number; point: number; sAt: number; supAll: number; supAway: number; l2: number; l1: number }
/**
 * Errores de la suma parcial S_N f en cuatro sentidos.
 * point: |f(x₀) − S_N f(x₀)| (con f* en un salto; ∞ si f(x₀) = ∞);
 * supAll: sup en una malla de (−π, π] refinada cerca de las singularidades (∞ si f no es acotada);
 * supAway: sup en {x : dist(x, singularidades) ≥ δ};
 * l2: ‖f − S_N f‖₂ normalizada, exacta por Parseval; l1: ‖f − S_N f‖₁ normalizada, punto medio.
 */
export function modeErrors(fam: ModeFamily, Ns: number[], x0: number, delta = 0.5, grid = 2000): ModeRow[] {
  const xs: number[] = [];
  for (let i = 1; i <= grid; i++) xs.push(-Math.PI + (2 * Math.PI * i) / grid);
  for (const c of fam.singular) for (let j = 1; j <= 12; j++) { const h = 10 ** (-j / 2); xs.push(c - h > -Math.PI ? c - h : c - h + 2 * Math.PI, c + h > Math.PI ? c + h - 2 * Math.PI : c + h); }
  const dist = (x: number) => Math.min(...fam.singular.map((c) => { const d = Math.abs(x - c) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); }));
  const mid = Array.from({ length: 4000 }, (_, i) => -Math.PI + (2 * Math.PI * (i + 0.5)) / 4000);
  return Ns.map((N) => {
    let supAll = 0, supAway = 0;
    for (const x of xs) {
      const fx = fam.f(x); if (!Number.isFinite(fx)) continue;
      const e = Math.abs(fx - fam.S(N, x));
      supAll = Math.max(supAll, e);
      if (dist(x) >= delta) supAway = Math.max(supAway, e);
    }
    let l1 = 0; for (const x of mid) l1 += Math.abs(fam.f(x) - fam.S(N, x)); l1 /= mid.length;
    const fx0 = fam.f(x0), sAt = fam.S(N, x0);
    return { N, point: Number.isFinite(fx0) ? Math.abs(fx0 - sAt) : Infinity, sAt, supAll: fam.bounded ? supAll : Infinity, supAway, l2: Math.sqrt(fam.l2tail2(N)), l1 };
  });
}
/** Pendiente de mínimos cuadrados de log(err) frente a log(N) (orden observado, con signo). */
export function logSlope(Ns: number[], errs: number[]) {
  const P = Ns.map((N, i) => [Math.log(N), Math.log(errs[i])]).filter(([, y]) => Number.isFinite(y));
  const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n;
  return P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / P.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
}

// ================================================================ inversión numérica de Laplace
const cdiv = (a: Cx, b: Cx): Cx => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cmul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const csqrt = (a: Cx): Cx => { const r = Math.hypot(a[0], a[1]), re = Math.sqrt((r + a[0]) / 2), im = Math.sign(a[1] || 1) * Math.sqrt(Math.max(0, (r - a[0]) / 2)); return [re, im]; };
const cexp = (a: Cx): Cx => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; };

export interface InvFamily { id: string; label: string; Ftex: string; ftex: string; F: CxFn; f: (t: number) => number; ts: number[]; note: string }
export const INV_FAMILIES: InvFamily[] = [
  { id: 'exp', label: 'exponencial', Ftex: '\\frac1{s+1}', ftex: 'e^{-t}', F: (s) => cdiv([1, 0], [s[0] + 1, s[1]]), f: (t) => Math.exp(-t), ts: [0.5, 1, 2, 5], note: 'regular, no oscila, polo en el eje real negativo: el caso favorable para todos.' },
  { id: 'raiz', label: 'raíz (corte de rama)', Ftex: '\\frac1{\\sqrt s}', ftex: '\\frac1{\\sqrt{\\pi t}}', F: (s) => cdiv([1, 0], csqrt(s)), f: (t) => 1 / Math.sqrt(Math.PI * t), ts: [0.5, 1, 2, 5], note: 'singularidad de rama en el eje negativo: Talbot la encierra; Bromwich converge despacio porque $F$ decae como $|s|^{-1/2}$.' },
  { id: 'seno', label: 'seno', Ftex: '\\frac1{s^2+1}', ftex: '\\sin t', F: (s) => cdiv([1, 0], [s[0] * s[0] - s[1] * s[1] + 1, 2 * s[0] * s[1]]), f: (t) => Math.sin(t), ts: [0.5, 1, 2, 5], note: 'oscilante, polos en $\\pm i$: Stehfest y Gaver usan sólo $F$ en el eje real y no «ven» la oscilación.' },
  { id: 'salto', label: 'escalón retardado', Ftex: '\\frac{e^{-s}}s', ftex: 'H(t-1)', F: (s) => cdiv(cexp([-s[0], -s[1]]), s), f: (t) => (t > 1 ? 1 : t < 1 ? 0 : 0.5), ts: [0.5, 1.5, 3, 5], note: 'discontinua en $t=1$: los métodos convergen fuera del salto, pero lentamente cerca de él.' },
  { id: 'resonante', label: 'oscilación amortiguada rápida', Ftex: '\\frac1{(s+1)^2+100}', ftex: '\\frac{e^{-t}\\sin10t}{10}', F: (s) => cdiv([1, 0], cmul([s[0] + 1, s[1] - 10], [s[0] + 1, s[1] + 10])), f: (t) => (Math.exp(-t) * Math.sin(10 * t)) / 10, ts: [0.5, 1, 2, 5], note: 'polos en $-1\\pm 10i$, lejos del eje real: el contorno de Talbot puede no encerrarlos para $t$ grande.' },
];

export type InvMethod = 'talbot' | 'stehfest' | 'gaver' | 'bromwich';
export const INV_METHODS: { id: InvMethod; label: string; uses: string }[] = [
  { id: 'talbot', label: 'Talbot (M = 32)', uses: 'F en un contorno complejo' },
  { id: 'stehfest', label: 'Gaver–Stehfest (N = 16)', uses: 'F en el eje real' },
  { id: 'gaver', label: 'Gaver sin acelerar (n = 8)', uses: 'F en el eje real' },
  { id: 'bromwich', label: 'Bromwich discretizado (K = 2000)', uses: 'F en la recta Re s = γ' },
];

/** Aproximación de Gaver f_n(t) = a (2n)!/(n!(n−1)!) Σ (−1)^k C(n,k) F((n+k)a), a = ln2/t. */
export function gaver(F: CxFn, t: number, n: number): number {
  const a = Math.LN2 / t;
  let c = a; for (let i = n + 1; i <= 2 * n; i++) c *= i; for (let i = 2; i <= n - 1; i++) c /= i;  // a·(2n)!/(n!(n−1)!)
  let binom = 1, s = 0;
  for (let k = 0; k <= n; k++) { s += (k % 2 ? -1 : 1) * binom * F([(n + k) * a, 0])[0]; binom = (binom * (n - k)) / (k + 1); }
  return c * s;
}
/** Peor amplificación del ruido del funcional de Gaver: a (2n)!/(n!(n−1)!) 2ⁿ. */
export function gaverAmplification(t: number, n: number) { let c = Math.LN2 / t; for (let i = n + 1; i <= 2 * n; i++) c *= i; for (let i = 2; i <= n - 1; i++) c /= i; return c * 2 ** n; }

export function invert(m: InvMethod, F: CxFn, t: number): number {
  return m === 'talbot' ? talbot(F, t, 32) : m === 'stehfest' ? stehfest(F, t, 16) : m === 'gaver' ? gaver(F, t, 8) : bromwichFourier(F, t, { gamma: 1, T: Math.max(2 * t, 1) * 4, K: 2000 });
}
/** Error máximo (absoluto) en los t de la familia, con ruido relativo eps (media sobre semillas). */
export function inversionError(fam: InvFamily, m: InvMethod, eps: number, seeds = [1, 2, 3]) {
  const runs = (eps ? seeds : [0]).map((sd) => {
    const F = eps ? noisyF(fam.F, eps, sd) : fam.F;
    const e = fam.ts.map((t) => Math.abs(invert(m, F, t) - fam.f(t)));
    return e.some((x) => !Number.isFinite(x)) ? Infinity : Math.max(...e);   // NaN/∞: el método no es aplicable
  });
  return runs.reduce((a, b) => a + b, 0) / runs.length;
}
export function inversionTable(eps: number) {
  return INV_FAMILIES.map((fam) => ({ fam: fam.id, errs: Object.fromEntries(INV_METHODS.map((m) => [m.id, inversionError(fam, m.id, eps)])) as Record<InvMethod, number> }));
}

// ================================================================ estudios de malla en 2D (XIII-D)

const M1 = (x: number, y: number) => Math.sin(Math.PI * x) * Math.sin(Math.PI * y);
const M2 = (x: number, y: number) => Math.sin(3 * Math.PI * x) * Math.sin(2 * Math.PI * y);
/** Dato de dos modos: la solución exacta es una suma de dos términos (sin truncar ninguna serie). */
export const twoModes = (x: number, y: number) => M1(x, y) + 0.5 * M2(x, y);
export function twoModesExact(kind: 'calor' | 'ondas', N: number, t: number): Grid {
  const a1 = kind === 'calor' ? Math.exp(-2 * Math.PI ** 2 * t) : Math.cos(Math.PI * Math.SQRT2 * t);
  const a2 = kind === 'calor' ? Math.exp(-13 * Math.PI ** 2 * t) : Math.cos(Math.PI * Math.sqrt(13) * t);
  return Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (__, j) => a1 * M1(i / N, j / N) + 0.5 * a2 * M2(i / N, j / N)));
}
export interface MeshRow { N: number; h: number; heat: number; wave: number; waveL2: number; femL2: number; femH1: number; femNod: number }
/** Norma L² discreta de la diferencia en los nodos interiores: (h² Σ (a−b)²)^{1/2}. */
export const l2hDiff = (a: number[][], b: number[][]) => { const N = a.length - 1; let s = 0; for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) s += (a[i][j] - b[i][j]) ** 2; return Math.sqrt(s) / N; };
/** Errores en la norma del máximo nodal (calor con s fijo, ondas con ν fijo), L² discreta de las ondas (la norma del teorema nu-onda-2d) y de elementos finitos (L², H¹, nodal). */
export function meshStudy(Ns = [8, 16, 32, 64], s = 0.2, Th = 0.02, nu = 0.5, Tw = 0.5, femId = 'seno'): MeshRow[] {
  const P = FEM_PROBLEMS.find((p) => p.id === femId)!;
  return Ns.map((N) => {
    const hr = heat2D(twoModes, N, s, Th), wr = wave2D(twoModes, N, nu, Tw), fr = femPoisson2D(P, N);
    const we = twoModesExact('ondas', N, wr.t);
    return { N, h: 1 / N, heat: maxDiff(hr.u, twoModesExact('calor', N, hr.t)), wave: maxDiff(wr.u, we), waveL2: l2hDiff(wr.u, we), femL2: fr.eL2, femH1: fr.eH1, femNod: fr.eNod };
  });
}
/** Órdenes observados log₂(e(h)/e(h/2)) entre filas consecutivas. */
export const observedOrders = (errs: number[]) => errs.slice(1).map((e, i) => Math.log2(errs[i] / e));
