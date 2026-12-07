import { describe, it, expect } from 'vitest';
import { integrityProblems, layoutGraph, CONCEPTS, UNITS, ancestors } from '../src/curriculum';
import { checkNumber, checkChoices, checkOrder, exerciseCredit, unitMastery, shuffled, parseNumber } from '../src/curriculum/check';
import { bisectSup, stepsFor, SUP_FAMILIES, SEQ_FAMILIES, lastExceedance, SERIES_FAMILIES, partialSums, riemannRearrangement } from '../src/curriculum/experiments';

describe('Sistema pedagógico: integridad', () => {
  it('el mapa y las unidades no tienen problemas', () => { expect(integrityProblems()).toEqual([]); });
  it('la disposición respeta las dependencias (toda flecha baja de capa)', () => {
    const { nodes } = layoutGraph(), L = new Map(nodes.map((n) => [n.id, n.layer]));
    for (const c of CONCEPTS) for (const p of c.prereqs) expect(L.get(p)!).toBeLessThan(L.get(c.id)!);
  });
  it('ancestros en orden topológico', () => {
    const a = ancestors('fourier_l2'); expect(a.indexOf('reales')).toBeLessThan(a.indexOf('sucesiones')); expect(a).toContain('hilbert');
  });
  it('cada ejercicio numérico acepta su propia respuesta y rechaza sus errores típicos', () => {
    for (const u of UNITS) for (const e of u.exercises) if (e.check.type === 'numero') {
      expect(checkNumber(e.check, String(e.check.value)).correct, `${e.id}`).toBe(true);
      for (const m of e.check.misconceptions ?? []) { const v = checkNumber(e.check, String(m.value)); expect(v.correct).toBe(false); expect(v.feedback[0]).toBe(m.feedback); }
    }
  });
  it('cada ejercicio de orden acepta el orden correcto y rechaza la permutación mostrada', () => {
    for (const u of UNITS) for (const e of u.exercises) if (e.check.type === 'orden') {
      const n = e.check.steps.length; expect(checkOrder(e.check.steps, [...Array(n).keys()], '').correct).toBe(true);
      expect(checkOrder(e.check.steps, shuffled(n, 7), '').correct).toBe(false);
    }
  });
});

describe('Correctores y dominio', () => {
  it('lee expresiones numéricas', () => { expect(parseNumber('(3+sqrt(13))/2')).toBeCloseTo((3 + Math.sqrt(13)) / 2, 12); expect(parseNumber('3/2')).toBe(1.5); expect(() => parseNumber('x+1')).toThrow(); });
  it('opción múltiple: señala lo que sobra y lo que falta', () => {
    const o = [{ text: 'a', correct: true, feedback: 'A' }, { text: 'b', correct: false, feedback: 'B' }, { text: 'c', correct: true, feedback: 'C' }];
    expect(checkChoices(o, [0, 2], false).correct).toBe(true);
    const v = checkChoices(o, [0, 1], false); expect(v.correct).toBe(false); expect(v.feedback.join(' ')).toMatch(/Sobra «b».*Falta «c»/);
  });
  it('crédito: pistas restan, ver la solución anula, autoevaluación vale la mitad', () => {
    const base = { exerciseId: 'x', unitId: 'u', at: 0 };
    expect(exerciseCredit([{ ...base, correct: true, hints: 0, sawSolution: false }])).toBe(1);
    expect(exerciseCredit([{ ...base, correct: true, hints: 2, sawSolution: false }])).toBe(0.6);
    expect(exerciseCredit([{ ...base, correct: true, hints: 0, sawSolution: true }])).toBe(0);
    expect(exerciseCredit([{ ...base, correct: false, hints: 0, sawSolution: false, self: 1 }])).toBe(0.5);
  });
  it('abrir una unidad no da dominio; resolver todo sí', () => {
    const u = UNITS[0], ex = u.exercises.map((e) => ({ id: e.id, skill: e.skill, difficulty: e.difficulty }));
    expect(unitMastery(ex, []).mastered).toBe(false);
    const all = u.exercises.map((e) => ({ exerciseId: e.id, unitId: u.id, correct: e.check.type !== 'autoevaluacion', hints: 0, sawSolution: false, self: e.check.type === 'autoevaluacion' ? 1 : undefined, at: 0 }));
    const m = unitMastery(ex, all); expect(m.mastered).toBe(true); expect(m.proofs).toBeGreaterThan(0);
  });
});

describe('Experimentos de las unidades', () => {
  it('bisección del supremo: encierra el valor y usa los pasos previstos', () => {
    for (const f of SUP_FAMILIES) { const h = bisectSup(f.isUpper, f.lo, f.hi, 40), last = h[h.length - 1]; expect(last.lo).toBeLessThanOrEqual(f.sup + 1e-15); expect(last.hi).toBeGreaterThanOrEqual(f.sup - 1e-15); expect(last.hi - last.lo).toBeLessThan(1e-11); }
    expect(stepsFor(1, 1e-6)).toBe(20);
  });
  it('N(ε) teórico es suficiente: el último índice fuera de la banda es menor', () => {
    for (const s of SEQ_FAMILIES) if (s.Nth && s.limit !== null) for (const eps of [0.1, 0.01, 1e-3]) expect(lastExceedance(s.a, s.limit, eps, 20000)).toBeLessThan(s.Nth(eps));
    const r = SEQ_FAMILIES.find((s) => s.id === 'racional')!; expect(r.Nth!(1e-3)).toBe(4253); expect(lastExceedance(r.a, 1.5, 1e-3, 10000)).toBe(4252);
  });
  it('armónica: H₂ₙ − Hₙ ≥ 1/2', () => { const H = SEQ_FAMILIES.find((s) => s.id === 'armonica')!.a; for (const n of [10, 100, 1000]) expect(H(2 * n) - H(n)).toBeGreaterThanOrEqual(0.5); });
  it('Leibniz: |ln 2 − sₙ| ≤ 1/(n+1)', () => { const s = partialSums(SERIES_FAMILIES[3].term, 2000); s.forEach((v, i) => expect(Math.abs(Math.LN2 - v)).toBeLessThanOrEqual(1 / (i + 2) + 1e-15)); });
  it('Riemann: la reordenación se acerca al objetivo con error ≤ último término', () => {
    for (const x of [-1, 0, 1.5 * Math.LN2, 2]) { const r = riemannRearrangement(x, 200000); const k = r.sums.length - 1; expect(Math.abs(r.sums[k] - x)).toBeLessThanOrEqual(r.bound[k] + 1e-12); r.sums.forEach((v, i) => { if (Number.isFinite(r.bound[i])) expect(Math.abs(v - x)).toBeLessThanOrEqual(r.bound[i] + 1e-12); }); }
  });
});
