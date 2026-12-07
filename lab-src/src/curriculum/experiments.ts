/**
 * Cálculos de los experimentos de las unidades (funciones puras, probadas en Vitest).
 * Ninguno demuestra nada: producen evidencia finita que la unidad contrasta con la teoría.
 */

// ---------------------------------------------------------------- supremo por bisección
export interface SupFamily { id: string; label: string; tex: string; sup: number; supTex: string; hasMax: boolean;
  /** Oráculo: ¿t es cota superior del conjunto? (decidible a mano para estas familias) */
  isUpper: (t: number) => boolean; lo: number; hi: number; sample: (n: number) => number | null }
export const SUP_FAMILIES: SupFamily[] = [
  { id: 'raiz2', label: '{x > 0 : x² < 2}', tex: 'A=\\{x>0: x^2<2\\}', sup: Math.SQRT2, supTex: '\\sqrt2', hasMax: false,
    isUpper: (t) => t > 0 && t * t >= 2, lo: 1, hi: 2, sample: (n) => { const x = 1 + (n % 1000) / 1000; return x * x < 2 ? x : null; } },
  { id: 'uno', label: '{1 − 1/n : n ≥ 1}', tex: 'A=\\{1-\\tfrac1n: n\\in\\mathbb N\\}', sup: 1, supTex: '1', hasMax: false,
    isUpper: (t) => t >= 1, lo: 0, hi: 2, sample: (n) => 1 - 1 / n },
  { id: 'cociente', label: '{(2n+1)/(n+3) : n ≥ 1}', tex: 'A=\\{\\tfrac{2n+1}{n+3}: n\\in\\mathbb N\\}', sup: 2, supTex: '2', hasMax: false,
    isUpper: (t) => t >= 2, lo: 0, hi: 3, sample: (n) => (2 * n + 1) / (n + 3) },
  { id: 'cubo', label: '{x : x³ < 5}', tex: 'A=\\{x\\in\\mathbb R: x^3<5\\}', sup: Math.cbrt(5), supTex: '\\sqrt[3]5', hasMax: false,
    isUpper: (t) => t * t * t >= 5, lo: 0, hi: 2, sample: (n) => { const x = 2 * (n % 1000) / 1000; return x ** 3 < 5 ? x : null; } },
  { id: 'cerrado', label: '[0, 1] (con máximo)', tex: 'A=[0,1]', sup: 1, supTex: '1', hasMax: true,
    isUpper: (t) => t >= 1, lo: 0, hi: 2, sample: (n) => (n % 101) / 100 },
];

/** Bisección sobre el oráculo «es cota superior»: [lo, hi] con lo no cota y hi cota. */
export function bisectSup(isUpper: (t: number) => boolean, lo: number, hi: number, steps: number) {
  if (isUpper(lo) || !isUpper(hi)) throw new Error('Se necesita lo que NO sea cota superior y hi que SÍ lo sea.');
  const hist: { k: number; lo: number; hi: number; width: number }[] = [{ k: 0, lo, hi, width: hi - lo }];
  for (let k = 1; k <= steps; k++) { const m = 0.5 * (lo + hi); if (isUpper(m)) hi = m; else lo = m; hist.push({ k, lo, hi, width: hi - lo }); }
  return hist;
}
/** Menor k con (hi − lo)/2^k < ε. */
export const stepsFor = (width: number, eps: number) => Math.max(0, Math.ceil(Math.log2(width / eps) - 1e-12));

