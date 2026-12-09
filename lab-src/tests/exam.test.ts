import { describe, it, expect } from 'vitest';
import { TEMPLATES, buildExam, generate, examCredit } from '../src/curriculum/exam';
import { UNITS } from '../src/curriculum';
import { checkNumber } from '../src/curriculum/check';

describe('modo examen', () => {
  it('cada plantilla pertenece a una unidad existente y tiene 3 pistas', () => {
    const ids = new Set(UNITS.map((u) => u.id));
    for (const t of TEMPLATES) { expect(ids.has(t.unit)).toBe(true); const g = generate(t.id, 1); expect(g.hints.length).toBe(3); expect(g.solution.length).toBeGreaterThan(0); expect(Number.isFinite(g.answer)).toBe(true); }
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
  });
  it('la respuesta coincide con la evaluación numérica independiente en 12 semillas', () => {
    for (const t of TEMPLATES) for (let s = 1; s <= 12; s++) {
      const g = generate(t.id, s * 977);
      if (!g.numeric) continue;
      const v = g.numeric();
      expect(Math.abs(v - g.answer), `${t.id} semilla ${s}: ${v} frente a ${g.answer}`).toBeLessThanOrEqual(Math.max(1e-6, 5 * g.tol) * Math.max(1, Math.abs(g.answer)));
    }
  });
  it('el corrector acepta la respuesta, rechaza los errores típicos y los nombra', () => {
    for (const t of TEMPLATES) for (let s = 1; s <= 5; s++) {
      const g = generate(t.id, s);
      expect(checkNumber({ type: 'numero', value: g.answer, tol: g.tol, misconceptions: g.misconceptions }, String(g.answer)).correct).toBe(true);
      for (const m of g.misconceptions ?? []) if (Math.abs(m.value - g.answer) > 10 * g.tol * Math.max(1, Math.abs(g.answer))) {
        const v = checkNumber({ type: 'numero', value: g.answer, tol: g.tol, misconceptions: g.misconceptions }, String(m.value));
        expect(v.correct).toBe(false); expect(v.feedback[0]).toBe(m.feedback);
      }
    }
  });
  it('exámenes reproducibles, filtrados por unidad y con crédito graduado', () => {
    const a = buildExam(42, ['residuos', 'lti', 'muestreo'], 6), b = buildExam(42, ['residuos', 'lti', 'muestreo'], 6), c = buildExam(43, ['residuos', 'lti', 'muestreo'], 6);
    expect(a.map((q) => q.prompt)).toEqual(b.map((q) => q.prompt)); expect(a.map((q) => q.prompt)).not.toEqual(c.map((q) => q.prompt));
    expect(a.every((q) => ['residuos', 'lti', 'muestreo'].includes(q.unit))).toBe(true);
    expect(buildExam(1, ['no-existe'], 5)).toEqual([]);
    expect([0, 1, 2, 3, 4].map((h) => examCredit(true, h))).toEqual([1, 0.85, 0.6, 0.4, 0.4]); expect(examCredit(false, 0)).toBe(0);
    const all = buildExam(7, UNITS.map((u) => u.id), 40); expect(new Set(all.map((q) => q.unit)).size).toBeGreaterThan(25);
  });
});
