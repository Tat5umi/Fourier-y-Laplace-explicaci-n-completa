/**
 * Integración numérica.
 *
 * - Gauss–Kronrod 7–15 global adaptativo (estrategia de QUADPACK QAG): se subdivide
 *   siempre el subintervalo con mayor error estimado. Estimación del error: |K15 − G7|,
 *   que en la práctica sobrestima el error real para integrandos suaves.
 * - Intervalos semiinfinitos [a, ∞): cambio de variable t = a + x/(1 − x), x ∈ [0, 1).
 * - Reglas compuestas (trapecio, Simpson) y Gauss–Legendre de n puntos para estudiar
 *   órdenes de convergencia. Errores clásicos (f suficientemente suave):
 *     trapecio  E = −(b−a) h² f''(ξ)/12          → O(h²)
 *     Simpson   E = −(b−a) h⁴ f⁽⁴⁾(ξ)/180        → O(h⁴)
 *     Gauss n   exacta para polinomios de grado ≤ 2n − 1
 *   Si f no es suficientemente derivable, el orden baja: el laboratorio de verificación
 *   permite comprobarlo.
 */

// Nodos y pesos de Kronrod (15) y Gauss (7) en [−1, 1]
const XGK = [0.991455371120812639206854697526329, 0.949107912342758524526189684047851, 0.864864423359769072789712788640926,
  0.741531185599394439863864773280788, 0.586087235467691130294144845693013, 0.405845151377397166906606412076961,
  0.207784955007898467600689403773245, 0.0];
const WGK = [0.022935322010529224963732008058970, 0.063092092629978553290700663189204, 0.104790010322250183839876322541518,
  0.140653259715525918745189590510238, 0.169004726639267902826583426598550, 0.190350578064785409913256402421014,
  0.204432940075298892414161999234649, 0.209482141084727828012999174891714];
const WG = [0.129484966168869693270611432679082, 0.279705391489276667901467771423780,
  0.381830050505118944950369775488975, 0.417959183673469387755102040816327];

export type VecFn = (x: number) => number[];

interface Seg { a: number; b: number; val: number[]; err: number }

function gk15(f: VecFn, a: number, b: number): { val: number[]; err: number } {
  const c = 0.5 * (a + b), h = 0.5 * (b - a);
  const fc = f(c), m = fc.length;
  const resK = fc.map((v) => v * WGK[7]);
  const resG = fc.map((v) => v * WG[3]);
  for (let j = 0; j < 7; j++) {
    const dx = h * XGK[j];
    const f1 = f(c - dx), f2 = f(c + dx);
    for (let k = 0; k < m; k++) {
      const s = f1[k] + f2[k];
      resK[k] += WGK[j] * s;
      if (j % 2 === 1) resG[k] += WG[(j - 1) / 2] * s;
    }
  }
  let err = 0;
  const val = resK.map((v, k) => { const e = Math.abs((v - resG[k]) * h); if (e > err) err = e; return v * h; });
  return { val, err };
}

export interface QuadResult {
  value: number[];
  error: number;
  evals: number;
  converged: boolean;
  subintervals: number;
}

/**
 * ∫_a^b f, con f vectorial (por ejemplo [Re, Im]). Para de subdividir cuando el error
 * estimado total es menor que max(absTol, relTol·|I|) o se agota maxEval.
 */
