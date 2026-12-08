/** Mapa bibliográfico: qué libro respalda cada tema, con qué grado de verificación y qué falta en la biblioteca. */
import { useState } from 'react';
import { CONCEPTS } from '../curriculum';
import { BOOKS } from '../curriculum/books';
import { BLOCKS, type Block, type BookId, type Ref } from '../curriculum/types';
import { Md } from '../ui/kit';
import { RefList, VerifBadge } from '../learn/LearnKit';

const ORDER: BookId[] = ['apostol_am', 'apostol_calc', 'spivak', 'marsden', 'rosenlicht', 'stein', 'korner', 'osgood', 'churchill', 'schiff', 'strauss', 'oppenheim', 'brigham', 'lay', 'boyce', 'kreyszig_ing', 'ogata'];
const SHORT: Record<BookId, string> = { apostol_am: 'Apostol AM', apostol_calc: 'Apostol Calc', spivak: 'Spivak', marsden: 'Marsden–H.', rosenlicht: 'Rosenlicht', stein: 'Stein–Sh.', korner: 'Körner', osgood: 'Osgood', churchill: 'Brown–Ch.', schiff: 'Schiff', strauss: 'Strauss', oppenheim: 'Oppenheim', brigham: 'Brigham', lay: 'Lay', boyce: 'Boyce–DiP.', kreyszig_ing: 'Kreyszig', ogata: 'Ogata' };

export default function Biblioteca() {
  const [cell, setCell] = useState<{ c: string; refs: Ref[] } | null>(null);
  const used = ORDER.filter((b) => CONCEPTS.some((c) => c.refs.some((r) => r.book === b)));
  const gaps = CONCEPTS.filter((c) => c.refs.every((r) => r.book === 'externa' || r.role !== 'principal') && c.refs.some((r) => r.book === 'externa'));
  return (
    <div className="lab-page biblio">
      <header className="labhead">
        <div className="kicker">Bibliografía</div>
        <h1>Mapa bibliográfico y nivel de verificación</h1>
        <p className="sub">Qué libro de tu biblioteca respalda cada tema, en qué capítulo y hasta dónde se pudo comprobar. Lo que la biblioteca no cubre aparece como ampliación externa, sin verificar.</p>
      </header>
      <h2>Los libros y el acceso que hubo a cada uno</h2>
      <div className="tablewrap"><table className="metrics books"><thead><tr><th>Libro</th><th>Nivel</th><th>Acceso</th><th>Qué se puede afirmar con él</th></tr></thead>
        <tbody>{ORDER.map((b) => { const k = BOOKS[b]; return <tr key={b}><td><Md as="span">{`**${k.author}**, *${k.title}*${k.edition ? `, ${k.edition}` : ''}${k.publisher ? `. ${k.publisher}` : ''}.`}</Md></td><td>{k.level}</td><td>{k.access === 'texto' ? 'texto completo' : k.access === 'ocr' ? 'escaneado (OCR)' : k.access === 'parcial' ? 'copia parcial' : 'escaneado'}</td><td className="note">{k.accessNote}</td></tr>; })}</tbody></table></div>
      <h2>Tema × libro</h2>
      <p className="note">Cada celda indica el papel del libro en ese tema (P principal, C complementaria) con el color de su verificación. Pulsa una celda para ver capítulo, sección y diferencias.</p>
      <div className="legend-v"><VerifBadge v="texto" /> <VerifBadge v="indice" /> <VerifBadge v="encabezados" /> <VerifBadge v="externa" /></div>
      <div className="tablewrap"><table className="matrix"><thead><tr><th>Tema</th>{used.map((b) => <th key={b} title={BOOKS[b].title}><span>{SHORT[b]}</span></th>)}<th><span>Externa</span></th></tr></thead>
        <tbody>{(Object.keys(BLOCKS) as Block[]).map((bl) => [
          <tr key={'h' + bl} className="blockrow"><th colSpan={used.length + 2}>{bl}. {BLOCKS[bl]}</th></tr>,
          ...CONCEPTS.filter((c) => c.block === bl).map((c) => (
            <tr key={c.id}><th><a href={c.status === 'completo' ? `#/u/${c.id}` : `#/ruta?c=${c.id}`}>{c.title}</a></th>
              {[...used, 'externa' as const].map((b) => { const rs = c.refs.filter((r) => r.book === b); if (!rs.length) return <td key={b} />; const r = rs[0];
                return <td key={b}><button className={'cellref v-' + r.verified} onClick={() => setCell({ c: c.title, refs: rs })} title={rs.map((x) => x.where).join('; ')}>{r.role === 'principal' ? 'P' : r.role === 'complementaria' ? 'C' : 'A'}</button></td>; })}
            </tr>)),
        ])}</tbody></table></div>
      {cell && <div className="block cellpanel"><h3>{cell.c}</h3><RefList refs={cell.refs} /><button className="link" onClick={() => setCell(null)}>Cerrar</button></div>}
      <h2>Lo que la biblioteca no cubre</h2>
      <p>Estos temas no tienen ningún libro de la biblioteca como fuente principal. Se desarrollarán como <b>ampliación</b> y se marcarán así; las referencias externas sugeridas no se pudieron verificar contra el texto.</p>
      <ul>{gaps.map((c) => <li key={c.id}><b>{c.title}</b>: {c.refs.filter((r) => r.book === 'externa').map((r) => r.citation).join('; ')}</li>)}</ul>
      <h2>Método de verificación</h2>
      <Md>{'Las referencias «en el texto» se comprobaron buscando el enunciado en el PDF (capa de texto) y leyendo el número de página impreso del encabezado. Las «del índice» se leyeron en la tabla de contenido (texto u OCR). Spivak no tiene índice legible en la copia: sus capítulos se identificaron por OCR de los encabezados de página, y sus rangos de páginas son aproximados. La copia de Körner sólo tiene 61 páginas. Nunca se atribuye a un libro una demostración que no se haya visto en él: cuando el laboratorio redacta su propia prueba, el resultado se marca «elaboración del laboratorio».'}</Md>
    </div>
  );
}
