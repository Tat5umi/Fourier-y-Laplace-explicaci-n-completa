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
  { id: 'sincn', label: 'sen(n)/n', tex: 'a_n=\\tfrac{\\sin n}{n}', a: (n) => Math.sin(n) / n, limit: 0, limitTex: '0', Nth: (e) => Math.floor(1 / e) + 1, note: '|sen n / n| ≤ 1/n: la misma N que para 1/n funciona (comparación).' },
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
  { id: 'sin1x', label: 'sen(1/x) en [a, 1]', tex: 'f(x)=\\sin\\tfrac1x\\ \\text{en}\\ [a,1]', f: (x) => Math.sin(1 / x), dom: (a) => [a, 1], usesA: true, uc: false,
    note: 'Acotada y continua en (0, 1], pero no uniformemente continua: oscila entre −1 y 1 en intervalos cada vez más cortos.' },
  { id: 'xsin1x', label: 'x·sen(1/x) en [a, 1]', tex: 'f(x)=x\\sin\\tfrac1x\\ \\text{en}\\ [a,1]', f: (x) => x * Math.sin(1 / x), dom: (a) => [a, 1], usesA: true, uc: true,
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
  { id: 'senn', label: 'sen(nx)/√n en [0, π]', tex: 'f_n(x)=\\tfrac{\\sin nx}{\\sqrt n}', fn: (n, x) => Math.sin(n * x) / Math.sqrt(n), limit: () => 0, limitTex: '0', a: 0, b: Math.PI, uniform: true,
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
  { id: 'sen', label: 'sen x en x₀ = 1', tex: 'f(x)=\\sin x,\\ x_0=1', f: Math.sin, x0: 1, deriv: Math.cos(1), d2: -Math.sin(1), note: 'Derivable con f″ acotada: el error del cociente hacia adelante es ≈ |f″|h/2 hasta que el redondeo domina.' },
  { id: 'exp', label: 'eˣ en x₀ = 0', tex: 'f(x)=e^x,\\ x_0=0', f: Math.exp, x0: 0, deriv: 1, d2: 1, note: 'Mismo comportamiento: truncamiento O(h), redondeo O(ε_máq/h).' },
  { id: 'x2sin', label: 'x²·sen(1/x) en x₀ = 0', tex: 'f(x)=x^2\\sin\\tfrac1x,\\ f(0)=0', f: (x) => (x === 0 ? 0 : x * x * Math.sin(1 / x)), x0: 0, deriv: 0, d2: null, note: 'f′(0) = 0 existe (el cociente es h·sen(1/h)), pero f′ no es continua en 0.' },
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
  { id: 'sen', label: 'sen x en [0, π]', tex: 'f(x)=\\sin x', a: 0, b: Math.PI, f: Math.sin,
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
  { id: 'suave', label: 'sen(nx)/n² en [0, π]', tex: 'f_n=\\tfrac{\\sin nx}{n^2}', a: 0, b: Math.PI, fn: (n, x) => Math.sin(n * x) / (n * n), dfn: (n, x) => Math.cos(n * x) / n,
    f: () => 0, g: () => 0, intF: 0, supF: (n) => 1 / (n * n), intN: (n) => (1 - Math.cos(n * Math.PI)) / (n ** 3), supD: (n) => 1 / n, verdict: 'fₙ → 0 y fₙ′ → 0 uniformemente: se puede integrar y derivar en el límite.' },
  { id: 'senn', label: 'sen(nx)/√n en [0, π]', tex: 'f_n=\\tfrac{\\sin nx}{\\sqrt n}', a: 0, b: Math.PI, fn: (n, x) => Math.sin(n * x) / Math.sqrt(n), dfn: (n, x) => Math.sqrt(n) * Math.cos(n * x),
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

// ---------------------------------------------------------------- series de potencias
export interface PFamily { id: string; label: string; tex: string; a: (n: number) => number; f: (x: number) => number; R: number; note: string }
const fact = (n: number) => { let p = 1; for (let k = 2; k <= n; k++) p *= k; return p; };
export const P_FAMILIES: PFamily[] = [
  { id: 'geo', label: '1/(1 − x) = Σ xⁿ', tex: '\\tfrac1{1-x}=\\sum x^n', a: () => 1, f: (x) => 1 / (1 - x), R: 1, note: 'Radio 1: diverge en x = ±1 (el término general no tiende a 0).' },
  { id: 'log', label: 'ln(1 + x) = Σ (−1)ⁿ⁺¹xⁿ/n', tex: '\\ln(1+x)=\\sum_{n\\ge1}\\tfrac{(-1)^{n+1}}n x^n', a: (n) => (n === 0 ? 0 : (-1) ** (n + 1) / n), f: (x) => Math.log1p(x), R: 1,
    note: 'Radio 1; converge en x = 1 (Leibniz) y, por el teorema de Abel, su suma es ln 2. Diverge en x = −1.' },
  { id: 'atan', label: 'arctan x = Σ (−1)ᵏx²ᵏ⁺¹/(2k+1)', tex: '\\arctan x=\\sum_k\\tfrac{(-1)^k}{2k+1}x^{2k+1}', a: (n) => (n % 2 === 0 ? 0 : (-1) ** ((n - 1) / 2) / n), f: Math.atan, R: 1,
    note: 'Radio 1 aunque arctan es suave en todo ℝ: la obstrucción está en los polos complejos ±i. En x = 1, Abel da π/4 (Leibniz).' },
  { id: 'exp', label: 'eˣ = Σ xⁿ/n!', tex: 'e^x=\\sum\\tfrac{x^n}{n!}', a: (n) => 1 / fact(n), f: Math.exp, R: Infinity, note: 'Radio infinito: |f⁽ⁿ⁾| ≤ e^{|x|} cumple la condición de Apostol 9.28 en cada intervalo.' },
  { id: 'lorentz', label: '1/(1 + x²) = Σ (−1)ᵏx²ᵏ', tex: '\\tfrac1{1+x^2}=\\sum_k(-1)^kx^{2k}', a: (n) => (n % 2 ? 0 : (-1) ** (n / 2)), f: (x) => 1 / (1 + x * x), R: 1, note: 'Función acotada y analítica en ℝ, y sin embargo la serie en 0 sólo converge en (−1, 1).' },
];
export function powerPartial(fam: PFamily, N: number, x: number) { let s = 0, p = 1; for (let n = 0; n <= N; n++) { s += fam.a(n) * p; p *= x; } return s; }
/** Estimaciones del radio con |aₙ|^{−1/n} y |aₙ/aₙ₊₁| sobre los últimos coeficientes no nulos hasta n. */
export function radiusEstimates(fam: PFamily, n: number) {
  let root = NaN, ratio = NaN;
  for (let k = n; k >= 1; k--) { const ak = Math.abs(fam.a(k)); if (ak > 0) { root = ak ** (-1 / k); break; } }
  // cociente entre los dos últimos coeficientes no nulos aₖ₁, aₖ₂ (k₁ < k₂ ≤ n): (|aₖ₁/aₖ₂|)^{1/(k₂−k₁)}; sirve también si hay huecos (series pares o impares)
  const nz: number[] = []; for (let k = n; k >= 0 && nz.length < 2; k--) if (fam.a(k) !== 0) nz.push(k);
  if (nz.length === 2) ratio = Math.abs(fam.a(nz[1]) / fam.a(nz[0])) ** (1 / (nz[0] - nz[1]));
  return { root, ratio };
}

// ---------------------------------------------------------------- compacidad: subrecubrimientos finitos
export interface CoverFamily { id: string; label: string; tex: string; a: number; b: number; open: boolean; r: (c: number) => number; note: string }
export const COVER_FAMILIES: CoverFamily[] = [
  { id: 'const', label: '[0, 1], bolas de radio 0,1', tex: '[0,1],\\ r(c)=0{,}1', a: 0, b: 1, open: false, r: () => 0.1, note: 'Radio constante: con intervalos abiertos de longitud 0,2 hace falta 0,2·k > 1, es decir k = 6.' },
  { id: 'prop', label: '(0, 1], bolas B(c; c/2)', tex: '(0,1],\\ r(c)=c/2', a: 0, b: 1, open: true, r: (c) => c / 2, note: 'Cada bola B(c; c/2) está en (0, 3c/2): ninguna contiene puntos cerca de 0. Para cubrir [ε, 1] hacen falta del orden de log(1/ε)/log 3 bolas, y para (0, 1] infinitas.' },
  { id: 'prop2', label: '[0, 1], bolas B(c; c/2 + 0,01)', tex: '[0,1],\\ r(c)=c/2+0{,}01', a: 0, b: 1, open: false, r: (c) => c / 2 + 0.01, note: 'Al añadir 0,01 al radio, 0 queda cubierto y el número de bolas se estabiliza: [0, 1] es compacto.' },
  { id: 'recta', label: '[0, ∞) truncado a [0, L], bolas de radio 1', tex: '[0,L],\\ r=1', a: 0, b: 50, open: false, r: () => 1, note: 'Cerrado pero no acotado: el número de bolas crece con L; en [0, ∞) no hay subrecubrimiento finito.' },
];
/**
 * Recubrimiento voraz de [a', b] (a' = a, o a + ε si el extremo izquierdo es abierto) con bolas abiertas B(c; r(c)), c en una rejilla
 * agrupada cerca de a':
 * en cada paso se elige, entre las bolas que contienen el punto t aún no cubierto, la que llega más a la derecha.
 */
export function greedyCover(fam: CoverFamily, eps = 0, N = 20001, maxBalls = 5000) {
  const lo = fam.open ? fam.a + eps : fam.a, cs: number[] = [];
  for (let i = 0; i < N; i++) { const c = lo + (fam.b - lo) * (i / (N - 1)) ** 3; if (!fam.open || c > fam.a) cs.push(c); }
  const balls: [number, number][] = []; let t = lo;
  while (balls.length < maxBalls) {
    let best = -Infinity, bc = NaN;
    for (const c of cs) { const r = fam.r(c); if (Math.abs(c - t) < r && c + r > best) { best = c + r; bc = c; } }
    if (!Number.isFinite(best)) return { balls, complete: false };
    balls.push([bc, fam.r(bc)]); if (best > fam.b) return { balls, complete: true };
    t = best;
  }
  return { balls, complete: false };
}

// ---------------------------------------------------------------- contracciones y punto fijo de Banach
export interface FPFamily { id: string; label: string; tex: string; g: (x: number) => number; x0: number; alpha: number | null; fixed: number | null; note: string }
export const FP_FAMILIES: FPFamily[] = [
  { id: 'cos', label: 'cos x en [0, 1]', tex: 'g(x)=\\cos x', g: Math.cos, x0: 1, alpha: Math.sin(1), fixed: 0.7390851332151607, note: 'Contracción en [0, 1] con α = sen 1 ≈ 0,84 (cota de |g′|). Converge al punto fijo de Dottie.' },
  { id: 'babilonia', label: '(x + 2/x)/2 en [1, 2]', tex: 'g(x)=\\tfrac12\\left(x+\\tfrac2x\\right)', g: (x) => (x + 2 / x) / 2, x0: 2, alpha: 0.5, fixed: Math.SQRT2, note: 'Contracción con α = 1/2 en [1, 2]; de hecho converge cuadráticamente (es Newton para x² − 2).' },
  { id: 'mitad', label: 'x/2 en (0, 1]', tex: 'g(x)=x/2\\ \\text{en}\\ (0,1]', g: (x) => x / 2, x0: 1, alpha: 0.5, fixed: null, note: 'Contracción, pero (0, 1] no es completo: las iteraciones son de Cauchy y su límite 0 no está en el espacio. No hay punto fijo.' },
  { id: 'debil', label: 'x + 1/x en [1, ∞)', tex: 'g(x)=x+\\tfrac1x', g: (x) => x + 1 / x, x0: 1, alpha: null, fixed: null, note: 'Cumple |g(x) − g(y)| < |x − y|, pero no con un α < 1 uniforme. Las iteraciones crecen como √(2n) y no hay punto fijo.' },
];
export function iterateFP(fam: FPFamily, n: number) { const xs = [fam.x0]; for (let k = 0; k < n; k++) xs.push(fam.g(xs[xs.length - 1])); return xs; }
/** Iteración de Picard para y′ = y, y(0) = 1 en [0, h]: y_{k+1}(t) = 1 + ∫₀ᵗ y_k (trapecio acumulado). Devuelve el error sup frente a eᵗ. */
export function picardExp(h: number, iters: number, N = 2001) {
  const dt = h / (N - 1); let y = new Array(N).fill(1); const errs: number[] = [];
  for (let k = 0; k <= iters; k++) {
    let e = 0; for (let i = 0; i < N; i++) e = Math.max(e, Math.abs(y[i] - Math.exp(i * dt))); errs.push(e);
    const z = new Array(N); z[0] = 1; for (let i = 1; i < N; i++) z[i] = z[i - 1] + (dt * (y[i - 1] + y[i])) / 2; y = z;
  }
  return errs;
}

// ---------------------------------------------------------------- aproximación: Bernstein y Fejér
export interface BFamily { id: string; label: string; tex: string; f: (x: number) => number; note: string }
export const B_FAMILIES: BFamily[] = [
  { id: 'cuad', label: 'x²', tex: 'f(x)=x^2', f: (x) => x * x, note: 'Bₙ(x²) = x² + x(1 − x)/n: el error máximo es exactamente 1/(4n).' },
  { id: 'pico', label: '|x − 1/2|', tex: 'f(x)=|x-\\tfrac12|', f: (x) => Math.abs(x - 0.5), note: 'Un pico (no derivable): el error en x = 1/2 decrece sólo como 1/√(2πn).' },
  { id: 'raiz', label: '√x', tex: 'f(x)=\\sqrt x', f: Math.sqrt, note: 'Continua pero no Lipschitz en 0: la convergencia es más lenta cerca de 0.' },
  { id: 'osc', label: 'x·sen(1/x)', tex: 'f(x)=x\\sin\\tfrac1x', f: (x) => (x === 0 ? 0 : x * Math.sin(1 / x)), note: 'Continua en [0, 1] (vale 0 en 0) con oscilaciones infinitas: Bernstein converge uniformemente, pero muy despacio.' },
];
/** Polinomio de Bernstein Bₙf(x) = Σ f(k/n) C(n,k) xᵏ(1 − x)ⁿ⁻ᵏ, con los pesos binomiales calculados en escala logarítmica. */
export function bernstein(f: (x: number) => number, n: number, x: number) {
  if (x <= 0) return f(0); if (x >= 1) return f(1);
  const lx = Math.log(x), l1 = Math.log1p(-x); let logC = 0, s = 0;
  for (let k = 0; k <= n; k++) { if (k > 0) logC += Math.log((n - k + 1) / k); s += f(k / n) * Math.exp(logC + k * lx + (n - k) * l1); }
  return s;
}
export interface FejerFamily { id: string; label: string; tex: string; f: (x: number) => number; /** coeficientes de Fourier reales: f ~ a0/2 + Σ aₙcos nx + bₙ sin nx */ a: (n: number) => number; b: (n: number) => number; continuous: boolean; note: string }
export const FEJER_FAMILIES: FejerFamily[] = [
  { id: 'triangulo', label: '|x| en [−π, π] (continua)', tex: 'f(x)=|x|', f: Math.abs, a: (n) => (n === 0 ? Math.PI : n % 2 ? -4 / (Math.PI * n * n) : 0), b: () => 0, continuous: true, note: 'Continua y periódica: Sₙ y σₙ convergen uniformemente; σₙ más despacio (O(log N/N)) que Sₙ (O(1/N)).' },
  { id: 'cuadrada', label: 'signo de x (con saltos)', tex: 'f(x)=\\operatorname{sgn}x', f: (x) => Math.sign(x), a: () => 0, b: (n) => (n % 2 ? 4 / (Math.PI * n) : 0), continuous: false, note: 'Con saltos: Sₙ sobrepasa en ≈ 9 % (Gibbs); σₙ queda en [−1, 1] porque el núcleo de Fejér es positivo. Ninguna converge uniformemente.' },
  { id: 'sierra', label: 'x en (−π, π) (diente de sierra)', tex: 'f(x)=x', f: (x) => x, a: () => 0, b: (n) => (n === 0 ? 0 : (2 * (-1) ** (n + 1)) / n), continuous: false, note: 'Salto en ±π: lo mismo que la onda cuadrada, cerca de los extremos.' },
];
/** Suma parcial Sₙ (cesaro = false) o media de Fejér σₙ = (S₀ + ⋯ + S_{N−1})/N (cesaro = true) en x. */
export function fourierApprox(fam: FejerFamily, N: number, x: number, cesaro: boolean) {
  let s = fam.a(0) / 2;
  const M = cesaro ? N - 1 : N;
  for (let n = 1; n <= M; n++) { const w = cesaro ? 1 - n / N : 1; s += w * (fam.a(n) * Math.cos(n * x) + fam.b(n) * Math.sin(n * x)); }
  return s;
}
/** Núcleo de Fejér F_N(x) = (1/N)·sen²(Nx/2)/sen²(x/2) (con F_N(0) = N). */
export const fejerKernel = (N: number, x: number) => { const s = Math.sin(x / 2); return Math.abs(s) < 1e-12 ? N : Math.sin((N * x) / 2) ** 2 / (N * s * s); };
export const dirichletKernel = (N: number, x: number) => { const s = Math.sin(x / 2); return Math.abs(s) < 1e-12 ? 2 * N + 1 : Math.sin((N + 0.5) * x) / s; };

// ---------------------------------------------------------------- medida cero: recubrimientos
/** Los primeros N racionales de [0, 1], ordenados por denominador (0, 1, 1/2, 1/3, 2/3, 1/4, 3/4, …), en forma irreducible. */
export function rationalsInUnit(N: number) {
  const out: number[] = [];
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  for (let q = 1; out.length < N; q++) for (let p = 0; p <= q && out.length < N; p++) if (gcd(p, q) === 1) out.push(p / q);
  return out;
}
/** Longitud de la unión de intervalos (a, b), recortada a [lo, hi]. */
export function unionLength(iv: [number, number][], lo = -Infinity, hi = Infinity) {
  const s = iv.map(([a, b]) => [Math.max(a, lo), Math.min(b, hi)] as [number, number]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  let total = 0, ca = -Infinity, cb = -Infinity;
  for (const [a, b] of s) { if (a > cb) { if (cb > ca) total += cb - ca; ca = a; cb = b; } else cb = Math.max(cb, b); }
  if (cb > ca) total += cb - ca; return total;
}
/** Recubrimiento de los N primeros racionales: el k-ésimo (k = 1, 2, …) con un intervalo de longitud ε/2ᵏ centrado en él. */
export function coverRationals(eps: number, N: number) { return rationalsInUnit(N).map((q, i) => { const l = eps / 2 ** (i + 1); return [q - l / 2, q + l / 2] as [number, number]; }); }
/** Los 2ⁿ intervalos cerrados de la etapa n de la construcción del conjunto de Cantor. */
export function cantorStage(n: number) {
  let iv: [number, number][] = [[0, 1]];
  for (let k = 0; k < n; k++) iv = iv.flatMap(([a, b]) => { const h = (b - a) / 3; return [[a, a + h], [b - h, b]] as [number, number][]; });
  return iv;
}

// ---------------------------------------------------------------- integral de Lebesgue: rebanadas horizontales
export interface LFamily { id: string; label: string; tex: string; f: (x: number) => number; /** λ(y) = medida de {x ∈ (0, 1] : f(x) > y}, y ≥ 0 */ dist: (y: number) => number; integral: number; bounded: boolean; riemann: boolean; note: string }
export const L_FAMILIES: LFamily[] = [
  { id: 'cuad', label: 'x² en [0, 1]', tex: 'f(x)=x^2', f: (x) => x * x, dist: (y) => (y >= 1 ? 0 : 1 - Math.sqrt(Math.max(0, y))), integral: 1 / 3, bounded: true, riemann: true, note: 'Riemann y Lebesgue coinciden: ∫ = 1/3.' },
  { id: 'seno', label: 'sen(πx) en [0, 1]', tex: 'f(x)=\\sin\\pi x', f: (x) => Math.sin(Math.PI * x), dist: (y) => (y >= 1 ? 0 : 1 - (2 / Math.PI) * Math.asin(Math.max(0, y))), integral: 2 / Math.PI, bounded: true, riemann: true, note: 'Cortes horizontales: {sen πx > y} es un intervalo de longitud 1 − (2/π)arcsen y.' },
  { id: 'raiz', label: '1/√x en (0, 1]', tex: 'f(x)=x^{-1/2}', f: (x) => 1 / Math.sqrt(x), dist: (y) => (y <= 1 ? 1 : 1 / (y * y)), integral: 2, bounded: false, riemann: false, note: 'No acotada: no es integrable Riemann (sólo como integral impropia), pero sí Lebesgue, con ∫ = ∫₀^∞ λ(y) dy = 1 + ∫₁^∞ y⁻² dy = 2.' },
  { id: 'dirichlet', label: '𝟏_ℚ en [0, 1]', tex: 'f=\\mathbf 1_{\\mathbb Q}', f: () => 0, dist: () => 0, integral: 0, bounded: true, riemann: false, note: '{𝟏_ℚ > y} = ℚ ∩ [0, 1] para 0 ≤ y < 1, que tiene medida 0: la integral de Lebesgue es 0. Las sumas de Riemann no ven esto (U = 1, L = 0).' },
  { id: 'log', label: '−ln x en (0, 1]', tex: 'f(x)=-\\ln x', f: (x) => -Math.log(x), dist: (y) => (y <= 0 ? 1 : Math.exp(-y)), integral: 1, bounded: false, riemann: false, note: 'No acotada, con λ(y) = e^{−y}: ∫ = 1.' },
];
/** Suma inferior «de Lebesgue» con niveles yₖ = k·h, k = 1, …, K: Σ h·λ(k h) (capa por capa, hasta la altura K h). */
export function layerSum(fam: LFamily, h: number, K: number) { let s = 0; for (let k = 1; k <= K; k++) s += h * fam.dist(k * h); return s; }

// ---------------------------------------------------------------- teoremas de convergencia
export interface CFamily { id: string; label: string; tex: string; a: number; b: number; fn: (n: number, x: number) => number; f: (x: number) => number;
  intN: (n: number) => number; intF: number; envelope: (n: number) => number | null; theorem: string; note: string }
export const C_FAMILIES: CFamily[] = [
  { id: 'levi', label: 'mín(n, 1/√x) ↗ 1/√x', tex: 'f_n=\\min(n,x^{-1/2})', a: 0, b: 1, fn: (n, x) => Math.min(n, 1 / Math.sqrt(x)), f: (x) => 1 / Math.sqrt(x), intN: (n) => 2 - 1 / n, intF: 2, envelope: (n) => 2 - 1 / n,
    theorem: 'Levi (convergencia monótona)', note: 'Sucesión creciente de funciones integrables con integrales acotadas: el límite es integrable y ∫fₙ = 2 − 1/n → 2.' },
  { id: 'dominada', label: 'xⁿ en [0, 1]', tex: 'f_n=x^n', a: 0, b: 1, fn: (n, x) => x ** n, f: (x) => (x < 1 ? 0 : 1), intN: (n) => 1 / (n + 1), intF: 0, envelope: () => 0.5,
    theorem: 'convergencia dominada (|fₙ| ≤ 1)', note: 'Sin convergencia uniforme, pero dominada por la constante 1, integrable en [0, 1]: ∫fₙ → ∫ lím = 0.' },
  { id: 'pico', label: 'n·𝟏_(0, 1/n)', tex: 'f_n=n\\,\\mathbf 1_{(0,1/n)}', a: 0, b: 1, fn: (n, x) => (x > 0 && x < 1 / n ? n : 0), f: () => 0, intN: () => 1, intF: 0,
    envelope: (n) => { let s = 0; for (let k = 1; k <= n; k++) s += k * (1 / k - (k < n ? 1 / (k + 1) : 0)); return s; },
    theorem: 'falla la dominación', note: 'fₙ → 0 en cada punto y ∫fₙ = 1. La envolvente sup_k f_k ≈ 1/x no es integrable: ∫ sup_{k≤n} f_k = 1 + 1/2 + ⋯ + 1/n → ∞. Fatou: 0 ≤ lim inf ∫fₙ = 1 (desigualdad estricta).' },
  { id: 'escapa', label: '𝟏_[n, n+1] en [0, ∞)', tex: 'f_n=\\mathbf 1_{[n,n+1]}', a: 0, b: 32, fn: (n, x) => (x >= n && x <= n + 1 ? 1 : 0), f: () => 0, intN: () => 1, intF: 0, envelope: (n) => n,
    theorem: 'falla la dominación (la masa escapa al infinito)', note: 'Acotada por 1, pero 1 no es integrable en [0, ∞): la masa se escapa. ∫fₙ = 1 y el límite puntual es 0.' },
  { id: 'fatou', label: 'alterna 𝟏_[0,1/2] y 𝟏_[1/2,1]', tex: 'f_n=\\mathbf 1_{[0,1/2]}\\ (n\\ \\text{par}),\\ \\mathbf 1_{(1/2,1]}\\ (n\\ \\text{impar})', a: 0, b: 1, fn: (n, x) => (n % 2 === 0 ? (x <= 0.5 ? 1 : 0) : x > 0.5 ? 1 : 0), f: () => 0, intN: () => 0.5, intF: 0, envelope: (n) => (n === 1 ? 0.5 : 1),
    theorem: 'Fatou con desigualdad estricta', note: 'No converge en ningún punto; lim inf fₙ = 0 en cada x, así que ∫ lim inf fₙ = 0 < 1/2 = lim inf ∫fₙ.' },
];

// ---------------------------------------------------------------- Fubini: integrales iteradas
export interface FubFamily { id: string; label: string; tex: string; f: (x: number, y: number) => number; a: number; b: number;
  /** ∫ f(x, y) dy para x fijo, y ∫ f(x, y) dx para y fijo (fórmulas exactas) */ innerY: (x: number) => number; innerX: (y: number) => number;
  iterYX: number; iterXY: number; absFinite: boolean; note: string }
const erfApprox = (x: number) => { // Abramowitz–Stegun 7.1.26 (|error| < 1,5·10⁻⁷)
  const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y; };
const G3 = (Math.sqrt(Math.PI) / 2) * erfApprox(3);
export const FUB_FAMILIES: FubFamily[] = [
  { id: 'antisim', label: '(x² − y²)/(x² + y²)² en [0, 1]²', tex: 'f(x,y)=\\frac{x^2-y^2}{(x^2+y^2)^2}', f: (x, y) => (x * x - y * y) / (x * x + y * y) ** 2, a: 0, b: 1,
    innerY: (x) => 1 / (1 + x * x), innerX: (y) => -1 / (1 + y * y), iterYX: Math.PI / 4, iterXY: -Math.PI / 4, absFinite: false,
    note: 'Las dos integrales iteradas existen y valen π/4 y −π/4. No se contradice Fubini: ∫∫|f| = ∞ (crece como ln(1/δ) al excluir el disco de radio δ).' },
  { id: 'gauss', label: 'e^(−x² − y²) en [0, 3]²', tex: 'f(x,y)=e^{-(x^2+y^2)}', f: (x, y) => Math.exp(-(x * x + y * y)), a: 0, b: 3,
    innerY: (x) => Math.exp(-x * x) * G3, innerX: (y) => Math.exp(-y * y) * G3, iterYX: G3 * G3, iterXY: G3 * G3, absFinite: true,
    note: 'Positiva e integrable: Tonelli y Fubini dan el mismo valor en los dos órdenes, (∫₀³ e^{−t²} dt)².' },
  { id: 'producto', label: 'x·y·e^(−x−y) en [0, 10]²', tex: 'f(x,y)=xy\\,e^{-x-y}', f: (x, y) => x * y * Math.exp(-x - y), a: 0, b: 10,
    innerY: (x) => x * Math.exp(-x) * (1 - 11 * Math.exp(-10)), innerX: (y) => y * Math.exp(-y) * (1 - 11 * Math.exp(-10)), iterYX: (1 - 11 * Math.exp(-10)) ** 2, iterXY: (1 - 11 * Math.exp(-10)) ** 2, absFinite: true,
    note: 'Variables separadas: la integral doble es el producto de dos integrales simples.' },
];
/** Integral iterada con la integral interior exacta y la exterior por Simpson. */
export function iterated(fam: FubFamily, order: 'yx' | 'xy', N = 4001) { return integralSimpson(order === 'yx' ? fam.innerY : fam.innerX, fam.a, fam.b, N); }
/** ∫∫ |f| en [a, b]² menos el disco de radio δ alrededor del origen (regla del punto medio en polares: r ∈ (δ, …)); sólo para el ejemplo antisimétrico. */
export function absIntegralAntisym(delta: number) { // ∫∫_{r>δ, cuadrado} |cos 2θ|/r² · r dr dθ, por simetría en θ ∈ [0, π/4]
  const M = 2000; let s = 0;
  for (let i = 0; i < M; i++) { const th = ((i + 0.5) * (Math.PI / 4)) / M, R = 1 / Math.cos(th); if (R > delta) s += Math.abs(Math.cos(2 * th)) * Math.log(R / delta) * (Math.PI / 4 / M); }
  return 2 * s;
}
/** Suma doble Σ_m Σ_n a_{mn} con a_{nn} = 1, a_{n,n+1} = −1 (truncada a N × N) en los dos órdenes. */
export function doubleSeriesOrders(N: number) {
  const a = (m: number, n: number) => (m === n ? 1 : n === m + 1 ? -1 : 0);
  let rowsFirst = 0, colsFirst = 0;
  for (let m = 1; m <= N; m++) { let r = 0; for (let n = 1; n <= N + 1; n++) r += a(m, n); rowsFirst += r; }
  for (let n = 1; n <= N; n++) { let c = 0; for (let m = 1; m <= N + 1; m++) c += a(m, n); colsFirst += c; }
  return { rowsFirst, colsFirst };
}

// ---------------------------------------------------------------- normas en ℝⁿ y normas de operador
/** Constante óptima C con ‖x‖_p ≤ C‖x‖_q en ℝⁿ: 1 si p ≥ q, n^{1/p − 1/q} si p < q. */
export function normConstant(p: number, q: number, n: number) { const ip = p === Infinity ? 0 : 1 / p, iq = q === Infinity ? 0 : 1 / q; return ip > iq ? n ** (ip - iq) : 1; }
/** Generador pseudoaleatorio reproducible (mulberry32). */
export function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Máximo muestreado de ‖x‖_p/‖x‖_q sobre M direcciones (incluye los vectores e₁ y (1, …, 1)). */
export function sampledRatio(p: number, q: number, n: number, M = 4000, seed = 1) {
  const r = rng(seed); const cands: number[][] = [Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0)), Array(n).fill(1)];
  for (let k = 0; k < M; k++) cands.push(Array.from({ length: n }, () => 2 * r() - 1));
  return Math.max(...cands.map((v) => pNorm(v, p) / pNorm(v, q)));
}
/** Normas de operador exactas de una matriz 2×2 para p = 1, 2, ∞, y la estimación por muestreo de ‖Ax‖_p/‖x‖_p. */
export function operatorNorms(A: number[][]) {
  const n1 = Math.max(...[0, 1].map((j) => Math.abs(A[0][j]) + Math.abs(A[1][j]))), ninf = Math.max(...[0, 1].map((i) => Math.abs(A[i][0]) + Math.abs(A[i][1])));
  const [a, b] = A[0], [c, d] = A[1], s = a * a + b * b + c * c + d * d, det = a * d - b * c, n2 = Math.sqrt((s + Math.sqrt(Math.max(0, s * s - 4 * det * det))) / 2);
  const sample = (p: number) => { let m = 0; for (let k = 0; k < 3600; k++) { const t = (2 * Math.PI * k) / 3600, x = [Math.cos(t), Math.sin(t)], y = [a * x[0] + b * x[1], c * x[0] + d * x[1]]; m = Math.max(m, pNorm(y, p) / pNorm(x, p)); } return m; };
  return { n1, n2, ninf, s1: sample(1), s2: sample(2), sinf: sample(Infinity) };
}

// ---------------------------------------------------------------- Lᵖ: normas de potencias y Hölder
/** ∫₀¹ mín(n, x^{−a})ᵖ dx (exacta), a > 0. Converge cuando n → ∞ si y sólo si a·p < 1. */
export function truncPowerIntegral(a: number, p: number, n: number) {
  const x0 = n ** (-1 / a), head = n ** p * x0, e = a * p;
  const tail = Math.abs(e - 1) < 1e-12 ? -Math.log(x0) : (1 - x0 ** (1 - e)) / (1 - e);
  return head + tail;
}
/** Comprobación de Hölder para f(x) = x^{−α}, g(x) = x^{−β} en (0, 1]: ∫fg frente a ‖f‖_p‖g‖_q (fórmulas exactas, finitas si αp < 1, βq < 1). */
export function holderPowers(alpha: number, beta: number, p: number) {
  const q = p / (p - 1), lhs = 1 / (1 - alpha - beta), nf = (1 / (1 - alpha * p)) ** (1 / p), ng = (1 / (1 - beta * q)) ** (1 / q);
  return { q, lhs, rhs: nf * ng, valid: alpha * p < 1 && beta * q < 1 };
}

// ---------------------------------------------------------------- Hilbert: Gram–Schmidt y mejor aproximación en L²[−1, 1]
/** Polinomios como arreglos de coeficientes (índice = grado). ⟨p, q⟩ = ∫_{−1}^{1} p q, exacto. */
export const polyInner = (p: number[], q: number[]) => { let s = 0; for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) if ((i + j) % 2 === 0) s += (p[i] * q[j] * 2) / (i + j + 1); return s; };
export const polyEval = (p: number[], x: number) => p.reduceRight((acc, c) => acc * x + c, 0);
/** Gram–Schmidt sobre 1, x, x², …, xⁿ en L²[−1, 1]: devuelve la base ortonormal (múltiplos de los polinomios de Legendre). */
export function gramSchmidtMonomials(n: number) {
  const basis: number[][] = [];
  for (let k = 0; k <= n; k++) {
    let v = Array(k + 1).fill(0); v[k] = 1;
    for (const e of basis) { const c = polyInner(v, e); v = v.map((x, i) => x - c * (e[i] ?? 0)); }
    const nv = Math.sqrt(polyInner(v, v)); basis.push(v.map((x) => x / nv));
  }
  return basis;
}
export interface HFamily { id: string; label: string; tex: string; f: (x: number) => number; norm2: number; taylor: ((n: number) => number[]) | null; note: string }
export const H_FAMILIES: HFamily[] = [
  { id: 'exp', label: 'eˣ', tex: 'f(x)=e^x', f: Math.exp, norm2: (Math.exp(2) - Math.exp(-2)) / 2, taylor: (n) => Array.from({ length: n + 1 }, (_, k) => 1 / Array.from({ length: k }, (_, j) => j + 1).reduce((a, b) => a * b, 1)), note: 'La mejor aproximación en L² reparte el error en todo [−1, 1]; Taylor lo concentra lejos de 0.' },
  { id: 'abs', label: '|x|', tex: 'f(x)=|x|', f: Math.abs, norm2: 2 / 3, taylor: null, note: 'Sin serie de Taylor en 0 (no es derivable), pero con mejor aproximación polinómica en L²: el error decrece como una potencia de n.' },
  { id: 'signo', label: 'sgn x', tex: 'f(x)=\\operatorname{sgn}x', f: Math.sign, norm2: 2, taylor: null, note: 'Discontinua: la aproximación en L² converge (lentamente) aunque la uniforme sea imposible.' },
];
/** Coeficientes ⟨f, eₖ⟩ con Simpson (8001 nodos) y error ‖f − Σ⟨f, eₖ⟩eₖ‖² = ‖f‖² − Σ|⟨f, eₖ⟩|² (Bessel/Pitágoras). */
export function bestPolyApprox(fam: HFamily, n: number, N = 8001) {
  const basis = gramSchmidtMonomials(n);
  const coef = basis.map((e) => integralSimpson((x) => fam.f(x) * polyEval(e, x), -1, 1, N));
  const err2 = fam.norm2 - coef.reduce((s, c) => s + c * c, 0);
  const approx = (x: number) => basis.reduce((s, e, k) => s + coef[k] * polyEval(e, x), 0);
  return { coef, err2: Math.max(0, err2), approx };
}

// ---------------------------------------------------------------- Parseval
export interface PvFamily { id: string; label: string; tex: string; f: (x: number) => number; /** |f̂(n)|² (normalización 1/2π) */ c2: (n: number) => number; /** suma parcial S_N f(x) en forma real */ S: (N: number, x: number) => number; norm2: number; continuous: boolean; /** identidad que da Parseval (TeX) */ identity: string; note: string }
export const PV_FAMILIES: PvFamily[] = [
  { id: 'sierra', label: 'diente de sierra x', tex: 'f(x)=x', f: (x) => x, c2: (n) => (n === 0 ? 0 : 1 / (n * n)), S: (N, x) => { let t = 0; for (let n = 1; n <= N; n++) t += (2 * (n % 2 ? 1 : -1) * Math.sin(n * x)) / n; return t; }, norm2: (Math.PI * Math.PI) / 3, continuous: false, identity: '\\sum_{n\\ne0}\\frac1{n^2}=\\frac{\\pi^2}3\\ \\Rightarrow\\ \\zeta(2)=\\frac{\\pi^2}6', note: 'f̂(n) = i(−1)ⁿ/n (n ≠ 0).' },
  { id: 'cuadrada', label: 'onda cuadrada sgn x', tex: 'f(x)=\\operatorname{sgn}x', f: Math.sign, c2: (n) => (n % 2 ? 4 / (Math.PI * Math.PI * n * n) : 0), S: (N, x) => { let t = 0; for (let n = 1; n <= N; n += 2) t += Math.sin(n * x) / n; return (4 / Math.PI) * t; }, norm2: 1, continuous: false, identity: '\\sum_{n\\ \\text{impar}\\ge1}\\frac1{n^2}=\\frac{\\pi^2}8', note: '|f̂(n)| = 2/(π|n|) para n impar. Converge en L² aunque el error máximo no tienda a 0: junto al salto es ≈ 1 y el sobrepico de Gibbs ronda 0,18.' },
  { id: 'triangulo', label: 'triángulo |x|', tex: 'f(x)=|x|', f: Math.abs, c2: (n) => (n === 0 ? (Math.PI * Math.PI) / 4 : n % 2 ? 4 / (Math.PI * Math.PI * n ** 4) : 0), S: (N, x) => { let t = 0; for (let n = 1; n <= N; n += 2) t += Math.cos(n * x) / (n * n); return Math.PI / 2 - (4 / Math.PI) * t; }, norm2: (Math.PI * Math.PI) / 3, continuous: true, identity: '\\sum_{n\\ \\text{impar}\\ge1}\\frac1{n^4}=\\frac{\\pi^4}{96}', note: 'f̂(0) = π/2, f̂(n) = −2/(πn²) para n impar.' },
  { id: 'parabola', label: 'x²', tex: 'f(x)=x^2', f: (x) => x * x, c2: (n) => (n === 0 ? Math.PI ** 4 / 9 : 4 / n ** 4), S: (N, x) => { let t = Math.PI ** 2 / 3; for (let n = 1; n <= N; n++) t += (4 * (n % 2 ? -1 : 1) * Math.cos(n * x)) / (n * n); return t; }, norm2: Math.PI ** 4 / 5, continuous: true, identity: '\\zeta(4)=\\sum_{n\\ge1}\\frac1{n^4}=\\frac{\\pi^4}{90}', note: 'f̂(0) = π²/3, f̂(n) = 2(−1)ⁿ/n².' },
];
/** Suma parcial de Parseval Σ_{|n|≤N}|f̂(n)|² y error cuadrático medio ‖f − S_N f‖² = ‖f‖² − suma (normalización 1/2π). */
export function parsevalPartial(fam: PvFamily, N: number) { let s = fam.c2(0); for (let n = 1; n <= N; n++) s += 2 * fam.c2(n); return { sum: s, err2: fam.norm2 - s }; }
/** Error uniforme max|f − S_N f| en M puntos medios de (−π, π) (no exacto junto a los saltos). */
export function supErrorFourier(fam: PvFamily, N: number, M = 4001) { let m = 0; for (let i = 0; i < M; i++) { const x = -Math.PI + ((i + 0.5) * 2 * Math.PI) / M; m = Math.max(m, Math.abs(fam.f(x) - fam.S(N, x))); } return m; }

// ---------------------------------------------------------------- núcleos y convergencia puntual
/** Constante de Lebesgue L_N = (1/2π)∫_{−π}^{π}|D_N| = (1/π)∫_0^π |sen((N+½)x)/sen(x/2)| dx (Simpson con ~60 nodos por lóbulo). */
export function lebesgueConstant(N: number) {
  const M = 2 * Math.max(200, 60 * (N + 1)) + 1;
  const g = (x: number) => (x === 0 ? 2 * N + 1 : Math.abs(Math.sin((N + 0.5) * x) / Math.sin(x / 2)));
  return integralSimpson(g, 0, Math.PI, M) / Math.PI;
}
/** Máximo de S_N(sgn) en (0, π): el sobrepico de Gibbs; tiende a (2/π)·Si(π) ≈ 1,178980. */
export function gibbsPeak(N: number) {
  let m = -Infinity, arg = 0;
  for (let i = 1; i <= 4000; i++) { const x = (i / 4000) * (3 * Math.PI) / (N + 1); let s = 0; for (let n = 1; n <= N; n += 2) s += Math.sin(n * x) / n; s *= 4 / Math.PI; if (s > m) { m = s; arg = x; } }
  return { peak: m, at: arg };
}
export const GIBBS_LIMIT = (2 / Math.PI) * integralSimpson((t) => (t === 0 ? 1 : Math.sin(t) / t), 0, Math.PI, 20001);

// ---------------------------------------------------------------- transformada de Fourier en L¹(ℝ)
/** Convención de Stein: f̂(ξ) = ∫ f(x) e^{−2πixξ} dx; todas las familias son pares, así que f̂ es real. */
export interface FTFamily { id: string; label: string; tex: string; hatTex: string; f: (x: number) => number; hat: (xi: number) => number; support: number; /** ∫|f|² exacta */ energy: number; decay: string; note: string }
const sincPi = (x: number) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
export const FT_FAMILIES: FTFamily[] = [
  { id: 'caja', label: 'caja 𝟙[−½, ½]', tex: 'f=\\mathbf 1_{[-1/2,1/2]}', hatTex: '\\hat f(\\xi)=\\frac{\\sin\\pi\\xi}{\\pi\\xi}', f: (x) => (Math.abs(x) < 0.5 ? 1 : Math.abs(x) === 0.5 ? 0.5 : 0), hat: sincPi, support: 0.5, energy: 1, decay: '|ξ|⁻¹', note: 'Con saltos: f̂ ∉ L¹ y decae como 1/|ξ|. En el salto x = ½ la inversión da ½.' },
  { id: 'triangulo', label: 'triángulo (1 − |x|)₊', tex: 'f=(1-|x|)_+', hatTex: '\\hat f(\\xi)=\\left(\\frac{\\sin\\pi\\xi}{\\pi\\xi}\\right)^2', f: (x) => Math.max(0, 1 - Math.abs(x)), hat: (xi) => sincPi(xi) ** 2, support: 1, energy: 2 / 3, decay: '|ξ|⁻²', note: 'Es la caja convolucionada consigo misma: f̂ es el cuadrado (teorema de convolución).' },
  { id: 'exponencial', label: 'exponencial e^(−|x|)', tex: 'f=e^{-|x|}', hatTex: '\\hat f(\\xi)=\\frac{2}{1+4\\pi^2\\xi^2}', f: (x) => Math.exp(-Math.abs(x)), hat: (xi) => 2 / (1 + 4 * Math.PI ** 2 * xi * xi), support: 30, energy: 1, decay: '|ξ|⁻²', note: 'Continua con un pico (derivada con salto en 0): decaimiento 1/ξ².' },
  { id: 'gauss', label: 'gaussiana e^(−πx²)', tex: 'f=e^{-\\pi x^2}', hatTex: '\\hat f(\\xi)=e^{-\\pi\\xi^2}', f: (x) => Math.exp(-Math.PI * x * x), hat: (xi) => Math.exp(-Math.PI * xi * xi), support: 8, energy: Math.SQRT1_2, decay: 'más rápido que cualquier potencia', note: 'Es su propia transformada: el punto fijo de la teoría.' },
];
/** f̂(ξ) numérica: ∫_{−L}^{L} f(x) cos(2πxξ) dx con Simpson (f par). */
export function numericHat(fam: FTFamily, xi: number, N = 20001) { const L = fam.support; return integralSimpson((x) => fam.f(x) * Math.cos(2 * Math.PI * x * xi), -L, L, N); }
/** Inversión con el núcleo de Gauss: ∫ f̂(ξ) e^{−πδξ²} e^{2πixξ} dξ = (f ∗ K_δ)(x), K_δ(x) = δ^{−1/2}e^{−πx²/δ}. */
export function gaussInversion(fam: FTFamily, x: number, delta: number, N = 40001) {
  const R = Math.sqrt(40 / (Math.PI * delta));
  return integralSimpson((xi) => fam.hat(xi) * Math.exp(-Math.PI * delta * xi * xi) * Math.cos(2 * Math.PI * x * xi), -R, R, N);
}
/** Inversión truncada (Dirichlet en ℝ): ∫_{−R}^{R} f̂(ξ) e^{2πixξ} dξ. */
export function truncatedInversion(fam: FTFamily, x: number, R: number, N = 40001) { return integralSimpson((xi) => fam.hat(xi) * Math.cos(2 * Math.PI * x * xi), -R, R, N); }

// ---------------------------------------------------------------- Plancherel y Heisenberg
/** ∫|f|² (exacta o por cuadratura) frente a ∫_{−R}^{R}|f̂|² (cuadratura): Plancherel con la cola truncada. */
export function plancherelCheck(fam: FTFamily, R: number, N = 40001) {
  const energy = fam.energy;
  const spec = integralSimpson((xi) => fam.hat(xi) ** 2, -R, R, N);
  return { energy, spec, tail: energy - spec };
}
export interface HzFamily { id: string; label: string; tex: string; psi: (a: number) => (x: number) => number; hat: (a: number) => (xi: number) => number; /** ψ′ (en los puntos de quiebre se toma un lado: medida cero) */ dpsi: (a: number) => (x: number) => number; xmax: (a: number) => number; note: string }
/** Familias con parámetro de anchura a (sin normalizar; la normalización se hace numéricamente). */
export const HZ_FAMILIES: HzFamily[] = [
  { id: 'gauss', label: 'gaussiana e^(−πax²)', tex: '\\psi(x)=e^{-\\pi ax^2}', psi: (a) => (x) => Math.exp(-Math.PI * a * x * x), hat: (a) => (xi) => Math.exp((-Math.PI * xi * xi) / a) / Math.sqrt(a), dpsi: (a) => (x) => -2 * Math.PI * a * x * Math.exp(-Math.PI * a * x * x), xmax: (a) => 8 / Math.sqrt(a), note: 'Alcanza la igualdad: el producto es 1/(16π²) para todo a.' },
  { id: 'exponencial', label: 'exponencial e^(−a|x|)', tex: '\\psi(x)=e^{-a|x|}', psi: (a) => (x) => Math.exp(-a * Math.abs(x)), hat: (a) => (xi) => (2 * a) / (a * a + 4 * Math.PI ** 2 * xi * xi), dpsi: (a) => (x) => -a * (Math.sign(x) || 1) * Math.exp(-a * Math.abs(x)), xmax: (a) => 40 / a, note: 'Producto 1/(8π²): el doble del mínimo, independiente de a.' },
  { id: 'triangulo', label: 'triángulo (1 − |x|/a)₊', tex: '\\psi(x)=(1-|x|/a)_+', psi: (a) => (x) => Math.max(0, 1 - Math.abs(x) / a), hat: (a) => (xi) => { const s = Math.abs(a * xi) < 1e-12 ? 1 : Math.sin(Math.PI * a * xi) / (Math.PI * a * xi); return a * s * s; }, dpsi: (a) => (x) => (Math.abs(x) < a ? -(Math.sign(x) || 1) / a : 0), xmax: (a) => a, note: 'Producto 3/(40π²) = 1,2 veces el mínimo: ψ′ ∈ L² aunque ψ no sea derivable en tres puntos.' },
];
/** Varianzas Δx² = ∫x²|ψ|²/∫|ψ|² y Δξ² = ∫ξ²|ψ̂|²/∫|ψ̂|² (ésta vía Plancherel: ∫|ψ′|² = 4π²∫ξ²|ψ̂|², con ψ′ exacta). */
export function heisenberg(fam: HzFamily, a: number) {
  const p = fam.psi(a), dp = fam.dpsi(a), L = fam.xmax(a);
  const n2 = integralSimpson((x) => p(x) ** 2, -L, L, 40001);
  const vx = integralSimpson((x) => x * x * p(x) ** 2, -L, L, 40001) / n2;
  const d1 = integralSimpson((x) => dp(x) ** 2, -L, L, 40001);
  const vxi = d1 / (4 * Math.PI ** 2 * n2);
  return { vx, vxi, product: vx * vxi, bound: 1 / (16 * Math.PI ** 2) };
}

// ---------------------------------------------------------------- DFT y FFT
export interface Cplx { re: number; im: number }
/** DFT por la definición X_k = Σ x_n e^{−2πikn/N}; cuenta multiplicaciones complejas. */
export function dftNaive(x: Cplx[]) {
  const N = x.length, X: Cplx[] = []; let mults = 0;
  for (let k = 0; k < N; k++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const a = (-2 * Math.PI * ((k * n) % N)) / N, c = Math.cos(a), s = Math.sin(a); re += x[n].re * c - x[n].im * s; im += x[n].re * s + x[n].im * c; mults++; } X.push({ re, im }); }
  return { X, mults };
}
/** FFT radix 2 recursiva (Cooley–Tukey, decimación en el tiempo); cuenta multiplicaciones complejas por factores de giro. */
export function fftRecursive(x: Cplx[]): { X: Cplx[]; mults: number } {
  const N = x.length;
  if (N === 1) return { X: [{ ...x[0] }], mults: 0 };
  if (N % 2) throw new Error('N debe ser potencia de 2');
  const E = fftRecursive(x.filter((_, i) => i % 2 === 0)), O = fftRecursive(x.filter((_, i) => i % 2 === 1));
  const X: Cplx[] = Array(N); let mults = E.mults + O.mults;
  for (let k = 0; k < N / 2; k++) {
    const a = (-2 * Math.PI * k) / N, c = Math.cos(a), s = Math.sin(a), o = O.X[k];
    const t = { re: o.re * c - o.im * s, im: o.re * s + o.im * c }; mults++;
    X[k] = { re: E.X[k].re + t.re, im: E.X[k].im + t.im }; X[k + N / 2] = { re: E.X[k].re - t.re, im: E.X[k].im - t.im };
  }
  return { X, mults };
}
export const cabs = (z: Cplx) => Math.hypot(z.re, z.im);
export interface DftSignal { id: string; label: string; x: (n: number, N: number) => number; note: string }
export const DFT_SIGNALS: DftSignal[] = [
  { id: 'entera', label: 'cos(2π·5n/N) (frecuencia entera)', x: (n, N) => Math.cos((2 * Math.PI * 5 * n) / N), note: 'Dos picos exactos en k = 5 y k = N − 5, de altura N/2: el resto es 0 (salvo redondeo).' },
  { id: 'fuga', label: 'cos(2π·5,5n/N) (no entera: fuga)', x: (n, N) => Math.cos((2 * Math.PI * 5.5 * n) / N), note: 'La frecuencia no cae en la malla: la energía se reparte en todos los k (fuga espectral).' },
  { id: 'alias', label: 'cos(2π·(N − 3)n/N) (alias de 3)', x: (n, N) => Math.cos((2 * Math.PI * (N - 3) * n) / N), note: 'Muestras idénticas a cos(2π·3n/N): la DFT no distingue k de k ± N.' },
  { id: 'impulso', label: 'impulso δ_n', x: (n) => (n === 0 ? 1 : 0), note: 'X_k = 1 para todo k: un impulso contiene todas las frecuencias por igual.' },
];
/** Coeficientes de Fourier de una función 1-periódica aproximados por la DFT de N muestras: X_k/N = Σ_m f̂(k + mN) (aliasing). */
export function dftCoefficients(f: (t: number) => number, N: number) {
  const x = Array.from({ length: N }, (_, n) => ({ re: f(n / N), im: 0 }));
  return fftRecursive(x).X.map((z) => ({ re: z.re / N, im: z.im / N }));
}

// ---------------------------------------------------------------- distribuciones
export interface TestFn { id: string; label: string; tex: string; phi: (x: number) => number; dphi: (x: number) => number; d2phi: (x: number) => number; L: number }
const bump = (x: number) => (Math.abs(x) < 1 ? Math.exp(-1 / (1 - x * x)) : 0);
const dbump = (x: number) => (Math.abs(x) < 1 ? bump(x) * (-2 * x) / (1 - x * x) ** 2 : 0);
const d2bump = (x: number) => { if (Math.abs(x) >= 1) return 0; const u = 1 - x * x, g = (-2 * x) / (u * u), dg = (-2 * u * u - (-2 * x) * 2 * u * (-2 * x)) / u ** 4; return bump(x) * (g * g + dg); };
export const TEST_FNS: TestFn[] = [
  { id: 'gauss', label: 'e^(−x²)', tex: '\\varphi(x)=e^{-x^2}', phi: (x) => Math.exp(-x * x), dphi: (x) => -2 * x * Math.exp(-x * x), d2phi: (x) => (4 * x * x - 2) * Math.exp(-x * x), L: 9 },
  { id: 'bump', label: 'meseta e^(−1/(1−x²)) en (−1, 1)', tex: '\\varphi(x)=e^{-1/(1-x^2)}\\mathbf 1_{|x|<1}', phi: bump, dphi: dbump, d2phi: d2bump, L: 1 },
  { id: 'desplazada', label: 'e^(−(x−0,3)²)·cos 2x', tex: '\\varphi(x)=e^{-(x-0.3)^2}\\cos2x', phi: (x) => Math.exp(-((x - 0.3) ** 2)) * Math.cos(2 * x), dphi: (x) => Math.exp(-((x - 0.3) ** 2)) * (-2 * (x - 0.3) * Math.cos(2 * x) - 2 * Math.sin(2 * x)), d2phi: (x) => { const e = Math.exp(-((x - 0.3) ** 2)), u = x - 0.3; return e * ((4 * u * u - 2) * Math.cos(2 * x) + 8 * u * Math.sin(2 * x) - 4 * Math.cos(2 * x)); }, L: 9.3 },
];
export type DeltaApprox = 'gauss' | 'caja' | 'dirichlet';
/** ∫ K(x)φ(x)dx para aproximaciones de δ: Gauss K_ε (varianza ~ε²), caja 1/(2ε)·𝟙[−ε, ε], Dirichlet sen(x/ε)/(πx). */
export function deltaAction(kind: DeltaApprox, eps: number, t: TestFn, N = 200001) {
  const K = kind === 'gauss' ? (x: number) => Math.exp(-(x * x) / (2 * eps * eps)) / (eps * Math.sqrt(2 * Math.PI))
    : kind === 'caja' ? (x: number) => (Math.abs(x) <= eps ? 1 / (2 * eps) : 0)
    : (x: number) => (Math.abs(x) < 1e-14 ? 1 / (Math.PI * eps) : Math.sin(x / eps) / (Math.PI * x));
  if (kind === 'caja') return integralSimpson((x) => t.phi(x), -eps, eps, 4001) / (2 * eps);
  return integralSimpson((x) => K(x) * t.phi(x), -t.L, t.L, N);
}
/** Acciones de las derivadas distribucionales: H′ = δ, |x|″ = 2δ, (sgn)′ = 2δ, comparadas con los valores de φ en 0. */
export function derivativeChecks(t: TestFn) {
  const L = t.L;
  return {
    Hprime: -integralSimpson(t.dphi, 0, L, 40001),
    absSecond: integralSimpson((x) => Math.abs(x) * t.d2phi(x), -L, L, 40001),
    sgnPrime: -integralSimpson((x) => Math.sign(x) * t.dphi(x), -L, L, 40001),
    phi0: t.phi(0),
  };
}
/** ⟨sen(nx), φ⟩ → 0 (convergencia débil sin límite puntual). */
export const weakSin = (n: number, t: TestFn) => integralSimpson((x) => Math.sin(n * x) * t.phi(x), -t.L, t.L, 200001);
/** Valor principal ⟨p.v. 1/x, φ⟩ = ∫_0^L (φ(x) − φ(−x))/x dx. */
export const pvAction = (t: TestFn) => integralSimpson((x) => (x === 0 ? 2 * t.dphi(0) : (t.phi(x) - t.phi(-x)) / x), 0, t.L, 40001);

// ---------------------------------------------------------------- números complejos
export type C2 = [number, number];
export const cmul = (a: C2, b: C2): C2 => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cdiv = (a: C2, b: C2): C2 => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
export const cmod = (a: C2) => Math.hypot(a[0], a[1]);
export const carg = (a: C2) => Math.atan2(a[1], a[0]);
export const cexp = (a: C2): C2 => [Math.exp(a[0]) * Math.cos(a[1]), Math.exp(a[0]) * Math.sin(a[1])];
/** Las n raíces n-ésimas de z ≠ 0: r^{1/n} e^{i(Arg z + 2πk)/n}. */
export function nthRoots(z: C2, n: number): C2[] { const r = cmod(z) ** (1 / n), t = carg(z); return Array.from({ length: n }, (_, k) => [r * Math.cos((t + 2 * Math.PI * k) / n), r * Math.sin((t + 2 * Math.PI * k) / n)] as C2); }
/** Potencia entera por multiplicación repetida (para comparar con De Moivre). */
export function cpow(z: C2, n: number): C2 { let w: C2 = [1, 0]; for (let k = 0; k < Math.abs(n); k++) w = cmul(w, z); return n < 0 ? cdiv([1, 0], w) : w; }
export const ROOT_TARGETS: { id: string; label: string; z: C2 }[] = [
  { id: 'uno', label: '1 (raíces de la unidad)', z: [1, 0] },
  { id: 'menos8', label: '−8', z: [-8, 0] },
  { id: 'i', label: 'i', z: [0, 1] },
  { id: 'unomasi', label: '1 + i', z: [1, 1] },
];

// ---------------------------------------------------------------- derivabilidad compleja
export interface HoloFamily { id: string; label: string; tex: string; f: (z: C2) => C2; analytic: string }
export const HOLO_FAMILIES: HoloFamily[] = [
  { id: 'cuadrado', label: 'z²', tex: 'f(z)=z^2', f: (z) => cmul(z, z), analytic: 'entera: f′(z) = 2z' },
  { id: 'exp', label: 'e^z', tex: 'f(z)=e^z', f: cexp, analytic: 'entera: f′ = f' },
  { id: 'conj', label: 'z̄ (conjugado)', tex: 'f(z)=\\bar z', f: (z) => [z[0], -z[1]], analytic: 'no derivable en ningún punto' },
  { id: 'modulo2', label: '|z|²', tex: 'f(z)=|z|^2', f: (z) => [z[0] * z[0] + z[1] * z[1], 0], analytic: 'derivable sólo en 0; no es analítica en ningún abierto' },
  { id: 'raizxy', label: '√|xy| (Cauchy–Riemann sin derivada)', tex: 'f(z)=\\sqrt{|xy|}', f: (z) => [Math.sqrt(Math.abs(z[0] * z[1])), 0], analytic: 'cumple Cauchy–Riemann en 0 pero no es derivable allí' },
];
/** Cocientes incrementales (f(z₀ + h e^{iθ}) − f(z₀))/(h e^{iθ}) para M direcciones. */
export function directionalQuotients(fam: HoloFamily, z0: C2, h = 1e-5, M = 72) {
  const f0 = fam.f(z0);
  return Array.from({ length: M }, (_, k) => { const th = (2 * Math.PI * k) / M, dz: C2 = [h * Math.cos(th), h * Math.sin(th)], f1 = fam.f([z0[0] + dz[0], z0[1] + dz[1]]); return { th, q: cdiv([f1[0] - f0[0], f1[1] - f0[1]], dz) }; });
}
/** Residuos de Cauchy–Riemann u_x − v_y y u_y + v_x por diferencias centradas. */
export function cauchyRiemann(fam: HoloFamily, z0: C2, h = 1e-6) {
  const fx1 = fam.f([z0[0] + h, z0[1]]), fx0 = fam.f([z0[0] - h, z0[1]]), fy1 = fam.f([z0[0], z0[1] + h]), fy0 = fam.f([z0[0], z0[1] - h]);
  const ux = (fx1[0] - fx0[0]) / (2 * h), vx = (fx1[1] - fx0[1]) / (2 * h), uy = (fy1[0] - fy0[0]) / (2 * h), vy = (fy1[1] - fy0[1]) / (2 * h);
  return { ux, uy, vx, vy, r1: ux - vy, r2: uy + vx };
}

// ---------------------------------------------------------------- integración compleja
export interface CxFamily { id: string; label: string; tex: string; f: (z: C2) => C2; sing: C2[]; note: string }
const cinv = (z: C2) => cdiv([1, 0], z);
export const CX_FAMILIES: CxFamily[] = [
  { id: 'cuadrado', label: 'z²', tex: 'f(z)=z^2', f: (z) => cmul(z, z), sing: [], note: 'Entera: integral nula sobre cualquier circunferencia (Cauchy).' },
  { id: 'inv', label: '1/z', tex: 'f(z)=1/z', f: cinv, sing: [[0, 0]], note: '∮ dz/z = 2πi·n(γ, 0): no tiene primitiva en ℂ∖{0}.' },
  { id: 'inv2', label: '1/z²', tex: 'f(z)=1/z^2', f: (z) => cinv(cmul(z, z)), sing: [[0, 0]], note: 'Singular en 0 pero con primitiva −1/z: integral nula.' },
  { id: 'expz', label: 'e^z/z', tex: 'f(z)=e^z/z', f: (z) => cdiv(cexp(z), z), sing: [[0, 0]], note: 'Fórmula de Cauchy: ∮ e^z/z dz = 2πi·e⁰ si 0 está dentro.' },
  { id: 'racional', label: '1/(z² + 1)', tex: 'f(z)=\\frac1{z^2+1}', f: (z) => cinv([z[0] * z[0] - z[1] * z[1] + 1, 2 * z[0] * z[1]]), sing: [[0, 1], [0, -1]], note: 'Polos en ±i, con contribuciones 1/(2i) y −1/(2i): la integral depende de cuáles rodee.' },
  { id: 'conj', label: 'z̄', tex: 'f(z)=\\bar z', f: (z) => [z[0], -z[1]], sing: [], note: 'No analítica: ∮ z̄ dz = 2πi r² ≠ 0.' },
];
/** ∮_{|z−a|=r} f(z) dz con la regla del trapecio en θ (exponencialmente precisa para integrandos analíticos en un anillo). */
export function circleIntegral(f: (z: C2) => C2, a: C2, r: number, M = 256): C2 {
  let s: C2 = [0, 0];
  for (let k = 0; k < M; k++) { const th = (2 * Math.PI * k) / M, e: C2 = [Math.cos(th), Math.sin(th)], z: C2 = [a[0] + r * e[0], a[1] + r * e[1]], dz: C2 = [-r * e[1], r * e[0]], v = cmul(f(z), dz); s = [s[0] + v[0], s[1] + v[1]]; }
  return [(s[0] * 2 * Math.PI) / M, (s[1] * 2 * Math.PI) / M];
}
/** Valor exacto de la integral circular de cada familia (por residuos / Cauchy), para comparar. */
export function circleExact(id: string, a: C2, r: number): C2 {
  const inside = (p: C2) => Math.hypot(p[0] - a[0], p[1] - a[1]) < r;
  switch (id) {
    case 'inv': case 'expz': return inside([0, 0]) ? [0, 2 * Math.PI] : [0, 0];
    case 'racional': { let s = 0; if (inside([0, 1])) s += Math.PI; if (inside([0, -1])) s -= Math.PI; return [s, 0]; }
    case 'conj': return [0, 2 * Math.PI * r * r];
    default: return [0, 0];
  }
}
/** Fórmula integral de Cauchy: f⁽ⁿ⁾(z₀) ≈ n!/(2πi) ∮ f(w)/(w − z₀)^{n+1} dw sobre |w − a| = r. */
export function cauchyFormula(f: (z: C2) => C2, z0: C2, n: number, a: C2, r: number, M = 64): C2 {
  let fact = 1; for (let k = 2; k <= n; k++) fact *= k;
  const I = circleIntegral((w) => { let d: C2 = [1, 0]; const u: C2 = [w[0] - z0[0], w[1] - z0[1]]; for (let k = 0; k <= n; k++) d = cmul(d, u); return cdiv(f(w), d); }, a, r, M);
  const q = cdiv(I, [0, 2 * Math.PI]); return [fact * q[0], fact * q[1]];
}
/** Coeficientes de Taylor/Laurent c_n = (1/2πi)∮ f(w)/(w−a)^{n+1} dw sobre |w − a| = r (n puede ser negativo). */
export function laurentCoef(f: (z: C2) => C2, a: C2, r: number, n: number, M = 512): C2 {
  const I = circleIntegral((w) => { const u: C2 = [w[0] - a[0], w[1] - a[1]]; return cdiv(f(w), cpow(u, n + 1)); }, a, r, M);
  return cdiv(I, [0, 2 * Math.PI]);
}

export interface LaurentFamily { id: string; label: string; tex: string; f: (z: C2) => C2; a: C2; radii: number[]; exact: (n: number, r: number) => number; note: string }
export const LAURENT_FAMILIES: LaurentFamily[] = [
  { id: 'dospolos', label: '1/(z(z − 1))', tex: 'f(z)=\\frac1{z(z-1)}', f: (z) => cinv(cmul(z, [z[0] - 1, z[1]])), a: [0, 0], radii: [0.5, 2], exact: (n, r) => (r < 1 ? (n >= -1 ? -1 : 0) : n <= -2 ? 1 : 0), note: 'En 0 < |z| < 1: −Σ_{n≥−1} zⁿ. En |z| > 1: Σ_{k≥2} z^{−k}. Misma función, dos series.' },
  { id: 'esencial', label: 'e^(1/z)', tex: 'f(z)=e^{1/z}', f: (z) => cexp(cinv(z)), a: [0, 0], radii: [0.5, 1, 3], exact: (n) => { if (n > 0) return 0; let f = 1; for (let k = 2; k <= -n; k++) f *= k; return 1 / f; }, note: 'Singularidad esencial: c₋ₖ = 1/k! para todo k ≥ 0.' },
  { id: 'taylor', label: '1/(1 + z²) (Taylor en 0)', tex: 'f(z)=\\frac1{1+z^2}', f: (z) => cinv([z[0] * z[0] - z[1] * z[1] + 1, 2 * z[0] * z[1]]), a: [0, 0], radii: [0.5, 0.9], exact: (n) => (n >= 0 && n % 2 === 0 ? (n % 4 === 0 ? 1 : -1) : 0), note: 'Taylor Σ(−1)ᵏz²ᵏ con radio 1: los polos ±i están a distancia 1.' },
];
/** Suma parcial real de Σ(−1)ᵏx²ᵏ hasta grado 2K. */
export const taylorInvPartial = (x: number, K: number) => { let s = 0, p = 1; for (let k = 0; k <= K; k++) { s += (k % 2 ? -1 : 1) * p; p *= x * x; } return s; };

// ---------------------------------------------------------------- residuos
/** Residuo en un polo de orden m por la fórmula límite, con derivadas por la fórmula de Cauchy sobre un círculo pequeño. */
export function residueAtPole(f: (z: C2) => C2, a: C2, m: number, rho = 1e-2): C2 {
  // g(z) = (z − a)^m f(z) es analítica cerca de a; Res = g^{(m−1)}(a)/(m−1)!
  const g = (z: C2) => cmul(cpow([z[0] - a[0], z[1] - a[1]], m), f(z));
  const d = cauchyFormula(g, a, m - 1, a, rho, 64);
  let fact = 1; for (let k = 2; k <= m - 1; k++) fact *= k;
  return [d[0] / fact, d[1] / fact];
}
export interface ResIntegral { id: string; label: string; tex: string; param: { name: string; values: number[] }; exact: (p: number) => number; numeric: (p: number) => number; poles: (p: number) => C2[]; note: string }
const simp = (g: (t: number) => number, a: number, b: number, n = 200001) => integralSimpson(g, a, b, n);
export const RES_INTEGRALS: ResIntegral[] = [
  { id: 'cuarta', label: '∫ dx/(1 + x⁴) en ℝ', tex: '\\int_{-\\infty}^{\\infty}\\frac{\\dd x}{1+x^4}=\\frac{\\pi}{\\sqrt2}', param: { name: '—', values: [0] }, exact: () => Math.PI / Math.SQRT2, numeric: () => simp((t) => { const x = Math.tan(t); return (1 + x * x) / (1 + x ** 4); }, -Math.PI / 2 + 1e-9, Math.PI / 2 - 1e-9), poles: () => [[Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2]], note: 'Semicircunferencia superior: polos e^{iπ/4} y e^{3iπ/4}.' },
  { id: 'coseno', label: '∫ cos(ax)/(1 + x²) en ℝ', tex: '\\int_{-\\infty}^{\\infty}\\frac{\\cos ax}{1+x^2}\\dd x=\\pi e^{-a}', param: { name: 'a', values: [0.5, 1, 2, 4] }, exact: (a) => Math.PI * Math.exp(-a), numeric: (a) => { const L = 200, g = (x: number) => 1 / (1 + x * x), dg = (x: number) => (-2 * x) / (1 + x * x) ** 2; const tail = -Math.sin(a * L) * g(L) / a - Math.cos(a * L) * dg(L) / (a * a); return 2 * (simp((x) => Math.cos(a * x) * g(x), 0, L, 200001) + tail); }, poles: () => [[0, 1]], note: 'Se integra e^{iaz}/(1+z²): el arco superior se anula (lema de Jordan); polo i.' },
  { id: 'trig', label: '∫₀^{2π} dθ/(a + cos θ)', tex: '\\int_0^{2\\pi}\\frac{\\dd\\theta}{a+\\cos\\theta}=\\frac{2\\pi}{\\sqrt{a^2-1}}', param: { name: 'a', values: [1.1, 1.5, 2, 5] }, exact: (a) => (2 * Math.PI) / Math.sqrt(a * a - 1), numeric: (a) => simp((t) => 1 / (a + Math.cos(t)), 0, 2 * Math.PI, 20001), poles: (a) => [[-a + Math.sqrt(a * a - 1), 0]], note: 'z = e^{iθ}: integral sobre |z| = 1 de 2/(i(z² + 2az + 1)); un polo dentro.' },
  { id: 'potencia', label: '∫₀^∞ x^{s−1}/(1 + x) dx', tex: '\\int_0^{\\infty}\\frac{x^{s-1}}{1+x}\\dd x=\\frac{\\pi}{\\sin\\pi s}', param: { name: 's', values: [0.25, 0.5, 0.75] }, exact: (s) => Math.PI / Math.sin(Math.PI * s), numeric: (s) => simp((u) => { const x = Math.exp(u); return x ** s / (1 + x); }, -80, 80, 200001), poles: () => [[-1, 0]], note: 'Contorno «ojo de cerradura» alrededor del corte [0, ∞); residuo en −1: e^{iπ(s−1)}.' },
];

// ---------------------------------------------------------------- principio del argumento
export interface ArgFamily { id: string; label: string; tex: string; f: (z: C2) => C2; zeros: C2[]; poles: C2[]; note: string }
const poly = (cs: number[]) => (z: C2): C2 => { let s: C2 = [0, 0]; for (let k = cs.length - 1; k >= 0; k--) s = [s[0] * z[0] - s[1] * z[1] + cs[k], s[0] * z[1] + s[1] * z[0]]; return s; };
export const ARG_FAMILIES: ArgFamily[] = [
  { id: 'rouche', label: 'z⁵ + 3z + 1', tex: 'p(z)=z^5+3z+1', f: poly([1, 3, 0, 0, 0, 1]), zeros: [], poles: [], note: 'Rouché: en |z| = 1 domina 3z (1 cero dentro); en |z| = 2 domina z⁵ (5 ceros).' },
  { id: 'racional', label: '(z − 0,5)²/(z + 0,3i)', tex: 'f(z)=\\frac{(z-0.5)^2}{z+0.3i}', f: (z) => cdiv(cmul([z[0] - 0.5, z[1]], [z[0] - 0.5, z[1]]), [z[0], z[1] + 0.3]), zeros: [[0.5, 0], [0.5, 0]], poles: [[0, -0.3]], note: 'Cero doble y polo simple: N − P = 2 − 1 = 1 si ambos están dentro.' },
  { id: 'exp', label: 'e^z − 2', tex: 'f(z)=e^z-2', f: (z) => { const e = cexp(z); return [e[0] - 2, e[1]]; }, zeros: [[Math.log(2), 0]], poles: [], note: 'Ceros ln 2 + 2πik: sólo k = 0 en |z| < 3.' },
];
/** Número de vueltas de f(γ) alrededor de 0, con γ(θ) = a + r e^{iθ}, sumando incrementos de argumento. */
export function windingOfImage(f: (z: C2) => C2, a: C2, r: number, M = 4000) {
  let total = 0, prev = carg(f([a[0] + r, a[1]]));
  const pts: C2[] = [];
  for (let k = 1; k <= M; k++) { const th = (2 * Math.PI * k) / M, w = f([a[0] + r * Math.cos(th), a[1] + r * Math.sin(th)]); pts.push(w); const ar = carg(w); let d = ar - prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; total += d; prev = ar; }
  return { winding: total / (2 * Math.PI), image: pts };
}
/** Raíces de un polinomio por Durand–Kerner (para contar cuántas caen en un disco). */
export function polyRoots(cs: number[], iters = 500): C2[] {
  const n = cs.length - 1, lead = cs[n], p = poly(cs.map((c) => c / lead));
  let z: C2[] = Array.from({ length: n }, (_, k) => cpow([0.4, 0.9], k));
  for (let it = 0; it < iters; it++) z = z.map((zi, i) => { let d: C2 = [1, 0]; z.forEach((zj, j) => { if (j !== i) d = cmul(d, [zi[0] - zj[0], zi[1] - zj[1]]); }); const q = cdiv(p(zi), d); return [zi[0] - q[0], zi[1] - q[1]]; });
  return z;
}

// ---------------------------------------------------------------- transformada de Laplace
export interface LapFamily { id: string; label: string; tex: string; f: (t: number) => number; F: ((s: number) => number) | null; sigmaC: number; sigmaA: number; note: string }
export const L_FAMILIES_T: LapFamily[] = [
  { id: 'exp', label: 'e^(t)', tex: 'f(t)=e^{t}', f: (t) => Math.exp(t), F: (s) => 1 / (s - 1), sigmaC: 1, sigmaA: 1, note: 'Orden exponencial 1: converge (absolutamente) para Re s > 1.' },
  { id: 'seno', label: 'sen(3t)', tex: 'f(t)=\\sin3t', f: (t) => Math.sin(3 * t), F: (s) => 3 / (s * s + 9), sigmaC: 0, sigmaA: 0, note: 'Acotada: converge para Re s > 0; F(s) = 3/(s² + 9) se extiende a ℂ salvo ±3i.' },
  { id: 'raiz', label: 't^(−1/2)', tex: 'f(t)=t^{-1/2}', f: (t) => (t > 0 ? 1 / Math.sqrt(t) : 0), F: (s) => Math.sqrt(Math.PI / s), sigmaC: 0, sigmaA: 0, note: 'No está acotada en 0 (no es continua a trozos), pero es integrable: F(s) = √(π/s).' },
  { id: 'oscila', label: 'eᵗ sen(eᵗ)', tex: 'f(t)=e^t\\sin(e^t)', f: (t) => Math.exp(t) * Math.sin(Math.exp(t)), F: null, sigmaC: 0, sigmaA: 1, note: 'σ_c = 0 < σ_a = 1: la integral converge (por oscilación) para Re s > 0 pero sólo absolutamente para Re s > 1.' },
];
/** ∫_0^T e^{−st} f(t) dt para s real (Simpson; con t = u² cerca de 0 para absorber t^{−1/2}). */
export function laplaceTruncated(fam: LapFamily, s: number, T: number, N = 20001) {
  if (fam.id === 'raiz') return integralSimpson((u) => 2 * Math.exp(-s * u * u), 0, Math.sqrt(T), N);
  if (fam.id === 'oscila') { // u = e^t: ∫_1^{e^T} u^{−s} sen u du (T se limita a 9 para acotar el coste)
    const U = Math.exp(Math.min(T, 9)); return integralSimpson((u) => u ** -s * Math.sin(u), 1, U, Math.max(N, 2 * Math.ceil(U * 10) + 1));
  }
  return integralSimpson((t) => Math.exp(-s * t) * fam.f(t), 0, T, N);
}

// ---------------------------------------------------------------- inversión de Bromwich
export interface BromFamily { id: string; label: string; tex: string; F: (s: C2) => C2; f: (t: number) => number; alpha: number; poles: C2[]; note: string }
const cinv2 = (z: C2) => cdiv([1, 0], z);
export const BROM_FAMILIES: BromFamily[] = [
  { id: 'dospolos', label: '1/((s + 1)(s + 2))', tex: 'F(s)=\\frac1{(s+1)(s+2)}', F: (s) => cinv2(cmul([s[0] + 1, s[1]], [s[0] + 2, s[1]])), f: (t) => Math.exp(-t) - Math.exp(-2 * t), alpha: -1, poles: [[-1, 0], [-2, 0]], note: 'Residuos e^{−t} y −e^{−2t}.' },
  { id: 'seno', label: '1/(s² + 1)', tex: 'F(s)=\\frac1{s^2+1}', F: (s) => cinv2([s[0] * s[0] - s[1] * s[1] + 1, 2 * s[0] * s[1]]), f: (t) => Math.sin(t), alpha: 0, poles: [[0, 1], [0, -1]], note: 'Polos ±i: residuos e^{±it}/(±2i), que suman sen t.' },
  { id: 'rampa', label: '1/s²', tex: 'F(s)=\\frac1{s^2}', F: (s) => cinv2(cmul(s, s)), f: (t) => t, alpha: 0, poles: [[0, 0]], note: 'Polo doble en 0: Res(e^{st}/s², 0) = t.' },
  { id: 'escalon', label: 'e^(−s)/s', tex: 'F(s)=\\frac{e^{-s}}s', F: (s) => cdiv(cexp([-s[0], -s[1]]), s), f: (t) => (t > 1 ? 1 : t === 1 ? 0.5 : 0), alpha: 0, poles: [[0, 0]], note: 'Escalón retrasado H(t − 1): F decae sólo como 1/|s|; en el salto la integral da ½ y aparece Gibbs.' },
];
/** f(t) ≈ (1/2π)∫_{−R}^{R} e^{(x+iy)t} F(x + iy) dy (parte real; las familias son reales en el eje real). */
export function bromwichTruncated(fam: BromFamily, t: number, x: number, R: number, N = 40001) {
  return integralSimpson((y) => { const s: C2 = [x, y], e = cexp([x * t, y * t]), v = cmul(e, fam.F(s)); return v[0]; }, -R, R, N) / (2 * Math.PI);
}
/** Suma de residuos de e^{st}F(s) en los polos (calculados por la fórmula límite con radio pequeño). */
export function bromwichResidues(fam: BromFamily, t: number) {
  // e^{−s}/s: el arco izquierdo sólo se anula si t − 1 > 0; para t < 1 se cierra por la derecha (sin polos) y vale 0.
  if (fam.id === 'escalon' && t <= 1) return t < 1 ? 0 : 0.5;
  let sum = 0;
  for (const p of fam.poles) { const r = residueAtPole((s) => cmul(cexp([s[0] * t, s[1] * t]), fam.F(s)), p, fam.id === 'rampa' ? 2 : 1); sum += r[0]; }
  return sum;
}

// ---------------------------------------------------------------- convolución (Laplace)
export interface ConvPair { id: string; label: string; tex: string; f: (t: number) => number; g: (t: number) => number; exact: (t: number) => number; sF: (s: number) => number; f0: number; fInf: number | null; note: string }
const H = (t: number) => (t > 0 ? 1 : t === 0 ? 0.5 : 0);
export const CONV_PAIRS: ConvPair[] = [
  { id: 'expo', label: 'e^(−t) ∗ e^(−2t)', tex: 'e^{-t}*e^{-2t}=e^{-t}-e^{-2t}', f: (t) => Math.exp(-t), g: (t) => Math.exp(-2 * t), exact: (t) => Math.exp(-t) - Math.exp(-2 * t), sF: (s) => s / (s + 1), f0: 1, fInf: 0, note: '$FG=\\frac1{(s+1)(s+2)}$; fracciones simples.' },
  { id: 'senos', label: 'sen ∗ sen', tex: '\\sin*\\sin=\\tfrac12(\\sin t-t\\cos t)', f: Math.sin, g: Math.sin, exact: (t) => (Math.sin(t) - t * Math.cos(t)) / 2, sF: (s) => s / (s * s + 1), f0: 0, fInf: null, note: '$FG=\\frac1{(s^2+1)^2}$: polo doble en $\\pm i$, resonancia (crecimiento lineal). $\\sin t$ no tiene límite en $\\infty$: el valor final no se aplica aunque $sF(s)\\to0$.' },
  { id: 'escalon', label: '1 ∗ cos', tex: '1*\\cos=\\sin t', f: () => 1, g: Math.cos, exact: Math.sin, sF: () => 1, f0: 1, fInf: 1, note: 'Convolucionar con el escalón es integrar: $FG=\\frac1s\\cdot\\frac{s}{s^2+1}$.' },
  { id: 'retardo', label: 'H(t−1) ∗ e^(−t)', tex: 'H(t-1)*e^{-t}=H(t-1)\\,(1-e^{-(t-1)})', f: (t) => H(t - 1), g: (t) => Math.exp(-t), exact: (t) => (t > 1 ? 1 - Math.exp(-(t - 1)) : 0), sF: (s) => Math.exp(-s), f0: 0, fInf: 1, note: '$FG=\\frac{e^{-s}}{s(s+1)}$: el retardo se traslada. El salto de $H$ hace que la cuadratura sea sólo $O(h)$.' },
];
/** (f∗g)(t) por la regla del trapecio con n subintervalos. */
export function convolveAt(p: ConvPair, t: number, n = 400) {
  if (t <= 0) return 0;
  const h = t / n; let s = 0;
  for (let i = 0; i <= n; i++) { const tau = i * h, w = i === 0 || i === n ? 0.5 : 1; s += w * p.f(tau) * p.g(t - tau); }
  return s * h;
}
/** sF(s) en s grande y pequeño, frente a f(0⁺) y f(∞). */
export function valueLimits(p: ConvPair) { return { sBig: p.sF(1e6), sSmall: p.sF(1e-6), f0: p.f0, fInf: p.fInf }; }

// ---------------------------------------------------------------- EDO: Picard
export interface OdeFamily { id: string; label: string; tex: string; f: (t: number, y: number) => number; y0: number; T: number; exact: (t: number, y0?: number) => number; L: number | null; note: string }
export const ODE_FAMILIES: OdeFamily[] = [
  { id: 'lineal', label: "y′ = y, y(0) = 1", tex: "y'=y,\\ y(0)=1", f: (_t, y) => y, y0: 1, T: 1.6, exact: (t, y0 = 1) => y0 * Math.exp(t), L: 1, note: 'Las iteraciones son los polinomios de Taylor de $e^t$.' },
  { id: 'cuadrado', label: "y′ = y², y(0) = 1", tex: "y'=y^2,\\ y(0)=1", f: (_t, y) => y * y, y0: 1, T: 0.9, exact: (t, y0 = 1) => y0 / (1 - y0 * t), L: null, note: 'Explota en $t=1$. Picard local sólo garantiza $|t|\\le\\frac14$; las iteraciones convergen cada vez más despacio cerca de $1$.' },
  { id: 'raiz', label: "y′ = √|y|, y(0) = 0", tex: "y'=\\sqrt{|y|},\\ y(0)=0", f: (_t, y) => Math.sqrt(Math.abs(y)), y0: 0, T: 2, exact: (t) => (t * t) / 4, L: null, note: 'No es Lipschitz en $0$: $y\\equiv0$ e $y=\\frac{t^2}4$ son ambas soluciones. Las iteraciones desde $0$ se quedan en $0$; la curva «exacta» dibujada es la otra solución.' },
  { id: 'seno', label: "y′ = sen y, y(0) = 1", tex: "y'=\\sin y,\\ y(0)=1", f: (_t, y) => Math.sin(y), y0: 1, T: 5, exact: (t, y0 = 1) => 2 * Math.atan(Math.tan(y0 / 2) * Math.exp(t)), L: 1, note: 'Lipschitz con $L=1$; las soluciones tienden al equilibrio estable $\\pi$.' },
];
/** Iteraciones de Picard y_0, …, y_k en una malla de n+1 puntos de [0, T] (trapecio acumulado). */
export function picardIterates(fam: OdeFamily, k: number, n = 800) {
  const h = fam.T / n, ts = Array.from({ length: n + 1 }, (_, i) => i * h);
  let y = ts.map(() => fam.y0); const out = [y];
  for (let j = 0; j < k; j++) {
    const fv = ts.map((t, i) => fam.f(t, y[i])), ny = [fam.y0];
    for (let i = 1; i <= n; i++) ny.push(ny[i - 1] + (h / 2) * (fv[i - 1] + fv[i]));
    y = ny; out.push(y);
  }
  return { ts, iterates: out };
}
/** Separación de dos soluciones exactas de y′ = sen y frente a la cota de Grönwall δe^t. */
export function gronwallSeparation(delta: number, ts: number[]) {
  const s = ODE_FAMILIES.find((q) => q.id === 'seno')!;
  return ts.map((t) => ({ t, sep: Math.abs(s.exact(t, 1 + delta) - s.exact(t, 1)), bound: delta * Math.exp(t) }));
}

// ---------------------------------------------------------------- Laplace en EDO: segundo orden y Hurwitz
/** Respuesta al escalón exacta de ω²/(s² + 2ζωs + ω²) con 0 < ζ < 1. */
export function stepExact(zeta: number, t: number, wn = 1) {
  const wd = wn * Math.sqrt(1 - zeta * zeta), phi = Math.acos(zeta);
  return 1 - (Math.exp(-zeta * wn * t) / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t + phi);
}
/** RK4 para y'' + 2ζω y' + ω² y = ω² (escalón), datos nulos. */
export function stepRK4(zeta: number, T = 20, h = 0.01, wn = 1) {
  const f = (y: number, v: number): [number, number] => [v, wn * wn * (1 - y) - 2 * zeta * wn * v];
  let y = 0, v = 0; const ts = [0], ys = [0];
  const n = Math.round(T / h);
  for (let i = 0; i < n; i++) {
    const k1 = f(y, v), k2 = f(y + (h / 2) * k1[0], v + (h / 2) * k1[1]), k3 = f(y + (h / 2) * k2[0], v + (h / 2) * k2[1]), k4 = f(y + h * k3[0], v + h * k3[1]);
    y += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    ts.push((i + 1) * h); ys.push(y);
  }
  return { ts, ys };
}
export const overshootFormula = (zeta: number) => Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta));
/** Raíces de s³ + 3s² + 3s + 1 + K y su máxima parte real. */
export function loopRoots(K: number) { const r = polyRoots([1 + K, 3, 3, 1]); return { roots: r, maxRe: Math.max(...r.map((z) => z[0])) }; }
export const hurwitz3 = (a: number, b: number, c: number) => a > 0 && b > 0 && c > 0 && a * b > c;

