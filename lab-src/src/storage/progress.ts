/**
 * Intentos de ejercicios (IndexedDB, base propia para no tocar la del cuaderno). El dominio se
 * calcula a partir de estos intentos, nunca de las páginas visitadas.
 */
import { openDB, type IDBPDatabase } from 'idb';
import type { Attempt } from '../curriculum/check';

let dbp: Promise<IDBPDatabase> | null = null;
const db = () => (dbp ??= openDB('aprendizaje-fourier-laplace', 1, { upgrade(d) { const s = d.createObjectStore('attempts', { autoIncrement: true }); s.createIndex('unit', 'unitId'); } }));

export async function saveAttempt(a: Omit<Attempt, 'at'>) { await (await db()).add('attempts', { ...a, at: Date.now() }); window.dispatchEvent(new CustomEvent('progress-changed')); }
export async function attemptsFor(unitId: string): Promise<Attempt[]> { return (await (await db()).getAllFromIndex('attempts', 'unit', unitId)) as Attempt[]; }
export async function allAttempts(): Promise<Attempt[]> { return (await (await db()).getAll('attempts')) as Attempt[]; }
export async function resetUnit(unitId: string) {
  const d = await db(), tx = d.transaction('attempts', 'readwrite');
  for await (const c of tx.store.index('unit').iterate(unitId)) await c.delete();
  await tx.done; window.dispatchEvent(new CustomEvent('progress-changed'));
}
/** Importa intentos ya fechados (de una exportación de estudio). */
export async function importAttempts(list: Attempt[]) { const d = await db(), tx = d.transaction('attempts', 'readwrite'); for (const a of list) await tx.store.add(a); await tx.done; window.dispatchEvent(new CustomEvent('progress-changed')); }
