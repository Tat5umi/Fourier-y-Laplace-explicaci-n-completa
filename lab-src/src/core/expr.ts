/**
 * Evaluación de funciones escritas por el usuario.
 *
 * El texto se analiza con math.js (parse) y el árbol se traduce a código JavaScript
 * (compilación real y compilación compleja). Así una evaluación cuesta nanosegundos
 * en vez de microsegundos, lo que importa cuando una cuadratura adaptativa necesita
 * millones de evaluaciones. El resultado se valida contra math.evaluate en las pruebas.
 *
 * Convenciones (las mismas del sitio):
 *   u(t), H(t), heaviside(t): escalón de Heaviside con u(0) = 1
 *   rect(t) = 1 si |t| < 1/2, 1/2 si |t| = 1/2, 0 si no
 *   tri(t)  = max(0, 1 − |t|)
 *   sinc(t) = sin(t)/t   (sin π; coincide con Oppenheim y con el sitio)
 *   sgn(t)  = signo
 */
import { create, all, type MathNode } from 'mathjs';
import * as Cm from './complex';
import type { Cx } from './complex';
import { gamma, gammaC, erf, erfc, besselJ } from './special';

export const math = create(all, {});

const REAL_FUNCS: Record<string, string> = {
  sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', asin: 'Math.asin', acos: 'Math.acos', atan: 'Math.atan',
  atan2: 'Math.atan2', sinh: 'Math.sinh', cosh: 'Math.cosh', tanh: 'Math.tanh', asinh: 'Math.asinh',
  acosh: 'Math.acosh', atanh: 'Math.atanh', exp: 'Math.exp', log: 'Math.log', ln: 'Math.log', log10: 'Math.log10',
  log2: 'Math.log2', sqrt: 'Math.sqrt', cbrt: 'Math.cbrt', abs: 'Math.abs', floor: 'Math.floor', ceil: 'Math.ceil',
  round: 'Math.round', min: 'Math.min', max: 'Math.max', pow: 'Math.pow', sign: 'Math.sign', sgn: 'Math.sign',
  u: 'R.u', H: 'R.u', heaviside: 'R.u', rect: 'R.rect', tri: 'R.tri', sinc: 'R.sinc', gamma: 'R.gamma',
  erf: 'R.erf', erfc: 'R.erfc', sec: 'R.sec', csc: 'R.csc', cot: 'R.cot', sech: 'R.sech', csch: 'R.csch', coth: 'R.coth', besselj: 'R.besselJ', mod: 'R.mod',
};
const COMPLEX_FUNCS: Record<string, string> = {
  sin: 'C.sin', cos: 'C.cos', tan: 'C.tan', sinh: 'C.sinh', cosh: 'C.cosh', tanh: 'C.tanh', exp: 'C.exp',
  log: 'C.log', ln: 'C.log', sqrt: 'C.sqrt', pow: 'C.pow', gamma: 'K.gamma', abs: 'K.abs', conj: 'C.conj',
  re: 'K.re', im: 'K.im', arg: 'K.arg',
};
const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E, PI: Math.PI, E: Math.E, Infinity: Infinity };

const R = {
  u: (x: number) => (x >= 0 ? 1 : 0),
  rect: (x: number) => { const a = Math.abs(x); return a < 0.5 ? 1 : a === 0.5 ? 0.5 : 0; },
  tri: (x: number) => Math.max(0, 1 - Math.abs(x)),
  sinc: (x: number) => (x === 0 ? 1 : Math.sin(x) / x),
  gamma, erf, erfc,
  sec: (x: number) => 1 / Math.cos(x), csc: (x: number) => 1 / Math.sin(x), cot: (x: number) => 1 / Math.tan(x),
  sech: (x: number) => 1 / Math.cosh(x), csch: (x: number) => 1 / Math.sinh(x), coth: (x: number) => 1 / Math.tanh(x),
  besselJ: (n: number, x: number) => besselJ(n, x),
  mod: (a: number, b: number) => ((a % b) + b) % b,
};
const K = {
  gamma: gammaC,
  abs: (a: Cx): Cx => [Cm.abs(a), 0],
  re: (a: Cx): Cx => [a[0], 0],
  im: (a: Cx): Cx => [a[1], 0],
  arg: (a: Cx): Cx => [Cm.arg(a), 0],
};

export class ExprError extends Error {}

