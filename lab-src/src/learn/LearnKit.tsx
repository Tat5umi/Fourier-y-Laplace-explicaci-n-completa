/**
 * Componentes del sistema de aprendizaje: referencias con su nivel de verificación, teoremas
 * con modo de estudio guiado de la demostración, ejercicios con corrección y pistas graduales,
 * experimentos de las unidades. No contienen matemática: llaman a curriculum/*.
 */
import { useEffect, useMemo, useState } from 'react';
import { Md, Tex } from '../ui/kit';
import { Plot, theme } from '../viz/Plot';
import { useImprimiendo } from '../ui/impresion';
import { BOOKS } from '../curriculum/books';
import { externalRecord, externalUrl } from '../curriculum/catalog';
import { ITEMS, UNITS } from '../curriculum';
import { CONVENTION_LABEL, type Convention } from '../curriculum/convention';
import type { Ref, Theorem, Exercise, Experiment, Proof } from '../curriculum/types';
import { SKILL_NAMES, refWhere } from '../curriculum/types';
import { proofAudit, chainGaps, STATUS_LABEL, AUDIT_DATE } from '../curriculum/proofAudit';
import { ModesWidget, InversionWidget, MeshWidget } from './WidgetsXIII';
import { PolosZWidget } from './WidgetZ';
import { SUPPORT_LABEL } from '../curriculum/refSupport';
import { FORMAL, FORMAL_STATUS_LABEL, MATHLIB, leanSnippet, leanUrl, mathlibDocUrl } from '../curriculum/formal';
import { ladderFor, summarize, type HintEvent } from '../curriculum/tutor';
import { logHint } from '../storage/tutorLog';
import { MODE_STRATEGY, rebuildTask, gradeRebuild, rebuildable, type ProofMode } from '../curriculum/proofModes';
import { checkChoices, checkNumber, checkOrder, shuffled, type Verdict } from '../curriculum/check';
import { saveAttempt } from '../storage/progress';
import { getMarks, getNotes, setNote, toggleMark, kv } from '../storage/study';
import { SUP_FAMILIES, bisectSup, stepsFor, SEQ_FAMILIES, lastExceedance, tailOscillation, SERIES_FAMILIES, partialSums, riemannRearrangement,
  unitSphere, triangleWorst, tentDistances, tent, UC_FAMILIES, deltaFor, U_FAMILIES, supDistance, integralSimpson, firstUniformN,
  DIFF_FAMILIES, quotientTable, R_FAMILIES, darbouxSums, I_FAMILIES, interchangeStats,
  P_FAMILIES, powerPartial, radiusEstimates, COVER_FAMILIES, greedyCover, FP_FAMILIES, iterateFP, picardExp,
  B_FAMILIES, bernstein, FEJER_FAMILIES, fourierApprox, fejerKernel, dirichletKernel,
  coverRationals, unionLength, cantorStage, L_FAMILIES, layerSum, C_FAMILIES,
  FUB_FAMILIES, iterated, absIntegralAntisym, doubleSeriesOrders, normConstant, sampledRatio, operatorNorms, truncPowerIntegral, holderPowers,
  gramSchmidtMonomials, H_FAMILIES, bestPolyApprox, PV_FAMILIES, parsevalPartial, supErrorFourier,
  lebesgueConstant, gibbsPeak, GIBBS_LIMIT, FT_FAMILIES, numericHat, gaussInversion, truncatedInversion,
  plancherelCheck, HZ_FAMILIES, heisenberg, dftNaive, fftRecursive, cabs, DFT_SIGNALS, dftCoefficients,
  TEST_FNS, deltaAction, derivativeChecks, weakSin, pvAction, type DeltaApprox, nthRoots, cpow, cmul, cmod, carg, ROOT_TARGETS, HOLO_FAMILIES, directionalQuotients, cauchyRiemann, type C2,
  CX_FAMILIES, circleIntegral, circleExact, cauchyFormula, laurentCoef, LAURENT_FAMILIES, taylorInvPartial, cexp,
  RES_INTEGRALS, residueAtPole, ARG_FAMILIES, windingOfImage, polyRoots, cdiv,
  L_FAMILIES_T, laplaceTruncated, BROM_FAMILIES, bromwichTruncated, bromwichResidues,
  CONV_PAIRS, convolveAt, valueLimits, ODE_FAMILIES, picardIterates, gronwallSeparation,
  stepExact, stepRK4, overshootFormula, loopRoots, hurwitz3, neumannErrors, lambdaOnSignApprox, lebesgueAsymptotic, greenSpectrum, SPEC_FUNCS, spectralReconstruction, SL_PROBLEMS, slEigenvalues, slEigenfunction, robinExact, PDE_DATA, sineCoeffs, heatSol, waveSol, dalembert, heatL2, waveEnergy, poissonStep, heatStep, poissonLaplacian, heatKernel, poissonHalf, heatExplicit, amplification, fem1d, femBar, barExact, barExactD, barP, barFlux, rcH, rcImpulse, idealImpulse, idealStep, rcStep, measuredResponse, absIntegral, IDEAL_W, aliasFreq, shannonCos, windowedSpectrum, peakSidelobe, arProcess, welch, ratioStd, arPSD, HT_SIGNALS, analyticSignal, haarForward, WV_SIGNALS, compressHaar, compressFourier } from '../curriculum/experiments';
