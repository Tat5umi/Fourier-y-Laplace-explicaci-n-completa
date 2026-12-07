/**
 * Componentes del sistema de aprendizaje: referencias con su nivel de verificación, teoremas
 * con modo de estudio guiado de la demostración, ejercicios con corrección y pistas graduales,
 * experimentos de las unidades. No contienen matemática: llaman a curriculum/*.
 */
import { useEffect, useMemo, useState } from 'react';
import { Md, Tex } from '../ui/kit';
import { Plot, theme } from '../viz/Plot';
import { BOOKS } from '../curriculum/books';
import { ITEMS } from '../curriculum';
import type { Ref, Theorem, Exercise, Experiment, Proof } from '../curriculum/types';
import { SKILL_NAMES } from '../curriculum/types';
import { checkChoices, checkNumber, checkOrder, shuffled, type Verdict } from '../curriculum/check';
import { saveAttempt } from '../storage/progress';
import { SUP_FAMILIES, bisectSup, stepsFor, SEQ_FAMILIES, lastExceedance, tailOscillation, SERIES_FAMILIES, partialSums, riemannRearrangement } from '../curriculum/experiments';

// ---------------------------------------------------------------- referencias
const VERIF: Record<Ref['verified'], { label: string; title: string }> = {
  texto: { label: 'verificada en el texto', title: 'Enunciado y página comprobados en el texto completo del libro.' },
  indice: { label: 'verificada en el índice', title: 'La sección existe y trata el tema según el índice del libro; el enunciado interno no se comprobó.' },
  encabezados: { label: 'verificada por encabezados', title: 'Capítulo y rango de páginas leídos (OCR) en los encabezados de página; libro escaneado sin índice legible.' },
  externa: { label: 'fuera de la biblioteca', title: 'Fuente externa sugerida como ampliación; no se pudo comprobar contra el texto.' },
};
export function VerifBadge({ v }: { v: Ref['verified'] }) { return <span className={'vbadge v-' + v} title={VERIF[v].title}>{VERIF[v].label}</span>; }
export function RefList({ refs }: { refs: Ref[] }) {
  return (
    <ul className="reflist">{refs.map((r, i) => {
      const b = r.book === 'externa' ? null : BOOKS[r.book];
      return (
        <li key={i}>
          <span className={'role r-' + r.role}>{r.role === 'principal' ? 'Principal' : r.role === 'complementaria' ? 'Complementaria' : 'Ampliación'}</span>{' '}
          {b ? <Md as="span">{`**${b.author}**, *${b.title}*${b.edition ? `, ${b.edition}` : ''} — ${r.where}${r.page ? `, p. ${r.page}` : ''}.`}</Md> : <Md as="span">{`${r.citation} — ${r.where}.`}</Md>}{' '}
          <VerifBadge v={r.verified} />
          <div className="refcov"><Md as="span">{r.covers}</Md></div>
          {r.difference && <div className="refdiff"><b>Diferencia con el laboratorio:</b> <Md as="span">{r.difference}</Md></div>}
        </li>);
    })}</ul>
  );
}

