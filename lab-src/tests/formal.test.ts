import { describe, it, expect } from 'vitest';
import { ITEMS } from '../src/curriculum';
import { FORMAL, MATHLIB, ALL_MATHLIB_DECLS, leanSnippet, leanUrl } from '../src/curriculum/formal';
import snap from '../../formal/mathlib-decls.json';
import atlas from '../../formal/Atlas.lean?raw';

describe('capa formal', () => {
  it('cada entrada es un teorema del laboratorio con un estado coherente', () => {
    for (const [id, f] of Object.entries(FORMAL)) {
      const it = ITEMS.get(id);
      expect(it?.type, id).toBe('teorema');
      if (f.status === 'mathlib' || f.status === 'mathlib-parcial' || f.status === 'proyecto-externo') expect(f.decls.length, id).toBeGreaterThan(0);
      if (f.status === 'mathlib-parcial') expect(f.diferencias.length, `${id}: un enlace parcial debe decir en qué difiere`).toBeGreaterThan(0);
      if (f.status === 'ausente') expect(f.decls, id).toEqual([]);
      if (f.status === 'proyecto-externo') expect(f.externo?.commit).toMatch(/^[0-9a-f]{40}$/);
    }
    expect(Object.keys(FORMAL).length).toBeGreaterThanOrEqual(40);
  });
  it('todas las declaraciones citadas se encontraron en el commit fijado de Mathlib', () => {
    expect(snap.commit).toBe(MATHLIB.commit);
    expect(snap.faltan).toEqual([]);
    for (const d of ALL_MATHLIB_DECLS) expect(Object.keys(snap.decls), d).toContain(d);
  });
  it('formal/Atlas.lean está al día: un #check por declaración citada', () => {
    const checks = [...atlas.matchAll(/^#check @(\S+)$/gm)].map((m) => m[1]).sort();
    expect(checks).toEqual(ALL_MATHLIB_DECLS);
    expect(atlas).toContain(MATHLIB.commit);
  });
  it('el botón de Lean abre live.lean-lang.org con el código', () => {
    const code = leanSnippet('tf-inversion')!;
    expect(code.startsWith('import Mathlib')).toBe(true);
    expect(code).toContain('#check @Continuous.fourierInv_fourier_eq');
    expect(decodeURIComponent(leanUrl(code).split('#code=')[1])).toBe(code);
    expect(leanSnippet('ar-rouche')).toBeNull();
  });
});
