/**
 * Aritmética compleja mínima sobre pares [re, im].
 * Se usa un arreglo de dos números (y no una clase) porque los bucles numéricos
 * crean millones de valores y los arreglos pequeños son baratos para el motor JS.
 */
export type Cx = [number, number];

export const cx = (re: number, im = 0): Cx => [re, im];
export const add = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const scale = (a: Cx, k: number): Cx => [a[0] * k, a[1] * k];
export const conj = (a: Cx): Cx => [a[0], -a[1]];
export const abs = (a: Cx): number => Math.hypot(a[0], a[1]);
export const arg = (a: Cx): number => Math.atan2(a[1], a[0]);
export const neg = (a: Cx): Cx => [-a[0], -a[1]];

/** Cociente con el escalamiento de Smith para evitar desbordes. */
export function div(a: Cx, b: Cx): Cx {
  const [c, d] = b;
  if (Math.abs(c) >= Math.abs(d)) {
    if (c === 0 && d === 0) return [NaN, NaN];
    const r = d / c, den = c + d * r;
    return [(a[0] + a[1] * r) / den, (a[1] - a[0] * r) / den];
  }
  const r = c / d, den = c * r + d;
  return [(a[0] * r + a[1]) / den, (a[1] * r - a[0]) / den];
}

export function exp(a: Cx): Cx {
  const r = Math.exp(a[0]);
  return [r * Math.cos(a[1]), r * Math.sin(a[1])];
}
/** Rama principal del logaritmo: Im ∈ (−π, π]. */
export const log = (a: Cx): Cx => [Math.log(abs(a)), arg(a)];
/** Rama principal de la raíz: corte sobre el semieje real negativo. */
export function sqrt(a: Cx): Cx {
  const r = abs(a);
  if (r === 0) return [0, 0];
  const re = Math.sqrt((r + a[0]) / 2);
  const im = Math.sqrt(Math.max(0, (r - a[0]) / 2));
  return [re, a[1] < 0 ? -im : im];
}
export function pow(a: Cx, b: Cx): Cx {
  if (a[0] === 0 && a[1] === 0) return b[0] === 0 && b[1] === 0 ? [1, 0] : [0, 0];
  if (b[1] === 0 && Number.isInteger(b[0]) && Math.abs(b[0]) <= 64) return powInt(a, b[0]);
  return exp(mul(b, log(a)));
}
export function powInt(a: Cx, n: number): Cx {
  let r: Cx = [1, 0], base = a, k = Math.abs(n);
  while (k > 0) { if (k & 1) r = mul(r, base); base = mul(base, base); k >>= 1; }
  return n < 0 ? div([1, 0], r) : r;
}
export const sin = (a: Cx): Cx => [Math.sin(a[0]) * Math.cosh(a[1]), Math.cos(a[0]) * Math.sinh(a[1])];
export const cos = (a: Cx): Cx => [Math.cos(a[0]) * Math.cosh(a[1]), -Math.sin(a[0]) * Math.sinh(a[1])];
export const sinh = (a: Cx): Cx => [Math.sinh(a[0]) * Math.cos(a[1]), Math.cosh(a[0]) * Math.sin(a[1])];
export const cosh = (a: Cx): Cx => [Math.cosh(a[0]) * Math.cos(a[1]), Math.sinh(a[0]) * Math.sin(a[1])];
export const tan = (a: Cx): Cx => div(sin(a), cos(a));
export const tanh = (a: Cx): Cx => div(sinh(a), cosh(a));
export const isFiniteCx = (a: Cx) => Number.isFinite(a[0]) && Number.isFinite(a[1]);
