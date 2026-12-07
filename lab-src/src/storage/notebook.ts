/**
 * Cuaderno de investigación: se guarda en IndexedDB (sólo en este navegador; nada sale
 * del dispositivo) y se exporta/importa en JSON. Los resultados numéricos se exportan en CSV.
 */
import { openDB, type IDBPDatabase } from 'idb';

export interface Run {
  id: string;
  lab: string;            // identificador del laboratorio
  title: string;          // resumen corto
  hash: string;           // estado completo del laboratorio (para reproducir)
  params: Record<string, unknown>;
  metrics: Record<string, number | string | null>;
  image?: string;         // PNG en data URL
  data?: { columns: string[]; rows: number[][] };
  method: string;         // método numérico usado
  createdAt: number;
}
export interface Investigation {
  id: string;
  title: string;
  question: string;
  hypothesis: string;
  method: string;
  observations: string;
  conclusions: string;
  runIds: string[];
  createdAt: number;
  updatedAt: number;
}

let dbp: Promise<IDBPDatabase> | null = null;
function db() {
  if (!dbp) dbp = openDB('laboratorio-fourier-laplace', 1, {
    upgrade(d) { d.createObjectStore('runs', { keyPath: 'id' }); d.createObjectStore('investigations', { keyPath: 'id' }); },
  });
  return dbp;
}
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export async function saveRun(r: Omit<Run, 'id' | 'createdAt'>): Promise<Run> {
  const run: Run = { ...r, id: uid(), createdAt: Date.now() };
  await (await db()).put('runs', run);
  window.dispatchEvent(new CustomEvent('notebook-changed'));
  return run;
}
export async function listRuns(): Promise<Run[]> { return ((await (await db()).getAll('runs')) as Run[]).sort((a, b) => b.createdAt - a.createdAt); }
export async function deleteRun(id: string) { await (await db()).delete('runs', id); window.dispatchEvent(new CustomEvent('notebook-changed')); }
export async function listInvestigations(): Promise<Investigation[]> { return ((await (await db()).getAll('investigations')) as Investigation[]).sort((a, b) => b.updatedAt - a.updatedAt); }
export async function saveInvestigation(i: Investigation) { await (await db()).put('investigations', { ...i, updatedAt: Date.now() }); window.dispatchEvent(new CustomEvent('notebook-changed')); }
export async function deleteInvestigation(id: string) { await (await db()).delete('investigations', id); window.dispatchEvent(new CustomEvent('notebook-changed')); }

export async function exportAll(): Promise<string> {
  return JSON.stringify({ format: 'laboratorio-fourier-laplace', version: 1, exportedAt: new Date().toISOString(), runs: await listRuns(), investigations: await listInvestigations() }, null, 2);
}
export async function importAll(json: string): Promise<{ runs: number; investigations: number }> {
  const d = JSON.parse(json);
  if (d.format !== 'laboratorio-fourier-laplace') throw new Error('El archivo no es una exportación de este laboratorio.');
  const database = await db();
  for (const r of d.runs ?? []) await database.put('runs', r);
  for (const i of d.investigations ?? []) await database.put('investigations', i);
  window.dispatchEvent(new CustomEvent('notebook-changed'));
  return { runs: (d.runs ?? []).length, investigations: (d.investigations ?? []).length };
}

export function toCSV(columns: string[], rows: (number | string | null)[][]): string {
  const esc = (v: unknown) => { const s = v === null || v === undefined ? '' : typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [columns.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}
export function download(name: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime + ';charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
