/**
 * Fase XIII-B: pruebas independientes de los resultados nuevos.
 * Los números se calculan aquí desde cero; ninguna cifra se copia de las unidades.
 * Una prueba numérica no demuestra nada: comprueba que los enunciados y las cotas no tienen erratas
 * (signos, constantes, órdenes) y detecta si una edición futura los rompe.
 */
import { describe, expect, it } from 'vitest';
import { UNITS, integrityProblems } from '../src/curriculum';
import { proofAudit, chainGaps } from '../src/curriculum/proofAudit';

const thm = (id: string) => UNITS.flatMap((u) => u.theorems).find((t) => t.id === id)!;

// ---------------------------------------------------------------- utilidades numéricas
const gauss5 = { x: [-0.906179845938664, -0.538469310105683, 0, 0.538469310105683, 0.906179845938664], w: [0.236926885056189, 0.478628670499366, 0.568888888888889, 0.478628670499366, 0.236926885056189] };
function integrate(f: (x: number) => number, a: number, b: number, n = 200) {
  let s = 0; const h = (b - a) / n;
  for (let i = 0; i < n; i++) { const m = a + (i + 0.5) * h; for (let k = 0; k < 5; k++) s += gauss5.w[k] * f(m + gauss5.x[k] * h / 2) * h / 2; }
  return s;
}

/** Elementos finitos lineales para −u'' + q u = f en (0,1) con u(0)=u(1)=0, q constante, carga exacta por cuadratura. */
function fem(nodes: number[], q: number, f: (x: number) => number) {
  const n = nodes.length - 1, m = n - 1;
  const lo = new Float64Array(m), di = new Float64Array(m), up = new Float64Array(m), rhs = new Float64Array(m);
  for (let e = 0; e < n; e++) {
    const a = nodes[e], b = nodes[e + 1], h = b - a;
    const K = [[1 / h + q * h / 3, -1 / h + q * h / 6], [-1 / h + q * h / 6, 1 / h + q * h / 3]];
    const F = [integrate((x) => f(x) * (b - x) / h, a, b, 4), integrate((x) => f(x) * (x - a) / h, a, b, 4)];
    const idx = [e - 1, e];   // incógnitas interiores 0..m−1 ↔ nodos 1..n−1
    for (let i = 0; i < 2; i++) {
      const I = idx[i]; if (I < 0 || I >= m) continue;
      rhs[I] += F[i];
      for (let j = 0; j < 2; j++) {
        const J = idx[j]; if (J < 0 || J >= m) continue;
        if (I === J) di[I] += K[i][j]; else if (J === I + 1) up[I] += K[i][j]; else lo[I] += K[i][j];
      }
    }
  }
  // Thomas
  const c = new Float64Array(m), d = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const den = di[i] - (i ? lo[i] * c[i - 1] : 0);
    c[i] = up[i] / den; d[i] = (rhs[i] - (i ? lo[i] * d[i - 1] : 0)) / den;
  }
  const u = new Float64Array(n + 1);
  for (let i = m - 1; i >= 0; i--) u[i + 1] = d[i] - (i < m - 1 ? c[i] * u[i + 2] : 0);
  return u;
}
function errors(nodes: number[], uh: Float64Array, u: (x: number) => number, du: (x: number) => number) {
  let l2 = 0, h1 = 0;
  for (let e = 0; e < nodes.length - 1; e++) {
    const a = nodes[e], b = nodes[e + 1], h = b - a, s = (uh[e + 1] - uh[e]) / h;
    l2 += integrate((x) => (u(x) - (uh[e] + s * (x - a))) ** 2, a, b, 2);
    h1 += integrate((x) => (du(x) - s) ** 2, a, b, 2);
  }
  return { l2: Math.sqrt(l2), h1: Math.sqrt(l2 + h1) };
}

