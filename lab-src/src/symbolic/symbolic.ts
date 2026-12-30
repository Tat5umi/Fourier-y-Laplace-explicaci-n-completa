/**
 * Cálculo simbólico con Nerdamer 2 (Apache-2.0). Se ejecuta dentro del Web Worker, porque
 * algunas expresiones pueden tardar y así se pueden cancelar sin congelar la interfaz.
 * Cuando Nerdamer no sabe calcular algo devuelve la llamada sin evaluar (p. ej.
 * "laplace(e^t^2, t, s)"); eso se detecta y se informa como "sin forma cerrada", nunca
 * como un resultado.
 */
import nerdamer from 'nerdamer';
import { math, compileComplex, enIngles } from '../core/expr';
import { horner } from '../numeric/roots';

export interface SymResult { ok: boolean; text?: string; tex?: string; reason?: string }

/** Adapta la sintaxis de math.js a Nerdamer (u/H → heaviside). */
export function toNerdamer(src: string): string {
  return enIngles(src).replace(/\b(u|H)\s*\(/g, 'heaviside(').replace(/\bln\s*\(/g, 'log(');
}

const UNSUPPORTED = /\b(rect|tri|sinc|sgn|sign|abs|floor|ceil|round|mod|erf|erfc|gamma|besselj|max|min)\s*\(|\?|<|>|==/;

function wrap(fn: () => any, unevaluated: RegExp): SymResult {
  try {
    const r = fn();
    const text = r.text();
    if (unevaluated.test(text)) return { ok: false, reason: 'Nerdamer no encontró una forma cerrada.' };
    let tex = '';
    try { tex = r.toTeX(); } catch { /* ignore */ }
    return { ok: true, text, tex };
  } catch (e: any) {
    return { ok: false, reason: 'Nerdamer no pudo calcularla: ' + String(e?.message ?? e) };
  }
}

export function laplaceSym(fSrc: string): SymResult {
  if (UNSUPPORTED.test(fSrc)) return { ok: false, reason: 'La expresión usa funciones por tramos o especiales que el motor simbólico no transforma; se usa sólo el cálculo numérico.' };
  return wrap(() => nerdamer(`laplace(${toNerdamer(fSrc)},t,s)`), /laplace\(/);
}

export function iltSym(FSrc: string): SymResult {
  return wrap(() => nerdamer(`ilt(${toNerdamer(FSrc)},s,t)`), /ilt\(|ilaplace\(/);
}

/** Sintaxis de Nerdamer a math.js (heaviside → u). */
export function toMath(src: string): string { return src.replace(/\bheaviside\s*\(/g, 'u('); }

export function texOf(src: string): string {
  try { return (nerdamer(toNerdamer(src)) as any).toTeX(); } catch { return src; }
}

/**
 * Si F es racional en s con coeficientes numéricos, devuelve numerador y denominador
 * (coeficientes de mayor a menor grado). Si no, null.
 */
export function rationalCoefficients(FSrc: string): { num: number[]; den: number[] } | null {
  try {
    const F: any = nerdamer(toNerdamer(FSrc));
    const n = nerdamer('expand(' + F.numerator().text() + ')'), d = nerdamer('expand(' + F.denominator().text() + ')');
    const vars = new Set([...n.variables(), ...d.variables()]);
    if ([...vars].some((v) => v !== 's')) return null;
    const ok = (e: any) => /^[0-9s+\-*^.()\s/]+$/.test(e.text());
    if (!ok(n) || !ok(d)) return null;
    const cn = (nerdamer as any).coeffs(n.text(), 's'), cd = (nerdamer as any).coeffs(d.text(), 's');
    const toNums = (c: any) => {
      const arr = (c.elements ?? c) as any[];
      return arr.map((x: any) => Number(math.evaluate(String(x.toString ? x.toString() : x)))).reverse();
    };
    const num = toNums(cn), den = toNums(cd);
    if (![...num, ...den].every(Number.isFinite) || den.length < 1) return null;
    // comprobación: N/D debe coincidir con F en puntos complejos arbitrarios
    const Fc = compileComplex(toMath(FSrc), 's');
    for (const z of [[0.37, 1.31], [-0.71, 0.53], [2.3, -1.7]] as [number, number][]) {
      const Fv = Fc.f(z), N = horner(num.map((c) => [c, 0] as [number, number]), z).p, D = horner(den.map((c) => [c, 0] as [number, number]), z).p;
      const q = D[0] * D[0] + D[1] * D[1], r = [(N[0] * D[0] + N[1] * D[1]) / q, (N[1] * D[0] - N[0] * D[1]) / q];
      if (!(Math.hypot(r[0] - Fv[0], r[1] - Fv[1]) <= 1e-8 * (1 + Math.hypot(Fv[0], Fv[1])))) return null;
    }
    return { num, den };
  } catch { return null; }
}