// ---------------------------------------------------------------- operadores: serie de Neumann
export type NeumannKernel = 'fredholm' | 'volterra';
/** Sumas parciales f_k = Σ_{j≤k} (λK)^j 1 en una malla de n+1 nodos de [0, 1]; devuelve el error máximo frente a la exacta para cada k. */
export function neumannErrors(kernel: NeumannKernel, lambda: number, K = 30, n = 200) {
  const h = 1 / n, s = Array.from({ length: n + 1 }, (_, i) => i * h);
  const apply = (f: number[]) => {
    if (kernel === 'fredholm') { let I = 0; for (let i = 0; i <= n; i++) I += (i === 0 || i === n ? 0.5 : 1) * s[i] * f[i]; I *= h; return s.map((x) => x * I); }
    const out = [0]; for (let i = 1; i <= n; i++) out.push(out[i - 1] + (h / 2) * (f[i - 1] + f[i])); return out;
  };
  const exact = s.map((x) => (kernel === 'fredholm' ? 1 + lambda * x * (0.5 / (1 - lambda / 3)) : Math.exp(lambda * x)));
  let term = s.map(() => 1), sum = term.slice(); const errs: number[] = [];
  for (let k = 0; k <= K; k++) {
    errs.push(Math.max(...sum.map((v, i) => Math.abs(v - exact[i]))));
    term = apply(term).map((v) => lambda * v); sum = sum.map((v, i) => v + term[i]);
  }
  return { s, exact, errs, last: sum };
}

