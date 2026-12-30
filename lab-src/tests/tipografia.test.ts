/** Páginas y laboratorio componen las fórmulas igual: mismas macros y misma versión de KaTeX. */
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import common from '../../assets/common.js?raw';
import generar from '../../tools/obsidian/generar.py?raw';
import { MACROS } from '../src/ui/macros';
import { UNITS } from '../src/curriculum';
import { compileReal, compileComplex } from '../src/core/expr';
import { laplaceSym } from '../src/symbolic/symbolic';

const PAGINAS = import.meta.glob('../../*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('tipografía común', () => {
  it('las macros de assets/common.js y las del laboratorio son las mismas', () => {
    const m = common.match(/const MACROS=(\{[\s\S]*?\});/)!;
    expect(JSON.parse(m[1])).toEqual(MACROS);
  });
  it('las notas de Obsidian expanden las mismas macros', () => {
    const bloque = generar.match(/\nMACROS = \{([\s\S]*?)\}\n/)![1];
    expect(Object.fromEntries([...bloque.matchAll(/r'([^']+)': r'([^']+)'/g)].map((x) => [x[1], x[2]]))).toEqual(MACROS);
  });
  it('las páginas cargan la versión de KaTeX instalada en el laboratorio', () => {
    const v = Object.entries(PAGINAS).flatMap(([p, h]) => [...h.matchAll(/katex@([\d.]+)/g)].map((m) => `${p}:${m[1]}`));
    expect(v.length).toBeGreaterThanOrEqual(27);
    expect(v.filter((x) => !x.endsWith(':' + katex.version))).toEqual([]);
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
});
