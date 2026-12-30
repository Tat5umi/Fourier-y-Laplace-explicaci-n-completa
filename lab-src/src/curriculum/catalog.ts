/**
 * Catálogo único de la bibliografía. De aquí salen `books.ts`, las fichas de `bibliografia.html`, la tabla del README,
 * `bibliografia.bib` y las fichas de Obsidian (`npm run bibliografia`); `tests/catalogo.test.ts` exige que coincidan.
 *
 * Regla: un dato editorial sólo se escribe como comprobado si se leyó en la portada o en los créditos del PDF
 * (`source` dice dónde). Si no, `checked: false`, y todas las salidas lo anuncian como «sin verificar».
 */

export interface Convention { short: string; detail: string }
export interface Work {
  id: string;
  /** referencia: el currículo la cita por resultado; general: aparece sólo en la guía de lectura. */
  kind: 'referencia' | 'general';
  /** Autoría breve («Stein y Shakarchi») y rótulo de columna. */
  short: string; abbr: string;
  authors: string[];
  /** Colaboración que la portada separa de la autoría. */
  collaborator?: string;
  title: string; edition?: string; series?: string; publisher?: string; year?: string;
  /** Qué decir del año cuando no hay uno comprobado (por defecto, «año sin verificar»). */
  yearNote?: string;
  reprint?: string; isbn?: string; note?: string;
  /** ¿Se leyeron en el PDF los datos editoriales que aquí aparecen? */
  checked: boolean; source: string;
  level?: 'introductorio' | 'intermedio' | 'avanzado';
  access: 'texto' | 'ocr' | 'parcial' | 'escaneado' | 'sin acceso';
  accessNote: string;
  convention?: Convention; pageOffset?: string;
  /**
   * Páginas impresas que se leyeron, si no se tuvo el texto completo. Una referencia `verified: 'texto'` no puede salirse de
   * ellas (`tests/catalogo.test.ts`). Se amplía sólo después de leer, y se dice dónde quedó constancia.
   */
  readPages?: string;
}

const CREDITOS = 'créditos del PDF';
const PREVIA = 'dato anterior a la auditoría, sin contrastar con los créditos del PDF';

