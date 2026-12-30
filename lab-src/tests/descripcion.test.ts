/** El resumen hablado de las gráficas dice lo que hay en los datos, con coma decimal y sin etiquetas HTML. */
import { describe, expect, it } from 'vitest';
import { dicho } from '../src/core/formato';
import { describirGrafica } from '../src/viz/descripcion';

describe('descripción de las gráficas', () => {
  it('curvas, ejes y huecos', () => {
    expect(describirGrafica('error', [{ name: 'e<sub>N</sub>', x: [1, 2, 3], y: [0.5, null, -0.25] }], { xaxis: { title: { text: 'N' } } }))
      .toBe('Gráfica: error. eN: 2 puntos, entre −0,25 y 0,5, con N entre 1 y 3.');
  });
  it('mapas, arreglos tipados, series ocultas y datos vacíos', () => {
    expect(describirGrafica('mapa', [{ z: [Float64Array.of(1, 2), [NaN, 4]] }, { y: [9], visible: false }])).toBe('Gráfica: mapa. valores: entre 1 y 4.');
    expect(describirGrafica('vacía', [{ x: [], y: [] }])).toBe('Gráfica: vacía.');
  });
  it('resume cuando hay muchas series', () => {
    expect(describirGrafica('g', Array.from({ length: 7 }, () => ({ y: [1] })))).toMatch(/y 2 más\.$/);
  });
  it('fórmulas de los mandos dichas con palabras', () => {
    expect(['t_{\\max}', '\\Omega\\ (|\\omega|\\le\\Omega)', 'L\\ \\text{(periodo } 2L)', 'y^{(1)}(0)', 'N=2^{14}', 'a_2'].map(dicho))
      .toEqual(['t sub max', 'Omega (omega menor o igual que Omega)', 'L (periodo 2L)', 'derivada 1 de y en 0', 'N = 2 elevado a 14', 'a sub 2']);
  });
});
