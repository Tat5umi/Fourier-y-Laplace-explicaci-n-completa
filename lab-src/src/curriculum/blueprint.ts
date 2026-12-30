/**
 * Exportación del currículo al formato de leanblueprint (LaTeX para plasTeX): un capítulo por unidad y un nodo
 * por definición y resultado. La escribe `tools/blueprint/`; el resultado vive en `formal/blueprint/src/content.tex`.
 *
 * Qué afirma cada marca:
 * - `\lean{…}` y `\mathlibok` sólo si el estado en `formal.ts` es `mathlib`: Mathlib tiene la conclusión principal.
 * - Las versiones parciales y las de otros proyectos no llevan marca: van en una nota con su diferencia.
 * - Ninguna prueba lleva `\leanok`: ninguna prueba del laboratorio está formalizada.
 */
import { UNITS, ITEMS } from '.';
import { FORMAL, MATHLIB, type Formal } from './formal';
import { MACROS } from '../ui/macros';
import { BLOCKS, type Block, type Theorem } from './types';

const ESPECIAL: Record<string, string> = { '&': '\\&', '%': '\\%', '#': '\\#', _: '\\_', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}', '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', $: '\\$' };
const escapar = (s: string) => s.replace(/[&%#_~^\\{}$]/g, (c) => ESPECIAL[c]);
/** Texto del currículo (fórmulas entre $, **negrita**, *cursiva*, `código`) a LaTeX. */
export function aLatex(s: string): string {
  return s.split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$|`[^`\n]+`)/g).map((p) => {
    if (p.startsWith('$$')) return `\\[${p.slice(2, -2)}\\]`;
    if (p.startsWith('$')) return p;
    if (/^`.+`$/.test(p)) return `\\texttt{${escapar(p.slice(1, -1))}}`;
    return escapar(p);
  }).join('').replace(/\*\*([\s\S]+?)\*\*/g, '\\textbf{$1}');
}
// la cursiva se busca fuera de las fórmulas, donde «*» puede ser una convolución
const cursiva = (s: string) => s.split(/(\$[^$]+\$|\\\[[\s\S]+?\\\])/g).map((p, i) => (i % 2 ? p : p.replace(/(^|[^*\w])\*([^*\n$]+?)\*(?![*\w])/g, '$1\\emph{$2}'))).join('');
const tex = (s: string) => cursiva(aLatex(s));

const ENTORNO: Record<Theorem['kind'], string> = { teorema: 'theorem', proposicion: 'proposition', lema: 'lemma', corolario: 'corollary', axioma: 'axiom' };
const existe = (ids: string[] = [], propio: string) => [...new Set(ids)].filter((i) => ITEMS.has(i) && i !== propio);
const usos = (ids: string[]) => (ids.length ? [`  \\uses{${ids.join(', ')}}`] : []);

function notaFormal(f: Formal): string[] {
  const difs = f.diferencias.map(tex).join(' ');
  const lista = (d: string[]) => d.map((n) => `\\texttt{${escapar(n)}}`).join(', ');
  switch (f.status) {
    case 'mathlib': return difs ? [`\\begin{remark} En Mathlib: ${lista(f.decls)}. ${difs}\\end{remark}`] : [];
    case 'mathlib-parcial': return [`\\begin{remark} Mathlib tiene otra versión: ${lista(f.decls)}. ${difs}\\end{remark}`];
    case 'proyecto-externo': return [`\\begin{remark} Formalizado fuera de Mathlib, en \\url{${f.externo!.repo}}: ${lista(f.decls)}. ${difs}\\end{remark}`];
    case 'ausente': return [`\\begin{remark} No se encontró en Mathlib.${f.relacionadas?.length ? ` Relacionadas: ${lista(f.relacionadas)}.` : ''} ${difs}\\end{remark}`];
  }
}

export function contenidoBlueprint(): string {
  const out = [`% Generado por tools/blueprint. No editar: los datos salen de lab-src/src/curriculum. Mathlib ${MATHLIB.commit} (${MATHLIB.fecha}).`];
  // agrupadas por bloque; dentro de cada uno, en el orden del laboratorio
  const orden = Object.keys(BLOCKS) as Block[];
  let bloque = '';
  for (const u of [...UNITS].sort((a, b) => orden.indexOf(a.block) - orden.indexOf(b.block))) {
    if (u.block !== bloque) { bloque = u.block; out.push('', `\\part{${tex(BLOCKS[u.block])}}`); }
    out.push('', `\\chapter{${tex(u.title)}}`, `\\label{cap:${u.id}}`);
    for (const d of u.definitions) out.push('', `\\begin{definition}[{${tex(d.name)}}]`, `  \\label{${d.id}}`, `  ${tex(d.statement)}`, '\\end{definition}');
    for (const t of u.theorems) {
      const f = FORMAL[t.id], env = ENTORNO[t.kind];
      out.push('', `\\begin{${env}}[{${tex(t.name)}}]`, `  \\label{${t.id}}`);
      if (f?.status === 'mathlib') out.push(`  \\lean{${f.decls.join(', ')}}`, '  \\mathlibok');
      out.push(...usos(existe(t.uses, t.id)), `  ${tex(t.statement)}`, `\\end{${env}}`);
      if (f) out.push(...notaFormal(f));
      if (t.proof) {
        out.push('\\begin{proof}', ...usos(existe(t.proof.steps.flatMap((s) => s.uses ?? []), t.id)), `  ${tex(t.proof.strategy)}`, '  \\begin{enumerate}',
          ...t.proof.steps.map((s) => `    \\item ${tex(s.claim)} \\emph{Razón:} ${tex(s.justification)}`), '  \\end{enumerate}', `  ${tex(t.proof.conclusion)}`, '\\end{proof}');
      } else if (t.cited) out.push(`\\begin{remark} Resultado citado, sin prueba en el laboratorio. ${tex(t.cited.why)}\\end{remark}`);
    }
  }
  // plasTeX no traslada a MathJax la redefinición de órdenes que ya existen: «sen» se escribe aquí
  return (out.join('\n') + '\n').replace(/\\(sinh?|arcsin)(?![a-zA-Z])/g, (m) => MACROS[m]);
}