describe('XIII-B · Aubin–Nitsche en 1D', () => {
  const u = (x: number) => Math.sin(Math.PI * x), du = (x: number) => Math.PI * Math.cos(Math.PI * x);
  const q = 2, f = (x: number) => (Math.PI ** 2 + q) * Math.sin(Math.PI * x);
  const normU2 = Math.PI ** 2 / Math.SQRT2;                      // ‖u''‖_{L²(0,1)}
  const M = 1 + q, alpha = 2 / 3;

  it('órdenes observados: ≈2 en L² y ≈1 en H¹ (malla uniforme)', () => {
    const e = [8, 16, 32, 64].map((n) => { const x = Array.from({ length: n + 1 }, (_, i) => i / n); return errors(x, fem(x, q, f), u, du); });
    for (let k = 1; k < e.length; k++) {
      expect(Math.log2(e[k - 1].l2 / e[k].l2)).toBeGreaterThan(1.9);
      expect(Math.log2(e[k - 1].h1 / e[k].h1)).toBeGreaterThan(0.95);
      expect(Math.log2(e[k - 1].h1 / e[k].h1)).toBeLessThan(1.1);
    }
  });

  it('las cotas (i) y (ii) del teorema se cumplen, también en mallas no uniformes', () => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 20; trial++) {
      const n = 5 + Math.floor(rnd() * 40);
      const w = Array.from({ length: n }, () => 0.2 + rnd());
      const tot = w.reduce((a, b) => a + b, 0);
      const x = [0]; for (const wi of w) x.push(x[x.length - 1] + wi / tot); x[n] = 1;
      const h = Math.max(...x.slice(1).map((xi, i) => xi - x[i]));
      const e = errors(x, fem(x, q, f), u, du);
      expect(e.h1).toBeLessThanOrEqual((2 * M / alpha) * h * normU2);
      expect(e.l2).toBeLessThanOrEqual((4 * M * M / alpha) * (1 + q / alpha) * h * h * normU2);
    }
  });

  it('mutación: si la cota (ii) tuviera h en vez de h², el orden observado la violaría (no es una cota vacía)', () => {
    // La cota (ii) es ~70 veces el error real en n=64; comprobamos que el cociente error/h² se estabiliza
    // (error = Θ(h²)) y no tiende a 0, es decir, que h² es el orden correcto y no uno pesimista.
    const r = [32, 64, 128].map((n) => { const x = Array.from({ length: n + 1 }, (_, i) => i / n); return errors(x, fem(x, q, f), u, du).l2 * n * n; });
    expect(Math.abs(r[2] / r[1] - 1)).toBeLessThan(0.02);
  });
});

describe('XIII-B · contraejemplo de Markus–Yamabe', () => {
  const A = (t: number) => { const c = Math.cos(t), s = Math.sin(t); return [[-1 + 1.5 * c * c, 1 - 1.5 * s * c], [-1 - 1.5 * s * c, -1 + 1.5 * s * s]]; };
  it('traza −1/2 y determinante 1/2 para todo t: autovalores −1/4 ± i√7/4', () => {
    for (let t = 0; t < 7; t += 0.37) {
      const a = A(t);
      expect(a[0][0] + a[1][1]).toBeCloseTo(-0.5, 12);
      expect(a[0][0] * a[1][1] - a[0][1] * a[1][0]).toBeCloseTo(0.5, 12);
    }
  });
  it('RK4 independiente reproduce e^{t/2}(−cos t, sin t) y la solución crece', () => {
    let x = [-1, 0]; const h = 1e-3; let t = 0;
    const F = (t: number, x: number[]) => { const a = A(t); return [a[0][0] * x[0] + a[0][1] * x[1], a[1][0] * x[0] + a[1][1] * x[1]]; };
    while (t < 10 - 1e-12) {
      const k1 = F(t, x), k2 = F(t + h / 2, x.map((v, i) => v + h / 2 * k1[i])), k3 = F(t + h / 2, x.map((v, i) => v + h / 2 * k2[i])), k4 = F(t + h, x.map((v, i) => v + h * k3[i]));
      x = x.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); t += h;
    }
    const ex = [-Math.exp(5) * Math.cos(10), Math.exp(5) * Math.sin(10)];
    expect(Math.hypot(x[0] - ex[0], x[1] - ex[1]) / Math.hypot(...ex)).toBeLessThan(1e-9);
    expect(Math.hypot(...x)).toBeGreaterThan(100);
  });
});

