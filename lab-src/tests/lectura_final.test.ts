import { describe, it, expect } from 'vitest';
import { UNITS } from '../src/curriculum/index';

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
  it('amplificación del ruido de Gaver: A₁₀ ≈ 1,3·10⁹ y A_n ≈ ln 2 · √(n/π) · 8ⁿ', () => {
    const f = (m: number) => { let p = 1; for (let i = 2; i <= m; i++) p *= i; return p; };
    const A = (n: number) => (Math.LN2 * f(2 * n) * 2 ** n) / (f(n) * f(n - 1));
    expect(A(10) / 1e9).toBeCloseTo(1.311, 2);
    expect(A(18) / (Math.LN2 * Math.sqrt(18 / Math.PI) * 8 ** 18)).toBeCloseTo(1, 1);
    expect(A(18) * 1.1e-16).toBeGreaterThan(1); expect(A(16) * 1.1e-16).toBeLessThan(0.1);
  });
  it('ninguna opción marcada como incorrecta se declara equivalente a la correcta', () => {
    const bad: string[] = [];
    for (const u of UNITS) for (const e of u.exercises) if (e.check.type === 'opcion' || e.check.type === 'multiple')
      for (const o of e.check.options) if (!o.correct && /es equivalente|también es (cierto|correcto|verdad)/i.test(o.feedback ?? '')) bad.push(u.id + ' ' + e.id + ': ' + o.text);
    expect(bad).toEqual([]);
  });
  it('una sola entrada acotada con salida no acotada si h no es sumable: bloques con signo elegido', () => {
    const h = (n: number) => (n % 3 === 0 ? -1 : 1) / (n + 1), u: number[] = [];
    for (let n = 1; n <= 6; n++) {
      let m = 0, S = 0; while (S < n) S += Math.abs(h(m++));          // longitud del bloque
      const T = u.length + m - 1;                                      // instante T_n
      let old = 0; for (let i = 0; i < u.length; i++) old += h(T - i) * u[i];
      const eps = old >= 0 ? 1 : -1;
      for (let i = u.length; i <= T; i++) u.push(eps * Math.sign(h(T - i)));
      let y = 0; for (let i = 0; i <= T; i++) y += h(T - i) * u[i];
      expect(Math.abs(y)).toBeGreaterThanOrEqual(n - 1e-9);
    }
    expect(Math.max(...u.map(Math.abs))).toBe(1);
  });
  it('Duhamel con f = cos x: u = (1 − e^{−t}) cos x', () => {
    // g(t,s) = e^{−(t−s)} cos x; la cota |g − f| ≤ (t − s) sup|f_xx| y U_t = f + U_xx
    const U = (t: number) => { const n = 2000; let I = 0; for (let i = 0; i < n; i++) I += Math.exp(-(t - ((i + 0.5) * t) / n)); return (I * t) / n; };
    for (const t of [0.2, 1, 3]) { expect(U(t)).toBeCloseTo(1 - Math.exp(-t), 6); expect((U(t + 1e-4) - U(t - 1e-4)) / 2e-4).toBeCloseTo(1 - U(t), 5); }
  });
});
