/**
 * Revisión pasaje por pasaje de las referencias que no son de Apostol (fase XIV-B).
 *
 * Método: `tools/verificar_paginas.py` localiza la página impresa en el PDF (cabeceras y pies), busca los
 * rótulos de la cita y un marcador de demostración; todo lo que no pasó las tres pruebas se leyó a mano
 * (Boyce y Marsden, escaneados, con OCR de las páginas citadas). Cada entrada dice qué se encontró.
 * Se aplica al cargar el currículo (index.ts) y sustituye los campos indicados de la referencia
 * (owner, book). Un test exige que cada entrada coincida con exactamente una referencia.
 *
 * «deriva»: la fuente da un argumento, pero formal (operaciones sin justificar) o parcial (deja pasos al
 * lector, o lo prueba con hipótesis más fuertes, o para un caso particular del enunciado del laboratorio).
 */
import type { Ref } from './types';

export interface Review {
  owner: string; book: Ref['book'];
  set: Partial<Pick<Ref, 'section' | 'result' | 'page' | 'support' | 'verified' | 'difference'>>;
  /** Lo que se leyó en la fuente (paráfrasis; citas literales de menos de quince palabras). */
  evidence: string;
}

const OSG = 'Derivación de ingeniería con distribuciones manejadas formalmente (peine de Dirac, valor principal de 1/x) y sin precisar en qué sentido convergen las series o integrales; el laboratorio da las hipótesis y la prueba.';