// ---------------------------------------------------------------- sucesiones
export interface SeqFamily { id: string; label: string; tex: string; a: (n: number) => number; limit: number | null; limitTex: string; Nth?: (eps: number) => number; note: string }
export const SEQ_FAMILIES: SeqFamily[] = [
  { id: 'inv', label: '1/n', tex: 'a_n=\\tfrac1n', a: (n) => 1 / n, limit: 0, limitTex: '0', Nth: (e) => Math.floor(1 / e) + 1, note: 'Por la propiedad arquimediana, N = ⌊1/ε⌋ + 1 sirve.' },
  { id: 'racional', label: '(3n+1)/(2n−5)', tex: 'a_n=\\tfrac{3n+1}{2n-5}', a: (n) => (3 * n + 1) / (2 * n - 5), limit: 1.5, limitTex: '\\tfrac32',
    Nth: (e) => Math.max(3, Math.floor((17 / (2 * e) + 5) / 2) + 1), note: '|aₙ − 3/2| = 17/(2|2n−5|) < ε si n > (17/(2ε) + 5)/2.' },
  { id: 'raiz', label: 'a₁ = 0, aₙ₊₁ = √(2 + aₙ)', tex: 'a_1=0,\\ a_{n+1}=\\sqrt{2+a_n}', a: (() => { const memo = [0, 0]; return (n: number) => { while (memo.length <= n) memo.push(Math.sqrt(2 + memo[memo.length - 1])); return memo[n]; }; })(), limit: 2, limitTex: '2', note: 'Creciente y acotada por 2: converge (teorema de la sucesión monótona); el límite resuelve L = √(2+L).' },
  { id: 'alterna', label: '(−1)ⁿ', tex: 'a_n=(-1)^n', a: (n) => (n % 2 ? -1 : 1), limit: null, limitTex: '\\text{no existe}', note: 'Acotada y no convergente: dos subsucesiones con límites distintos.' },
  { id: 'armonica', label: 'Hₙ = 1 + 1/2 + … + 1/n', tex: 'H_n=\\sum_{k=1}^n\\tfrac1k', a: (() => { const memo = [0]; return (n: number) => { while (memo.length <= n) memo.push(memo[memo.length - 1] + 1 / memo.length); return memo[n]; }; })(), limit: null, limitTex: '+\\infty', note: 'Hₙ₊₁ − Hₙ = 1/(n+1) → 0 y sin embargo Hₙ no es de Cauchy: H₂ₙ − Hₙ ≥ 1/2.' },
  { id: 'sincn', label: 'sin(n)/n', tex: 'a_n=\\tfrac{\\sin n}{n}', a: (n) => Math.sin(n) / n, limit: 0, limitTex: '0', Nth: (e) => Math.floor(1 / e) + 1, note: '|sin n / n| ≤ 1/n: la misma N que para 1/n funciona (comparación).' },
];

/** Último índice n ≤ nMax con |aₙ − L| ≥ ε (0 si no hay): estimación empírica de N(ε). */
export function lastExceedance(a: (n: number) => number, L: number, eps: number, nMax: number) {
  let last = 0; for (let n = 1; n <= nMax; n++) if (Math.abs(a(n) - L) >= eps) last = n; return last;
}
/** Oscilación de la cola: máx_{m,n ∈ [N, nMax]} |aₘ − aₙ| = máx − mín en la ventana. */
export function tailOscillation(a: (n: number) => number, N: number, nMax: number) {
  let mx = -Infinity, mn = Infinity; for (let n = N; n <= nMax; n++) { const v = a(n); if (v > mx) mx = v; if (v < mn) mn = v; } return mx - mn;
}

// ---------------------------------------------------------------- series
export interface SeriesFamily { id: string; label: string; tex: string; term: (k: number) => number; sum: number | null; sumTex: string; note: string }
export const SERIES_FAMILIES: SeriesFamily[] = [
  { id: 'geom', label: 'Σ (1/2)ᵏ', tex: '\\sum_{k\\ge0}2^{-k}', term: (k) => 2 ** -(k - 1), sum: 2, sumTex: '2', note: 'Geométrica de razón 1/2: sₙ = 2 − 2^{1−n}.' },
  { id: 'harm', label: 'Σ 1/k (armónica)', tex: '\\sum_{k\\ge1}\\tfrac1k', term: (k) => 1 / k, sum: null, sumTex: '+\\infty', note: 'El término general tiende a 0 y la serie diverge, pero como log n: muy despacio.' },
  { id: 'p2', label: 'Σ 1/k²', tex: '\\sum_{k\\ge1}\\tfrac1{k^2}', term: (k) => 1 / (k * k), sum: Math.PI ** 2 / 6, sumTex: '\\tfrac{\\pi^2}6', note: 'Converge (comparación telescópica). El valor π²/6 sale de Parseval o de Fourier, no de este experimento.' },
  { id: 'altharm', label: 'Σ (−1)ᵏ⁺¹/k', tex: '\\sum_{k\\ge1}\\tfrac{(-1)^{k+1}}k', term: (k) => (k % 2 ? 1 : -1) / k, sum: Math.LN2, sumTex: '\\ln 2', note: 'Condicionalmente convergente (Leibniz): reordenándola se obtiene cualquier suma.' },
];
export function partialSums(term: (k: number) => number, n: number) { const s: number[] = []; let acc = 0; for (let k = 1; k <= n; k++) { acc += term(k); s.push(acc); } return s; }

