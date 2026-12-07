/** Polinomios con coeficientes reales, de mayor a menor grado. */
export function polyMul(a: number[], b: number[]): number[] {
  const r = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j];
  return r;
}
export function polyAdd(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length), r = new Array(n).fill(0);
  for (let i = 0; i < a.length; i++) r[n - a.length + i] += a[i];
  for (let i = 0; i < b.length; i++) r[n - b.length + i] += b[i];
  return r;
}
export function polyTrim(a: number[]): number[] { let i = 0; while (i < a.length - 1 && Math.abs(a[i]) < 1e-300) i++; return a.slice(i); }
export function polyToString(a: number[], v = 's'): string {
  const n = a.length - 1;
  return a.map((c, i) => `(${c})*${v}^${n - i}`).join('+');
}
