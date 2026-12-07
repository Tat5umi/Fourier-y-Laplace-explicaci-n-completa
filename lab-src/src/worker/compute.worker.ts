/// <reference lib="webworker" />
import { JOBS, type JobName } from './jobs';

self.onmessage = async (e: MessageEvent<{ id: number; job: JobName; args: any }>) => {
  const { id, job, args } = e.data;
  const t0 = performance.now();
  try {
    const result = await (JOBS[job] as (a: any) => any)(args);
    (self as any).postMessage({ id, ok: true, result, ms: performance.now() - t0 });
  } catch (err: any) {
    (self as any).postMessage({ id, ok: false, error: String(err?.message ?? err) });
  }
};
