import { describe, it, expect } from 'vitest';
import sw from '../../sw.js?raw';

/** Lo que se guarda solo tiene que existir: si falta un archivo, la copia sin conexión no se instala. El resto, en `tools/sinconexion.py`. */
const PAGINAS = Object.keys(import.meta.glob('../../*.html', { query: '?raw' })).map((p) => p.split('/').pop()!);
const RECURSOS = Object.keys(import.meta.glob(['../../assets/*.*', '../../assets/katex/*.*', '../../*.bib'], { query: '?url' })).map((p) => p.replace('../../', ''));
const lista = (re: RegExp) => [...sw.match(re)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

describe('copia sin conexión', () => {
  it('guarda todas las páginas de la raíz', () => {
    expect(lista(/const PAGINAS = \[([^\]]*)\]/).map((p) => p + '.html').sort()).toEqual(PAGINAS.sort());
  });
  it('los recursos que guarda existen, y están los que cargan las páginas', () => {
    const r = lista(/\.\.\.\[('common[\s\S]*?)\]\.map/).map((f) => 'assets/' + f);
    expect(r.length).toBeGreaterThan(10);
    expect(r.filter((f) => !RECURSOS.includes(f))).toEqual([]);
    const cargan = Object.values(import.meta.glob('../../*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)
      .flatMap((h) => [...h.matchAll(/(?:src|href)="(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]));
    expect([...new Set(cargan)].filter((f) => !r.includes(f))).toEqual([]);
  });
});