export interface CompiledReal {
  /** f(x, params) → número real (NaN si no está definido). */
  f: (x: number, p?: Record<string, number>) => number;
  tex: string;
  src: string;
  params: string[];
}
export interface CompiledComplex {
  f: (z: Cx, p?: Record<string, number>) => Cx;
  tex: string;
  src: string;
  params: string[];
}

function collectSymbols(node: MathNode, variable: string): { params: Set<string>; funcs: Set<string> } {
  const params = new Set<string>(), funcs = new Set<string>();
  node.traverse((n: any, path: string, parent: any) => {
    if (n.type === 'SymbolNode') {
      if (parent && parent.type === 'FunctionNode' && path === 'fn') { funcs.add(n.name); return; }
      if (n.name !== variable && !(n.name in CONSTANTS) && n.name !== 'i') params.add(n.name);
    }
  });
  return { params, funcs };
}

/** El sitio escribe «sen»: se aceptan sen, senh y arcsen como sinónimos de sin, sinh y asin. */
export const enIngles = (s: string) => s.replace(/(?<![\w.])(arc)?sen(h)?(?=\s*\()/g, (_, a, h) => (a ? 'a' : '') + 'sin' + (h ?? ''));

/** Analiza el texto y devuelve el árbol, con mensajes de error en español. */
export function parse(src: string): MathNode {
  const s = enIngles(src.trim());
  if (!s) throw new ExprError('Escribe una expresión.');
  try { return math.parse(s); }
  catch (e: any) { throw new ExprError('No se pudo leer la expresión: ' + String(e.message || e).replace('Unexpected', 'inesperado')); }
}

function genReal(n: any, v: string): string {
  switch (n.type) {
    case 'ConstantNode': return String(Number(n.value));
    case 'ParenthesisNode': return '(' + genReal(n.content, v) + ')';
    case 'SymbolNode':
      if (n.name === v) return 'x';
      if (n.name in CONSTANTS) return String(CONSTANTS[n.name]);
      if (n.name === 'i') throw new ExprError('La unidad imaginaria i no está permitida en una función real; usa la evaluación compleja.');
      return `P[${JSON.stringify(n.name)}]`;
    case 'OperatorNode': {
      const a = n.args.map((c: any) => genReal(c, v));
      switch (n.fn) {
        case 'add': return `(${a[0]}+${a[1]})`;
        case 'subtract': return `(${a[0]}-${a[1]})`;
        case 'multiply': return `(${a[0]}*${a[1]})`;
        case 'divide': return `(${a[0]}/${a[1]})`;
        case 'pow': return `Math.pow(${a[0]},${a[1]})`;
        case 'unaryMinus': return `(-${a[0]})`;
        case 'unaryPlus': return a[0];
        case 'mod': return `R.mod(${a[0]},${a[1]})`;
        case 'factorial': return `R.gamma(${a[0]}+1)`;
        case 'smaller': return `(${a[0]}<${a[1]}?1:0)`;
        case 'larger': return `(${a[0]}>${a[1]}?1:0)`;
        case 'smallerEq': return `(${a[0]}<=${a[1]}?1:0)`;
        case 'largerEq': return `(${a[0]}>=${a[1]}?1:0)`;
        case 'equal': return `(${a[0]}===${a[1]}?1:0)`;
        case 'unequal': return `(${a[0]}!==${a[1]}?1:0)`;
        case 'and': return `((${a[0]})&&(${a[1]})?1:0)`;
        case 'or': return `((${a[0]})||(${a[1]})?1:0)`;
        case 'not': return `((${a[0]})?0:1)`;
      }
      throw new ExprError(`Operador no soportado: ${n.op}`);
    }
    case 'ConditionalNode':
      return `((${genReal(n.condition, v)})?(${genReal(n.trueExpr, v)}):(${genReal(n.falseExpr, v)}))`;
    case 'FunctionNode': {
      const name = n.fn.name;
      if (name === 'delta' || name === 'dirac')
        throw new ExprError('δ(t) no es una función que se pueda evaluar punto a punto: es una distribución. Para impulsos usa el laboratorio de EDO (entrada impulso) o el plano complejo con F(s) = e^(−as).');
      const f = REAL_FUNCS[name];
      if (!f) throw new ExprError(`Función desconocida: ${name}. Disponibles: ${Object.keys(REAL_FUNCS).join(', ')}.`);
      return `${f}(${n.args.map((c: any) => genReal(c, v)).join(',')})`;
    }
  }
  throw new ExprError(`Construcción no soportada: ${n.type}`);
}

function genCx(n: any, v: string): string {
  switch (n.type) {
    case 'ConstantNode': return `[${Number(n.value)},0]`;
    case 'ParenthesisNode': return genCx(n.content, v);
    case 'SymbolNode':
      if (n.name === v) return 'z';
      if (n.name === 'i') return '[0,1]';
      if (n.name in CONSTANTS) return `[${CONSTANTS[n.name]},0]`;
      return `[P[${JSON.stringify(n.name)}],0]`;
    case 'OperatorNode': {
      const a = n.args.map((c: any) => genCx(c, v));
      switch (n.fn) {
        case 'add': return `C.add(${a[0]},${a[1]})`;
        case 'subtract': return `C.sub(${a[0]},${a[1]})`;
        case 'multiply': return `C.mul(${a[0]},${a[1]})`;
        case 'divide': return `C.div(${a[0]},${a[1]})`;
        case 'pow': return `C.pow(${a[0]},${a[1]})`;
        case 'unaryMinus': return `C.neg(${a[0]})`;
        case 'unaryPlus': return a[0];
      }
      throw new ExprError(`El operador ${n.op} no tiene sentido para una variable compleja.`);
    }
    case 'FunctionNode': {
      const f = COMPLEX_FUNCS[n.fn.name];
      if (!f) throw new ExprError(`La función ${n.fn.name} no está disponible con argumento complejo. Disponibles: ${Object.keys(COMPLEX_FUNCS).join(', ')}.`);
      return `${f}(${n.args.map((c: any) => genCx(c, v)).join(',')})`;
    }
  }
  throw new ExprError(`Construcción no soportada con variable compleja: ${n.type}`);
}

function toTex(node: MathNode): string {
  try { return node.toTex({ parenthesis: 'auto', implicit: 'hide' }); } catch { return node.toString(); }
}

/** Compila una función real de una variable (por omisión t). */
export function compileReal(src: string, variable = 't'): CompiledReal {
  const node = parse(src);
  const { params } = collectSymbols(node, variable);
  const code = genReal(node, variable);
  // eslint-disable-next-line no-new-func
  const g = new Function('R', 'x', 'P', `"use strict"; return ${code};`) as (r: typeof R, x: number, p: Record<string, number>) => number;
  const plist = [...params];
  const f = (x: number, p: Record<string, number> = {}) => {
    for (const k of plist) if (!(k in p)) throw new ExprError(`Falta el valor del parámetro ${k}.`);
    const y = g(R, x, p);
    return typeof y === 'number' ? y : NaN;
  };
  return { f, tex: toTex(node), src, params: plist };
}

/** Compila una función de variable compleja (por omisión s). */
export function compileComplex(src: string, variable = 's'): CompiledComplex {
  const node = parse(src);
  const { params } = collectSymbols(node, variable);
  const code = genCx(node, variable);
  // eslint-disable-next-line no-new-func
  const g = new Function('C', 'K', 'z', 'P', `"use strict"; return ${code};`) as (c: typeof Cm, k: typeof K, z: Cx, p: Record<string, number>) => Cx;
  const plist = [...params];
  const f = (z: Cx, p: Record<string, number> = {}) => {
    for (const k of plist) if (!(k in p)) throw new ExprError(`Falta el valor del parámetro ${k}.`);
    return g(Cm, K, z, p);
  };
  return { f, tex: toTex(node), src, params: plist };
}

/** TeX de una expresión o mensaje de error, para la vista previa. */
export function previewTex(src: string): { tex?: string; error?: string } {
  try { return { tex: toTex(parse(src)) }; } catch (e: any) { return { error: e.message }; }
}

/** Evaluación de referencia con math.js (más lenta); sólo para validar el compilador. */
export function referenceEval(src: string, scope: Record<string, number>): number {
  const r = math.evaluate(src, { ...scope, u: R.u, H: R.u, heaviside: R.u, rect: R.rect, tri: R.tri, sinc: R.sinc, sgn: Math.sign });
  return typeof r === 'number' ? r : NaN;
}

/** Sustituye parámetros por sus valores numéricos y devuelve el texto (para el motor simbólico). */
export function substituteParams(src: string, params: Record<string, number>): string {
  const node = parse(src).transform((n: any) => (n.type === 'SymbolNode' && n.name in params ? (params[n.name] < 0 ? new (math as any).ParenthesisNode(new (math as any).ConstantNode(params[n.name])) : new (math as any).ConstantNode(params[n.name])) : n));
  return node.toString({ implicit: 'show' } as any);
}
