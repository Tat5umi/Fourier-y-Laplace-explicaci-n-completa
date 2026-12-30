import { describe, it, expect } from 'vitest';
import { UNITS } from '../src/curriculum';
import { respuestaZ, respuestaCerrada, gananciaZ, inversaTrapecio, aliasTiempo } from '../src/curriculum/experiments_z';

/** Comprobaciones numéricas independientes de los enunciados de la unidad de la transformada Z. */
const U = UNITS.find((u) => u.id === 'transformada_z')!;
const valor = (id: string) => { const c = U.exercises.find((x) => x.id === id)!.check; return c.type === 'numero' ? c.value : NaN; };
const TH = [Math.PI / 6, Math.PI / 4, Math.PI / 2, 2.1];

describe('transformada Z · experimento', () => {
  it('la recurrencia y la fórmula cerrada coinciden, también con polo doble', () => {
    for (const r of [0.5, 0.9, 1, 1.05]) for (const th of [...TH, 0, Math.PI])
      respuestaZ(r, th, 41).forEach((v, n) => expect(Math.abs(v - respuestaCerrada(r, th, n))).toBeLessThan(1e-9 * (1 + Math.abs(v))));
  });
  it('|H| sobre la circunferencia es el módulo de la suma de la serie', () => {
    for (const th of TH) for (const W of [0, 0.7, 2.5]) {
      let a = 0, b = 0; respuestaZ(0.8, th, 400).forEach((v, n) => { a += v * Math.cos(W * n); b -= v * Math.sin(W * n); });
      expect(gananciaZ(0.8, th, W)).toBeCloseTo(Math.hypot(a, b), 9);
    }
  });
  it('el error de la inversión con N puntos es el alias en el tiempo', () => {
    for (const r of [0.5, 0.9, 0.97]) for (const rho of [1, 1.1, 1.3]) for (const N of [16, 32, 64]) for (const n of [0, 5, 10]) {
      const err = inversaTrapecio(r, Math.PI / 4, rho, N, n) - respuestaCerrada(r, Math.PI / 4, n);
      expect(Math.abs(err - aliasTiempo(r, Math.PI / 4, rho, N, n))).toBeLessThan(1e-10);
    }
  });
});

describe('transformada Z · enunciados y ejercicios', () => {
  it('tz-e3: convolución de dos geométricas', () => {
    let s = 0; for (let k = 0; k <= 3; k++) s += 0.5 ** k * 0.25 ** (3 - k);
    expect(valor('tz-e3')).toBeCloseTo(s, 12);
  });
  it('tz-e6: trapecio con 32 puntos para 1/(1 − 0,9 z⁻¹)', () => {
    let s = 0; for (let k = 0; k < 32; k++) { const a = (2 * Math.PI * k) / 32, x = 1 - 0.9 * Math.cos(a), y = 0.9 * Math.sin(a); s += x / (x * x + y * y); }
    expect(valor('tz-e6')).toBeCloseTo(s / 32, 7);
  });
  it('las tres señales del ejemplo de dos polos cumplen la misma recurrencia', () => {
    const p = (n: number) => 0.5 ** n, q = (n: number) => 2 ** n, u = (n: number) => (n >= 0 ? 1 : 0), v = (n: number) => (n <= -1 ? 1 : 0);
    const xs = [(n: number) => (-p(n) / 3 + (4 / 3) * q(n)) * u(n), (n: number) => (-p(n) / 3) * u(n) - (4 / 3) * q(n) * v(n), (n: number) => (p(n) / 3 - (4 / 3) * q(n)) * v(n)];
    for (const x of xs) for (let n = -8; n <= 8; n++) expect(x(n) - 2.5 * x(n - 1) + x(n - 2)).toBeCloseTo(n === 0 ? 1 : 0, 10);
  });
  it('z/(z−p)^l = Σ C(n, l−1) p^{n−l+1} z^{−n} (paso de la prueba de las recurrencias)', () => {
    const C = (n: number, k: number) => { let c = 1; for (let i = 0; i < k; i++) c *= (n - i) / (i + 1); return c; };
    for (const p of [0.5, -0.7]) for (const l of [1, 2, 3, 4]) { let s = 0; for (let n = l - 1; n < 300; n++) s += C(n, l - 1) * p ** (n - l + 1) * 1.6 ** -n; expect(s).toBeCloseTo(1.6 / (1.6 - p) ** l, 9); }
  });
  it('logaritmo, valor final y respuesta resonante', () => {
    let s = 0; for (let n = 1; n < 400; n++) s += ((-1) ** (n + 1) * 0.6 ** n) / n * 1.1 ** -n;
    expect(s).toBeCloseTo(Math.log(1 + 0.6 / 1.1), 10);
    const z = 1 + 1e-5; let f = 0, w = 1; for (let n = 0; n < 4e6; n++) { f += (3 + 0.5 ** n) * w; w /= z; }
    expect((1 - 1 / z) * f).toBeCloseTo(3, 4);
  });
});
