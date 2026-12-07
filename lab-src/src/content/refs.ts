/**
 * Referencias verificadas contra los índices de los libros de la biblioteca del autor
 * (ediciones indicadas en bibliografia.html). No se cita ningún resultado a un libro
 * que no lo contenga.
 */
export const REF = {
  SS: 'Stein y Shakarchi, *Fourier Analysis: An Introduction* (Princeton, 2003)',
  SS_2: 'Stein y Shakarchi, cap. 2 (§3 convolución, §4 buenos núcleos, §5 Cesàro, Fejér y Abel)',
  SS_3: 'Stein y Shakarchi, cap. 3 (§1 convergencia en media cuadrática, §2 convergencia puntual)',
  SS_5_1: 'Stein y Shakarchi, cap. 5 §1 (clase de Schwartz §1.3, inversión §1.5, Plancherel §1.6)',
  SS_5_3: 'Stein y Shakarchi, cap. 5 §3 (fórmula de sumación de Poisson)',
  SS_5_4: 'Stein y Shakarchi, cap. 5 §4 (principio de incertidumbre de Heisenberg)',
  SS_7: 'Stein y Shakarchi, cap. 7 §1 (Fourier en Z(N), §1.3 FFT)',
  APO_11: 'Apostol, *Análisis matemático* (2ª ed.), cap. 11: §11.3 óptima aproximación, §11.6 Riesz–Fischer, §11.8 Riemann–Lebesgue, §11.13–11.14 Cesàro y Fejér, §11.17 integral de Fourier, §11.19 transformadas integrales, §11.21 convolución',
  APO_16: 'Apostol, *Análisis matemático*, cap. 16: §16.19 Laurent, §16.22 teorema del residuo, §16.26 fórmula de inversión de Laplace por residuos',
  MH_5: 'Marsden y Hoffman, *Análisis clásico elemental*, cap. 5 (§5.1 convergencia uniforme, §5.2 criterio M, §5.3 integrar y derivar series)',
  MH_10: 'Marsden y Hoffman, cap. 10 (§10.1–10.3 producto interno, ortogonalidad, completitud; §10.4 Fejér; §10.8 integrales de Fourier)',
  OSG_1: 'Osgood, *EE261 Lecture Notes*, cap. 1 (§1.9 ortogonalidad, §1.14 convergencia, §1.18 Gibbs)',
  OSG_2_3: 'Osgood, caps. 2–3 (transformada, convolución; §3.8 normalizaciones; §3.11 Heisenberg)',
  OSG_6: 'Osgood, cap. 6 (DFT; §6.10 FFT; §6.11 relleno con ceros)',
  BRI: 'Brigham, *The FFT and its Applications* (1988), caps. 6 (DFT) y 8 (FFT)',
  OW_4: 'Oppenheim y Willsky, *Signals and Systems* (2ª ed.), cap. 4 (§4.1.2 convergencia de la transformada)',
  OW_9: 'Oppenheim y Willsky, cap. 9 (§9.2 región de convergencia, §9.3 inversa, §9.4 evaluación geométrica, §9.7 causalidad y estabilidad, §9.9 unilateral)',
  SCH_1: 'Schiff, *The Laplace Transform* (Springer UTM), cap. 1 (§1.2 convergencia, §1.3 continuidad, §1.4 orden exponencial, §1.7 inversa, §1.10 fracciones parciales)',
  SCH_2: 'Schiff, cap. 2 (§2.4 EDO, §2.5 operador de Dirac, §2.6 valores asintóticos, §2.7 convolución)',
  SCH_4: 'Schiff, cap. 4 (fórmula de inversión compleja)',
  BD_6: 'Boyce y DiPrima, cap. 6 (§6.1 definición, §6.2 problemas con valor inicial, §6.5 impulsos, §6.6 convolución)',
  BD_8: 'Boyce y DiPrima, cap. 8 (§8.4 método de Runge–Kutta)',
  BD_10: 'Boyce y DiPrima, cap. 10 (§10.2 series de Fourier, §10.3 teorema de Fourier)',
  BC_6: 'Brown y Churchill, *Variable compleja y aplicaciones* (5ª ed.), cap. 6 (§53–54 residuos, §57 polos de orden m, §62 transformadas inversas de Laplace)',
  KRE_6: 'Kreyszig, *Matemáticas avanzadas para ingeniería*, vol. 1, cap. 6 (§6.7 fracciones parciales)',
  OGA_5: 'Ogata, *Ingeniería de control moderna* (5ª ed.), §5-3 sistemas de segundo orden, §5-6 criterio de Routh',
  ROS_8: 'Rosenlicht, *Introduction to Analysis*, cap. VIII (aproximaciones sucesivas: existencia y unicidad para EDO)',
  STR_5: 'Strauss, *Partial Differential Equations* (2ª ed.), cap. 5 (§5.4 completitud, §5.5 Gibbs)',
  LAY_6: 'Lay, *Álgebra lineal y sus aplicaciones* (5ª ed.), §6.7–6.8 (espacios con producto interior; aproximación de Fourier)',
  NUM: 'Métodos numéricos documentados en el código: Gauss–Kronrod (QUADPACK), Dormand–Prince 5(4), Aberth–Ehrlich, Talbot fijo (Abate y Valkó, 2004), Gaver–Stehfest, Dubner–Abate',
};
