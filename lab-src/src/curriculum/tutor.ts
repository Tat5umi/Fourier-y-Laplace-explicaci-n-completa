/**
 * Tutor de nivel 0 (propuesta, eje C): escalera de pistas determinista para el modo guiado.
 *
 * No usa modelos de lenguaje ni inventa texto matemático: todo sale de los datos de la prueba
 * (los `uses` de cada paso, las hipótesis de los resultados citados y las pistas escritas a mano).
 * Escalones:
 *   1. qué clase de herramienta necesita el paso (y la pista conceptual, si existe);
 *   2. elegir entre tres resultados el que usa el paso (uno es el correcto);
 *   3. revisar las hipótesis del resultado que se usa (y la pista técnica, si existe);
 *   4. ver el paso con su justificación (es lo que «cuesta»).
 * La métrica que importa es cuántos pasos se anticipan sin ayuda (nivel 0) o con poca.
 */
import type { Definition, Proof, Theorem } from './types';
import { ITEMS, ancestors } from './index';
import { seedOf } from './proofModes';
import { shuffled } from './check';

export type ItemRef = { id: string; name: string };
export interface Ladder {
  /** Escalón 1. */
  kind: string;
  concept?: string;
  /** Escalón 2: null si el paso no cita resultados del laboratorio. */
  choice: { options: ItemRef[]; correct: number } | null;
  /** Escalón 3: lo que hay que revisar de cada resultado usado. */
  review: { id: string; name: string; lines: string[] }[];
  tech?: string;
}

const nameOf = (id: string) => (ITEMS.get(id)?.item as Theorem | Definition | undefined)?.name ?? id;

const KIND_WORD: Record<string, string> = { teorema: 'teorema', proposicion: 'proposición', lema: 'lema', corolario: 'corolario', axioma: 'axioma' };
function kindOf(id: string): string {
  const it = ITEMS.get(id); if (!it) return 'resultado';
  return it.type === 'definicion' ? 'definición' : KIND_WORD[(it.item as Theorem).kind] ?? 'resultado';
}
const plural = (w: string, n: number) => (n === 1 ? w : w.endsWith('n') ? w.replace(/ón$/, 'ones') : w + 's');

/**
 * Candidatos a distractor, en orden de cercanía: lo que usan los otros pasos de la misma prueba,
 * lo que usa el teorema, lo demás de su unidad y, al final, lo de las unidades previas.
 */
export function distractorPool(thmId: string, p: Proof, i: number): string[] {
  const own = new Set(p.steps[i].uses ?? []);
  const t = ITEMS.get(thmId); const out: string[] = [];
  const add = (x: string) => { if (!own.has(x) && x !== thmId && ITEMS.has(x) && !out.includes(x)) out.push(x); };
  p.steps.forEach((s, j) => { if (j !== i) (s.uses ?? []).forEach(add); });
  ((t?.item as Theorem | undefined)?.uses ?? []).forEach(add);
  if (t) {
    for (const d of t.unit.definitions) add(d.id);
    for (const x of t.unit.theorems) add(x.id);
    for (const uid of ancestors(t.unit.id).reverse()) for (const [id, it] of ITEMS) if (it.unit.id === uid) add(id);
  }
  return out;
}

/** La escalera de un paso. `key` distingue pruebas alternativas del mismo teorema. */
export function ladderFor(thmId: string, p: Proof, i: number, key = ''): Ladder {
  const s = p.steps[i];
  const uses = (s.uses ?? []).filter((x) => ITEMS.has(x));
  let kind: string;
  if (!uses.length) kind = 'Este paso no cita ningún resultado del laboratorio: es una cuenta o una consecuencia directa de los pasos anteriores y de las hipótesis. Mira qué tienes ya escrito y qué falta para llegar a la meta.';
  else {
    const counts = new Map<string, number>();
    for (const x of uses) counts.set(kindOf(x), (counts.get(kindOf(x)) ?? 0) + 1);
    const parts = [...counts].map(([w, n]) => `${n} ${plural(w, n)}`).join(', ');
    kind = `Este paso se apoya en ${uses.length === 1 ? 'un resultado ya establecido' : uses.length + ' resultados ya establecidos'} (${parts}). Pregúntate qué resultado permite pasar de la línea anterior a esta.`;
  }
  let choice: Ladder['choice'] = null;
  if (uses.length) {
    const seed = seedOf(`${thmId}|${key}|${i}`);
    const pool = distractorPool(thmId, p, i);
    // los dos primeros candidatos cercanos, barajados de forma determinista entre los 6 más cercanos
    const near = pool.slice(0, 6), pick = shuffled(near.length, seed).slice(0, 2).map((k) => near[k]);
    if (pick.length === 2) {
      const correctId = uses[seed % uses.length];
      const ids = [correctId, ...pick], perm = shuffled(3, seed + 13);
      choice = { options: perm.map((k) => ({ id: ids[k], name: nameOf(ids[k]) })), correct: perm.indexOf(0) };
    }
  }
  const review = uses.map((id) => {
    const it = ITEMS.get(id)!;
    if (it.type === 'definicion') return { id, name: nameOf(id), lines: [(it.item as Definition).statement] };
    const t = it.item as Theorem;
    return { id, name: t.name, lines: t.hypotheses.length ? t.hypotheses : ['Sin hipótesis adicionales: ' + t.statement] };
  });
  return { kind, concept: s.hintConcept, choice, review, tech: s.hintTech };
}

// ---------------------------------------------------------------- registro de pistas
export interface HintEvent { thm: string; step: number; level: 0 | 1 | 2 | 3; pickedRight?: boolean; at: number }
/** Resumen de una pasada por la prueba: pasos anticipados sin ayuda y con cada nivel. */
export function summarize(ev: HintEvent[], nSteps: number) {
  const byStep = new Map<number, HintEvent>();
  for (const e of ev) byStep.set(e.step, e);            // el último registro de cada paso
  const levels = [0, 0, 0, 0];
  for (const e of byStep.values()) levels[e.level]++;
  return { levels, unaided: levels[0], total: nSteps, picks: [...byStep.values()].filter((e) => e.pickedRight !== undefined).map((e) => e.pickedRight!) };
}
