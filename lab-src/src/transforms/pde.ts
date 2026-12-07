/**
 * Ecuaciones en derivadas parciales por diferencias finitas, contrastadas con la solución exacta
 * por separación de variables (series de Fourier) o por la fórmula de d'Alembert.
 *
 *  Calor   u_t = α u_xx en (0, L), Dirichlet u = 0 o Neumann u_x = 0; esquemas FTCS, BTCS y Crank–Nicolson.
 *  Ondas   u_tt = c² u_xx en (0, L), u = 0 en los extremos; esquema de salto de rana (leapfrog).
 *  Laplace Δu = 0 en el cuadrado unidad, u = h(x) arriba y 0 en los otros lados; Jacobi, Gauss–Seidel, SOR.
 */
import { integrate } from '../numeric/quad';
import { detectJumps } from './fourier';

type RealFn = (x: number) => number;

// ------------------------------------------------------------------ utilidades
/** Coeficientes de seno (o coseno) en [0, L] por Gauss–Kronrod vectorial, partiendo en los saltos. */
export function sineCoefficients(f: RealFn, L: number, n: number, kind: 'sin' | 'cos' = 'sin') {
  const cuts = [0, ...detectJumps(f, 0, L), L];
  const out = new Float64Array(n + 1); let err = 0, converged = true;
  for (let s = 0; s + 1 < cuts.length; s++) {
    if (cuts[s + 1] - cuts[s] < 1e-14) continue;
    for (let k0 = kind === 'sin' ? 1 : 0; k0 <= n; k0 += 100) {
      const ks: number[] = []; for (let k = k0; k <= Math.min(n, k0 + 99); k++) ks.push(k);
      const r = integrate((x) => { const v = f(x); return ks.map((k) => v * (kind === 'sin' ? Math.sin((k * Math.PI * x) / L) : Math.cos((k * Math.PI * x) / L))); }, cuts[s], cuts[s + 1], { absTol: 1e-12, relTol: 1e-10, maxEval: 400000 });
      ks.forEach((k, i) => (out[k] += (2 / L) * r.value[i])); err = Math.max(err, r.error); converged &&= r.converged;
    }
  }
  return { c: out, error: err, converged, jumps: cuts.slice(1, -1) };
}

/** Algoritmo de Thomas para sistemas tridiagonales (a: subdiagonal, b: diagonal, c: superdiagonal). */
export function thomas(a: Float64Array, b: Float64Array, c: Float64Array, d: Float64Array): Float64Array {
  const n = b.length, cp = new Float64Array(n), dp = new Float64Array(n), x = new Float64Array(n);
  cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0];
  for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; }
  x[n - 1] = dp[n - 1];
  for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1];
  return x;
}

// ------------------------------------------------------------------ calor
export type HeatScheme = 'ftcs' | 'btcs' | 'cn';
export interface HeatOpts { alpha: number; L: number; T: number; N: number; r: number; scheme: HeatScheme; bc: 'dirichlet' | 'neumann'; snapshots?: number; modes?: number }

/** Solución exacta por serie: u(x,t) = Σ b_n e^{−α(nπ/L)² t} φ_n(x). */
export function heatExactFactory(f: RealFn, o: Pick<HeatOpts, 'alpha' | 'L' | 'bc'>, modes = 600) {
  const kind = o.bc === 'dirichlet' ? 'sin' : 'cos';
  const co = sineCoefficients(f, o.L, modes, kind);
  const lam = (n: number) => o.alpha * ((n * Math.PI) / o.L) ** 2;
  const at = (x: number, t: number) => {
    let s = kind === 'cos' ? co.c[0] / 2 : 0;
    for (let n = 1; n <= modes; n++) { const e = Math.exp(-lam(n) * t); if (e < 1e-18) break; s += co.c[n] * e * (kind === 'sin' ? Math.sin((n * Math.PI * x) / o.L) : Math.cos((n * Math.PI * x) / o.L)); }
    return s;
  };
  // cota del término despreciado en t: Σ_{n>modes} |b_n| e^{−λ_n t} ≤ máx|b| · e^{−λ_{modes+1} t}/(1 − e^{−…})
  const tailBound = (t: number) => { let mx = 0; for (let n = Math.floor(modes / 2); n <= modes; n++) mx = Math.max(mx, Math.abs(co.c[n])); const q = Math.exp(-lam(modes + 1) * t); return t > 0 ? (mx * q) / Math.max(1e-300, 1 - Math.exp(-o.alpha * (Math.PI / o.L) ** 2 * t)) : Infinity; };
  return { at, coef: co, tailBound };
}

