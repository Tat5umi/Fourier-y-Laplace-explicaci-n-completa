import { describe, it, expect } from 'vitest';

const FUENTES = import.meta.glob('../src/curriculum/units/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** En una cadena de JavaScript, `'\in'` se lee «in»: la fórmula pierde la orden sin dar error. */
describe('barras de LaTeX en el currículo', () => {
  it('ninguna orden de LaTeX se escribe con una sola barra', () => {
    expect(Object.keys(FUENTES).length).toBeGreaterThan(20);
    const malas: string[] = [];
    for (const [f, src] of Object.entries(FUENTES))
      src.split('\n').forEach((l, i) => {
        if (l.includes('String.raw')) return;
        const m = l.match(/(?<!\\)(?:\\\\)*\\[A-Za-z|{},;!]/g)?.filter((x) => !/^(?:\\\\)*\\n$/.test(x));
        if (m?.length) malas.push(`${f}:${i + 1} ${m.slice(0, 3).join(' ')}`);
      });
    expect(malas).toEqual([]);
  });
});
