import { describe, it, expect } from 'vitest';
import { sine2Coeffs, exact2D, heat2D, wave2D, heatAmp2D, maxDiff, waveEnergy2D, femPoisson2D, FEM_PROBLEMS, PDE2D_DATA } from '../src/core/edp2d';

const D = (id: string) => PDE2D_DATA.find((d) => d.id === id)!;
const P = (id: string) => FEM_PROBLEMS.find((p) => p.id === id)!;

describe('EDP 2D: calor y ondas en el cuadrado', () => {
  it('coeficientes de senos dobles y serie exacta', () => {
    const b = sine2Coeffs(D('modos').f, 6, 64);
    expect(b[0][0]).toBeCloseTo(1, 10); expect(b[2][1]).toBeCloseTo(0.5, 10); expect(b[1][1]).toBeCloseTo(0, 10);
    const g = exact2D(b, 20, 0.01, 'calor');
    expect(g[10][10]).toBeCloseTo(Math.exp(-2 * Math.PI ** 2 * 0.01) + 0.5 * Math.exp(-13 * Math.PI ** 2 * 0.01) * Math.sin(1.5 * Math.PI) * Math.sin(Math.PI), 10);
  });
  it('calor explícito: estable con s ≤ 1/4, orden 2 en h; explota con s > 1/4', () => {
    const b = sine2Coeffs(D('modos').f, 6, 64);
    const err = (N: number, s: number, T = 0.02) => { const r = heat2D(D('modos').f, N, s, T); return maxDiff(r.u, exact2D(b, N, r.t, 'calor')); };
    const e16 = err(16, 0.2), e32 = err(32, 0.2); expect(e16 / e32).toBeGreaterThan(3); expect(e32).toBeLessThan(2e-3);
    expect(err(16, 0.3, 0.2)).toBeGreaterThan(1);
    expect(heatAmp2D(0.25)).toBe(-1); expect(heatAmp2D(0.3)).toBeLessThan(-1);
    const r = heat2D(D('bloque').f, 20, 0.25, 0.05); for (let k = 1; k < r.maxHist.length; k++) expect(r.maxHist[k]).toBeLessThanOrEqual(r.maxHist[k - 1] + 1e-12);
  });
  it('ondas: salto de rana con CFL ν ≤ 1/√2; energía exacta', () => {
    const b = sine2Coeffs(D('modos').f, 6, 64);
    const r = wave2D(D('modos').f, 40, 0.5, 0.5); expect(maxDiff(r.u, exact2D(b, 40, r.t, 'ondas'))).toBeLessThan(2e-2);
    const bad = wave2D(D('modos').f, 40, 0.8, 1.5); expect(Math.max(...bad.u.flat().map(Math.abs))).toBeGreaterThan(10);
    expect(waveEnergy2D(b)).toBeCloseTo((Math.PI ** 2 / 8) * (2 + 13 * 0.25), 8);
  });
});

describe('Elementos finitos P1 en 2D', () => {
  it('error L² O(h²), H¹ O(h), nodos no exactos en general', () => {
    for (const id of ['seno', 'polinomio']) {
      const r = [8, 16, 32].map((N) => femPoisson2D(P(id), N));
      expect(Math.log2(r[1].eL2 / r[2].eL2)).toBeCloseTo(2, 0);
      expect(Math.log2(r[1].eH1 / r[2].eH1)).toBeCloseTo(1, 0);
      expect(r[2].eNod).toBeLessThan(r[1].eNod / 3);
    }
    expect(femPoisson2D(P('seno'), 8).eNod).toBeGreaterThan(1e-4);
    // laplaciano de la solución con pico = −f (comprobación por diferencias)
    const p = P('pico'), h = 1e-4, x = 0.4, y = 0.5;
    const lapNum = (p.u(x + h, y) + p.u(x - h, y) + p.u(x, y + h) + p.u(x, y - h) - 4 * p.u(x, y)) / (h * h);
    expect(lapNum).toBeCloseTo(-p.f(x, y), 3);
  });
});