export function heatSolve(f: RealFn, o: HeatOpts) {
  const { alpha, L, T, N, scheme, bc } = o;
  if (!(alpha > 0) || !(L > 0) || !(T > 0)) throw new Error('α, L y T deben ser positivos.');
  if (!(N >= 4 && N <= 2000)) throw new Error('N debe estar entre 4 y 2000.');
  if (!(o.r > 0)) throw new Error('r = αΔt/Δx² debe ser positivo.');
  const dx = L / N, M = Math.max(1, Math.ceil(T / ((o.r * dx * dx) / alpha))), dt = T / M, r = (alpha * dt) / (dx * dx);
  if (M > 2_000_000) throw new Error(`Harían falta ${M} pasos de tiempo: aumenta r o reduce N.`);
  const xs = Float64Array.from({ length: N + 1 }, (_, j) => j * dx);
  let u = Float64Array.from(xs, (x) => f(x));
  if (!u.every(Number.isFinite)) throw new Error('f no es finita en algún nodo.');
  let fmax = 0, fmin = 0; for (const v of u) { fmax = Math.max(fmax, v); fmin = Math.min(fmin, v); }
  if (bc === 'dirichlet') { u[0] = 0; u[N] = 0; }
  const nSnap = Math.min(o.snapshots ?? 120, M), every = Math.max(1, Math.floor(M / nSnap));
  const snapT: number[] = [0], snapU: number[][] = [Array.from(u)];
  // matrices para los implícitos (sobre las incógnitas)
  const lo = bc === 'dirichlet' ? 1 : 0, hi = bc === 'dirichlet' ? N - 1 : N, n = hi - lo + 1;
  const th = scheme === 'btcs' ? 1 : scheme === 'cn' ? 0.5 : 0;
  const A = new Float64Array(n), B = new Float64Array(n), C = new Float64Array(n);
  for (let i = 0; i < n; i++) { A[i] = -th * r; B[i] = 1 + 2 * th * r; C[i] = -th * r; }
  if (bc === 'neumann') { C[0] = -2 * th * r; A[n - 1] = -2 * th * r; }
  // La ecuación del calor no aumenta la variación total (en 1D, con estas condiciones de borde):
  // si TV(uⁿ) > TV(u⁰), el esquema está creando oscilaciones espurias.
  const tv = (v: Float64Array) => { let s = 0; for (let j = 0; j < N; j++) s += Math.abs(v[j + 1] - v[j]); return s; };
  const tv0 = Math.max(1e-300, tv(u)); let tvMax = 1;
  let maxViolation = 0, blewUp = -1;
  const lap = (v: Float64Array, j: number) => {
    const l = j === 0 ? (bc === 'neumann' ? v[1] : 0) : v[j - 1], rr = j === N ? (bc === 'neumann' ? v[N - 1] : 0) : v[j + 1];
    return l - 2 * v[j] + rr;
  };
  const scale = Math.max(1e-300, fmax - fmin, Math.abs(fmax), Math.abs(fmin));
  for (let k = 1; k <= M; k++) {
    const w = new Float64Array(N + 1);
    if (scheme === 'ftcs') { for (let j = lo; j <= hi; j++) w[j] = u[j] + r * lap(u, j); }
    else {
      const d = new Float64Array(n);
      for (let i = 0; i < n; i++) { const j = lo + i; d[i] = u[j] + (1 - th) * r * lap(u, j); }
      const sol = thomas(A, B, C, d); for (let i = 0; i < n; i++) w[lo + i] = sol[i];
    }
    u = w;
    let mx = 0, mn = 0; for (const v of u) { if (v > mx) mx = v; if (v < mn) mn = v; }
    maxViolation = Math.max(maxViolation, mx - Math.max(0, fmax), Math.min(0, fmin) - mn);
    tvMax = Math.max(tvMax, tv(u) / tv0);
    if (!Number.isFinite(mx) || !Number.isFinite(mn) || Math.max(mx, -mn) > 1e8 * scale) { blewUp = k; break; }
    if (k % every === 0 || k === M) { snapT.push(k * dt); snapU.push(Array.from(u)); }
  }
  return { xs: Array.from(xs), dt, dx, r, steps: M, snapT, snapU, u: Array.from(u), maxViolation: maxViolation / scale, tvMax, blewUp, tFinal: blewUp > 0 ? blewUp * dt : T };
}

/** Factor de amplificación de von Neumann G(θ) de cada esquema, θ = kΔx ∈ [0, π]. */
export function heatAmplification(scheme: HeatScheme, r: number, thetas: number[]) {
  return thetas.map((t) => { const s = 4 * r * Math.sin(t / 2) ** 2; return scheme === 'ftcs' ? 1 - s : scheme === 'btcs' ? 1 / (1 + s) : (1 - s / 2) / (1 + s / 2); });
}

