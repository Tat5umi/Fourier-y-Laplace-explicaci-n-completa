/**
 * Diagnóstico de dominio (fase XIII-E). A partir de los intentos registrados dice qué falta para
 * dominar una unidad y por qué, separando tres fuentes de evidencia:
 * - ejercicios con corrección automática (número, opción, orden);
 * - autoevaluaciones (evidencia débil: el estudiante se califica a sí mismo);
 * - reconstrucciones de demostraciones (corrección automática).
 * También mira hacia atrás en el mapa: si una unidad no avanza, ¿hay prerrequisitos sin evidencia?
 * Es una regla explícita, no un modelo estadístico: cada conclusión se puede rastrear hasta los intentos.
 */
import type { Attempt } from './check';
import { exerciseCredit, unitMastery } from './check';
import type { Skill, Unit } from './types';

export type DiagState = 'sin-evidencia' | 'en-progreso' | 'dominada';
export interface Diagnosis {
  state: DiagState;
  score: number;
  /** habilidades con ejercicios intentados y crédito < 0,5 en todos */
  weakSkills: Skill[];
  /** habilidades sin ningún intento */
  untriedSkills: Skill[];
  /** ejercicios intentados sin crédito suficiente */
  failed: string[];
  /** fracción de los aciertos que necesitaron la pista técnica (dependencia de pistas) */
  hintDependence: number;
  /** demostraciones acreditadas sólo por autoevaluación */
  proofsOnlySelf: boolean;
  /** reconstrucciones perfectas de demostraciones de la unidad */
  rebuilds: number;
  /** unidades prerrequisito sin evidencia o con puntaje < 0,5 */
  weakPrereqs: { id: string; score: number | null }[];
  /** acciones sugeridas, en orden de prioridad */
  actions: string[];
}

const SKILL_NAME: Record<Skill, string> = { comprension: 'comprensión', definicion: 'definiciones', calculo: 'cálculo', demostracion: 'demostración', contraejemplo: 'contraejemplos', computacional: 'computacional', integrador: 'integración' };

export function diagnose(u: Unit, attempts: Attempt[], prereqUnits: Unit[] = []): Diagnosis {
  const att = attempts.filter((a) => a.unitId === u.id);
  const m = unitMastery(u.exercises.map((e) => ({ id: e.id, skill: e.skill, difficulty: e.difficulty })), att);
  const bySkill = new Map<Skill, { tried: boolean; best: number }>();
  const failed: string[] = [];
  let proofAuto = 0, proofSelf = 0;
  for (const e of u.exercises) {
    const ea = att.filter((a) => a.exerciseId === e.id), c = exerciseCredit(ea);
    const s = bySkill.get(e.skill) ?? { tried: false, best: 0 };
    s.tried ||= ea.length > 0; s.best = Math.max(s.best, c); bySkill.set(e.skill, s);
    if (ea.length && c < 0.5) failed.push(e.id);
    if (e.skill === 'demostracion' && c >= 0.5) { if (e.check.type === 'autoevaluacion') proofSelf++; else proofAuto++; }
  }
  const rebuilds = new Set(att.filter((a) => a.exerciseId.startsWith('reconstruccion:') && a.correct && !a.sawSolution).map((a) => a.exerciseId)).size;
  const weakSkills = [...bySkill].filter(([, v]) => v.tried && v.best < 0.5).map(([k]) => k);
  const untriedSkills = [...bySkill].filter(([, v]) => !v.tried).map(([k]) => k);
  const correct = att.filter((a) => a.correct && a.self === undefined);
  const hintDependence = correct.length ? correct.filter((a) => a.hints >= 2).length / correct.length : 0;
  const weakPrereqs = prereqUnits.map((p) => {
    const pa = attempts.filter((a) => a.unitId === p.id);
    if (!pa.length) return { id: p.id, score: null };
    return { id: p.id, score: unitMastery(p.exercises.map((e) => ({ id: e.id, skill: e.skill, difficulty: e.difficulty })), pa).score };
  }).filter((x) => x.score === null || x.score < 0.5);

  const state: DiagState = !att.length ? 'sin-evidencia' : m.mastered ? 'dominada' : 'en-progreso';
  const actions: string[] = [];
  if (state === 'sin-evidencia') actions.push('Empieza por los ejercicios de dificultad 1–2 de comprensión y definiciones.');
  if (weakSkills.length) actions.push(`Repasa ${weakSkills.map((s) => SKILL_NAME[s]).join(', ')}: hay intentos sin acierto. Vuelve a los ejemplos resueltos antes de reintentar.`);
  if (failed.length && weakPrereqs.length) actions.push(`Antes de insistir, revisa prerrequisitos sin evidencia suficiente: ${weakPrereqs.map((p) => p.id).join(', ')}.`);
  if (hintDependence > 0.5 && correct.length >= 3) actions.push('Más de la mitad de tus aciertos usaron la pista técnica: reintenta esos ejercicios sin pistas.');
  if (proofSelf && !proofAuto && !rebuilds) actions.push('Tus demostraciones están acreditadas sólo por autoevaluación: haz una reconstrucción (orden y justificaciones se corrigen automáticamente).');
  if (untriedSkills.length && state !== 'sin-evidencia') actions.push(`Faltan intentos en: ${untriedSkills.map((s) => SKILL_NAME[s]).join(', ')}.`);
  if (state === 'dominada') actions.push('Unidad dominada: pasa a las unidades que habilita o haz una evaluación acumulativa.');
  return { state, score: m.score, weakSkills, untriedSkills, failed, hintDependence, proofsOnlySelf: proofSelf > 0 && !proofAuto && !rebuilds, rebuilds, weakPrereqs, actions };
}