export function integrate(f: VecFn, a: number, b: number, opts: { absTol?: number; relTol?: number; maxEval?: number } = {}): QuadResult {
  const absTol = opts.absTol ?? 1e-12, relTol = opts.relTol ?? 1e-10, maxEval = opts.maxEval ?? 200000;
  if (a === b) return { value: f(a).map(() => 0), error: 0, evals: 1, converged: true, subintervals: 0 };
  const segs: Seg[] = [];
  const first = gk15(f, a, b);
  segs.push({ a, b, ...first });
  let evals = 15;
  const total = () => {
    const v = segs[0].val.map(() => 0); let e = 0;
    for (const s of segs) { s.val.forEach((x, k) => (v[k] += x)); e += s.err; }
    return { v, e };
  };
  let { v, e } = total();
  while (evals < maxEval) {
    const scale = Math.max(...v.map(Math.abs));
    if (e <= Math.max(absTol, relTol * scale)) break;
    let iw = 0;
    for (let i = 1; i < segs.length; i++) if (segs[i].err > segs[iw].err) iw = i;
    const s = segs[iw], mid = 0.5 * (s.a + s.b);
    if (mid <= s.a || mid >= s.b) break; // ya no se puede subdividir en doble precisión
    const L = gk15(f, s.a, mid), Rr = gk15(f, mid, s.b);
    evals += 30;
    segs.splice(iw, 1, { a: s.a, b: mid, ...L }, { a: mid, b: s.b, ...Rr });
    ({ v, e } = total());
  }
  const scale = Math.max(...v.map(Math.abs));
  const ok = e <= Math.max(absTol, relTol * scale) * 10 && v.every(Number.isFinite);
  return { value: v, error: e, evals, converged: ok, subintervals: segs.length };
}

/** ∫_a^∞ f mediante t = a + x/(1−x). Supone que f decae; si no, el resultado no converge y lo informa. */
export function integrateToInfinity(f: VecFn, a: number, opts: { absTol?: number; relTol?: number; maxEval?: number } = {}): QuadResult {
  const g: VecFn = (x) => {
    if (x >= 1) return f(a).map(() => 0);
    const d = 1 - x, t = a + x / d, w = 1 / (d * d);
    return f(t).map((y) => (Number.isFinite(y) ? y * w : y));
  };
  return integrate(g, 0, 1, opts);
}

/** Escalares: atajos. */
export const quad = (f: (x: number) => number, a: number, b: number, o?: Parameters<typeof integrate>[3]) => {
  const r = integrate((x) => [f(x)], a, b, o); return { ...r, value: r.value[0] };
};

// ---------- Reglas compuestas para estudios de convergencia ----------
export function trapezoid(f: (x: number) => number, a: number, b: number, n: number): number {
  const h = (b - a) / n; let s = 0.5 * (f(a) + f(b));
  for (let i = 1; i < n; i++) s += f(a + i * h);
  return s * h;
}
export function simpson(f: (x: number) => number, a: number, b: number, n: number): number {
  if (n % 2) n += 1;
  const h = (b - a) / n; let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

const glCache = new Map<number, { x: number[]; w: number[] }>();
/** Nodos y pesos de Gauss–Legendre por Newton sobre P_n (error en nodos ~1e-15). */
export function gaussLegendreNodes(n: number): { x: number[]; w: number[] } {
  const c = glCache.get(n); if (c) return c;
  const x: number[] = new Array(n), w: number[] = new Array(n);
  for (let i = 0; i < Math.ceil(n / 2); i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5)), pp = 0;
    for (let it = 0; it < 100; it++) {
      let p1 = 1, p2 = 0;
      for (let j = 1; j <= n; j++) { const p3 = p2; p2 = p1; p1 = ((2 * j - 1) * z * p2 - (j - 1) * p3) / j; }
      pp = (n * (z * p1 - p2)) / (z * z - 1);
      const z1 = z; z = z1 - p1 / pp;
      if (Math.abs(z - z1) < 1e-16) break;
    }
    x[i] = -z; x[n - 1 - i] = z;
    w[i] = w[n - 1 - i] = 2 / ((1 - z * z) * pp * pp);
  }
  const r = { x, w }; glCache.set(n, r); return r;
}
export function gaussLegendre(f: (x: number) => number, a: number, b: number, n: number): number {
  const { x, w } = gaussLegendreNodes(n), c = 0.5 * (a + b), h = 0.5 * (b - a);
  let s = 0;
  for (let i = 0; i < n; i++) s += w[i] * f(c + h * x[i]);
  return s * h;
}
