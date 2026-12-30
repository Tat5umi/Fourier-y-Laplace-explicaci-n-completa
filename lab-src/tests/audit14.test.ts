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