const WORKS_DEF = {
  apostol_am: { kind: 'referencia', short: 'Apostol', abbr: 'Apostol AM', authors: ['Tom M. Apostol'], title: 'Análisis matemático', edition: '2.ª ed.', publisher: 'Reverté', year: '1976', reprint: 'abril de 2006', note: 'traducción de la 2.ª ed. inglesa, Addison-Wesley',
    checked: true, source: CREDITOS, level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo con capa de texto: teoremas y páginas impresas verificables. Base principal de los bloques I–VI y de los capítulos 16 (variable compleja).' },
  apostol_calc: { kind: 'referencia', short: 'Apostol', abbr: 'Apostol Calc', authors: ['Tom M. Apostol'], title: 'Calculus, vol. 1', edition: '2.ª ed.', publisher: 'Reverté', year: '1984', note: 'original © Blaisdell 1967; © Reverté Ediciones (México) 1999',
    checked: true, source: CREDITOS, level: 'introductorio', access: 'texto',
    accessNote: 'Texto completo. Útil para la primera lectura de supremo, sucesiones y series.' },
  spivak: { kind: 'referencia', short: 'Spivak', abbr: 'Spivak', authors: ['Michael Spivak'], title: 'Cálculo infinitesimal', edition: '2.ª ed.', publisher: 'Reverté', year: '1992',
    checked: false, source: PREVIA, level: 'introductorio', access: 'escaneado',
    accessNote: 'PDF escaneado sin índice al comienzo: los capítulos y sus rangos de páginas se verificaron leyendo por OCR los encabezados de página. No se citan números de teorema.' },
  marsden: { kind: 'referencia', short: 'Marsden y Hoffman', abbr: 'Marsden–H.', authors: ['Jerrold E. Marsden', 'Michael J. Hoffman'], title: 'Análisis clásico elemental', edition: '2.ª ed.', publisher: 'Addison-Wesley Iberoamericana', year: '1998', isbn: '0-201-65369-9', note: 'original inglés: W. H. Freeman, 1993',
    checked: true, source: 'créditos del PDF (OCR)', level: 'intermedio', access: 'ocr',
    accessNote: 'PDF escaneado: el índice se leyó por OCR (secciones verificadas). De los enunciados internos sólo se leyó el teorema de Arzelà–Ascoli (pp. 272–273, con la prueba en 299–301).',
    readPages: '272–273, 299–301' /* revisionXIV.ts */ },
  rosenlicht: { kind: 'referencia', short: 'Rosenlicht', abbr: 'Rosenlicht', authors: ['Maxwell Rosenlicht'], title: 'Introduction to Analysis', publisher: 'Dover', year: '1986',
    checked: false, source: PREVIA, level: 'intermedio', access: 'ocr',
    accessNote: 'Capa de texto de OCR de baja calidad: se verifican capítulos y secciones, no páginas.' },
  stein: { kind: 'referencia', short: 'Stein y Shakarchi', abbr: 'Stein–Sh.', authors: ['Elias M. Stein', 'Rami Shakarchi'], title: 'Fourier Analysis: An Introduction', series: 'Princeton Lectures in Analysis I', publisher: 'Princeton University Press', year: '2003', isbn: '978-0-691-11384-5',
    checked: true, source: CREDITOS, level: 'avanzado', access: 'texto',
    accessNote: 'Texto completo. Referencia principal del bloque VI.', convention: { short: 'frecuencia ordinaria (ξ)', detail: 'frecuencia ordinaria: $\\hat f(\\xi)=\\int f(x)e^{-2\\pi i x\\xi}\\dd x$ (comprobado en el texto)' } },
  korner: { kind: 'referencia', short: 'Körner', abbr: 'Körner', authors: ['T. W. Körner'], title: 'Fourier Analysis', publisher: 'Cambridge University Press', year: '1988', isbn: '978-0-521-38991-4', note: 'copia de la 8.ª impresión (2004)',
    checked: true, source: CREDITOS, level: 'intermedio', access: 'parcial',
    accessNote: 'La copia de la biblioteca sólo tiene 61 páginas (hasta el capítulo 13 aprox.). No se cita nada posterior.', readPages: '17' /* docs/AUDITORIA.md: teorema 4.3 */ },
  osgood: { kind: 'referencia', short: 'Osgood', abbr: 'Osgood', authors: ['Brad Osgood'], title: 'Lecture Notes for EE 261: The Fourier Transform and its Applications', publisher: 'Stanford University', yearNote: 'apuntes de curso, sin fecha en la portada; el archivo es de agosto de 2007',
    checked: true, source: 'portada sin fecha; metadatos del PDF: 2007-08-17', level: 'intermedio', access: 'texto',
    accessNote: 'Apuntes de curso (no libro publicado). Texto completo.', convention: { short: 'frecuencia ordinaria (s)', detail: 'frecuencia ordinaria: $\\int e^{-2\\pi i s t}f(t)\\dd t$ (comprobado en el texto)' } },
  churchill: { kind: 'referencia', short: 'Brown y Churchill', abbr: 'Brown–Ch.', authors: ['James W. Brown', 'Ruel V. Churchill'], title: 'Variable compleja y aplicaciones', edition: '5.ª ed. (2.ª ed. en español)', publisher: 'McGraw-Hill/Interamericana', year: '1992',
    checked: true, source: CREDITOS, level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo. Base del bloque VIII.' },
  schiff: { kind: 'referencia', short: 'Schiff', abbr: 'Schiff', authors: ['Joel L. Schiff'], title: 'The Laplace Transform: Theory and Applications', publisher: 'Springer',
    checked: true, source: 'portada del PDF, que no tiene página de créditos', level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo. El año de edición no aparece en las páginas leídas.' },
  strauss: { kind: 'referencia', short: 'Strauss', abbr: 'Strauss', authors: ['Walter A. Strauss'], title: 'Partial Differential Equations: An Introduction', edition: '2.ª ed.', publisher: 'John Wiley & Sons', year: '2008',
    checked: true, source: CREDITOS, level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo. Base del bloque X.', convention: { short: 'frecuencia angular (k)', detail: 'frecuencia angular: $F(k)=\\int f(x)e^{-ikx}\\dd x$ (§12.3, comprobado; falta ver el factor de la inversa)' } },
  oppenheim: { kind: 'referencia', short: 'Oppenheim y Willsky', abbr: 'Oppenheim', authors: ['Alan V. Oppenheim', 'Alan S. Willsky'], collaborator: 'S. H. Nawab', title: 'Signals and Systems', edition: '2.ª ed.', publisher: 'Prentice Hall', year: '1997', isbn: '0-13-814757-4',
    checked: true, source: CREDITOS, level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo.' },
  brigham: { kind: 'referencia', short: 'Brigham', abbr: 'Brigham', authors: ['E. Oran Brigham'], title: 'The Fast Fourier Transform and its Applications', publisher: 'Prentice-Hall', year: '1988', isbn: '0-13-307505-2',
    checked: true, source: CREDITOS, level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo.' },
  lay: { kind: 'referencia', short: 'Lay, Lay y McDonald', abbr: 'Lay', authors: ['David C. Lay', 'Steven R. Lay', 'Judi J. McDonald'], title: 'Álgebra lineal y sus aplicaciones', edition: '5.ª ed.', publisher: 'Pearson Educación (México)', year: '2016', isbn: '978-607-32-3745-1',
    checked: true, source: CREDITOS, level: 'introductorio', access: 'texto',
    accessNote: 'Texto completo.' },
  boyce: { kind: 'referencia', short: 'Boyce y DiPrima', abbr: 'Boyce–DiP.', authors: ['William E. Boyce', 'Richard C. DiPrima'], title: 'Ecuaciones diferenciales y problemas con valores en la frontera', edition: '4.ª ed.', publisher: 'Limusa-Wiley',
    checked: true, source: 'portada del escaneo (UNAM), sin año visible', level: 'introductorio', access: 'escaneado',
    accessNote: 'PDF escaneado sin capa de texto. Se leyeron por OCR (tesseract) el índice y las páginas 111–117, 309–317, 344–348, 383–388, 413–414, 486–496, 652–663; en este PDF la página del archivo coincide con la impresa. El resto se cita sólo por el índice.', pageOffset: 'página impresa = página del PDF',
    readPages: '111–117, 309–317, 344–348, 383–388, 413–414, 486–496, 652–663' /* 117: revisionXIV.ts; 652–663: docs/AUDITORIA.md (§11.3) */ },
  kreyszig_ing: { kind: 'general', short: 'Kreyszig', abbr: 'Kreyszig', authors: ['Erwin Kreyszig'], title: 'Matemáticas avanzadas para ingeniería, vol. 1', edition: '3.ª ed.', publisher: 'Limusa Wiley (México)', year: '2003', isbn: '968-18-5310-5',
    checked: true, source: 'créditos del PDF (OCR)', level: 'introductorio', access: 'escaneado',
    accessNote: 'PDF escaneado; no se citan secciones nuevas.' },
  ogata: { kind: 'referencia', short: 'Ogata', abbr: 'Ogata', authors: ['Katsuhiko Ogata'], title: 'Ingeniería de control moderna', edition: '5.ª ed.', publisher: 'Pearson Educación (Madrid)', year: '2010', isbn: '978-84-832-2651-3',
    checked: true, source: CREDITOS, level: 'introductorio', access: 'texto',
    accessNote: 'Texto completo (traducción de S. Dormido y R. Dormido). Página impresa = página del PDF − 12.', pageOffset: 'página impresa = página del PDF − 12' },
  // ---- obras generales: sólo aparecen en la guía de lectura
  apostol_calc2: { kind: 'general', short: 'Apostol', abbr: 'Apostol Calc II', authors: ['Tom M. Apostol'], title: 'Calculus, vol. 2', publisher: 'Reverté',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'El archivo no se pudo abrir: nada de lo que se dice de él está comprobado.' },
  apostol_tan: { kind: 'general', short: 'Apostol', abbr: 'Apostol TAN', authors: ['Tom M. Apostol'], title: 'Introducción a la teoría analítica de los números', publisher: 'Reverté', year: '1984',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'El archivo no se pudo abrir: nada de lo que se dice de él está comprobado.' },
  stewart_una: { kind: 'general', short: 'Stewart', abbr: 'Stewart I', authors: ['J. Stewart'], title: 'Cálculo de una variable', edition: '7.ª ed.', publisher: 'Cengage',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  stewart_varias: { kind: 'general', short: 'Stewart', abbr: 'Stewart II', authors: ['J. Stewart'], title: 'Cálculo de varias variables', edition: '7.ª ed.', publisher: 'Cengage',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  stewart_pre: { kind: 'general', short: 'Stewart, Watson y Redlin', abbr: 'Precálculo', authors: ['Stewart', 'Watson', 'Redlin'], title: 'Precálculo', edition: '7.ª ed.',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  young: { kind: 'general', short: 'Young y Freedman', abbr: 'Sears', authors: ['H. D. Young', 'R. A. Freedman'], title: 'Física universitaria (Sears–Zemansky), vols. 1 y 2', edition: '13.ª ed.', publisher: 'Pearson',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  serway: { kind: 'general', short: 'Serway y Jewett', abbr: 'Serway', authors: ['R. A. Serway', 'J. W. Jewett'], title: 'Física para ciencias e ingeniería, vols. 1 y 2', edition: '10.ª ed.', publisher: 'Cengage',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  algoritmos: { kind: 'general', short: '', abbr: 'Algoritmos', authors: [], title: 'Introducción al análisis y al diseño de algoritmos',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  aho: { kind: 'general', short: 'Aho, Hopcroft y Ullman', abbr: 'Aho', authors: ['A. V. Aho', 'J. E. Hopcroft', 'J. D. Ullman'], title: 'Estructuras de datos y algoritmos', year: '1988',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  lippman: { kind: 'general', short: 'Lippman, Lajoie y Moo', abbr: 'C++ Primer', authors: ['Lippman', 'Lajoie', 'Moo'], title: 'C++ Primer', edition: '5.ª ed.',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  stroustrup: { kind: 'general', short: 'Stroustrup', abbr: 'Stroustrup', authors: ['Stroustrup'], title: 'Programming: Principles and Practice Using C++', edition: '3.ª ed.',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
  dsa_c: { kind: 'general', short: '', abbr: 'DS&A en C', authors: [], title: 'Data Structures and Algorithms in C',
    checked: false, source: PREVIA, access: 'sin acceso',
    accessNote: 'Obra de consulta: el currículo no la cita. Sus datos editoriales no se han contrastado con el PDF.' },
} satisfies Record<string, Omit<Work, 'id'>>;

export type WorkId = keyof typeof WORKS_DEF;
export const CATALOG = Object.fromEntries(Object.entries(WORKS_DEF).map(([id, w]) => [id, { id, ...w }])) as unknown as Record<WorkId, Work & { id: WorkId }>;
export const WORKS = Object.values(CATALOG);

/** «Elias M. Stein y Rami Shakarchi», con la colaboración entre paréntesis. */
export function authorLine(w: Work): string {
  const a = w.authors, s = a.length < 2 ? a[0] ?? 'Autoría sin verificar' : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`;
  return w.collaborator ? `${s} (con ${w.collaborator})` : s;
}

/** Cierra con punto sin duplicarlo («2.ª ed.»). */
export const punto = (s: string) => (s.endsWith('.') ? s : s + '.');

/** Edición, serie, editorial y año; lo que no se comprobó se dice. Es la única redacción de estos datos en todo el sitio. */
export function editionLine(w: Work): string {
  const pub = [w.publisher, w.year].filter(Boolean).join(', ');
  const main = [w.edition, w.series, pub].filter(Boolean).join('. ').replace(/\.\. /g, '. ');
  if (!main) return 'Edición sin verificar';
  const extra: string[] = [];
  if (w.reprint) extra.push(`reimpresión de ${w.reprint}`);
  if (!w.checked) extra.push('datos sin verificar');
  else if (!w.year) extra.push(w.yearNote ?? 'año sin verificar');
  return main + (extra.length ? ` (${extra.join('; ')})` : '');
}

/** Fuentes externas sugeridas para lo que la biblioteca no cubre. No verificadas contra el texto. */
export const EXTERNAL = {
  folland: 'G. B. Folland, *Real Analysis: Modern Techniques and Their Applications*, 2.ª ed., Wiley, 1999',
  kreyszigFA: 'E. Kreyszig, *Introductory Functional Analysis with Applications*, Wiley, 1978',
  brezis: 'H. Brezis, *Functional Analysis, Sobolev Spaces and Partial Differential Equations*, Springer, 2011',
  mallat: 'S. Mallat, *A Wavelet Tour of Signal Processing*, Academic Press',
  welch: 'P. D. Welch, "The use of fast Fourier transform for the estimation of power spectra", *IEEE Trans. Audio Electroacoust.* 15(2), 70–73, 1967',
  carleson: 'L. Carleson, "On convergence and growth of partial sums of Fourier series", *Acta Mathematica* 116, 135–157, 1966',
  kolmogorov: 'A. Kolmogoroff, "Une série de Fourier–Lebesgue divergente partout", *C. R. Acad. Sci. Paris* 183, 1327–1328, 1926',
  riesz: 'M. Riesz, "Sur les fonctions conjuguées", *Mathematische Zeitschrift* 27, 218–244, 1928',
  paleyWiener: 'R. E. A. C. Paley y N. Wiener, *Fourier Transforms in the Complex Domain*, AMS Colloquium Publications 19, 1934 (teorema XII)',
  mercer: 'J. Mercer, "Functions of positive and negative type, and their connection with the theory of integral equations", *Phil. Trans. R. Soc. A* 209, 415–446, 1909',
  daubechies: 'I. Daubechies, "Orthonormal bases of compactly supported wavelets", *Comm. Pure Appl. Math.* 41(7), 909–996, 1988',
  tychonoff: 'A. Tychonoff, "Théorèmes d\'unicité pour l\'équation de la chaleur", *Mat. Sbornik* 42(2), 199–216, 1935',
  nitsche: 'J. Nitsche, "Ein Kriterium für die Quasi-Optimalität des Ritzschen Verfahrens", *Numer. Math.* 11, 346–348, 1968',
  markusYamabe: 'L. Markus y H. Yamabe, "Global stability criteria for differential systems", *Osaka Math. J.* 12(2), 305–317, 1960',
  gaver: 'D. P. Gaver, "Observing stochastic processes, and approximate transform inversion", *Operations Research* 14(3), 444–459, 1966',
  stehfest: 'H. Stehfest, "Algorithm 368: Numerical inversion of Laplace transforms", *Communications of the ACM* 13(1), 47–49, 1970',
  kuznetsov: 'A. Kuznetsov, "On the convergence of the Gaver–Stehfest algorithm", *SIAM J. Numer. Anal.* 51(6), 2984–2998, 2013',
  talbot: 'A. Talbot, "The accurate numerical inversion of Laplace transforms", *IMA J. Appl. Math.* 23(1), 97, 1979',
  abateValko: 'J. Abate y P. P. Valkó, "Multi-precision Laplace transform inversion", *Int. J. Numer. Meth. Engng.* 60, 979–993, 2004',
  abateWhitt: 'J. Abate y W. Whitt, "A unified framework for numerically inverting Laplace transforms", *INFORMS J. Computing* 18(4), 408–421, 2006',
  brennerScott: 'S. C. Brenner y L. R. Scott, *The Mathematical Theory of Finite Element Methods*, 3.ª ed., Springer, 2008',
  ashurov: 'R. Ashurov, "Generalized localization for spherical partial sums of multiple Fourier series", arXiv:1901.03028, 2019',
  taoRestriction: 'T. Tao, "Recent progress on the restriction conjecture", arXiv:math/0311181, 2003',
  wuBR: 'S. Wu, "On the Bochner–Riesz operator in ℝ³", arXiv:2008.13043, 2020',
  wangWu: 'H. Wang y S. Wu, "Restriction estimates using decoupling theorems and two-ends Furstenberg inequalities", arXiv:2411.08871, 2024',
  coddington: 'E. A. Coddington y N. Levinson, *Theory of Ordinary Differential Equations*, McGraw-Hill, 1955',
};
