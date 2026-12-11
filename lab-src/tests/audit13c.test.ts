/**
 * Fase XIII-C: pruebas de los resultados y experimentos nuevos de Fourier y Laplace.
 * Las cifras de referencia se calculan aquí de forma independiente.
 */
import { describe, expect, it } from 'vitest';
import { UNITS, integrityProblems } from '../src/curriculum';
import { proofAudit, chainGaps, proofAuditSummary } from '../src/curriculum/proofAudit';
import { MODE_FAMILIES, modeErrors, logSlope, INV_FAMILIES, inversionError, gaver, gaverAmplification } from '../src/curriculum/experiments_xiii';
import { stehfestWeights } from '../src/transforms/laplace';
import type { Cx } from '../src/core/complex';

const thm = (id: string) => UNITS.flatMap((u) => u.theorems).find((t) => t.id === id)!;
const fam = (id: string) => MODE_FAMILIES.find((f) => f.id === id)!;
const inv = (id: string) => INV_FAMILIES.find((f) => f.id === id)!;
const Ns = [8, 16, 32, 64, 128, 256];

describe('XIII-C · modos de convergencia de la serie de Fourier', () => {
  it('la cola de Parseval coincide con la norma L² calculada numéricamente (comprobación independiente de las fórmulas)', () => {
    for (const f of MODE_FAMILIES) for (const N of [4, 16, 64]) {
      const M = 200000; let s = 0;
      for (let i = 0; i < M; i++) { const x = -Math.PI + (2 * Math.PI * (i + 0.5)) / M; s += (f.f(x) - f.S(N, x)) ** 2; }
      expect(Math.sqrt(s / M), `${f.id} N=${N}`).toBeCloseTo(Math.sqrt(f.l2tail2(N)), 3);
    }
  });
  it('identidad −log|2 sin(x/2)| = Σ cos(nx)/n: los coeficientes numéricos valen 1/(2n)', () => {
    const f = fam('log'), M = 400000;
    for (const n of [1, 2, 3, 5]) {
      let s = 0; for (let i = 0; i < M; i++) { const x = -Math.PI + (2 * Math.PI * (i + 0.5)) / M; s += f.f(x) * Math.cos(n * x); }
      expect(s / M).toBeCloseTo(1 / (2 * n), 3);
    }
  });
  it('triangular: convergencia uniforme de orden 1; cuadrada: el supremo total no baja de 1; logarítmica: supremo infinito', () => {
    const tri = modeErrors(fam('triangular'), Ns, 1), sq = modeErrors(fam('cuadrada'), Ns, 1), lg = modeErrors(fam('log'), Ns, 1);
    expect(logSlope(Ns, tri.map((r) => r.supAll))).toBeLessThan(-0.9);
    for (const r of sq) expect(r.supAll).toBeGreaterThanOrEqual(0.99);
    expect(logSlope(Ns, sq.map((r) => r.supAway))).toBeLessThan(-0.8);           // uniforme lejos de los saltos
    for (const r of lg) expect(r.supAll).toBe(Infinity);
  });
  it('órdenes en L²: N^{−1/2} para la cuadrada y la logarítmica, N^{−3/2} para la triangular', () => {
    expect(logSlope(Ns, modeErrors(fam('cuadrada'), Ns, 1).map((r) => r.l2))).toBeCloseTo(-0.5, 1);
    expect(logSlope(Ns, modeErrors(fam('log'), Ns, 1).map((r) => r.l2))).toBeCloseTo(-0.5, 1);
    expect(logSlope(Ns, modeErrors(fam('triangular'), Ns, 1).map((r) => r.l2))).toBeCloseTo(-1.5, 1);
  });
  it('S_N f(0) de la logarítmica es el número armónico (diverge)', () => {
    const r = modeErrors(fam('log'), [10, 1000], 0);
    let H = 0; for (let n = 1; n <= 1000; n++) H += 1 / n;
    expect(r[1].sAt).toBeCloseTo(H, 10);
    expect(r[1].point).toBe(Infinity);
  });
  it('cota de coeficientes de fl-c1-abs para |x|: Σ|f̂(n)| ≤ |f̂(0)| + 2‖g‖₂ con g = sgn', () => {
    let s = Math.PI / 2; for (let k = 1; k < 2e6; k += 2) s += 2 * (2 / (Math.PI * k * k));  // |f̂(±k)| = 2/(πk²)
    expect(s).toBeLessThanOrEqual(Math.PI / 2 + 2 * 1);
  });
});