// ------------------------------------------------------------------ ondas
export interface WaveOpts { c: number; L: number; T: number; N: number; nu: number; snapshots?: number }

/** d'Alembert con extensiones impares 2L-periódicas: exacta para cualquier f; la parte de g usa H(x) = ∫₀ˣ g̃ tabulada. */
export function waveExactFactory(f: RealFn, g: RealFn | null, o: Pick<WaveOpts, 'c' | 'L'>) {
  const L = o.L, P = 2 * L;
  const odd = (h: RealFn) => (x: number) => { let y = ((x % P) + P) % P; if (y <= L) return h(y); return -h(P - y); };
  const F = odd(f), G = g ? odd(g) : null;
  let H: ((x: number) => number) | null = null;
  if (G && g) {
    // H en [0, L] tabulada con cuadratura exacta por celdas e interpolación de Hermite cúbica (H' = G)
    const m = 4000, h = L / m, Hs = new Float64Array(m + 1), jumps = detectJumps(g, 0, L);
    for (let i = 0; i < m; i++) {
      const a = i * h, b = a + h, cuts = [a, ...jumps.filter((j) => j > a && j < b), b];
      let v = 0; for (let k = 0; k + 1 < cuts.length; k++) v += integrate((x) => [g(x)], cuts[k], cuts[k + 1], { absTol: 1e-15, relTol: 1e-13 }).value[0];
      Hs[i + 1] = Hs[i] + v;
    }
    const H0L = (x: number) => { const k = Math.min(m - 1, Math.max(0, Math.floor(x / h))), s = (x - k * h) / h, y0 = Hs[k], y1 = Hs[k + 1], d0 = g(k * h) * h, d1 = g((k + 1) * h) * h;
      const s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * d0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * d1; };
    // G̃ impar ⇒ H par y 2L-periódica: H(x) = H₀ₗ(|x| reducido a [0, L] por simetría respecto de L)
    H = (x: number) => { let y = ((x % P) + P) % P; if (y > L) y = P - y; return H0L(y); };
  }
  return (x: number, t: number) => 0.5 * (F(x - o.c * t) + F(x + o.c * t)) + (H ? (H(x + o.c * t) - H(x - o.c * t)) / (2 * o.c) : 0);
}

export function waveSolve(f: RealFn, g: RealFn | null, o: WaveOpts) {
  const { c, L, T, N } = o;
  if (!(c > 0) || !(L > 0) || !(T > 0)) throw new Error('c, L y T deben ser positivos.');
  if (!(N >= 4 && N <= 4000)) throw new Error('N debe estar entre 4 y 4000.');
  if (!(o.nu > 0)) throw new Error('ν = cΔt/Δx debe ser positivo.');
  const dx = L / N, M = Math.max(1, Math.ceil(T / ((o.nu * dx) / c))), dt = T / M, nu = (c * dt) / dx, n2 = nu * nu;
  const xs = Float64Array.from({ length: N + 1 }, (_, j) => j * dx);
  const u0 = Float64Array.from(xs, (x) => f(x)); u0[0] = 0; u0[N] = 0;
  const v0 = Float64Array.from(xs, (x) => (g ? g(x) : 0));
  if (![...u0, ...v0].every(Number.isFinite)) throw new Error('f o g no son finitas en algún nodo.');
  // primer paso por Taylor: u¹ = u⁰ + Δt g + ½ν² δ²u⁰
  let prev = u0, cur = new Float64Array(N + 1);
  for (let j = 1; j < N; j++) cur[j] = u0[j] + dt * v0[j] + 0.5 * n2 * (u0[j + 1] - 2 * u0[j] + u0[j - 1]);
  const scale = Math.max(1e-300, ...Array.from(u0, Math.abs), ...Array.from(v0, (v) => Math.abs(v) * T));
  const energy = (a: Float64Array, b: Float64Array) => {
    // energía discreta que el salto de rana conserva exactamente
    let kin = 0, pot = 0;
    for (let j = 0; j <= N; j++) kin += ((b[j] - a[j]) / dt) ** 2;
    for (let j = 0; j < N; j++) pot += (c * c * (b[j + 1] - b[j]) * (a[j + 1] - a[j])) / (dx * dx);
    return 0.5 * dx * (kin + pot);
  };
  const E0 = energy(prev, cur), Es: number[] = [E0];
  const nSnap = Math.min(o.snapshots ?? 120, M), every = Math.max(1, Math.floor(M / nSnap));
  const snapT: number[] = [0], snapU: number[][] = [Array.from(u0)];
  if (every === 1) { snapT.push(dt); snapU.push(Array.from(cur)); }
  let blewUp = -1;
  for (let k = 2; k <= M; k++) {
    const nx = new Float64Array(N + 1);
    for (let j = 1; j < N; j++) nx[j] = 2 * cur[j] - prev[j] + n2 * (cur[j + 1] - 2 * cur[j] + cur[j - 1]);
    prev = cur; cur = nx;
    let mx = 0; for (const v of cur) mx = Math.max(mx, Math.abs(v));
    if (!Number.isFinite(mx) || mx > 1e8 * scale) { blewUp = k; break; }
    if (k % every === 0 || k === M) { snapT.push(k * dt); snapU.push(Array.from(cur)); Es.push(energy(prev, cur)); }
  }
  const drift = Es.reduce((m, e) => Math.max(m, Math.abs(e - E0)), 0) / Math.max(1e-300, Math.abs(E0));
  return { xs: Array.from(xs), dt, dx, nu, steps: M, snapT, snapU, u: Array.from(cur), energyDrift: drift, energy: E0, blewUp, tFinal: blewUp > 0 ? blewUp * dt : M * dt };
}

