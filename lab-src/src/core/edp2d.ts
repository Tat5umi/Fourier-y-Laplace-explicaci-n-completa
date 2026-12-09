/**
 * EDP en el cuadrado unidad con Dirichlet nulo: calor y ondas (diferencias finitas frente a la
 * serie doble de senos) y elementos finitos lineales en triángulos para −Δu = f.
 */

export type Grid = number[][]; // g[i][j] ≈ u(x_i, y_j)

/** Coeficientes b_mn = 4∫∫ f sin(mπx) sin(nπy), regla del punto medio con Q×Q nodos. */
export function sine2Coeffs(f: (x: number, y: number) => number, M = 30, Q = 96) {
  const xs = Array.from({ length: Q }, (_, i) => (i + 0.5) / Q);
  const S = Array.from({ length: M }, (_, m) => xs.map((x) => Math.sin((m + 1) * Math.PI * x)));
  const F = xs.map((x) => xs.map((y) => f(x, y)));
  const G = Array.from({ length: M }, (_, m) => xs.map((_, j) => F.reduce((s, row, i) => s + row[j] * S[m][i], 0))); // G[m][j] = Σ_i f_ij S_m(x_i)
  return Array.from({ length: M }, (_, m) => Array.from({ length: M }, (__, n) => (4 / (Q * Q)) * G[m].reduce((s, g, j) => s + g * S[n][j], 0)));
}

/** Serie exacta en una malla (N+1)×(N+1): calor e^{−π²(m²+n²)t}, ondas cos(π√(m²+n²) t). */
export function exact2D(b: number[][], N: number, t: number, kind: 'calor' | 'ondas'): Grid {
  const M = b.length, xs = Array.from({ length: N + 1 }, (_, i) => i / N);
  const S = Array.from({ length: M }, (_, m) => xs.map((x) => Math.sin((m + 1) * Math.PI * x)));
  const c = b.map((row, m) => row.map((v, n) => { const k2 = (m + 1) ** 2 + (n + 1) ** 2; return v * (kind === 'calor' ? Math.exp(-Math.PI * Math.PI * k2 * t) : Math.cos(Math.PI * Math.sqrt(k2) * t)); }));
  const H = Array.from({ length: M }, (_, m) => xs.map((_, j) => c[m].reduce((s, v, n) => s + v * S[n][j], 0)));
  return xs.map((_, i) => xs.map((__, j) => H.reduce((s, h, m) => s + h[j] * S[m][i], 0)));
}

const lap = (u: Grid, i: number, j: number) => u[i + 1][j] + u[i - 1][j] + u[i][j + 1] + u[i][j - 1] - 4 * u[i][j];
const init = (f: (x: number, y: number) => number, N: number): Grid => Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (__, j) => (i === 0 || j === 0 || i === N || j === N ? 0 : f(i / N, j / N))));

/** Esquema explícito de cinco puntos para u_t = Δu con s = Δt/h². */
export function heat2D(f: (x: number, y: number) => number, N: number, s: number, T: number) {
  const h = 1 / N, dt = s * h * h, steps = Math.max(1, Math.round(T / dt));
  let u = init(f, N); const maxHist: number[] = [Math.max(...u.flat().map(Math.abs))];
  for (let k = 0; k < steps; k++) {
    const v = u.map((r) => r.slice());
    for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) v[i][j] = u[i][j] + s * lap(u, i, j);
    u = v; if (k % Math.max(1, Math.floor(steps / 40)) === 0) maxHist.push(Math.max(...u.flat().map(Math.abs)));
  }
  return { u, steps, t: steps * dt, maxHist };
}

/** Salto de rana para u_tt = Δu con ν = Δt/h y u_t(·, 0) = 0. */
export function wave2D(f: (x: number, y: number) => number, N: number, nu: number, T: number) {
  const h = 1 / N, dt = nu * h, steps = Math.max(1, Math.round(T / dt)), n2 = nu * nu;
  const u0 = init(f, N), u1 = u0.map((r) => r.slice());
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) u1[i][j] = u0[i][j] + 0.5 * n2 * lap(u0, i, j);
  let prev = u0, cur = u1;
  for (let k = 1; k < steps; k++) {
    const nx = cur.map((r) => r.slice());
    for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) nx[i][j] = 2 * cur[i][j] - prev[i][j] + n2 * lap(cur, i, j);
    prev = cur; cur = nx;
  }
  return { u: cur, steps, t: steps * dt };
}