export const REVIEW: Review[] = [
  // ---------------------------------------------------------------- Stein y Shakarchi
  { owner: 'fl-ortonormal', book: 'stein', set: { section: 'cap. 3, §1.2', result: undefined, page: '77', support: 'enuncia', difference: 'Stein observa la ortonormalidad de $e_n(\\theta)=e^{in\\theta}$ sin hacer el cálculo (es inmediato); las páginas 72–73 tratan el producto interior en general.' },
    evidence: 'p. 77: «observe that the family {e_n} is orthonormal», sin cálculo. pp. 72–73: producto interior, Pitágoras, Cauchy–Schwarz en general.' },
  { owner: 'den-fejer-nucleo', book: 'stein', set: { support: 'deriva', difference: 'Stein prueba que el núcleo de Fejér es un núcleo bueno a partir de la fórmula cerrada, y deja esa fórmula esbozada en el ejercicio 15 del capítulo.' },
    evidence: 'p. 53, lema 5.1: la prueba de la fórmula de F_N «is outlined in Exercise 15»; el resto del lema se prueba.' },
  { owner: 'nu-conv', book: 'stein', set: { section: 'cap. 2, §3', result: undefined },
    evidence: 'p. 44–45: la sección 3 («Convolutions») obtiene S_N(f) = f ∗ D_N; no hay un apartado «§3.1»: el 3.1 es la proposición 3.1 (propiedades de la convolución).' },
  // ---------------------------------------------------------------- Schiff
  { owner: 'ld-limite', book: 'schiff', set: { support: 'deriva', difference: 'Schiff lo prueba (en una línea) para $f$ continua a trozos y de orden exponencial; el caso general, con sólo convergencia absoluta, lo cita (Doetsch, teorema 23.2, observación 1.21).' },
    evidence: 'p. 21–22, teorema 1.20: hipótesis «piecewise continuous … exponential order»; observación 1.21 remite a Doetsch para el caso general.' },
  { owner: 'br-formula', book: 'schiff', set: { section: '§4.1', result: 'fórmula (4.3)', page: '151–152', support: 'deriva', difference: 'Schiff reduce la fórmula de Bromwich a la inversión de Fourier (su teorema A.14), que no demuestra: remite a Jerri, teorema 2.14. La prueba del laboratorio sí recorre ese paso (criterio de Dini).' },
    evidence: 'pp. 151–152: g(t) = e^{−xt} f(t) es integrable y se invoca «the Fourier inversion theorem (Theorem A.14)»; p. 206: «For a proof … see … Jerri [6], Theorem 2.14».' },
  { owner: 'br-residuos', book: 'schiff', set: { section: 'cap. 4', result: 'lema 4.1 y teorema 4.3', page: '154–157' },
    evidence: 'pp. 154–156: lema 4.1 (la integral sobre el arco tiende a 0 bajo |F| ≤ M/|s|^p), con prueba; p. 157: teorema 4.3 resume la suma de residuos. La cita anterior apuntaba a los ejemplos.' },
  // ---------------------------------------------------------------- Strauss
  { owner: 'es-rayleigh', book: 'strauss', set: { section: 'cap. 11, §11.1', result: 'teoremas 1 y 2', support: 'relacionado', difference: 'Strauss prueba el principio del mínimo para el laplaciano suponiendo que el mínimo existe; no trata la versión abstracta para operadores compactos autoadjuntos, donde la compacidad da la existencia.' },
    evidence: 'p. 301: «Assume that u(x) is a solution of (MP)»; p. 303: «assuming that the minimum exists».' },
  { owner: 'es-minimax', book: 'strauss', set: { section: 'cap. 11, §11.2', result: 'teorema 1', support: 'relacionado', difference: 'Strauss prueba el minimax para el laplaciano con las funciones de prueba de §11.1 (que suponen la existencia de los mínimos); no la versión abstracta.' },
    evidence: 'pp. 307–308: «Theorem 1. Minimax Principle», con prueba en el marco de §11.1.' },
  { owner: 'es-espectral', book: 'strauss', set: { section: 'cap. 11, §11.3', result: 'teorema 2', support: 'relacionado', difference: 'Strauss prueba la completitud de las autofunciones del laplaciano sólo para funciones de prueba, supone la existencia de los mínimos y remite a textos avanzados para el caso $L^2$; no trata el teorema espectral abstracto.' },
    evidence: 'p. 311: «We will prove (4) only in the special case that f(x) is a trial function. In advanced texts …».' },
  { owner: 'es-fredholm', book: 'strauss', set: { section: 'cap. 11, §11.5', result: 'teorema 1', support: 'relacionado', difference: 'Strauss prueba la alternativa de Fredholm para problemas elípticos usando la completitud de §11.3; no la versión para operadores compactos autoadjuntos.' },
    evidence: 'pp. 318–319: «Theorem 1 is sometimes called the Fredholm alternative», prueba por desarrollo en autofunciones.' },
  { owner: 'gr-dirichlet', book: 'strauss', set: { section: '§7.3', result: 'teorema 1 y simetría (4)' },
    evidence: 'pp. 188–190: teorema 1 (solución del problema de Dirichlet con G) con prueba; simetría G(x, x₀) = G(x₀, x) probada con (G2). En 3D.' },
  { owner: 'gr-semiplano', book: 'strauss', set: { support: 'ejercicio', difference: 'Strauss obtiene la función de Green del semiespacio en 3D y de la bola; el semiplano queda como ejercicio 6 de §7.4.' },
    evidence: '§7.4: semiespacio y esfera por reflexión; ejercicio 6: «Find the Green’s function for the half-plane».' },
  { owner: 'nu-cfl', book: 'strauss', set: { difference: 'Strauss obtiene la condición $\\sigma\\le1$ por el análisis de von Neumann (raíces de $\\xi^2-2(1+p)\\xi+1=0$); el argumento del dominio de dependencia del laboratorio no está en el texto.' },
    evidence: '§8.3: separación u = η^j ξ^n y la ecuación cuadrática en ξ; ninguna mención de CFL ni del dominio de dependencia.' },
  { owner: 'nu-galerkin', book: 'strauss', set: { support: 'relacionado', difference: 'Strauss presenta el método de elementos finitos (funciones de prueba lineales a trozos, matriz de rigidez) sin la ortogonalidad de Galerkin ni estimaciones de error.' },
    evidence: '§8.5, pp. 223–227: ninguna aparición de «error», «orthogonal» ni «Galerkin».' },
  // ---------------------------------------------------------------- Osgood
  ...['mu-periodizacion', 'mu-shannon', 'mu-sinc', 'ht-multiplicador', 'ht-unitario', 'ht-analitica', 'ht-kramers'].map((owner): Review => ({
    owner, book: 'osgood', set: { support: 'deriva', difference: OSG },
    evidence: owner.startsWith('ht') ? '§7.11: H(s) = U(s) ∗ H(s) con U = ½δ + 1/(πis), cálculo formal («weird looking result»); señal analítica: «just go through the basic construction».'
      : '§5.3–5.7: el teorema de muestreo por periodización con el peine III, sin modos de convergencia.' })),
  // ---------------------------------------------------------------- Oppenheim
  { owner: 'lt-convolucion', book: 'oppenheim', set: { support: 'deriva', difference: 'Oppenheim obtiene la suma de convolución por superposición de impulsos desplazados, sin discutir la convergencia; el enunciado del laboratorio (operador acotado de $c_0$ en $\\ell^\\infty$, de donde $h\\in\\ell^1$) no está.' },
    evidence: '§2.1: representación de x[n] como suma de impulsos y linealidad aplicada a la suma infinita.' },
  { owner: 'lt-bibo', book: 'oppenheim', set: { support: 'deriva', difference: 'Oppenheim prueba la suficiencia de $h\\in\\ell^1$; la necesidad la deja como problema 2.49.' },
    evidence: 'p. 113–114: suficiencia por acotación de la suma; «as shown in Problem 2.49» para la necesidad.' },
  { owner: 'lt-ideal', book: 'oppenheim', set: { support: 'deriva', difference: 'Oppenheim calcula la respuesta impulsional del filtro ideal y discute que no es causal; la cota logarítmica de $\\int|h|$ y la acotación en $L^2$ no están.' },
    evidence: '§6.3–6.4: filtros ideales, sinc y no causalidad, de forma cualitativa.' },
  { owner: 'mu-alias', book: 'oppenheim', set: { support: 'deriva', difference: 'Oppenheim describe el aliasing de forma cualitativa y deja la fórmula de la señal reconstruida al problema 7.25.' },
    evidence: '§7.3: «as explored in Problem 7.25, the original signal and the signal x_r(t) …».' },
  // ---------------------------------------------------------------- Brigham (páginas comprobadas: suben de índice a texto)
  ...(['dft-inversion', 'dft-convolucion', 'dft-aliasing', 'dft-fft'] as const).map((owner): Review => ({
    owner, book: 'brigham', set: { verified: 'texto', support: 'deriva', difference: 'Brigham desarrolla el resultado con estilo de ingeniería (gráficas, casos y álgebra), sin el formato de teorema y prueba.' },
    evidence: 'Secciones localizadas en las páginas citadas (el capítulo 8 empieza en la p. 131); desarrollo gráfico y algebraico.' })),
  // ---------------------------------------------------------------- Boyce (OCR de las páginas citadas)
  { owner: 'edo-estabilidad', book: 'boyce', set: { support: 'deriva', difference: 'Boyce reformula como teorema 9.3.1, sin prueba aparte, la descripción informal de §9.1 para sistemas de dimensión 2; el laboratorio lo prueba en dimensión $n$ con la cota de $\\|e^{tA}\\|$.' },
    evidence: 'p. 495: «En la sección 9.1 se dio una descripción informal …»; el teorema se enuncia a continuación sin demostración.' },
  // ---------------------------------------------------------------- Marsden (OCR: el índice se confirma en el texto)
  { owner: 'den-arzela', book: 'marsden', set: { section: 'cap. 5, §5.6', result: 'teorema 5.6.2 y corolario 5.6.3', page: '272–273; prueba en 299–301', verified: 'texto', difference: 'El enunciado del laboratorio es el corolario 5.6.3 en $[a,b]$. Marsden también usa la diagonal, pero sobre un conjunto numerable formado con redes finitas del compacto, no sobre los racionales. Del teorema 5.6.2 sólo prueba que cerrado, equicontinuo y puntualmente compacto implica compacto; el recíproco lo deja al lector.' },
    evidence: 'p. 272–273: teorema 5.6.2 (compacidad en C(A, N)); p. 299–301: «Demostraciones de los teoremas del capítulo 5», con prueba del 5.6.2 y del corolario 5.6.3.' },
];