// ---------------------------------------------------------------- Banach–Steinhaus: Λ_N f = S_N f(0)
const dirichletAt = (N: number, x: number) => (Math.abs(x) < 1e-12 ? 2 * N + 1 : Math.sin((N + 0.5) * x) / Math.sin(x / 2));
/** Λ_N f_N con f_N = tanh(D_N/ε): continua, |f_N| ≤ 1, casi el signo de D_N. */
export function lambdaOnSignApprox(N: number, eps = 0.05) {
  const M = 2 * Math.max(400, 80 * (N + 1)) + 1;
  return integralSimpson((x) => { const d = dirichletAt(N, x); return Math.tanh(d / eps) * d; }, 0, Math.PI, M) / Math.PI;
}
export const lebesgueAsymptotic = (N: number) => (4 / (Math.PI * Math.PI)) * Math.log(N);

// ---------------------------------------------------------------- teorema espectral: Green de −u″
/** Autovalores y autovectores de una matriz simétrica por el método de Jacobi cíclico. */
export function jacobiEigen(A0: number[][], sweeps = 60) {
  const n = A0.length, A = A0.map((r) => r.slice()), V: number[][] = A0.map((_, i) => A0.map((__, j) => (i === j ? 1 : 0)));
  for (let s = 0; s < sweeps; s++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), sn = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - sn * akq; A[k][q] = sn * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - sn * aqk; A[q][k] = sn * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - sn * vkq; V[k][q] = sn * vkp + c * vkq; }
    }
  }
  const idx = A.map((_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  return { values: idx.map((i) => A[i][i]), vectors: idx.map((i) => V.map((r) => r[i])) };
}
export const greenKernel = (x: number, y: number) => Math.min(x, y) * (1 - Math.max(x, y));
/** Nyström en el punto medio con N nodos: autovalores μ_n y autovectores normalizados en L²(0, 1). */
export function greenSpectrum(N = 80) {
  const h = 1 / N, xs = Array.from({ length: N }, (_, i) => (i + 0.5) * h);
  const A = xs.map((x) => xs.map((y) => h * greenKernel(x, y)));
  const { values, vectors } = jacobiEigen(A);
  const fns = vectors.map((v) => { const s = Math.sign(v[0]) || 1; return v.map((c) => (s * c) / Math.sqrt(h)); });
  return { xs, mu: values, phi: fns };
}
export const SPEC_FUNCS: { id: string; label: string; f: (x: number) => number }[] = [
  { id: 'tienda', label: 'tienda: 1 − |2x − 1|', f: (x) => 1 - Math.abs(2 * x - 1) },
  { id: 'escalon', label: 'escalón en x = 0,3', f: (x) => (x < 0.3 ? 1 : 0) },
  { id: 'parabola', label: 'x(1 − x)', f: (x) => x * (1 - x) },
];
/** Error L² de la reconstrucción con los primeros n autovectores discretos. */
export function spectralReconstruction(sp: ReturnType<typeof greenSpectrum>, f: (x: number) => number, n: number) {
  const h = 1 / sp.xs.length, fx = sp.xs.map(f);
  const rec = sp.xs.map(() => 0);
  for (let k = 0; k < n; k++) { const c = sp.phi[k].reduce((s, v, i) => s + h * v * fx[i], 0); sp.phi[k].forEach((v, i) => { rec[i] += c * v; }); }
  const err = Math.sqrt(sp.xs.reduce((s, _, i) => s + h * (fx[i] - rec[i]) ** 2, 0));
  return { rec, err };
}

// ---------------------------------------------------------------- Sturm–Liouville por disparo
export interface SLProblem { id: string; label: string; tex: string; p: (x: number) => number; q: (x: number) => number; r: (x: number) => number; /** dato inicial (y, p y′) en 0 */ init: [number, number]; /** residuo de la condición en 1 */ bc1: (y: number, py: number) => number; exact?: (n: number) => number; note: string }
const A0 = -2, AL = 3;
export const SL_PROBLEMS: SLProblem[] = [
  { id: 'dirichlet', label: "−y″ = λy, Dirichlet", tex: "-y''=\\lambda y,\\ y(0)=y(1)=0", p: () => 1, q: () => 0, r: () => 1, init: [0, 1], bc1: (y) => y, exact: (n) => (n * Math.PI) ** 2, note: 'λₙ = n²π²; autofunciones sen nπx.' },
  { id: 'robin', label: "−y″ = λy, Robin a₀ = −2, a_l = 3", tex: "-y''=\\lambda y,\\ y'(0)-a_0y(0)=0,\\ y'(1)+a_ly(1)=0,\\ a_0=-2,\\ a_l=3", p: () => 1, q: () => 0, r: () => 1, init: [1, A0], bc1: (y, py) => py + AL * y, note: 'Strauss §4.3: con $a_0<0$, $a_l>-a_0$ y $a_0+a_l<-a_0a_l\\,l$ hay exactamente un autovalor negativo.' },
  { id: 'variable', label: "−((1+x)y′)′ = λy, Dirichlet", tex: "-((1+x)y')'=\\lambda y,\\ y(0)=y(1)=0", p: (x) => 1 + x, q: () => 0, r: () => 1, init: [0, 1], bc1: (y) => y, note: 'Sin fórmula cerrada (funciones de Bessel). Asintótica de Liouville: λₙ ≈ (nπ / ∫√(r/p))², con ∫√(r/p) = 2(√2 − 1).' },
];
/** Integra (y, py)′ = (py/p, (q − λr)y) con RK4; devuelve la trayectoria. */
export function slShoot(P: SLProblem, lam: number, n = 400) {
  const h = 1 / n; let y = P.init[0], z = P.init[1]; const ys = [y];
  const f = (x: number, y: number, z: number): [number, number] => [z / P.p(x), (P.q(x) - lam * P.r(x)) * y];
  for (let i = 0; i < n; i++) {
    const x = i * h, k1 = f(x, y, z), k2 = f(x + h / 2, y + (h / 2) * k1[0], z + (h / 2) * k1[1]), k3 = f(x + h / 2, y + (h / 2) * k2[0], z + (h / 2) * k2[1]), k4 = f(x + h, y + h * k3[0], z + h * k3[1]);
    y += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); z += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); ys.push(y);
  }
  return { ys, residual: P.bc1(y, z) };
}
/** Primeros m autovalores por barrido en λ y bisección del residuo. */
export function slEigenvalues(P: SLProblem, m = 5, lmin = -20, lmax = 400, steps = 840) {
  const out: number[] = []; let a = lmin, fa = slShoot(P, a).residual;
  for (let i = 1; i <= steps && out.length < m; i++) {
    const b = lmin + ((lmax - lmin) * i) / steps, fb = slShoot(P, b).residual;
    if (fa * fb < 0) { let lo = a, hi = b, flo = fa; for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2, fm = slShoot(P, mid).residual; if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; } } out.push((lo + hi) / 2); }
    a = b; fa = fb;
  }
  return out;
}
/** Autofunción normalizada en L²_r y número de ceros interiores. */
export function slEigenfunction(P: SLProblem, lam: number, n = 400) {
  const { ys } = slShoot(P, lam, n), h = 1 / n;
  let nrm = 0; ys.forEach((v, i) => { nrm += (i === 0 || i === n ? 0.5 : 1) * h * P.r(i * h) * v * v; });
  const s = Math.sqrt(nrm), phi = ys.map((v) => v / s);
  let zeros = 0; for (let i = 2; i < n - 1; i++) if (phi[i - 1] * phi[i] < 0) zeros++;
  return { xs: ys.map((_, i) => i * h), phi, zeros };
}
/** Raíces exactas de la ecuación de Robin de Strauss (l = 1): negativa vía γ, positivas vía β. */
export function robinExact(m = 5) {
  const g = (gm: number) => (gm * gm + A0 * AL) * Math.sinh(gm) + (A0 + AL) * gm * Math.cosh(gm);
  const f = (b: number) => (A0 * AL - b * b) * Math.sin(b) + (A0 + AL) * b * Math.cos(b);
  const bis = (F: (x: number) => number, lo: number, hi: number) => { let flo = F(lo); for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2, fm = F(mid); if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; } } return (lo + hi) / 2; };
  const out: number[] = [];
  for (let i = 0; i < 2000; i++) { const lo = 1e-6 + i * 0.005, hi = lo + 0.005; if (g(lo) * g(hi) < 0) out.push(-(bis(g, lo, hi) ** 2)); }
  for (let i = 0; i < 20000 && out.length < m; i++) { const lo = 1e-6 + i * 0.002, hi = lo + 0.002; if (f(lo) * f(hi) < 0) out.push(bis(f, lo, hi) ** 2); }
  return out;
}