import { coma, entero } from '../core/formato';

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
      const reg = b ? undefined : externalRecord(r.citation);
      return (
        <li key={i}>
          <span className={'role r-' + r.role}>{r.role === 'principal' ? 'Principal' : r.role === 'complementaria' ? 'Complementaria' : 'Ampliación'}</span>{' '}
          {b ? <Md as="span">{`**${b.author}**, *${b.title}*${b.edition ? `, ${b.edition}` : ''} — ${refWhere(r)}${r.page ? `, p. ${r.page}` : ''}.`}</Md> : <><Md as="span">{`${r.citation} — ${refWhere(r)}.`}</Md>{reg && <> <a href={externalUrl(reg)} target="_blank" rel="noreferrer">{reg.doi ? `doi:${reg.doi}` : reg.registro}</a></>}</>}{' '}
          <VerifBadge v={r.verified} />{r.support && r.support !== 'contexto' ? <span className={'support s-' + r.support} title="Qué hace la fuente con este enunciado (independiente de si se verificó en el texto)">{SUPPORT_LABEL[r.support]}</span> : null}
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

// ---------------------------------------------------------------- capa formal (propuesta, eje A)
/** Qué dice Lean 4 / Mathlib de este resultado. Sólo aparece en los resultados de `curriculum/formal.ts`. */
export function FormalBox({ id }: { id: string }) {
  const f = FORMAL[id]; if (!f) return null;
  const code = leanSnippet(id);
  return (
    <details className={'formal-box fs-' + f.status}>
      <summary><b>Capa formal:</b> <span className={'fbadge fs-' + f.status}>{FORMAL_STATUS_LABEL[f.status]}</span></summary>
      {f.decls.length ? <div>{f.status === 'proyecto-externo' ? 'Declaración' : 'Declaraciones de Mathlib'}: {f.decls.map((d, i) => <span key={d}>{i ? ', ' : ''}{f.status === 'proyecto-externo' ? <code>{d}</code> : <a href={mathlibDocUrl(d)} target="_blank" rel="noopener"><code>{d}</code></a>}</span>)}</div> : null}
      {f.externo ? <div>Proyecto: <a href={f.externo.repo} target="_blank" rel="noopener">{f.externo.repo.replace('https://github.com/', '')}</a> (commit <code>{f.externo.commit.slice(0, 7)}</code>, {f.externo.fecha}).</div> : null}
      {f.diferencias.length ? <><b>Diferencias con el enunciado del laboratorio</b><ul>{f.diferencias.map((x, i) => <li key={i}><Md as="span">{x}</Md></li>)}</ul></> : null}
      {f.relacionadas?.length ? <div>Relacionadas en Mathlib: {f.relacionadas.map((d, i) => <span key={d}>{i ? ', ' : ''}<a href={mathlibDocUrl(d)} target="_blank" rel="noopener"><code>{d}</code></a></span>)}</div> : null}
      <div className="note">Que Mathlib tenga un enunciado relacionado no verifica la prueba del laboratorio. Nombres comprobados en Mathlib <code>{MATHLIB.commit.slice(0, 7)}</code> ({MATHLIB.fecha}); los nombres pueden cambiar en versiones posteriores.</div>
      {code ? <a className="btn-lean" href={leanUrl(code)} target="_blank" rel="noopener">Ábrelo en Lean (live.lean-lang.org)</a> : null}
    </details>
  );
}

// ---------------------------------------------------------------- estado de la prueba (fase XIII-A)
/** Estado de la prueba propia y de la cadena de resultados de la que depende. Es independiente de la verificación bibliográfica. */
function ProofStatusBox({ t }: { t: Theorem }) {
  const a = proofAudit(t);
  const chain = chainGaps(t.id).filter((g) => g !== t.id);
  if (a.status === 'completa' && !chain.length) return <div className="pstatus ok" title={`Revisada paso a paso el ${AUDIT_DATE}; no es una verificación formal.`}>Prueba completa; toda la cadena de resultados que usa está probada en el laboratorio.</div>;
  return (
    <div className={'pstatus ' + a.status}>
      <b>{STATUS_LABEL[a.status][0].toUpperCase() + STATUS_LABEL[a.status].slice(1)}.</b>
      {a.gaps.length ? <>{a.status === 'citado' ? <div>Lo que haría falta para demostrarlo aquí:</div> : null}<ul>{a.gaps.map((g, i) => <li key={i}><Md as="span">{g}</Md></li>)}</ul></> : null}
      {chain.length ? <div>La cadena de resultados que usa depende de pruebas no completas: {chain.map((g, i) => <span key={g}>{i ? ', ' : ''}<ItemLink id={g} /></span>)}.</div> : null}
      {a.plan && a.status !== 'citado' ? <div className="pstatus-plan">Pendiente: {a.plan}</div> : null}
    </div>
  );
}

// ---------------------------------------------------------------- teoremas y demostraciones
/** Etiqueta de convención de Fourier, enlazada con la tabla de la página de Fourier. */
export function ConventionTag({ c, id }: { c?: Convention; id: string }) {
  const table = '../fourier.html#convenciones';
  if (id === 'pl-convenciones') return <a className="conv" href={table}>tabla de convenciones del sitio</a>;
  if (!c || c === 'ambas') return null;
  const l = CONVENTION_LABEL[c];
  return <a className="conv" href={table} title={l.detail} aria-label={`Convención de Fourier de este resultado: ${l.short}`}>{l.short}</a>;
}

const KIND: Record<Theorem['kind'], string> = { teorema: 'Teorema', proposicion: 'Proposición', lema: 'Lema', corolario: 'Corolario', axioma: 'Axioma' };
export function TheoremCard({ t }: { t: Theorem }) {
  const [elegido, setMode] = useState<'enunciado' | ProofMode>('enunciado');
  const imprimiendo = useImprimiendo();
  const mode = imprimiendo && elegido === 'enunciado' ? 'lectura' : elegido; // en papel, la demostración va completa
  const [alt, setAlt] = useState(-1);
  const proof: Proof | undefined = alt < 0 ? t.proof : t.alternatives?.[alt].proof;
  return (
    <article className={'thmcard k-' + t.kind} id={'item-' + t.id}>
      <header><span className="kind">{KIND[t.kind]}</span> <b>{t.name}</b>{t.provenance === 'laboratorio' && <span className="prov" title="Enunciado y demostración redactados por el laboratorio; las referencias indican dónde se trata el tema.">elaboración del laboratorio</span>}<ConventionTag c={t.convention} id={t.id} /></header>
      <Md as="div">{t.statement}</Md>
      <dl className="hyp">
        <dt>Hipótesis</dt><dd>{t.hypotheses.length ? <ul>{t.hypotheses.map((h, i) => <li key={i}><Md as="span">{h}</Md></li>)}</ul> : 'ninguna adicional'}</dd>
        <dt>Conclusión</dt><dd><Md as="span">{t.conclusion}</Md></dd>
        {t.logic && <><dt>Tipo</dt><dd>{t.logic}</dd></>}
        {t.uses?.length ? <><dt>Usa</dt><dd>{t.uses.map((u, i) => <span key={u}>{i ? ', ' : ''}<ItemLink id={u} /></span>)}</dd></> : null}
      </dl>
      <StudyTools id={t.id} />
      {t.note && <div className="note-box"><Md as="span">{t.note}</Md></div>}
      {t.cited && <div className="cited-box">
        <Md as="p">{`**Versión que usa el laboratorio.** ${t.cited.version}`}</Md>
        <Md as="p">{`**Por qué no se demuestra aquí.** ${t.cited.why}`}</Md>
        {t.cited.proofIdea ? <Md as="p">{`**Idea de la prueba (esbozo, no es una demostración).** ${t.cited.proofIdea}`}</Md> : null}
        <div><b>Ruta de estudio</b><ol>{t.cited.route.map((r, i) => <li key={i}><Md as="span">{r}</Md></li>)}</ol></div>
      </div>}
      <ProofStatusBox t={t} />
      <FormalBox id={t.id} />
      {t.proof && <>
        <div className="seg" role="group" aria-label="Cómo estudiar la demostración">
          <button aria-pressed={mode === 'enunciado'} className={mode === 'enunciado' ? 'on' : ''} onClick={() => setMode('enunciado')}>Sólo el enunciado</button>
          <button aria-pressed={mode === 'lectura'} className={mode === 'lectura' ? 'on' : ''} onClick={() => setMode('lectura')}>Lectura</button>
          <button aria-pressed={mode === 'guiado'} className={mode === 'guiado' ? 'on' : ''} onClick={() => setMode('guiado')}>Guiado</button>
          {rebuildable(t) && <button aria-pressed={mode === 'reconstruccion'} className={mode === 'reconstruccion' ? 'on' : ''} onClick={() => setMode('reconstruccion')}>Reconstrucción</button>}
        </div>
        {mode !== 'enunciado' && t.alternatives?.length ? <div className="seg small">Estrategia: <button aria-pressed={alt < 0} className={alt < 0 ? 'on' : ''} onClick={() => setAlt(-1)}>{t.proof.strategy.split(/[.:]/)[0].slice(0, 40)}</button>{t.alternatives.map((a, i) => a.proof.steps.length ? <button key={i} aria-pressed={alt === i} className={alt === i ? 'on' : ''} onClick={() => setAlt(i)}>{a.name}</button> : null)}</div> : null}
        {mode !== 'enunciado' && <details className="strategy-box"><summary>Cómo estudiar en este modo</summary><ul>{MODE_STRATEGY[mode].map((x, i) => <li key={i}>{x}</li>)}</ul></details>}
        {mode === 'guiado' && proof && <ProofStudy key={alt} p={proof} thmId={t.id} altKey={String(alt)} />}
        {mode === 'lectura' && proof && <FullProof p={proof} />}
        {mode === 'reconstruccion' && t.proof && <ProofRebuild key={t.id} t={t} />}
      </>}
      {t.alternatives?.some((a) => !a.proof.steps.length) && <div className="note">{t.alternatives.filter((a) => !a.proof.steps.length).map((a) => <Md key={a.name} as="div">{`**Otra vía: ${a.name}.** ${a.idea}`}</Md>)}</div>}
      {t.refs?.length ? <details className="thmrefs"><summary>Dónde está en la bibliografía</summary><RefList refs={t.refs} /></details> : null}
    </article>
  );
}

/** Marcador y nota personal de un resultado (se guardan en este navegador; se exportan desde «Estudio»). */
function StudyTools({ id }: { id: string }) {
  const [marked, setMarked] = useState(() => getMarks(kv()).includes(id));
  const [note, setNoteText] = useState(() => getNotes(kv())[id]?.text ?? '');
  const [saved, setSaved] = useState(true);
  return (
    <div className="studytools">
      <button className={'link' + (marked ? ' on' : '')} aria-pressed={marked} onClick={() => setMarked(toggleMark(kv(), id))}>{marked ? '★ Marcado' : '☆ Marcar'}</button>
      <details><summary>Nota personal{note ? ' (hay una)' : ''}</summary>
        <textarea value={note} onChange={(e) => { setNoteText(e.target.value); setSaved(false); }} placeholder="Tus observaciones sobre este resultado." />
        <button onClick={() => { setNote(kv(), id, note); setSaved(true); }} disabled={saved}>{saved ? 'Guardada' : 'Guardar nota'}</button>
      </details>
    </div>
  );
}

const THM_UNIT = new Map(UNITS.flatMap((u) => u.theorems.map((t) => [t.id, u.id] as const)));
/** Reconstrucción: ordenar los pasos barajados y elegir la justificación de cada uno; se corrige y se registra. */
function ProofRebuild({ t }: { t: Theorem }) {
  const p = t.proof!;
  const unitId = THM_UNIT.get(t.id) ?? '';
  const pool = useMemo(() => UNITS.find((u) => u.id === unitId)?.theorems.filter((x) => x.id !== t.id).flatMap((x) => x.proof?.steps.map((s) => s.justification) ?? []) ?? [], [t.id, unitId]);
  const task = useMemo(() => rebuildTask(p, t.id, pool), [t.id]);
  const [seq, setSeq] = useState<number[]>(task.order);
  const [chosen, setChosen] = useState<number[]>(p.steps.map(() => -1));
  const [phase, setPhase] = useState<'orden' | 'justificar' | 'hecho'>('orden');
  const [res, setRes] = useState<ReturnType<typeof gradeRebuild> | null>(null);
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= seq.length) return; const a = seq.slice(); [a[i], a[j]] = [a[j], a[i]]; setSeq(a); };
  const finish = () => { const g = gradeRebuild(task, seq, chosen); setRes(g); setPhase('hecho'); if (unitId) saveAttempt({ exerciseId: 'reconstruccion:' + t.id, unitId, correct: g.perfect, hints: 0, sawSolution: false }); };
  return (
    <div className="rebuild">
      <Md as="p">{`**Qué hay que demostrar.** ${p.goal}`}</Md>
      {phase === 'orden' && <>
        <b>1. Ordena los pasos</b> (cada uno sólo puede usar lo anterior).
        <ol className="order-list">{seq.map((k, i) => <li key={k}><Md as="span">{p.steps[k].claim}</Md> <span className="order-btns"><button aria-label="subir" onClick={() => move(i, -1)}>↑</button><button aria-label="bajar" onClick={() => move(i, 1)}>↓</button></span></li>)}</ol>
        <div className="actions"><button className="primary" onClick={() => setPhase('justificar')}>Siguiente: justificar cada paso</button></div>
      </>}
      {phase === 'justificar' && <>
        <b>2. Elige la justificación de cada paso</b> (los pasos se muestran ya en el orden correcto, para que esta parte no dependa de la anterior).
        <ol>{p.steps.map((s, j) => <li key={j}><Md as="div">{s.claim}</Md>
          {task.options[j].texts.map((o, k) => <label key={k} className="choice"><input type="radio" name={`${t.id}-j${j}`} checked={chosen[j] === k} onChange={() => { const c = chosen.slice(); c[j] = k; setChosen(c); }} /> <Md as="span">{o}</Md></label>)}</li>)}</ol>
        <div className="actions"><button className="primary" disabled={chosen.some((c) => c < 0)} onClick={finish}>Corregir</button></div>
      </>}
      {phase === 'hecho' && res && <div className={res.perfect ? 'ok' : 'fail'}>
        <p>{res.orderOk ? 'Orden correcto.' : `El orden falla desde la posición ${res.firstWrong + 1}.`} Justificaciones correctas: {res.justOk.filter(Boolean).length} de {res.justOk.length}. Puntaje {(100 * res.score).toFixed(0)} %{res.perfect ? ' — queda registrado como evidencia de dominio.' : '.'}</p>
        {!res.perfect && <p>Compara con la prueba en modo «Lectura» y vuelve a intentarlo más tarde (el orden barajado será el mismo).</p>}
        <div className="actions"><button onClick={() => { setSeq(task.order); setChosen(p.steps.map(() => -1)); setRes(null); setPhase('orden'); }}>Reintentar</button></div>
      </div>}
    </div>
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

/**
 * Demostración paso a paso: cada paso se intenta antes de verlo, con una escalera de pistas
 * determinista (tutor de nivel 0, ver curriculum/tutor.ts). Las pistas pedidas se registran en este navegador.
 */
function ProofStudy({ p, thmId, altKey }: { p: Proof; thmId: string; altKey: string }) {
  const [k, setK] = useState(0);                       // pasos ya revelados
  const [lvl, setLvl] = useState<0 | 1 | 2 | 3>(0);   // escalones de pista abiertos en el paso actual
  const [picked, setPicked] = useState<number | null>(null);
  const [strategy, setStrategy] = useState(false);
  const [notes, setNotes] = useState('');
  const [ev, setEv] = useState<HintEvent[]>([]);
  const done = k >= p.steps.length, cur = p.steps[k];
  const L = useMemo(() => (done ? null : ladderFor(thmId, p, k, altKey)), [thmId, p, k, altKey, done]);
  const hasReview = !!L && (L.review.length > 0 || !!L.tech);
  const open = (n: 1 | 2 | 3) => setLvl(n);
  const reveal = () => {
    const e: HintEvent = { thm: thmId, step: k, level: lvl, at: Date.now(), ...(picked !== null && L?.choice ? { pickedRight: picked === L.choice.correct } : {}) };
    logHint(e); setEv([...ev, e]);
    setK(k + 1); setLvl(0); setPicked(null); setNotes('');
  };
  const sum = done ? summarize(ev, p.steps.length) : null;
  return (
    <div className="proofstudy">
      <Md as="p">{`**Qué hay que demostrar.** ${p.goal}`}</Md>
      {!strategy ? <button className="link" onClick={() => setStrategy(true)}>Ver la estrategia general</button> : <Md as="p">{`**Estrategia.** ${p.strategy}`}</Md>}
      <ol className="steps">{p.steps.slice(0, k).map((s, i) => <li key={i}><Md as="div">{s.claim}</Md><div className="just"><Md as="span">{`*Por qué:* ${s.justification}`}</Md></div></li>)}</ol>
      {!done && L ? <div className="nextstep">
        <b>Paso {k + 1} de {p.steps.length}: ¿qué sigue?</b>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Intenta escribir el siguiente paso antes de verlo (sólo para ti; no se guarda)." />
        {lvl >= 1 && <div className="hint-c tutor-1"><b>Pista 1 · qué herramienta.</b> <Md as="span">{L.kind}</Md>{L.concept ? <div><Md as="span">{L.concept}</Md></div> : null}</div>}
        {lvl >= 2 && L.choice && <div className="hint-c tutor-2"><b>Pista 2 · ¿en cuál de estos se apoya el paso?</b>
          <div className="hoy-opts">{L.choice.options.map((o, i) => <button key={o.id} disabled={picked !== null}
            className={picked === null ? '' : i === L.choice!.correct ? 'ok' : i === picked ? 'bad' : ''} onClick={() => setPicked(i)}>{o.name}</button>)}</div>
          {picked !== null && <div className={'verdict ' + (picked === L.choice.correct ? 'ok' : 'bad')}>{picked === L.choice.correct ? 'Sí: la prueba del laboratorio usa ese resultado aquí.' : 'No es el que usa esta prueba; el correcto está marcado. (Otro resultado podría servir en otra prueba: la pregunta es por esta.)'}</div>}
        </div>}
        {lvl >= 3 && <div className="hint-t tutor-3"><b>Pista 3 · revisa las hipótesis.</b>
          {L.review.map((r) => <div key={r.id}><ItemLink id={r.id} />: <ul>{r.lines.map((x, i) => <li key={i}><Md as="span">{x}</Md></li>)}</ul></div>)}
          {L.tech ? <div><Md as="span">{L.tech}</Md></div> : null}
          {L.review.length ? <div className="note">Comprueba que cada hipótesis se cumple con lo que ya tienes: si falta una, ese es el hueco del paso.</div> : null}
        </div>}
        <div className="actions">
          {lvl < 1 && <button onClick={() => open(1)}>Pista 1</button>}
          {lvl === 1 && (L.choice ? <button onClick={() => open(2)}>Pista 2</button> : hasReview ? <button onClick={() => open(3)}>Pista 3</button> : null)}
          {lvl === 2 && hasReview && <button onClick={() => open(3)}>Pista 3</button>}
          <button className="primary" onClick={reveal}>Mostrar el paso y su justificación</button>
        </div>
      </div> : <>
        <Md as="p">{`**Conclusión.** ${p.conclusion}`}</Md>
        {p.pitfalls?.length ? <div className="pitfalls"><b>Errores frecuentes</b><ul>{p.pitfalls.map((x, i) => <li key={i}><Md as="span">{x}</Md></li>)}</ul></div> : null}
        {sum && <div className="note-box tutor-sum">
          <b>Tu pasada.</b> Viste {sum.total} pasos: {sum.levels[0]} sin pedir pistas, {sum.levels[1]} con una, {sum.levels[2]} con dos y {sum.levels[3]} con tres.
          {sum.picks.length ? ` En la pista 2 acertaste ${sum.picks.filter(Boolean).length} de ${sum.picks.length}.` : ''}
          {' '}Lo que mide si la aprendiste es repetirla mañana con menos pistas, no esta cifra.
        </div>}
        <button className="link" onClick={() => { setK(0); setStrategy(false); setEv([]); }}>Empezar de nuevo</button>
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
    await saveAttempt({ exerciseId: e.id, unitId, correct: v.correct, hints, sawSolution: saw, ...(v.correct ? {} : { feedback: v.feedback.join(' ').slice(0, 400) }) });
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
      <h3><Md as="span">{x.title}</Md></h3>
      <dl className="exp-meta">
        <dt>Qué se estudia</dt><dd><Md as="span">{x.studies}</Md></dd><dt>Hipótesis del cálculo</dt><dd><Md as="span">{x.hypotheses}</Md></dd><dt>Qué puedes cambiar</dt><dd><Md as="span">{x.params}</Md></dd><dt>Qué se espera ver</dt><dd><Md as="span">{x.expected}</Md></dd>
      </dl>
      {x.id === 'supremo' ? <SupWidget /> : x.id === 'sucesion' ? <SeqWidget /> : x.id === 'serie' ? <SeriesWidget /> : x.id === 'metricas' ? <MetricWidget /> : x.id === 'delta' ? <DeltaWidget /> : x.id === 'uniforme' ? <UniformWidget /> : x.id === 'derivada' ? <DiffWidget /> : x.id === 'riemann' ? <DarbouxWidget /> : x.id === 'intercambio' ? <InterchangeWidget /> : x.id === 'potencias' ? <PowerWidget /> : x.id === 'compacidad' ? <CoverWidget /> : x.id === 'contraccion' ? <FixedPointWidget /> : x.id === 'aproximacion' ? <ApproxWidget /> : x.id === 'medidacero' ? <NullSetWidget /> : x.id === 'lebesgue' ? <LayerWidget /> : x.id === 'convergencia' ? <ConvergenceWidget /> : x.id === 'fubini' ? <FubiniWidget /> : x.id === 'normas' ? <NormsWidget /> : x.id === 'hilbert' ? <HilbertWidget /> : x.id === 'parseval' ? <ParsevalWidget /> : x.id === 'nucleos' ? <KernelsWidget /> : x.id === 'transformada' ? <TransformWidget /> : x.id === 'plancherel' ? <PlancherelWidget /> : x.id === 'dft' ? <DftWidget /> : x.id === 'distribuciones' ? <DistWidget /> : x.id === 'complejos' ? <ComplexWidget /> : x.id === 'cauchyriemann' ? <CRWidget /> : x.id === 'contorno' ? <ContourWidget /> : x.id === 'laurent' ? <LaurentWidget /> : x.id === 'residuos' ? <ResiduesWidget /> : x.id === 'argumento' ? <ArgumentWidget /> : x.id === 'laplace' ? <LaplaceWidget /> : x.id === 'bromwich' ? <BromwichWidget /> : x.id === 'convolucion' ? <ConvolutionWidget /> : x.id === 'edo' ? <PicardWidget /> : x.id === 'transferencia' ? <TransferWidget /> : x.id === 'neumann' ? <NeumannWidget /> : x.id === 'baire' ? <BaireWidget /> : x.id === 'espectral' ? <SpectralWidget /> : x.id === 'sturm' ? <SturmWidget /> : x.id === 'calorondas' ? <HeatWaveWidget /> : x.id === 'green' ? <GreenWidget /> : x.id === 'numerico' ? <NumericWidget /> : x.id === 'sobolev' ? <SobolevWidget /> : x.id === 'lti' ? <LtiWidget /> : x.id === 'muestreo' ? <SamplingWidget /> : x.id === 'welch' ? <WelchWidget /> : x.id === 'hilbert_t' ? <HilbertTWidget /> : x.id === 'wavelets' ? <WaveletWidget /> : x.id === 'modos' ? <ModesWidget /> : x.id === 'inversion' ? <InversionWidget /> : x.id === 'malla' ? <MeshWidget /> : x.id === 'polosz' ? <PolosZWidget /> : <LpWidget />}
      <dl className="exp-meta">
        <dt>Conclusión válida</dt><dd><Md as="span">{x.conclusion}</Md></dd>
        <dt className="warn-dt">Lo que la simulación no permite concluir</dt><dd><Md as="span">{x.cannotConclude}</Md></dd>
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
      <Md as="p">{`$${f.tex}$, $\\sup A=${f.supTex}$ (${f.hasMax ? 'es máximo' : 'no es máximo'}). Tras ${steps} pasos: $[${last.lo.toPrecision(12)};\\ ${last.hi.toPrecision(12)}]$, ancho $${last.width.toExponential(2)}$. Para ancho $<${eps.toExponential(0)}$ hacen falta $${stepsFor(f.hi - f.lo, eps)}$ pasos.`}</Md>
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
        <label className="select">ε<select value={eps} onChange={(e) => setEps(+e.target.value)}>{[0.1, 0.01, 1e-3, 1e-4].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">términos<select value={nMax} onChange={(e) => setNMax(+e.target.value)}>{[200, 2000, 20000, 200000].map((v) => <option key={v} value={v}>{entero(v)}</option>)}</select></label>
      </div>
      <Plot ariaLabel="sucesión" height={240} data={[{ x: data.xs, y: data.ys, mode: 'markers', marker: { size: 4, color: t.c1 }, name: 'aₙ' },
        ...(s.limit !== null ? [{ x: [1, data.xs.length], y: [s.limit + eps, s.limit + eps], line: { color: t.c3, dash: 'dot' }, name: 'L ± ε' }, { x: [1, data.xs.length], y: [s.limit - eps, s.limit - eps], line: { color: t.c3, dash: 'dot' }, showlegend: false }] : [])]}
        layout={{ xaxis: { title: 'n' + (nMax > 400 ? ' (se dibujan los primeros 400)' : '') } }} />
      <Md as="p">{`$${s.tex}$, límite $${s.limitTex}$. ${s.note}`}</Md>
      <table className="metrics"><tbody>
        {last !== null && <tr><th>Último n ≤ {entero(nMax)} con |aₙ − L| ≥ ε</th><td>{last}</td><td className="note">observado</td></tr>}
        {Nth !== undefined && <tr><th>N teórico (despejado a mano)</th><td>{Nth}</td><td className="note">{last !== null && last < Nth ? 'suficiente: el observado es menor' : ''}</td></tr>}
        {osc.map((o) => <tr key={o.N}><th>Oscilación de la cola máx |aₘ − aₙ|, m, n ∈ [{o.N}, {entero(nMax)}]</th><td>{coma(o.o.toPrecision(4))}</td><td className="note">{s.id === 'armonica' ? 'crece con la ventana: no es de Cauchy' : ''}</td></tr>)}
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
      <div className="seg"><button aria-pressed={mode === 'sumas'} className={mode === 'sumas' ? 'on' : ''} onClick={() => setMode('sumas')}>Sumas parciales</button><button aria-pressed={mode === 'riemann'} className={mode === 'riemann' ? 'on' : ''} onClick={() => setMode('riemann')}>Reordenación de Riemann</button></div>
      <div className="row3">
        {mode === 'sumas' ? <label className="select">Serie<select value={fam} onChange={(e) => setFam(e.target.value)}>{SERIES_FAMILIES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
          : <label className="numfield">objetivo x<input type="number" step={0.1} value={target} onChange={(e) => setTarget(+e.target.value)} /></label>}
        <label className="select">términos<select value={n} onChange={(e) => setN(+e.target.value)}>{[100, 1000, 10000, 100000].map((v) => <option key={v} value={v}>{entero(v)}</option>)}</select></label>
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


const fmtP = (p: number) => (p === Infinity ? '∞' : coma(p));
function MetricWidget() {
  const ps = [0.5, 1, 1.5, 2, 4, Infinity];
  const [p, setP] = useState(1), [n, setN] = useState(8), t = theme();
  const worst = useMemo(() => triangleWorst(p), [p]), td = useMemo(() => tentDistances(n), [n]);
  const tn = tent(n), xs = Array.from({ length: 401 }, (_, i) => i / 400);
  const colors = [t.c1, t.c2, t.c3];
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">exponente p<select value={p} onChange={(e) => setP(+e.target.value)}>{ps.map((v) => <option key={v} value={v}>{fmtP(v)}</option>)}</select></label>
        <label className="slider"><span>tienda Tₙ, n = {n}</span><input type="range" min={2} max={200} value={n} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="bolas unidad" height={280} data={[
          ...[1, 2, Infinity].map((q, i) => { const b = unitSphere(q); return { x: b.xs, y: b.ys, name: `‖·‖${fmtP(q)}`, line: { color: colors[i], width: 1, dash: 'dot' } }; }),
          ...(![1, 2, Infinity].includes(p) ? [(() => { const b = unitSphere(p); return { x: b.xs, y: b.ys, name: `‖·‖${fmtP(p)}`, line: { color: t.c4, width: 2.5 } }; })()] : []),
        ]} layout={{ xaxis: { range: [-1.2, 1.2] }, yaxis: { range: [-1.2, 1.2], scaleanchor: 'x' }, title: { text: 'Bola unidad en ℝ²', font: { size: 12 } } }} />
        <Plot ariaLabel="función tienda" height={280} data={[{ x: xs, y: xs.map(tn), name: `T${n}`, line: { color: t.c2 }, fill: 'tozeroy' }]} layout={{ yaxis: { range: [0, 1.1] }, title: { text: `Tienda T${n} en C[0,1]`, font: { size: 12 } } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>Peor terna de la rejilla para d{fmtP(p)}: máx d(x,z) / (d(x,y) + d(y,z))</th><td>{coma(worst.ratio.toFixed(4))}</td>
          <td className="note">{worst.ratio > 1 + 1e-12 ? `viola la triangular: x = (${worst.x}), y = (${worst.y}), z = (${worst.z})` : 'sin violaciones en la rejilla (no es una prueba)'}</td></tr>
        <tr><th>d₁(Tₙ, 0) = ∫|Tₙ|</th><td>{coma(td.d1.toPrecision(5))}</td><td className="note">exacto 1/n = {coma((1 / n).toPrecision(5))}</td></tr>
        <tr><th>d₂(Tₙ, 0)</th><td>{coma(td.d2.toPrecision(5))}</td><td className="note">exacto √(2/(3n)) = {coma(Math.sqrt(2 / (3 * n)).toPrecision(5))}</td></tr>
        <tr><th>d∞(Tₙ, 0) = sup|Tₙ|</th><td>{coma(td.dInf.toPrecision(5))}</td><td className="note">exacto 1, para todo n</td></tr>
      </tbody></table>
    </div>
  );
}

function DeltaWidget() {
  const [fam, setFam] = useState(UC_FAMILIES[1].id), [a, setA] = useState(0.05), [eps, setEps] = useState(0.1), t = theme();
  const f = UC_FAMILIES.find((u) => u.id === fam)!, [lo, hi] = f.dom(a);
  const epsList = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
  const curve = useMemo(() => epsList.map((e) => ({ e, d: deltaFor(f.f, lo, hi, e, 34, 500, 20).delta, ex: f.deltaExact?.(e, a) })), [f, lo, hi, a]);
  const aList = [0.2, 0.1, 0.05, 0.02, 0.01, 0.005];
  const vsA = useMemo(() => (f.usesA ? aList.map((aa) => { const [l, h] = f.dom(aa); return { a: aa, d: deltaFor(f.f, l, h, eps, 34, 500, 20).delta, ex: f.deltaExact?.(eps, aa) }; }) : []), [f, eps]);
  const xs = Array.from({ length: 800 }, (_, i) => lo + ((hi - lo) * ((i + 0.5) / 800) ** 2));
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{UC_FAMILIES.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}</select></label>
        {f.usesA && <label className="select">extremo a<select value={a} onChange={(e) => setA(+e.target.value)}>{aList.map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>}
        <label className="select">ε (tabla según a)<select value={eps} onChange={(e) => setEps(+e.target.value)}>{epsList.map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="función" height={240} data={[{ x: xs, y: xs.map(f.f), line: { color: t.c1 }, name: 'f' }]} layout={{ title: { text: `f en [${coma(lo)}, ${coma(hi)}]`, font: { size: 12 } } }} />
        <Plot ariaLabel="delta de epsilon" height={240} data={[
          { x: curve.map((c) => c.e), y: curve.map((c) => c.d), mode: 'lines+markers', name: 'δ(ε) medido', line: { color: t.c2 } },
          ...(f.deltaExact ? [{ x: curve.map((c) => c.e), y: curve.map((c) => c.ex!), mode: 'lines', name: 'δ(ε) exacto', line: { color: t.axis, dash: 'dash' } }] : []),
        ]} layout={{ xaxis: { title: 'ε', type: 'log' }, yaxis: { title: 'δ', type: 'log' } }} />
      </div>
      <Md as="p">{`$${f.tex}$. ${f.note}`}</Md>
      {f.usesA && <table className="metrics"><thead><tr><th>a</th><th>δ({coma(eps)}) medido</th>{f.deltaExact && <th>δ({coma(eps)}) exacto</th>}</tr></thead><tbody>
        {vsA.map((r) => <tr key={r.a}><td>{coma(r.a)}</td><td>{coma(r.d.toExponential(3))}</td>{f.deltaExact && <td>{coma(r.ex!.toExponential(3))}</td>}</tr>)}
      </tbody></table>}
    </div>
  );
}

function UniformWidget() {
  const [fam, setFam] = useState(U_FAMILIES[0].id), [n, setN] = useState(10), [eps, setEps] = useState(0.1), t = theme();
  const f = U_FAMILIES.find((u) => u.id === fam)!;
  const xs = useMemo(() => Array.from({ length: 801 }, (_, i) => f.a + ((f.b - f.a) * i) / 800), [f]);
  const shown = [1, 2, 5, n].filter((k, i, arr) => k <= n && arr.indexOf(k) === i);
  const ns = useMemo(() => Array.from({ length: 60 }, (_, i) => Math.round(1.12 ** i)).filter((v, i, arr) => arr.indexOf(v) === i), []);
  const sups = useMemo(() => ns.map((k) => supDistance(f, k)), [f, ns]);
  const M = supDistance(f, n), Ix = integralSimpson((x) => f.fn(n, x), f.a, f.b), N0 = firstUniformN(f, eps);
  const lim = xs.map(f.limit);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Sucesión<select value={fam} onChange={(e) => setFam(e.target.value)}>{U_FAMILIES.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}</select></label>
        <label className="slider"><span>n = {n}</span><input type="range" min={1} max={200} value={n} onChange={(e) => setN(+e.target.value)} /></label>
        <label className="select">ε (franja)<select value={eps} onChange={(e) => setEps(+e.target.value)}>{[0.5, 0.2, 0.1, 0.05, 0.01].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="sucesión de funciones" height={260} data={[
          { x: xs, y: lim.map((v) => v + eps), line: { color: t.c3, width: 0 }, showlegend: false, hoverinfo: 'skip' },
          { x: xs, y: lim.map((v) => v - eps), line: { color: t.c3, width: 0 }, fill: 'tonexty', name: 'f ± ε', hoverinfo: 'skip' },
          { x: xs, y: lim, line: { color: t.axis, dash: 'dash' }, name: 'límite f' },
          ...shown.map((k, i) => ({ x: xs, y: xs.map((x) => f.fn(k, x)), name: `f${k}`, line: { color: [t.c1, t.c2, t.c4, t.c5][i % 4], width: k === n ? 2.5 : 1 } })),
        ]} layout={{}} />
        <Plot ariaLabel="error uniforme" height={260} data={[
          { x: ns, y: sups, mode: 'lines+markers', name: 'Mₙ en la rejilla', line: { color: t.c2 } },
          { x: ns, y: ns.map(f.supExact), mode: 'lines', name: 'Mₙ exacto', line: { color: t.axis, dash: 'dash' } },
        ]} layout={{ xaxis: { title: 'n', type: 'log' }, yaxis: { title: 'sup|fₙ − f|', type: 'log' } }} />
      </div>
      <Md as="p">{`$${f.tex}$, límite puntual $${f.limitTex}$. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>Mₙ = sup|fₙ − f| (rejilla) para n = {n}</th><td>{coma(M.toPrecision(5))}</td><td className="note">exacto {coma(f.supExact(n).toPrecision(5))}{f.supAttained ? '' : ' (no se alcanza)'}</td></tr>
        <tr><th>Primer n con Mₙ &lt; ε = {coma(eps)}</th><td>{N0 ?? '—'}</td><td className="note">{N0 === null ? (f.uniform ? 'más allá de 100 000' : 'no existe: la convergencia no es uniforme') : 'desde ahí la gráfica queda en la franja'}</td></tr>
        <tr><th>∫ fₙ (Simpson)</th><td>{coma(Ix.toPrecision(6))}</td><td className="note">{f.intExact ? `exacto ${coma(f.intExact(n).toPrecision(6))}; ∫ del límite = ${coma(f.limitInt)}` : ''}</td></tr>
      </tbody></table>
    </div>
  );
}


function DiffWidget() {
  const [fam, setFam] = useState(DIFF_FAMILIES[0].id), t = theme();
  const f = DIFF_FAMILIES.find((d) => d.id === fam)!, tab = useMemo(() => quotientTable(f), [f]);
  const err = (v: number) => (f.deriv === null ? NaN : Math.max(Math.abs(v - f.deriv), 1e-17));
  return (
    <div className="widget">
      <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{DIFF_FAMILIES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></label>
      {f.deriv !== null ? <Plot ariaLabel="error del cociente" height={260} data={[
        { x: tab.map((r) => r.h), y: tab.map((r) => err(r.fwd)), mode: 'lines+markers', name: 'hacia adelante', line: { color: t.c1 } },
        { x: tab.map((r) => r.h), y: tab.map((r) => err(r.ctr)), mode: 'lines+markers', name: 'centrado', line: { color: t.c2 } },
        ...(f.d2 !== null ? [{ x: tab.map((r) => r.h), y: tab.map((r) => Math.abs(f.d2!) * r.h / 2), mode: 'lines', name: '|f″|h/2', line: { color: t.axis, dash: 'dash' } },
          { x: tab.map((r) => r.h), y: tab.map((r) => 2.2e-16 * Math.abs(f.f(f.x0) || 1) / r.h), mode: 'lines', name: 'ε_máq·|f|/h', line: { color: t.c3, dash: 'dot' } }] : []),
      ]} layout={{ xaxis: { title: 'h', type: 'log', autorange: 'reversed' }, yaxis: { title: '|error|', type: 'log' } }} />
        : <Plot ariaLabel="cocientes laterales" height={260} data={[
          { x: tab.map((r) => r.h), y: tab.map((r) => r.fwd), mode: 'lines+markers', name: 'por la derecha', line: { color: t.c1 } },
          { x: tab.map((r) => r.h), y: tab.map((r) => r.bwd), mode: 'lines+markers', name: 'por la izquierda', line: { color: t.c2 } },
          { x: tab.map((r) => r.h), y: tab.map((r) => r.ctr), mode: 'lines+markers', name: 'centrado', line: { color: t.c4 } },
        ]} layout={{ xaxis: { title: 'h', type: 'log', autorange: 'reversed' }, yaxis: { title: 'cociente' } }} />}
      <Md as="p">{`$${f.tex}$. ${f.note}`}</Md>
      <div style={{ overflowX: 'auto' }}><table className="metrics"><thead><tr><th>h</th><th>adelante</th><th>atrás</th><th>centrado</th></tr></thead><tbody>
        {tab.filter((_, i) => i % 2 === 0).map((r) => <tr key={r.h}><td>{r.h.toExponential(0)}</td><td>{coma(r.fwd.toPrecision(9))}</td><td>{coma(r.bwd.toPrecision(9))}</td><td>{coma(r.ctr.toPrecision(9))}</td></tr>)}
      </tbody></table></div>
      {f.deriv !== null && <p className="note">Valor exacto de f′(x₀): {coma(f.deriv.toPrecision(12))}</p>}
    </div>
  );
}

function DarbouxWidget() {
  const [fam, setFam] = useState(R_FAMILIES[0].id), [n, setN] = useState(8), t = theme();
  const f = R_FAMILIES.find((r) => r.id === fam)!, s = useMemo(() => darbouxSums(f, n), [f, n]);
  const ns = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
  const gaps = useMemo(() => ns.map((k) => { const d = darbouxSums(f, k); return d.U - d.L; }), [f]);
  const h = (f.b - f.a) / n, bars = Array.from({ length: n }, (_, k) => { const u = f.a + k * h; return { u, mm: f.infSup(u, u + h) }; });
  const xs = f.id === 'thomae' || f.id === 'dirichlet' ? [] : Array.from({ length: 401 }, (_, i) => f.a + ((f.b - f.a) * i) / 400);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{R_FAMILIES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></label>
        <label className="slider"><span>n = {n}</span><input type="range" min={1} max={64} value={n} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="sumas de Darboux" height={260} data={[
          { x: bars.flatMap((b) => [b.u, b.u + h, null]), y: bars.flatMap((b) => [b.mm[1], b.mm[1], null]), name: 'sup (U)', line: { color: t.c2 }, mode: 'lines' },
          { x: bars.flatMap((b) => [b.u, b.u + h, null]), y: bars.flatMap((b) => [b.mm[0], b.mm[0], null]), name: 'ínf (L)', line: { color: t.c1 }, mode: 'lines' },
          ...(xs.length ? [{ x: xs, y: xs.map(f.f), name: 'f', line: { color: t.axis, width: 1 } }] : []),
        ]} layout={{}} />
        <Plot ariaLabel="U menos L" height={260} data={[{ x: ns, y: gaps.map((g) => Math.max(g, 1e-16)), mode: 'lines+markers', name: 'U − L', line: { color: t.c3 } }, { x: ns, y: ns.map((k) => 1 / k), mode: 'lines', name: '1/n', line: { color: t.axis, dash: 'dash' } }]}
          layout={{ xaxis: { title: 'n', type: 'log' }, yaxis: { title: 'U − L', type: 'log' } }} />
      </div>
      <Md as="p">{`$${f.tex}$ en $[${f.a},\\ ${f.id === 'sen' ? '\\pi' : f.b}]$. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>L(P, f)</th><td>{coma(s.L.toPrecision(8))}</td><td className="note" rowSpan={2}>{f.integral !== null ? `integral exacta ${coma(f.integral.toPrecision(8))}` : 'no integrable: L y U no se acercan'}</td></tr>
        <tr><th>U(P, f)</th><td>{coma(s.U.toPrecision(8))}</td></tr>
        <tr><th>U − L</th><td>{coma((s.U - s.L).toPrecision(6))}</td><td className="note">n = {n}</td></tr>
      </tbody></table>
    </div>
  );
}

function InterchangeWidget() {
  const [fam, setFam] = useState(I_FAMILIES[0].id), [n, setN] = useState(10), t = theme();
  const f = I_FAMILIES.find((r) => r.id === fam)!;
  const xs = useMemo(() => Array.from({ length: 801 }, (_, i) => f.a + ((f.b - f.a) * i) / 800), [f]);
  const st = useMemo(() => interchangeStats(f, n), [f, n]);
  const ns = [1, 2, 4, 8, 16, 32, 64, 128];
  const series = useMemo(() => ns.map((k) => interchangeStats(f, k, 2001)), [f]);
  const cap = (v: number) => Math.max(v, 1e-16);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Sucesión<select value={fam} onChange={(e) => setFam(e.target.value)}>{I_FAMILIES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></label>
        <label className="slider"><span>n = {n}</span><input type="range" min={1} max={100} value={n} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="fn y su derivada" height={260} data={[
          { x: xs, y: xs.map((x) => f.fn(n, x)), name: `f${n}`, line: { color: t.c1 } },
          { x: xs, y: xs.map((x) => f.dfn(n, x)), name: `f${n}′`, line: { color: t.c2, width: 1 }, yaxis: 'y2' },
        ]} layout={{ yaxis2: { overlaying: 'y', side: 'right', showgrid: false }, margin: { l: 56, r: 56, t: 30, b: 44 } }} />
        <Plot ariaLabel="cantidades frente a n" height={260} data={[
          { x: ns, y: series.map((r) => cap(r.supF)), mode: 'lines+markers', name: 'sup|fₙ − f|', line: { color: t.c1 } },
          { x: ns, y: series.map((r) => cap(Math.abs(r.integral - f.intF))), mode: 'lines+markers', name: '|∫fₙ − ∫f|', line: { color: t.c3 } },
          { x: ns, y: series.map((r) => cap(r.supD)), mode: 'lines+markers', name: 'sup|fₙ′ − g|', line: { color: t.c2 } },
        ]} layout={{ xaxis: { title: 'n', type: 'log' }, yaxis: { type: 'log' } }} />
      </div>
      <Md as="p">{`$${f.tex}$. ${f.verdict}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>sup|fₙ − f| (rejilla)</th><td>{coma(st.supF.toPrecision(5))}</td><td className="note">exacto {coma(f.supF(n).toPrecision(5))}</td></tr>
        <tr><th>∫fₙ (Simpson)</th><td>{coma(st.integral.toPrecision(6))}</td><td className="note">exacto {coma(f.intN(n).toPrecision(6))}; ∫f = {coma(f.intF)}</td></tr>
        <tr><th>sup|fₙ′ − g| (rejilla)</th><td>{coma(st.supD.toPrecision(5))}</td><td className="note">{f.supD ? `exacto ${coma(f.supD(n).toPrecision(5))}` : 'las derivadas no convergen uniformemente'}</td></tr>
      </tbody></table>
    </div>
  );
}


function PowerWidget() {
  const [fam, setFam] = useState(P_FAMILIES[1].id), [N, setN] = useState(10), [x0, setX0] = useState(0.5), t = theme();
  const f = P_FAMILIES.find((p) => p.id === fam)!;
  const xs = useMemo(() => Array.from({ length: 301 }, (_, i) => -1.5 + (3 * i) / 300), []);
  const clip = (v: number) => (Math.abs(v) > 5 ? NaN : v);
  const Ns = [1, 2, 4, 8, 16, 32, 64, 128, 200];
  const errs = useMemo(() => Ns.map((k) => Math.abs(powerPartial(f, k, x0) - f.f(x0))), [f, x0]);
  const est = radiusEstimates(f, N);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Serie<select value={fam} onChange={(e) => setFam(e.target.value)}>{P_FAMILIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        <label className="slider"><span>N = {N}</span><input type="range" min={1} max={60} value={N} onChange={(e) => setN(+e.target.value)} /></label>
        <label className="select">punto x<select value={x0} onChange={(e) => setX0(+e.target.value)}>{[0.5, 0.9, 0.99, 1, -0.9, 1.1].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="sumas parciales" height={260} data={[
          { x: xs, y: xs.map((x) => clip(f.f(x))), name: 'f', line: { color: t.axis, dash: 'dash' } },
          { x: xs, y: xs.map((x) => clip(powerPartial(f, N, x))), name: `S${N}`, line: { color: t.c1 } },
        ]} layout={{ yaxis: { range: [-3, 5] }, shapes: Number.isFinite(f.R) ? [-f.R, f.R].map((r) => ({ type: 'line', x0: r, x1: r, y0: -3, y1: 5, line: { color: t.c3, dash: 'dot', width: 1 } })) : [] }} />
        <Plot ariaLabel="error en x" height={260} data={[{ x: Ns, y: errs.map((e) => Math.max(e, 1e-17)), mode: 'lines+markers', name: `|S_N(${coma(x0)}) − f(${coma(x0)})|`, line: { color: t.c2 } }]}
          layout={{ xaxis: { title: 'N', type: 'log' }, yaxis: { type: 'log' } }} />
      </div>
      <Md as="p">{`$${f.tex}$. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>Radio exacto R</th><td>{coma(Number.isFinite(f.R) ? f.R : '∞')}</td><td className="note"></td></tr>
        <tr><th>|aₙ|^(−1/n) con n ≤ {N}</th><td>{Number.isFinite(est.root) ? coma(est.root.toPrecision(5)) : '—'}</td><td className="note">converge a R lentamente</td></tr>
        <tr><th>estimación por cociente</th><td>{Number.isFinite(est.ratio) ? coma(est.ratio.toPrecision(5)) : '—'}</td><td className="note">entre los dos últimos coeficientes no nulos</td></tr>
        <tr><th>S_N({coma(x0)}) con N = {N}</th><td>{coma(powerPartial(f, N, x0).toPrecision(8))}</td><td className="note">f({coma(x0)}) = {Number.isFinite(f.f(x0)) ? coma(f.f(x0).toPrecision(8)) : '—'}</td></tr>
      </tbody></table>
    </div>
  );
}

function CoverWidget() {
  const [fam, setFam] = useState(COVER_FAMILIES[1].id), [k, setK] = useState(2), t = theme();
  const f = COVER_FAMILIES.find((c) => c.id === fam)!, eps = 10 ** -k;
  const g = useMemo(() => greedyCover(f, eps), [f, eps]);
  const table = useMemo(() => [1, 2, 3, 4, 5, 6].map((j) => ({ eps: 10 ** -j, n: greedyCover(f, 10 ** -j).balls.length })), [f]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Recubrimiento<select value={fam} onChange={(e) => setFam(e.target.value)}>{COVER_FAMILIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        {f.open && <label className="slider"><span>ε = 10⁻{k}</span><input type="range" min={1} max={6} value={k} onChange={(e) => setK(+e.target.value)} /></label>}
      </div>
      <Plot ariaLabel="bolas elegidas" height={Math.min(320, 80 + 10 * g.balls.length)} data={g.balls.map(([c, r], i) => ({ x: [c - r, c + r], y: [i, i], mode: 'lines', line: { color: i % 2 ? t.c1 : t.c2, width: 6 }, showlegend: false, hovertemplate: `B(${coma(c.toPrecision(3))}; ${coma(r.toPrecision(3))})<extra></extra>` }))}
        layout={{ xaxis: { range: [Math.min(-0.05, f.a - 0.05), f.b + 0.05], title: 'x' }, yaxis: { title: 'bola n.º', autorange: 'reversed' }, shapes: [{ type: 'rect', x0: f.open ? f.a + eps : f.a, x1: f.b, y0: -0.8, y1: -0.5, fillcolor: t.c3, line: { width: 0 } }] }} />
      <Md as="p">{`$${f.tex}$. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>Bolas usadas</th><td>{g.balls.length}</td><td className="note">{g.complete ? 'recubrimiento completo' : 'no se pudo completar'}</td></tr>
        {f.open && <tr><th>Bolas para cubrir [ε, 1]</th><td colSpan={2}>{table.map((r) => `ε = 1e${Math.round(Math.log10(r.eps))}: ${r.n}`).join('; ')}</td></tr>}
      </tbody></table>
    </div>
  );
}

function FixedPointWidget() {
  const [fam, setFam] = useState(FP_FAMILIES[0].id), [n, setN] = useState(30), [h, setH] = useState(0.5), t = theme();
  const f = FP_FAMILIES.find((p) => p.id === fam)!, xs = useMemo(() => iterateFP(f, n), [f, n]);
  const ks = xs.map((_, i) => i);
  const c = Math.abs(xs[1] - xs[0]);
  const pic = useMemo(() => picardExp(h, 12), [h]);
  const fact = (k: number) => { let p = 1; for (let j = 2; j <= k; j++) p *= j; return p; };
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{FP_FAMILIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        <label className="slider"><span>iteraciones = {n}</span><input type="range" min={5} max={100} value={n} onChange={(e) => setN(+e.target.value)} /></label>
        <label className="select">Picard: h<select value={h} onChange={(e) => setH(+e.target.value)}>{[0.25, 0.5, 0.9, 2].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="iteraciones" height={260} data={f.fixed !== null ? [
          { x: ks, y: xs.map((v) => Math.max(Math.abs(v - f.fixed!), 1e-17)), mode: 'lines+markers', name: '|xₙ − p|', line: { color: t.c1 } },
          ...(f.alpha !== null ? [{ x: ks, y: ks.map((k) => (f.alpha! ** k / (1 - f.alpha!)) * c), mode: 'lines', name: 'cota de Banach', line: { color: t.axis, dash: 'dash' } }] : []),
        ] : [{ x: ks, y: xs, mode: 'lines+markers', name: 'xₙ', line: { color: t.c1 } }]} layout={{ xaxis: { title: 'n' }, yaxis: f.fixed !== null ? { type: 'log' } : {} }} />
        <Plot ariaLabel="Picard" height={260} data={[
          { x: pic.map((_, k) => k), y: pic.map((e) => Math.max(e, 1e-17)), mode: 'lines+markers', name: 'error de Picard', line: { color: t.c2 } },
          { x: pic.map((_, k) => k), y: pic.map((_, k) => (h ** (k + 1) / fact(k + 1)) * Math.exp(h)), mode: 'lines', name: 'hᵏ⁺¹eʰ/(k+1)!', line: { color: t.axis, dash: 'dash' } },
        ]} layout={{ xaxis: { title: 'k (iteración de Picard)' }, yaxis: { type: 'log' } }} />
      </div>
      <Md as="p">{`$${f.tex}$. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>xₙ tras {n} iteraciones</th><td>{coma(xs[n].toPrecision(12))}</td><td className="note">{f.fixed !== null ? `punto fijo ${coma(f.fixed.toPrecision(12))}` : 'no hay punto fijo en el espacio'}</td></tr>
        {f.alpha !== null && f.fixed !== null && <tr><th>cota de Banach para n = {n}</th><td>{coma(((f.alpha ** n / (1 - f.alpha)) * c).toExponential(3))}</td><td className="note">error real {coma(Math.abs(xs[n] - f.fixed).toExponential(3))}</td></tr>}
        <tr><th>Picard, y′ = y en [0, {coma(h)}]: error tras 3 iteraciones</th><td>{coma(pic[3].toExponential(3))}</td><td className="note">cota {coma(((h ** 4 / 24) * Math.exp(h)).toExponential(3))}</td></tr>
      </tbody></table>
    </div>
  );
}


function ApproxWidget() {
  const [mode, setMode] = useState<'fejer' | 'bernstein'>('fejer'), [fid, setFid] = useState(FEJER_FAMILIES[1].id), [bid, setBid] = useState(B_FAMILIES[1].id), [N, setN] = useState(16), t = theme();
  const ff = FEJER_FAMILIES.find((f) => f.id === fid)!, bf = B_FAMILIES.find((f) => f.id === bid)!;
  const xs = useMemo(() => (mode === 'fejer' ? Array.from({ length: 801 }, (_, i) => -Math.PI + (2 * Math.PI * i) / 800) : Array.from({ length: 401 }, (_, i) => i / 400)), [mode]);
  const data = useMemo(() => {
    if (mode === 'fejer') {
      const S = xs.map((x) => fourierApprox(ff, N, x, false)), C = xs.map((x) => fourierApprox(ff, N, x, true));
      return { S, C, f: xs.map(ff.f), errS: Math.max(...xs.map((x, i) => Math.abs(S[i] - ff.f(x)))), errC: Math.max(...xs.map((x, i) => Math.abs(C[i] - ff.f(x)))), maxS: Math.max(...S), maxC: Math.max(...C) };
    }
    const B = xs.map((x) => bernstein(bf.f, N, x));
    return { B, f: xs.map(bf.f), errB: Math.max(...xs.map((x, i) => Math.abs(B[i] - bf.f(x)))) };
  }, [mode, ff, bf, N, xs]);
  const ks = useMemo(() => Array.from({ length: 601 }, (_, i) => -Math.PI + (2 * Math.PI * i) / 600), []);
  const bns = [4, 8, 16, 32, 64, 128, 256];
  const bErr = useMemo(() => (mode === 'bernstein' ? bns.map((n) => Math.max(...Array.from({ length: 201 }, (_, i) => Math.abs(bernstein(bf.f, n, i / 200) - bf.f(i / 200))))) : []), [mode, bf]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Método<select value={mode} onChange={(e) => setMode(e.target.value as 'fejer' | 'bernstein')}><option value="fejer">Fourier: Sₙ y Fejér σₙ</option><option value="bernstein">Bernstein Bₙ</option></select></label>
        {mode === 'fejer' ? <label className="select">Función<select value={fid} onChange={(e) => setFid(e.target.value)}>{FEJER_FAMILIES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
          : <label className="select">Función en [0, 1]<select value={bid} onChange={(e) => setBid(e.target.value)}>{B_FAMILIES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>}
        <label className="slider"><span>{mode === 'fejer' ? 'N' : 'n'} = {N}</span><input type="range" min={1} max={mode === 'fejer' ? 100 : 400} value={N} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="aproximaciones" height={260} data={mode === 'fejer' ? [
          { x: xs, y: data.f, name: 'f', line: { color: t.axis, dash: 'dash' } },
          { x: xs, y: data.S!, name: `S${N}`, line: { color: t.c1, width: 1 } },
          { x: xs, y: data.C!, name: `σ${N}`, line: { color: t.c2 } },
        ] : [{ x: xs, y: data.f, name: 'f', line: { color: t.axis, dash: 'dash' } }, { x: xs, y: data.B!, name: `B${N}f`, line: { color: t.c2 } }]} layout={{}} />
        {mode === 'fejer' ? <Plot ariaLabel="núcleos" height={260} data={[
          { x: ks, y: ks.map((x) => dirichletKernel(N, x)), name: `Dirichlet D${N}`, line: { color: t.c1, width: 1 } },
          { x: ks, y: ks.map((x) => fejerKernel(N, x)), name: `Fejér F${N}`, line: { color: t.c2 } },
        ]} layout={{}} />
          : <Plot ariaLabel="error de Bernstein" height={260} data={[
            { x: bns, y: bErr, mode: 'lines+markers', name: 'error máximo', line: { color: t.c2 } },
            { x: [4, 256], y: [1 / 16, 1 / 1024], mode: 'lines', name: '1/(4n)', line: { color: t.axis, dash: 'dash' } },
            { x: [4, 256], y: [1 / Math.sqrt(8 * Math.PI), 1 / Math.sqrt(512 * Math.PI)], mode: 'lines', name: '1/√(2πn)', line: { color: t.c3, dash: 'dot' } },
          ]} layout={{ xaxis: { title: 'n', type: 'log' }, yaxis: { type: 'log' } }} />}
      </div>
      <Md as="p">{mode === 'fejer' ? `$${ff.tex}$. ${ff.note}` : `$${bf.tex}$. ${bf.note}`}</Md>
      <table className="metrics"><tbody>
        {mode === 'fejer' ? <>
          <tr><th>máx |S_N f − f|</th><td>{coma(data.errS!.toPrecision(4))}</td><td className="note">máx S_N f = {coma(data.maxS!.toPrecision(5))}</td></tr>
          <tr><th>máx |σ_N f − f|</th><td>{coma(data.errC!.toPrecision(4))}</td><td className="note">máx σ_N f = {coma(data.maxC!.toPrecision(5))}</td></tr>
        </> : <tr><th>máx |B_n f − f|</th><td>{coma(data.errB!.toPrecision(4))}</td><td className="note">n = {N}</td></tr>}
      </tbody></table>
    </div>
  );
}


function NullSetWidget() {
  const [k, setK] = useState(2), [N, setN] = useState(200), [n, setN2] = useState(4), t = theme();
  const eps = 10 ** -k;
  const iv = useMemo(() => coverRationals(eps, N), [eps, N]);
  const len = useMemo(() => unionLength(iv, 0, 1), [iv]);
  const total = eps * (1 - 2 ** -N);
  const cs = useMemo(() => cantorStage(n), [n]);
  const shown = iv.slice(0, 60);
  return (
    <div className="widget">
      <div className="row3">
        <label className="slider"><span>ε = 10⁻{k}</span><input type="range" min={1} max={4} value={k} onChange={(e) => setK(+e.target.value)} /></label>
        <label className="slider"><span>racionales N = {N}</span><input type="range" min={10} max={2000} step={10} value={N} onChange={(e) => setN(+e.target.value)} /></label>
        <label className="slider"><span>Cantor, etapa n = {n}</span><input type="range" min={0} max={10} value={n} onChange={(e) => setN2(+e.target.value)} /></label>
      </div>
      <Plot ariaLabel="recubrimientos" height={220} data={[
        ...shown.map(([a, b], i) => ({ x: [Math.max(a, 0), Math.min(b, 1)], y: [1, 1], mode: 'lines', line: { color: t.c1, width: 10 }, showlegend: i === 0, name: 'intervalos (60 primeros) que cubren ℚ' })),
        ...cs.map(([a, b], i) => ({ x: [a, b], y: [0, 0], mode: 'lines', line: { color: t.c2, width: 10 }, showlegend: i === 0, name: `Cantor, etapa ${n}` })),
      ]} layout={{ xaxis: { range: [-0.02, 1.02] }, yaxis: { range: [-0.6, 1.6], showticklabels: false } }} />
      <table className="metrics"><tbody>
        <tr><th>Suma de longitudes (racionales)</th><td>{coma(total.toPrecision(5))}</td><td className="note">&lt; ε = {coma(eps)}</td></tr>
        <tr><th>Medida de la unión en [0, 1]</th><td>{coma(len.toPrecision(5))}</td><td className="note">queda sin cubrir {coma((1 - len).toPrecision(5))} de [0, 1]</td></tr>
        <tr><th>Cantor: longitud de la etapa {n}</th><td>{(2 / 3) ** n < 1e-4 ? coma(((2 / 3) ** n).toExponential(3)) : coma(((2 / 3) ** n).toPrecision(5))}</td><td className="note">{cs.length} intervalos de longitud 3⁻{n}</td></tr>
      </tbody></table>
    </div>
  );
}

function LayerWidget() {
  const [fid, setFid] = useState(L_FAMILIES[2].id), [h, setH] = useState(0.05), [Y, setY] = useState(10), t = theme();
  const f = L_FAMILIES.find((l) => l.id === fid)!;
  const K = Math.round(Y / h), S = useMemo(() => layerSum(f, h, K), [f, h, K]);
  const ys = Array.from({ length: 300 }, (_, i) => (Y * i) / 299);
  const xs = Array.from({ length: 400 }, (_, i) => (i + 0.5) / 400);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fid} onChange={(e) => setFid(e.target.value)}>{L_FAMILIES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
        <label className="select">paso h<select value={h} onChange={(e) => setH(+e.target.value)}>{[0.2, 0.05, 0.01, 0.001].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">altura Y<select value={Y} onChange={(e) => setY(+e.target.value)}>{[1, 2, 10, 100, 1000].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="función" height={240} data={[{ x: xs, y: f.id === 'dirichlet' ? xs.map(() => 0) : xs.map(f.f), line: { color: t.c1 }, name: 'f' }]} layout={{ yaxis: { range: [0, Math.min(Y, 12)] }, title: { text: f.id === 'dirichlet' ? 'f = 𝟏_ℚ (no se puede dibujar)' : 'f', font: { size: 12 } } }} />
        <Plot ariaLabel="distribución" height={240} data={[{ x: ys, y: ys.map(f.dist), line: { color: t.c2 }, name: 'λ(y) = |{f > y}|', fill: 'tozeroy' }]} layout={{ xaxis: { title: 'y' } }} />
      </div>
      <Md as="p">{`$${f.tex}$. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>Suma por capas Σ h·λ(kh), k h ≤ Y</th><td>{coma(S.toPrecision(7))}</td><td className="note">integral exacta {coma(f.integral.toPrecision(7))}</td></tr>
        <tr><th>Sumas de Riemann</th><td colSpan={2}>{f.riemann ? 'existen y convergen al mismo valor' : f.bounded ? 'U = 1 y L = 0 para toda partición: no integrable Riemann' : 'U(P) = ∞ para toda partición: no integrable Riemann (sólo impropia)'}</td></tr>
      </tbody></table>
    </div>
  );
}

function ConvergenceWidget() {
  const [fid, setFid] = useState(C_FAMILIES[2].id), [n, setN] = useState(5), t = theme();
  const f = C_FAMILIES.find((c) => c.id === fid)!;
  const xs = useMemo(() => Array.from({ length: 1201 }, (_, i) => f.a + ((f.b - f.a) * (i + 0.5)) / 1201), [f]);
  const ns = Array.from({ length: 30 }, (_, i) => i + 1);
  const env = f.envelope(n);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Sucesión<select value={fid} onChange={(e) => setFid(e.target.value)}>{C_FAMILIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label className="slider"><span>n = {n}</span><input type="range" min={1} max={30} value={n} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="fn" height={240} data={[
          { x: xs, y: xs.map((x) => Math.min(f.f(x), 12)), name: 'límite', line: { color: t.axis, dash: 'dash' } },
          { x: xs, y: xs.map((x) => Math.min(f.fn(n, x), 40)), name: `f${n}`, line: { color: t.c1 } },
        ]} layout={{}} />
        <Plot ariaLabel="integrales" height={240} data={[
          { x: ns, y: ns.map(f.intN), mode: 'lines+markers', name: '∫fₙ', line: { color: t.c1 } },
          { x: ns, y: ns.map(() => f.intF), mode: 'lines', name: '∫ lím fₙ', line: { color: t.axis, dash: 'dash' } },
          { x: ns, y: ns.map((k) => f.envelope(k) ?? NaN), mode: 'lines', name: '∫ envolvente sup f_k (k ≤ n)', line: { color: t.c3, dash: 'dot' } },
        ]} layout={{ xaxis: { title: 'n' } }} />
      </div>
      <Md as="p">{`$${f.tex}$ — **${f.theorem}**. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>∫fₙ</th><td>{coma(f.intN(n).toPrecision(6))}</td><td className="note">∫ del límite = {coma(f.intF)}</td></tr>
        <tr><th>∫ envolvente sup f_k (k ≤ n)</th><td>{env === null ? '—' : coma(env.toPrecision(6))}</td><td className="note">{f.id === 'pico' || f.id === 'escapa' ? 'crece sin cota con n: no hay dominante integrable' : 'acotada en n: la envolvente total es una dominante integrable'}</td></tr>
      </tbody></table>
    </div>
  );
}


function FubiniWidget() {
  const [fid, setFid] = useState(FUB_FAMILIES[0].id), [k, setK] = useState(3), [N, setN] = useState(20), t = theme();
  const f = FUB_FAMILIES.find((u) => u.id === fid)!;
  const yx = useMemo(() => iterated(f, 'yx'), [f]), xy = useMemo(() => iterated(f, 'xy'), [f]);
  const deltas = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6];
  const absI = useMemo(() => deltas.map(absIntegralAntisym), []);
  const ds = doubleSeriesOrders(N);
  const g = 41, zs = useMemo(() => Array.from({ length: g }, (_, j) => Array.from({ length: g }, (_, i) => { const x = f.a + ((f.b - f.a) * (i + 0.5)) / g, y = f.a + ((f.b - f.a) * (j + 0.5)) / g; const v = f.f(x, y); return Math.max(-20, Math.min(20, v)); })), [f]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fid} onChange={(e) => setFid(e.target.value)}>{FUB_FAMILIES.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}</select></label>
        <label className="slider"><span>δ = 10⁻{k}</span><input type="range" min={1} max={6} value={k} onChange={(e) => setK(+e.target.value)} /></label>
        <label className="slider"><span>serie doble: N = {N}</span><input type="range" min={1} max={200} value={N} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="mapa de f" height={260} data={[{ type: 'heatmap', z: zs, colorscale: 'RdBu', zmid: 0, showscale: false }]} layout={{ xaxis: { showticklabels: false }, yaxis: { showticklabels: false, scaleanchor: 'x' } }} />
        <Plot ariaLabel="integral de |f|" height={260} data={[{ x: deltas, y: absI, mode: 'lines+markers', name: '∫∫|f| fuera de B(0, δ)', line: { color: t.c2 } }, { x: deltas, y: deltas.map((d) => Math.log(1 / d)), mode: 'lines', name: 'ln(1/δ)', line: { color: t.axis, dash: 'dash' } }]}
          layout={{ xaxis: { title: 'δ', type: 'log', autorange: 'reversed' }, title: { text: 'ejemplo antisimétrico', font: { size: 12 } } }} />
      </div>
      <Md as="p">{`$${f.tex}$. ${f.note}`}</Md>
      <table className="metrics"><tbody>
        <tr><th>∫(∫ f dy) dx</th><td>{coma(yx.toPrecision(8))}</td><td className="note">exacto {coma(f.iterYX.toPrecision(8))}</td></tr>
        <tr><th>∫(∫ f dx) dy</th><td>{coma(xy.toPrecision(8))}</td><td className="note">exacto {coma(f.iterXY.toPrecision(8))}</td></tr>
        <tr><th>∫∫|f| fuera del disco de radio δ = 10⁻{k} (antisimétrica)</th><td>{coma(absIntegralAntisym(10 ** -k).toPrecision(5))}</td><td className="note">crece como ln(1/δ): f ∉ L</td></tr>
        <tr><th>Serie doble aₙₙ = 1, aₙ,ₙ₊₁ = −1 (N = {N})</th><td colSpan={2}>por filas: {ds.rowsFirst}; por columnas: {ds.colsFirst}</td></tr>
      </tbody></table>
    </div>
  );
}

function NormsWidget() {
  const ps = [1, 1.5, 2, 4, Infinity];
  const [p, setP] = useState(1), [q, setQ] = useState(2), [n, setN] = useState(4), [A, setA] = useState([[1, 2], [0, 1]]), t = theme();
  const C = normConstant(p, q, n), S = useMemo(() => sampledRatio(p, q, n), [p, q, n]);
  const ns = [1, 2, 4, 8, 16, 32, 64, 128];
  const on = useMemo(() => operatorNorms(A), [A]);
  const setEntry = (i: number, j: number, v: number) => setA(A.map((r, ii) => r.map((x, jj) => (ii === i && jj === j ? v : x))));
  const fp = (v: number) => (v === Infinity ? '∞' : coma(v));
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">p<select value={p} onChange={(e) => setP(+e.target.value)}>{ps.map((v) => <option key={v} value={v}>{fp(v)}</option>)}</select></label>
        <label className="select">q<select value={q} onChange={(e) => setQ(+e.target.value)}>{ps.map((v) => <option key={v} value={v}>{fp(v)}</option>)}</select></label>
        <label className="slider"><span>dimensión n = {n}</span><input type="range" min={1} max={64} value={n} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <Plot ariaLabel="constante frente a n" height={220} data={[{ x: ns, y: ns.map((k) => normConstant(p, q, k)), mode: 'lines+markers', name: `C(n) en ‖x‖_${fp(p)} ≤ C‖x‖_${fp(q)}`, line: { color: t.c2 } }]} layout={{ xaxis: { title: 'n', type: 'log' }, yaxis: { type: 'log' } }} />
      <table className="metrics"><tbody>
        <tr><th>Constante exacta n^(1/p − 1/q)</th><td>{coma(C.toPrecision(6))}</td><td className="note">máximo muestreado {coma(S.toPrecision(6))}</td></tr>
      </tbody></table>
      <div className="row3">{[0, 1].flatMap((i) => [0, 1].map((j) => <label key={`${i}${j}`} className="select">a{i + 1}{j + 1}<select value={A[i][j]} onChange={(e) => setEntry(i, j, +e.target.value)}>{[-3, -2, -1, 0, 1, 2, 3].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>))}</div>
      <table className="metrics"><thead><tr><th>norma</th><th>exacta</th><th>muestreada</th></tr></thead><tbody>
        <tr><td>‖A‖₁ (columnas)</td><td>{coma(on.n1.toPrecision(6))}</td><td>{coma(on.s1.toPrecision(6))}</td></tr>
        <tr><td>‖A‖₂ (valor singular)</td><td>{coma(on.n2.toPrecision(6))}</td><td>{coma(on.s2.toPrecision(6))}</td></tr>
        <tr><td>‖A‖∞ (filas)</td><td>{coma(on.ninf.toPrecision(6))}</td><td>{coma(on.sinf.toPrecision(6))}</td></tr>
      </tbody></table>
    </div>
  );
}

function LpWidget() {
  const [a, setA] = useState(0.5), [p, setP] = useState(1), [alpha, setAlpha] = useState(0.25), [beta, setBeta] = useState(0.25), [hp, setHp] = useState(2), t = theme();
  const ns = [1, 10, 100, 1e3, 1e4, 1e5, 1e6];
  const vals = ns.map((n) => truncPowerIntegral(a, p, n));
  const lim = a * p < 1 ? 1 / (1 - a * p) : Infinity;
  const h = holderPowers(alpha, beta, hp);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">a (en x^−a)<select value={a} onChange={(e) => setA(+e.target.value)}>{[0.25, 1 / 3, 0.5, 0.75, 1].map((v) => <option key={v} value={v}>{coma(v.toPrecision(3))}</option>)}</select></label>
        <label className="select">p<select value={p} onChange={(e) => setP(+e.target.value)}>{[1, 1.5, 2, 3, 4].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <Plot ariaLabel="integrales truncadas" height={220} data={[{ x: ns, y: vals, mode: 'lines+markers', name: '∫ min(n, x^−a)ᵖ', line: { color: t.c1 } }, ...(Number.isFinite(lim) ? [{ x: ns, y: ns.map(() => lim), mode: 'lines', name: '1/(1 − ap)', line: { color: t.axis, dash: 'dash' } }] : [])]}
        layout={{ xaxis: { title: 'n', type: 'log' }, yaxis: { type: 'log' } }} />
      <table className="metrics"><tbody>
        <tr><th>a·p</th><td>{coma((a * p).toPrecision(4))}</td><td className="note">{a * p < 1 ? `x^−a ∈ Lᵖ, ‖x^−a‖ₚᵖ = ${coma(lim.toPrecision(5))}` : 'x^−a ∉ Lᵖ: las truncadas crecen sin cota'}</td></tr>
      </tbody></table>
      <div className="row3">
        <label className="select">Hölder: α (f = x^−α)<select value={alpha} onChange={(e) => setAlpha(+e.target.value)}>{[0, 0.1, 0.25, 0.4].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">β (g = x^−β)<select value={beta} onChange={(e) => setBeta(+e.target.value)}>{[0, 0.1, 0.25, 0.4].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">p (q = p/(p − 1))<select value={hp} onChange={(e) => setHp(+e.target.value)}>{[1.25, 1.5, 2, 3, 5].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <table className="metrics"><tbody>
        <tr><th>∫ f g</th><td>{coma(h.lhs.toPrecision(6))}</td><td className="note">q = {coma(h.q.toPrecision(4))}</td></tr>
        <tr><th>‖f‖ₚ ‖g‖_q</th><td>{h.valid ? coma(h.rhs.toPrecision(6)) : '∞'}</td><td className="note">{h.valid ? `cociente ${coma((h.lhs / h.rhs).toPrecision(6))} (= 1 si αp = βq)` : 'f ∉ Lᵖ o g ∉ L^q: Hölder no aplica'}</td></tr>
      </tbody></table>
    </div>
  );
}

function HilbertWidget() {
  const [fam, setFam] = useState('exp'), [n, setN] = useState(3), t = theme();
  const f = H_FAMILIES.find((h) => h.id === fam)!;
  const xs = useMemo(() => Array.from({ length: 401 }, (_, i) => -1 + i / 200), []);
  const best = useMemo(() => bestPolyApprox(f, n), [f, n]);
  const errs = useMemo(() => Array.from({ length: 21 }, (_, k) => bestPolyApprox(f, k, 4001).err2), [f]);
  const taylorErr = useMemo(() => f.taylor ? Array.from({ length: 21 }, (_, k) => { const c = f.taylor!(k); return integralSimpson((x) => (f.f(x) - c.reduceRight((a, b) => a * x + b, 0)) ** 2, -1, 1, 4001); }) : null, [f]);
  const basis = useMemo(() => gramSchmidtMonomials(4), []);
  const tc = f.taylor ? f.taylor(n) : null;
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{H_FAMILIES.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}</select></label>
        <label className="select">Grado n<select value={n} onChange={(e) => setN(+e.target.value)}>{[0, 1, 2, 3, 4, 6, 8, 12, 16, 20].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Md as="span">{f.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="función y mejor aproximación" height={240} data={[
          { x: xs, y: xs.map(f.f), mode: 'lines', name: f.label, line: { color: t.axis } },
          { x: xs, y: xs.map(best.approx), mode: 'lines', name: `proyección grado ${n}`, line: { color: t.c1 } },
          ...(tc ? [{ x: xs, y: xs.map((x) => tc.reduceRight((a, b) => a * x + b, 0)), mode: 'lines', name: `Taylor grado ${n}`, line: { color: t.c3, dash: 'dot' } }] : [])]}
          layout={{ xaxis: { title: 'x' } }} />
        <Plot ariaLabel="error cuadrático según el grado" height={240} data={[
          { x: errs.map((_, k) => k), y: errs.map((e) => (e > 1e-13 ? e : null)), mode: 'lines+markers', name: '‖f − Pₙf‖²', line: { color: t.c1 } },
          ...(taylorErr ? [{ x: taylorErr.map((_, k) => k), y: taylorErr.map((e) => (e > 1e-13 ? e : null)), mode: 'lines+markers', name: '‖f − Tₙf‖²', line: { color: t.c3, dash: 'dot' } }] : [])]}
          layout={{ xaxis: { title: 'grado' }, yaxis: { type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>‖f‖²</th><td>{coma(f.norm2.toPrecision(6))}</td><td className="note">exacto</td></tr>
        <tr><th>Σ|⟨f, eₖ⟩|², k ≤ {n}</th><td>{coma((f.norm2 - best.err2).toPrecision(6))}</td><td className="note">Bessel: nunca supera ‖f‖²</td></tr>
        <tr><th>error² de la proyección</th><td>{best.err2 < 1e-10 ? '< 10⁻¹⁰' : coma(best.err2.toExponential(3))}</td><td className="note">{best.err2 < 1e-10 ? 'por debajo de la precisión de la cuadratura; ' : ''}{taylorErr ? `Taylor del mismo grado: ${coma(taylorErr[Math.min(n, 20)].toExponential(3))}` : 'sin Taylor en 0'}</td></tr>
      </tbody></table>
      <p className="note">Base de Gram–Schmidt (proporcional a Legendre): {basis.slice(0, 3).map((e, k) => <Tex key={k} tex={`e_${k}=${e.map((c, i) => Math.abs(c) < 1e-12 ? '' : `${c >= 0 && e.slice(0, i).some((d) => Math.abs(d) >= 1e-12) ? '+' : ''}${c.toFixed(4)}${i ? (i === 1 ? 'x' : `x^${i}`) : ''}`).join('')}` + (k < 2 ? ',\\ ' : '')} />)}</p>
    </div>
  );
}

function ParsevalWidget() {
  const [fam, setFam] = useState('sierra'), [N, setN] = useState(10), t = theme();
  const f = PV_FAMILIES.find((p) => p.id === fam)!;
  const xs = useMemo(() => Array.from({ length: 801 }, (_, i) => -Math.PI + (i + 0.5) * (2 * Math.PI) / 801), []);
  const Ns = [1, 2, 4, 8, 16, 32, 64, 128, 256];
  const rows = useMemo(() => Ns.map((m) => ({ m, l2: Math.sqrt(Math.max(parsevalPartial(f, m).err2, 0)), sup: supErrorFourier(f, m, 2001) })), [f]);
  const pp = parsevalPartial(f, N);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{PV_FAMILIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        <label className="select">N<select value={N} onChange={(e) => setN(+e.target.value)}>{[1, 3, 5, 10, 20, 50, 100].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />. <Md as="span">{f.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="función y suma parcial" height={240} data={[
          { x: xs, y: xs.map(f.f), mode: 'lines', name: 'f', line: { color: t.axis } },
          { x: xs, y: xs.map((x) => f.S(N, x)), mode: 'lines', name: `S_${N}f`, line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'x' } }} />
        <Plot ariaLabel="error L2 y error uniforme" height={240} data={[
          { x: rows.map((r) => r.m), y: rows.map((r) => r.l2), mode: 'lines+markers', name: '‖f − S_Nf‖₂', line: { color: t.c1 } },
          { x: rows.map((r) => r.m), y: rows.map((r) => r.sup), mode: 'lines+markers', name: 'máx |f − S_Nf|', line: { color: t.c3, dash: 'dot' } }]}
          layout={{ xaxis: { title: 'N', type: 'log' }, yaxis: { type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>‖f‖₂²</th><td>{coma(f.norm2.toPrecision(8))}</td><td className="note"><Tex tex={f.identity} /></td></tr>
        <tr><th>Σ |f̂(n)|², |n| ≤ N</th><td>{coma(pp.sum.toPrecision(8))}</td><td className="note">suma parcial de Parseval</td></tr>
        <tr><th>‖f − S_Nf‖₂²</th><td>{coma(pp.err2.toExponential(3))}</td><td className="note">= cola Σ |f̂(n)|², |n| {'>'} N</td></tr>
      </tbody></table>
    </div>
  );
}

function KernelsWidget() {
  const [N, setN] = useState(8), [fam, setFam] = useState('cuadrada'), [x0, setX0] = useState(0), t = theme();
  const f = FEJER_FAMILIES.find((q) => q.id === fam)!;
  const xs = useMemo(() => Array.from({ length: 801 }, (_, i) => -Math.PI + (i * 2 * Math.PI) / 800), []);
  const Ls = useMemo(() => [1, 2, 4, 8, 16, 32, 64, 128].map((n) => ({ n, L: lebesgueConstant(n) })), []);
  const g = useMemo(() => gibbsPeak(N % 2 ? N : N + 1), [N]);
  const Ns = [2, 4, 8, 16, 32, 64, 128, 256];
  const pts = useMemo(() => Ns.map((n) => ({ n, S: fourierApprox(f, n, x0, false), C: fourierApprox(f, n, x0, true) })), [f, x0]);
  const fstar = (() => { const e = 1e-9; return (f.f(x0 + e) + f.f(x0 - e)) / 2; })();
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">N<select value={N} onChange={(e) => setN(+e.target.value)}>{[1, 2, 4, 8, 16, 32].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{FEJER_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Punto x₀<select value={x0} onChange={(e) => setX0(+e.target.value)}>{[[0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π'], [1, '1']].map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="núcleos de Dirichlet y Fejér" height={240} data={[
          { x: xs, y: xs.map((x) => dirichletKernel(N, x)), mode: 'lines', name: `D_${N}`, line: { color: t.c3 } },
          { x: xs, y: xs.map((x) => fejerKernel(N, x)), mode: 'lines', name: `F_${N}`, line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'x' } }} />
        <Plot ariaLabel="sumas parciales y medias de Fejér en x0" height={240} data={[
          { x: pts.map((p) => p.n), y: pts.map((p) => p.S), mode: 'lines+markers', name: 'S_Nf(x₀)', line: { color: t.c3 } },
          { x: pts.map((p) => p.n), y: pts.map((p) => p.C), mode: 'lines+markers', name: 'σ_Nf(x₀)', line: { color: t.c1 } },
          { x: [2, 256], y: [fstar, fstar], mode: 'lines', name: 'f*(x₀)', line: { color: t.axis, dash: 'dash' } }]}
          layout={{ xaxis: { title: 'N', type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>N</th><td>L_N</td><td>(4/π²) ln N</td><td className="note">L_N − L_(N/2) → 0,281</td></tr>
        {Ls.map((r, i) => <tr key={r.n}><th>{r.n}</th><td>{coma(r.L.toFixed(3))}</td><td>{coma(((4 / Math.PI ** 2) * Math.log(r.n)).toFixed(3))}</td><td className="note">{i ? coma((r.L - Ls[i - 1].L).toFixed(3)) : '—'}</td></tr>)}
      </tbody></table>
      <table className="metrics"><tbody>
        <tr><th>pico de S_{N % 2 ? N : N + 1}(sgn)</th><td>{coma(g.peak.toFixed(5))}</td><td className="note">en x ≈ {coma(g.at.toFixed(4))}; límite (2/π)·Si(π) = {coma(GIBBS_LIMIT.toFixed(5))}</td></tr>
        <tr><th>f*(x₀)</th><td>{coma(fstar.toFixed(5))}</td><td className="note">S_256f(x₀) = {coma(pts[pts.length - 1].S.toFixed(5))}, σ_256f(x₀) = {coma(pts[pts.length - 1].C.toFixed(5))}</td></tr>
      </tbody></table>
    </div>
  );
}

function TransformWidget() {
  const [fam, setFam] = useState('caja'), [R, setR] = useState(10), [delta, setDelta] = useState(0.001), t = theme();
  const f = FT_FAMILIES.find((q) => q.id === fam)!;
  const xis = useMemo(() => Array.from({ length: 241 }, (_, i) => -6 + i * 0.05), []);
  const xs = useMemo(() => Array.from({ length: 161 }, (_, i) => -1.5 + i * 0.01875), []);
  const numErr = useMemo(() => Math.max(...[0, 0.37, 1.3, 2.9, 5.5].map((x) => Math.abs(numericHat(f, x) - f.hat(x)))), [f]);
  const dec = useMemo(() => [1, 2, 4, 8, 16, 32, 64].map((x) => ({ x: x + 0.5, h: Math.abs(f.hat(x + 0.5)) })), [f]);
  const trunc = useMemo(() => xs.map((x) => truncatedInversion(f, x, R, 6001)), [f, R, xs]);
  const gauss = useMemo(() => xs.map((x) => gaussInversion(f, x, delta, 6001)), [f, delta, xs]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{FT_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">R (truncada)<select value={R} onChange={(e) => setR(+e.target.value)}>{[2, 5, 10, 20, 40].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">δ (Gauss)<select value={delta} onChange={(e) => setDelta(+e.target.value)}>{[0.1, 0.01, 0.001, 0.0001].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />, <Tex tex={f.hatTex} />. <Md as="span">{f.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="transformada exacta" height={240} data={[{ x: xis, y: xis.map(f.hat), mode: 'lines', name: 'f̂(ξ)', line: { color: t.c1 } }]} layout={{ xaxis: { title: 'ξ' } }} />
        <Plot ariaLabel="reconstrucción truncada y con Gauss" height={240} data={[
          { x: xs, y: xs.map(f.f), mode: 'lines', name: 'f', line: { color: t.axis } },
          { x: xs, y: trunc, mode: 'lines', name: `truncada, R = ${coma(R)}`, line: { color: t.c3 } },
          { x: xs, y: gauss, mode: 'lines', name: `Gauss δ = ${coma(delta)}`, line: { color: t.c1, dash: 'dot' } }]}
          layout={{ xaxis: { title: 'x' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>error de cuadratura</th><td>{coma(numErr.toExponential(2))}</td><td className="note">máx |f̂ numérica − exacta| en 5 frecuencias</td></tr>
        <tr><th>|f̂| en ξ = 1,5 · 8,5 · 64,5</th><td>{[dec[0], dec[3], dec[6]].map((d) => coma(d.h.toExponential(2))).join(' · ')}</td><td className="note">decaimiento {f.decay}</td></tr>
        <tr><th>máx truncada / máx Gauss</th><td>{coma(Math.max(...trunc).toFixed(4))} / {coma(Math.max(...gauss).toFixed(4))}</td><td className="note">máx f = {coma(Math.max(...xs.map(f.f)).toFixed(4))}; {Math.max(...trunc) > Math.max(...xs.map(f.f)) + 0.02 ? 'la truncada sobrepasa: Gibbs' : 'sin sobrepico apreciable'}</td></tr>
      </tbody></table>
    </div>
  );
}

function PlancherelWidget() {
  const [fam, setFam] = useState('caja'), [hz, setHz] = useState('gauss'), [a, setA] = useState(1), t = theme();
  const f = FT_FAMILIES.find((q) => q.id === fam)!, h = HZ_FAMILIES.find((q) => q.id === hz)!;
  const Rs = [1, 2, 5, 10, 20, 50];
  const rows = useMemo(() => Rs.map((R) => ({ R, ...plancherelCheck(f, R, 20001) })), [f]);
  const hzr = useMemo(() => [0.25, 0.5, 1, 2, 4].map((v) => ({ a: v, ...heisenberg(h, v) })), [h]);
  const cur = useMemo(() => heisenberg(h, a), [h, a]);
  const xs = useMemo(() => Array.from({ length: 401 }, (_, i) => -4 + i * 0.02), []);
  const pa = h.psi(a), ha = h.hat(a);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Plancherel: función<select value={fam} onChange={(e) => setFam(e.target.value)}>{FT_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Incertidumbre: familia<select value={hz} onChange={(e) => setHz(e.target.value)}>{HZ_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Anchura a<select value={a} onChange={(e) => setA(+e.target.value)}>{[0.25, 0.5, 1, 2, 4].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="cola de Plancherel" height={240} data={[{ x: rows.map((r) => r.R), y: rows.map((r) => Math.max(Math.abs(r.tail), 1e-16)), mode: 'lines+markers', name: 'energía fuera de |ξ| ≤ R', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'R', type: 'log' }, yaxis: { type: 'log' } }} />
        <Plot ariaLabel="señal y espectro" height={240} data={[
          { x: xs, y: xs.map(pa), mode: 'lines', name: 'ψ(x)', line: { color: t.c1 } },
          { x: xs, y: xs.map(ha), mode: 'lines', name: 'ψ̂(ξ)', line: { color: t.c3, dash: 'dot' } }]}
          layout={{ xaxis: { title: 'x  /  ξ' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>∫|f|²</th><td>{coma(rows[0].energy.toPrecision(7))}</td><td className="note">cola con R = 50: {coma(rows[rows.length - 1].tail.toExponential(2))}</td></tr>
        <tr><th>16π²·Δx²·Δξ² (a = {coma(a)})</th><td>{coma((cur.product * 16 * Math.PI ** 2).toFixed(5))}</td><td className="note">Δx² = {coma(cur.vx.toPrecision(4))}, Δξ² = {coma(cur.vxi.toPrecision(4))}; cota: 1</td></tr>
        <tr><th>para a = 0,25 · 0,5 · 1 · 2 · 4</th><td colSpan={2}>{hzr.map((r) => coma((r.product * 16 * Math.PI ** 2).toFixed(4))).join(' · ')}</td></tr>
      </tbody></table>
      <p className="note"><Md as="span">{h.note}</Md></p>
    </div>
  );
}

function DftWidget() {
  const [sig, setSig] = useState('entera'), [N, setN] = useState(64), t = theme();
  const s = DFT_SIGNALS.find((q) => q.id === sig)!;
  const res = useMemo(() => {
    const x = Array.from({ length: N }, (_, n) => ({ re: s.x(n, N), im: 0 }));
    const a = dftNaive(x), b = fftRecursive(x);
    const diff = Math.max(...a.X.map((z, k) => cabs({ re: z.re - b.X[k].re, im: z.im - b.X[k].im })));
    const e1 = x.reduce((acc, z) => acc + z.re * z.re, 0), e2 = b.X.reduce((acc, z) => acc + cabs(z) ** 2, 0) / N;
    return { X: b.X, diff, naive: a.mults, fast: b.mults, e1, e2 };
  }, [s, N]);
  const alias = useMemo(() => [8, 16, 32, 64, 128, 256].map((M) => ({ M, err: Math.abs(dftCoefficients((u) => Math.abs(u - Math.round(u)), M)[1].re + 1 / Math.PI ** 2) })), []);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Señal<select value={sig} onChange={(e) => setSig(e.target.value)}>{DFT_SIGNALS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">N<select value={N} onChange={(e) => setN(+e.target.value)}>{[16, 32, 64, 128, 256].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Md as="span">{s.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="espectro de la DFT" height={240} data={[{ x: res.X.map((_, k) => k), y: res.X.map(cabs), type: 'bar', name: '|X_k|', marker: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'k' } }} />
        <Plot ariaLabel="error de aliasing" height={240} data={[
          { x: alias.map((r) => r.M), y: alias.map((r) => r.err), mode: 'lines+markers', name: '|X₁/N − f̂(1)|', line: { color: t.c1 } },
          { x: alias.map((r) => r.M), y: alias.map((r) => 1 / (3 * r.M ** 2)), mode: 'lines', name: '1/(3N²)', line: { color: t.axis, dash: 'dash' } }]}
          layout={{ xaxis: { title: 'N (onda triangular)', type: 'log' }, yaxis: { type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>máx |FFT − DFT|</th><td>{coma(res.diff.toExponential(2))}</td><td className="note">misma transformada, distinto algoritmo</td></tr>
        <tr><th>multiplicaciones</th><td>{res.naive} / {res.fast}</td><td className="note">definición N² frente a FFT (N/2)·log₂N</td></tr>
        <tr><th>Σ|xₙ|² y (1/N)Σ|X_k|²</th><td>{coma(res.e1.toFixed(6))} / {coma(res.e2.toFixed(6))}</td><td className="note">Parseval discreto</td></tr>
      </tbody></table>
    </div>
  );
}

function DistWidget() {
  const [tf, setTf] = useState('desplazada'), [kind, setKind] = useState<DeltaApprox>('gauss'), t = theme();
  const T = TEST_FNS.find((q) => q.id === tf)!;
  const eps = [0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01];
  const acts = useMemo(() => eps.map((e) => deltaAction(kind, e, T)), [kind, T]);
  const der = useMemo(() => derivativeChecks(T), [T]);
  const ns = [1, 2, 4, 8, 16, 32];
  const ws = useMemo(() => ns.map((n) => weakSin(n, T)), [T]);
  const pv = useMemo(() => pvAction(T), [T]);
  const xs = useMemo(() => Array.from({ length: 401 }, (_, i) => -2 + i * 0.01), []);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función de prueba φ<select value={tf} onChange={(e) => setTf(e.target.value)}>{TEST_FNS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Aproximación de δ<select value={kind} onChange={(e) => setKind(e.target.value as DeltaApprox)}><option value="gauss">gaussiana</option><option value="caja">caja 1/(2ε)·𝟙[−ε, ε]</option><option value="dirichlet">Dirichlet sen(x/ε)/(πx)</option></select></label>
      </div>
      <p className="note"><Tex tex={T.tex} />; <Tex tex={`\\varphi(0)=${T.phi(0).toFixed(6)}`} /></p>
      <div className="row2">
        <Plot ariaLabel="acción de la aproximación de delta" height={240} data={[
          { x: eps, y: acts, mode: 'lines+markers', name: '⟨K_ε, φ⟩', line: { color: t.c1 } },
          { x: [eps[eps.length - 1], eps[0]], y: [T.phi(0), T.phi(0)], mode: 'lines', name: 'φ(0)', line: { color: t.axis, dash: 'dash' } }]}
          layout={{ xaxis: { title: 'ε', type: 'log', autorange: 'reversed' } }} />
        <Plot ariaLabel="función de prueba" height={240} data={[{ x: xs, y: xs.map(T.phi), mode: 'lines', name: 'φ', line: { color: t.c1 } }, { x: xs, y: xs.map((x) => Math.sin(16 * x) * T.phi(x)), mode: 'lines', name: 'sen(16x)·φ', line: { color: t.c3 } }]}
          layout={{ xaxis: { title: 'x' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>⟨H′, φ⟩ = −∫Hφ′</th><td>{coma(der.Hprime.toFixed(8))}</td><td className="note">φ(0) = {coma(der.phi0.toFixed(8))}</td></tr>
        <tr><th>⟨|x|″, φ⟩ = ∫|x|φ″</th><td>{coma(der.absSecond.toFixed(8))}</td><td className="note">2φ(0) = {coma((2 * der.phi0).toFixed(8))}</td></tr>
        <tr><th>⟨sgn′, φ⟩ = −∫sgn·φ′</th><td>{coma(der.sgnPrime.toFixed(8))}</td><td className="note">2φ(0)</td></tr>
        <tr><th>⟨sin nx, φ⟩, n = 1 … 32</th><td colSpan={2}>{ws.map((v) => coma(v.toExponential(1))).join(' · ')}</td></tr>
        <tr><th>⟨p.v. 1/x, φ⟩</th><td>{coma(pv.toFixed(6))}</td><td className="note">0 si φ es par</td></tr>
      </tbody></table>
    </div>
  );
}

function ComplexWidget() {
  const [tg, setTg] = useState('menos8'), [n, setN] = useState(3), t = theme();
  const z = ROOT_TARGETS.find((q) => q.id === tg)!.z;
  const roots = useMemo(() => nthRoots(z, n), [z, n]);
  const sum = roots.reduce<C2>((a, w) => [a[0] + w[0], a[1] + w[1]], [0, 0]);
  const prod = roots.reduce<C2>((a, w) => cmul(a, w), [1, 0]);
  const back = Math.max(...roots.map((w) => { const p = cpow(w, n); return Math.hypot(p[0] - z[0], p[1] - z[1]); }));
  const w0: C2 = [0.95 * Math.cos(0.5), 0.95 * Math.sin(0.5)];
  const spiral = Array.from({ length: 25 }, (_, k) => cpow(w0, k));
  const moivre = Math.max(...spiral.map((p, k) => Math.hypot(p[0] - 0.95 ** k * Math.cos(0.5 * k), p[1] - 0.95 ** k * Math.sin(0.5 * k))));
  const circ = Array.from({ length: 201 }, (_, i) => (2 * Math.PI * i) / 200), R = cmod(roots[0]);
  const eps = [1e-1, 1e-3, 1e-6];
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Número z<select value={tg} onChange={(e) => setTg(e.target.value)}>{ROOT_TARGETS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">n<select value={n} onChange={(e) => setN(+e.target.value)}>{[2, 3, 4, 5, 6, 8, 12].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <div className="row2">
        <Plot ariaLabel="raíces n-ésimas" height={260} data={[
          { x: circ.map((a) => R * Math.cos(a)), y: circ.map((a) => R * Math.sin(a)), mode: 'lines', name: `|w| = ${coma(R.toFixed(3))}`, line: { color: t.axis, dash: 'dot' } },
          { x: [...roots.map((w) => w[0]), roots[0][0]], y: [...roots.map((w) => w[1]), roots[0][1]], mode: 'lines+markers', name: 'raíces', line: { color: t.c1 } },
          { x: [z[0]], y: [z[1]], mode: 'markers', name: 'z', marker: { color: t.c3, size: 10 } }]}
          layout={{ xaxis: { title: 'Re', scaleanchor: 'y' }, yaxis: { title: 'Im' } }} />
        <Plot ariaLabel="espiral de potencias" height={260} data={[{ x: spiral.map((p) => p[0]), y: spiral.map((p) => p[1]), mode: 'lines+markers', name: 'w⁰ … w²⁴, w = 0,95·e^(0,5i)', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'Re', scaleanchor: 'y' }, yaxis: { title: 'Im' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>Σ raíces</th><td>{coma(Math.hypot(...sum).toExponential(2))}</td><td className="note">= 0 para n ≥ 2</td></tr>
        <tr><th>Π raíces</th><td>{coma(prod[0].toFixed(6))} {prod[1] >= 0 ? '+' : '−'} {coma(Math.abs(prod[1]).toFixed(6))}i</td><td className="note">(−1)ⁿ⁺¹·z = {coma((((n + 1) % 2 ? -1 : 1) * z[0]).toFixed(3))} {(((n + 1) % 2 ? -1 : 1) * z[1]) >= 0 ? '+' : '−'} {coma(Math.abs(z[1]).toFixed(3))}i</td></tr>
        <tr><th>máx |wₖⁿ − z|</th><td>{coma(back.toExponential(2))}</td><td className="note">comprobación por multiplicación repetida</td></tr>
        <tr><th>máx |wᵏ − rᵏe^(ikθ)|</th><td>{coma(moivre.toExponential(2))}</td><td className="note">De Moivre frente a multiplicar</td></tr>
        <tr><th>Arg(−1 + iε) / Arg(−1 − iε)</th><td colSpan={2}>{eps.map((e) => `${coma(carg([-1, e]).toFixed(5))} / ${coma(carg([-1, -e]).toFixed(5))}`).join('   ·   ')} (salto 2π)</td></tr>
      </tbody></table>
    </div>
  );
}

function CRWidget() {
  const [fam, setFam] = useState('conj'), [pt, setPt] = useState('1+i'), t = theme();
  const f = HOLO_FAMILIES.find((q) => q.id === fam)!;
  const P: Record<string, C2> = { '0': [0, 0], '1+i': [1, 1], '−0,5+2i': [-0.5, 2] };
  const z0 = P[pt];
  const qs = useMemo(() => directionalQuotients(f, z0), [f, z0]);
  const cr = useMemo(() => cauchyRiemann(f, z0), [f, z0]);
  const spread = Math.max(...qs.map((a) => Math.max(...qs.map((b) => Math.hypot(a.q[0] - b.q[0], a.q[1] - b.q[1])))));
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{HOLO_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Punto z₀<select value={pt} onChange={(e) => setPt(e.target.value)}>{Object.keys(P).map((k) => <option key={k} value={k}>{coma(k)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />: {f.analytic}.</p>
      <div className="row2">
        <Plot ariaLabel="cociente según la dirección" height={240} data={[
          { x: qs.map((q) => q.th), y: qs.map((q) => q.q[0]), mode: 'lines', name: 'Re cociente', line: { color: t.c1 } },
          { x: qs.map((q) => q.th), y: qs.map((q) => q.q[1]), mode: 'lines', name: 'Im cociente', line: { color: t.c3 } }]}
          layout={{ xaxis: { title: 'dirección θ' } }} />
        <Plot ariaLabel="cocientes en el plano" height={240} data={[{ x: qs.map((q) => q.q[0]), y: qs.map((q) => q.q[1]), mode: 'markers', name: 'cocientes', marker: { color: t.c1, size: 5 } }]}
          layout={{ xaxis: { title: 'Re', scaleanchor: 'y' }, yaxis: { title: 'Im' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>dispersión de los cocientes</th><td>{coma(spread.toExponential(2))}</td><td className="note">≈ 0 ⇔ el límite no depende de la dirección</td></tr>
        <tr><th>u_x − v_y</th><td>{coma(cr.r1.toExponential(2))}</td><td className="note">u_x = {coma(cr.ux.toFixed(5))}, v_y = {coma(cr.vy.toFixed(5))}</td></tr>
        <tr><th>u_y + v_x</th><td>{coma(cr.r2.toExponential(2))}</td><td className="note">u_y = {coma(cr.uy.toFixed(5))}, v_x = {coma(cr.vx.toFixed(5))}</td></tr>
      </tbody></table>
    </div>
  );
}

function ContourWidget() {
  const [fam, setFam] = useState('racional'), [ci, setCi] = useState(0), t = theme();
  const f = CX_FAMILIES.find((q) => q.id === fam)!;
  const CIRCLES: { label: string; a: C2; r: number }[] = [{ label: '|z − i| = 1', a: [0, 1], r: 1 }, { label: '|z| = 2', a: [0, 0], r: 2 }, { label: '|z + i| = 1', a: [0, -1], r: 1 }, { label: '|z − 2| = 1', a: [2, 0], r: 1 }, { label: '|z| = 0,5', a: [0, 0], r: 0.5 }];
  const c = CIRCLES[ci];
  const Ms = [4, 8, 16, 32, 64, 128, 256];
  const ex = circleExact(f.id, c.a, c.r);
  const errs = useMemo(() => Ms.map((M) => { const v = circleIntegral(f.f, c.a, c.r, M); return Math.hypot(v[0] - ex[0], v[1] - ex[1]); }), [f, ci]);
  const val = circleIntegral(f.f, c.a, c.r, 256);
  // fórmula de Cauchy para e^z en z₀ = 0,3 + 0,2i sobre |z| = 1
  const z0: C2 = [0.3, 0.2], ez = cexp(z0);
  const cfErr = useMemo(() => [8, 16, 32, 64].map((M) => [0, 1, 2].map((n) => { const v = cauchyFormula(cexp, z0, n, [0, 0], 1, M); return Math.hypot(v[0] - ez[0], v[1] - ez[1]); })), []);
  const th = Array.from({ length: 201 }, (_, i) => (2 * Math.PI * i) / 200);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{CX_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Circunferencia<select value={ci} onChange={(e) => setCi(+e.target.value)}>{CIRCLES.map((q, i) => <option key={q.label} value={i}>{q.label}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />. <Md as="span">{f.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="contorno y singularidades" height={250} data={[
          { x: th.map((a) => c.a[0] + c.r * Math.cos(a)), y: th.map((a) => c.a[1] + c.r * Math.sin(a)), mode: 'lines', name: c.label, line: { color: t.c1 } },
          { x: f.sing.map((p) => p[0]), y: f.sing.map((p) => p[1]), mode: 'markers', name: 'singularidades', marker: { color: t.c3, size: 10, symbol: 'x' } }]}
          layout={{ xaxis: { title: 'Re', scaleanchor: 'y', range: [-3, 3.5] }, yaxis: { title: 'Im', range: [-2.5, 2.5] } }} />
        <Plot ariaLabel="error de la regla del trapecio" height={250} data={[{ x: Ms, y: errs.map((e) => Math.max(e, 1e-17)), mode: 'lines+markers', name: '|trapecio − exacto|', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'nodos', type: 'log' }, yaxis: { type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>∮ f dz (256 nodos)</th><td>{coma(val[0].toFixed(8))} {val[1] >= 0 ? '+' : '−'} {coma(Math.abs(val[1]).toFixed(8))}i</td><td className="note">exacto: {coma(ex[0].toFixed(6))} {ex[1] >= 0 ? '+' : '−'} {coma(Math.abs(ex[1]).toFixed(6))}i</td></tr>
        <tr><th>Cauchy para eᶻ en 0,3 + 0,2i</th><td colSpan={2}>errores de f, f′, f″ con 8 · 16 · 32 · 64 nodos: {cfErr.map((r) => r.map((e) => e.toExponential(0)).join('/')).join('  ·  ')}</td></tr>
      </tbody></table>
    </div>
  );
}

function LaurentWidget() {
  const [fam, setFam] = useState('dospolos'), t = theme();
  const f = LAURENT_FAMILIES.find((q) => q.id === fam)!;
  const [ri, setRi] = useState(0);
  const r = f.radii[Math.min(ri, f.radii.length - 1)];
  const ns = Array.from({ length: 13 }, (_, i) => i - 6);
  const cs = useMemo(() => ns.map((n) => laurentCoef(f.f, f.a, r, n)), [f, r]);
  const xs = Array.from({ length: 241 }, (_, i) => -1.5 + i * 0.0125);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => { setFam(e.target.value); setRi(0); }}>{LAURENT_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Radio r<select value={ri} onChange={(e) => setRi(+e.target.value)}>{f.radii.map((v, i) => <option key={v} value={i}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />. <Md as="span">{f.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="coeficientes de Laurent" height={250} data={[
          { x: ns, y: cs.map((c) => c[0]), type: 'bar', name: 'Re cₙ (contorno)', marker: { color: t.c1 } },
          { x: ns, y: ns.map((n) => f.exact(n, r)), mode: 'markers', name: 'exacto', marker: { color: t.c3, size: 9, symbol: 'diamond' } }]}
          layout={{ xaxis: { title: 'n' } }} />
        <Plot ariaLabel="sumas parciales de Taylor de 1/(1+x²)" height={250} data={[
          { x: xs, y: xs.map((x) => 1 / (1 + x * x)), mode: 'lines', name: '1/(1 + x²)', line: { color: t.axis } },
          ...[4, 10, 20].map((K, i) => ({ x: xs, y: xs.map((x) => Math.max(-2, Math.min(3, taylorInvPartial(x, K)))), mode: 'lines', name: `grado ${2 * K}`, line: { color: [t.c1, t.c2, t.c3][i] } }))]}
          layout={{ xaxis: { title: 'x (real)' }, yaxis: { range: [-1, 2] } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>máx |cₙ − exacto|, |n| ≤ 6</th><td>{coma(Math.max(...cs.map((c, i) => Math.hypot(c[0] - f.exact(ns[i], r), c[1]))).toExponential(2))}</td><td className="note">512 nodos sobre |z| = {coma(r)}</td></tr>
        <tr><th>residuo c₋₁</th><td>{coma(cs[5][0].toFixed(8))}</td><td className="note">∮ f = 2πi·c₋₁ sobre |z| = {coma(r)}</td></tr>
      </tbody></table>
    </div>
  );
}

function ResiduesWidget() {
  const [id, setId] = useState('coseno'), t = theme();
  const I = RES_INTEGRALS.find((q) => q.id === id)!;
  const rows = useMemo(() => I.param.values.map((p) => { const ex = I.exact(p), nu = I.numeric(p); return { p, ex, nu, err: Math.abs(nu - ex) }; }), [I]);
  const pv = I.param.values, curve = I.param.name === '—' ? [] : Array.from({ length: 60 }, (_, k) => pv[0] + (k / 59) * (pv[pv.length - 1] - pv[0]));
  const res1 = residueAtPole((z) => cdiv([1, 0], [z[0] * z[0] - z[1] * z[1] + 1, 2 * z[0] * z[1]]), [0, 1], 1);
  const res2 = residueAtPole((z) => cdiv(cexp(z), cmul(z, z)), [0, 0], 2);
  const poles = I.poles(pv[Math.min(1, pv.length - 1)]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Integral<select value={id} onChange={(e) => setId(e.target.value)}>{RES_INTEGRALS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={I.tex} />. <Md as="span">{I.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="valor exacto según el parámetro" height={240} data={curve.length ? [
          { x: curve, y: curve.map(I.exact), mode: 'lines', name: 'fórmula por residuos', line: { color: t.c1 } },
          { x: rows.map((r) => r.p), y: rows.map((r) => r.nu), mode: 'markers', name: 'cuadratura', marker: { color: t.c3, size: 9 } }] : [{ x: [0], y: [rows[0].ex], mode: 'markers', name: 'valor', marker: { color: t.c1, size: 10 } }]}
          layout={{ xaxis: { title: I.param.name } }} />
        <Plot ariaLabel="polos relevantes" height={240} data={[{ x: poles.map((q) => q[0]), y: poles.map((q) => q[1]), mode: 'markers', name: 'polos que cuentan', marker: { color: t.c3, size: 11, symbol: 'x' } }, { x: [-2.5, 2.5], y: [0, 0], mode: 'lines', name: 'eje real', line: { color: t.axis } }]}
          layout={{ xaxis: { title: 'Re', range: [-2.5, 2.5], scaleanchor: 'y' }, yaxis: { title: 'Im', range: [-1.5, 1.5] } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>{I.param.name}</th><td>residuos</td><td>cuadratura</td><td className="note">diferencia</td></tr>
        {rows.map((r) => <tr key={r.p}><th>{I.param.name === '—' ? '' : coma(r.p)}</th><td>{coma(r.ex.toFixed(10))}</td><td>{coma(r.nu.toFixed(10))}</td><td className="note">{coma(r.err.toExponential(1))}</td></tr>)}
        <tr><th>Res(1/(1+z²), i)</th><td colSpan={3}>{coma(res1[0].toFixed(8))} {res1[1] >= 0 ? '+' : '−'} {coma(Math.abs(res1[1]).toFixed(8))}i (exacto −0,5i)</td></tr>
        <tr><th>Res(eᶻ/z², 0)</th><td colSpan={3}>{coma(res2[0].toFixed(8))} {res2[1] >= 0 ? '+' : '−'} {coma(Math.abs(res2[1]).toFixed(8))}i (exacto 1)</td></tr>
      </tbody></table>
    </div>
  );
}

function ArgumentWidget() {
  const [fam, setFam] = useState('rouche'), [r, setR] = useState(1), t = theme();
  const f = ARG_FAMILIES.find((q) => q.id === fam)!;
  const res = useMemo(() => windingOfImage(f.f, [0, 0], r), [f, r]);
  const zs = useMemo(() => (f.id === 'rouche' ? polyRoots([1, 3, 0, 0, 0, 1]) : f.zeros), [f]);
  const inside = (p: C2) => Math.hypot(p[0], p[1]) < r;
  const N = zs.filter(inside).length, P = f.poles.filter(inside).length;
  const th = Array.from({ length: 201 }, (_, i) => (2 * Math.PI * i) / 200);
  const rouche = f.id === 'rouche' ? (() => { const vals = th.map((a) => { const z: C2 = [r * Math.cos(a), r * Math.sin(a)]; const z5 = cpow(z, 5); return { big: r === 1 ? 3 * r : cmod(z5), small: r === 1 ? cmod([z5[0] + 1, z5[1]]) : cmod([3 * z[0] + 1, 3 * z[1]]) }; }); return { minBig: Math.min(...vals.map((v) => v.big)), maxSmall: Math.max(...vals.map((v) => v.small)) }; })() : null;
  const step = Math.max(1, Math.floor(res.image.length / 800));
  const img = res.image.filter((_, i) => i % step === 0);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{ARG_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">Radio de |z| = r<select value={r} onChange={(e) => setR(+e.target.value)}>{[0.4, 1, 2, 3].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />. <Md as="span">{f.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="contorno, ceros y polos" height={250} data={[
          { x: th.map((a) => r * Math.cos(a)), y: th.map((a) => r * Math.sin(a)), mode: 'lines', name: `|z| = ${coma(r)}`, line: { color: t.c1 } },
          { x: zs.map((p) => p[0]), y: zs.map((p) => p[1]), mode: 'markers', name: 'ceros', marker: { color: t.c2, size: 9 } },
          { x: f.poles.map((p) => p[0]), y: f.poles.map((p) => p[1]), mode: 'markers', name: 'polos', marker: { color: t.c3, size: 10, symbol: 'x' } }]}
          layout={{ xaxis: { title: 'Re', scaleanchor: 'y' }, yaxis: { title: 'Im' } }} />
        <Plot ariaLabel="curva imagen" height={250} data={[
          { x: img.map((w) => w[0]), y: img.map((w) => w[1]), mode: 'lines', name: 'f(γ)', line: { color: t.c1 } },
          { x: [0], y: [0], mode: 'markers', name: '0', marker: { color: t.c3, size: 10 } }]}
          layout={{ xaxis: { title: 'Re f', scaleanchor: 'y' }, yaxis: { title: 'Im f' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>vueltas de f(γ) alrededor de 0</th><td>{coma(res.winding.toFixed(6))}</td><td className="note">suma de incrementos de argumento / 2π</td></tr>
        <tr><th>ceros − polos dentro</th><td>{N} − {P} = {N - P}</td><td className="note">{f.id === 'rouche' ? 'raíces por Durand–Kerner' : 'conocidos'}</td></tr>
        {rouche && <tr><th>Rouché</th><td colSpan={2}>{r === 1 ? 'mín |3z|' : 'mín |z⁵|'} = {coma(rouche.minBig.toFixed(3))} frente a {r === 1 ? 'máx |z⁵ + 1|' : 'máx |3z + 1|'} = {coma(rouche.maxSmall.toFixed(3))} {rouche.minBig > rouche.maxSmall ? '✓' : '✗ (no aplica con esta descomposición)'}</td></tr>}
      </tbody></table>
    </div>
  );
}

function LaplaceWidget() {
  const [fam, setFam] = useState('oscila'), [s, setS] = useState(0.5), t = theme();
  const f = L_FAMILIES_T.find((q) => q.id === fam)!;
  const Ts = fam === 'oscila' ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 4, 6, 8, 10, 15, 20, 30];
  const vals = useMemo(() => Ts.map((T) => laplaceTruncated(f, s, T, 8001)), [f, s]);
  const exact = f.F && s > f.sigmaC ? f.F(s) : null;
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">Función<select value={fam} onChange={(e) => setFam(e.target.value)}>{L_FAMILIES_T.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">s (real)<select value={s} onChange={(e) => setS(+e.target.value)}>{[-0.5, 0.25, 0.5, 1.5, 2, 4].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />; <Tex tex={`\\sigma_c=${f.sigmaC},\\ \\sigma_a=${f.sigmaA}`} />. <Md as="span">{f.note}</Md></p>
      <Plot ariaLabel="integral truncada" height={250} data={[
        { x: Ts, y: vals, mode: 'lines+markers', name: '∫₀ᵀ e^(−st) f(t) dt', line: { color: t.c1 } },
        ...(exact !== null ? [{ x: [Ts[0], Ts[Ts.length - 1]], y: [exact, exact], mode: 'lines', name: 'F(s) exacta', line: { color: t.axis, dash: 'dash' } }] : [])]}
        layout={{ xaxis: { title: 'T' } }} />
      <table className="metrics"><tbody>
        <tr><th>último valor (T = {coma(Ts[Ts.length - 1])})</th><td>{coma(vals[vals.length - 1].toPrecision(8))}</td><td className="note">{exact !== null ? `F(s) = ${coma(exact.toPrecision(8))}` : s > f.sigmaC ? 'sin fórmula cerrada' : 's por debajo de σ_c: no converge'}</td></tr>
        <tr><th>diferencia entre los dos últimos T</th><td>{coma(Math.abs(vals[vals.length - 1] - vals[vals.length - 2]).toExponential(2))}</td><td className="note">≈ 0 si converge</td></tr>
      </tbody></table>
    </div>
  );
}

function BromwichWidget() {
  const [fam, setFam] = useState('escalon'), [R, setR] = useState(40), t = theme();
  const f = BROM_FAMILIES.find((q) => q.id === fam)!;
  const ts = useMemo(() => Array.from({ length: 61 }, (_, i) => 0.05 + i * 0.05), []);
  const br = useMemo(() => ts.map((tt) => bromwichTruncated(f, tt, 1, R, 8001)), [f, R]);
  const Rs = [10, 20, 40, 80, 160];
  const conv = useMemo(() => Rs.map((r) => Math.abs(bromwichTruncated(f, 1.5, 1, r, 16001) - f.f(1.5))), [f]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">F(s)<select value={fam} onChange={(e) => setFam(e.target.value)}>{BROM_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">R<select value={R} onChange={(e) => setR(+e.target.value)}>{[10, 20, 40, 80, 160].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={f.tex} />. <Md as="span">{f.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="inversa de Bromwich" height={250} data={[
          { x: ts, y: ts.map(f.f), mode: 'lines', name: 'f(t) exacta', line: { color: t.axis } },
          { x: ts, y: br, mode: 'lines', name: `Bromwich, R = ${coma(R)}`, line: { color: t.c1 } },
          { x: ts, y: ts.map((tt) => bromwichResidues(f, tt)), mode: 'lines', name: 'Σ residuos', line: { color: t.c3, dash: 'dot' } }]}
          layout={{ xaxis: { title: 't' } }} />
        <Plot ariaLabel="error según R" height={250} data={[{ x: Rs, y: conv, mode: 'lines+markers', name: '|error| en t = 1,5', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'R', type: 'log' }, yaxis: { type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>t = 1 (Bromwich, R = {coma(R)})</th><td>{coma(bromwichTruncated(f, 1, 1, R, 16001).toFixed(5))}</td><td className="note">exacta {coma(f.f(1).toFixed(5))}; Σ residuos {coma(bromwichResidues(f, 1).toFixed(5))}</td></tr>
        <tr><th>máx sobre t de la truncada</th><td>{coma(Math.max(...br).toFixed(4))}</td><td className="note">máx exacto {coma(Math.max(...ts.map(f.f)).toFixed(4))}</td></tr>
      </tbody></table>
    </div>
  );
}

function ConvolutionWidget() {
  const [id, setId] = useState('expo'), t = theme();
  const p = CONV_PAIRS.find((q) => q.id === id)!;
  const ts = useMemo(() => Array.from({ length: 81 }, (_, i) => i * 0.1), []);
  const num = useMemo(() => ts.map((tt) => convolveAt(p, tt)), [p, ts]);
  const err = Math.max(...ts.map((tt, i) => Math.abs(num[i] - p.exact(tt))));
  const v = valueLimits(p);
  return (
    <div className="widget">
      <div className="row3"><label className="select">par<select value={id} onChange={(e) => setId(e.target.value)}>{CONV_PAIRS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label></div>
      <p className="note"><Tex tex={p.tex} />. <Md as="span">{p.note}</Md></p>
      <Plot ariaLabel="convolución numérica y exacta" height={250} data={[
        { x: ts, y: ts.map(p.exact), mode: 'lines', name: 'inversa de FG', line: { color: t.axis } },
        { x: ts, y: num, mode: 'markers', name: 'cuadratura de f∗g', marker: { color: t.c1, size: 4 } }]}
        layout={{ xaxis: { title: 't' } }} />
      <table className="metrics"><tbody>
        <tr><th>máx |error| en [0, 8]</th><td>{coma(err.toExponential(2))}</td><td className="note">trapecio con 400 subintervalos</td></tr>
        <tr><th>sF(s), s = 10⁶</th><td>{coma(v.sBig.toFixed(4))}</td><td className="note">f(0⁺) = {coma(v.f0)}</td></tr>
        <tr><th>sF(s), s = 10⁻⁶</th><td>{coma(v.sSmall.toFixed(4))}</td><td className="note">{v.fInf === null ? 'f(∞) no existe: el valor final no se aplica' : `f(∞) = ${coma(v.fInf)}`}</td></tr>
      </tbody></table>
    </div>
  );
}

function PicardWidget() {
  const [id, setId] = useState('lineal'), [k, setK] = useState(4), t = theme();
  const fam = ODE_FAMILIES.find((q) => q.id === id)!;
  const { ts, iterates } = useMemo(() => picardIterates(fam, 8), [fam]);
  const step = 8, xs = ts.filter((_, i) => i % step === 0);
  const pick = (y: number[]) => y.filter((_, i) => i % step === 0);
  const errs = iterates.map((y) => Math.max(...ts.map((tt, i) => Math.abs(y[i] - fam.exact(tt)))));
  const gr = useMemo(() => gronwallSeparation(1e-3, Array.from({ length: 51 }, (_, i) => i * 0.1)), []);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">ecuación<select value={id} onChange={(e) => setId(e.target.value)}>{ODE_FAMILIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">iteración k<select value={k} onChange={(e) => setK(+e.target.value)}>{[0, 1, 2, 3, 4, 6, 8].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={fam.tex} />. <Md as="span">{fam.note}</Md></p>
      <div className="row2">
        <Plot ariaLabel="iteraciones de Picard" height={250} data={[
          { x: xs, y: xs.map((tt) => fam.exact(tt)), mode: 'lines', name: 'solución exacta', line: { color: t.axis } },
          ...[1, 2].filter((j) => j < k).map((j) => ({ x: xs, y: pick(iterates[j]), mode: 'lines' as const, name: `y${j}`, line: { color: t.c3, dash: 'dot' as const } })),
          { x: xs, y: pick(iterates[k]), mode: 'lines', name: `y${k}`, line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 't' } }} />
        <Plot ariaLabel="error según la iteración" height={250} data={[{ x: errs.map((_, j) => j), y: errs.map((e) => Math.max(e, 1e-13)), mode: 'lines+markers', name: 'máx |y_k − y|', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'k' }, yaxis: { type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>máx |y{k} − y| en [0, {coma(fam.T)}]</th><td>{coma(errs[k].toExponential(2))}</td><td className="note">{fam.L === null ? 'f no es globalmente Lipschitz' : `L = ${coma(fam.L)}`}</td></tr>
        <tr><th>Grönwall, y′ = sen y, δ = 10⁻³</th><td>{coma(gr[50].sep.toExponential(2))}</td><td className="note">separación en t = 5; cota δe⁵ = {coma(gr[50].bound.toExponential(2))}</td></tr>
      </tbody></table>
    </div>
  );
}

function TransferWidget() {
  const [zeta, setZeta] = useState(0.5), [K, setK] = useState(4), t = theme();
  const sim = useMemo(() => stepRK4(zeta), [zeta]);
  const step = 10, xs = sim.ts.filter((_, i) => i % step === 0), ys = sim.ys.filter((_, i) => i % step === 0);
  const diff = Math.max(...sim.ts.map((tt, i) => Math.abs(sim.ys[i] - stepExact(zeta, tt))));
  const Mp = Math.max(...sim.ys) - 1;
  const Ks = useMemo(() => Array.from({ length: 61 }, (_, i) => i * 0.2), []);
  const lr = loopRoots(K);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">ζ<select value={zeta} onChange={(e) => setZeta(+e.target.value)}>{[0.1, 0.2, 0.3, 0.5, 0.7, 0.9].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">K<select value={K} onChange={(e) => setK(+e.target.value)}>{[1, 4, 7, 8, 9, 12].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={'H(s)=\\frac{1}{s^2+2\\zeta s+1},\\qquad s^3+3s^2+3s+1+K'} /></p>
      <div className="row2">
        <Plot ariaLabel="respuesta al escalón" height={250} data={[
          { x: xs, y: xs.map((tt) => stepExact(zeta, tt)), mode: 'lines', name: 'exacta', line: { color: t.axis } },
          { x: xs, y: ys, mode: 'markers', name: 'RK4', marker: { color: t.c1, size: 3 } }]}
          layout={{ xaxis: { title: 't' } }} />
        <Plot ariaLabel="máxima parte real de las raíces según K" height={250} data={[
          { x: Ks, y: Ks.map((k) => loopRoots(k).maxRe), mode: 'lines', name: 'máx Re s', line: { color: t.c1 } },
          { x: [K], y: [lr.maxRe], mode: 'markers', name: `K = ${coma(K)}`, marker: { color: t.c3, size: 9 } }]}
          layout={{ xaxis: { title: 'K' }, yaxis: { title: 'máx Re' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>máx |RK4 − exacta|</th><td>{coma(diff.toExponential(2))}</td><td className="note">paso 0,01</td></tr>
        <tr><th>sobreimpulso medido</th><td>{coma(Mp.toFixed(4))}</td><td className="note">e^(−ζπ/√(1−ζ²)) = {coma(overshootFormula(zeta).toFixed(4))}</td></tr>
        <tr><th>K = {coma(K)}: máx Re de las raíces</th><td>{coma(lr.maxRe.toFixed(4))}</td><td className="note">Hurwitz (9 {'>'} 1 + K): {hurwitz3(3, 3, 1 + K) ? 'estable' : 'no estable'}</td></tr>
      </tbody></table>
    </div>
  );
}

function NeumannWidget() {
  const [ker, setKer] = useState<'fredholm' | 'volterra'>('fredholm'), [lam, setLam] = useState(2), t = theme();
  const r = useMemo(() => neumannErrors(ker, lam), [ker, lam]);
  const ks = r.errs.map((_, k) => k);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">núcleo<select value={ker} onChange={(e) => setKer(e.target.value as 'fredholm' | 'volterra')}><option value="fredholm">Fredholm k(s, t) = st</option><option value="volterra">Volterra k = 1 si t {'<'} s</option></select></label>
        <label className="select">λ<select value={lam} onChange={(e) => setLam(+e.target.value)}>{[1, 2, 2.9, 4, 10].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={ker === 'fredholm' ? 'f-\\lambda\\int_0^1 st\\,f(t)\\dd t=1,\\quad \\|K\\|=\\tfrac13' : 'f-\\lambda\\int_0^s f(t)\\dd t=1,\\quad f=e^{\\lambda s},\\ \\|V^k\\|=\\tfrac1{k!}'} /></p>
      <Plot ariaLabel="error de la serie de Neumann" height={250} data={[{ x: ks, y: r.errs.map((e) => Math.min(Math.max(e, 1e-13), 1e8)), mode: 'lines+markers', name: 'máx |f_k − f|', line: { color: t.c1 } }]}
        layout={{ xaxis: { title: 'k (términos)' }, yaxis: { type: 'log' } }} />
      <table className="metrics"><tbody>
        <tr><th>error con 30 términos</th><td>{coma(r.errs[30].toExponential(2))}</td><td className="note">{ker === 'fredholm' ? (Math.abs(lam) < 3 ? `razón |λ|/3 = ${coma((lam / 3).toFixed(3))}: converge` : `|λ|/3 = ${coma((lam / 3).toFixed(3))} ≥ 1: diverge, aunque la ecuación tiene solución`) : 'converge para todo λ (radio espectral 0)'}</td></tr>
        <tr><th>f(1) exacta</th><td>{coma(r.exact[r.exact.length - 1].toFixed(5))}</td><td className="note">suma parcial: {coma(r.last[r.last.length - 1].toPrecision(6))}</td></tr>
      </tbody></table>
    </div>
  );
}

function BaireWidget() {
  const [N, setN] = useState(50), t = theme();
  const Ns = [1, 2, 5, 10, 20, 50, 100, 200, 500];
  const L = useMemo(() => Ns.map(lebesgueConstant), []);
  const act = useMemo(() => Ns.map((n) => lambdaOnSignApprox(n)), []);
  const xs = useMemo(() => Array.from({ length: 801 }, (_, i) => -Math.PI + (2 * Math.PI * i) / 800), []);
  const D = (x: number) => (Math.abs(x) < 1e-12 ? 2 * N + 1 : Math.sin((N + 0.5) * x) / Math.sin(x / 2));
  return (
    <div className="widget">
      <div className="row3"><label className="select">N<select value={N} onChange={(e) => setN(+e.target.value)}>{[5, 10, 20, 50].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label></div>
      <p className="note"><Tex tex={'\\Lambda_N f=S_Nf(0)=\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}f\\,D_N,\\qquad \\|\\Lambda_N\\|=L_N,\\qquad f_N=\\tanh(D_N/0{,}05)'} /></p>
      <div className="row2">
        <Plot ariaLabel="núcleo de Dirichlet y función de prueba" height={250} data={[
          { x: xs, y: xs.map((x) => D(x) / (2 * N + 1)), mode: 'lines', name: 'D_N/(2N+1)', line: { color: t.axis } },
          { x: xs, y: xs.map((x) => Math.tanh(D(x) / 0.05)), mode: 'lines', name: 'f_N (continua, |f_N| ≤ 1)', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'x' } }} />
        <Plot ariaLabel="constantes de Lebesgue" height={250} data={[
          { x: Ns, y: L, mode: 'lines+markers', name: 'L_N', line: { color: t.c1 } },
          { x: Ns, y: act, mode: 'markers', name: 'Λ_N f_N', marker: { color: t.c3, size: 7 } },
          { x: Ns, y: Ns.map((n) => lebesgueAsymptotic(n) + 1.27), mode: 'lines', name: '(4/π²) log N + 1,27', line: { color: t.axis, dash: 'dot' } }]}
          layout={{ xaxis: { title: 'N', type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>L(N) con N = {N}</th><td>{coma(lebesgueConstant(N).toFixed(4))}</td><td className="note">Λ_N f_N = {coma(lambdaOnSignApprox(N).toFixed(4))}</td></tr>
        <tr><th>L_500 − (4/π²) log 500</th><td>{coma((L[8] - lebesgueAsymptotic(500)).toFixed(4))}</td><td className="note">tiende a una constante ≈ 1,27</td></tr>
      </tbody></table>
    </div>
  );
}

function SpectralWidget() {
  const [fid, setFid] = useState('tienda'), [n, setN] = useState(5), t = theme();
  const sp = useMemo(() => greenSpectrum(80), []);
  const F = SPEC_FUNCS.find((q) => q.id === fid)!;
  const r = useMemo(() => spectralReconstruction(sp, F.f, n), [sp, F, n]);
  const ns = Array.from({ length: 12 }, (_, i) => i + 1);
  const hs = sp.mu.reduce((a, m) => a + m * m, 0);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">función<select value={fid} onChange={(e) => setFid(e.target.value)}>{SPEC_FUNCS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">autovectores n<select value={n} onChange={(e) => setN(+e.target.value)}>{[1, 2, 3, 5, 10, 20, 40].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={'G(x,y)=\\min(x,y)\\,(1-\\max(x,y)),\\qquad \\mu_n=\\frac1{n^2\\pi^2},\\ \\varphi_n=\\sqrt2\\sin n\\pi x'} /></p>
      <div className="row2">
        <Plot ariaLabel="n²π² por el autovalor numérico" height={250} data={[{ x: ns, y: ns.map((k) => k * k * Math.PI * Math.PI * sp.mu[k - 1]), mode: 'lines+markers', name: 'n²π² μₙ (Nyström)', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'n' }, yaxis: { range: [0.9, 1.02] } }} />
        <Plot ariaLabel="reconstrucción espectral" height={250} data={[
          { x: sp.xs, y: sp.xs.map(F.f), mode: 'lines', name: 'f', line: { color: t.axis } },
          { x: sp.xs, y: r.rec, mode: 'lines', name: `${n} autovectores`, line: { color: t.c1 } },
          { x: sp.xs, y: sp.phi[1], mode: 'lines', name: 'φ₂ numérico', line: { color: t.c3, dash: 'dot' } }]}
          layout={{ xaxis: { title: 'x' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>error L² con n = {n}</th><td>{coma(r.err.toExponential(2))}</td><td className="note">disminuye con n (Parseval)</td></tr>
        <tr><th>Σ μₙ² (80 autovalores)</th><td>{coma(hs.toFixed(6))}</td><td className="note">∬G² = 1/90 = {coma((1 / 90).toFixed(6))}</td></tr>
        <tr><th>π² μ₁</th><td>{coma((Math.PI * Math.PI * sp.mu[0]).toFixed(6))}</td><td className="note">exacto: 1</td></tr>
      </tbody></table>
    </div>
  );
}

function SturmWidget() {
  const [pid, setPid] = useState('robin'), [k, setK] = useState(1), t = theme();
  const P = SL_PROBLEMS.find((q) => q.id === pid)!;
  const ev = useMemo(() => slEigenvalues(P, 5), [P]);
  const ex = useMemo(() => (P.id === 'robin' ? robinExact(5) : P.id === 'dirichlet' ? [1, 2, 3, 4, 5].map((n) => P.exact!(n)) : [1, 2, 3, 4, 5].map((n) => (n * Math.PI / (2 * (Math.SQRT2 - 1))) ** 2)), [P]);
  const efs = useMemo(() => ev.map((l) => slEigenfunction(P, l)), [P, ev]);
  const cur = efs[k - 1];
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">problema<select value={pid} onChange={(e) => setPid(e.target.value)}>{SL_PROBLEMS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">n<select value={k} onChange={(e) => setK(+e.target.value)}>{[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={P.tex} />. <Md as="span">{P.note}</Md></p>
      <Plot ariaLabel="autofunciones de Sturm–Liouville" height={250} data={[
        ...efs.map((e, i) => ({ x: e.xs, y: e.phi, mode: 'lines' as const, name: `φ${i + 1}`, line: { color: i === k - 1 ? t.c1 : t.muted, width: i === k - 1 ? 2.5 : 1 } }))]}
        layout={{ xaxis: { title: 'x' } }} />
      <table className="metrics"><tbody>
        <tr><th>λ{k} (disparo)</th><td>{coma(ev[k - 1]?.toFixed(5))}</td><td className="note">{P.id === 'variable' ? 'Liouville' : 'exacto'}: {coma(ex[k - 1]?.toFixed(5))}</td></tr>
        <tr><th>ceros interiores de φ{k}</th><td>{cur?.zeros}</td><td className="note">oscilación de Sturm: n − 1 = {k - 1}</td></tr>
        <tr><th>⟨φ₁, φ₂⟩ en L²_r</th><td>{(() => { const h = 1 / 400; return coma(efs[0].phi.reduce((s, v, i) => s + (i === 0 || i === 400 ? 0.5 : 1) * h * P.r(i * h) * v * efs[1].phi[i], 0).toExponential(1)); })()}</td><td className="note">ortogonalidad con peso r</td></tr>
      </tbody></table>
    </div>
  );
}

function HeatWaveWidget() {
  const [did, setDid] = useState('triangulo'), [tt, setTt] = useState(0.1), t = theme();
  const D = PDE_DATA.find((q) => q.id === did)!;
  const b = useMemo(() => sineCoeffs(D.f), [D]);
  const xs = useMemo(() => Array.from({ length: 201 }, (_, i) => i / 200), []);
  const heat = xs.map((x) => heatSol(b, x, tt)), wave = xs.map((x) => waveSol(b, x, tt)), dal = xs.map((x) => dalembert(D.f, x, tt));
  const ts = [0, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5];
  const maxHeat = ts.map((s) => Math.max(...xs.map((x) => Math.abs(s === 0 ? D.f(x) : heatSol(b, x, s)))));
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">dato<select value={did} onChange={(e) => setDid(e.target.value)}>{PDE_DATA.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">t<select value={tt} onChange={(e) => setTt(+e.target.value)}>{[0.01, 0.05, 0.1, 0.25, 0.4, 0.75].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={'u_t=u_{xx}\\quad\\text{frente a}\\quad u_{tt}=u_{xx},\\qquad u(0,t)=u(1,t)=0,\\ u(x,0)=\\varphi,\\ u_t(x,0)=0'} /></p>
      <div className="row2">
        <Plot ariaLabel="perfiles en el tiempo t" height={250} data={[
          { x: xs, y: xs.map(D.f), mode: 'lines', name: 'φ', line: { color: t.muted, dash: 'dot' } },
          { x: xs, y: heat, mode: 'lines', name: 'calor', line: { color: t.c1 } },
          { x: xs, y: wave, mode: 'lines', name: 'ondas (serie)', line: { color: t.c3 } },
          { x: xs, y: dal, mode: 'lines', name: 'd’Alembert', line: { color: t.axis, dash: 'dash', width: 1 } }]}
          layout={{ xaxis: { title: 'x' } }} />
        <Plot ariaLabel="máximo del calor según el tiempo" height={250} data={[{ x: ts, y: maxHeat, mode: 'lines+markers', name: 'max |u| (calor)', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 't' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>∫u² (calor) en t = {coma(tt)}</th><td>{coma(heatL2(b, tt).toFixed(5))}</td><td className="note">en t = 0: {coma(heatL2(b, 0).toFixed(5))} (decrece)</td></tr>
        <tr><th>energía de la cuerda</th><td>{coma(waveEnergy(b).toFixed(4))}</td><td className="note">{did === 'escalon' ? 'infinita para el escalón: la serie diverge (el dato no es H¹)' : 'constante en t'}</td></tr>
        <tr><th>máx |serie − d’Alembert|</th><td>{coma(Math.max(...xs.map((_, i) => Math.abs(wave[i] - dal[i]))).toExponential(2))}</td><td className="note">200 términos</td></tr>
      </tbody></table>
    </div>
  );
}

function GreenWidget() {
  const [prob, setProb] = useState<'poisson' | 'calor'>('poisson'), [par, setPar] = useState(0.2), t = theme();
  const xs = useMemo(() => Array.from({ length: 161 }, (_, i) => -4 + i * 0.05), []);
  const sol = (x: number, p: number) => (prob === 'poisson' ? poissonStep(x, p) : heatStep(x, p));
  const vals = useMemo(() => xs.map((x) => sol(x, par)), [prob, par]);
  const ker = xs.map((x) => (prob === 'poisson' ? poissonHalf(x, par) : heatKernel(x, par)));
  const err = Math.max(...vals.map((v) => Math.abs(v.num - v.exact)));
  const mass = useMemo(() => (prob === 'calor' ? integralSimpson((x) => heatStep(x, par).exact, -30, 30, 1201) : 0), [prob, par]);
  const ps = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">problema<select value={prob} onChange={(e) => setProb(e.target.value as 'poisson' | 'calor')}><option value="poisson">Laplace en el semiplano (Poisson)</option><option value="calor">calor en la recta</option></select></label>
        <label className="select">{prob === 'poisson' ? 'y' : 't'}<select value={par} onChange={(e) => setPar(+e.target.value)}>{[0.01, 0.05, 0.2, 0.5, 1, 2].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={prob === 'poisson' ? 'u=P_y*\\mathbf 1_{[-1,1]},\\quad P_y(x)=\\frac{1}{\\pi}\\frac{y}{x^2+y^2}' : 'u=S(\\cdot,t)*\\mathbf 1_{[-1,1]},\\quad S(x,t)=\\frac{e^{-x^2/4t}}{\\sqrt{4\\pi t}}'} /></p>
      <div className="row2">
        <Plot ariaLabel="solución por convolución" height={250} data={[
          { x: xs, y: xs.map((x) => (Math.abs(x) < 1 ? 1 : Math.abs(x) === 1 ? 0.5 : 0)), mode: 'lines', name: 'dato', line: { color: t.muted, dash: 'dot' } },
          { x: xs, y: vals.map((v) => v.exact), mode: 'lines', name: 'fórmula cerrada', line: { color: t.axis } },
          { x: xs.filter((_, i) => i % 4 === 0), y: vals.filter((_, i) => i % 4 === 0).map((v) => v.num), mode: 'markers', name: 'convolución numérica', marker: { color: t.c1, size: 5 } }]}
          layout={{ xaxis: { title: 'x' } }} />
        <Plot ariaLabel="núcleo" height={250} data={[{ x: xs, y: ker, mode: 'lines', name: prob === 'poisson' ? 'P_y' : 'S(·, t)', line: { color: t.c3 } }]}
          layout={{ xaxis: { title: 'x' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>máx |numérica − cerrada|</th><td>{coma(err.toExponential(2))}</td><td className="note">Simpson con 4001 nodos</td></tr>
        <tr><th>{prob === 'poisson' ? 'Δu discreto en (0,3; y)' : 'masa ∫u dx'}</th><td>{prob === 'poisson' ? coma(poissonLaplacian(0.3, Math.max(par, 0.05)).toExponential(2)) : coma(mass.toFixed(6))}</td><td className="note">{prob === 'poisson' ? 'armónica: ≈ 0' : 'se conserva: 2'}</td></tr>
        <tr><th>|u(0) − 1| según {prob === 'poisson' ? 'y' : 't'}</th><td colSpan={2}>{ps.map((p) => `${coma(p)}: ${coma(Math.abs(sol(0, p).exact - 1).toExponential(1))}`).join(' · ')}</td></tr>
      </tbody></table>
    </div>
  );
}

function NumericWidget() {
  const [mode, setMode] = useState<'calor' | 'fem'>('calor'), [s, setS] = useState(0.5), [N, setN] = useState(8), t = theme();
  const phi = (x: number) => 1 - Math.abs(2 * x - 1);
  const b = useMemo(() => sineCoeffs(phi), []);
  const sim = useMemo(() => heatExplicit(phi, 20, s, 0.1), [s]);
  const exact = sim.xs.map((x) => heatSol(b, x, sim.tFinal));
  const err = Math.max(...sim.u.map((v, j) => Math.abs(v - exact[j])));
  const fu = (x: number) => Math.sin(Math.PI * x), fdu = (x: number) => Math.PI * Math.cos(Math.PI * x), ff = (x: number) => Math.PI * Math.PI * Math.sin(Math.PI * x);
  const fe = useMemo(() => fem1d(N, ff, fu, fdu), [N]);
  const Ns = [4, 8, 16, 32, 64];
  const fems = useMemo(() => Ns.map((n) => fem1d(n, ff, fu, fdu)), []);
  const fine = Array.from({ length: 201 }, (_, i) => i / 200);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">método<select value={mode} onChange={(e) => setMode(e.target.value as 'calor' | 'fem')}><option value="calor">calor: esquema explícito</option><option value="fem">−u″ = f: elementos finitos</option></select></label>
        {mode === 'calor'
          ? <label className="select">s = Δt/Δx²<select value={s} onChange={(e) => setS(+e.target.value)}>{[0.25, 0.4, 0.5, 0.52, 0.6].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
          : <label className="select">subintervalos N<select value={N} onChange={(e) => setN(+e.target.value)}>{[4, 8, 16, 32].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>}
      </div>
      {mode === 'calor' ? (<>
        <p className="note"><Tex tex={'u_j^{n+1}=s\\,u_{j-1}^n+(1-2s)\\,u_j^n+s\\,u_{j+1}^n,\\qquad J=20,\\ t=0{,}1'} /></p>
        <div className="row2">
          <Plot ariaLabel="esquema explícito frente a la exacta" height={250} data={[
            { x: sim.xs, y: exact, mode: 'lines', name: 'exacta (serie)', line: { color: t.axis } },
            { x: sim.xs, y: sim.u.map((v) => Math.max(-2, Math.min(2, v))), mode: 'lines+markers', name: `esquema, s = ${coma(s)}`, line: { color: t.c1 } }]}
            layout={{ xaxis: { title: 'x' }, yaxis: { range: [-0.5, 1] } }} />
          <Plot ariaLabel="factor de amplificación" height={250} data={[
            { x: Array.from({ length: 19 }, (_, k) => k + 1), y: Array.from({ length: 19 }, (_, k) => amplification(s, k + 1, 20)), mode: 'lines+markers', name: 'ξ(k)', line: { color: t.c3 } },
            { x: [1, 19], y: [-1, -1], mode: 'lines', name: 'ξ = −1', line: { color: t.muted, dash: 'dot' } }]}
            layout={{ xaxis: { title: 'k' } }} />
        </div>
        <table className="metrics"><tbody>
          <tr><th>máx |error| en t = {coma(sim.tFinal.toFixed(4))}</th><td>{coma(err.toExponential(2))}</td><td className="note">{sim.steps} pasos; {s <= 0.5 ? 'estable' : 'inestable: el modo de Nyquist crece'}</td></tr>
          <tr><th>ξ del modo k = 19</th><td>{coma(amplification(s, 19, 20).toFixed(4))}</td><td className="note">|ξ|^pasos = {Math.abs(amplification(s, 19, 20)) ** sim.steps > 1e6 ? Math.abs(amplification(s, 19, 20)) ** sim.steps > 1e300 ? '> 10³⁰⁰' : coma((Math.abs(amplification(s, 19, 20)) ** sim.steps).toExponential(1)) : coma((Math.abs(amplification(s, 19, 20)) ** sim.steps).toPrecision(3))}</td></tr>
        </tbody></table>
      </>) : (<>
        <p className="note"><Tex tex={'-u\'\'=\\pi^2\\sin\\pi x,\\ u(0)=u(1)=0,\\quad u=\\sin\\pi x;\\qquad \\tfrac1h\\,\\mathrm{tridiag}(-1,2,-1)\\,U=F'} /></p>
        <div className="row2">
          <Plot ariaLabel="solución de elementos finitos" height={250} data={[
            { x: fine, y: fine.map(fu), mode: 'lines', name: 'exacta', line: { color: t.axis } },
            { x: fe.xs, y: fe.nodal, mode: 'lines+markers', name: `u_h, N = ${N}`, line: { color: t.c1 } }]}
            layout={{ xaxis: { title: 'x' } }} />
          <Plot ariaLabel="error en energía según h" height={250} data={[{ x: Ns.map((n) => 1 / n), y: fems.map((r) => r.energyErr), mode: 'lines+markers', name: '‖u − u_h‖_E', line: { color: t.c1 } }]}
            layout={{ xaxis: { title: 'h', type: 'log' }, yaxis: { type: 'log' } }} />
        </div>
        <table className="metrics"><tbody>
          <tr><th>error nodal máximo</th><td>{coma(fe.nodalErr.toExponential(2))}</td><td className="note">exactitud nodal en 1D (salvo cuadratura)</td></tr>
          <tr><th>error en energía</th><td>{coma(fe.energyErr.toExponential(3))}</td><td className="note">orden observado: {coma(Math.log2(fems[3].energyErr / fems[4].energyErr).toFixed(3))}</td></tr>
        </tbody></table>
      </>)}
    </div>
  );
}

function SobolevWidget() {
  const [N, setN] = useState(8), t = theme();
  const r = useMemo(() => femBar(N), [N]);
  const fine = Array.from({ length: 401 }, (_, i) => i / 400);
  const evens = [8, 16, 32, 64, 128], odds = [9, 17, 33, 65, 129];
  const ev = useMemo(() => evens.map((n) => femBar(n).energyErr), []), od = useMemo(() => odds.map((n) => femBar(n).energyErr), []);
  return (
    <div className="widget">
      <div className="row3"><label className="select">subintervalos N<select value={N} onChange={(e) => setN(+e.target.value)}>{[4, 5, 8, 9, 16, 17, 32, 33].map((v) => <option key={v} value={v}>{coma(v)}{v % 2 ? ' (impar)' : ' (par)'}</option>)}</select></label></div>
      <p className="note"><Tex tex={'-(p\\,u\')\'=1,\\ u(0)=u(1)=0,\\qquad p=1\\ (x<\\tfrac12),\\ p=10\\ (x>\\tfrac12),\\qquad p\\,u\'=C-x'} /></p>
      <div className="row2">
        <Plot ariaLabel="solución débil y elementos finitos" height={250} data={[
          { x: fine, y: fine.map(barExact), mode: 'lines', name: 'solución débil', line: { color: t.axis } },
          { x: r.xs, y: r.nodal, mode: 'lines+markers', name: `u_h, N = ${N}`, line: { color: t.c1 } },
          { x: fine, y: fine.map((x) => barP(x) * barExactD(x)), mode: 'lines', name: 'flujo p u′ (continuo)', line: { color: t.c3, dash: 'dot' }, yaxis: 'y' }]}
          layout={{ xaxis: { title: 'x' } }} />
        <Plot ariaLabel="error en energía según h" height={250} data={[
          { x: evens.map((n) => 1 / n), y: ev, mode: 'lines+markers', name: 'N par (interfaz en nodo)', line: { color: t.c1 } },
          { x: odds.map((n) => 1 / n), y: od, mode: 'lines+markers', name: 'N impar', line: { color: t.c3 } }]}
          layout={{ xaxis: { title: 'h', type: 'log' }, yaxis: { type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>error nodal máximo</th><td>{coma(r.nodalErr.toExponential(2))}</td><td className="note">{N % 2 ? 'interfaz dentro de un elemento' : 'interfaz en un nodo: nodos exactos'}</td></tr>
        <tr><th>orden en energía</th><td>{coma(Math.log2(ev[3] / ev[4]).toFixed(3))} (par)</td><td className="note">{Math.log(od[3] / od[4]) / Math.log(129 / 65) > 0 ? coma((Math.log(od[3] / od[4]) / Math.log(129 / 65)).toFixed(3)) : '—'} (impar)</td></tr>
        <tr><th>constante de flujo C</th><td>{coma(barFlux.toFixed(6))}</td><td className="note">u′ salta en ½: de {coma(barExactD(0.4999).toFixed(4))} a {coma(barExactD(0.5001).toFixed(4))}</td></tr>
      </tbody></table>
    </div>
  );
}

function LtiWidget() {
  const [flt, setFlt] = useState<'rc' | 'ideal'>('rc'), [w, setW] = useState(5), t = theme();
  const ts = useMemo(() => Array.from({ length: 241 }, (_, i) => -1 + i * 0.0125), []);
  const meas = useMemo(() => measuredResponse(flt, w), [flt, w]);
  const theo = flt === 'rc' ? rcH(w) : { mag: Math.abs(w) < IDEAL_W ? 1 : Math.abs(w) === IDEAL_W ? 0.5 : 0, phase: 0 };
  const Ts = [5, 10, 20, 40, 80];
  const absI = useMemo(() => Ts.map((T) => absIntegral(flt, T)), [flt]);
  const step = useMemo(() => ts.map((x) => (flt === 'rc' ? rcStep(x) : idealStep(x))), [flt, ts]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">filtro<select value={flt} onChange={(e) => setFlt(e.target.value as 'rc' | 'ideal')}><option value="rc">RC, τ = 0,2</option><option value="ideal">paso bajo ideal, W = 5</option></select></label>
        <label className="select">ω de la entrada<select value={w} onChange={(e) => setW(+e.target.value)}>{[1, 3, 5, 8, 15].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={flt === 'rc' ? 'h(t)=\\tfrac1\\tau e^{-t/\\tau}H(t),\\quad H(\\omega)=\\frac{1}{1+i\\omega\\tau}' : 'h(t)=\\frac{\\sin Wt}{\\pi t},\\quad H(\\omega)=\\mathbf 1_{|\\omega|<W}'} /></p>
      <div className="row2">
        <Plot ariaLabel="respuesta al escalón" height={250} data={[
          { x: ts, y: ts.map((x) => (x > 0 ? 1 : 0)), mode: 'lines', name: 'escalón', line: { color: t.muted, dash: 'dot' } },
          { x: ts, y: step, mode: 'lines', name: 'respuesta', line: { color: t.c1 } },
          { x: ts, y: ts.map((x) => (flt === 'rc' ? rcImpulse(x) : idealImpulse(x)) / (flt === 'rc' ? 5 : IDEAL_W / Math.PI)), mode: 'lines', name: 'h (normalizada)', line: { color: t.c3, width: 1 } }]}
          layout={{ xaxis: { title: 't' } }} />
        <Plot ariaLabel="integral del valor absoluto de h" height={250} data={[{ x: Ts, y: absI, mode: 'lines+markers', name: '∫₋T^T |h|', line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'T', type: 'log' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>ganancia medida en ω = {coma(w)}</th><td>{coma(meas.mag.toFixed(4))}</td><td className="note">|H(ω)| = {coma(theo.mag.toFixed(4))}</td></tr>
        <tr><th>fase medida</th><td>{coma(meas.phase.toFixed(4))}</td><td className="note">arg H(ω) = {coma(theo.phase.toFixed(4))}</td></tr>
        <tr><th>máximo de la respuesta al escalón</th><td>{coma(Math.max(...step).toFixed(4))}</td><td className="note">{flt === 'rc' ? 'monótona: sin sobreimpulso' : 'Gibbs: ½ + Si(π)/π ≈ 1,0895'}</td></tr>
      </tbody></table>
    </div>
  );
}

function SamplingWidget() {
  const [f0, setF0] = useState(7), [fs, setFs] = useState(10), [win, setWin] = useState<'rect' | 'hann'>('rect'), t = theme();
  const ts = useMemo(() => Array.from({ length: 301 }, (_, i) => i / 300), []);
  const fa = aliasFreq(f0, fs);
  const rec = useMemo(() => ts.map((x) => shannonCos(f0, fs, x)), [f0, fs, ts]);
  const err = Math.max(...ts.map((x, i) => Math.abs(rec[i] - Math.cos(2 * Math.PI * fa * x))));
  const spec = useMemo(() => windowedSpectrum(win, 10.3), [win]);
  const sl = useMemo(() => ({ rect: peakSidelobe('rect'), hann: peakSidelobe('hann') }), []);
  const bins = spec.map((_, k) => (k * 64) / 1024);
  const samples = Array.from({ length: Math.floor(fs) + 1 }, (_, k) => k / fs);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">f₀ (Hz)<select value={f0} onChange={(e) => setF0(+e.target.value)}>{[3, 4, 7, 13, 18].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">f_s (Hz)<select value={fs} onChange={(e) => setFs(+e.target.value)}>{[10, 16, 40].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">ventana<select value={win} onChange={(e) => setWin(e.target.value as 'rect' | 'hann')}><option value="rect">rectangular</option><option value="hann">Hann</option></select></label>
      </div>
      <p className="note"><Tex tex={'x(t)=\\sum_k x(kT)\\,\\mathrm{sinc}\\Big(\\frac{t-kT}{T}\\Big),\\qquad f_a=|f_0-m f_s|\\le \\tfrac{f_s}{2}'} /></p>
      <div className="row2">
        <Plot ariaLabel="reconstrucción y alias" height={250} data={[
          { x: ts, y: ts.map((x) => Math.cos(2 * Math.PI * f0 * x)), mode: 'lines', name: `original ${coma(f0)} Hz`, line: { color: t.muted, width: 1 } },
          { x: ts, y: rec, mode: 'lines', name: 'reconstrucción de Shannon', line: { color: t.c1 } },
          { x: samples, y: samples.map((x) => Math.cos(2 * Math.PI * f0 * x)), mode: 'markers', name: 'muestras', marker: { color: t.c3, size: 7 } }]}
          layout={{ xaxis: { title: 't (s)' } }} />
        <Plot ariaLabel="espectro con ventana" height={250} data={[{ x: bins, y: spec, mode: 'lines', name: `|DFT| (dB), ${win === 'rect' ? 'rectangular' : 'Hann'}`, line: { color: t.c1 } }]}
          layout={{ xaxis: { title: 'bin (tono en 10,3)' }, yaxis: { range: [-100, 5] } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>frecuencia alias</th><td>{coma(fa)} Hz</td><td className="note">{f0 < fs / 2 ? 'sin aliasing' : `f₀ = ${coma(f0)} > f_s/2 = ${coma(fs / 2)}: se pliega`}</td></tr>
        <tr><th>máx |reconstrucción − cos(2π f_a t)|</th><td>{coma(err.toExponential(2))}</td><td className="note">400 muestras a cada lado (truncación)</td></tr>
        <tr><th>lóbulo lateral máximo</th><td>{coma((win === 'rect' ? sl.rect : sl.hann).toFixed(2))} dB</td><td className="note">rectangular {coma(sl.rect.toFixed(2))} · Hann {coma(sl.hann.toFixed(2))}</td></tr>
      </tbody></table>
    </div>
  );
}

function WelchWidget() {
  const [K, setK] = useState(16), [win, setWin] = useState<'rect' | 'hann'>('rect'), t = theme();
  const y = useMemo(() => arProcess(4096), []);
  const raw = useMemo(() => welch(y, 1, 'rect'), [y]);
  const est = useMemo(() => welch(y, K, win), [y, K, win]);
  const st = ratioStd(est.fs, est.est), stRaw = ratioStd(raw.fs, raw.est);
  const fine = Array.from({ length: 200 }, (_, i) => 0.0025 + i * 0.0025);
  const db = (v: number) => 10 * Math.log10(Math.max(v, 1e-12));
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">segmentos K<select value={K} onChange={(e) => setK(+e.target.value)}>{[1, 4, 16, 64, 256].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">ventana<select value={win} onChange={(e) => setWin(e.target.value as 'rect' | 'hann')}><option value="rect">rectangular</option><option value="hann">Hann</option></select></label>
      </div>
      <p className="note"><Tex tex={'y[n]=0{,}9\\,y[n-1]+x[n],\\qquad S(f)=\\frac{1}{1-1{,}8\\cos 2\\pi f+0{,}81},\\qquad N=4096=K\\cdot L'} /></p>
      <Plot ariaLabel="periodograma y Welch" height={260} data={[
        { x: raw.fs, y: raw.est.map(db), mode: 'lines', name: 'periodograma (K = 1)', line: { color: t.muted, width: 1 } },
        { x: est.fs, y: est.est.map(db), mode: 'lines+markers', name: `Welch, K = ${coma(K)}`, line: { color: t.c1 }, marker: { size: 3 } },
        { x: fine, y: fine.map((f) => db(arPSD(f))), mode: 'lines', name: 'S exacta', line: { color: t.axis, dash: 'dash' } }]}
        layout={{ xaxis: { title: 'f (ciclos/muestra)' }, yaxis: { title: 'dB' } }} />
      <table className="metrics"><tbody>
        <tr><th>desv. típica de Ŝ/S (f ≥ 0,05)</th><td>{coma(st.std.toFixed(3))}</td><td className="note">teórica 1/√K = {coma((1 / Math.sqrt(K)).toFixed(3))}{win === 'hann' ? ' (Hann: algo mayor)' : ''}</td></tr>
        <tr><th>media de Ŝ/S</th><td>{coma(st.mean.toFixed(3))}</td><td className="note">≈ 1 lejos del pico</td></tr>
        <tr><th>Ŝ en el primer bin / S</th><td>{coma((est.est[0] / arPSD(est.fs[0])).toFixed(3))}</td><td className="note">f = {coma(est.fs[0].toFixed(4))}: sesgo por el pico (resolución 1/L = {coma((K / 4096).toFixed(4))}); periodograma: desv. {coma(stRaw.std.toFixed(2))}</td></tr>
      </tbody></table>
    </div>
  );
}

function HilbertTWidget() {
  const [id, setId] = useState('am'), t = theme();
  const S = HT_SIGNALS.find((q) => q.id === id)!;
  const r = useMemo(() => analyticSignal(id), [id]);
  const idx = r.ts.map((_, i) => i).filter((i) => i % 4 === 0 && r.ts[i] >= 0.5 && r.ts[i] <= 3.5);
  return (
    <div className="widget">
      <div className="row3"><label className="select">señal<select value={id} onChange={(e) => setId(e.target.value)}>{HT_SIGNALS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label></div>
      <p className="note"><Tex tex={'z=x+i\\,\\mathcal Hx,\\quad \\widehat{\\mathcal Hx}=-i\\,\\mathrm{sgn}(\\xi)\\,\\hat x,\\quad A=|z|,\\quad f_{\\text{inst}}=\\frac{1}{2\\pi}\\frac{\\dd}{\\dd t}\\arg z'} /></p>
      <div className="row2">
        <Plot ariaLabel="señal y envolvente" height={250} data={[
          { x: idx.map((i) => r.ts[i]), y: idx.map((i) => r.x[i]), mode: 'lines', name: 'x', line: { color: t.muted, width: 1 } },
          { x: idx.map((i) => r.ts[i]), y: idx.map((i) => r.env[i]), mode: 'lines', name: '|z|', line: { color: t.c1 } },
          { x: idx.map((i) => r.ts[i]), y: idx.map((i) => S.env(r.ts[i])), mode: 'lines', name: 'a(t) exacta', line: { color: t.axis, dash: 'dash' } }]}
          layout={{ xaxis: { title: 't' } }} />
        <Plot ariaLabel="frecuencia instantánea" height={250} data={[
          { x: idx.map((i) => r.ts[i]), y: idx.map((i) => (S.env(r.ts[i]) > 0.05 ? r.fi[i] : NaN)), mode: 'lines', name: 'f_inst medida', line: { color: t.c1 } },
          { x: idx.map((i) => r.ts[i]), y: idx.map((i) => S.freq(r.ts[i])), mode: 'lines', name: 'f exacta', line: { color: t.axis, dash: 'dash' } }]}
          layout={{ xaxis: { title: 't' }, yaxis: { title: 'Hz' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>máx |envolvente − a| en [1, 3]</th><td>{coma(r.eEnv.toExponential(2))}</td><td className="note">{id === 'baja' ? 'Bedrosian no se aplica: espectros solapados' : 'escalas separadas'}</td></tr>
        <tr><th>máx |f_inst − f| en [1, 3]</th><td>{coma(r.eFreq.toExponential(2))}</td><td className="note">donde a {'>'} 0,05</td></tr>
        <tr><th>máximo de |z|</th><td>{coma(Math.max(...r.env).toFixed(4))}</td><td className="note">FFT de 4096 puntos en [0, 4)</td></tr>
      </tbody></table>
    </div>
  );
}

function WaveletWidget() {
  const [id, setId] = useState('salto'), [M, setM] = useState(64), t = theme();
  const S = WV_SIGNALS.find((q) => q.id === id)!;
  const N = 1024, ts = useMemo(() => Array.from({ length: N }, (_, i) => i / N), []);
  const x = useMemo(() => ts.map(S.f), [S, ts]);
  const { details } = useMemo(() => haarForward(x), [x]);
  const levels = details.slice(3); // niveles 3..9
  const z = levels.map((d) => Array.from({ length: 128 }, (_, i) => { const k = Math.floor((i * d.length) / 128); return Math.log10(Math.abs(d[k]) + 1e-8); }));
  const h = useMemo(() => compressHaar(x, M), [x, M]), f = useMemo(() => compressFourier(x, M), [x, M]);
  const Ms = [8, 16, 32, 64, 128, 256];
  const curves = useMemo(() => ({ h: Ms.map((m) => compressHaar(x, m).err), f: Ms.map((m) => compressFourier(x, m).err) }), [x]);
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">señal<select value={id} onChange={(e) => setId(e.target.value)}>{WV_SIGNALS.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}</select></label>
        <label className="select">coeficientes M<select value={M} onChange={(e) => setM(+e.target.value)}>{Ms.map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={'\\psi_{j,k}(t)=2^{j/2}\\psi(2^jt-k),\\qquad |\\langle f,\\psi_{j,k}\\rangle|\\le\\tfrac14\\max|f\'|\\,2^{-3j/2}\\ \\text{donde }f\\text{ es suave}'} /></p>
      <div className="row2">
        <Plot ariaLabel="mapa de coeficientes de Haar" height={250} data={[{ z, x: Array.from({ length: 128 }, (_, i) => i / 128), y: levels.map((_, i) => `j = ${i + 3}`), type: 'heatmap', colorscale: 'Viridis', showscale: false } as any]}
          layout={{ xaxis: { title: 't' }, yaxis: { title: 'nivel' } }} />
        <Plot ariaLabel="error de compresión" height={250} data={[
          { x: Ms, y: curves.h, mode: 'lines+markers', name: 'Haar', line: { color: t.c1 } },
          { x: Ms, y: curves.f, mode: 'lines+markers', name: 'Fourier', line: { color: t.c3 } }]}
          layout={{ xaxis: { title: 'M', type: 'log' }, yaxis: { type: 'log', title: 'error relativo' } }} />
      </div>
      <table className="metrics"><tbody>
        <tr><th>error con M = {M}: Haar</th><td>{coma(h.err.toExponential(2))}</td><td className="note">Fourier: {coma(f.err.toExponential(2))} · {h.err < f.err ? 'gana Haar' : 'gana Fourier'}</td></tr>
        <tr><th>energía conservada (transformada ortonormal)</th><td>{(() => { const hf = haarForward(x); const e = hf.approx ** 2 + hf.details.flat().reduce((s, v) => s + v * v, 0); return coma((e / x.reduce((s, v) => s + v * v, 0)).toFixed(12)); })()}</td><td className="note">Σ coef² / Σ x²</td></tr>
      </tbody></table>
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
