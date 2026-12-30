/** Textos que se generan desde el catálogo. Funciones puras: las usan el generador y `tests/catalogo.test.ts`. */
import { CATALOG, EXTERNAL, EXTERNAL_RECORDS, WORKS, authorLine, editionLine, punto, type WorkId } from '../../src/curriculum/catalog';
import { FICHAS, type Ficha } from './fichas';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function cabecera(f: Ficha): string {
  if (!f.obras.length) return `<b>${f.titulo}</b>`;
  return f.obras.map((id) => { const w = CATALOG[id]; return `<b>${esc(authorLine(w))}</b> — <i>${esc(w.title)}</i>. ${esc(punto(editionLine(w)))}`; }).join('<br>\n');
}
export function htmlFichas(grupo: Ficha['grupo']): string {
  return '<div class="booklist">\n' + FICHAS.filter((f) => f.grupo === grupo).map((f) =>
    `<div class="book"><div class="spine" style="--b:${f.color}"></div><div>\n${cabecera(f)}${f.nota ? ` <span class="note">${f.nota}</span>` : ''}\n<p>${f.html}</p>\n${f.tags.map((t) => `<span class="tag">${t}</span>`).join(' ')}</div></div>`).join('\n\n') + '\n</div>';
}
export function tablaReadme(): string {
  const obra = (id: WorkId) => { const w = CATALOG[id]; return `${w.short ? w.short + ', ' : ''}*${w.title}*`; };
  const filas = FICHAS.filter((f) => f.obras.length).map((f) => `| ${f.obras.map(obra).join('<br>')} | ${f.obras.map((id) => editionLine(CATALOG[id])).join('<br>')} | ${f.uso} |`);
  return ['| Obra | Edición | Para qué |', '|---|---|---|', ...filas].join('\n');
}
export function bib(): string {
  const e = (s: string) => s.replace(/&/g, '\\&');
  const out = ['% Generado desde lab-src/src/curriculum/catalog.ts (npm run bibliografia). Lo no comprobado se dice en note.'];
  for (const w of WORKS) {
    const nota = [!w.checked && 'datos sin verificar', !w.authors.length && 'autoría sin verificar', !w.year && (w.yearNote ?? 'año sin verificar'), w.reprint && `reimpresión de ${w.reprint}`, w.note].filter(Boolean).join('; ');
    const campos: [string, string | undefined][] = [['author', w.authors.join(' and ')], ['title', w.title], ['edition', w.edition], ['series', w.series], ['publisher', w.publisher], ['year', w.year], ['isbn', w.isbn], ['note', nota]];
    out.push(`@${w.id === 'osgood' ? 'misc' : 'book'}{${w.id},\n${campos.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${e(v!)}}`).join(',\n')}\n}`);
  }
  for (const [k, t] of Object.entries(EXTERNAL)) {
    const r = EXTERNAL_RECORDS[k as keyof typeof EXTERNAL];
    const estado = r ? `Externa: ficha comprobada en ${r.registro}; contenido no leído` : 'Externa: ficha y contenido sin comprobar';
    out.push(`@misc{${k},\n${r?.doi ? `  doi = {${r.doi}},\n` : r?.url ? `  url = {${r.url}},\n` : ''}  note = {${e(t.replace(/\*/g, ''))}. ${estado}}\n}`);
  }
  return out.join('\n\n') + '\n';
}

/** Reemplaza lo que hay entre las marcas CATALOGO:nombre; falla si faltan o se repiten. */
export function insertar(doc: string, nombre: string, cuerpo: string): string {
  const re = new RegExp(`(<!-- CATALOGO:${nombre}:INICIO[^>]*-->\\n)[\\s\\S]*?(<!-- CATALOGO:${nombre}:FIN -->)`, 'g');
  if ((doc.match(re) ?? []).length !== 1) throw new Error(`marcas CATALOGO:${nombre} ausentes o repetidas`);
  return doc.replace(re, (_, a, b) => `${a}${cuerpo}\n${b}`);
}
export const paginaBibliografia = (doc: string) => insertar(insertar(doc, 'nucleo', htmlFichas('nucleo')), 'biblioteca', htmlFichas('biblioteca'));
/** La tabla y cada «N obras» del README. */
export const readme = (doc: string) => insertar(doc, 'tabla', tablaReadme()).replace(/\b\d+ obras\b/g, `${WORKS.length} obras`);