/** Relación de dispersión discreta: sin(ωΔt/2) = ν sin(kΔx/2) ⇒ velocidad de fase numérica / c. */
export function waveDispersion(nu: number, thetas: number[]) {
  return thetas.map((t) => { const s = nu * Math.sin(t / 2); return Math.abs(s) <= 1 ? (2 * Math.asin(s)) / (nu * t) : NaN; });
}

// ------------------------------------------------------------------ Laplace
export type IterMethod = 'jacobi' | 'gs' | 'sor';
export function laplaceExactFactory(h: RealFn, modes = 400) {
  const co = sineCoefficients(h, 1, modes, 'sin');
  return (x: number, y: number) => {
    let s = 0;
    for (let n = 1; n <= modes; n++) {
      const a = n * Math.PI, ratio = Math.exp(a * (y - 1)) * (1 - Math.exp(-2 * a * y)) / (1 - Math.exp(-2 * a)); // sinh(ny)/sinh(n)
      if (ratio < 1e-18 && y < 1) break;
      s += co.c[n] * ratio * Math.sin(a * x);
    }
    return s;
  };
}

export function laplaceSolve(h: RealFn, N: number, method: IterMethod, omega: number, tol = 1e-10, maxIter = 300000) {
  if (!(N >= 4 && N <= 256)) throw new Error('N debe estar entre 4 y 256.');
  if (method === 'sor' && !(omega > 0 && omega < 2)) throw new Error('SOR converge sólo si 0 < ω < 2 (teorema de Kahan).');
  const n = N + 1, u = new Float64Array(n * n), hx = 1 / N;
  for (let i = 0; i <= N; i++) u[N * n + i] = h(i * hx); // fila superior y = 1
  u[N * n] = 0; u[N * n + N] = 0;
  const w = method === 'sor' ? omega : 1, hist: [number, number][] = [];
  let it = 0, delta = Infinity, last = Infinity, rho = NaN;
  const tmp = method === 'jacobi' ? new Float64Array(n * n) : null;
  while (it < maxIter) {
    delta = 0;
    if (method === 'jacobi') {
      tmp!.set(u);
      for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * n + i, v = 0.25 * (tmp![k - 1] + tmp![k + 1] + tmp![k - n] + tmp![k + n]); delta = Math.max(delta, Math.abs(v - u[k])); u[k] = v; }
    } else {
      for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * n + i, gs = 0.25 * (u[k - 1] + u[k + 1] + u[k - n] + u[k + n]), v = u[k] + w * (gs - u[k]); delta = Math.max(delta, Math.abs(v - u[k])); u[k] = v; }
    }
    it++;
    if (it <= 400 || it % Math.ceil(it / 400) === 0 || delta < tol) hist.push([it, delta]);
    if (it > 20 && Number.isFinite(last) && last > 0) rho = delta / last;
    last = delta;
    if (!Number.isFinite(delta)) throw new Error('La iteración divergió.');
    if (delta < tol) break;
  }
  const rhoJ = Math.cos(Math.PI * hx), omegaOpt = 2 / (1 + Math.sin(Math.PI * hx));
  // Young: para ω ≤ ω_opt, ρ(SOR) = ¼(ωρ_J + √(ω²ρ_J² − 4(ω − 1)))²; para ω ≥ ω_opt, ρ = ω − 1
  const rhoSor = (om: number) => om >= omegaOpt ? om - 1 : ((om * rhoJ + Math.sqrt(om * om * rhoJ * rhoJ - 4 * (om - 1))) / 2) ** 2;
  const rhoTheory = method === 'jacobi' ? rhoJ : method === 'gs' ? rhoJ * rhoJ : rhoSor(omega);
  return { u: Array.from(u), N, iterations: it, converged: delta < tol, lastDelta: delta, history: hist, rho, rhoTheory, omegaOpt, rhoJ };
}
