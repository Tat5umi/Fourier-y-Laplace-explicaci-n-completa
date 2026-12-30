import { describe, it, expect } from 'vitest';

/** Comprobación numérica de dos enunciados corregidos en la lectura final. */
describe('lectura final de enunciados', () => {
  it('coeficiente de Haar de un salto a distancia d del borde: |s| 2^{j/2} d', () => {
    const haar = (j: number, k: number, x0: number, s: number) => {
      const h = 2 ** -j, n = 200000; let I = 0;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, t = (k + u) * h; I += (t > x0 ? s : 0) * (u < 0.5 ? 1 : -1); }
      return Math.abs((I * h * 2 ** (j / 2)) / n);
    };
    for (const [j, u] of [[2, 0.5], [2, 0.1], [4, 0.75], [3, 0.98]]) {
      const h = 2 ** -j, d = Math.min(u, 1 - u) * h;
      expect(haar(j, 3, (3 + u) * h, 1.7)).toBeCloseTo(1.7 * 2 ** (j / 2) * d, 4);
      expect(haar(j, 3, (3 + u) * h, 1.7)).toBeLessThanOrEqual(0.5 * 1.7 * 2 ** (-j / 2) + 1e-4);
    }
  });
  it('2t e^{t²} cos(e^{t²}) tiene transformada en s = 1: las integrales truncadas se estabilizan', () => {
    // por partes: e^{−T} sen(e^{T²}) − sen 1 + ∫₀ᵀ e^{−t} sen(e^{t²}) dt; con v = e^{t²}, el resto desde T es O(e^{−T²})
    const I = (T: number) => { const n = 4e6, h = T / n; let s = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) * h; s += Math.exp(-t) * Math.sin(Math.exp(t * t)); } return s * h; };
    expect(Math.abs(I(3.2) - I(2.8))).toBeLessThan(2e-4);
  });
});