// ---------------------------------------------------------------- calor y ondas en (0, 1) con Dirichlet
export const PDE_DATA: { id: string; label: string; f: (x: number) => number }[] = [
  { id: 'escalon', label: 'escalón: φ = 1', f: () => 1 },
  { id: 'triangulo', label: 'triángulo centrado (cuerda pulsada)', f: (x) => 1 - Math.abs(2 * x - 1) },
  { id: 'asimetrico', label: 'triángulo con pico en 0,3', f: (x) => (x < 0.3 ? x / 0.3 : (1 - x) / 0.7) },
];
export function sineCoeffs(f: (x: number) => number, N = 200) {
  return Array.from({ length: N }, (_, k) => 2 * integralSimpson((x) => f(x) * Math.sin((k + 1) * Math.PI * x), 0, 1, 4001));
}
export const heatSol = (b: number[], x: number, t: number) => b.reduce((s, bn, k) => s + bn * Math.exp(-(((k + 1) * Math.PI) ** 2) * t) * Math.sin((k + 1) * Math.PI * x), 0);
export const waveSol = (b: number[], x: number, t: number) => b.reduce((s, bn, k) => s + bn * Math.cos((k + 1) * Math.PI * t) * Math.sin((k + 1) * Math.PI * x), 0);
export function oddPeriodic(f: (x: number) => number) { return (x: number) => { const y = ((x % 2) + 2) % 2; return y <= 1 ? f(y) : -f(2 - y); }; }
export function dalembert(f: (x: number) => number, x: number, t: number) { const F = oddPeriodic(f); return 0.5 * (F(x - t) + F(x + t)); }
/** ∫₀¹ u² para el calor (Parseval) y energía de la cuerda ½∫(u_t² + u_x²) (constante). */
export const heatL2 = (b: number[], t: number) => 0.5 * b.reduce((s, bn, k) => s + bn * bn * Math.exp(-2 * (((k + 1) * Math.PI) ** 2) * t), 0);
export const waveEnergy = (b: number[]) => 0.25 * b.reduce((s, bn, k) => s + ((k + 1) * Math.PI) ** 2 * bn * bn, 0);

