/** Motor de la página «Hoy» (propuesta, eje B). */
import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/curriculum';
import { ancestors, cardsForUnit, daySeed, emptyState, interleaved, planToday, RATINGS, recall, review, usesMap, type SrsState } from '../src/curriculum/today';

const U = (id: string) => UNITS.find((u) => u.id === id)!;
const now = new Date('2026-12-30T15:00:00Z');
const later = (d: number) => new Date(now.getTime() + d * 86_400_000);

describe('tarjetas generadas del contenido', () => {
  const all = UNITS.flatMap(cardsForUnit);
  it('ids únicos y opciones válidas (la correcta está y no se repite)', () => {
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    for (const c of all.filter((x) => x.options)) {
      expect(c.options!.length).toBe(3);
      expect(new Set(c.options).size).toBe(3);
      expect(c.correct).toBeGreaterThanOrEqual(0);
    }
    expect(all.length).toBeGreaterThan(1000);
  });
  it('una tarjeta de paso muestra siempre las opciones en el mismo orden', () => {
    const a = cardsForUnit(U('plancherel')), b = cardsForUnit(U('plancherel'));
    expect(a.map((c) => c.options?.join('|'))).toEqual(b.map((c) => c.options?.join('|')));
  });
  it('la respuesta correcta de una tarjeta de paso es la justificación real del paso', () => {
    const c = cardsForUnit(U('transformada_l1')).find((x) => x.id === 'paso:tf-integral-gauss:3')!;
    const t = U('transformada_l1').theorems.find((x) => x.id === 'tf-integral-gauss')!;
    expect(c.options![c.correct!]).toBe(t.proof!.steps[2].justification);
  });
});

describe('repetición espaciada (FSRS)', () => {
  it('«bien» aplaza la tarjeta; «otra vez» la deja vencida en minutos', () => {
    let st = review(emptyState(), 'x', RATINGS.bien, now);
    st = review(st, 'x', RATINGS.bien, new Date(st.cards.x.due));
    expect(new Date(st.cards.x.due).getTime()).toBeGreaterThan(later(1).getTime());
    const st2 = review(st, 'x', RATINGS.otraVez, new Date(st.cards.x.due));
    expect(new Date(st2.cards.x.due).getTime() - new Date(st.cards.x.due).getTime()).toBeLessThan(86_400_000);
    expect(recall(st, 'x', new Date(st.cards.x.due))!).toBeGreaterThan(0.85);
  });
});

describe('plan del día y grafo de dependencias', () => {
  const base: SrsState = { ...emptyState(), activeUnits: ['transformada_l1', 'plancherel'] };
  it('respeta el límite de nuevas y presenta los prerrequisitos antes', () => {
    const p = planToday(UNITS, base, now, { newPerDay: 30 });
    expect(p.nuevos.length).toBeLessThanOrEqual(30);
    const uses = usesMap(UNITS), order = p.nuevos.map((c) => c.item);
    for (const [i, it] of order.entries()) for (const dep of uses.get(it) ?? [])
      if (order.includes(dep) && dep !== it) expect(order.indexOf(dep), `${dep} antes que ${it}`).toBeLessThanOrEqual(i);
  });
  it('un lema fallado bloquea lo nuevo que depende de él y pasa a repaso anticipado', () => {
    let st = base;
    for (const c of cardsForUnit(U('transformada_l1'))) st = review(st, c.id, RATINGS.bien, now);
    st = review(st, 'paso:tf-gauss:2', RATINGS.otraVez, later(0.01));
    const p = planToday(UNITS, st, later(0.02), { newPerDay: 50 });
    const uses = usesMap(UNITS);
    const dependents = p.nuevos.filter((c) => ancestors(c.item, uses).has('tf-gauss'));
    expect(dependents).toEqual([]);
    expect(p.blocked.some((b) => b.por.includes('tf-gauss'))).toBe(true);
    expect([...p.due, ...p.prereq].some((c) => c.item === 'tf-gauss')).toBe(true);
  });
});

describe('práctica intercalada', () => {
  const active = ['transformada_l1', 'laplace_def', 'sucesiones', 'residuos', 'calor_ondas'];
  it('tres problemas de plantillas distintas, sin dos seguidos del mismo bloque, iguales todo el día', () => {
    const s = daySeed(now), a = interleaved(UNITS, active, s), b = interleaved(UNITS, active, s);
    expect(a.length).toBe(3);
    expect(new Set(a.map((q) => q.templateId)).size).toBe(3);
    const blk = (u: string) => U(u).block;
    for (let i = 1; i < a.length; i++) expect(blk(a[i].unit)).not.toBe(blk(a[i - 1].unit));
    expect(a.map((q) => q.prompt)).toEqual(b.map((q) => q.prompt));
    expect(interleaved(UNITS, active, s + 1).map((q) => q.prompt)).not.toEqual(a.map((q) => q.prompt));
  });
});

import { exportStudy, importStudy, mergeSrs } from '../src/storage/study';
describe('exportación de «Hoy»', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
  it('el estado de repetición viaja en la exportación y se fusiona sin perder repasos', () => {
    const a = mem(); let st = review({ ...emptyState(), activeUnits: ['lp'] }, 'x', RATINGS.bien, now); st = review(st, 'x', RATINGS.bien, later(1));
    a.setItem('hoy.srs', JSON.stringify(st));
    const dump = JSON.parse(JSON.stringify(exportStudy(a, [])));
    const b = mem(); b.setItem('hoy.srs', JSON.stringify(review({ ...emptyState(), activeUnits: ['dft'] }, 'x', RATINGS.otraVez, now)));
    importStudy(b, dump, []);
    const merged = JSON.parse(b.getItem('hoy.srs')!);
    expect(merged.cards.x.reps).toBe(2);
    expect(merged.activeUnits.sort()).toEqual(['dft', 'lp']);
    expect(mergeSrs(st, st).log.length).toBe(st.log.length);   // sin duplicados
  });
});

describe('límite diario de tarjetas nuevas', () => {
  it('responder una nueva no libera un cupo para otra el mismo día (y al día siguiente vuelve a haber cupo)', () => {
    let st: SrsState = { ...emptyState(), activeUnits: ['transformada_l1'] };
    const p0 = planToday(UNITS, st, now, { newPerDay: 5 });
    expect(p0.nuevos.length).toBe(5);
    for (const c of p0.nuevos.slice(0, 3)) st = review(st, c.id, RATINGS.bien, now);
    expect(planToday(UNITS, st, later(0.001), { newPerDay: 5 }).nuevos.length).toBe(2);
    expect(planToday(UNITS, st, later(1), { newPerDay: 5 }).nuevos.length).toBe(5);
  });
});

describe('repaso anticipado', () => {
  it('no vuelve a mostrar en el acto una tarjeta recién fallada (espera al menos una hora)', () => {
    let st: SrsState = { ...emptyState(), activeUnits: ['transformada_l1'] };
    for (const c of cardsForUnit(U('transformada_l1'))) st = review(st, c.id, RATINGS.bien, now);
    st = review(st, 'paso:tf-gauss:2', RATINGS.otraVez, later(0.01));
    const soon = planToday(UNITS, st, later(0.011));
    expect(soon.prereq.map((c) => c.id)).not.toContain('paso:tf-gauss:2');
    const after = planToday(UNITS, st, later(0.06));   // ~1,2 h después
    expect([...after.due, ...after.prereq].map((c) => c.id)).toContain('paso:tf-gauss:2');
  });
});
