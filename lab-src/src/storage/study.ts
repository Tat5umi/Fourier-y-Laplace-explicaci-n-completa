/**
 * Funciones de estudio (fase XIII-F): notas por resultado, marcadores, historial de unidades,
 * registro de errores, búsqueda, exportación e importación. La lógica es pura y recibe un almacén
 * con la interfaz de `localStorage`, para poder probarla sin navegador.
 */
import type { Attempt } from '../curriculum/check';
import { emptyState, type SrsState } from '../curriculum/today';

export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void }
const MEM = new Map<string, string>();
/** El almacén del navegador si existe (y es accesible); si no, uno en memoria (pruebas, modo privado estricto). */
export function kv(): KV {
  try { if (typeof localStorage !== 'undefined') { localStorage.getItem('estudio.prueba'); return localStorage; } } catch { /* bloqueado */ }
  return { getItem: (k) => MEM.get(k) ?? null, setItem: (k, v) => { MEM.set(k, v); } };
}
const K = { notes: 'estudio.notas', marks: 'estudio.marcadores', hist: 'estudio.historial' };
const read = <T,>(s: KV, k: string, d: T): T => { try { const v = s.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const write = (s: KV, k: string, v: unknown) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* almacenamiento lleno o bloqueado: se ignora */ } };

export interface Note { text: string; at: number }
export const getNotes = (s: KV) => read<Record<string, Note>>(s, K.notes, {});
export function setNote(s: KV, id: string, text: string, now = Date.now()) {
  const n = getNotes(s); if (text.trim()) n[id] = { text, at: now }; else delete n[id]; write(s, K.notes, n);
}
export const getMarks = (s: KV) => read<string[]>(s, K.marks, []);
export function toggleMark(s: KV, id: string) {
  const m = getMarks(s), i = m.indexOf(id); if (i >= 0) m.splice(i, 1); else m.unshift(id); write(s, K.marks, m); return i < 0;
}
export interface Visit { unit: string; at: number }
export const getHistory = (s: KV) => read<Visit[]>(s, K.hist, []);
/** Registra una visita; consecutivas a la misma unidad se funden; se guardan las 50 últimas. */
export function pushHistory(s: KV, unit: string, now = Date.now()) {
  // Una entrada por unidad: la visita más reciente (una lista de «visitadas recientemente», no un registro de navegación).
  write(s, K.hist, [{ unit, at: now }, ...getHistory(s).filter((v) => v.unit !== unit)].slice(0, 50));
}

/** Registro de errores: intentos incorrectos (sin los de autoevaluación), del más reciente al más antiguo, con si después se acertó. */
export function errorLog(attempts: Attempt[]) {
  const wrong = attempts.filter((a) => !a.correct && a.self === undefined).sort((a, b) => b.at - a.at);
  return wrong.map((a) => ({ ...a, fixedLater: attempts.some((b) => b.exerciseId === a.exerciseId && b.unitId === a.unitId && b.correct && b.at > a.at) }));
}

/** Búsqueda sin distinguir mayúsculas ni tildes; todas las palabras deben aparecer; el nombre pesa más. */
export const fold = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function search<T extends { id: string; name: string; text: string }>(items: T[], q: string, limit = 30) {
  const words = fold(q).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const scored = items.map((it) => {
    const n = fold(it.name), t = fold(it.text);
    if (!words.every((w) => n.includes(w) || t.includes(w) || it.id.includes(w))) return null;
    return { it, score: words.reduce((s, w) => s + (n.includes(w) ? 3 : 0) + (it.id.includes(w) ? 2 : 0) + (t.includes(w) ? 1 : 0), 0) };
  }).filter((x): x is { it: T; score: number } => !!x);
  return scored.sort((a, b) => b.score - a.score || a.it.name.localeCompare(b.it.name)).slice(0, limit).map((x) => x.it);
}

export interface StudyExport { version: 1; exportedAt: number; attempts: Attempt[]; notes: Record<string, Note>; marks: string[]; history: Visit[]; srs?: SrsState }
export const exportStudy = (s: KV, attempts: Attempt[], now = Date.now()): StudyExport => ({ version: 1, exportedAt: now, attempts, notes: getNotes(s), marks: getMarks(s), history: getHistory(s), srs: readSrs(s) });
const SRS = 'hoy.srs';
const readSrs = (s: KV): SrsState => ({ ...emptyState(), ...read<Partial<SrsState>>(s, SRS, {}) });
/** Fusión del estado de «Hoy»: por tarjeta gana la que tiene más repasos (o el repaso más reciente). */
export function mergeSrs(a: SrsState, b: SrsState): SrsState {
  const cards = { ...a.cards };
  for (const [id, c] of Object.entries(b.cards ?? {})) { const x = cards[id]; if (!x || c.reps > x.reps || (c.reps === x.reps && (c.last_review ?? '') > (x.last_review ?? ''))) cards[id] = c; }
  const k = (e: SrsState['log'][number]) => `${e.id}|${e.at}`, seen = new Set<string>();
  const log = [...a.log, ...(b.log ?? [])].sort((p, q) => p.at - q.at).filter((e) => !seen.has(k(e)) && !!seen.add(k(e))).slice(-2000);
  return { cards, log, activeUnits: [...new Set([...a.activeUnits, ...(b.activeUnits ?? [])])] };
}
/**
 * Importa notas, marcadores e historial fusionando con lo existente (la nota más reciente gana) y
 * devuelve los intentos que faltan (los que no coinciden en ejercicio, unidad e instante).
 */
export function importStudy(s: KV, data: unknown, existing: Attempt[]): Attempt[] {
  const d = data as Partial<StudyExport>;
  if (!d || d.version !== 1 || !Array.isArray(d.attempts)) throw new Error('El archivo no es una exportación de estudio de este laboratorio (versión 1).');
  const notes = getNotes(s);
  for (const [id, n] of Object.entries(d.notes ?? {})) if (!notes[id] || notes[id].at < n.at) notes[id] = n;
  write(s, K.notes, notes);
  write(s, K.marks, [...new Set([...getMarks(s), ...(d.marks ?? [])])]);
  const seen = new Set<string>();
  write(s, K.hist, [...getHistory(s), ...(d.history ?? [])].sort((a, b) => b.at - a.at).filter((v) => !seen.has(v.unit) && !!seen.add(v.unit)).slice(0, 50));
  if (d.srs && typeof d.srs === 'object') write(s, SRS, mergeSrs(readSrs(s), { ...emptyState(), ...d.srs }));
  const key = (a: Attempt) => `${a.unitId}|${a.exerciseId}|${a.at}`, have = new Set(existing.map(key));
  return d.attempts.filter((a) => a && typeof a.exerciseId === 'string' && typeof a.unitId === 'string' && !have.has(key(a)));
}
