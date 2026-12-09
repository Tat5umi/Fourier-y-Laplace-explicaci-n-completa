/**
 * Inversión de Laplace con datos ruidosos: cada evaluación de F(s) se multiplica por (1 + ε·g),
 * g gaussiana estándar. Mide cómo amplifica cada método el ruido relativo.
 */
import type { Cx } from '../core/complex';
import { talbot, stehfest, bromwichFourier, stehfestWeights, type CxFn } from './laplace';

function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function noisyF(F: CxFn, eps: number, seed: number): CxFn {
  const r = rng(seed); const g = () => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-300))) * Math.cos(2 * Math.PI * r());
  return (s: Cx) => { const v = F(s); if (eps === 0) return v; const a = 1 + eps * g(), b = eps * g(); return [v[0] * a - v[1] * b, v[0] * b + v[1] * a]; };
}
export type NoisyMethod = 'talbot' | 'stehfest' | 'bromwich';
export const runMethod = (m: NoisyMethod, F: CxFn, t: number, o: { M?: number; N?: number; K?: number; gamma?: number } = {}) =>
  m === 'talbot' ? talbot(F, t, o.M ?? 32) : m === 'stehfest' ? stehfest(F, t, o.N ?? 16) : bromwichFourier(F, t, { K: o.K ?? 2000, gamma: o.gamma ?? 1, T: 20 });
/** Error RMS (sobre realizaciones) del máximo en la malla de t. */
export function noisyError(m: NoisyMethod, F: CxFn, exact: (t: number) => number, ts: number[], eps: number, reps = 8, o: { M?: number; N?: number; K?: number; gamma?: number } = {}) {
  let acc = 0;
  for (let r = 0; r < reps; r++) { const Fn = noisyF(F, eps, 1000 + 17 * r); acc += Math.max(...ts.map((t) => Math.abs(runMethod(m, Fn, t, o) - exact(t)))) ** 2; if (eps === 0) return Math.sqrt(acc); }
  return Math.sqrt(acc / reps);
}
/** Amplificación del ruido de Stehfest en el peor caso: ‖f‖-error ≤ ε·(ln2/t)·Σ|V_k||F(s_k)|. Aquí Σ|V_k|. */
export const stehfestAmplification = (N: number) => stehfestWeights(N).reduce((s, v) => s + Math.abs(v), 0);
export const NOISE_LEVELS = [0, 1e-14, 1e-12, 1e-10, 1e-8, 1e-6, 1e-4, 1e-2];
