/**
 * Modo examen: preguntas con parámetros aleatorios (reproducibles con la semilla), pistas graduales
 * que reducen el crédito, entrega única y corrección con retroalimentación por pregunta y por unidad.
 */
import { useEffect, useMemo, useState } from 'react';
import { UNITS } from '../curriculum';
import { BLOCKS } from '../curriculum/types';
import { TEMPLATES, buildExam, buildCumulative, examCredit, type ExamItem } from '../curriculum/exam';
import { checkNumber, type Verdict } from '../curriculum/check';
import { saveAttempt, allAttempts } from '../storage/progress';
import { Block, LabHeader, Md, useHashState } from '../ui/kit';

const DEF = { seed: 0, units: '', count: 8, minutes: 0, upTo: 'VI' };
const BLOCK_IDS = Object.keys(BLOCKS);
const blockOf = (u: string) => UNITS.find((x) => x.id === u)?.block as string | undefined;
const unitTitle = (id: string) => UNITS.find((u) => u.id === id)?.title ?? id;
const examUnits = [...new Set(TEMPLATES.map((t) => t.unit))];
const byBlock = Object.entries(BLOCKS).map(([b, name]) => ({ b, name, units: UNITS.filter((u) => u.block === b && examUnits.includes(u.id)).map((u) => u.id) })).filter((x) => x.units.length);

type Phase = 'config' | 'run' | 'done';

