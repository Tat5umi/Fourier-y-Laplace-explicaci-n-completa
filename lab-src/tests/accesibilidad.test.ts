/** Accesibilidad que se puede comprobar en el código (lo demás, en `tools/accesibilidad.py`, con navegador). */
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { MACROS } from '../src/ui/macros';
import { comaTex } from '../src/core/formato';

const PAGINAS = Object.entries(import.meta.glob('../../*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)
  .map(([ruta, html]) => ({ f: ruta.split('/').pop()!, html }));

describe('accesibilidad de las páginas', () => {
  it('cada gráfica lleva una descripción propia', () => {
    const malas: string[] = [];
    for (const { f, html } of PAGINAS) {
      const textos = [...html.matchAll(/<canvas ([^>]*)>/g)].map((m) => {
        const t = /aria-label="([^"]+)"/.exec(m[1])?.[1] ?? '';
        if (!/role="img"/.test(m[1]) || t.length < 14 || /[$\\]/.test(t)) malas.push(`${f}: ${m[1]}`);
        return t;
      });
      if (new Set(textos).size !== textos.length) malas.push(`${f}: descripciones repetidas`);
    }
    expect(malas).toEqual([]);
  });
  it('cada mando está dentro de una etiqueta con texto', () => {
    const malas = PAGINAS.flatMap(({ f, html }) => {
      const conEtiqueta = new Set([...html.matchAll(/<label>([\s\S]*?)<\/label>/g)]
        .filter((m) => m[1].replace(/<select[\s\S]*?<\/select>|<[^>]+>/g, '').trim()).flatMap((m) => [...m[1].matchAll(/<(?:input|select)[^>]* id="(\w+)"/g)].map((x) => x[1])));
      return [...html.matchAll(/<(?:input|select)[^>]*>/g)].map((m) => /id="(\w+)"/.exec(m[0])?.[1] ?? m[0]).filter((id) => !conEtiqueta.has(id)).map((id) => `${f}: ${id}`);
    });
    expect(malas).toEqual([]);
  });
  it('un solo h1, sin saltos de nivel y sin cabeceras de tabla vacías', () => {
    for (const { f, html } of PAGINAS) {
      const niveles = [...html.matchAll(/<h([1-6])[ >]/g)].map((m) => +m[1]);
      expect(niveles.filter((n) => n === 1), f).toHaveLength(1);
      expect(niveles.every((n, i) => !i || n <= niveles[i - 1] + 1), f).toBe(true);
      expect(html, f).not.toMatch(/<th[^>]*>\s*<\/th>/);
    }
  });
});

describe('MathML que lee el lector de pantalla', () => {
  const ml = (t: string) => katex.renderToString(comaTex(t), { macros: { ...MACROS } });
  it('KaTeX lo pone junto al dibujo, que queda oculto', () => {
    expect(ml('x')).toMatch(/<span class="katex-mathml"><math[\s\S]*<span class="katex-html" aria-hidden="true">/);
  });
  it('un decimal es un solo número y «sen» una sola palabra', () => {
    expect(ml('0.25')).toContain('<mn>0,25</mn>');
    expect(ml('\\sin t')).toContain('>sen</mi>');
    expect(ml('\\int f\\dd t')).toMatch(/>d<\/mi><mi>t<\/mi>/);
  });
});