// ---------------------------------------------------------------- Green: núcleos de Poisson (semiplano) y de calor
export function erfNum(x: number) { const s = Math.sign(x), a = Math.min(Math.abs(x), 8); return (s * 2 / Math.sqrt(Math.PI)) * integralSimpson((u) => Math.exp(-u * u), 0, a, 4001); }
export const poissonHalf = (x: number, y: number) => y / (Math.PI * (x * x + y * y));
export const heatKernel = (x: number, t: number) => Math.exp(-(x * x) / (4 * t)) / Math.sqrt(4 * Math.PI * t);
/** u = P_y ∗ 1_[−1,1] y S_t ∗ 1_[−1,1]: numérica (Simpson) y cerrada. */
export function poissonStep(x: number, y: number) { return { num: integralSimpson((s) => poissonHalf(x - s, y), -1, 1, 4001), exact: (Math.atan((1 - x) / y) + Math.atan((1 + x) / y)) / Math.PI }; }
export function heatStep(x: number, t: number) { return { num: integralSimpson((s) => heatKernel(x - s, t), -1, 1, 4001), exact: 0.5 * (erfNum((1 - x) / (2 * Math.sqrt(t))) + erfNum((1 + x) / (2 * Math.sqrt(t)))) }; }
/** Laplaciano discreto de u(x, y) = P_y ∗ 1_[−1,1] (fórmula cerrada) con paso h. */
export function poissonLaplacian(x: number, y: number, h = 1e-3) {
  const u = (a: number, b: number) => poissonStep(a, b).exact;
  return (u(x + h, y) + u(x - h, y) + u(x, y + h) + u(x, y - h) - 4 * u(x, y)) / (h * h);
}

