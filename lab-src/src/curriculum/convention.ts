/**
 * Convención de Fourier de las definiciones y los resultados: los mismos rótulos que usan las páginas
 * (assets/common.js; una prueba comprueba que coinciden). La conversión se demuestra en `pl-convenciones`.
 */
export type Convention = 'angular' | 'ordinaria' | 'dft' | 'ambas';
export const CONVENTION_LABEL: Record<Exclude<Convention, 'ambas'>, { short: string; detail: string }> = {
  angular: { short: 'frecuencia angular ω', detail: 'Convención angular: transformada ∫ f(t) e^(−iωt) dt; el factor 1/2π va en la inversa y en Plancherel.' },
  ordinaria: { short: 'frecuencia ordinaria (Hz)', detail: 'Convención ordinaria: transformada ∫ f(t) e^(−2πiξt) dt; la inversa no lleva factor. ω = 2πξ.' },
  dft: { short: 'DFT, 1/N en la inversa', detail: 'Transformada discreta: suma de xₙ e^(−2πikn/N); el factor 1/N va en la inversa.' },
};
/** Unidades cuyo \hat f(n) es un coeficiente de serie: la normalización está escrita en la fórmula y no llevan marca. */
export const SERIES_UNITS = ['hilbert', 'densidad', 'fourier_l2', 'nucleos'];
