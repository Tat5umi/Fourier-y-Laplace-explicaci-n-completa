/** La exportación a leanblueprint está al día y sólo marca como formalizado lo que `formal.ts` da por hecho en Mathlib. */
import { describe, expect, it } from 'vitest';
import contenido from '../../formal/blueprint/src/content.tex?raw';
import comunes from '../../formal/blueprint/src/macros/common.tex?raw';
import { aLatex, contenidoBlueprint } from '../src/curriculum/blueprint';
import { FORMAL } from '../src/curriculum/formal';
import { ITEMS } from '../src/curriculum';
import { MACROS } from '../src/ui/macros';

const nodos = [...contenido.matchAll(/\\begin\{(definition|theorem|proposition|lemma|corollary|axiom)\}[\s\S]*?\\end\{\1\}/g)].map((m) => m[0]);
const etiqueta = (n: string) => /\\label\{([^}]+)\}/.exec(n)![1];

describe('exportación a leanblueprint', () => {
  it('está al día (npm run blueprint)', () => { expect(contenido === contenidoBlueprint()).toBe(true); });
  it('un nodo por definición y resultado, y toda dependencia existe', () => {
    expect(nodos.map(etiqueta).sort()).toEqual([...ITEMS.keys()].sort());
    const usos = [...contenido.matchAll(/\\uses\{([^}]+)\}/g)].flatMap((m) => m[1].split(', '));
    expect(usos.length).toBeGreaterThan(300);
    expect(usos.filter((u) => !ITEMS.has(u))).toEqual([]);
  });
  it('marca sólo los enunciados que están en Mathlib, y ninguna prueba', () => {
    const marcados = nodos.filter((n) => n.includes('\\mathlibok')).map(etiqueta).sort();
    expect(marcados).toEqual(Object.keys(FORMAL).filter((k) => FORMAL[k].status === 'mathlib').sort());
    expect(nodos.filter((n) => n.includes('\\lean{')).map(etiqueta).sort()).toEqual(marcados);
    expect(contenido).not.toContain('\\leanok');
  });
  it('define las mismas macros que el sitio', () => {
    const propias = Object.entries(MACROS).filter(([m]) => !/^\\(sinh?|arcsin)$/.test(m));
    for (const [m, cuerpo] of propias) expect(comunes, m).toContain(`command{${m}}{${cuerpo}}`);
    expect(contenido).not.toMatch(/\\(sinh?|arcsin)(?![a-zA-Z])/);
  });
  it('convierte el texto del currículo a LaTeX', () => {
    expect(aLatex('**a** 5 % de $x_1*y$ y `a_b`')).toBe('\\textbf{a} 5 \\% de $x_1*y$ y \\texttt{a\\_b}');
  });
});
