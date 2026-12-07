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
