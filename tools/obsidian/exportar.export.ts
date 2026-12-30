/**
 * Exporta del currículo lo que necesita la bóveda de Obsidian (unidades, grafo de prerrequisitos,
 * resultados con su estado de prueba, referencias, libros, fuentes externas, capa formal) a
 * tools/obsidian/curriculo.json. Se ejecuta desde lab-src:
 *   npx vitest run -c ../tools/obsidian/vitest.export.config.ts
 */
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { UNITS, CONCEPTS } from '../../lab-src/src/curriculum';
import { BOOKS, EXTERNAL } from '../../lab-src/src/curriculum/books';
import { CATALOG, EXTERNAL_RECORDS } from '../../lab-src/src/curriculum/catalog';
import { BLOCKS } from '../../lab-src/src/curriculum/types';
import { proofAudit, chainGaps } from '../../lab-src/src/curriculum/proofAudit';
import { CONVENTION_LABEL, SERIES_UNITS } from '../../lab-src/src/curriculum/convention';
import { FORMAL } from '../../lab-src/src/curriculum/formal';

it('exporta', () => {
  const units = UNITS.map((u) => ({
    id: u.id, concept: u.concept, title: u.title, block: u.block,
    prereqs: u.prereqs.map((p) => p.id),
    definitions: u.definitions.map((d) => ({ id: d.id, name: d.name, convention: d.convention ?? null })),
    theorems: u.theorems.map((t) => ({ id: t.id, kind: t.kind, name: t.name, convention: t.convention ?? null, status: proofAudit(t).status, chain: chainGaps(t.id).length === 0, formal: FORMAL[t.id]?.status ?? null,
      refs: (t.refs ?? []).map((r) => ({ book: r.book, section: r.section ?? null, result: r.result ?? null, page: r.page ?? null, verified: r.verified, support: r.support ?? null, citation: (r as any).citation ?? null })) })),
    openProblems: (u.openProblems ?? []).map((o) => ({ id: o.id, title: o.title, statement: o.statement, known: o.known, status: o.status, refs: o.refs.map((r) => ({ book: r.book, section: r.section ?? null, result: r.result ?? null, page: r.page ?? null, verified: r.verified, support: r.support ?? null, citation: r.citation ?? null })) })),
    refs: ((u as any).refs ?? []).map((r: any) => ({ book: r.book, section: r.section ?? null, result: r.result ?? null, page: r.page ?? null, verified: r.verified, support: r.support ?? null, citation: r.citation ?? null, covers: r.covers })),
  }));
  const concepts = CONCEPTS.map((c) => ({ id: c.id, title: c.title, block: c.block, summary: c.summary, prereqs: c.prereqs, status: c.status, labs: c.labs ?? [],
    refs: c.refs.map((r: any) => ({ book: r.book, section: r.section ?? null, result: r.result ?? null, page: r.page ?? null, verified: r.verified, support: r.support ?? null, citation: r.citation ?? null, covers: r.covers })) }));
  writeFileSync('../tools/obsidian/curriculo.json', JSON.stringify({ blocks: BLOCKS, conventions: CONVENTION_LABEL, seriesUnits: SERIES_UNITS, units, concepts, books: BOOKS, catalog: CATALOG, external: EXTERNAL, externalRecords: EXTERNAL_RECORDS }, null, 1));
});
