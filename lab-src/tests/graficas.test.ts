import { describe, it, expect } from 'vitest';
import { conTitulos } from '../src/viz/Plot';

describe('títulos de las gráficas', () => {
  it('un título escrito como texto llega a Plotly como { text }', () => {
    expect(conTitulos({ xaxis: { title: 't' }, yaxis2: { title: 'dB' }, scene: { zaxis: { title: '|F|' } } }))
      .toEqual({ xaxis: { title: { text: 't' } }, yaxis2: { title: { text: 'dB' } }, scene: { zaxis: { title: { text: '|F|' } } } });
    expect(conTitulos({ colorbar: { title: 'arg' }, z: [[1]] })).toEqual({ colorbar: { title: { text: 'arg' } }, z: [[1]] });
  });
  it('no toca lo que ya está bien', () => {
    const a = { xaxis: { title: { text: 'x' } }, data: [1] };
    expect(conTitulos(a)).toBe(a);
  });
});
