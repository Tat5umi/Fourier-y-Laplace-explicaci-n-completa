/**
 * Toda fórmula del currículo y de las plantillas de examen compila en KaTeX sin errores.
 * Reproduce la segmentación de `Md` (src/ui/kit.tsx): $$…$$ en bloque y $…$ en línea; un número
 * impar de delimitadores deja un $ suelto que se vería como texto.
 */
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { MACROS } from '../src/ui/macros';
import { UNITS } from '../src/curriculum';
import { TEMPLATES, generate } from '../src/curriculum/exam';
import { INV_FAMILIES, MODE_FAMILIES } from '../src/curriculum/experiments_xiii';

function strings(x: unknown, path: string, out: [string, string][], seen = new Set<unknown>()) {
  if (typeof x === 'string') { out.push([path, x]); return; }
  if (!x || typeof x !== 'object' || seen.has(x)) return;
  seen.add(x);
  if (Array.isArray(x)) x.forEach((v, i) => strings(v, `${path}[${i}]`, out, seen));
  else for (const [k, v] of Object.entries(x)) if (typeof v !== 'function') strings(v, `${path}.${k}`, out, seen);
}

/** Devuelve los errores de compilación de un texto con la segmentación de Md. */
function problems(s: string): string[] {
  const errs: string[] = [];
  const parts = s.split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g);
  for (const p of parts) {
    if (p.startsWith('$$') && p.endsWith('$$') && p.length > 4) {
      try { katex.renderToString(p.slice(2, -2), { displayMode: true, throwOnError: true, strict: false, macros: { ...MACROS } }); } catch (e) { errs.push(`${p.slice(0, 60)} → ${(e as Error).message.slice(0, 90)}`); }
    } else if (p.startsWith('$') && p.endsWith('$') && p.length > 2) {
      try { katex.renderToString(p.slice(1, -1), { throwOnError: true, strict: false, macros: { ...MACROS } }); } catch (e) { errs.push(`${p.slice(0, 60)} → ${(e as Error).message.slice(0, 90)}`); }
    } else if (p.includes('$')) errs.push(`$ suelto en «…${p.slice(Math.max(0, p.indexOf('$') - 30), p.indexOf('$') + 20)}…»`);
  }
  return errs;
}

describe('KaTeX · todo el texto matemático compila', () => {
  it('el detector sí detecta: macro inexistente, llave sin cerrar y $ suelto', () => {
    expect(problems('sea $\\fracc{1}{2}$')).toHaveLength(1);
    expect(problems('sea $\\frac{1}{2$')).toHaveLength(1);
    expect(problems('cuesta $5 dólares')).toHaveLength(1);
    expect(problems('bien: $x^2$ y $$\\int_0^1 f$$')).toEqual([]);
  });
  it('currículo: definiciones, resultados, pruebas, ejemplos, ejercicios, experimentos, referencias', () => {
    const all: [string, string][] = [];
    for (const u of UNITS) strings(u, u.id, all);
    expect(all.length).toBeGreaterThan(10000);
    const bad = all.flatMap(([p, s]) => problems(s).map((e) => `${p}: ${e}`));
    expect(bad, bad.slice(0, 15).join('\n')).toEqual([]);
  });
  it('plantillas de examen con 25 semillas cada una (enunciado, pistas, solución, retroalimentación)', () => {
    const bad: string[] = [];
    for (const t of TEMPLATES) for (let seed = 1; seed <= 25; seed++) {
      const q = generate(t.id, seed), all: [string, string][] = [];
      strings({ prompt: q.prompt, hints: q.hints, solution: q.solution, mis: q.misconceptions }, `${t.id}#${seed}`, all);
      for (const [p, s] of all) for (const e of problems(s)) bad.push(`${p}: ${e}`);
    }
    expect(bad, bad.slice(0, 15).join('\n')).toEqual([]);
  });
  it('fórmulas sueltas de los widgets de XIII (se pasan a <Tex> sin delimitadores)', () => {
    const tex = [...INV_FAMILIES.flatMap((f) => [f.Ftex, f.ftex, `F=${f.Ftex}`]), ...MODE_FAMILIES.map((f) => f.tex)];
    for (const t of tex) expect(() => katex.renderToString(t, { throwOnError: true, strict: false, macros: { ...MACROS } }), t).not.toThrow();
    for (const f of [...INV_FAMILIES, ...MODE_FAMILIES]) expect(problems(f.note), f.note).toEqual([]);
  });
});
