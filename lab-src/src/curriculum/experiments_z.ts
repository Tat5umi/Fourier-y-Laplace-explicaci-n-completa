/**
 * Cálculos del experimento de la transformada Z: H(z) = 1/((1 − p z⁻¹)(1 − p̄ z⁻¹)), p = r e^{iθ}.
 */
import { cx, mul, sub, div, abs, type Cx } from '../core/complex';

/** Respuesta al impulso por la recurrencia h[n] = 2r cosθ h[n−1] − r² h[n−2] + δ[n]. */
export function respuestaZ(r: number, th: number, n: number): number[] {
  const h: number[] = [], a = 2 * r * Math.cos(th), b = r * r;
  for (let k = 0; k < n; k++) h.push((k === 0 ? 1 : 0) + a * (h[k - 1] ?? 0) - b * (h[k - 2] ?? 0));
  return h;
}
/** Fórmula cerrada: rⁿ sen((n+1)θ)/sen θ; en θ = 0 y θ = π, su límite. */
export function respuestaCerrada(r: number, th: number, n: number): number {
  const s = Math.sin(th);
  if (Math.abs(s) < 1e-12) return (n + 1) * (Math.cos(th) * r) ** n;
  return (r ** n * Math.sin((n + 1) * th)) / s;
}
export function HdeZ(r: number, th: number, z: Cx): Cx {
  const w = div(cx(1), z), f = (p: Cx) => sub(cx(1), mul(p, w));
  return div(cx(1), mul(f([r * Math.cos(th), r * Math.sin(th)]), f([r * Math.cos(th), -r * Math.sin(th)])));
}
export const gananciaZ = (r: number, th: number, W: number) => abs(HdeZ(r, th, [Math.cos(W), Math.sin(W)]));

/** (1/2πi)∮ H z^{n−1} dz con la regla del trapecio en N puntos de |z| = ρ: (ρⁿ/N) Σ H(z_k) e^{2πikn/N}. */
export function inversaTrapecio(r: number, th: number, rho: number, N: number, n: number): number {
  let s = 0;
  for (let k = 0; k < N; k++) {
    const a = (2 * Math.PI * k) / N, H = HdeZ(r, th, [rho * Math.cos(a), rho * Math.sin(a)]), b = a * n;
    s += H[0] * Math.cos(b) - H[1] * Math.sin(b);
  }
  return (rho ** n * s) / N;
}
/** Error previsto cuando ρ > r: aliasing en el tiempo, Σ_{j≥1} h[n+jN] ρ^{−jN}. */
export function aliasTiempo(r: number, th: number, rho: number, N: number, n: number): number {
  if (rho <= r) return NaN;
  let s = 0;
  for (let j = 1; j < 4000; j++) {
    const m = n + j * N, cota = (m + 1) * Math.exp(m * Math.log(r) - j * N * Math.log(rho));
    s += (respuestaCerrada(1, th, m)) * Math.exp(m * Math.log(r) - j * N * Math.log(rho));
    if (cota < 1e-18) break;
  }
  return s;
}
