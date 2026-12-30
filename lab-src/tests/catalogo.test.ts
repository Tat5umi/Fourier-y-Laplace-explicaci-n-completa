/** Las salidas publicadas de la bibliografía coinciden con el catálogo único. Si falla: `npm run bibliografia` y reexportar. */
import { describe, expect, it } from 'vitest';
import { CONCEPTS, UNITS } from '../src/curriculum';
import { BOOKS, BOOK_IDS } from '../src/curriculum/books';
import { CATALOG, EXTERNAL, WORKS, editionLine } from '../src/curriculum/catalog';
import { FICHAS } from '../tools/bibliografia/fichas';
import { bib, paginaBibliografia, readme } from '../tools/bibliografia/render';
import html from '../../bibliografia.html?raw';
import md from '../../README.md?raw';
import bibFile from '../../bibliografia.bib?raw';
import curriculo from '../../tools/obsidian/curriculo.json';

describe('catálogo único de bibliografía', () => {
  it('bibliografia.html, README y bibliografia.bib están al día', () => {
    expect(paginaBibliografia(html)).toBe(html);
    expect(readme(md)).toBe(md);
    expect(bibFile).toBe(bib());
    expect(md).toMatch(/\b\d+ obras\b/);
    expect(md).not.toMatch(/\b\d+ libros\b/);
  });
  it('la exportación para Obsidian lleva el mismo catálogo', () => {
    expect(curriculo.catalog).toEqual(JSON.parse(JSON.stringify(CATALOG)));
    expect(curriculo.external).toEqual(EXTERNAL);
  });
  it('cada obra está en una ficha y sólo en una', () => {
    expect(FICHAS.flatMap((f) => f.obras).sort()).toEqual(WORKS.map((w) => w.id).sort());
    for (const f of FICHAS) if (f.obras.length) expect(f.uso, f.obras[0]).toBeTruthy();
  });
  it('«referencia» son exactamente las obras que cita el currículo', () => {
    const citadas = new Set<string>();
    for (const c of CONCEPTS) for (const r of c.refs) citadas.add(r.book);
    for (const u of UNITS) { for (const r of u.refs ?? []) citadas.add(r.book); for (const t of u.theorems) for (const r of t.refs ?? []) citadas.add(r.book); }
    citadas.delete('externa');
    expect(WORKS.filter((w) => w.kind === 'referencia').map((w) => w.id).sort()).toEqual([...citadas].sort());
    expect(Object.keys(BOOKS)).toEqual(BOOK_IDS);
  });
  it('lo no comprobado se anuncia y un año o ISBN nunca va sin fuente', () => {
    for (const w of WORKS) {
      const l = editionLine(w);
      expect(w.source, w.id).toBeTruthy();
      if (!w.checked) { expect(l, w.id).toContain('sin verificar'); expect(w.isbn, w.id).toBeUndefined(); }
      else if (!w.year) expect(l, w.id).toMatch(/sin (verificar|fecha)/i);
    }
  });
});