describe('XIII-C · inversión numérica de Laplace', () => {
  it('Gaver: el núcleo es una densidad (∫K_n = 1) y la combinación de valores de F coincide con ∫K_n f', () => {
    const t = 1.3, a = Math.LN2 / t;
    for (const n of [1, 3, 6]) {
      let c = a; for (let i = n + 1; i <= 2 * n; i++) c *= i; for (let i = 2; i <= n - 1; i++) c /= i;
      const K = (u: number) => c * (1 - Math.exp(-a * u)) ** n * Math.exp(-n * a * u);
      let I = 0, J = 0; const h = 1e-3;
      for (let u = h / 2; u < 80; u += h) { I += K(u) * h; J += K(u) * Math.cos(u) * h; }
      expect(I).toBeCloseTo(1, 6);
      const F = (s: Cx): Cx => { const d = s[0] * s[0] + 1; return [s[0] / d, 0]; };   // L{cos t} en el eje real
      expect(gaver(F, t, n)).toBeCloseTo(J, 6);
    }
  });
  it('Gaver converge como O(1/n) para e^{−t} (el error se reduce a la mitad al doblar n)', () => {
    const F = inv('exp').F, e = [4, 8, 16].map((n) => Math.abs(gaver(F, 1, n) - Math.exp(-1)));
    expect(e[1] / e[0]).toBeGreaterThan(0.4); expect(e[1] / e[0]).toBeLessThan(0.65);
    expect(e[2] / e[1]).toBeGreaterThan(0.4); expect(e[2] / e[1]).toBeLessThan(0.65);
  });
  it('amplificación: la perturbación alternada alcanza exactamente la cota A_n η, y A_n ≥ a n 8ⁿ/(2n+1)', () => {
    const t = 1, a = Math.LN2 / t, eta = 1e-9;
    for (const n of [2, 5, 8]) {
      const base = inv('exp').F;
      const pert = (s: Cx): Cx => { const k = Math.round(s[0] / a) - n; return [base(s)[0] + (k % 2 ? -1 : 1) * eta, 0]; };
      const diff = Math.abs(gaver(pert, t, n) - gaver(base, t, n));
      expect(diff / (gaverAmplification(t, n) * eta)).toBeCloseTo(1, 4);
      expect(gaverAmplification(t, n)).toBeGreaterThanOrEqual((a * n * 8 ** n) / (2 * n + 1));
    }
  });
  it('Stehfest: Σ V_k = 0 (exactitud para constantes: ln2/t · Σ V_k · t/(k ln2) = 1) y Σ|V_k| crece exponencialmente', () => {
    for (const N of [8, 12, 16]) { const V = stehfestWeights(N); expect(V.reduce((s, v, k) => s + v / (k + 1), 0)).toBeCloseTo(1, 6); }
    const amp = [8, 12, 16].map((N) => stehfestWeights(N).reduce((s, v) => s + Math.abs(v), 0));
    expect(amp[1] / amp[0]).toBeGreaterThan(50); expect(amp[2] / amp[1]).toBeGreaterThan(50);
  });
  it('ningún método gana siempre (sin ruido): Talbot es el mejor en exp/raíz/seno y no aplica a e^{−s}/s; Stehfest falla con el seno', () => {
    for (const id of ['exp', 'raiz', 'seno']) expect(inversionError(inv(id), 'talbot', 0)).toBeLessThan(1e-8);
    expect(inversionError(inv('salto'), 'talbot', 0)).toBe(Infinity);
    expect(inversionError(inv('seno'), 'stehfest', 0)).toBeGreaterThan(1e-2);
    expect(inversionError(inv('exp'), 'stehfest', 0)).toBeLessThan(1e-4);
    expect(inversionError(inv('resonante'), 'bromwich', 0)).toBeLessThan(inversionError(inv('resonante'), 'talbot', 0));
  });
  it('con ruido 10⁻⁶ Stehfest amplifica por encima de 1 y Bromwich casi no cambia', () => {
    expect(inversionError(inv('exp'), 'stehfest', 1e-6)).toBeGreaterThan(1);
    const b0 = inversionError(inv('seno'), 'bromwich', 0), b1 = inversionError(inv('seno'), 'bromwich', 1e-6);
    expect(Math.abs(b1 - b0)).toBeLessThan(1e-4);
  });
  it('mal planteado: sup_{s>0} |F_ω(s)| ≤ 1/ω mientras ‖sin ωt‖∞ = 1, y en la recta de Bromwich |F_ω(γ+iω)| → 1/(2γ)', () => {
    const g = 0.7;
    for (const w of [10, 100, 1000]) {
      let m = 0; for (let s = 1e-3; s < 50; s += 1e-3) m = Math.max(m, w / (s * s + w * w));
      expect(m).toBeLessThanOrEqual(1 / w + 1e-15);
      expect(w / (g * Math.sqrt(g * g + 4 * w * w))).toBeCloseTo(1 / (2 * g), w > 100 ? 3 : 1);
    }
  });
});

describe('XIII-C · estado de las demostraciones', () => {
  it('no quedan pruebas condensadas ni parciales; los métodos de Talbot y Stehfest acelerado son citados', () => {
    const s = proofAuditSummary();
    expect(s.counts.condensada).toBe(0);
    expect(s.counts.parcial).toBe(0);
    expect(proofAudit(thm('br-talbot')).status).toBe('citado');
    expect(proofAudit(thm('br-stehfest')).status).toBe('citado');
    for (const id of ['br-gaver', 'br-amplificacion', 'br-mal-puesto', 'fl-abs-uniforme', 'fl-c1-abs', 'fl-modos', 'mu-ventana', 'mu-alias', 'ht-kramers'])
      expect(chainGaps(id), id).toEqual([]);
  });
  it('integridad', () => { expect(integrityProblems()).toEqual([]); });
});