/** Enlace a una definición o teorema por id (en su unidad). */
export function ItemLink({ id }: { id: string }) {
  const it = ITEMS.get(id);
  if (!it) return <code>{id}</code>;
  return <a className="itemlink" href={`#/u/${it.unit.id}?ver=${id}`} onClick={(e) => { const el = document.getElementById('item-' + id); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash-item'); setTimeout(() => el.classList.remove('flash-item'), 1600); } }}>{(it.item as any).name}</a>;
}

// ---------------------------------------------------------------- teoremas y demostraciones
const KIND: Record<Theorem['kind'], string> = { teorema: 'Teorema', proposicion: 'Proposición', lema: 'Lema', corolario: 'Corolario', axioma: 'Axioma' };
export function TheoremCard({ t }: { t: Theorem }) {
  const [mode, setMode] = useState<'enunciado' | 'guiada' | 'completa'>('enunciado');
  const [alt, setAlt] = useState(-1);
  const proof: Proof | undefined = alt < 0 ? t.proof : t.alternatives?.[alt].proof;
  return (
    <article className={'thmcard k-' + t.kind} id={'item-' + t.id}>
      <header><span className="kind">{KIND[t.kind]}</span> <b>{t.name}</b>{t.provenance === 'laboratorio' && <span className="prov" title="Enunciado y demostración redactados por el laboratorio; las referencias indican dónde se trata el tema.">elaboración del laboratorio</span>}</header>
      <Md as="div">{t.statement}</Md>
      <dl className="hyp">
        <dt>Hipótesis</dt><dd>{t.hypotheses.length ? <ul>{t.hypotheses.map((h, i) => <li key={i}><Md as="span">{h}</Md></li>)}</ul> : 'ninguna adicional'}</dd>
        <dt>Conclusión</dt><dd><Md as="span">{t.conclusion}</Md></dd>
        {t.logic && <><dt>Tipo</dt><dd>{t.logic}</dd></>}
        {t.uses?.length ? <><dt>Usa</dt><dd>{t.uses.map((u, i) => <span key={u}>{i ? ', ' : ''}<ItemLink id={u} /></span>)}</dd></> : null}
      </dl>
      {t.note && <div className="note-box"><Md as="span">{t.note}</Md></div>}
      {t.proof && <>
        <div className="seg" role="tablist">
          <button className={mode === 'enunciado' ? 'on' : ''} onClick={() => setMode('enunciado')}>Sólo el enunciado</button>
          <button className={mode === 'guiada' ? 'on' : ''} onClick={() => setMode('guiada')}>Estudiar la demostración</button>
          <button className={mode === 'completa' ? 'on' : ''} onClick={() => setMode('completa')}>Demostración completa</button>
        </div>
        {mode !== 'enunciado' && t.alternatives?.length ? <div className="seg small">Estrategia: <button className={alt < 0 ? 'on' : ''} onClick={() => setAlt(-1)}>{t.proof.strategy.split(/[.:]/)[0].slice(0, 40)}</button>{t.alternatives.map((a, i) => a.proof.steps.length ? <button key={i} className={alt === i ? 'on' : ''} onClick={() => setAlt(i)}>{a.name}</button> : null)}</div> : null}
        {mode === 'guiada' && proof && <ProofStudy key={alt} p={proof} />}
        {mode === 'completa' && proof && <FullProof p={proof} />}
      </>}
      {t.alternatives?.some((a) => !a.proof.steps.length) && <div className="note">{t.alternatives.filter((a) => !a.proof.steps.length).map((a) => <Md key={a.name} as="div">{`**Otra vía: ${a.name}.** ${a.idea}`}</Md>)}</div>}
      {t.refs?.length ? <details className="thmrefs"><summary>Dónde está en la bibliografía</summary><RefList refs={t.refs} /></details> : null}
    </article>
  );
}

function FullProof({ p }: { p: Proof }) {
  return (
    <div className="proof">
      <Md as="p">{`**Qué hay que demostrar.** ${p.goal}`}</Md>
      <Md as="p">{`**Estrategia.** ${p.strategy}`}</Md>
      <ol>{p.steps.map((s, i) => <li key={i}><Md as="div">{s.claim}</Md><div className="just"><Md as="span">{`*Por qué:* ${s.justification}`}</Md>{s.uses?.length ? <> (usa {s.uses.map((u, j) => <span key={u}>{j ? ', ' : ''}<ItemLink id={u} /></span>)})</> : null}</div></li>)}</ol>
      <Md as="p">{`**Conclusión.** ${p.conclusion}`}</Md>
      {p.pitfalls?.length ? <div className="pitfalls"><b>Errores frecuentes</b><ul>{p.pitfalls.map((x, i) => <li key={i}><Md as="span">{x}</Md></li>)}</ul></div> : null}
    </div>
  );
}

/** Demostración paso a paso: cada paso se intenta antes de verlo, con pistas graduales. */
function ProofStudy({ p }: { p: Proof }) {
  const [k, setK] = useState(0);                       // pasos ya revelados
  const [lvl, setLvl] = useState(0);                   // 0 nada, 1 conceptual, 2 técnica
  const [strategy, setStrategy] = useState(false);
  const [notes, setNotes] = useState('');
  const done = k >= p.steps.length, cur = p.steps[k];
  return (
    <div className="proofstudy">
      <Md as="p">{`**Qué hay que demostrar.** ${p.goal}`}</Md>
      {!strategy ? <button className="link" onClick={() => setStrategy(true)}>Ver la estrategia general</button> : <Md as="p">{`**Estrategia.** ${p.strategy}`}</Md>}
      <ol className="steps">{p.steps.slice(0, k).map((s, i) => <li key={i}><Md as="div">{s.claim}</Md><div className="just"><Md as="span">{`*Por qué:* ${s.justification}`}</Md></div></li>)}</ol>
      {!done ? <div className="nextstep">
        <b>Paso {k + 1} de {p.steps.length}: ¿qué sigue?</b>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Intenta escribir el siguiente paso antes de verlo (sólo para ti; no se guarda)." />
        {lvl >= 1 && cur.hintConcept && <div className="hint-c"><b>Pista conceptual.</b> <Md as="span">{cur.hintConcept}</Md></div>}
        {lvl >= 2 && cur.hintTech && <div className="hint-t"><b>Pista técnica.</b> <Md as="span">{cur.hintTech}</Md></div>}
        <div className="actions">
          {cur.hintConcept && lvl < 1 && <button onClick={() => setLvl(1)}>Pista conceptual</button>}
          {cur.hintTech && lvl < 2 && (lvl >= 1 || !cur.hintConcept) && <button onClick={() => setLvl(2)}>Pista técnica</button>}
          <button className="primary" onClick={() => { setK(k + 1); setLvl(0); setNotes(''); }}>Mostrar el paso y su justificación</button>
        </div>
      </div> : <>
        <Md as="p">{`**Conclusión.** ${p.conclusion}`}</Md>
        {p.pitfalls?.length ? <div className="pitfalls"><b>Errores frecuentes</b><ul>{p.pitfalls.map((x, i) => <li key={i}><Md as="span">{x}</Md></li>)}</ul></div> : null}
        <button className="link" onClick={() => { setK(0); setStrategy(false); }}>Empezar de nuevo</button>
      </>}
    </div>
  );
}

// ---------------------------------------------------------------- ejercicios
export function ExerciseCard({ e, unitId, credit }: { e: Exercise; unitId: string; credit: number }) {
  const [hints, setHints] = useState(0);
  const [saw, setSaw] = useState(false);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [num, setNum] = useState('');
  const [sel, setSel] = useState<number[]>([]);
  const order0 = useMemo(() => (e.check.type === 'orden' ? shuffled(e.check.steps.length, e.id.length * 31 + 7) : []), [e]);
  const [order, setOrder] = useState<number[]>(order0);
  const [checks, setChecks] = useState<boolean[]>(e.check.type === 'autoevaluacion' ? e.check.checklist.map(() => false) : []);
  const [wrote, setWrote] = useState(false);
  const submit = async () => {
    const c = e.check; let v: Verdict;
    if (c.type === 'numero') v = checkNumber(c, num);
    else if (c.type === 'opcion') v = checkChoices(c.options, sel, true);
    else if (c.type === 'multiple') v = checkChoices(c.options, sel, false);
    else if (c.type === 'orden') v = checkOrder(c.steps, order, c.feedbackWrong);
    else return;
    setVerdict(v);
    await saveAttempt({ exerciseId: e.id, unitId, correct: v.correct, hints, sawSolution: saw });
  };
  const selfEval = async () => { const f = checks.filter(Boolean).length / checks.length; setVerdict({ correct: f === 1, feedback: [`Autoevaluación: ${Math.round(100 * f)} % de la lista cumplida. Cuenta como evidencia débil (máximo 50 % del crédito).`] }); await saveAttempt({ exerciseId: e.id, unitId, correct: f === 1, hints, sawSolution: saw, self: f }); };
  const c = e.check;
  return (
    <article className="excard" id={'item-' + e.id}>
      <header><span className="skill">{SKILL_NAMES[e.skill]}</span><span className="diff" aria-label={`dificultad ${e.difficulty} de 5`}>{'●'.repeat(e.difficulty)}{'○'.repeat(5 - e.difficulty)}</span>{credit > 0 && <span className="credit">crédito {Math.round(credit * 100)} %</span>}</header>
      <Md as="div">{e.prompt}</Md>
      {c.type === 'numero' && <div className="answer"><input value={num} onChange={(x) => setNum(x.target.value)} placeholder="tu respuesta (p. ej. 3/2, sqrt(2))" aria-label="respuesta" onKeyDown={(x) => x.key === 'Enter' && submit()} /></div>}
      {(c.type === 'opcion' || c.type === 'multiple') && <ul className="choices">{c.options.map((o, i) => (
        <li key={i}><label><input type={c.type === 'opcion' ? 'radio' : 'checkbox'} name={e.id} checked={sel.includes(i)} onChange={(x) => setSel(c.type === 'opcion' ? [i] : x.target.checked ? [...sel, i] : sel.filter((j) => j !== i))} /> <Md as="span">{o.text}</Md></label></li>))}</ul>}
      {c.type === 'orden' && <ol className="ordering">{order.map((si, pos) => (
        <li key={si}><Md as="span">{c.steps[si]}</Md><span className="mv"><button aria-label="subir" disabled={pos === 0} onClick={() => { const o = [...order]; [o[pos - 1], o[pos]] = [o[pos], o[pos - 1]]; setOrder(o); }}>↑</button><button aria-label="bajar" disabled={pos === order.length - 1} onClick={() => { const o = [...order]; [o[pos + 1], o[pos]] = [o[pos], o[pos + 1]]; setOrder(o); }}>↓</button></span></li>))}</ol>}
      {c.type === 'autoevaluacion' && <div className="selfeval">
        {!wrote ? <button onClick={() => setWrote(true)}>Ya escribí mi demostración: compararla</button> : <>
          <div className="model"><b>Demostración modelo</b>{e.solution.map((s, i) => <Md key={i} as="p">{s}</Md>)}</div>
          <b>Marca lo que tu demostración cumple</b>
          <ul className="choices">{c.checklist.map((it, i) => <li key={i}><label><input type="checkbox" checked={checks[i]} onChange={(x) => { const n = [...checks]; n[i] = x.target.checked; setChecks(n); }} /> {it}</label></li>)}</ul>
          <button className="primary" onClick={selfEval}>Registrar autoevaluación</button>
        </>}
      </div>}
      {c.type !== 'autoevaluacion' && <div className="actions">
        <button className="primary" onClick={submit}>Comprobar</button>
        {hints < 1 && <button onClick={() => setHints(1)}>Pista conceptual</button>}
        {hints === 1 && <button onClick={() => setHints(2)}>Pista técnica</button>}
        {!saw && <button className="link" onClick={() => { if (verdict?.correct || confirm('Ver la solución anula el crédito de este ejercicio hasta que lo vuelvas a resolver sin verla. ¿Continuar?')) setSaw(true); }}>Ver la solución</button>}
      </div>}
      {c.type === 'autoevaluacion' && hints < 2 && <div className="actions">{hints < 1 ? <button onClick={() => setHints(1)}>Pista conceptual</button> : <button onClick={() => setHints(2)}>Pista técnica</button>}</div>}
      {hints >= 1 && <div className="hint-c"><b>Pista conceptual.</b> <Md as="span">{e.hints[0]}</Md></div>}
      {hints >= 2 && <div className="hint-t"><b>Pista técnica.</b> <Md as="span">{e.hints[1]}</Md></div>}
      {verdict && <div className={'verdict ' + (verdict.correct ? 'ok' : 'bad')} role="status">{verdict.feedback.map((f, i) => <Md key={i} as="div">{f}</Md>)}</div>}
      {saw && c.type !== 'autoevaluacion' && <div className="model"><b>Solución</b>{e.solution.map((s, i) => <Md key={i} as="p">{s}</Md>)}</div>}
    </article>
  );
}

// ---------------------------------------------------------------- experimentos
export function ExperimentPanel({ x }: { x: Experiment }) {
  return (
    <section className="experiment">
      <h4>{x.title}</h4>
      <dl className="exp-meta">
        <dt>Qué se estudia</dt><dd>{x.studies}</dd><dt>Hipótesis del cálculo</dt><dd>{x.hypotheses}</dd><dt>Qué puedes cambiar</dt><dd>{x.params}</dd><dt>Qué se espera ver</dt><dd>{x.expected}</dd>
      </dl>
      {x.id === 'supremo' ? <SupWidget /> : x.id === 'sucesion' ? <SeqWidget /> : <SeriesWidget />}
      <dl className="exp-meta">
        <dt>Conclusión válida</dt><dd>{x.conclusion}</dd>
        <dt className="warn-dt">Lo que la simulación no permite concluir</dt><dd>{x.cannotConclude}</dd>
      </dl>
    </section>
  );
}

function SupWidget() {
  const [fam, setFam] = useState(SUP_FAMILIES[0].id), [steps, setSteps] = useState(12), [eps, setEps] = useState(1e-6);
  const f = SUP_FAMILIES.find((s) => s.id === fam)!, h = useMemo(() => bisectSup(f.isUpper, f.lo, f.hi, steps), [f, steps]), t = theme(), last = h[h.length - 1];
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Conjunto<select value={fam} onChange={(e) => setFam(e.target.value)}>{SUP_FAMILIES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="slider"><span>pasos: {steps}</span><input type="range" min={1} max={50} value={steps} onChange={(e) => setSteps(+e.target.value)} /></label>
        <label className="select">ε<select value={eps} onChange={(e) => setEps(+e.target.value)}>{[1e-2, 1e-4, 1e-6, 1e-10].map((v) => <option key={v} value={v}>{v.toExponential(0)}</option>)}</select></label>
      </div>
      <Plot ariaLabel="bisección" height={240} data={[
        { x: h.map((r) => r.k), y: h.map((r) => r.hi), name: 'hi (cota superior)', mode: 'lines+markers', line: { color: t.c2 } },
        { x: h.map((r) => r.k), y: h.map((r) => r.lo), name: 'lo (no es cota)', mode: 'lines+markers', line: { color: t.c1 } },
        { x: [0, steps], y: [f.sup, f.sup], name: 'supremo', line: { color: t.axis, dash: 'dash' } },
      ]} layout={{ xaxis: { title: 'paso k' }, yaxis: { title: 'valor' } }} />
      <Md as="p">{`$${f.tex}$, $\\sup A=${f.supTex}$ (${f.hasMax ? 'es máximo' : 'no es máximo'}). Tras ${steps} pasos: $[${last.lo.toPrecision(12)},\\ ${last.hi.toPrecision(12)}]$, ancho $${last.width.toExponential(2)}$. Para ancho $<${eps.toExponential(0)}$ hacen falta $${stepsFor(f.hi - f.lo, eps)}$ pasos.`}</Md>
    </div>
  );
}

function SeqWidget() {
  const [fam, setFam] = useState(SEQ_FAMILIES[0].id), [eps, setEps] = useState(0.01), [nMax, setNMax] = useState(2000);
  const s = SEQ_FAMILIES.find((q) => q.id === fam)!, t = theme();
  const data = useMemo(() => { const n = Math.min(nMax, 400), xs = Array.from({ length: n }, (_, i) => i + 1); return { xs, ys: xs.map(s.a) }; }, [s, nMax]);
  const last = s.limit !== null ? lastExceedance(s.a, s.limit, eps, nMax) : null, Nth = s.Nth?.(eps);
  const osc = [10, 100, 1000].filter((N) => N < nMax).map((N) => ({ N, o: tailOscillation(s.a, N, nMax) }));
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Sucesión<select value={fam} onChange={(e) => setFam(e.target.value)}>{SEQ_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">ε<select value={eps} onChange={(e) => setEps(+e.target.value)}>{[0.1, 0.01, 1e-3, 1e-4].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
        <label className="select">términos<select value={nMax} onChange={(e) => setNMax(+e.target.value)}>{[200, 2000, 20000, 200000].map((v) => <option key={v} value={v}>{v.toLocaleString('es-CO')}</option>)}</select></label>
      </div>
      <Plot ariaLabel="sucesión" height={240} data={[{ x: data.xs, y: data.ys, mode: 'markers', marker: { size: 4, color: t.c1 }, name: 'aₙ' },
        ...(s.limit !== null ? [{ x: [1, data.xs.length], y: [s.limit + eps, s.limit + eps], line: { color: t.c3, dash: 'dot' }, name: 'L ± ε' }, { x: [1, data.xs.length], y: [s.limit - eps, s.limit - eps], line: { color: t.c3, dash: 'dot' }, showlegend: false }] : [])]}
        layout={{ xaxis: { title: 'n' + (nMax > 400 ? ' (se dibujan los primeros 400)' : '') } }} />
      <Md as="p">{`$${s.tex}$, límite $${s.limitTex}$. ${s.note}`}</Md>
      <table className="metrics"><tbody>
        {last !== null && <tr><th>Último n ≤ {nMax.toLocaleString('es-CO')} con |aₙ − L| ≥ ε</th><td>{last}</td><td className="note">observado</td></tr>}
        {Nth !== undefined && <tr><th>N teórico (despejado a mano)</th><td>{Nth}</td><td className="note">{last !== null && last < Nth ? 'suficiente: el observado es menor' : ''}</td></tr>}
        {osc.map((o) => <tr key={o.N}><th>Oscilación de la cola máx |aₘ − aₙ|, m, n ∈ [{o.N}, {nMax.toLocaleString('es-CO')}]</th><td>{o.o.toPrecision(4)}</td><td className="note">{s.id === 'armonica' ? 'crece con la ventana: no es de Cauchy' : ''}</td></tr>)}
      </tbody></table>
    </div>
  );
}

function SeriesWidget() {
  const [fam, setFam] = useState(SERIES_FAMILIES[0].id), [n, setN] = useState(1000), [mode, setMode] = useState<'sumas' | 'riemann'>('sumas'), [target, setTarget] = useState(2);
  const f = SERIES_FAMILIES.find((s) => s.id === fam)!, t = theme();
  const sums = useMemo(() => partialSums(f.term, n), [f, n]);
  const rr = useMemo(() => riemannRearrangement(target, n), [target, n]);
  const stride = Math.max(1, Math.ceil(n / 600)), idx = Array.from({ length: Math.ceil(n / stride) }, (_, i) => i * stride);
  return (
    <div className="widget">
      <div className="seg"><button className={mode === 'sumas' ? 'on' : ''} onClick={() => setMode('sumas')}>Sumas parciales</button><button className={mode === 'riemann' ? 'on' : ''} onClick={() => setMode('riemann')}>Reordenación de Riemann</button></div>
      <div className="row3">
        {mode === 'sumas' ? <label className="select">Serie<select value={fam} onChange={(e) => setFam(e.target.value)}>{SERIES_FAMILIES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
          : <label className="numfield">objetivo x<input type="number" step={0.1} value={target} onChange={(e) => setTarget(+e.target.value)} /></label>}
        <label className="select">términos<select value={n} onChange={(e) => setN(+e.target.value)}>{[100, 1000, 10000, 100000].map((v) => <option key={v} value={v}>{v.toLocaleString('es-CO')}</option>)}</select></label>
      </div>
      {mode === 'sumas' ? <>
        <Plot ariaLabel="sumas parciales" height={240} data={[{ x: idx.map((i) => i + 1), y: idx.map((i) => sums[i]), line: { color: t.c1 }, name: 'sₙ' }, ...(f.sum !== null ? [{ x: [1, n], y: [f.sum, f.sum], line: { color: t.axis, dash: 'dash' }, name: 'suma' }] : [])]} layout={{ xaxis: { title: 'n', type: 'log' } }} />
        <Md as="p">{`$${f.tex}=${f.sumTex}$. $s_{${n}}=${sums[n - 1].toPrecision(10)}$${f.sum !== null ? `, error $${Math.abs(sums[n - 1] - f.sum).toExponential(2)}$` : ''}. ${f.note}`}</Md>
        {fam === 'altharm' && <Md as="p">{`Cota de Leibniz $1/(n+1)=${(1 / (n + 1)).toExponential(2)}$; error real / cota $=${(Math.abs(sums[n - 1] - Math.LN2) * (n + 1)).toFixed(3)}$.`}</Md>}
      </> : <>
        <Plot ariaLabel="reordenación" height={240} data={[{ x: idx.map((i) => i + 1), y: idx.map((i) => rr.sums[i]), line: { color: t.c2 }, name: 'reordenada' }, { x: [1, n], y: [target, target], line: { color: t.axis, dash: 'dash' }, name: 'objetivo' }]} layout={{ xaxis: { title: 'n', type: 'log' } }} />
        <Md as="p">{`Mismos términos que $1-\\tfrac12+\\tfrac13-\\cdots$ (que suma $\\ln2\\approx0{,}693$), en otro orden. Tras ${n} términos: $t_n=${rr.sums[n - 1].toPrecision(10)}$, $|t_n-x|=${Math.abs(rr.sums[n - 1] - target).toExponential(2)}\\le${rr.bound[n - 1].toExponential(2)}$ (término del último cruce). Primeros términos: ${rr.terms.slice(0, 12).map((k) => (k > 0 ? '+' : '−') + '1/' + Math.abs(k)).join(' ')} …`}</Md>
      </>}
    </div>
  );
}

// ---------------------------------------------------------------- dominio
export function MasteryBar({ score, mastered, reasons, compact = false }: { score: number; mastered: boolean; reasons: string[]; compact?: boolean }) {
  return (
    <div className={'mastery' + (compact ? ' compact' : '')} title={mastered ? 'Dominado' : 'Falta: ' + reasons.join('; ')}>
      <div className="bar"><span style={{ width: `${Math.round(100 * score)}%` }} className={mastered ? 'ok' : ''} /></div>
      {!compact && <span>{mastered ? 'Dominado' : `${Math.round(100 * score)} % · falta: ${reasons.join('; ')}`}</span>}
    </div>
  );
}

export function useProgressTick() { const [n, setN] = useState(0); useEffect(() => { const h = () => setN((x) => x + 1); addEventListener('progress-changed', h); return () => removeEventListener('progress-changed', h); }, []); return n; }
export { Tex };
