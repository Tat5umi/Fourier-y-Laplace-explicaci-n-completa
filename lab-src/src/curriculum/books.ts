/** Libros que el currículo puede citar, tomados del catálogo único (`catalog.ts`). No se escriben datos aquí. */
import { CATALOG, authorLine, editionLine } from './catalog';
import type { Book, BookId } from './types';

export { EXTERNAL } from './catalog';

/** Orden de las columnas y de la lista en «Bibliografía». */
export const BOOK_IDS: BookId[] = ['apostol_am', 'apostol_calc', 'spivak', 'marsden', 'rosenlicht', 'stein', 'korner', 'osgood', 'churchill', 'schiff', 'strauss', 'oppenheim', 'brigham', 'lay', 'boyce', 'kreyszig_ing', 'ogata'];

function toBook(id: BookId): Book {
  const w = CATALOG[id];
  if (!w.level || w.access === 'sin acceso') throw new Error(`${id}: un libro citable necesita nivel y acceso al texto`);
  return { id, author: authorLine(w), title: w.title, edition: w.edition, publisher: w.publisher, year: w.year, line: editionLine(w), abbr: w.abbr, level: w.level, access: w.access, accessNote: w.accessNote };
}
export const BOOKS = Object.fromEntries(BOOK_IDS.map((id) => [id, toBook(id)])) as Record<BookId, Book>;