// ---------------------------------------------------------------- numérico: esquema explícito y elementos finitos 1D
/** Esquema explícito para u_t = u_xx en (0, 1), Dirichlet nulo, dato φ, J subintervalos, hasta T. */
export function heatExplicit(phi: (x: number) => number, J: number, s: number, T: number) {
  const dx = 1 / J, dt = s * dx * dx, steps = Math.round(T / dt);
  let u = Array.from({ length: J + 1 }, (_, j) => (j === 0 || j === J ? 0 : phi(j * dx)));
  for (let n = 0; n < steps; n++) { const v = u.slice(); for (let j = 1; j < J; j++) v[j] = u[j] + s * (u[j + 1] - 2 * u[j] + u[j - 1]); u = v; }
  return { xs: u.map((_, j) => j * dx), u, steps, tFinal: steps * dt };
}
export const amplification = (s: number, k: number, J: number) => 1 - 4 * s * Math.sin((k * Math.PI) / (2 * J)) ** 2;
/** Resuelve un sistema tridiagonal (Thomas). */
export function thomas(a: number[], b: number[], c: number[], d: number[]) {
  const n = b.length, cp = new Array(n), dp = new Array(n), x = new Array(n);
  cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0];
  for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; }
  x[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1];
  return x as number[];
}
/** Elementos finitos lineales para −u″ = f, u(0) = u(1) = 0 con N subintervalos; errores frente a u exacta. */
export function fem1d(N: number, f: (x: number) => number, u: (x: number) => number, du: (x: number) => number) {
  const h = 1 / N, n = N - 1;
  const F = Array.from({ length: n }, (_, k) => { const xj = (k + 1) * h; return integralSimpson((x) => f(x) * (1 - Math.abs(x - xj) / h), xj - h, xj + h, 201); });
  const U = thomas(Array(n).fill(-1 / h), Array(n).fill(2 / h), Array(n).fill(-1 / h), F);
  const nodal = [0, ...U, 0];
  const nodalErr = Math.max(...nodal.map((v, j) => Math.abs(v - u(j * h))));
  let e2 = 0; for (let j = 0; j < N; j++) { const slope = (nodal[j + 1] - nodal[j]) / h; e2 += integralSimpson((x) => (du(x) - slope) ** 2, j * h, (j + 1) * h, 41); }
  return { xs: nodal.map((_, j) => j * h), nodal, nodalErr, energyErr: Math.sqrt(e2) };
}

