/**
 * Hoy: la sesión diaria. Repasos espaciados (FSRS) de tarjetas generadas del currículo, repaso anticipado
 * de prerrequisitos débiles según el grafo de dependencias, tarjetas nuevas en orden de dependencias y tres
 * problemas intercalados de bloques distintos.
 */
import { useMemo, useState } from 'react';
import { UNITS } from '../curriculum';
import { checkNumber } from '../curriculum/check';
import { autoRating, daySeed, interleaved, planToday, RATINGS, review, type StudyCard } from '../curriculum/today';
import { loadSrs, saveSrs } from '../storage/srs';
import { getHistory, kv } from '../storage/study';
import { Block, LabHeader, Md } from '../ui/kit';

const unitTitle = (id: string) => UNITS.find((u) => u.id === id)?.title ?? id;
const KIND = { hipotesis: 'Hipótesis', paso: 'Justificación', contraejemplo: 'Contraejemplo' } as const;

function CardView({ c, onRate }: { c: StudyCard; onRate: (r: 1 | 2 | 3 | 4) => void }) {
  const [shown, setShown] = useState(false), [pick, setPick] = useState<number | null>(null);
  const auto = !!c.options;
  return (
    <div className="hoy-card" aria-live="polite">
      <p className="note">{KIND[c.kind]} · {unitTitle(c.unit)}</p>
      <Md as="div">{c.front}</Md>
      <p><b>{c.question}</b></p>
      {auto ? <>
        <ol className="hoy-opts">{c.options!.map((o, i) => <li key={i}><button className={pick === null ? '' : i === c.correct ? 'ok' : i === pick ? 'bad' : ''} disabled={pick !== null} onClick={() => setPick(i)}><Md as="span">{o}</Md></button></li>)}</ol>
        {pick !== null && <><p className={'verdict ' + (pick === c.correct ? 'ok' : 'bad')}>{pick === c.correct ? 'Correcto.' : 'No: la justificación correcta está marcada en verde.'}</p>
          <div className="actions"><button className="primary" onClick={() => onRate(autoRating(pick === c.correct))}>Siguiente</button></div></>}
      </> : !shown
        ? <div className="actions"><button className="primary" onClick={() => setShown(true)}>Lo intenté de memoria: mostrar</button></div>
        : <><div className="hoy-back"><Md as="div">{c.back}</Md></div>
            <p className="note">¿Qué tan bien lo recordaste?</p>
            <div className="actions">
              <button onClick={() => onRate(RATINGS.otraVez)}>Otra vez</button><button onClick={() => onRate(RATINGS.dificil)}>Difícil</button>
              <button className="primary" onClick={() => onRate(RATINGS.bien)}>Bien</button><button onClick={() => onRate(RATINGS.facil)}>Fácil</button>
            </div></>}
    </div>
  );
}