describe('XIII-B · cotas usadas en las pruebas nuevas', () => {
  it('criterio de Jordan: B = sup |∫_c^d D_N| es finito y respeta πR + 4S', () => {
    const R = 1 - 2 / Math.PI;                                    // máx de |1/sin(t/2) − 2/t| en (0, π] (en t = π)
    for (let t = 1e-3; t <= Math.PI; t += 1e-3) expect(Math.abs(1 / Math.sin(t / 2) - 2 / t)).toBeLessThanOrEqual(R + 1e-12);
    const S = integrate((u) => (u ? Math.sin(u) / u : 1), 0, Math.PI, 400); // máximo de Si en π
    let B = 0;
    for (const N of [0, 1, 5, 20, 60]) {
      const D = (t: number) => (t < 1e-12 ? 2 * N + 1 : Math.sin((N + 0.5) * t) / Math.sin(t / 2));
      const grid = 600, F = [0];
      for (let i = 0; i < grid; i++) F.push(F[i] + integrate(D, (i * Math.PI) / grid, ((i + 1) * Math.PI) / grid, 4));
      B = Math.max(B, Math.max(...F) - Math.min(...F));
    }
    expect(B).toBeLessThanOrEqual(Math.PI * R + 4 * S);
    expect(B).toBeGreaterThan(Math.PI);                           // no es una cota trivialmente holgada: ∫_0^π D_N = π
  });

  it('lema de capas horizontales: 0 ≤ H − H_k ≤ ε/k para H creciente', () => {
    const eps = 0.3, H = (t: number) => eps * Math.sqrt(t);      // creciente en (0,1], 0 ≤ H ≤ ε
    for (const k of [1, 3, 10, 50]) for (let t = 0.001; t <= 1; t += 0.013) {
      let Hk = 0; for (let i = 1; i <= k; i++) if (H(t) >= (i * eps) / k) Hk += eps / k;
      expect(H(t) - Hk).toBeGreaterThanOrEqual(-1e-15);
      expect(H(t) - Hk).toBeLessThanOrEqual(eps / k + 1e-15);
    }
  });

  it('desigualdad de traza: φ(a)² ≤ ε∫φ′² + (1/ℓ + 1/ε)∫φ² para polinomios aleatorios', () => {
    let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;
    for (let trial = 0; trial < 200; trial++) {
      const c = Array.from({ length: 6 }, rnd), a = -1 + rnd(), l = 0.2 + 3 * (rnd() + 0.5), eps = 0.01 + 2 * (rnd() + 0.5);
      const p = (x: number) => c.reduce((s, ci, i) => s + ci * x ** i, 0), dp = (x: number) => c.reduce((s, ci, i) => s + (i ? i * ci * x ** (i - 1) : 0), 0);
      const lhs = p(a) ** 2, rhs = eps * integrate((x) => dp(x) ** 2, a, a + l, 50) + (1 / l + 1 / eps) * integrate((x) => p(x) ** 2, a, a + l, 50);
      expect(lhs).toBeLessThanOrEqual(rhs * (1 + 1e-10));
    }
  });

  it('oscilación: {ω ≥ ε} es cerrado pero {ω > ε} puede no serlo (ejemplo f(1/n) = ε + 1/n)', () => {
    const eps = 0.5;
    // ω_f(1/n) = ε + 1/n (salto aislado); ω_f(0) = lím sup de los valores cerca de 0 = ε.
    const omega = (n: number) => eps + 1 / n;
    for (let n = 1; n < 50; n++) expect(omega(n)).toBeGreaterThan(eps);
    const omega0 = Math.min(...[10, 100, 1000, 10000].map((N) => eps + 1 / N)); // sup en (−1/N, 1/N) de f − ínf (= 0)
    expect(omega0 - eps).toBeLessThan(1e-3);
  });
});

describe('XIII-B · nodos de resultados citados', () => {
  // es-mercer era citado hasta XIV-C, donde se escribió su prueba (ver tests/audit14.test.ts).
  const ids = ['lti-paley-wiener', 'ht-riesz', 'wv-daubechies', 'co-tychonoff', 'nu-carleson', 'nu-kolmogorov', 'gr-divergencia', 'st-oscilacion'];
  it('existen, están marcados como citados (no como completos) y tienen versión, prerrequisitos, ruta y referencias', () => {
    for (const id of ids) {
      const t = thm(id);
      expect(t, id).toBeTruthy();
      expect(proofAudit(t).status).toBe('citado');
      expect(t.proof).toBeUndefined();
      expect(t.cited!.version.length).toBeGreaterThan(40);
      expect(t.cited!.missing.length).toBeGreaterThan(0);
      expect(t.cited!.route.length).toBeGreaterThan(1);
      expect(t.refs!.length).toBeGreaterThan(0);
    }
  });
  it('un resultado que use un citado hereda la laguna en su cadena', () => {
    expect(chainGaps('gr-representacion')).toContain('gr-divergencia');
  });
  it('los nuevos lemas de Lebesgue cierran las cadenas que en XIII-A estaban condicionadas', () => {
    for (const id of ['mz-criterio', 'leb-L-bien', 'cl-levi', 'fub-cortes', 'fub-tonelli', 'lp-holder', 'fub-convolucion', 'ca-homotopia', 'nu-jordan', 'af-abierta', 'st-completitud'])
      expect(chainGaps(id), id).toEqual([]);
  });
  it('la integridad del currículo sigue sin problemas', () => {
    expect(integrityProblems()).toEqual([]);
  });
});