/**
 * Reordenación de Riemann (cota: |tₙ − x| ≤ término con el que se cruzó x por última vez) de la armónica alternada hacia `target`: se toman positivos 1, 1/3, 1/5…
 * hasta pasar el objetivo, luego negativos −1/2, −1/4… hasta quedar debajo, y así.
 * Devuelve las sumas parciales y el orden de los términos usados.
 */
export function riemannRearrangement(target: number, n: number) {
  let p = 1, q = 2, s = 0, crossTerm = Infinity; const sums: number[] = [], terms: number[] = [], bound: number[] = [];
  for (let i = 0; i < n; i++) {
    const before = s;
    if (s <= target) { s += 1 / p; terms.push(p); p += 2; } else { s -= 1 / q; terms.push(-q); q += 2; }
    // Si este término cruzó el objetivo, la distancia queda acotada por él; entre cruces sólo disminuye.
    if ((before - target) * (s - target) <= 0) crossTerm = 1 / Math.abs(terms[i]);
    sums.push(s); bound.push(crossTerm);
  }
  return { sums, terms, bound };
}

// ---------------------------------------------------------------- métricas en ℝⁿ y en C[0,1]
/** ‖v‖_p = (Σ|vᵢ|ᵖ)^{1/p}; p = ∞ da el máximo. Para 0 < p < 1 la fórmula no es una norma (se usa para mostrarlo). */
export function pNorm(v: number[], p: number) {
  if (p === Infinity) return v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  return Math.pow(v.reduce((s, x) => s + Math.abs(x) ** p, 0), 1 / p);
}
export const pDist = (x: number[], y: number[], p: number) => pNorm(x.map((xi, i) => xi - y[i]), p);
/** Frontera de {v ∈ ℝ²: ‖v‖_p ≤ 1}, en polares: en la dirección u el radio es 1/‖u‖_p. */
export function unitSphere(p: number, n = 361) {
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < n; i++) { const t = (2 * Math.PI * i) / (n - 1), u = [Math.cos(t), Math.sin(t)], r = 1 / pNorm(u, p); xs.push(r * u[0]); ys.push(r * u[1]); }
  return { xs, ys };
}
/**
 * Busca en una rejilla de ℝ² la terna que más viola la desigualdad triangular de d_p:
 * máx d(x,z) / (d(x,y) + d(y,z)). Un cociente > 1 es una violación; ≤ 1 en la rejilla no prueba nada.
 */
export function triangleWorst(p: number, grid = [-1, -0.5, 0, 0.5, 1]) {
  const pts: number[][] = []; for (const a of grid) for (const b of grid) pts.push([a, b]);
  let best = { ratio: 0, x: pts[0], y: pts[0], z: pts[0] };
  for (const x of pts) for (const z of pts) { const dxz = pDist(x, z, p); if (dxz === 0) continue;
    for (const y of pts) { const r = dxz / (pDist(x, y, p) + pDist(y, z, p)); if (r > best.ratio) best = { ratio: r, x, y, z }; } }
  return best;
}
/** Tienda Tₙ(x) = máx(0, 1 − n|x − 1/2|) en [0,1] (n ≥ 2). */
export const tent = (n: number) => (x: number) => Math.max(0, 1 - n * Math.abs(x - 0.5));
/** Distancias de Tₙ a la función 0 en C[0,1]: d₁ = 1/n, d₂ = √(2/(3n)), d∞ = 1 (exactas); aquí se integran numéricamente. */
export function tentDistances(n: number, N = 20001) {
  const f = tent(n), h = 1 / (N - 1); let s1 = 0, s2 = 0, sup = 0;
  for (let i = 0; i < N; i++) { const v = Math.abs(f(i * h)), w = i === 0 || i === N - 1 ? 0.5 : 1; s1 += w * v; s2 += w * v * v; sup = Math.max(sup, v); }
  return { d1: s1 * h, d2: Math.sqrt(s2 * h), dInf: sup };
}

