/**
 * Estudio: búsqueda en definiciones y resultados, marcadores, notas, historial de unidades,
 * registro de errores, progreso por unidad y exportación/importación de todo ello.
 */
import { useEffect, useMemo, useState } from 'react';
import { UNITS, ITEMS } from '../curriculum';
import { unitMastery, type Attempt } from '../curriculum/check';
import { allAttempts, importAttempts } from '../storage/progress';
import { download } from '../storage/notebook';
import { errorLog, exportStudy, getHistory, getMarks, getNotes, importStudy, search, setNote, toggleMark, kv } from '../storage/study';
import { Block, LabHeader, Md } from '../ui/kit';
import { useProgressTick } from '../learn/LearnKit';

const unitTitle = (id: string) => UNITS.find((u) => u.id === id)?.title ?? id;
const link = (unit: string, id?: string) => `#/u/${unit}${id ? '?ver=' + id : ''}`;
const when = (t: number) => new Date(t).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
const EX = new Map(UNITS.flatMap((u) => u.exercises.map((e) => [u.id + '|' + e.id, e.prompt] as const)));
const isRebuild = (a: Attempt) => a.exerciseId.startsWith('reconstruccion:');
const itemName = (id: string) => ((ITEMS.get(id)?.item as any)?.name as string | undefined) ?? id;
/** Nombre legible del ejercicio o de la prueba reconstruida en el registro de errores. */
const attemptLabel = (a: Attempt) => (isRebuild(a) ? `reconstrucción de la prueba: ${itemName(a.exerciseId.slice('reconstruccion:'.length))}` : a.exerciseId);