export default function Examen() {
  const [st, set] = useHashState(DEF);
  const chosen = st.units ? st.units.split(',').filter(Boolean) : examUnits;
  const [phase, setPhase] = useState<Phase>('config');
  const [items, setItems] = useState<ExamItem[]>([]);
  const [ans, setAns] = useState<string[]>([]);
  const [hints, setHints] = useState<number[]>([]);
  const [results, setResults] = useState<(Verdict & { credit: number })[]>([]);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [history, setHistory] = useState<{ at: number; n: number; score: number }[]>([]);

  useEffect(() => { allAttempts().then((a) => { const ex = a.filter((x) => x.exerciseId.startsWith('examen:')); const groups = new Map<number, number[]>(); ex.forEach((x) => { const k = Math.round(x.at / 60000); groups.set(k, [...(groups.get(k) ?? []), x.self ?? 0]); }); setHistory([...groups.entries()].map(([k, v]) => ({ at: k * 60000, n: v.length, score: v.reduce((s, c) => s + c, 0) / v.length })).sort((a, b) => b.at - a.at).slice(0, 5)); }); }, [phase]);
  useEffect(() => { if (phase !== 'run' || !deadline) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [phase, deadline]);
  useEffect(() => { if (phase === 'run' && deadline && now >= deadline) submit(); }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (cumulative = false) => {
    const seed = st.seed || Math.floor(Math.random() * 1e6) + 1;
    if (!st.seed) set({ seed });
    const ex = cumulative ? buildCumulative(seed, st.upTo, BLOCK_IDS, blockOf) : buildExam(seed, chosen, st.count);
    setItems(ex); setAns(ex.map(() => '')); setHints(ex.map(() => 0)); setResults([]);
    setDeadline(st.minutes ? Date.now() + st.minutes * 60000 : null); setNow(Date.now()); setPhase('run'); window.scrollTo(0, 0);
  };
  const submit = () => {
    const res = items.map((q, i) => { const v = checkNumber({ type: 'numero', value: q.answer, tol: q.tol, misconceptions: q.misconceptions }, ans[i] || ''); return { ...v, credit: examCredit(v.correct, hints[i]) }; });
    setResults(res); setPhase('done'); window.scrollTo(0, 0);
    items.forEach((q, i) => saveAttempt({ exerciseId: 'examen:' + q.templateId, unitId: q.unit, correct: res[i].correct, hints: hints[i], sawSolution: false, self: res[i].credit }));
  };
  const total = results.length ? results.reduce((s, r) => s + r.credit, 0) / results.length : 0;
  const perUnit = useMemo(() => { const m = new Map<string, { n: number; c: number }>(); items.forEach((q, i) => { const r = results[i]; if (!r) return; const o = m.get(q.unit) ?? { n: 0, c: 0 }; o.n++; o.c += r.credit; m.set(q.unit, o); }); return [...m.entries()]; }, [items, results]);
  const toggle = (u: string) => { const s = new Set(chosen); if (s.has(u)) s.delete(u); else s.add(u); set({ units: [...s].join(',') }); };
  const left = deadline ? Math.max(0, Math.round((deadline - now) / 1000)) : null;

  return (
    <div className="lab-page">
      <LabHeader kicker="Modo examen" title="Problemas con parámetros aleatorios"
        problem="Cada examen genera problemas nuevos a partir de plantillas: los mismos conceptos con otros números. La semilla hace que el examen sea reproducible (se puede compartir el enlace)."
        objective="Resolver sin ayuda; cada pista (conceptual, de método, casi la cuenta) reduce el crédito al 85 %, 60 % y 40 %. Se entrega una sola vez y se corrige con retroalimentación sobre los errores típicos." />
      {phase === 'config' && <>
        <Block title="Unidades incluidas">
          <p className="note">{chosen.length} de {examUnits.length} unidades con plantillas ({TEMPLATES.length} plantillas en total). <button className="link" onClick={() => set({ units: '' })}>Todas</button> · <button className="link" onClick={() => set({ units: '__ninguna__' })}>Ninguna</button></p>
          {byBlock.map((g) => (
            <fieldset key={g.b} className="exam-block"><legend>Bloque {g.b} · {g.name}</legend>
              {g.units.map((u) => <label key={u} className="exam-unit"><input type="checkbox" checked={chosen.includes(u)} onChange={() => toggle(u)} /> {unitTitle(u)} <span className="note">({TEMPLATES.filter((t) => t.unit === u).length})</span></label>)}
            </fieldset>))}
        </Block>
        <Block title="Configuración">
          <div className="row3">
            <label className="select">Preguntas<select value={st.count} onChange={(e) => set({ count: Number(e.target.value) })}>{[5, 8, 10, 15, 20].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
            <label className="select">Tiempo<select value={st.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })}><option value={0}>sin límite</option>{[15, 30, 60, 90].map((v) => <option key={v} value={v}>{v} min</option>)}</select></label>
            <label className="select">Semilla<input type="number" value={st.seed || ''} placeholder="aleatoria" onChange={(e) => set({ seed: Number(e.target.value) || 0 })} /></label>
          </div>
          <div className="actions"><button className="primary" disabled={!chosen.filter((u) => examUnits.includes(u)).length} onClick={() => start(false)}>Empezar examen</button>{st.seed ? <button onClick={() => set({ seed: 0 })}>Semilla aleatoria</button> : null}</div>
        </Block>
        <Block title="Evaluación acumulativa">
          <p className="note">Una pregunta de cada bloque hasta el elegido, más las preguntas transversales que combinan unidades de bloques distintos (por ejemplo, Parseval para sumar una serie, o la aproximación de Gaver con su núcleo positivo). Sirve para comprobar que lo aprendido antes sigue disponible.</p>
          <div className="row3"><label className="select">Hasta el bloque<select value={st.upTo} onChange={(e) => set({ upTo: e.target.value })}>{BLOCK_IDS.map((b) => <option key={b} value={b}>{b} · {(BLOCKS as any)[b]}</option>)}</select></label></div>
          <div className="actions"><button className="primary" onClick={() => start(true)}>Empezar evaluación acumulativa</button></div>
        </Block>
        {history.length > 0 && <Block title="Exámenes recientes"><ul>{history.map((h) => <li key={h.at}>{new Date(h.at).toLocaleString('es-CO')}: {h.n} preguntas, {Math.round(100 * h.score)} %</li>)}</ul></Block>}
      </>}
      {phase === 'run' && <>
        <div className="exam-bar" role="status"><span>Semilla {st.seed} · {items.length} preguntas</span>{left !== null && <span className={left < 60 ? 'bad' : ''}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}<button className="primary" onClick={() => { if (confirm('¿Entregar el examen? No podrás cambiar las respuestas.')) submit(); }}>Entregar</button></div>
        {items.map((q, i) => (
          <article key={i} className="excard">
            <header><span className="skill">{i + 1}. {q.title}</span><span className="diff" aria-label={`dificultad ${q.difficulty} de 3`}>{'●'.repeat(q.difficulty)}{'○'.repeat(3 - q.difficulty)}</span><span className="note">{q.cross ? 'transversal: ' + q.cross.map(unitTitle).join(' + ') : unitTitle(q.unit)}</span></header>
            <Md as="div">{q.prompt}</Md>
            <div className="answer"><input value={ans[i]} onChange={(e) => { const a = [...ans]; a[i] = e.target.value; setAns(a); }} placeholder="tu respuesta (p. ej. 3/2, sqrt(2), pi/4)" aria-label={`respuesta ${i + 1}`} /></div>
            <div className="actions">{hints[i] < 3 && <button onClick={() => { const h = [...hints]; h[i]++; setHints(h); }}>Pista {hints[i] + 1} de 3 (crédito máximo {Math.round(100 * examCredit(true, hints[i] + 1))} %)</button>}</div>
            {q.hints.slice(0, hints[i]).map((h, k) => <div key={k} className={k === 0 ? 'hint-c' : 'hint-t'}><b>Pista {k + 1}.</b> <Md as="span">{h}</Md></div>)}
          </article>))}
        <div className="actions"><button className="primary" onClick={() => { if (confirm('¿Entregar el examen?')) submit(); }}>Entregar</button></div>
      </>}
      {phase === 'done' && <>
        <Block title={`Resultado: ${Math.round(100 * total)} %`}>
          <table className="metrics"><thead><tr><th>Unidad</th><th>Preguntas</th><th>Crédito</th></tr></thead><tbody>
            {perUnit.map(([u, o]) => <tr key={u}><td><a href={`#/u/${u}`}>{unitTitle(u)}</a></td><td>{o.n}</td><td>{Math.round((100 * o.c) / o.n)} %</td></tr>)}
          </tbody></table>
          <p className="note">Los resultados se guardan en tu historial, pero no cuentan para el dominio de las unidades: el dominio se acredita con los ejercicios de cada unidad.</p>
          <div className="actions"><button className="primary" onClick={() => { set({ seed: 0 }); setPhase('config'); }}>Otro examen</button>
            {perUnit.some(([, o]) => o.c / o.n < 0.8) && <button onClick={() => { set({ seed: 0, units: perUnit.filter(([, o]) => o.c / o.n < 0.8).map(([u]) => u).join(',') }); setPhase('config'); }}>Repasar las unidades con menos de 80 %</button>}</div>
        </Block>
        {items.map((q, i) => (
          <article key={i} className="excard">
            <header><span className="skill">{i + 1}. {q.title}</span><span className={'credit'}>{Math.round(100 * results[i].credit)} %</span><span className="note">{hints[i]} pista{hints[i] === 1 ? '' : 's'}</span></header>
            <Md as="div">{q.prompt}</Md>
            <div className={'verdict ' + (results[i].correct ? 'ok' : 'bad')}><b>Tu respuesta:</b> {ans[i] || '(vacía)'} — {results[i].feedback.map((f, k) => <Md key={k} as="span">{f}</Md>)}</div>
            <div className="model"><b>Solución</b>{q.solution.map((s, k) => <Md key={k} as="p">{s}</Md>)}</div>
          </article>))}
      </>}
    </div>
  );
}
