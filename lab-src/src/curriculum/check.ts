/**
 * Correctores de ejercicios (puros). Cada uno devuelve si la respuesta es correcta y una
 * retroalimentación que intenta nombrar el error conceptual, no sólo el resultado.
 */
import type { Checker, Choice } from './types';
import { referenceEval } from '../core/expr';

export interface Verdict { correct: boolean; feedback: string[] }

/** Lee un número escrito como 3/2, sqrt(2), cbrt(5), 1e-3, pi… (evaluado por math.js, sin variables). */
export function parseNumber(src: string): number {
  const s = src.trim().replace(',', '.');
  if (!s) throw new Error('Escribe un número.');
  const v = referenceEval(s, {});
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('No es un número real finito.');
  return v;
}

export function checkNumber(c: Extract<Checker, { type: 'numero' }>, src: string): Verdict {
  let v: number;
  try { v = parseNumber(src); } catch (e: any) { return { correct: false, feedback: [e.message] }; }
  if (Math.abs(v - c.value) <= c.tol * Math.max(1, Math.abs(c.value))) return { correct: true, feedback: ['Correcto.'] };
  const m = c.misconceptions?.find((x) => Math.abs(v - x.value) <= x.tol * Math.max(1, Math.abs(x.value)));
  return { correct: false, feedback: [m ? m.feedback : 'No es correcto. Revisa la pista conceptual antes de volver a calcular.'] };
}

export function checkChoices(options: Choice[], selected: number[], single: boolean): Verdict {
  if (!selected.length) return { correct: false, feedback: ['Elige una opción.'] };
  if (single) { const o = options[selected[0]]; return { correct: o.correct, feedback: [o.feedback] }; }
  const fb: string[] = [];
  options.forEach((o, i) => {
    const sel = selected.includes(i);
    if (sel && !o.correct) fb.push(`Sobra «${o.text}»: ${o.feedback}`);
    if (!sel && o.correct) fb.push(`Falta «${o.text}»: ${o.feedback}`);
  });
  return { correct: fb.length === 0, feedback: fb.length ? fb : ['Correcto: ' + options.filter((o) => o.correct).map((o) => o.feedback).join(' ')] };
}

/** Orden de los pasos de una demostración: indica el primer paso fuera de lugar. */
export function checkOrder(steps: string[], answer: number[], feedbackWrong: string): Verdict {
  if (answer.length !== steps.length) return { correct: false, feedback: ['Ordena todos los pasos.'] };
  const k = answer.findIndex((v, i) => v !== i);
  if (k < 0) return { correct: true, feedback: ['Correcto: cada paso usa sólo lo establecido en los anteriores.'] };
  return { correct: false, feedback: [`El paso ${k + 1} no puede ir ahí: «${steps[answer[k]]}» necesita algo que todavía no se ha establecido, o el paso que corresponde ahí es otro.`, feedbackWrong] };
}

/** Permutación determinista (para que el orden mostrado no dependa de la recarga). */
export function shuffled(n: number, seed: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i); let s = seed >>> 0 || 1;
  for (let i = n - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.every((v, i) => v === i) && n > 1) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

// ---------------------------------------------------------------- dominio
export interface Attempt { exerciseId: string; unitId: string; correct: boolean; hints: number; sawSolution: boolean; self?: number; at: number;
  /** Retroalimentación mostrada cuando la respuesta fue incorrecta (para el registro de errores). */
  feedback?: string }

/**
 * Crédito de un ejercicio a partir de sus intentos (el mejor intento válido):
 * 1 si se resolvió sin pistas; 0,85 con la pista conceptual; 0,6 con la técnica; 0 si se vio la
 * solución antes de acertar. La autoevaluación de una demostración vale como máximo 0,5 × la
 * fracción de la lista de control cumplida: es evidencia más débil que un corrector automático.
 */
export function exerciseCredit(attempts: Attempt[]): number {
  let best = 0;
  for (const a of attempts) {
    if (a.sawSolution) continue;
    if (a.self !== undefined) { best = Math.max(best, 0.5 * a.self); continue; }
    if (a.correct) best = Math.max(best, a.hints === 0 ? 1 : a.hints === 1 ? 0.85 : 0.6);
  }
  return best;
}

export interface Mastery { score: number; skills: number; proofs: number; mastered: boolean; reasons: string[] }
/** Dominio de una unidad: ≥ 80 % del puntaje ponderado por dificultad, ≥ 5 habilidades distintas acreditadas y al menos una demostración. */
export function unitMastery(exercises: { id: string; skill: string; difficulty: number }[], attempts: Attempt[]): Mastery {
  let num = 0, den = 0; const skills = new Set<string>(); let proofs = 0;
  for (const e of exercises) {
    const c = exerciseCredit(attempts.filter((a) => a.exerciseId === e.id));
    num += c * e.difficulty; den += e.difficulty;
    if (c >= 0.5) { skills.add(e.skill); if (e.skill === 'demostracion') proofs++; }
  }
  const score = den ? num / den : 0, reasons: string[] = [];
  if (score < 0.8) reasons.push(`puntaje ${(100 * score).toFixed(0)} % (se requiere 80 %)`);
  if (skills.size < 5) reasons.push(`${skills.size} habilidades acreditadas (se requieren 5)`);
  if (!proofs) reasons.push('ninguna demostración acreditada');
  return { score, skills: skills.size, proofs, mastered: !reasons.length, reasons };
}
