/** Las salidas publicadas de la bibliografía coinciden con el catálogo único. Si falla: `npm run bibliografia` y reexportar. */
import { describe, expect, it } from 'vitest';
import { CONCEPTS, UNITS } from '../src/curriculum';
import { BOOKS, BOOK_IDS } from '../src/curriculum/books';
import { CATALOG, EXTERNAL, EXTERNAL_RECORDS, WORKS, editionLine, externalRecord, externalUrl } from '../src/curriculum/catalog';
import { lugar, refWhere, type Ref } from '../src/curriculum/types';
import { FICHAS } from '../tools/bibliografia/fichas';
import { bib, paginaBibliografia, readme } from '../tools/bibliografia/render';
import html from '../../bibliografia.html?raw';
import md from '../../README.md?raw';
import bibFile from '../../bibliografia.bib?raw';
import curriculo from '../../tools/obsidian/curriculo.json';

/** Todas las referencias del currículo: también cuelgan de definiciones, experimentos y ejercicios. */
const todasLasCitas = () => {
  const citas: { de: string; r: Ref }[] = [], vistos = new Set<object>();
  const andar = (x: unknown, de: string) => {
    if (!x || typeof x !== 'object' || vistos.has(x)) return;
    vistos.add(x);
    const o = x as Record<string, unknown>;
    if (o.book && o.covers) citas.push({ de, r: o as unknown as Ref });
    for (const v of Object.values(o)) andar(v, typeof o.id === 'string' ? o.id : de);
  };
  andar(CONCEPTS, 'concepto'); andar(UNITS, 'unidad');
  return citas;
};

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
    expect(curriculo.externalRecords).toEqual(EXTERNAL_RECORDS);
  });
  it('un DOI externo tiene registro, fecha y forma válida, no se repite, y el .bib separa ficha de contenido', () => {
    const regs = Object.entries(EXTERNAL_RECORDS);
    expect(regs.length).toBeGreaterThanOrEqual(25);
    for (const [k, r] of regs) {
      expect(EXTERNAL, k).toHaveProperty(k);
      expect(r.registro && r.fecha, k).toBeTruthy();
      expect(r.doi || r.url, k).toBeTruthy();
      if (r.doi) expect(r.doi, k).toMatch(/^10\.\d{4,}\/\S+$/);
      expect(externalUrl(r), k).toMatch(/^https:\/\//);
    }
    const dois = regs.map(([, r]) => r.doi).filter(Boolean);
    expect(new Set(dois).size).toBe(dois.length);
    expect(externalRecord(EXTERNAL.welch)?.doi).toBe(EXTERNAL_RECORDS.welch!.doi);
    expect(externalRecord(EXTERNAL.kolmogorov)).toBeUndefined();
    expect(bib().match(/contenido no leído/g)).toHaveLength(regs.length);
    expect(bib().match(/ficha y contenido sin comprobar/g)).toHaveLength(Object.keys(EXTERNAL).length - regs.length);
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

  it('ninguna cita «texto» va sin página ni fuera de las páginas leídas', () => {
    const rangos = (p: string) => [...p.matchAll(/(\d+)(?:–(\d+))?/g)].map((m) => [+m[1], +(m[2] ?? m[1])]);
    const dentro = (p: string, leidas: string) => rangos(p).every(([a, b]) => rangos(leidas).some(([x, y]) => x <= a && b <= y));
    expect([dentro('656, 663', '652–663'), dentro('388–428', '383–388'), dentro('272–273; prueba en 299–301', '272–273, 299–301')]).toEqual([true, false, true]);
    const citas = todasLasCitas().filter(({ r }) => r.verified === 'texto');
    expect(citas.length).toBeGreaterThan(300);
    const malas = citas.filter(({ r }) => {
      if (r.book === 'externa' || !r.page || !rangos(r.page).length) return true;
      const w = CATALOG[r.book];
      return w.access !== 'texto' && !(w.readPages && dentro(r.page, w.readPages));
    }).map(({ de, r }) => `${de}: ${r.book} ${refWhere(r)} p. ${r.page ?? '—'}`);
    expect(malas).toEqual([]);
  });

  it('cada cita separa la sección del resultado citado', () => {
    expect([lugar('§9.6'), lugar(['§9.6', 'teorema 9.5']), lugar(['', 'teorema 4.2'])])
      .toEqual([{ section: '§9.6' }, { section: '§9.6', result: 'teorema 9.5' }, { result: 'teorema 4.2' }]);
    const RESULTADO = /\b(teoremas?|lemas?|corolarios?|proposici[oó]n(es)?|definici[oó]n(es)?|axiomas?|ejemplos?|ejercicios?|problemas?|ecuaci[oó]n(es)?|f[oó]rmulas?|tabla) \(?[\dIVX]/i;
    const malas = todasLasCitas().filter(({ r }) =>
      (!r.section && !r.result) || r.section === '' || r.result === '' || 'where' in r
      || RESULTADO.test(r.section ?? '') || /^(caps?\.|§)/.test(r.result ?? ''))
      .map(({ de, r }) => `${de}: ${r.book} [${r.section}] [${r.result}]`);
    expect(malas).toEqual([]);
  });
});