export const heatAmp2D = (s: number) => 1 - 8 * s; // peor modo (θ₁ = θ₂ = π)
export const maxDiff = (a: Grid, b: Grid) => Math.max(...a.map((r, i) => Math.max(...r.map((v, j) => Math.abs(v - b[i][j])))));
/** Energía exacta de la membrana: ½∫(u_t² + |∇u|²) = (π²/8) Σ (m² + n²) b_mn². */
export const waveEnergy2D = (b: number[][]) => (Math.PI ** 2 / 8) * b.reduce((s, row, m) => s + row.reduce((t, v, n) => t + ((m + 1) ** 2 + (n + 1) ** 2) * v * v, 0), 0);

// ------------------------------------------------------------------ elementos finitos P1
export interface FemProblem { id: string; label: string; f: (x: number, y: number) => number; u: (x: number, y: number) => number; ux: (x: number, y: number) => number; uy: (x: number, y: number) => number }
export const FEM_PROBLEMS: FemProblem[] = [
  { id: 'seno', label: 'u = sin πx · sin πy', f: (x, y) => 2 * Math.PI ** 2 * Math.sin(Math.PI * x) * Math.sin(Math.PI * y), u: (x, y) => Math.sin(Math.PI * x) * Math.sin(Math.PI * y), ux: (x, y) => Math.PI * Math.cos(Math.PI * x) * Math.sin(Math.PI * y), uy: (x, y) => Math.PI * Math.sin(Math.PI * x) * Math.cos(Math.PI * y) },
  { id: 'polinomio', label: 'u = 16x(1−x)y(1−y)', f: (x, y) => 32 * (x * (1 - x) + y * (1 - y)), u: (x, y) => 16 * x * (1 - x) * y * (1 - y), ux: (x, y) => 16 * (1 - 2 * x) * y * (1 - y), uy: (x, y) => 16 * x * (1 - x) * (1 - 2 * y) },
  { id: 'pico', label: 'u con pico: x(1−x)y(1−y)e^{−50|x−p|²}', f: (x, y) => { const q = picoParts(x, y); return q.f; }, u: (x, y) => picoParts(x, y).u, ux: (x, y) => picoParts(x, y).ux, uy: (x, y) => picoParts(x, y).uy },
];
function picoParts(x: number, y: number) {
  const a = 50, px = 0.3, py = 0.6, w = x * (1 - x) * y * (1 - y), e = Math.exp(-a * ((x - px) ** 2 + (y - py) ** 2));
  const wx = (1 - 2 * x) * y * (1 - y), wy = x * (1 - x) * (1 - 2 * y), ex = -2 * a * (x - px) * e, ey = -2 * a * (y - py) * e;
  const wxx = -2 * y * (1 - y), wyy = -2 * x * (1 - x), exx = (4 * a * a * (x - px) ** 2 - 2 * a) * e, eyy = (4 * a * a * (y - py) ** 2 - 2 * a) * e;
  const lapU = wxx * e + 2 * wx * ex + w * exx + wyy * e + 2 * wy * ey + w * eyy;
  return { u: w * e, ux: wx * e + w * ex, uy: wy * e + w * ey, f: -lapU };
}

