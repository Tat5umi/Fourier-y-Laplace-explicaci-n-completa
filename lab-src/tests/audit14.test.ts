/**
 * Fase XIV: correcciones halladas al probar la interfaz en el navegador y cierres teóricos.
 */
import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/curriculum';
import { BLOCKS } from '../src/curriculum/types';
import { buildCumulative, generate, TEMPLATES } from '../src/curriculum/exam';

const blocks = Object.keys(BLOCKS), blockOf = (u: string) => UNITS.find((x) => x.id === u)?.block as string | undefined;

describe('XIV-A · evaluación acumulativa', () => {
  it('todos los bloques tienen al menos una plantilla (la acumulativa promete una pregunta por bloque)', () => {
    const covered = new Set(TEMPLATES.filter((t) => !t.cross).map((t) => blockOf(t.unit)));
    for (const b of blocks) expect(covered.has(b), `bloque ${b} sin plantilla`).toBe(true);
    const all = buildCumulative(3, blocks[blocks.length - 1], blocks, blockOf);
    expect(all.filter((q) => !q.cross).length).toBe(blocks.length);
  });
  it('cota a priori de Banach: respuesta comprobada por un cálculo independiente (logaritmos)', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = generate('banach_cota', seed);
      const [, a, m] = q.prompt.match(/T\(x\)=(\d+)\+\\frac\{\\sin x\}\{(\d+)\}/)!.map(Number);
      const k = Number(q.prompt.match(/10\^\{-(\d+)\}/)![1]), qq = 1 / m;
      // menor entero n >= log(10^{-k}(1-q)/a)/log q
      const nStar = Math.max(0, Math.ceil(Math.log((10 ** -k * (1 - qq)) / a) / Math.log(qq) - 1e-12));
      expect(q.answer).toBe(nStar);
      // y la cota de verdad se cumple en n y no en n-1
      expect((qq ** q.answer * a) / (1 - qq)).toBeLessThanOrEqual(10 ** -k);
      if (q.answer > 0) expect((qq ** (q.answer - 1) * a) / (1 - qq)).toBeGreaterThan(10 ** -k);
      // y la iteración real converge al menos tan rápido como dice la cota
      let x = 0; for (let i = 0; i < q.answer; i++) x = a + Math.sin(x) / m;
      let xs = x; for (let i = 0; i < 200; i++) xs = a + Math.sin(xs) / m;
      expect(Math.abs(x - xs)).toBeLessThanOrEqual(10 ** -k + 1e-15);
    }
  });
});

import { REVIEW, CONFIRMED } from '../src/curriculum/revisionXIV';
import { ITEMS } from '../src/curriculum';

describe('XIV-B · revisión de fuentes no-Apostol', () => {
  const thm = (id: string) => UNITS.flatMap((u) => u.theorems).find((t) => t.id === id);
  it('cada entrada de la revisión corresponde a exactamente una referencia y quedó aplicada', () => {
    for (const rv of REVIEW) {
      const t = thm(rv.owner); expect(t, rv.owner).toBeTruthy();
      const rs = (t!.refs ?? []).filter((r) => r.book === rv.book);
      expect(rs.length, `${rv.owner}/${rv.book}`).toBe(1);
      for (const [k, v] of Object.entries(rv.set)) expect((rs[0] as any)[k], `${rv.owner}.${k}`).toBe(v);
      expect(rv.evidence.length).toBeGreaterThan(20);
    }
  });
  it('las confirmadas existen y conservan su referencia del libro', () => {
    for (const c of CONFIRMED) for (const o of c.owners) expect(thm(o)?.refs?.some((r) => r.book === c.book), `${o}/${c.book}`).toBe(true);
  });
  it('«deriva» y «relacionado» no cuentan como fuente que demuestra', () => {
    for (const rv of REVIEW.filter((x) => x.set.support && x.set.support !== 'demuestra')) {
      const r = thm(rv.owner)!.refs!.find((q) => q.book === rv.book)!;
      expect(r.support).not.toBe('demuestra');
    }
  });
  it('los 12 resultados que se quedaron sin fuente que los demuestre pasan a «demostración del laboratorio»', () => {
    for (const id of ['den-fejer-nucleo', 'fl-ortonormal', 'ld-limite', 'br-formula', 'es-minimax', 'es-fredholm', 'lt-bibo', 'mu-periodizacion', 'mu-shannon', 'mu-sinc', 'mu-alias', 'ht-unitario'])
      expect(thm(id)!.provenance, id).toBe('laboratorio');
  });
  it('ITEMS sigue indexando todo', () => { expect(ITEMS.size).toBeGreaterThan(400); });
});