// ---------------------------------------------------------------- módulo de continuidad y δ(ε)
export interface UCFamily { id: string; label: string; tex: string; f: (x: number) => number; dom: (a: number) => [number, number]; usesA: boolean;
  uc: boolean; deltaExact?: (eps: number, a: number) => number; note: string }
export const UC_FAMILIES: UCFamily[] = [
  { id: 'cuad', label: 'x² en [0, 10]', tex: 'f(x)=x^2\\ \\text{en}\\ [0,10]', f: (x) => x * x, dom: () => [0, 10], usesA: false, uc: true,
    deltaExact: (e) => (e >= 100 ? 10 : 10 - Math.sqrt(100 - e)), note: 'Uniformemente continua en [0, 10] (compacto); en todo ℝ no lo es: δ(ε) dependería de cuán lejos esté x.' },
  { id: 'inv', label: '1/x en [a, 1]', tex: 'f(x)=\\tfrac1x\\ \\text{en}\\ [a,1]', f: (x) => 1 / x, dom: (a) => [a, 1], usesA: true, uc: false,
    deltaExact: (e, a) => (e * a >= 1 ? 1 - a : Math.min(1 - a, (e * a * a) / (1 - e * a))), note: 'δ(ε) = εa²/(1 − εa) → 0 cuando a → 0: en (0, 1] no hay un δ común.' },
  { id: 'raiz', label: '√x en [0, 1]', tex: 'f(x)=\\sqrt x\\ \\text{en}\\ [0,1]', f: Math.sqrt, dom: () => [0, 1], usesA: false, uc: true,
    deltaExact: (e) => (e >= 1 ? 1 : e * e), note: 'Uniformemente continua sin ser Lipschitz: δ(ε) = ε², no proporcional a ε.' },
  { id: 'sin1x', label: 'sin(1/x) en [a, 1]', tex: 'f(x)=\\sin\\tfrac1x\\ \\text{en}\\ [a,1]', f: (x) => Math.sin(1 / x), dom: (a) => [a, 1], usesA: true, uc: false,
    note: 'Acotada y continua en (0, 1], pero no uniformemente continua: oscila entre −1 y 1 en intervalos cada vez más cortos.' },
  { id: 'xsin1x', label: 'x·sin(1/x) en [a, 1]', tex: 'f(x)=x\\sin\\tfrac1x\\ \\text{en}\\ [a,1]', f: (x) => x * Math.sin(1 / x), dom: (a) => [a, 1], usesA: true, uc: true,
    note: 'Se extiende con continuidad a [0, 1] (vale 0 en 0): es uniformemente continua en (0, 1]; δ(ε) no se anula al bajar a.' },
];

/**
 * Módulo de continuidad muestreado ω(δ) ≈ máx |f(x+t) − f(x)| con x en una rejilla agrupada cerca del extremo izquierdo
 * (xᵢ = a + (b − a)(i/n)³, y la rejilla simétrica agrupada en b) y t ∈ {δ/m, …, δ}. Subestima el ω verdadero (sólo mira finitos pares).
 */
