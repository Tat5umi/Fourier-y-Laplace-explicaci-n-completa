/** Toda fórmula de las páginas con una transformada de Fourier está dentro de un bloque con data-conv. */
import { describe, expect, it } from 'vitest';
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