export default function Estudio() {
  const tick = useProgressTick();
  const [att, setAtt] = useState<Attempt[]>([]);
  const [q, setQ] = useState('');
  const [, refresh] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => { allAttempts().then(setAtt); }, [tick]);
  const index = useMemo(() => [...ITEMS.entries()].map(([id, v]) => ({ id, name: (v.item as any).name as string, text: ((v.item as any).statement ?? '') as string, unit: v.unit.id, type: v.type })), []);
  const hits = useMemo(() => search(index, q), [q, index]);
  const marks = getMarks(kv()), notes = getNotes(kv()), hist = getHistory(kv());
  const errs = errorLog(att).slice(0, 40);
  // Los intentos de reconstrucción de pruebas no son ejercicios: se cuentan aparte (no entran en el puntaje de la unidad).
  const prog = UNITS.map((u) => {
    const a = att.filter((x) => x.unitId === u.id), ex = a.filter((x) => !isRebuild(x)), rb = a.filter(isRebuild);
    return { u, n: ex.length, rbOk: new Set(rb.filter((x) => x.correct).map((x) => x.exerciseId)).size, rbN: rb.length, m: unitMastery(u.exercises.map((e) => ({ id: e.id, skill: e.skill, difficulty: e.difficulty })), ex) };
  }).filter((x) => x.n || x.rbN);

  const doImport = async (f: File) => {
    try { const extra = importStudy(kv(), JSON.parse(await f.text()), att); await importAttempts(extra); setMsg(`Importado: ${extra.length} intentos nuevos; notas, marcadores e historial fusionados.`); refresh((k) => k + 1); }
    catch (e) { setMsg('No se pudo importar: ' + (e as Error).message); }
  };
  return (
    <div className="lab-page">
      <LabHeader kicker="Estudio" title="Buscar, marcar, anotar y repasar"
        problem="Todo lo que guardas aquí vive en este navegador: notas y marcadores de resultados, las unidades que visitaste y tus intentos de ejercicios."
        objective="Encontrar rápido una definición o un teorema, volver a lo que marcaste, repasar los errores y llevarte tus datos a otro dispositivo con la exportación." />
      <Block title="Buscar en definiciones y resultados">
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="por ejemplo: convergencia dominada, Parseval, CFL" aria-label="buscar" />
        {q && <p className="note">{hits.length ? `${hits.length} resultados${hits.length === 30 ? ' (se muestran los 30 primeros)' : ''}.` : 'Sin resultados: prueba con otras palabras o sin tildes.'}</p>}
        <ul>{hits.map((h) => <li key={h.id}><a href={link(h.unit, h.id)}>{h.name}</a> <span className="note">· {h.type} · {unitTitle(h.unit)}</span></li>)}</ul>
      </Block>
      <Block title={`Marcadores (${marks.length})`}>
        {marks.length ? <ul>{marks.map((id) => { const it = ITEMS.get(id); return it ? <li key={id}><a href={link(it.unit.id, id)}>{(it.item as any).name}</a> <span className="note">· {unitTitle(it.unit.id)}</span> <button className="link" onClick={() => { toggleMark(kv(), id); refresh((k) => k + 1); }}>quitar</button></li> : null; })}</ul>
          : <p className="note">Marca un resultado con «☆ Marcar» en su tarjeta.</p>}
      </Block>
      <Block title={`Notas (${Object.keys(notes).length})`}>
        {Object.keys(notes).length ? <ul>{Object.entries(notes).sort((a, b) => b[1].at - a[1].at).map(([id, n]) => { const it = ITEMS.get(id); return <li key={id}>{it ? <a href={link(it.unit.id, id)}>{(it.item as any).name}</a> : id} <span className="note">· {when(n.at)}</span><Md as="div">{n.text}</Md><button className="link" onClick={() => { if (confirm('¿Borrar esta nota?')) { setNote(kv(), id, ''); refresh((k) => k + 1); } }}>borrar</button></li>; })}</ul>
          : <p className="note">Escribe una nota personal desde la tarjeta de cualquier resultado.</p>}
      </Block>
      <Block title="Unidades visitadas recientemente">
        {hist.length ? <ol>{hist.slice(0, 15).map((h) => <li key={h.unit + h.at}><a href={link(h.unit)}>{unitTitle(h.unit)}</a> <span className="note">· {when(h.at)}</span></li>)}</ol> : <p className="note">Todavía no hay visitas registradas.</p>}
      </Block>
      <Block title={`Registro de errores (${errorLog(att).length})`}>
        {errs.length ? <table className="metrics"><thead><tr><th>Cuándo</th><th>Unidad</th><th>Ejercicio</th><th>Qué se te dijo</th><th>¿Corregido?</th></tr></thead><tbody>
          {errs.map((e, i) => <tr key={i}><td>{when(e.at)}</td><td><a href={link(e.unitId)}>{unitTitle(e.unitId)}</a></td><td title={EX.get(e.unitId + '|' + e.exerciseId) ?? ''}>{attemptLabel(e)}</td><td>{e.feedback ? <Md as="span">{e.feedback}</Md> : isRebuild(e) ? <span className="note">orden o justificaciones incorrectos; repásala en modo «Lectura»</span> : <span className="note">(sin registro: intento anterior a esta función o de un examen)</span>}</td><td>{e.fixedLater ? 'sí, después' : 'no'}</td></tr>)}</tbody></table>
          : <p className="note">Sin errores registrados.</p>}
      </Block>
      <Block title="Progreso por unidad">
        {prog.length ? <table className="metrics"><thead><tr><th>Unidad</th><th>Intentos de ejercicios</th><th>Puntaje de ejercicios</th><th>Pruebas reconstruidas</th><th>Estado</th></tr></thead><tbody>
          {prog.map(({ u, n, m, rbOk, rbN }) => <tr key={u.id}><td><a href={link(u.id)}>{u.title}</a></td><td>{n}</td><td>{n ? `${Math.round(100 * m.score)} %` : '—'}</td><td>{rbN ? `${rbOk} (${rbN} ${rbN === 1 ? 'intento' : 'intentos'})` : '—'}</td><td>{m.mastered ? 'dominada' : n ? m.reasons[0] : 'sin ejercicios resueltos'}</td></tr>)}</tbody></table>
          : <p className="note">Sin intentos todavía.</p>}
      </Block>
      <Block title="Exportar e importar">
        <p className="note">La exportación incluye intentos, notas, marcadores e historial en un archivo JSON. La importación los fusiona con los de este navegador sin duplicar intentos.</p>
        <div className="actions">
          <button onClick={() => download('estudio-fourier-laplace.json', JSON.stringify(exportStudy(kv(), att), null, 1), 'application/json')}>Exportar mis datos de estudio</button>
          <label className="btn">Importar… <input type="file" accept="application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); }} /></label>
        </div>
        {msg && <p className="note" role="status">{msg}</p>}
      </Block>
    </div>
  );
}