describe('XIV-C · salto de rana en 2D: la cota L² discreta se cumple (implementación independiente)', () => {
  // u = cos(√2 π t) sen πx sen πy + ½ cos(√13 π t) sen 3πx sen 2πy  (velocidad inicial nula)
  const P = Math.PI;
  const u = (x: number, y: number, t: number) => Math.cos(Math.SQRT2 * P * t) * Math.sin(P * x) * Math.sin(P * y) + 0.5 * Math.cos(Math.sqrt(13) * P * t) * Math.sin(3 * P * x) * Math.sin(2 * P * y);
  // cotas de las derivadas cuartas (suma de los valores absolutos de cada término)
  const Mt = (2 * P * P) ** 2 + 0.5 * (13 * P * P) ** 2, Mx = P ** 4 + 0.5 * (3 * P) ** 4, My = P ** 4 + 0.5 * (2 * P) ** 4;
  function run(N: number, nu: number, T: number) {
    const h = 1 / N, dt = nu * h, steps = Math.round(T / dt), n2 = nu * nu;
    const Z = () => Array.from({ length: N + 1 }, () => new Float64Array(N + 1));
    let prev = Z(), cur = Z();
    for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) prev[i][j] = u(i * h, j * h, 0);
    const lap = (g: Float64Array[], i: number, j: number) => g[i + 1][j] + g[i - 1][j] + g[i][j + 1] + g[i][j - 1] - 4 * g[i][j];
    for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) cur[i][j] = prev[i][j] + 0.5 * n2 * lap(prev, i, j);
    let worst = 0;   // máximo de error/cota sobre todos los n
    const check = (g: Float64Array[], n: number) => {
      const t = n * dt; let s = 0;
      for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) s += (g[i][j] - u(i * h, j * h, t)) ** 2;
      const err = Math.sqrt(h * h * s), bound = (t * (t + dt) / 24) * (dt * dt * Mt + h * h * (Mx + My));
      worst = Math.max(worst, err / bound); return err;
    };
    check(cur, 1);
    let last = 0;
    for (let n = 1; n < steps; n++) {
      const nx = Z();
      for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) nx[i][j] = 2 * cur[i][j] - prev[i][j] + n2 * lap(cur, i, j);
      prev = cur; cur = nx; last = check(cur, n + 1);
    }
    return { worst, last };
  }
  it('error ≤ cota en cada paso, para ν = 0,25, 0,5 y 1/√2 (el caso límite), N = 8 … 64', () => {
    for (const nu of [0.25, 0.5, Math.SQRT1_2]) for (const N of [8, 16, 32, 64]) expect(run(N, nu, 0.5).worst, `ν=${nu} N=${N}`).toBeLessThanOrEqual(1);
  });
  it('orden observado ≈ 2 (sólo con ν = 0,25 y 0,5: con ν = 1/√2 las mallas no terminan en el mismo instante)', () => {
    for (const nu of [0.25, 0.5]) {
      const errs = [8, 16, 32, 64].map((N) => run(N, nu, 0.5).last);
      for (let k = 1; k < errs.length; k++) expect(Math.log2(errs[k - 1] / errs[k])).toBeGreaterThan(1.9);
    }
  });
  it('mutación: con ν algo mayor que 1/√2 el esquema explota y la cota se viola', () => {
    expect(run(64, 0.75, 1.5).worst).toBeGreaterThan(1);
  });
});

import { meshStudy, observedOrders } from '../src/curriculum/experiments_xiii';
describe('XIV-C · el estudio de malla mide la norma del teorema', () => {
  it('membrana en L² discreta: orden ≈ 2 (código del laboratorio)', () => {
    const rows = meshStudy();
    for (const o of observedOrders(rows.map((r) => r.waveL2))) expect(o).toBeGreaterThan(1.9);
    for (const r of rows) expect(r.waveL2).toBeLessThanOrEqual(r.wave);   // ‖·‖_h ≤ máx, como usa la prueba
  });
});

