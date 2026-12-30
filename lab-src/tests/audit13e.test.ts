/**
 * Fase XIII-E: modos de demostración, diagnóstico, ejercicios nuevos, evaluación acumulativa y
 * problemas abiertos.
 */
import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/curriculum';
import { BLOCKS } from '../src/curriculum/types';
import { rebuildTask, gradeRebuild, rebuildable, MODE_STRATEGY } from '../src/curriculum/proofModes';
import { diagnose } from '../src/curriculum/diagnosis';
import { buildCumulative, TEMPLATES } from '../src/curriculum/exam';
import type { Attempt } from '../src/curriculum/check';

const U = (id: string) => UNITS.find((u) => u.id === id)!;
const thms = UNITS.flatMap((u) => u.theorems);

describe('XIII-E · reconstrucción de demostraciones', () => {
  it('todas las pruebas de ≥ 3 pasos admiten reconstrucción con opciones válidas y distintas', () => {
    const rb = thms.filter(rebuildable);
    expect(rb.length).toBeGreaterThan(250);
    for (const t of rb) {
      const pool = UNITS.flatMap((u) => u.theorems).filter((x) => x.id !== t.id).slice(0, 40).flatMap((x) => x.proof?.steps.map((s) => s.justification) ?? []);
      const task = rebuildTask(t.proof!, t.id, pool);
      expect(task.order.slice().sort((a, b) => a - b)).toEqual(t.proof!.steps.map((_, i) => i));
      expect(task.order.some((v, i) => v !== i), t.id).toBe(true);            // de verdad barajado
      task.options.forEach((o, j) => {
        expect(o.texts[o.correct]).toBe(t.proof!.steps[j].justification);
        expect(new Set(o.texts).size).toBe(o.texts.length);
        expect(o.texts.length).toBeGreaterThanOrEqual(2);
      });
    }
  });
  it('la corrección: identidad + justificaciones correctas = perfecto; un intercambio baja el puntaje', () => {
    const t = thms.find((x) => x.id === 'cl-levi-U')!, task = rebuildTask(t.proof!, t.id);
    const n = t.proof!.steps.length, id = Array.from({ length: n }, (_, i) => i), good = task.options.map((o) => o.correct);
    expect(gradeRebuild(task, id, good).perfect).toBe(true);
    const sw = id.slice(); [sw[0], sw[1]] = [sw[1], sw[0]];
    const g = gradeRebuild(task, sw, good);
    expect(g.perfect).toBe(false); expect(g.firstWrong).toBe(0); expect(g.score).toBeCloseTo(0.5 * (n - 2) / n + 0.5, 12);
  });
  it('es determinista (la misma prueba se baraja igual) y cada modo tiene estrategias', () => {
    const t = thms.find((x) => x.id === 'nu-jordan')!;
    expect(rebuildTask(t.proof!, t.id)).toEqual(rebuildTask(t.proof!, t.id));
    for (const m of ['lectura', 'guiado', 'reconstruccion'] as const) expect(MODE_STRATEGY[m].length).toBeGreaterThanOrEqual(3);
  });
});

describe('XIII-E · diagnóstico', () => {
  const u = U('bromwich'), at = (exerciseId: string, correct: boolean, extra: Partial<Attempt> = {}): Attempt => ({ exerciseId, unitId: u.id, correct, hints: 0, sawSolution: false, at: 0, ...extra });
  it('sin intentos: sin evidencia, y sugiere empezar por lo básico', () => {
    const d = diagnose(u, []); expect(d.state).toBe('sin-evidencia'); expect(d.actions[0]).toMatch(/dificultad 1/);
  });
  it('detecta habilidades débiles, prerrequisitos sin evidencia y dependencia de pistas', () => {
    const calc = u.exercises.filter((e) => e.skill === 'calculo').map((e) => e.id);
    const att = [...calc.map((id) => at(id, false)), ...u.exercises.slice(0, 4).map((e) => at(e.id, true, { hints: 2 }))];
    const prereqs = u.prereqs.map((p) => U(p.id));
    const d = diagnose(u, att, prereqs);
    expect(d.state).toBe('en-progreso');
    expect(d.weakPrereqs.length).toBe(prereqs.length);            // ninguno tiene intentos
    expect(d.hintDependence).toBe(1);
    expect(d.actions.some((a) => a.includes('pista técnica'))).toBe(true);
  });
  it('señala demostraciones acreditadas sólo por autoevaluación y deja de hacerlo tras una reconstrucción', () => {
    const self = u.exercises.find((e) => e.skill === 'demostracion' && e.check.type === 'autoevaluacion')!;
    const a1 = [at(self.id, true, { self: 1 })];
    expect(diagnose(u, a1).proofsOnlySelf).toBe(true);
    expect(diagnose(u, [...a1, at('reconstruccion:br-gaver', true)]).proofsOnlySelf).toBe(false);
  });
});

