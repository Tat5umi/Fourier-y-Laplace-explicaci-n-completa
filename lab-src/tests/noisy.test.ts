import { describe, it, expect } from 'vitest';
import { noisyError, stehfestAmplification, runMethod, noisyF } from '../src/transforms/noisy';
import type { Cx } from '../src/core/complex';

const F = (s: Cx): Cx => { const d: Cx = [s[0] + 1, s[1]]; const n2 = d[0] * d[0] + d[1] * d[1]; const r: Cx = [d[0] / n2, -d[1] / n2]; return [r[0] * r[0] - r[1] * r[1], 2 * r[0] * r[1]]; }; // 1/(s+1)²
const f = (t: number) => t * Math.exp(-t);
const ts = [0.5, 1, 2, 3, 4];

describe('inversión de Laplace con ruido', () => {
  it('sin ruido los tres métodos aciertan; el ruido se amplifica muy distinto', () => {
    for (const m of ['talbot', 'stehfest', 'bromwich'] as const) expect(noisyError(m, F, f, ts, 0)).toBeLessThan(m === 'talbot' ? 1e-8 : 1e-3);
    const st = noisyError('stehfest', F, f, ts, 1e-6), ta = noisyError('talbot', F, f, ts, 1e-6);
    expect(st / 1e-6).toBeGreaterThan(1e6); expect(ta / 1e-6).toBeLessThan(1e4); expect(ta / 1e-6).toBeGreaterThan(100);
    expect(noisyError('bromwich', F, f, ts, 1e-2)).toBeLessThan(0.05);
    expect(stehfestAmplification(16)).toBeGreaterThan(1e6); expect(stehfestAmplification(8)).toBeLessThan(stehfestAmplification(16) / 1e3);
    // con ruido 1e-6, N más pequeño es mejor para Stehfest
    expect(noisyError('stehfest', F, f, ts, 1e-6, 8, { N: 8 })).toBeLessThan(noisyError('stehfest', F, f, ts, 1e-6, 8, { N: 18 }));
  });
  it('el ruido es reproducible por semilla y relativo', () => {
    const a = noisyF(F, 1e-3, 5)([2, 0]), b = noisyF(F, 1e-3, 5)([2, 0]); expect(a).toEqual(b);
    expect(Math.abs(a[0] / F([2, 0])[0] - 1)).toBeLessThan(1e-2);
    expect(runMethod('talbot', F, 1)).toBeCloseTo(f(1), 8);
  });
});
