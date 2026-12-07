/**
 * Funciones especiales reales y complejas.
 * Cada aproximación indica su método y su precisión esperada; las pruebas
 * de src/validation las contrastan con valores de referencia.
 */
import { type Cx, add, div, mul, exp, log, sin, pow } from './complex';

const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];

/** Γ(x) real por Lanczos (g = 7, n = 9) con reflexión. Error relativo ≈ 1e-15 en (0, 170). */
export function gamma(x: number): number {
  if (Number.isInteger(x) && x <= 0) return NaN; // polos
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  x -= 1;
  let a = LANCZOS[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
  return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a;
}

/** Γ(z) complejo por Lanczos con reflexión. */
export function gammaC(z: Cx): Cx {
  if (z[0] < 0.5) {
    const s = sin([Math.PI * z[0], Math.PI * z[1]]);
    return div([Math.PI, 0], mul(s, gammaC([1 - z[0], -z[1]])));
  }
  const zz: Cx = [z[0] - 1, z[1]];
  let a: Cx = [LANCZOS[0], 0];
  for (let i = 1; i < 9; i++) a = add(a, div([LANCZOS[i], 0], [zz[0] + i, zz[1]]));
  const t: Cx = [zz[0] + 7.5, zz[1]];
  const tp = pow(t, [zz[0] + 0.5, zz[1]]);
  return mul(mul([Math.sqrt(2 * Math.PI), 0], mul(tp, exp([-t[0], -t[1]]))), a);
}
export const logGammaC = (z: Cx): Cx => log(gammaC(z));

/**
 * erf(x): serie de Taylor para |x| < 2.5 y fracción continua de Lentz para erfc en |x| ≥ 2.5.
 * Error absoluto < 1e-14 (verificado en las pruebas contra valores tabulados).
 */
export function erf(x: number): number {
  if (x < 0) return -erf(-x);
  if (x < 2.5) {
    let sum = x, term = x;
    const x2 = x * x;
    for (let n = 1; n < 200; n++) {
      term *= -x2 / n;
      const add = term / (2 * n + 1);
      sum += add;
      if (Math.abs(add) < 1e-17 * Math.abs(sum)) break;
    }
    return (2 / Math.sqrt(Math.PI)) * sum;
  }
  return 1 - erfc(x);
}
export function erfc(x: number): number {
  if (x < 2.5) return 1 - erf(x);
  // erfc(x) = e^{-x²}/√π · 1/(x + 1/2/(x + 1/(x + 3/2/(x + ...)))) evaluada con Lentz
  const tiny = 1e-300;
  let f = x, C = x, D = 0;
  for (let n = 1; n < 300; n++) {
    const an = n / 2;
    D = x + an * D; D = Math.abs(D) < tiny ? tiny : D; D = 1 / D;
    C = x + an / C; C = Math.abs(C) < tiny ? tiny : C;
    const delta = C * D; f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return Math.exp(-x * x) / (Math.sqrt(Math.PI) * f);
}

/** Bessel J_n(x), n entero ≥ 0, por la integral de Bessel con regla del trapecio periódica (convergencia espectral). */
export function besselJ(n: number, x: number): number {
  const M = Math.max(64, Math.ceil(Math.abs(x)) + 64);
  let s = 0;
  for (let k = 0; k < M; k++) { const th = (Math.PI * (k + 0.5)) / M; s += Math.cos(n * th - x * Math.sin(th)); }
  return s / M;
}