describe('XIII-E · ejercicios', () => {
  it('auditoría: 421 ejercicios; ids únicos dentro de cada unidad; toda unidad tiene demostración, dificultad ≥ 4 y ≥ 5 habilidades', () => {
    expect(UNITS.reduce((s, u) => s + u.exercises.length, 0)).toBe(421);
    for (const u of UNITS) {
      expect(new Set(u.exercises.map((e) => e.id)).size, u.id).toBe(u.exercises.length);
      expect(u.exercises.some((e) => e.skill === 'demostracion'), u.id).toBe(true);
      expect(u.exercises.some((e) => e.difficulty >= 4), u.id).toBe(true);
      expect(new Set(u.exercises.map((e) => e.skill)).size, u.id).toBeGreaterThanOrEqual(5);
      for (const e of u.exercises) if (e.check.type === 'numero') expect(e.check.misconceptions?.length, e.id).toBeGreaterThan(0);
    }
  });
  it('hallazgo documentado: los ids nu-e1…nu-e8 se repiten entre núcleos y esquemas numéricos (el progreso se separa por unidad)', () => {
    const a = new Set(U('nucleos').exercises.map((e) => e.id)), b = U('numerico_edp').exercises.map((e) => e.id).filter((x) => a.has(x));
    expect(b.length).toBe(8);
  });
  it('respuestas de los ejercicios nuevos, calculadas de forma independiente', () => {
    const ans = (u: string, id: string) => { const c = U(u).exercises.find((e) => e.id === id)!.check; return c.type === 'numero' ? c.value : NaN; };
    let s = Math.PI / 2; for (let k = 1; k < 4e6; k += 2) s += 4 / (Math.PI * k * k);
    expect(ans('nucleos', 'nu-e9')).toBeCloseTo(s, 6);
    const a = Math.LN2; let K = 0; const h = 1e-4;   // ∫ K₁(u) e^{−u} du
    for (let u = h / 2; u < 60; u += h) K += 2 * a * (1 - Math.exp(-a * u)) * Math.exp(-a * u) * Math.exp(-u) * h;
    expect(ans('bromwich', 'br-e9')).toBeCloseTo(K, 6);
    let c = a; for (let i = 6; i <= 10; i++) c *= i; for (let i = 2; i <= 4; i++) c /= i;
    expect(ans('bromwich', 'br-e10')).toBeCloseTo(c * 32, 6);
    expect(ans('numerico_edp', 'ne-e9')).toBeCloseTo(1 / 6, 12);
    expect(ans('numerico_edp', 'ne-e10')).toBeCloseTo(0.02 / Math.SQRT2, 12);
  });
});

describe('XIII-E · evaluación acumulativa y problemas abiertos', () => {
  const blocks = Object.keys(BLOCKS), blockOf = (u: string) => UNITS.find((x) => x.id === u)?.block as string | undefined;
  it('una pregunta por bloque con plantillas, más las transversales permitidas; reproducible', () => {
    const a = buildCumulative(7, 'XI', blocks, blockOf), b = buildCumulative(7, 'XI', blocks, blockOf);
    expect(a.map((q) => q.prompt)).toEqual(b.map((q) => q.prompt));
    const plain = a.filter((q) => !q.cross), cross = a.filter((q) => q.cross);
    const withTemplates = new Set(TEMPLATES.filter((t) => !t.cross).map((t) => blockOf(t.unit)));
    expect(new Set(plain.map((q) => blockOf(q.unit)))).toEqual(withTemplates);
    expect(cross.length).toBe(TEMPLATES.filter((t) => t.cross).length);
    const early = buildCumulative(7, 'III', blocks, blockOf);
    for (const q of early) expect(blocks.indexOf(blockOf(q.unit)!)).toBeLessThanOrEqual(blocks.indexOf('III'));
  });
  it('los problemas abiertos están separados de los ejercicios y tienen referencias', () => {
    const ops = UNITS.flatMap((u) => u.openProblems ?? []);
    expect(ops.map((o) => o.id).sort()).toEqual(['ab-bochner-riesz', 'ab-esfericas', 'ab-restriccion']);
    for (const o of ops) { expect(o.refs.length).toBeGreaterThan(0); expect(o.known.length).toBeGreaterThan(50); }
    for (const o of ops) {
      expect(o.status.checked, o.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(o.status.note.length, o.id).toBeGreaterThan(50);
      // El estado se dice en `status`, con fecha; «abierta» sin fecha envejece sin que nadie lo note.
      expect(o.known, o.id).not.toMatch(/(est[áa]n?|siguen?) abiert[ao]|\. Abiert[ao]s? /i);
    }
    const exIds = new Set(UNITS.flatMap((u) => u.exercises.map((e) => e.id)));
    for (const o of ops) expect(exIds.has(o.id)).toBe(false);
  });
});
