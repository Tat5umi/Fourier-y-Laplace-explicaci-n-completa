/**
 * Fase XIII-D: EDP y numérica. Comprobaciones independientes de los teoremas nuevos y del código 2D.
 */
import { describe, expect, it } from 'vitest';
import { UNITS, integrityProblems } from '../src/curriculum';
import { proofAudit, chainGaps } from '../src/curriculum/proofAudit';
import { meshStudy, observedOrders, twoModes, twoModesExact } from '../src/curriculum/experiments_xiii';
import { heat2D, wave2D, femPoisson2D, FEM_PROBLEMS, maxDiff } from '../src/core/edp2d';

const thm = (id: string) => UNITS.flatMap((u) => u.theorems).find((t) => t.id === id)!;

describe('XIII-D · estudio de malla', () => {
  const rows = meshStudy();
  it('calor y membrana: orden observado ≈ 2 en el máximo nodal', () => {
    for (const o of observedOrders(rows.map((r) => r.heat))) expect(o).toBeGreaterThan(1.8);
    for (const o of observedOrders(rows.map((r) => r.wave))) expect(o).toBeGreaterThan(1.8);
  });
  it('elementos finitos: órdenes ≈ 2 (L²), 1 (H¹), 2 (nodal en esta malla)', () => {
    const l2 = observedOrders(rows.map((r) => r.femL2)), h1 = observedOrders(rows.map((r) => r.femH1)), nd = observedOrders(rows.map((r) => r.femNod));
    expect(l2[l2.length - 1]).toBeCloseTo(2, 1); expect(h1[h1.length - 1]).toBeCloseTo(1, 1); expect(nd[nd.length - 1]).toBeCloseTo(2, 1);
  });
  it('la cota del teorema 2D del calor se cumple (con las derivadas del dato de dos modos)', () => {
    // u_tt ≤ (2π²)²·1 + ½(13π²)², u_xxxx ≤ π⁴ + ½(3π)⁴, u_yyyy ≤ π⁴ + ½(2π)⁴
    const utt = (2 * Math.PI ** 2) ** 2 + 0.5 * (13 * Math.PI ** 2) ** 2, ux = Math.PI ** 4 + 0.5 * (3 * Math.PI) ** 4, uy = Math.PI ** 4 + 0.5 * (2 * Math.PI) ** 4;
    for (const N of [8, 16, 32]) {
      const h = 1 / N, s = 0.2, r = heat2D(twoModes, N, s, 0.02), dt = s * h * h;
      const bound = r.t * (dt / 2 * utt + h * h / 12 * (ux + uy));
      expect(maxDiff(r.u, twoModesExact('calor', N, r.t))).toBeLessThanOrEqual(bound);
    }
  });
  it('mutación: con s = 0,26 > 1/4 el calor explota; con s = 0,25 no', () => {
    const ok = heat2D(twoModes, 32, 0.25, 0.1), bad = heat2D((x, y) => twoModes(x, y) + 1e-12 * Math.sin(31 * Math.PI * x) * Math.sin(31 * Math.PI * y), 32, 0.26, 0.2);
    expect(Math.max(...ok.u.flat().map(Math.abs))).toBeLessThanOrEqual(1.5);
    expect(Math.max(...bad.u.flat().map(Math.abs))).toBeGreaterThan(1e3);
  });
  it('membrana: con ν = 0,7 acotada y con ν = 0,75 explota (CFL 1/√2 ≈ 0,707)', () => {
    const ok = wave2D(twoModes, 32, 0.7, 4), bad = wave2D(twoModes, 32, 0.75, 4);
    expect(Math.max(...ok.u.flat().map(Math.abs))).toBeLessThan(2);
    expect(Math.max(...bad.u.flat().map((v) => (Number.isFinite(v) ? Math.abs(v) : Infinity)))).toBeGreaterThan(10);
  });
  it('factor de amplificación del modo más oscilante: 1 − 8s·sin²((N−1)π/2N) coincide con el cociente de pasos', () => {
    const N = 16, s = 0.2, m = N - 1, mode = (x: number, y: number) => Math.sin(m * Math.PI * x) * Math.sin(m * Math.PI * y);
    const r1 = heat2D(mode, N, s, s / N ** 2), xi = 1 - 8 * s * Math.sin((m * Math.PI) / (2 * N)) ** 2;
    expect(r1.u[3][5] / mode(3 / N, 5 / N)).toBeCloseTo(xi, 12);
  });
});

