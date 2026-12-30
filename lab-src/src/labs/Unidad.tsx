/** Página de una unidad de estudio: motivación → prerrequisitos → definiciones → teoremas → ejemplos → contraejemplos → experimentos → ejercicios → conexiones → bibliografía. */
import { useEffect, useState } from 'react';
import { UNIT_BY_ID, CONCEPT_BY_ID, dependents, unitIdFromHash } from '../curriculum';
import { diagnose } from '../curriculum/diagnosis';
import { allAttempts } from '../storage/progress';
import { pushHistory, kv } from '../storage/study';
import { BLOCKS } from '../curriculum/types';
import { exerciseCredit, unitMastery, type Attempt } from '../curriculum/check';
import { attemptsFor, resetUnit } from '../storage/progress';
import { Md } from '../ui/kit';
import { ConventionTag, ExerciseCard, ExperimentPanel, MasteryBar, RefList, TheoremCard, useProgressTick } from '../learn/LearnKit';

const SECTIONS = [['motivacion', 'Motivación'], ['prerrequisitos', 'Prerrequisitos'], ['definiciones', 'Definiciones'], ['teoremas', 'Resultados y demostraciones'], ['ejemplos', 'Ejemplos resueltos'], ['contraejemplos', 'Contraejemplos y errores'], ['experimentos', 'Experimentación'], ['ejercicios', 'Ejercicios'], ['abiertos', 'Problemas abiertos'], ['conexiones', 'Conexiones'], ['bibliografia', 'Bibliografía']] as const;

