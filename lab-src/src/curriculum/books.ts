/**
 * Catálogo de la biblioteca del autor. Cada metadato se tomó de la portada o la página de
 * créditos del PDF; lo que no se pudo leer se deja sin poner. `access` dice qué tipo de acceso
 * hubo al texto, y por tanto qué tan finas pueden ser las referencias que se le atribuyen.
 */
import type { Book, BookId } from './types';

export const BOOKS: Record<BookId, Book> = {
  apostol_am: { id: 'apostol_am', author: 'Tom M. Apostol', title: 'Análisis matemático', edition: '2.ª ed. (trad. de la 2.ª ed. inglesa, Addison-Wesley)', publisher: 'Reverté', level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo con capa de texto: teoremas y páginas impresas verificables. Base principal de los bloques I–VI y de los capítulos 16 (variable compleja).' },
  apostol_calc: { id: 'apostol_calc', author: 'Tom M. Apostol', title: 'Calculus, vol. 1', edition: '2.ª ed.', publisher: 'Reverté', level: 'introductorio', access: 'texto',
    accessNote: 'Texto completo. Útil para la primera lectura de supremo, sucesiones y series.' },
  spivak: { id: 'spivak', author: 'Michael Spivak', title: 'Cálculo infinitesimal', edition: '2.ª ed.', publisher: 'Reverté (1992)', level: 'introductorio', access: 'escaneado',
    accessNote: 'PDF escaneado sin índice al comienzo: los capítulos y sus rangos de páginas se verificaron leyendo por OCR los encabezados de página. No se citan números de teorema.' },
  marsden: { id: 'marsden', author: 'Jerrold E. Marsden y Michael J. Hoffman', title: 'Análisis clásico elemental', edition: '2.ª ed.', publisher: 'Addison-Wesley Iberoamericana (1998)', level: 'intermedio', access: 'ocr',
    accessNote: 'PDF escaneado: el índice se leyó por OCR (secciones verificadas). Los enunciados internos no se verificaron.' },
  rosenlicht: { id: 'rosenlicht', author: 'Maxwell Rosenlicht', title: 'Introduction to Analysis', edition: 'edición Dover de 1986', publisher: 'Dover', level: 'intermedio', access: 'ocr',
    accessNote: 'Capa de texto de OCR de baja calidad: se verifican capítulos y secciones, no páginas.' },
  stein: { id: 'stein', author: 'Elias M. Stein y Rami Shakarchi', title: 'Fourier Analysis: An Introduction', publisher: 'Princeton University Press (2003)', level: 'avanzado', access: 'texto',
    accessNote: 'Texto completo. Referencia principal del bloque VI.' },
  korner: { id: 'korner', author: 'T. W. Körner', title: 'Fourier Analysis', publisher: 'Cambridge University Press (1988)', level: 'intermedio', access: 'parcial',
    accessNote: 'La copia de la biblioteca sólo tiene 61 páginas (hasta el capítulo 13 aprox.). No se cita nada posterior.' },
  churchill: { id: 'churchill', author: 'James W. Brown y Ruel V. Churchill', title: 'Variable compleja y aplicaciones', edition: '5.ª ed.', publisher: 'McGraw-Hill (1992, 2.ª ed. en español)', level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo. Base del bloque VIII.' },
  strauss: { id: 'strauss', author: 'Walter A. Strauss', title: 'Partial Differential Equations: An Introduction', edition: '2.ª ed.', publisher: 'Wiley (2008)', level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo. Base del bloque X.' },
  schiff: { id: 'schiff', author: 'Joel L. Schiff', title: 'The Laplace Transform: Theory and Applications', publisher: 'Springer', level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo. El año de edición no aparece en las páginas leídas.' },
  osgood: { id: 'osgood', author: 'Brad Osgood', title: 'Lecture Notes for EE 261: The Fourier Transform and its Applications', publisher: 'Stanford University', level: 'intermedio', access: 'texto',
    accessNote: 'Apuntes de curso (no libro publicado). Texto completo.' },
  oppenheim: { id: 'oppenheim', author: 'Alan V. Oppenheim y Alan S. Willsky (con S. H. Nawab)', title: 'Signals and Systems', edition: '2.ª ed.', publisher: 'Prentice Hall', level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo.' },
  brigham: { id: 'brigham', author: 'E. Oran Brigham', title: 'The Fast Fourier Transform and its Applications', publisher: 'Prentice Hall (1988)', level: 'intermedio', access: 'texto',
    accessNote: 'Texto completo.' },
  lay: { id: 'lay', author: 'David C. Lay, Steven R. Lay y Judi J. McDonald', title: 'Álgebra lineal y sus aplicaciones', edition: '5.ª ed.', publisher: 'Pearson', level: 'introductorio', access: 'texto',
    accessNote: 'Texto completo.' },
  boyce: { id: 'boyce', author: 'William E. Boyce y Richard C. DiPrima', title: 'Ecuaciones diferenciales y problemas con valores en la frontera', level: 'introductorio', access: 'escaneado',
    accessNote: 'PDF escaneado sin capa de texto. Se leyeron por OCR (tesseract) el índice y las páginas 111–116, 309–317, 344–348, 383–388, 413–414, 486–496; en este PDF la página del archivo coincide con la impresa. El resto se cita sólo por el índice.' },
  kreyszig_ing: { id: 'kreyszig_ing', author: 'Erwin Kreyszig', title: 'Matemáticas avanzadas para ingeniería, vol. 1', level: 'introductorio', access: 'escaneado',
    accessNote: 'PDF escaneado; no se citan secciones nuevas.' },
  ogata: { id: 'ogata', author: 'Katsuhiko Ogata', title: 'Ingeniería de control moderna', edition: '5.ª ed.', publisher: 'Pearson', level: 'introductorio', access: 'texto',
    accessNote: 'Texto completo (traducción de S. Dormido y R. Dormido). Página impresa = página del PDF − 12.' },
};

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
  coddington: 'E. A. Coddington y N. Levinson, *Theory of Ordinary Differential Equations*, McGraw-Hill, 1955',
};