describe('XIII-D · elementos finitos en 2D: medición independiente del error', () => {
  it('L² del error con una cuadratura distinta (subdivisión en 64 subtriángulos) confirma el orden 2', () => {
    const P = FEM_PROBLEMS.find((p) => p.id === 'seno')!;
    const err = (N: number) => {
      const g = femPoisson2D(P, N).grid, h = 1 / N, k = 8; let e = 0;
      const tri = (a: number[], b: number[], c: number[]) => {
        const ua = g[a[0]][a[1]], ub = g[b[0]][b[1]], uc = g[c[0]][c[1]], area = h * h / 2 / (k * k);
        for (let i = 0; i < k; i++) for (let j = 0; j < k - i; j++) for (const up of [0, 1]) {
          if (up && j === k - i - 1) continue;
          const l1 = up ? (i + 2 / 3) / k : (i + 1 / 3) / k, l2 = up ? (j + 2 / 3) / k : (j + 1 / 3) / k, l0 = 1 - l1 - l2;  // centroide del subtriángulo
          const X = (l0 * a[0] + l1 * b[0] + l2 * c[0]) * h, Y = (l0 * a[1] + l1 * b[1] + l2 * c[1]) * h;
          e += area * (P.u(X, Y) - (l0 * ua + l1 * ub + l2 * uc)) ** 2;
        }
      };
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { tri([i, j], [i + 1, j], [i + 1, j + 1]); tri([i, j], [i + 1, j + 1], [i, j + 1]); }
      return Math.sqrt(e);
    };
    const e = [8, 16, 32].map(err), lab = [8, 16, 32].map((N) => femPoisson2D(P, N).eL2);
    expect(Math.log2(e[1] / e[2])).toBeCloseTo(2, 1);
    for (let i = 0; i < 3; i++) expect(e[i] / lab[i]).toBeGreaterThan(0.6), expect(e[i] / lab[i]).toBeLessThan(1.6);
  });
  it('la rigidez P1 de la malla es el laplaciano de cinco puntos (ensamblado independiente)', () => {
    const N = 4, n = N - 1, K = Array.from({ length: n * n }, () => new Array(n * n).fill(0)), id = (i: number, j: number) => (i >= 1 && i <= n && j >= 1 && j <= n ? (i - 1) * n + (j - 1) : -1);
    const add = (v: number[][]) => {
      const [a, b, c] = v, det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      const grads = [[b[1] - c[1], c[0] - b[0]], [c[1] - a[1], a[0] - c[0]], [a[1] - b[1], b[0] - a[0]]].map(([gx, gy]) => [gx / det, gy / det]);
      for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) { const P = id(v[p][0], v[p][1]), Q = id(v[q][0], v[q][1]); if (P >= 0 && Q >= 0) K[P][Q] += (Math.abs(det) / 2) * (grads[p][0] * grads[q][0] + grads[p][1] * grads[q][1]); }
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { add([[i, j], [i + 1, j], [i + 1, j + 1]]); add([[i, j], [i + 1, j + 1], [i, j + 1]]); }
    for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) for (let k = 1; k <= n; k++) for (let l = 1; l <= n; l++) {
      const d = Math.abs(i - k) + Math.abs(j - l), want = d === 0 ? 4 : d === 1 ? -1 : 0;
      expect(K[id(i, j)][id(k, l)]).toBeCloseTo(want, 12);
    }
  });
});

describe('XIII-D · solución débil de la cuerda con dato discontinuo', () => {
  const a = 0.3, b = 0.6, F = (x: number) => { const y = ((x % 2) + 3) % 2 - 1; return y > a && y < b ? 1 : -y > a && -y < b ? -1 : 0; };
  const bn = (n: number) => (2 / (n * Math.PI)) * (Math.cos(n * Math.PI * a) - Math.cos(n * Math.PI * b));
  it('las sumas parciales convergen en L² a ½[F(x+t)+F(x−t)] (d’Alembert)', () => {
    const t = 0.1, M = 4000, err = (N: number) => { let s = 0; for (let i = 0; i < M; i++) { const x = (i + 0.5) / M; let uN = 0; for (let n = 1; n <= N; n++) uN += bn(n) * Math.cos(n * Math.PI * t) * Math.sin(n * Math.PI * x); s += (uN - 0.5 * (F(x + t) + F(x - t))) ** 2; } return Math.sqrt(s / M); };
    const e = [50, 200, 800].map(err);
    expect(e[1]).toBeLessThan(e[0]); expect(e[2]).toBeLessThan(e[1]); expect(e[2]).toBeLessThan(0.03);
  });
  it('u(·, t) tiene saltos de ½ en a ± t y b ± t', () => {
    const t = 0.1, u = (x: number) => 0.5 * (F(x + t) + F(x - t));
    for (const c of [a - t, a + t, b - t, b + t]) expect(Math.abs(u(c + 1e-9) - u(c - 1e-9))).toBeCloseTo(0.5, 12);
  });
  it('la identidad débil se cumple numéricamente para una función test', () => {
    const t0 = 0.05, t1 = 0.25, phi = (x: number, t: number) => (x > 0.1 && x < 0.9 && t > t0 && t < t1 ? Math.sin(Math.PI * (x - 0.1) / 0.8) ** 4 * Math.sin(Math.PI * (t - t0) / (t1 - t0)) ** 4 : 0);
    const d = 1e-4, M = 400; let s = 0, nrm = 0;
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
      const x = 0.1 + 0.8 * (i + 0.5) / M, t = t0 + (t1 - t0) * (j + 0.5) / M;
      const ptt = (phi(x, t + d) - 2 * phi(x, t) + phi(x, t - d)) / (d * d), pxx = (phi(x + d, t) - 2 * phi(x, t) + phi(x - d, t)) / (d * d);
      const u = 0.5 * (F(x + t) + F(x - t)), w = (0.8 / M) * ((t1 - t0) / M);
      s += u * (ptt - pxx) * w; nrm += Math.abs(u * (ptt - pxx)) * w;
    }
    expect(Math.abs(s) / nrm).toBeLessThan(0.01);
  });
});

describe('XIII-D · estado', () => {
  it('los teoremas nuevos tienen el estado esperado', () => {
    for (const id of ['co-onda-debil', 'nu-convergencia-2d', 'nu-cfl-2d', 'nu-fem-cinco-puntos']) { expect(proofAudit(thm(id)).status).toBe('completa'); expect(chainGaps(id), id).toEqual([]); }
    expect(proofAudit(thm('nu-fem-2d')).status).toBe('citado');
  });
  it('integridad', () => { expect(integrityProblems()).toEqual([]); });
});
