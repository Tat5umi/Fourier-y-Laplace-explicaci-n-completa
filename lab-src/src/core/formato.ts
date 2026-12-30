/**
 * Escritura de números para el lector. En el código y en las fórmulas fuente los decimales llevan
 * punto; al mostrarlos, coma. Lo que el lector escribe y lo que se exporta (CSV) sigue con punto.
 */
export const coma = (x: unknown): string => String(x).replace(/(\d)\.(?=\d)/g, '$1,');
/** Lo mismo dentro de una fórmula: «{,}» evita el espacio que TeX pone tras una coma. */
export const comaTex = (tex: string): string => tex.replace(/(\d)\.(?=\d)/g, '$1{,}');
/** Entero con los millares separados por un espacio fino (desde cinco cifras). */
export const entero = (n: number): string => { const s = String(n); return s.length < 5 ? s : s.replace(/\B(?=(\d{3})+$)/g, '\u202f'); };