export function modulusOfContinuity(f: (x: number) => number, a: number, b: number, delta: number, nx = 1200, nt = 30) {
  let w = 0;
  // Dos pasadas: rejilla agrupada en el extremo izquierdo mirando a la derecha, y en el derecho mirando a la izquierda.
  for (const side of [1, -1]) for (let i = 0; i <= nx; i++) {
    const x = side > 0 ? a + (b - a) * (i / nx) ** 3 : b - (b - a) * (i / nx) ** 3, fx = f(x);
    for (let j = 1; j <= nt; j++) { const y = side > 0 ? Math.min(b, x + (delta * j) / nt) : Math.max(a, x - (delta * j) / nt), d = Math.abs(f(y) - fx); if (d > w) w = d; }
  }
  return w;
}
/** Mayor δ con ω(δ) < ε (bisección geométrica); si ω(b − a) < ε, cualquier δ sirve y se devuelve b − a. */
export function deltaFor(f: (x: number) => number, a: number, b: number, eps: number, iters = 45, nx = 1200, nt = 30) {
  const L = b - a, w = (d: number) => modulusOfContinuity(f, a, b, d, nx, nt); if (w(L) < eps) return { delta: L, all: true };
  let lo = 1e-14, hi = L;
  for (let k = 0; k < iters; k++) { const m = Math.sqrt(lo * hi); if (w(m) < eps) lo = m; else hi = m; }
  return { delta: lo, all: false };
}

// ---------------------------------------------------------------- convergencia puntual frente a uniforme
export interface UFamily { id: string; label: string; tex: string; fn: (n: number, x: number) => number; limit: (x: number) => number; limitTex: string;
  a: number; b: number; uniform: boolean; supExact: (n: number) => number; supAttained: boolean; intExact?: (n: number) => number; limitInt?: number; note: string }
export const U_FAMILIES: UFamily[] = [
  { id: 'xn', label: 'xⁿ en [0, 1]', tex: 'f_n(x)=x^n\\ \\text{en}\\ [0,1]', fn: (n, x) => x ** n, limit: (x) => (x < 1 ? 0 : 1), limitTex: '\\mathbf 1_{\\{1\\}}', a: 0, b: 1, uniform: false,
    supExact: () => 1, supAttained: false, intExact: (n) => 1 / (n + 1), limitInt: 0, note: 'Límite discontinuo: la convergencia no puede ser uniforme (teorema 9.2). El supremo 1 no se alcanza: se acerca cuando x → 1⁻, y la rejilla lo subestima.' },
  { id: 'xn09', label: 'xⁿ en [0, 0,9]', tex: 'f_n(x)=x^n\\ \\text{en}\\ [0,\\,0{,}9]', fn: (n, x) => x ** n, limit: () => 0, limitTex: '0', a: 0, b: 0.9, uniform: true,
    supExact: (n) => 0.9 ** n, supAttained: true, note: 'Lejos de x = 1 la convergencia sí es uniforme: sup = 0,9ⁿ → 0.' },
  { id: 'xn1mx', label: 'xⁿ(1 − x) en [0, 1]', tex: 'f_n(x)=x^n(1-x)', fn: (n, x) => x ** n * (1 - x), limit: () => 0, limitTex: '0', a: 0, b: 1, uniform: true,
    supExact: (n) => n ** n / (n + 1) ** (n + 1), supAttained: true, note: 'El factor (1 − x) «apaga» el problema en x = 1: sup = nⁿ/(n+1)ⁿ⁺¹ ≤ 1/(n+1).' },
  { id: 'joroba', label: 'n·x·e⁻ⁿˣ en [0, 1]', tex: 'f_n(x)=nx\\,e^{-nx}', fn: (n, x) => n * x * Math.exp(-n * x), limit: () => 0, limitTex: '0', a: 0, b: 1, uniform: false,
    supExact: () => 1 / Math.E, supAttained: true, note: 'Límite continuo (0) y aun así no uniforme: una joroba de altura 1/e que se desplaza hacia 0. La continuidad del límite no implica uniformidad.' },
  { id: 'apostol2', label: 'n²x(1 − x)ⁿ en [0, 1]', tex: 'f_n(x)=n^2x(1-x)^n', fn: (n, x) => n * n * x * (1 - x) ** n, limit: () => 0, limitTex: '0', a: 0, b: 1, uniform: false,
    supExact: (n) => (n * n / (n + 1)) * (n / (n + 1)) ** n, supAttained: true, intExact: (n) => (n * n) / ((n + 1) * (n + 2)), limitInt: 0,
    note: 'Ejemplo 2 de Apostol §9.2: fₙ → 0 en cada punto y ∫fₙ → 1 ≠ 0 = ∫ lím fₙ.' },
  { id: 'senn', label: 'sin(nx)/√n en [0, π]', tex: 'f_n(x)=\\tfrac{\\sin nx}{\\sqrt n}', fn: (n, x) => Math.sin(n * x) / Math.sqrt(n), limit: () => 0, limitTex: '0', a: 0, b: Math.PI, uniform: true,
    supExact: (n) => 1 / Math.sqrt(n), supAttained: true, note: 'Ejemplo 3 de Apostol §9.2: converge uniformemente a 0, pero fₙ′(x) = √n cos(nx) no converge. La uniformidad no permite derivar término a término.' },
];
/** sup_{x en la rejilla} |fₙ(x) − f(x)|: cota inferior del supremo verdadero. */
export function supDistance(fam: UFamily, n: number, N = 4001) {
  let s = 0; for (let i = 0; i < N; i++) { const x = fam.a + ((fam.b - fam.a) * i) / (N - 1), d = Math.abs(fam.fn(n, x) - fam.limit(x)); if (d > s) s = d; } return s;
}
/** ∫ₐᵇ fₙ por Simpson compuesto con N (impar) nodos. */
export function integralSimpson(g: (x: number) => number, a: number, b: number, N = 4001) {
  const h = (b - a) / (N - 1); let s = g(a) + g(b); for (let i = 1; i < N - 1; i++) s += (i % 2 ? 4 : 2) * g(a + i * h); return (s * h) / 3;
}
/** Primer n ≤ nMax con sup|fₙ − f| < ε (calculado con la fórmula exacta), o null. */
export function firstUniformN(fam: UFamily, eps: number, nMax = 100000) { for (let n = 1; n <= nMax; n++) if (fam.supExact(n) < eps) return n; return null; }

