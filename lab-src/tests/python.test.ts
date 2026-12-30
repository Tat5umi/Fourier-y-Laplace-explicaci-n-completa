/** Los programas de partida corren en Pyodide (la versión que carga el sitio) y dan lo que dicen. */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadPyodide, version } from 'pyodide';
import { EJEMPLOS_PY } from '../src/python/ejemplos';
import { PRELUDIO, PYODIDE_VERSION } from '../src/python/config';

let py: Awaited<ReturnType<typeof loadPyodide>>;
const correr = (codigo: string) => {
  let texto = '';
  py.setStdout({ batched: (s: string) => { texto += s + '\n'; } });
  const g = py.globals.get('dict')();
  py.runPython(PRELUDIO, { globals: g });
  py.runPython(codigo, { globals: g });
  return { texto, graficas: JSON.parse(py.runPython('_json.dumps(_graficas)', { globals: g })), valor: (e: string) => py.runPython(e, { globals: g }) as number };
};
const codigo = (id: string) => EJEMPLOS_PY.find((e) => e.id === id)!.codigo;

describe('laboratorio de Python', () => {
  beforeAll(async () => { py = await loadPyodide(); });
  it('se prueba con la versión que carga el sitio', () => { expect(version).toBe(PYODIDE_VERSION); });
  it('DFT y FFT coinciden y la FFT usa (N/2)·log₂N multiplicaciones', () => {
    const r = correr(codigo('dft'));
    expect(r.valor('max(abs(a - b) for a, b in zip(A, B))')).toBeLessThan(1e-9);
    expect([r.valor('m_dft'), r.valor('m_fft')]).toEqual([256 ** 2, 128 * 8]);
    expect(r.graficas).toHaveLength(1);
  });
  it('Gibbs: el límite es el 8,949 % del salto y el pico está donde dice el programa', () => {
    const r = correr(codigo('gibbs'));
    expect(100 * r.valor('limite')).toBeCloseTo(8.949, 3);
    expect(r.valor('max(S(49, i * pi / 2 / 4000) for i in range(1, 4000)) - S(49, pi / 50)')).toBeLessThan(1e-12);
    expect(r.graficas).toHaveLength(2);
  });
  it('Laplace: el error baja al alargar el intervalo', () => {
    const r = correr(codigo('laplace'));
    expect(r.valor('errores[-1]')).toBeLessThan(1e-7);
    expect(r.valor('int(all(b < a for a, b in zip(errores, errores[1:])))')).toBe(1);
  });
  it('grafica() deja huecos en lo no finito y rechaza longitudes distintas', () => {
    expect(correr('grafica([1, 2], [float("inf"), 3], "g")').graficas).toEqual([{ x: [1, 2], y: [null, 3], nombre: 'g' }]);
    expect(() => correr('grafica([1, 2], [1])')).toThrow(/x tiene 2 valores e y tiene 1/);
  });
});