/** −Δu = f en el cuadrado, P1 en la malla estructurada N×N (cada cuadrado en dos triángulos), gradiente conjugado. */
export function femPoisson2D(P: FemProblem, N: number) {
  const h = 1 / N, n = N - 1, id = (i: number, j: number) => (i - 1) * n + (j - 1);
  // La rigidez P1 en esta malla es el laplaciano de cinco puntos: (4u_ij − vecinos).
  const apply = (v: Float64Array) => { const r = new Float64Array(n * n); for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) { const k = id(i, j); let s = 4 * v[k]; if (i > 1) s -= v[id(i - 1, j)]; if (i < n) s -= v[id(i + 1, j)]; if (j > 1) s -= v[id(i, j - 1)]; if (j < n) s -= v[id(i, j + 1)]; r[k] = s; } return r; };
  // Carga ∫ f φ_k: cuadratura en los puntos medios de las aristas de cada triángulo (exacta para cuadráticas).
  const F = new Float64Array(n * n);
  const tri = (a: [number, number], b: [number, number], c: [number, number]) => {
    const mids: [number, number, number[]][] = [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, [0.5, 0.5, 0]], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, [0, 0.5, 0.5]], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, [0.5, 0, 0.5]]];
    const area = (h * h) / 2, verts = [a, b, c];
    for (const [mx, my, lam] of mids) { const fv = P.f(mx * h, my * h) * area / 3; verts.forEach(([vi, vj], q) => { if (vi >= 1 && vi <= n && vj >= 1 && vj <= n) F[id(vi, vj)] += fv * lam[q]; }); }
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { tri([i, j], [i + 1, j], [i + 1, j + 1]); tri([i, j], [i + 1, j + 1], [i, j + 1]); }
  // Gradiente conjugado.
  const U = new Float64Array(n * n); let r = F.slice(), p = r.slice(), rr = r.reduce((s, v) => s + v * v, 0); let it = 0;
  const tol = 1e-26 * Math.max(1, rr);
  while (rr > tol && it < 5 * n * n) { const Ap = apply(p); const alpha = rr / p.reduce((s, v, k) => s + v * Ap[k], 0); for (let k = 0; k < U.length; k++) { U[k] += alpha * p[k]; r[k] -= alpha * Ap[k]; } const rr2 = r.reduce((s, v) => s + v * v, 0); const beta = rr2 / rr; rr = rr2; for (let k = 0; k < p.length; k++) p[k] = r[k] + beta * p[k]; it++; }
  const nodal = (i: number, j: number) => (i === 0 || j === 0 || i === N || j === N ? 0 : U[id(i, j)]);
  // Errores: L² con puntos medios de aristas; seminorma H¹ con el gradiente constante por triángulo.
  let eL2 = 0, eH1 = 0, eNod = 0;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) eNod = Math.max(eNod, Math.abs(nodal(i, j) - P.u(i * h, j * h)));
  const triErr = (a: [number, number], b: [number, number], c: [number, number]) => {
    const ua = nodal(...a), ub = nodal(...b), uc = nodal(...c), area = (h * h) / 2;
    // gradiente de la interpolante lineal: resolver con los vértices
    const x1 = (b[0] - a[0]) * h, y1 = (b[1] - a[1]) * h, x2 = (c[0] - a[0]) * h, y2 = (c[1] - a[1]) * h, det = x1 * y2 - x2 * y1;
    const gx = ((ub - ua) * y2 - (uc - ua) * y1) / det, gy = ((uc - ua) * x1 - (ub - ua) * x2) / det;
    const pts: [number, number, number][] = [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (ua + ub) / 2], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (ub + uc) / 2], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (ua + uc) / 2]];
    for (const [mx, my, uh] of pts) { const X = mx * h, Y = my * h; eL2 += (area / 3) * (P.u(X, Y) - uh) ** 2; eH1 += (area / 3) * ((P.ux(X, Y) - gx) ** 2 + (P.uy(X, Y) - gy) ** 2); }
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { triErr([i, j], [i + 1, j], [i + 1, j + 1]); triErr([i, j], [i + 1, j + 1], [i, j + 1]); }
  const grid: Grid = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (__, j) => nodal(i, j)));
  return { grid, eL2: Math.sqrt(eL2), eH1: Math.sqrt(eH1), eNod, iterations: it };
}

export const PDE2D_DATA: { id: string; label: string; f: (x: number, y: number) => number }[] = [
  { id: 'modos', label: 'dos modos: sin πx sin πy + ½ sin 3πx sin 2πy', f: (x, y) => Math.sin(Math.PI * x) * Math.sin(Math.PI * y) + 0.5 * Math.sin(3 * Math.PI * x) * Math.sin(2 * Math.PI * y) },
  { id: 'gauss', label: 'bulto gaussiano descentrado', f: (x, y) => Math.exp(-80 * ((x - 0.35) ** 2 + (y - 0.6) ** 2)) },
  { id: 'bloque', label: 'bloque caliente (discontinuo)', f: (x, y) => (x > 0.3 && x < 0.6 && y > 0.4 && y < 0.8 ? 1 : 0) },
];