// ---------------------------------------------------------------- cociente incremental (derivada numérica)
export interface DiffFamily { id: string; label: string; tex: string; f: (x: number) => number; x0: number; deriv: number | null; d2: number | null; note: string }
export const DIFF_FAMILIES: DiffFamily[] = [
  { id: 'sen', label: 'sin x en x₀ = 1', tex: 'f(x)=\\sin x,\\ x_0=1', f: Math.sin, x0: 1, deriv: Math.cos(1), d2: -Math.sin(1), note: 'Derivable con f″ acotada: el error del cociente hacia adelante es ≈ |f″|h/2 hasta que el redondeo domina.' },
  { id: 'exp', label: 'eˣ en x₀ = 0', tex: 'f(x)=e^x,\\ x_0=0', f: Math.exp, x0: 0, deriv: 1, d2: 1, note: 'Mismo comportamiento: truncamiento O(h), redondeo O(ε_máq/h).' },
  { id: 'x2sin', label: 'x²·sin(1/x) en x₀ = 0', tex: 'f(x)=x^2\\sin\\tfrac1x,\\ f(0)=0', f: (x) => (x === 0 ? 0 : x * x * Math.sin(1 / x)), x0: 0, deriv: 0, d2: null, note: 'f′(0) = 0 existe (el cociente es h·sin(1/h)), pero f′ no es continua en 0.' },
  { id: 'abs', label: '|x| en x₀ = 0', tex: 'f(x)=|x|,\\ x_0=0', f: Math.abs, x0: 0, deriv: null, d2: null, note: 'Los cocientes por la derecha valen 1 y por la izquierda −1: no hay derivada, aunque el cociente centrado valga 0.' },
];
export const forwardQuotient = (f: (x: number) => number, x: number, h: number) => (f(x + h) - f(x)) / h;
export const centeredQuotient = (f: (x: number) => number, x: number, h: number) => (f(x + h) - f(x - h)) / (2 * h);
/** Tabla de cocientes para h = 10^{-1}, …, 10^{-kMax}. */
export function quotientTable(fam: DiffFamily, kMax = 15) {
  return Array.from({ length: kMax }, (_, i) => { const h = 10 ** -(i + 1); return { h, fwd: forwardQuotient(fam.f, fam.x0, h), bwd: forwardQuotient(fam.f, fam.x0, -h), ctr: centeredQuotient(fam.f, fam.x0, h) }; });
}

