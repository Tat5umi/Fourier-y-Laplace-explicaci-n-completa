/**
 * Macros de KaTeX comunes a todo el sitio: las mismas de assets/common.js (una prueba comprueba que coinciden).
 * `\sin` se compone «sen»; en el código fuente de las fórmulas se sigue escribiendo `\sin`.
 */
export const MACROS: Record<string, string> = {
  '\\sin': '\\operatorname{sen}', '\\sinh': '\\operatorname{senh}', '\\arcsin': '\\operatorname{arcsen}',
  '\\sinc': '\\operatorname{sinc}', '\\Res': '\\operatorname{Res}', '\\R': '\\mathbb{R}', '\\C': '\\mathbb{C}', '\\N': '\\mathbb{N}', '\\Z': '\\mathbb{Z}',
  '\\Lap': '\\mathcal{L}', '\\Fou': '\\mathcal{F}', '\\Real': '\\operatorname{Re}', '\\Imag': '\\operatorname{Im}', '\\dd': '\\mathop{}\\!\\mathrm{d}',
  '\\sgn': '\\operatorname{sgn}', '\\erfc': '\\operatorname{erfc}', '\\rect': '\\operatorname{rect}',
};