describe('XIV-C · Mercer en la función de Green de −u″ (comprobación numérica del enunciado)', () => {
  const G = (x: number, y: number) => Math.min(x, y) * (1 - Math.max(x, y));
  const S = (x: number, y: number, N: number) => { let s = 0; for (let n = 1; n <= N; n++) s += (2 * Math.sin(n * Math.PI * x) * Math.sin(n * Math.PI * y)) / (n * n * Math.PI * Math.PI); return s; };
  it('el error uniforme en el cuadrado decrece y la cola de la diagonal está acotada por Cauchy–Schwarz', () => {
    const grid = Array.from({ length: 41 }, (_, i) => i / 40);
    let prev = Infinity;
    for (const N of [10, 40, 160]) {
      let sup = 0, supDiag = 0;
      for (const x of grid) { supDiag = Math.max(supDiag, G(x, x) - S(x, x, N)); for (const y of grid) sup = Math.max(sup, Math.abs(G(x, y) - S(x, y, N))); }
      expect(sup).toBeLessThan(prev); prev = sup;
      expect(sup).toBeLessThanOrEqual(Math.sqrt(0.25) * Math.sqrt(supDiag) + 1e-12);   // paso 8 con M = max G(x,x) = 1/4
      expect(supDiag).toBeGreaterThanOrEqual(-1e-15);                                 // paso 4: sumas parciales ≤ K(x,x)
    }
    expect(prev).toBeLessThan(2e-3);
  });
  it('traza: Σ 1/(n²π²) = ∫₀¹ x(1−x) dx = 1/6', () => {
    let s = 0; for (let n = 1; n <= 200000; n++) s += 1 / (n * n * Math.PI * Math.PI);
    expect(s).toBeCloseTo(1 / 6, 5);
  });
});

describe('XIV-C · traslación de la teoría de Lebesgue al plano (fub-transferencia)', () => {
  const T = new Map(UNITS.flatMap((u) => u.theorems).map((t) => [t.id, t]));
  const deps = (id: string) => { const t = T.get(id); return t ? [...(t.uses ?? []), ...(t.proof?.steps ?? []).flatMap((s) => s.uses ?? [])] : []; };
  /** Cierre de dependencias sin atravesar el lema fundamental (que en el plano se sustituye por fub-fundamental). */
  const closure = (roots: string[]) => { const seen = new Set<string>(), st = [...roots]; while (st.length) { const x = st.pop()!; if (seen.has(x)) continue; seen.add(x); if (x !== 'leb-fundamental') st.push(...deps(x)); } return seen; };
  // Resultados que dependen de la geometría de los intervalos o de la integral de Riemann en ℝ.
  const geometric = (id: string) => /^(k-|ri-|d-|mz-intervalo|mz-criterio|mz-osc|mz-cerrado|mz-cantor|leb-riemann|c-heine|c-extremos|c-bolzano)/.test(id);
  const roots = ['cl-levi', 'cl-levi-esc', 'cl-dominada-thm', 'cl-medibles', 'cl-medible-dominada'];
  it('las pruebas trasladadas sólo tocan la geometría de ℝ a través del lema fundamental', () => {
    const c = closure(roots);
    expect(c.has('leb-fundamental')).toBe(true);
    const bad = [...c].filter(geometric);
    expect(bad, `dependencias geométricas: ${bad.join(', ')}`).toEqual([]);
  });
  it('mutación: si una prueba trasladada usara la compacidad de [a, b], el test lo detectaría', () => {
    const c = closure(['leb-fundamental']);   // el propio lema SÍ la usa…
    expect([...deps('leb-fundamental')].some(geometric)).toBe(true);
    expect(c.size).toBe(1);                   // …pero el cierre se detiene en él
  });
  it('Fubini y Tonelli citan la traslación', () => {
    for (const id of ['fub-cortes', 'fub-fubini', 'fub-tonelli']) expect(T.get(id)!.uses).toContain('fub-transferencia');
  });
});