// ---------------------------------------------------------------- sumas superiores e inferiores
export interface RFamily { id: string; label: string; tex: string; a: number; b: number; f: (x: number) => number;
  /** ínf y sup exactos de f en [u, v] */ infSup: (u: number, v: number) => [number, number]; integral: number | null; note: string }
/** Menor denominador q tal que algún p/q está en [u, v]. */
export function minDenominator(u: number, v: number, qMax = 100000) { for (let q = 1; q <= qMax; q++) if (Math.ceil(u * q - 1e-12) <= Math.floor(v * q + 1e-12)) return q; return Infinity; }
export const R_FAMILIES: RFamily[] = [
  { id: 'cuad', label: 'x² en [0, 1]', tex: 'f(x)=x^2', a: 0, b: 1, f: (x) => x * x, infSup: (u, v) => [u * u, v * v], integral: 1 / 3, note: 'Creciente: U − L = (f(1) − f(0))·(1/n) = 1/n exactamente.' },
  { id: 'sen', label: 'sin x en [0, π]', tex: 'f(x)=\\sin x', a: 0, b: Math.PI, f: Math.sin,
    infSup: (u, v) => { const lo = Math.min(Math.sin(u), Math.sin(v)); const hi = u <= Math.PI / 2 && Math.PI / 2 <= v ? 1 : Math.max(Math.sin(u), Math.sin(v)); return [lo, hi]; }, integral: 2, note: 'Continua: integrable (Heine controla la oscilación en cada subintervalo).' },
  { id: 'salto', label: 'escalón en [0, 1] (salto en 1/√2)', tex: 'f=\\mathbf 1_{[1/\\sqrt2,\\,1]}', a: 0, b: 1, f: (x) => (x >= Math.SQRT1_2 ? 1 : 0),
    infSup: (u, v) => [u >= Math.SQRT1_2 ? 1 : 0, v >= Math.SQRT1_2 ? 1 : 0], integral: 1 - Math.SQRT1_2, note: 'Una discontinuidad: sólo el subintervalo que contiene el salto aporta a U − L, que vale 1/n.' },
  { id: 'thomae', label: 'Thomae en [0, 1]', tex: 'f(p/q)=\\tfrac1q,\\ f(\\text{irracional})=0', a: 0, b: 1, f: (x) => 0,
    infSup: (u, v) => [0, 1 / minDenominator(u, v)], integral: 0, note: 'Discontinua en cada racional y continua en cada irracional; integrable con integral 0. El sup en cada subintervalo es 1/q con q el menor denominador presente (cálculo exacto).' },
  { id: 'dirichlet', label: 'Dirichlet 𝟏_ℚ en [0, 1]', tex: 'f=\\mathbf 1_{\\mathbb Q}', a: 0, b: 1, f: () => 0,
    infSup: () => [0, 1], integral: null, note: 'Todo subintervalo tiene racionales e irracionales: U = 1 y L = 0 para toda partición. No es integrable Riemann.' },
];
/** Sumas inferior y superior para la partición uniforme de n subintervalos (ínf y sup exactos). */
export function darbouxSums(fam: RFamily, n: number) {
  const h = (fam.b - fam.a) / n; let L = 0, U = 0;
  for (let k = 0; k < n; k++) { const [m, M] = fam.infSup(fam.a + k * h, fam.a + (k + 1) * h); L += m * h; U += M * h; }
  return { L, U };
}

// ---------------------------------------------------------------- intercambio de límites
export interface IFamily { id: string; label: string; tex: string; a: number; b: number; fn: (n: number, x: number) => number; dfn: (n: number, x: number) => number;
  f: (x: number) => number; g: (x: number) => number; intF: number;
  supF: (n: number) => number; intN: (n: number) => number; supD: ((n: number) => number) | null; verdict: string }
