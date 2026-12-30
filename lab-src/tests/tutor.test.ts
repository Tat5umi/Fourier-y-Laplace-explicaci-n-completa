import { describe, it, expect } from 'vitest';
import { UNITS, ITEMS } from '../src/curriculum';
import { ladderFor, distractorPool, summarize, type HintEvent } from '../src/curriculum/tutor';
import type { Theorem } from '../src/curriculum/types';

const proofs: { t: Theorem; key: string; p: NonNullable<Theorem['proof']> }[] = [];
for (const u of UNITS) for (const t of u.theorems) {
  if (t.proof) proofs.push({ t, key: '-1', p: t.proof });
  t.alternatives?.forEach((a, i) => { if (a.proof.steps.length) proofs.push({ t, key: String(i), p: a.proof }); });
}

describe('tutor de nivel 0: escalera de pistas', () => {
  it('en todos los pasos de todas las pruebas: la opción correcta está entre los `uses` y los distractores no', () => {
    let steps = 0, withChoice = 0;
    for (const { t, key, p } of proofs) p.steps.forEach((s, i) => {
      steps++;
      const L = ladderFor(t.id, p, i, key);
      expect(L.kind.length).toBeGreaterThan(20);
      if (!L.choice) return;
      withChoice++;
      const ids = L.choice.options.map((o) => o.id);
      expect(new Set(ids).size).toBe(3);
      expect(s.uses).toContain(ids[L.choice.correct]);
      ids.forEach((id, k) => { if (k !== L.choice!.correct) { expect(s.uses).not.toContain(id); expect(id).not.toBe(t.id); expect(ITEMS.has(id)).toBe(true); } });
    });
    expect(steps).toBeGreaterThan(1000);
    expect(withChoice).toBeGreaterThan(300);
  });
  it('todo paso que cita resultados tiene la pista 2 y la pista 3 con las hipótesis del resultado', () => {
    for (const { t, key, p } of proofs) p.steps.forEach((s, i) => {
      const L = ladderFor(t.id, p, i, key);
      const cited = (s.uses ?? []).filter((x) => ITEMS.has(x));
      expect(L.review.map((r) => r.id)).toEqual(cited);
      if (cited.length) expect(L.choice, `${t.id} paso ${i}`).not.toBeNull();
      for (const r of L.review) expect(r.lines.length).toBeGreaterThan(0);
    });
  });
  it('es determinista y los distractores salen primero de la misma prueba', () => {
    const t = ITEMS.get('tf-inversion')!.item as Theorem;
    const i = t.proof!.steps.findIndex((s) => s.uses?.length);
    expect(JSON.stringify(ladderFor(t.id, t.proof!, i))).toBe(JSON.stringify(ladderFor(t.id, t.proof!, i)));
    const other = new Set(t.proof!.steps.flatMap((s, j) => (j === i ? [] : s.uses ?? [])).filter((x) => !t.proof!.steps[i].uses!.includes(x)));
    const pool = distractorPool(t.id, t.proof!, i);
    expect(pool.slice(0, other.size).every((x) => other.has(x))).toBe(true);
  });
  it('el resumen cuenta el último nivel de cada paso y los aciertos de la pista 2', () => {
    const ev: HintEvent[] = [
      { thm: 'x', step: 0, level: 0, at: 1 }, { thm: 'x', step: 1, level: 2, pickedRight: true, at: 2 },
      { thm: 'x', step: 2, level: 3, pickedRight: false, at: 3 },
    ];
    const s = summarize(ev, 3);
    expect(s.levels).toEqual([1, 0, 1, 1]);
    expect(s.unaided).toBe(1);
    expect(s.picks).toEqual([true, false]);
  });
});
