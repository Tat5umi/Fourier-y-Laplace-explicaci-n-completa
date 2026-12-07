/**
 * Cliente del Web Worker: cada cálculo pesado se envía al worker para no congelar la
 * interfaz. Si tarda más que el límite, el worker se termina y se crea uno nuevo
 * (la única forma de cancelar un cálculo en curso).
 */
import type { JobName } from './jobs';

type Pending = { resolve: (v: any) => void; reject: (e: Error) => void; timer: number };
let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function spawn() {
  worker = new Worker(new URL('./compute.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const { id, ok, result, error, ms } = e.data;
    const p = pending.get(id); if (!p) return;
    clearTimeout(p.timer); pending.delete(id);
    if (!ok) return p.reject(new Error(error));
    // Los arreglos no se pueden esparcir en un objeto: se devuelven tal cual.
    p.resolve(result && typeof result === 'object' && !Array.isArray(result) ? { ...result, __ms: ms } : result);
  };
  worker.onerror = (e) => { for (const [, p] of pending) p.reject(new Error('El worker falló: ' + e.message)); pending.clear(); worker = null; };
}

export function compute<T = any>(job: JobName, args: any, timeoutMs = 60000): Promise<T & { __ms: number }> {
  if (!worker) spawn();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      pending.delete(id);
      worker?.terminate(); worker = null;
      for (const [, p] of pending) p.reject(new Error('Cálculo cancelado al reiniciar el motor.'));
      pending.clear();
      reject(new Error(`El cálculo superó ${Math.round(timeoutMs / 1000)} s y se canceló. Reduce la resolución o el intervalo.`));
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    worker!.postMessage({ id, job, args });
  });
}