// ---------------------------------------------------------------- Sobolev: barra con dos materiales
const P_L = 1, P_R = 10, C_FLUX = (0.125 / P_L + 0.375 / P_R) / (0.5 / P_L + 0.5 / P_R);
export const barP = (x: number) => (x < 0.5 ? P_L : P_R);
export const barFlux = C_FLUX;
export const barExact = (x: number) => (x <= 0.5 ? (C_FLUX * x - (x * x) / 2) / P_L : (C_FLUX * 0.5 - 0.125) / P_L + (C_FLUX * (x - 0.5) - (x * x - 0.25) / 2) / P_R);
export const barExactD = (x: number) => (C_FLUX - x) / barP(x);
/** Elementos finitos lineales para −(pu′)′ = 1 con la p de la barra; rigidez exacta ∫_e p / h². */
export function femBar(N: number) {
  const h = 1 / N, n = N - 1;
  const pe = Array.from({ length: N }, (_, e) => { const a = e * h, b = a + h; const left = Math.max(0, Math.min(b, 0.5) - a), right = h - left; return (left * P_L + right * P_R) / h; });
  const diag = Array.from({ length: n }, (_, k) => (pe[k] + pe[k + 1]) / h), off = Array.from({ length: n }, (_, k) => -pe[k + 1] / h);
  const U = thomas([0, ...off.slice(0, n - 1)], diag, [...off.slice(0, n - 1), 0], Array(n).fill(h));
  const nodal = [0, ...U, 0];
  const nodalErr = Math.max(...nodal.map((v, j) => Math.abs(v - barExact(j * h))));
  let e2 = 0;
  for (let e = 0; e < N; e++) {
    const a = e * h, b = a + h, slope = (nodal[e + 1] - nodal[e]) / h;
    const g = (x: number) => barP(x) * (barExactD(x) - slope) ** 2;
    const eps = 1e-12;
    if (a < 0.5 - eps && b > 0.5 + eps) e2 += integralSimpson(g, a + eps, 0.5 - eps, 41) + integralSimpson(g, 0.5 + eps, b - eps, 41); else e2 += integralSimpson(g, a + eps, b - eps, 41);
  }
  return { xs: nodal.map((_, j) => j * h), nodal, nodalErr, energyErr: Math.sqrt(e2) };
}

