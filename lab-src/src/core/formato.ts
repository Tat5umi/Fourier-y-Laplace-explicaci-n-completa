/**
 * Escritura de números para el lector. En el código y en las fórmulas fuente los decimales llevan
 * punto; al mostrarlos, coma. Lo que el lector escribe y lo que se exporta (CSV) sigue con punto.
 */
export const coma = (x: unknown): string => String(x).replace(/(\d)\.(?=\d)/g, '$1,');
/** Lo mismo dentro de una fórmula: «{,}» evita el espacio que TeX pone tras una coma. */
export const comaTex = (tex: string): string => tex.replace(/(\d)\.(?=\d)/g, '$1{,}');
/** Entero con los millares separados por un espacio fino (desde cinco cifras). */
export const entero = (n: number): string => { const s = String(n); return s.length < 5 ? s : s.replace(/\B(?=(\d{3})+$)/g, '\u202f'); };
/** Una fórmula corta dicha con palabras («t_0» → «t sub 0»), para nombrar mandos ante un lector de pantalla. */
export const dicho = (tex: string): string => coma(tex)
  .replace(/\\(?:text|mathrm|operatorname)\s*\{([^}]*)\}/g, ' $1 ').replace(/\\(?:le|leq)(?![a-z])/g, ' menor o igual que ')
  .replace(/_\{?\\?(\w+)\}?/g, ' sub $1').replace(/y\^\{\((\d)\)\}\(0\)/g, 'derivada $1 de y en 0').replace(/\^\{?\\?(\w+)\}?/g, ' elevado a $1')
  .replace(/\\alpha/g, ' alfa ').replace(/\\([a-zA-Z]+)/g, ' $1 ').replace(/[\\{}|]/g, ' ').replace(/=/g, ' = ').replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();
