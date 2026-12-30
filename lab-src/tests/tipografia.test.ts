/** Páginas y laboratorio componen las fórmulas igual: mismas macros y misma versión de KaTeX. */
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import common from '../../assets/common.js?raw';
import fuentes from '../../assets/fuentes.css?raw';
import hojaKatex from '../../assets/katex/katex.min.css?raw';
import indiceLab from '../index.html?raw';
import generar from '../../tools/obsidian/generar.py?raw';
import { MACROS } from '../src/ui/macros';
import { UNITS } from '../src/curriculum';
import { TEMPLATES, generate } from '../src/curriculum/exam';
import { compileReal, compileComplex } from '../src/core/expr';
import { coma, comaTex, entero } from '../src/core/formato';
import { EXTERNAL } from '../src/curriculum/catalog';
import * as REFS from '../src/content/refs';
import { laplaceSym } from '../src/symbolic/symbolic';

const PAGINAS = import.meta.glob('../../*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const FUENTES = import.meta.glob('../src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const ALOJADAS = import.meta.glob('../../assets/fonts/*.woff2', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const PAQUETE = import.meta.glob('../node_modules/@fontsource-variable/*/files/*-{latin,latin-ext,greek,extra,cyrillic}-wght-*.woff2', { query: '?inline', import: 'default' }) as Record<string, () => Promise<string>>;
const LICENCIAS = import.meta.glob('../../assets/fonts/LICENSE-*.txt', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Diferenciales en cursiva («dx», «d\\xi», «\\frac{d}{dt}») dentro de una fórmula. Quedan fuera las distancias
 *  d(x,y), los índices d_n, los límites \\int_c^d y los productos como d·p. */
function cursivas(tex: string): string[] {
  const t = tex.replace(/\\(?:text|operatorname|mathrm|mathcal|mathbf)\{[^}]*\}/g, '□')
    .replace(/\\(?:theta|tau|omega|xi|nu|sigma|zeta|eta)(?![a-zA-Z])/g, 'γ').replace(/\\[a-zA-Z]+/g, '□');
  return [...t.matchAll(/(?<![\^_])d[r-zγ](?![a-z])|□\{?\s?d(?:\^(?:\w|\{[^}]*\}))?\}?\{d/g)].map((m) => t.slice(Math.max(0, m.index - 20), m.index + 12));
}
const formulas = (s: string) => (s.match(/\$\$[\s\S]+?\$\$|\$[^$]+?\$/g) ?? []);

describe('tipografía común', () => {
  it('las macros de assets/common.js y las del laboratorio son las mismas', () => {
    const m = common.match(/const MACROS=(\{[\s\S]*?\});/)!;
    expect(JSON.parse(m[1])).toEqual(MACROS);
  });
  it('las notas de Obsidian expanden las mismas macros', () => {
    const bloque = generar.match(/\nMACROS = \{([\s\S]*?)\}\n/)![1];
    expect(Object.fromEntries([...bloque.matchAll(/r'([^']+)': r'([^']+)'/g)].map((x) => [x[1], x[2]]))).toEqual(MACROS);
  });
  it('KaTeX está en el repo, en la misma versión que el laboratorio, y ninguna página pide nada a otro servidor', () => {
    expect(hojaKatex).toContain(`KaTeX ${katex.version},`);
    for (const [p, h] of Object.entries(PAGINAS)) {
      for (const f of ['katex.min.css', 'katex.min.js', 'auto-render.min.js']) expect(h, p).toContain(`"assets/katex/${f}"`);
      expect([...h.matchAll(/<(?:script|link|img|iframe)[^>]*(?:src|href)="(https?:[^"]*)"/g)].map((m) => m[1]), p).toEqual([]);
    }
  });
  it('las fuentes de lectura están en el repo: ninguna página las pide a otro servidor', () => {
    for (const [p, h] of [...Object.entries(PAGINAS), ['lab-src/index.html', indiceLab]]) {
      expect(h, p).toMatch(/<link rel="stylesheet" href="(?:\.\.\/)?assets\/fuentes\.css"/);
      expect(h, p).not.toMatch(/fonts\.(?:googleapis|gstatic)\.com/);
    }
    const nombre = (r: string) => r.split('/').pop()!;
    const pedidas = [...fuentes.matchAll(/url\(fonts\/([\w-]+\.woff2)\)/g)].map((m) => m[1]).sort();
    expect(pedidas.length).toBe((fuentes.match(/url\(/g) ?? []).length);
    expect(Object.keys(ALOJADAS).map(nombre).sort()).toEqual(pedidas);
    expect(Object.values(LICENCIAS).filter((l) => l.includes('SIL Open Font License, Version 1.1'))).toHaveLength(2);
  });
  it('los archivos de fuentes son los de los paquetes de npm, sin modificar', async () => {
    const orig = Object.fromEntries(Object.entries(PAQUETE).map(([r, f]) => [r.split('/').pop()!, f]));
    for (const [r, datos] of Object.entries(ALOJADAS)) { const n = r.split('/').pop()!; expect(datos.length, n).toBeGreaterThan(1000); expect((await orig[n]()) === datos, n).toBe(true); }
  });
  it('las páginas usan comillas «» y coma decimal; en el código y las fórmulas fuente el decimal lleva punto', () => {
    const malos: string[] = [];
    for (const [p, h] of Object.entries(PAGINAS)) {
      const texto = h.replace(/<(script|style|pre|code)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '');
      for (const m of texto.matchAll(/.{0,20}["“”].{0,20}/g)) malos.push(`${p}: ${m[0]}`);
      expect((texto.match(/«/g) ?? []).length, p).toBe((texto.match(/»/g) ?? []).length);
      // Un número con toFixed que se muestra fuera de una fórmula pasa por coma().
      for (const m of h.matchAll(/(?:textContent=|<b>)\$\{(?!coma\()[^}`]*toFixed[^}]*\}/g)) malos.push(`${p}: ${m[0]}`);
    }
    expect(malos).toEqual([]);
    const f = (n: string) => { const m = common.match(new RegExp(`${n}=(\\w+)=>(.*?);\\n`))!; return new Function(m[1], `return ${m[2]}`) as (s: unknown) => string; };
    expect(f('window\\.coma')('0.5 y -1.25e-3, §3')).toBe('0,5 y -1,25e-3, §3');
    expect(f('const comaTex')('0.5\\pm1.25i')).toBe('0{,}5\\pm1{,}25i');
    expect(common).toContain('preProcess:comaTex');
  });
  it('el laboratorio muestra los números con coma y las citas con «»', () => {
    expect(coma('0.5 y -1.25e-3, §3')).toBe('0,5 y -1,25e-3, §3');
    expect(comaTex('0.5\\pm1.25i')).toBe('0{,}5\\pm1{,}25i');
    expect([entero(4096), entero(16001), entero(1234567)]).toEqual(['4096', '16\u202f001', '1\u202f234\u202f567']);
    const malos = Object.entries(FUENTES).filter(([p]) => /\/(?:labs|learn)\//.test(p)).flatMap(([p, s]) => [
      // número calculado que se muestra tal cual: <td>{x.toFixed(4)}</td>
      ...[...s.matchAll(/<(?:td|th|b|p|span|output|option)[^<>]*>[^<>{}]*\{(?!coma\()[^{}?]*\.to(?:Fixed|Precision|Exponential)\([1-9]\d*\)\}/g)].map((m) => `${p}: ${m[0]}`),
      ...[...s.matchAll(/toLocaleString\('es-CO'\)/g)].filter((m) => !/Date\([^)]*\)\.$/.test(s.slice(0, m.index))).map(() => `${p}: toLocaleString (usar entero())`),
    ]);
    expect(malos).toEqual([]);
    for (const c of [...Object.values(EXTERNAL), ...Object.values(REFS).flatMap((x) => (x && typeof x === 'object' ? Object.values(x) : [x]))]) if (typeof c === 'string') expect(c).not.toMatch(/["“”]/);
  });
  it('ninguna fórmula de las unidades pierde la barra inversa («\\in» escrito «\in» en el código se lee «in»)', () => {
    const malos = Object.entries(FUENTES).filter(([p]) => p.includes('/curriculum/units/')).flatMap(([p, s]) => [...s.matchAll(/(?<!\\)(?:\\\\)*\\[a-mo-tv-zA-Z|{}].{0,25}/g)].map((m) => `${p}: ${m[0]}`));
    expect(malos).toEqual([]);
  });
  it('\\sin se compone «sen», también con exponente', () => {
    for (const t of ['\\sin x', '\\sin^2 x', '\\frac{\\sin x}{x}']) {
      const h = katex.renderToString(t, { macros: { ...MACROS }, output: 'html' }).replace(/<[^>]+>/g, '');
      expect(h, t).toContain('sen'); expect(h, t).not.toContain('sin');
    }
  });
  it('ningún texto del currículo escribe «sin x» fuera de las fórmulas', () => {
    const malos: string[] = [];
    const ver = (x: unknown) => {
      if (typeof x === 'string') { if (/(?<![\\A-Za-z])(?:arc)?sinh?[²³]?(?:\(|\s?[0-9ωπθγξα]|\s[b-xz](?![\wáéíóúñ]))/.test(x.replace(/\$[^$]*\$/g, ''))) malos.push(x.slice(0, 80)); }
      else if (x && typeof x === 'object') Object.values(x).forEach(ver);
    };
    ver(UNITS);
    expect(malos).toEqual([]);
  });
  it('el analizador acepta sen, senh y arcsen como sinónimos', () => {
    for (const [a, b] of [['exp(-t)*sen(3*t)', 'exp(-t)*sin(3*t)'], ['senh(t)', 'sinh(t)'], ['arcsen(t)', 'asin(t)']]) expect(compileReal(a).f(0.4)).toBe(compileReal(b).f(0.4));
    expect(compileComplex('sen(s)').f([1, 1])).toEqual(compileComplex('sin(s)').f([1, 1]));
    const l = laplaceSym('sen(3*t)'), r = laplaceSym('sin(3*t)');
    expect(l.ok).toBe(true); expect(l).toEqual(r);
  });
  it('el detector de diferenciales distingue dx de una distancia, un índice o un límite', () => {
    for (const t of ['\\int f\\,dx', '\\int g d\\xi', '\\frac{d}{dt}f', '\\frac d{ds}', '\\frac{d^k}{dx^k}', '\\frac{\\sin x}xdx']) expect(cursivas(t), t).not.toEqual([]);
    for (const t of ['\\int f\\dd x', '\\frac{\\dd}{\\dd t}', 'd(x,y)\\le d_\\infty', '\\int_c^dD_N', '\\frac1{2d}', '4^{-n}dp', '\\Delta x']) expect(cursivas(t), t).toEqual([]);
  });
  it('los diferenciales se escriben con \\dd en el currículo, los exámenes y las páginas', () => {
    const malos: string[] = [];
    let n = 0;
    const ver = (x: unknown) => {
      if (typeof x === 'string') for (const f of formulas(x)) { n++; malos.push(...cursivas(f)); }
      else if (x && typeof x === 'object') Object.values(x).forEach(ver);
    };
    ver(UNITS);
    for (const t of TEMPLATES) for (let k = 1; k <= 5; k++) { const q = generate(t.id, k); ver([q.prompt, q.hints, q.solution, q.misconceptions]); }
    for (const h of Object.values(PAGINAS)) ver(h.replace(/<script[\s\S]*?<\/script>/g, ''));
    expect(n).toBeGreaterThan(10000);
    expect(malos).toEqual([]);
  });
  it('las fórmulas escritas en los laboratorios tampoco llevan «\\,dx» ni «\\frac{d}{dx}»', () => {
    const malos = Object.entries(FUENTES).flatMap(([p, s]) => [...s.matchAll(/\\,d(?:[r-z](?![a-z])|\\)|\\int[^'`$\n]*[^A-Za-z\\^_]d[r-z](?![A-Za-z])|frac\s?\{?d\}?\{d/g)].map((m) => `${p}: ${m[0].slice(-50)}`));
    expect(malos).toEqual([]);
  });
  it('\\dd separa el diferencial del integrando y no añade espacio al empezar una fracción', () => {
    const h = (t: string) => katex.renderToString(t, { macros: { ...MACROS }, output: 'html' });
    expect(h('f\\dd x')).toContain('margin-right:0.1667em');
    expect(h('\\dd x').replace(/<[^>]+>/g, '')).toContain('d');
    expect(h('\\dd x')).toContain('mathrm');
  });
});
