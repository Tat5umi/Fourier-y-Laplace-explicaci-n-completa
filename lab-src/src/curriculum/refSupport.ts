/**
 * Clasificación de las referencias por lo que la fuente hace con el enunciado (fase XIII-F).
 *
 * Es un eje distinto de la verificación: «verificada en el texto» dice que el pasaje existe y está
 * en esa página; «demuestra» dice que ese pasaje contiene una prueba del enunciado del laboratorio.
 * Una referencia puede estar verificada y sólo enunciar, o demostrar y no estar verificada.
 *
 * Reglas, en orden (la primera que aplica decide):
 * 1. `support` explícito en la referencia, o anotación manual de `MANUAL` (revisión por unidad).
 * 2. Referencia de la unidad → contexto. De una definición → define. De un problema abierto → enuncia.
 * 3. Si la nota de diferencias dice que la fuente lo plantea como ejercicio o problema → ejercicio.
 * 4. Si dice que la fuente lo enuncia sin prueba, la omite o la deja sin demostrar → enuncia («Apostol lo
 *    enuncia para…» describe la forma del enunciado, no la ausencia de prueba, y no cuenta).
 * 5. Si dice que la fuente sólo lo menciona o lo usa → menciona.
 * 6. Teorema citado (no demostrado aquí): su fuente principal → demuestra (fuera del laboratorio).
 * 7. Fuente principal de un teorema → demuestra. Complementaria → relacionado.
 * La regla 7 es una presunción: la revisión manual de las unidades de operadores, densidad espectral
 * y wavelets (las que no tienen libro en la biblioteca) la sustituye por una anotación explícita.
 */
import type { Ref } from './types';
import { EXTERNAL } from './books';

export type Support = NonNullable<Ref['support']>;
export type RefContext = 'unidad' | 'definicion' | 'teorema' | 'citado' | 'abierto';

/** Revisión manual (owner, cita) → apoyo. Fuentes sin texto en la biblioteca: se anota lo que se sabe del contenido y se mantiene `verified: externa`. */
export const MANUAL: { owner: string; citation: string; support: Support; note: string }[] = [
  { owner: 'op-banach', citation: EXTERNAL.kreyszigFA, support: 'demuestra', note: 'Kreyszig §2.10 prueba que B(X, Y) es de Banach si Y lo es.' },
  { owner: 'op-neumann', citation: EXTERNAL.kreyszigFA, support: 'demuestra', note: 'Kreyszig §7.3 prueba la serie de Neumann para ‖T‖ < 1.' },
  { owner: 'op-dual-lp', citation: EXTERNAL.kreyszigFA, support: 'demuestra', note: 'Kreyszig §2.10 calcula el dual de ℓᵖ en un ejemplo con prueba; el caso Lᵖ está en Brezis cap. 4.' },
  { owner: 'op-riesz', citation: EXTERNAL.kreyszigFA, support: 'demuestra', note: 'Kreyszig §3.8: teorema de representación de Riesz con prueba.' },
  { owner: 'op-adjunto', citation: EXTERNAL.kreyszigFA, support: 'demuestra', note: 'Kreyszig §3.9: existencia y propiedades del adjunto con prueba.' },
  { owner: 'op-neumann', citation: EXTERNAL.brezis, support: 'relacionado', note: 'Brezis cap. 6 trata el espectro; la serie de Neumann aparece como herramienta.' },
  { owner: 'op-dual-lp', citation: EXTERNAL.brezis, support: 'demuestra', note: 'Brezis cap. 4 prueba la representación del dual de Lᵖ, 1 < p < ∞.' },
  { owner: 'op-riesz', citation: EXTERNAL.brezis, support: 'demuestra', note: 'Brezis cap. 5: teorema de Riesz–Fréchet con prueba.' },
  { owner: 'psd-wk', citation: EXTERNAL.welch, support: 'menciona', note: 'Welch usa la relación entre espectro y autocovarianza; no la demuestra.' },
  { owner: 'psd-sesgo', citation: EXTERNAL.welch, support: 'demuestra', note: 'Welch deriva la esperanza del estimador como convolución del espectro con la ventana espectral, bajo estacionariedad.' },
  { owner: 'psd-inconsistente', citation: EXTERNAL.welch, support: 'enuncia', note: 'Welch da la varianza aproximada de los periodogramas promediados; la inconsistencia del periodograma simple es un resultado clásico anterior que el artículo da por conocido.' },
  { owner: 'psd-welch', citation: EXTERNAL.welch, support: 'enuncia', note: 'Welch propone el método y da aproximaciones de su sesgo y varianza; no hay un teorema con hipótesis precisas.' },
  { owner: 'wv-calderon', citation: EXTERNAL.mallat, support: 'demuestra', note: 'Mallat cap. 4: fórmula de reconstrucción de Calderón con prueba.' },
  { owner: 'wv-haar', citation: EXTERNAL.mallat, support: 'demuestra', note: 'Mallat cap. 7 prueba el teorema general de bases de wavelets a partir de una multirresolución; Haar es un caso particular.' },
  { owner: 'wv-decaimiento', citation: EXTERNAL.mallat, support: 'demuestra', note: 'Mallat cap. 6 relaciona regularidad lipschitziana y decaimiento de los coeficientes (con prueba); el enunciado del laboratorio es una versión simplificada.' },
  { owner: 'wv-rapida', citation: EXTERNAL.mallat, support: 'demuestra', note: 'Mallat cap. 7: algoritmo rápido de la transformada wavelet ortogonal mediante bancos de filtros, con prueba.' },
];

const RX = {
  ejercicio: /\b(ejercicio|problema)s?\b/i,
  enuncia: /sin (prueba|demostr)|no (lo )?(prueba|demuestra)|deja sin|omite|enuncia sin|s[oó]lo (lo )?enuncia|sin probar/i,
  menciona: /menciona|s[oó]lo (lo )?usa|lo da por conocido/i,
};

export function refSupport(r: Ref, ctx: RefContext, owner: string): Support {
  if (r.support) return r.support;
  const m = MANUAL.find((x) => x.owner === owner && r.citation === x.citation);
  if (m) return m.support;
  if (ctx === 'unidad') return 'contexto';
  if (ctx === 'definicion') return 'define';
  if (ctx === 'abierto') return 'enuncia';
  const d = r.difference ?? '';
  if (RX.ejercicio.test(d)) return 'ejercicio';
  if (RX.enuncia.test(d)) return 'enuncia';
  if (RX.menciona.test(d)) return 'menciona';
  if (r.role === 'principal') return 'demuestra';
  return 'relacionado';
}

export const SUPPORT_LABEL: Record<Support, string> = {
  demuestra: 'demuestra', deriva: 'argumento formal o parcial', enuncia: 'sólo enuncia', menciona: 'sólo menciona', define: 'define',
  ejercicio: 'lo plantea como ejercicio', contexto: 'contexto de la unidad', relacionado: 'relacionado',
};