export const I_FAMILIES: IFamily[] = [
  { id: 'suave', label: 'sin(nx)/n² en [0, π]', tex: 'f_n=\\tfrac{\\sin nx}{n^2}', a: 0, b: Math.PI, fn: (n, x) => Math.sin(n * x) / (n * n), dfn: (n, x) => Math.cos(n * x) / n,
    f: () => 0, g: () => 0, intF: 0, supF: (n) => 1 / (n * n), intN: (n) => (1 - Math.cos(n * Math.PI)) / (n ** 3), supD: (n) => 1 / n, verdict: 'fₙ → 0 y fₙ′ → 0 uniformemente: se puede integrar y derivar en el límite.' },
  { id: 'senn', label: 'sin(nx)/√n en [0, π]', tex: 'f_n=\\tfrac{\\sin nx}{\\sqrt n}', a: 0, b: Math.PI, fn: (n, x) => Math.sin(n * x) / Math.sqrt(n), dfn: (n, x) => Math.sqrt(n) * Math.cos(n * x),
    f: () => 0, g: () => 0, intF: 0, supF: (n) => 1 / Math.sqrt(n), intN: (n) => (1 - Math.cos(n * Math.PI)) / n ** 1.5, supD: null, verdict: 'fₙ → 0 uniformemente, pero fₙ′(0) = √n → ∞: las derivadas no convergen.' },
  { id: 'lorentz', label: 'x/(1 + n²x²) en [−1, 1]', tex: 'f_n=\\tfrac{x}{1+n^2x^2}', a: -1, b: 1, fn: (n, x) => x / (1 + n * n * x * x), dfn: (n, x) => (1 - n * n * x * x) / (1 + n * n * x * x) ** 2,
    f: () => 0, g: (x) => (x === 0 ? 1 : 0), intF: 0, supF: (n) => 1 / (2 * n), intN: () => 0, supD: () => 1,
    verdict: 'fₙ → 0 uniformemente; fₙ′ converge puntualmente a g = 𝟏_{0}, que no es f′ = 0 en x = 0. Las derivadas convergen, pero no uniformemente.' },
  { id: 'joroba', label: 'n²x(1 − x)ⁿ en [0, 1]', tex: 'f_n=n^2x(1-x)^n', a: 0, b: 1, fn: (n, x) => n * n * x * (1 - x) ** n, dfn: (n, x) => n * n * (1 - x) ** (n - 1) * (1 - (n + 1) * x),
    f: () => 0, g: () => 0, intF: 0, supF: (n) => (n * n / (n + 1)) * (n / (n + 1)) ** n, intN: (n) => (n * n) / ((n + 1) * (n + 2)), supD: null, verdict: 'fₙ → 0 puntualmente y ∫fₙ → 1: no se puede intercambiar límite e integral.' },
  { id: 'xn', label: 'xⁿ en [0, 1]', tex: 'f_n=x^n', a: 0, b: 1, fn: (n, x) => x ** n, dfn: (n, x) => n * x ** (n - 1),
    f: (x) => (x < 1 ? 0 : 1), g: (x) => (x < 1 ? 0 : Infinity), intF: 0, supF: () => 1, intN: (n) => 1 / (n + 1), supD: null, verdict: 'No hay convergencia uniforme y aun así ∫fₙ = 1/(n+1) → 0 = ∫f: la uniformidad es suficiente, no necesaria.' },
];
/** sup en rejilla de |fₙ − f| y de |fₙ′ − g| (ignorando puntos donde g es infinita) e integral por Simpson. */
export function interchangeStats(fam: IFamily, n: number, N = 4001) {
  let sF = 0, sD = 0;
  for (let i = 0; i < N; i++) { const x = fam.a + ((fam.b - fam.a) * i) / (N - 1); sF = Math.max(sF, Math.abs(fam.fn(n, x) - fam.f(x))); const g = fam.g(x); if (Number.isFinite(g)) sD = Math.max(sD, Math.abs(fam.dfn(n, x) - g)); }
  return { supF: sF, supD: sD, integral: integralSimpson((x) => fam.fn(n, x), fam.a, fam.b, N) };
}