/** Revisados y confirmados sin cambios (para el informe; no modifican nada). */
export const CONFIRMED: { book: Ref['book']; owners: string[]; note: string }[] = [
  { book: 'churchill', owners: ['ho-reglas', 'ho-suficiente', 'ho-armonica', 'ca-primitiva', 'ca-goursat', 'ca-morera', 're-polos', 're-jordan', 're-corte', 'ar-rouche'], note: 'Secciones en las páginas citadas (escaneo a dos páginas por hoja); cada una contiene la prueba en prosa, sin rótulo «Demostración». re-corte es el ejemplo de §61, que coincide con el enunciado.' },
  { book: 'stein', owners: ['den-fejer'], note: 'Teorema 5.2 y corolario 5.4 con prueba de una línea a partir del teorema 4.1.' },
  { book: 'schiff', owners: ['ld-existencia'], note: 'Definición 1.10 presente: el OCR la escribe con la ligadura «ﬁ».' },
  { book: 'strauss', owners: ['dist-regular', 'dist-saltos', 'dist-debil', 'dist-tf-ejemplos', 'nu-consistencia', 'nu-vonneumann'], note: 'Ejemplos de §12.1 y §12.3 con el cálculo hecho; §8.1–8.2: errores de truncamiento por Taylor y factor de amplificación.' },
  { book: 'boyce', owners: ['edo-picard', 'edo-lineal', 'st-lagrange', 'st-reales'], note: 'OCR: teorema 2.11.1 con prueba (pp. 111–117); 7.4.1–7.4.2 probados; identidad de Lagrange derivada; 11.3.1 «con lo que se prueba el teorema» y 11.3.2 con prueba.' },
  { book: 'ogata', owners: ['le-segundo'], note: '§5-3: cálculo completo de la respuesta al escalón del sistema de segundo orden.' },
  { book: 'oppenheim', owners: ['lt-autofunciones'], note: '§3.2 y §4.4: cálculo directo de que las exponenciales son autofunciones.' },
];