export default function Unidad() {
  const id = unitIdFromHash(location.hash);
  const u = UNIT_BY_ID.get(id);
  const tick = useProgressTick();
  const [att, setAtt] = useState<Attempt[]>([]);
  const [all, setAll] = useState<Attempt[]>([]);
  useEffect(() => { if (u) attemptsFor(u.id).then(setAtt); allAttempts().then(setAll); }, [u, tick]);
  useEffect(() => { if (u) pushHistory(kv(), u.id); }, [u]);
  useEffect(() => { const v = new URLSearchParams(location.hash.split('?')[1] ?? '').get('ver'); if (v) setTimeout(() => document.getElementById('item-' + v)?.scrollIntoView({ block: 'center' }), 300); }, [id]);
  if (!u) {
    const c = CONCEPT_BY_ID.get(id);
    return <div className="lab-page"><div className="fail">{c ? `«${c.title}» está en el mapa pero su unidad todavía no está escrita.` : 'Unidad desconocida.'} <a href="#/ruta">Volver a la ruta</a></div></div>;
  }
  const m = unitMastery(u.exercises.map((e) => ({ id: e.id, skill: e.skill, difficulty: e.difficulty })), att);
  const next = dependents(u.concept).map((d) => CONCEPT_BY_ID.get(d)!);
  return (
    <div className="lab-page unit">
      <header className="labhead">
        <div className="kicker">Bloque {u.block} · {BLOCKS[u.block]}</div>
        <h1>{u.title}</h1>
        <MasteryBar score={m.score} mastered={m.mastered} reasons={m.reasons} />
        {(() => { const d = diagnose(u, all, u.prereqs.map((c) => UNIT_BY_ID.get(c.id)).filter((x): x is NonNullable<typeof x> => !!x && x.id !== u.id)); return (
          <details className="diag"><summary><b>Diagnóstico</b>: {d.state === 'sin-evidencia' ? 'sin evidencia todavía' : d.state === 'dominada' ? 'dominada' : 'en progreso'}{d.rebuilds ? ` · ${d.rebuilds} reconstrucciones correctas` : ''}</summary>
            {d.actions.length ? <ul>{d.actions.map((a, i) => <li key={i}>{a}</li>)}</ul> : null}
            {d.failed.length ? <p>Ejercicios intentados sin crédito suficiente: {d.failed.join(', ')}.</p> : null}
            {d.weakPrereqs.length ? <p>Prerrequisitos con poca evidencia: {d.weakPrereqs.map((p) => `${p.id} (${p.score === null ? 'sin intentos' : Math.round(100 * p.score) + ' %'})`).join(', ')}.</p> : null}
            <p className="note">Regla explícita a partir de tus intentos (no un modelo estadístico). Las autoevaluaciones cuentan como evidencia débil; las reconstrucciones de demostraciones se corrigen automáticamente.</p>
          </details>); })()}
        <p className="note">El dominio se mide sólo con ejercicios resueltos: abrir la unidad no cuenta. <button className="link" onClick={() => { if (confirm('¿Borrar tus intentos de esta unidad?')) resetUnit(u.id); }}>Reiniciar mi progreso aquí</button></p>
      </header>
      <div className="unit-grid">
        <nav className="unit-toc" aria-label="Secciones">{SECTIONS.map(([k, n]) => <a key={k} href={`#/u/${u.id}`} onClick={(e) => { e.preventDefault(); document.getElementById('sec-' + k)?.scrollIntoView({ behavior: 'smooth' }); }}>{n}</a>)}<a href="#/ruta">← Ruta</a></nav>
        <div className="unit-body">
          <section id="sec-motivacion"><h2>Motivación</h2>{u.motivation.map((p, i) => <Md key={i}>{p}</Md>)}</section>
          <section id="sec-prerrequisitos"><h2>Prerrequisitos y objetivos</h2>
            <ul>{u.prereqs.map((p) => { const c = CONCEPT_BY_ID.get(p.id); return <li key={p.id}>{c ? <a href={c.status === 'completo' ? `#/u/${c.id}` : `#/ruta?c=${c.id}`}><b>{c.title}</b></a> : null} <Md as="span">{p.why}</Md></li>; })}</ul>
            <div className="goals">
              <div><h4>Conceptos que hay que dominar</h4><ul>{u.goals.concepts.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><h4>Resultados que hay que comprender</h4><ul>{u.goals.results.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><h4>Demostraciones que hay que poder reproducir</h4><ul>{u.goals.proofs.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><h4>Lo que esta unidad habilita</h4><ul>{u.goals.enables.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
            {u.notation?.length ? <div className="note-box"><b>Notación y diferencias entre autores.</b>{u.notation.map((n, i) => <Md key={i}>{n}</Md>)}</div> : null}
          </section>
          <section id="sec-definiciones"><h2>Definiciones</h2>{u.definitions.map((d) => (
            <article key={d.id} className="defcard" id={'item-' + d.id}><header><span className="kind">Definición</span> <b>{d.name}</b><ConventionTag c={d.convention} id={d.id} /></header><Md as="div">{d.statement}</Md>
              {d.symbols?.length ? <div className="symbols"><b>Símbolos.</b><ul>{d.symbols.map((s, i) => <li key={i}><Md as="span">{s}</Md></li>)}</ul></div> : null}
              {d.interpretation?.length ? <div className="interp"><b>Cómo leerla.</b><ul>{d.interpretation.map((s, i) => <li key={i}><Md as="span">{s}</Md></li>)}</ul></div> : null}
              {d.refs?.length ? <details className="thmrefs"><summary>Dónde está en la bibliografía</summary><RefList refs={d.refs} /></details> : null}
            </article>))}</section>
          <section id="sec-teoremas"><h2>Resultados y demostraciones</h2><p className="note">Cada demostración se puede estudiar paso a paso: intenta el paso, pide una pista conceptual, luego una técnica, y sólo entonces muéstralo con su justificación.</p>{u.theorems.map((t) => <TheoremCard key={t.id} t={t} />)}</section>
          <section id="sec-ejemplos"><h2>Ejemplos resueltos</h2>{u.examples.map((x, i) => (
            <details key={i} className="excard example" open={i === 0}><summary><span className="diff">{'●'.repeat(x.level)}{'○'.repeat(5 - x.level)}</span> <Md as="span">{x.title}</Md></summary><Md as="div">{x.statement}</Md>
              <ol>{x.solution.map((s, j) => <li key={j}><Md as="span">{s}</Md></li>)}</ol><div className="why"><b>Por qué funciona.</b> <Md as="span">{x.why}</Md></div></details>))}</section>
          <section id="sec-contraejemplos"><h2>Contraejemplos y errores conceptuales</h2>{u.counterexamples.map((x, i) => (
            <article key={i} className="cexcard"><header><b><Md as="span">{x.title}</Md></b> <span className="violates">hipótesis que falla: <Md as="span">{x.violates}</Md></span></header><Md as="div">{x.statement}</Md><ul>{x.analysis.map((a, j) => <li key={j}><Md as="span">{a}</Md></li>)}</ul></article>))}</section>
          <section id="sec-experimentos"><h2>Experimentación</h2><div className="note-box">Un experimento numérico produce evidencia, no demostraciones. Cada uno indica qué se puede concluir y qué no.</div>{u.experiments.map((x) => <ExperimentPanel key={x.id} x={x} />)}</section>
          <section id="sec-ejercicios"><h2>Ejercicios</h2><p className="note">Graduados por habilidad y dificultad. Las pistas reducen el crédito (85 % con la conceptual, 60 % con la técnica); ver la solución lo anula. Las demostraciones se autoevalúan contra una lista de control y valen como máximo la mitad.</p>
            {u.exercises.map((e) => <ExerciseCard key={e.id} e={e} unitId={u.id} credit={exerciseCredit(att.filter((a) => a.exerciseId === e.id))} />)}</section>
          <section id="sec-abiertos"><h2>Problemas abiertos</h2>{u.openProblems?.length ? <>
            <p className="note">Preguntas de investigación sin respuesta aceptada, con su estado en la fecha que se indica. No son ejercicios ni cuentan para el dominio: sirven para ver dónde termina lo que se sabe.</p>
            {u.openProblems.map((o) => <article key={o.id} className="openprob" id={'item-' + o.id}><header><b><Md as="span">{o.title}</Md></b></header><Md as="div">{o.statement}</Md><Md as="p">{`**Qué se sabe.** ${o.known}`}</Md><Md as="p">{`**Estado (${o.status.checked.split('-').reverse().join('-')}): ${o.status.state === 'abierto' ? 'abierto' : 'demostración anunciada, sin comprobación independiente conocida'}.** ${o.status.note}`}</Md><Md as="p">{`**Relación con la unidad.** ${o.whyHere}`}</Md><RefList refs={o.refs} /></article>)}</>
            : <p className="note">Esta unidad no lista problemas abiertos.</p>}</section>
          <section id="sec-conexiones"><h2>Conexiones</h2><ul>{u.connections.map((c, i) => <li key={i}><Md as="span">{c}</Md></li>)}</ul>
            {next.length ? <p>En el mapa, esta unidad es prerrequisito de: {next.map((c, i) => <span key={c.id}>{i ? ', ' : ''}<a href={c.status === 'completo' ? `#/u/${c.id}` : `#/ruta?c=${c.id}`}>{c.title}</a></span>)}.</p> : null}</section>
          <section id="sec-bibliografia"><h2>Bibliografía de la unidad</h2><RefList refs={u.refs} /><p className="note">«Verificada en el texto»: enunciado y página comprobados en el PDF de la biblioteca. «En el índice»: la sección existe y trata el tema. «Por encabezados»: libro escaneado, capítulo leído en los encabezados de página. Los resultados marcados «elaboración del laboratorio» se redactaron aquí; sus referencias indican dónde se estudia el tema, no que el libro tenga esa misma demostración.</p></section>
        </div>
      </div>
    </div>
  );
}
