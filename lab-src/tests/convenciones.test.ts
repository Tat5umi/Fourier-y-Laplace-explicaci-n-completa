/** Toda fórmula con una transformada de Fourier lleva su convención: data-conv en las páginas, `convention` en el laboratorio. */
import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/curriculum';
import { CONVENTION_LABEL, SERIES_UNITS } from '../src/curriculum/convention';
import common from '../../assets/common.js?raw';

const PAGINAS = import.meta.glob('../../*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const VACIOS = new Set(['meta', 'link', 'input', 'br', 'img', 'hr', 'source', 'col', 'wbr']);
/** \hat, \widehat o \Fou: lo que delata una transformada. Los coeficientes de una serie llevan su normalización escrita. */
const PIDE = /\\(?:wide)?hat(?![a-zA-Z])|\\Fou(?![a-zA-Z])/;

function sinMarca(html: string): string[] {
  const s = html.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, '');
  const pila: { t: string; c: boolean }[] = [], out: string[] = [];
  let fin = 0;
  for (const m of s.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g)) {
    const txt = s.slice(fin, m.index); fin = m.index + m[0].length;
    if (PIDE.test(txt) && !pila.some((e) => e.c)) out.push(txt.trim().slice(0, 90));
    const t = m[2].toLowerCase();
    if (m[1]) { const i = pila.map((e) => e.t).lastIndexOf(t); if (i >= 0) pila.length = i; }
    else if (!VACIOS.has(t) && !m[3].endsWith('/')) pila.push({ t, c: /\sdata-conv="/.test(m[3]) });
  }
  return out;
}

describe('marcas de convención de Fourier en las páginas', () => {
  it('el detector funciona', () => {
    expect(sinMarca('<p>$\\hat f$</p>')).toHaveLength(1);
    expect(sinMarca('<div data-conv="angular"><p>$\\hat f$</p></div><p>$\\Fou f$</p>')).toEqual(['$\\Fou f$']);
  });
  it('ninguna fórmula con transformada queda sin marca', () => {
    expect(Object.keys(PAGINAS).length).toBeGreaterThanOrEqual(9);
    expect(Object.entries(PAGINAS).flatMap(([p, h]) => sinMarca(h).map((t) => `${p.split('/').pop()}: ${t}`))).toEqual([]);
  });
  it('los valores usados existen en common.js y la tabla de destino también', () => {
    const usados = new Set(Object.values(PAGINAS).flatMap((h) => [...h.matchAll(/\sdata-conv="([^"]*)"/g)].map((m) => m[1])));
    expect([...usados].sort()).toEqual(['ambas', 'angular', 'dft', 'ordinaria']);
    for (const u of usados) expect(common).toMatch(new RegExp(`\\n  ${u}:`));
    expect(Object.entries(PAGINAS).find(([p]) => p.endsWith('/fourier.html'))![1]).toContain('id="convenciones"');
  });
});

describe('marcas de convención de Fourier en el laboratorio', () => {
  /** Además de \hat y \widehat, los núcleos e^{±iω…} y e^{−2πi…}: hay resultados que escriben la integral sin nombrarla. */
  const PIDE_LAB = /\\(?:wide)?hat(?![a-zA-Z])|e\^\{-?i\\omega(?![a-zA-Z_])|e\^\{-2\\pi i/;
  const items = UNITS.filter((u) => !SERIES_UNITS.includes(u.id)).flatMap((u) => [
    ...u.definitions.map((d) => ({ id: d.id, convention: d.convention, txt: d.statement })),
    ...u.theorems.map((t) => ({ id: t.id, convention: t.convention, txt: [t.statement, ...(t.proof?.steps ?? []).map((s) => s.claim), t.proof?.conclusion ?? ''].join('\n') })),
  ]);
  it('ninguna definición ni resultado con transformada queda sin marca', () => {
    expect(items.filter((x) => PIDE_LAB.test(x.txt) && !x.convention).map((x) => x.id)).toEqual([]);
    expect(items.filter((x) => x.convention).length).toBeGreaterThanOrEqual(45);
  });
  it('la marca no contradice los núcleos escritos en el enunciado', () => {
    const st = new Map(UNITS.flatMap((u) => [...u.definitions, ...u.theorems]).map((x) => [x.id, x]));
    const malas = [...st.values()].filter((x) => x.id !== 'pl-convenciones' && x.convention && (
      (/e\^\{-?i\\omega(?![a-zA-Z_])/.test(x.statement) && x.convention !== 'angular') ||
      (/e\^\{-?2\\pi i/.test(x.statement) && !['ordinaria', 'dft'].includes(x.convention)))).map((x) => x.id);
    expect(malas).toEqual([]);
  });
  it('los rótulos son los mismos que en las páginas', () => {
    for (const [k, l] of Object.entries(CONVENTION_LABEL)) expect(common).toContain(`${k}:['${l.short}','${l.detail}']`);
  });
});