// ---------------------------------------------------------------- sistemas LTI: RC frente a paso bajo ideal
export const RC_TAU = 0.2, IDEAL_W = 5;
export const rcH = (w: number) => ({ mag: 1 / Math.sqrt(1 + (w * RC_TAU) ** 2), phase: -Math.atan(w * RC_TAU) });
export const rcImpulse = (t: number) => (t >= 0 ? Math.exp(-t / RC_TAU) / RC_TAU : 0);
export const idealImpulse = (t: number) => (Math.abs(t) < 1e-12 ? IDEAL_W / Math.PI : Math.sin(IDEAL_W * t) / (Math.PI * t));
export const sineIntegral = (x: number) => integralSimpson((u) => (Math.abs(u) < 1e-12 ? 1 : Math.sin(u) / u), 0, x, 2 * Math.max(200, Math.ceil(Math.abs(x) * 40)) + 1);
export const idealStep = (t: number) => 0.5 + sineIntegral(IDEAL_W * t) / Math.PI;
export const rcStep = (t: number) => (t > 0 ? 1 - Math.exp(-t / RC_TAU) : 0);
/** Respuesta en régimen permanente a cos(ωt): convolución numérica y ajuste de amplitud y fase en t = 0. */
export function measuredResponse(filter: 'rc' | 'ideal', w: number) {
  const h = filter === 'rc' ? rcImpulse : idealImpulse, [a, b] = filter === 'rc' ? [0, 6] : [-60, 60];
  const n = filter === 'rc' ? 6001 : 60001;
  const c = integralSimpson((s) => h(s) * Math.cos(-w * s), a, b, n), sn = integralSimpson((s) => h(s) * Math.sin(-w * s), a, b, n);
  // y(t) = Re(H e^{iωt}) con H = c + i·sn
  return { mag: Math.hypot(c, sn), phase: Math.atan2(sn, c) };
}
export const absIntegral = (filter: 'rc' | 'ideal', T: number) => filter === 'rc' ? 1 - Math.exp(-T / RC_TAU) : 2 * integralSimpson((t) => Math.abs(idealImpulse(t)), 0, T, 2 * Math.ceil(T * 200) + 1);

// ---------------------------------------------------------------- muestreo, aliasing y ventanas
export const sincN = (u: number) => (Math.abs(u) < 1e-12 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));
export function aliasFreq(f0: number, fs: number) { const m = Math.round(f0 / fs); return Math.abs(f0 - m * fs); }
/** Reconstrucción de Shannon de cos(2π f0 t) muestreado a fs con las muestras |k| ≤ K. */
export function shannonCos(f0: number, fs: number, t: number, K = 400) {
  const T = 1 / fs; let s = 0; for (let k = -K; k <= K; k++) s += Math.cos(2 * Math.PI * f0 * k * T) * sincN((t - k * T) / T); return s;
}
export type WindowKind = 'rect' | 'hann';
export const windowFn = (kind: WindowKind, n: number, N: number) => (kind === 'rect' ? 1 : Math.sin((Math.PI * n) / N) ** 2);
/** |DFT| en dB (normalizado al máximo) de N muestras de cos(2π·bin·n/N) con ventana, rellenadas a M. */
export function windowedSpectrum(kind: WindowKind, bin: number, N = 64, M = 1024) {
  const x: Cplx[] = Array.from({ length: M }, (_, n) => ({ re: n < N ? windowFn(kind, n, N) * Math.cos((2 * Math.PI * bin * n) / N) : 0, im: 0 }));
  const X = fftRecursive(x).X.slice(0, M / 2).map((z) => Math.hypot(z.re, z.im));
  const mx = Math.max(...X); return X.map((v) => 20 * Math.log10(Math.max(v / mx, 1e-12)));
}
/** Lóbulo lateral máximo (dB) del espectro de la propia ventana. */
export function peakSidelobe(kind: WindowKind, N = 64, M = 8192) {
  const x: Cplx[] = Array.from({ length: M }, (_, n) => ({ re: n < N ? windowFn(kind, n, N) : 0, im: 0 }));
  const X = fftRecursive(x).X.slice(0, M / 2).map((z) => Math.hypot(z.re, z.im)); const mx = X[0];
  let i = 1; while (i < X.length - 1 && !(X[i] <= X[i - 1] && X[i] <= X[i + 1])) i++; // primer mínimo
  return 20 * Math.log10(Math.max(...X.slice(i)) / mx);
}

// ---------------------------------------------------------------- densidad espectral y Welch
export function mulberry32(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function gaussianNoise(n: number, seed = 12345) { const r = mulberry32(seed), out: number[] = []; while (out.length < n) { const u = Math.max(r(), 1e-300), v = r(), m = Math.sqrt(-2 * Math.log(u)); out.push(m * Math.cos(2 * Math.PI * v), m * Math.sin(2 * Math.PI * v)); } return out.slice(0, n); }
export const AR_A = 0.9;
export const arPSD = (f: number) => 1 / (1 - 2 * AR_A * Math.cos(2 * Math.PI * f) + AR_A * AR_A);
export function arProcess(N: number, seed = 12345, burn = 500) { const x = gaussianNoise(N + burn, seed); const y: number[] = []; let prev = 0; for (const v of x) { prev = AR_A * prev + v; y.push(prev); } return y.slice(burn); }
/** Welch con K segmentos disjuntos de longitud L = N/K (potencia de 2) y ventana; devuelve f_k = k/L, k = 1..L/2−1. */
export function welch(y: number[], K: number, kind: WindowKind = 'rect') {
  const N = y.length, L = Math.floor(N / K), w = Array.from({ length: L }, (_, n) => windowFn(kind, n, L));
  const U = w.reduce((s, v) => s + v * v, 0) / L, acc = new Array(L).fill(0);
  for (let i = 0; i < K; i++) {
    const seg: Cplx[] = Array.from({ length: L }, (_, n) => ({ re: w[n] * y[i * L + n], im: 0 }));
    fftRecursive(seg).X.forEach((z, k) => { acc[k] += (z.re * z.re + z.im * z.im) / (L * U); });
  }
  const fs: number[] = [], est: number[] = [];
  for (let k = 1; k < L / 2; k++) { fs.push(k / L); est.push(acc[k] / K); }
  return { fs, est };
}
export function ratioStd(fs: number[], est: number[], fmin = 0.05) { const r = fs.map((f, i) => (f >= fmin ? est[i] / arPSD(f) : NaN)).filter((v) => !Number.isNaN(v)); const m = r.reduce((a, b) => a + b, 0) / r.length; return { mean: m, std: Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / r.length) }; }

// ---------------------------------------------------------------- transformada de Hilbert por FFT
export function fftC(x: Cplx[]) { return fftRecursive(x).X; }
export function ifftC(X: Cplx[]) { const N = X.length; return fftRecursive(X.map((z) => ({ re: z.re, im: -z.im }))).X.map((z) => ({ re: z.re / N, im: -z.im / N })); }
/** Transformada de Hilbert periódica (multiplicador −i·sgn) de muestras reales; N potencia de 2. */
export function hilbertFFT(x: number[]) {
  const N = x.length, X = fftC(x.map((v) => ({ re: v, im: 0 })));
  const Y = X.map((z, k) => (k === 0 || k === N / 2 ? { re: 0, im: 0 } : k < N / 2 ? { re: z.im, im: -z.re } : { re: -z.im, im: z.re }));
  return ifftC(Y).map((z) => z.re);
}
export const HT_SIGNALS: { id: string; label: string; x: (t: number) => number; env: (t: number) => number; freq: (t: number) => number }[] = [
  { id: 'am', label: 'AM: (1 + ½cos 2πt)·cos(2π·20t)', x: (t) => (1 + 0.5 * Math.cos(2 * Math.PI * t)) * Math.cos(2 * Math.PI * 20 * t), env: (t) => 1 + 0.5 * Math.cos(2 * Math.PI * t), freq: () => 20 },
  { id: 'baja', label: 'gaussiana con portadora baja (1,5 Hz)', x: (t) => Math.exp(-(((t - 2) / 0.3) ** 2)) * Math.cos(2 * Math.PI * 1.5 * t), env: (t) => Math.exp(-(((t - 2) / 0.3) ** 2)), freq: () => 1.5 },
  { id: 'chirp', label: 'chirp: 15 + 5(t − 2) Hz con envolvente de Hann', x: (t) => Math.sin((Math.PI * t) / 4) ** 2 * Math.cos(2 * Math.PI * (15 * t + 2.5 * (t - 2) ** 2)), env: (t) => Math.sin((Math.PI * t) / 4) ** 2, freq: (t) => 15 + 5 * (t - 2) },
];
/** Envolvente y frecuencia instantánea; errores máximos en [1, 3]. */
export function analyticSignal(id: string, N = 4096, L = 4) {
  const S = HT_SIGNALS.find((q) => q.id === id)!, dt = L / N, ts = Array.from({ length: N }, (_, i) => i * dt);
  const x = ts.map(S.x), h = hilbertFFT(x), env = x.map((v, i) => Math.hypot(v, h[i]));
  const ph = x.map((v, i) => Math.atan2(h[i], v)); for (let i = 1; i < N; i++) { while (ph[i] - ph[i - 1] > Math.PI) ph[i] -= 2 * Math.PI; while (ph[i] - ph[i - 1] < -Math.PI) ph[i] += 2 * Math.PI; }
  const fi = ph.map((_, i) => (i === 0 || i === N - 1 ? NaN : (ph[i + 1] - ph[i - 1]) / (4 * Math.PI * dt)));
  let eEnv = 0, eFreq = 0; ts.forEach((t, i) => { if (t >= 1 && t <= 3) { eEnv = Math.max(eEnv, Math.abs(env[i] - S.env(t))); if (S.env(t) > 0.05) eFreq = Math.max(eFreq, Math.abs(fi[i] - S.freq(t))); } });
  return { ts, x, h, env, fi, eEnv, eFreq };
}

// ---------------------------------------------------------------- wavelets de Haar
/** Transformada de Haar ortonormal: [a_final, d_nivel_grueso, …, d_nivel_fino]. */
export function haarForward(x: number[]) {
  let a = x.slice(); const details: number[][] = [];
  while (a.length > 1) { const na: number[] = [], d: number[] = []; for (let k = 0; k < a.length / 2; k++) { na.push((a[2 * k] + a[2 * k + 1]) / Math.SQRT2); d.push((a[2 * k] - a[2 * k + 1]) / Math.SQRT2); } details.unshift(d); a = na; }
  return { approx: a[0], details };
}
export function haarInverse(approx: number, details: number[][]) {
  let a = [approx]; for (const d of details) { const na: number[] = []; for (let k = 0; k < a.length; k++) { na.push((a[k] + d[k]) / Math.SQRT2, (a[k] - d[k]) / Math.SQRT2); } a = na; } return a;
}
export const WV_SIGNALS: { id: string; label: string; f: (t: number) => number }[] = [
  { id: 'salto', label: 'sen(4πt) + salto en t = 0,37', f: (t) => Math.sin(4 * Math.PI * t) + (t >= 0.37 ? 1 : 0) },
  { id: 'rafaga', label: 'ráfaga localizada en t = 0,7', f: (t) => Math.exp(-(((t - 0.7) / 0.02) ** 2)) * Math.cos(2 * Math.PI * 60 * t) },
  { id: 'suave', label: 'suave periódica: e^{cos 2πt}', f: (t) => Math.exp(Math.cos(2 * Math.PI * t)) },
];
const relErr = (x: number[], y: number[]) => Math.sqrt(x.reduce((s, v, i) => s + (v - y[i]) ** 2, 0) / x.reduce((s, v) => s + v * v, 0));
/** Compresión: conservar los M coeficientes de mayor módulo (Haar) o M reales (Fourier). */
export function compressHaar(x: number[], M: number) {
  const { approx, details } = haarForward(x); const all = [Math.abs(approx), ...details.flat().map(Math.abs)].sort((a, b) => b - a); const thr = all[Math.min(M, all.length) - 1] ?? Infinity;
  let kept = 0; const keep = (v: number) => { if (Math.abs(v) >= thr && kept < M) { kept++; return v; } return 0; };
  const a2 = keep(approx), d2 = details.map((d) => d.map(keep)); return { y: haarInverse(a2, d2), err: relErr(x, haarInverse(a2, d2)) };
}
export function compressFourier(x: number[], M: number) {
  const N = x.length, X = fftC(x.map((v) => ({ re: v, im: 0 })));
  const half = X.slice(0, N / 2 + 1).map((z, k) => ({ k, m: Math.hypot(z.re, z.im), cost: k === 0 || k === N / 2 ? 1 : 2 })).sort((a, b) => b.m - a.m);
  const keepSet = new Set<number>(); let used = 0; for (const h of half) { if (used + h.cost > M) continue; keepSet.add(h.k); used += h.cost; }
  const Y = X.map((z, k) => (keepSet.has(k) || keepSet.has(N - k) ? z : { re: 0, im: 0 })); const y = ifftC(Y).map((z) => z.re); return { y, err: relErr(x, y) };
}
