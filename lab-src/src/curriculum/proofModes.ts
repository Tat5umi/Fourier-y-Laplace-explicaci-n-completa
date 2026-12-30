/**
 * Modos de estudio de una demostración (fase XIII-E).
 *
 * - lectura: la prueba completa, con una estrategia de lectura activa;
 * - guiado: paso a paso con pistas graduales (ya existía);
 * - reconstrucción: el estudiante ordena los pasos barajados y elige la justificación de cada uno
 *   entre tres opciones. Se corrige automáticamente y cuenta como evidencia de dominio.
 *
 * Funciones puras: el componente de la interfaz sólo las llama.
 */
import type { Proof, Theorem } from './types';
import { shuffled } from './check';

export type ProofMode = 'lectura' | 'guiado' | 'reconstruccion';

/** Estrategias de estudio que se muestran con cada modo (no se corrigen). */
export const MODE_STRATEGY: Record<ProofMode, string[]> = {
  lectura: [
    'Antes de leer: localiza en el enunciado qué hipótesis parecen imprescindibles y qué conclusión hay que obtener.',
    'Al leer cada paso, nombra el resultado que lo justifica sin mirar la justificación; luego compáralo.',
    'Al terminar, señala dónde se usó cada hipótesis. Una hipótesis que no encuentras es una señal de que no entendiste algún paso (o de que sobra).',
  ],
  guiado: [
    'Escribe tu propuesta del paso antes de revelarlo, aunque sea incompleta.',
    'Las pistas van de menos a más: 1, qué clase de herramienta; 2, elegir el resultado entre tres; 3, revisar sus hipótesis. Pide la siguiente sólo si la anterior no bastó.',
    'Al ver cada paso, explica con tus palabras cómo se sigue de lo anterior antes de continuar: la autoexplicación mejora la comprensión de pruebas (Hodds, Alcock e Inglis, 2014).',
    'Si tuviste que mirar un paso, vuelve a intentarlo desde el principio al día siguiente.',
  ],
  reconstruccion: [
    'Ordena primero los pasos: cada uno sólo puede usar lo establecido antes.',
    'Busca el paso que usa la hipótesis «más fuerte»: suele estar en el centro de la prueba.',
    'Para las justificaciones, pregúntate qué resultado haría falta para pasar de la línea anterior a esta.',
  ],
};

/** Semilla determinista a partir del id (el mismo teorema se baraja igual en cada visita). */
export const seedOf = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h || 1; };

export interface RebuildTask {
  /** pasos barajados: order[i] = índice del paso original que aparece en la posición i */
  order: number[];
  /** para cada paso original, tres justificaciones (una correcta) ya barajadas, y el índice de la correcta */
  options: { texts: string[]; correct: number }[];
  /** se puede reconstruir: al menos tres pasos */
  feasible: boolean;
}

/**
 * Prepara la reconstrucción. Los distractores de cada justificación salen de los otros pasos de la
 * misma prueba y, si no alcanzan, de otras pruebas (pool), evitando repetir el texto correcto.
 */
export function rebuildTask(p: Proof, id: string, pool: string[] = []): RebuildTask {
  const n = p.steps.length, seed = seedOf(id);
  const order = shuffled(n, seed);
  const options = p.steps.map((s, i) => {
    const cands = [...p.steps.filter((_, j) => j !== i).map((x) => x.justification), ...pool].filter((t, k, a) => t !== s.justification && a.indexOf(t) === k);
    const pick = shuffled(cands.length, seed + 31 * (i + 1)).slice(0, 2).map((k) => cands[k]);
    const texts = [s.justification, ...pick];
    const perm = n >= 1 ? shuffled(texts.length, seed + 97 * (i + 1)) : [0, 1, 2];
    return { texts: perm.map((k) => texts[k]), correct: perm.indexOf(0) };
  });
  return { order, options, feasible: n >= 3 };
}

export interface RebuildGrade { orderOk: boolean; firstWrong: number; justOk: boolean[]; score: number; perfect: boolean }
/**
 * Corrige: `answer[i]` es el índice original del paso que el estudiante puso en la posición i;
 * `chosen[j]` es la opción elegida para la justificación del paso original j.
 * El puntaje pesa la mitad el orden (fracción de posiciones correctas) y la mitad las justificaciones.
 */
export function gradeRebuild(task: RebuildTask, answer: number[], chosen: number[]): RebuildGrade {
  const n = task.options.length;
  const pos = answer.filter((v, i) => v === i).length;
  const justOk = task.options.map((o, j) => chosen[j] === o.correct);
  const score = 0.5 * (pos / n) + 0.5 * (justOk.filter(Boolean).length / n);
  const firstWrong = answer.findIndex((v, i) => v !== i);
  return { orderOk: firstWrong < 0, firstWrong, justOk, score, perfect: firstWrong < 0 && justOk.every(Boolean) };
}

/** Teoremas que admiten reconstrucción (con prueba de al menos tres pasos). */
export const rebuildable = (t: Theorem) => !!t.proof && t.proof.steps.length >= 3;