export default function Hoy() {
  const [st, setSt] = useState(loadSrs);
  const now = useMemo(() => new Date(), [st]);
  const history = getHistory(kv());
  const suggested = [...new Set(history.map((h) => h.unit))].filter((u) => !st.activeUnits.includes(u)).slice(0, 6);
  const plan = useMemo(() => planToday(UNITS, st, now), [st, now]);
  const queue = [...plan.due, ...plan.prereq, ...plan.nuevos];
  const problems = useMemo(() => interleaved(UNITS, st.activeUnits, daySeed(new Date())), [st.activeUnits]);
  const [ans, setAns] = useState<Record<number, string>>({}), [res, setRes] = useState<Record<number, ReturnType<typeof checkNumber>>>({}), [hint, setHint] = useState<Record<number, number>>({});
  const commit = (next: typeof st) => { saveSrs(next); setSt(next); };
  const toggle = (u: string) => commit({ ...st, activeUnits: st.activeUnits.includes(u) ? st.activeUnits.filter((x) => x !== u) : [...st.activeUnits, u] });
  const doneToday = st.log.filter((e) => new Date(e.at).toDateString() === new Date().toDateString()).length;

  return (
    <div className="lab-page">
      <LabHeader kicker="Hoy" title="Tu sesión de hoy"
        problem="Decidir qué repasar es justo lo que peor hacemos: tendemos a releer lo que ya sabemos. Aquí lo decide un algoritmo de repetición espaciada (FSRS) junto con el grafo de dependencias del curso."
        objective="Unos 20 minutos: recordar de memoria (no releer), repasar a tiempo lo que se te está olvidando, y resolver problemas mezclados de bloques distintos." />
      <Block title="Unidades que estás estudiando">
        {st.activeUnits.length ? <ul className="chips">{st.activeUnits.map((u) => <li key={u}><button className="chip on" onClick={() => toggle(u)} aria-label={`quitar ${unitTitle(u)}`}>{unitTitle(u)} ✕</button></li>)}</ul>
          : <p className="note">Todavía no hay unidades activas. Elige las que estás estudiando: sólo de ellas salen las tarjetas.</p>}
        {suggested.length > 0 && <><p className="note">Visitadas recientemente:</p><ul className="chips">{suggested.map((u) => <li key={u}><button className="chip" onClick={() => toggle(u)}>+ {unitTitle(u)}</button></li>)}</ul></>}
        <details><summary>Todas las unidades</summary><ul className="chips">{UNITS.filter((u) => !st.activeUnits.includes(u.id)).map((u) => <li key={u.id}><button className="chip" onClick={() => toggle(u.id)}>+ {u.title}</button></li>)}</ul></details>
      </Block>
      {st.activeUnits.length > 0 && <>
        <Block title={queue.length ? `Tarjetas (${queue.length} pendientes; ${doneToday} hechas hoy)` : 'Tarjetas'}>
          <p className="note">{plan.due.length} repasos vencidos · {plan.prereq.length} prerrequisitos débiles adelantados · {plan.nuevos.length} nuevas.</p>
          {queue.length ? <CardView key={queue[0].id} c={queue[0]} onRate={(r) => commit(review(st, queue[0].id, r, new Date()))} />
            : <p>No te queda nada por hoy. Vuelve mañana: el espaciado funciona justamente porque dejas pasar tiempo.</p>}
          {plan.blocked.length > 0 && <details><summary>Esperando a que domines un prerrequisito ({plan.blocked.length})</summary>
            <p className="note">Estos resultados dependen de algo que fallaste hace poco; entran cuando lo repases.</p>
            <ul>{plan.blocked.slice(0, 10).map((b) => <li key={b.item}>{b.item} ← {b.por.join(', ')}</li>)}</ul></details>}
        </Block>
        <Block title="Problemas intercalados">
          <p className="note">Mezclar temas se siente más difícil y más lento que practicar un solo tema, pero produce más aprendizaje: tienes que decidir qué herramienta usar, no sólo aplicarla.</p>
          {problems.length ? problems.map((q, i) => <div key={q.templateId} className="hoy-card">
            <p className="note">{unitTitle(q.unit)}</p><Md as="div">{q.prompt}</Md>
            <div className="answer"><input value={ans[i] ?? ''} onChange={(e) => setAns({ ...ans, [i]: e.target.value })} placeholder="tu respuesta (p. ej. 3/2, sqrt(2), pi/4)" aria-label={`respuesta al problema ${i + 1}`} /></div>
            <div className="actions"><button className="primary" onClick={() => setRes({ ...res, [i]: checkNumber({ type: 'numero', value: q.answer, tol: q.tol, misconceptions: q.misconceptions }, ans[i] ?? '') })}>Comprobar</button>
              {(hint[i] ?? 0) < 3 && <button onClick={() => setHint({ ...hint, [i]: (hint[i] ?? 0) + 1 })}>Pista</button>}</div>
            {q.hints.slice(0, hint[i] ?? 0).map((h, j) => <Md key={j}>{h}</Md>)}
            {res[i] && <><p className={'verdict ' + (res[i].correct ? 'ok' : 'bad')}>{res[i].correct ? 'Correcto.' : 'Todavía no.'}</p>{res[i].feedback.map((f, j) => <Md key={j}>{f}</Md>)}
              {res[i].correct && <details><summary>Solución</summary>{q.solution.map((s, j) => <Md key={j}>{s}</Md>)}</details>}</>}
          </div>) : <p className="note">Las unidades activas no tienen plantillas de problemas; añade otra unidad.</p>}
        </Block>
      </>}
      <Block title="Por qué funciona">
        <Md>{'Tres técnicas con evidencia sólida: **recordar de memoria** en vez de releer (metaanálisis de Adesope et al., 2017), **espaciar** los repasos (aquí con el algoritmo FSRS) y **mezclar** tipos de problemas (ensayo aleatorizado de Rohrer et al., 2020). El grafo de dependencias añade una regla propia: no se presenta un resultado nuevo mientras falles uno de los lemas en que se apoya. Todo se guarda sólo en este navegador.'}</Md>
      </Block>
    </div>
  );
}
