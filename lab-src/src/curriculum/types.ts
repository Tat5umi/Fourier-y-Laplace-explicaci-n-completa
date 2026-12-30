/**
 * Modelo de datos del sistema pedagógico. Todo el contenido matemático vive como datos
 * tipados (texto con LaTeX entre $…$), separado de la interfaz, para poder validarlo con
 * pruebas: que el grafo de prerrequisitos no tenga ciclos, que cada teorema cite resultados
 * que existen, que cada ejercicio tenga un corrector válido y que cada referencia diga hasta
 * dónde se verificó.
 */

import type { Convention } from './convention';

export type BookId =
  | 'apostol_am' | 'apostol_calc' | 'spivak' | 'marsden' | 'rosenlicht' | 'stein' | 'korner'
  | 'churchill' | 'strauss' | 'schiff' | 'osgood' | 'oppenheim' | 'brigham' | 'lay' | 'boyce' | 'kreyszig_ing' | 'ogata';

/** Hasta dónde se comprobó una referencia contra el libro de la biblioteca. */
export type Verification =
  | 'texto'        // enunciado y página comprobados en el texto completo
  | 'indice'       // sección comprobada en el índice del libro (texto u OCR)
  | 'encabezados'  // capítulo y rango de páginas comprobados por los encabezados de página (OCR)
  | 'externa';     // fuente fuera de la biblioteca: no se pudo comprobar contra el texto

export interface Book {
  id: BookId; author: string; title: string; edition?: string; publisher?: string; year?: string;
  /** Edición, editorial y año ya redactados, con lo que falta por verificar. */
  line: string;
  /** Rótulo de columna. */
  abbr: string;
  level: 'introductorio' | 'intermedio' | 'avanzado';
  access: 'texto' | 'ocr' | 'parcial' | 'escaneado';
  accessNote: string;
}

export interface Ref {
  book: BookId | 'externa';
  /** Para fuentes externas: cita bibliográfica completa. */
  citation?: string;
  /** Dónde está: capítulo, sección, apéndice. Falta si sólo se conoce el número del resultado. */
  section?: string;
  /** Qué se cita de ahí: teorema, definición, ecuación, ejemplo, ejercicio… Falta si se cita la sección entera. */
  result?: string;
  page?: string;           // página impresa, sólo si se verificó
  verified: Verification;
  covers: string;          // qué se estudia ahí
  role: 'principal' | 'complementaria' | 'ampliacion';
  /**
   * Qué hace la fuente con el enunciado del laboratorio (XIII-F), independiente de `verified`:
   * demuestra · enuncia (sin prueba o con prueba omitida) · menciona (sólo lo usa o lo nombra) ·
   * define · ejercicio (lo plantea como problema) · contexto (referencia de toda la unidad) ·
   * relacionado (complementaria sin relación de prueba) · deriva (XIV-B: argumento formal o parcial:
   * operaciones sin justificar, pasos al lector, hipótesis más fuertes o un caso particular).
   * Si falta, lo asigna `refSupport`.
   */
  support?: 'demuestra' | 'deriva' | 'enuncia' | 'menciona' | 'define' | 'ejercicio' | 'contexto' | 'relacionado';
  /** Diferencias de hipótesis, enfoque o notación respecto del laboratorio. */
  difference?: string;
}

/** Lugar de una cita en los ayudantes de las unidades: sólo la sección, o [sección, resultado]. */
export type Lugar = string | [section: string, result: string];
export const lugar = (l: Lugar): Pick<Ref, 'section' | 'result'> =>
  typeof l === 'string' ? { section: l } : { ...(l[0] && { section: l[0] }), result: l[1] };
/** «sección, resultado», para mostrar la cita en una línea. */
export const refWhere = (r: Pick<Ref, 'section' | 'result'>): string => [r.section, r.result].filter(Boolean).join(', ');

export type Block = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII' | 'IX' | 'X' | 'XI';
export const BLOCKS: Record<Block, string> = {
  I: 'Fundamentos de análisis real', II: 'Sucesiones y series de funciones', III: 'Espacios métricos y topología',
  IV: 'Medida e integración de Lebesgue', V: 'Espacios normados y de Hilbert', VI: 'Análisis de Fourier riguroso',
  VII: 'Análisis funcional', VIII: 'Variable compleja', IX: 'Transformada de Laplace', X: 'EDO y EDP', XI: 'Señales y análisis espectral',
};

/** Un nodo del mapa de dependencias. Si tiene `unit`, su desarrollo completo existe. */
export interface Concept {
  id: string; title: string; block: Block; summary: string;
  prereqs: string[];
  /** Laboratorios existentes donde se experimenta con el concepto (rutas #/…). */
  labs?: { href: string; label: string }[];
  refs: Ref[];
  status: 'completo' | 'planificado';
}

// ---------------------------------------------------------------- contenido de una unidad
export interface Definition {
  id: string; name: string; statement: string;
  /** Convención de Fourier de la que depende el enunciado (ver `Theorem.convention`). */
  convention?: Convention;
  symbols?: string[]; interpretation?: string[]; refs?: Ref[];
}

export interface ProofStep {
  claim: string;            // lo que se afirma en este paso
  justification: string;   // por qué es válido
  hintConcept?: string;    // pista conceptual (qué idea usar)
  hintTech?: string;       // pista técnica (cómo hacer la cuenta)
  uses?: string[];         // ids de definiciones/teoremas usados
}
export interface Proof { goal: string; strategy: string; steps: ProofStep[]; conclusion: string; pitfalls?: string[] }

export interface Theorem {
  id: string; kind: 'teorema' | 'proposicion' | 'lema' | 'corolario' | 'axioma';
  name: string; statement: string;
  hypotheses: string[]; conclusion: string;
  /**
   * Convención de Fourier en la que está escrito el enunciado; si el enunciado no contiene transformadas, la de su
   * demostración. `ambas`: el enunciado vale igual en las dos. Obligatoria si aparece una transformada (convenciones.test.ts).
   */
  convention?: Convention;
  /** Tipo lógico de la condición, cuando aplica. */
  logic?: string;
  uses?: string[];
  proof?: Proof;
  alternatives?: { name: string; idea: string; proof: Proof }[];
  /** Si el resultado se toma como axioma o se demuestra en otra unidad. */
  note?: string;
  refs?: Ref[];
  provenance: 'libro' | 'laboratorio';  // contenido respaldado por la fuente o elaboración pedagógica propia
  /**
   * Resultado citado: el laboratorio fija el enunciado exacto y la versión que usa, pero no lo demuestra.
   * Un teorema con `cited` no lleva `proof`; su estado de prueba es «citado» y se propaga a quien lo use.
   */
  cited?: { version: string; why: string; missing: string[]; route: string[]; proofIdea?: string };
}

export interface Example { title: string; level: 1 | 2 | 3 | 4 | 5; statement: string; solution: string[]; why: string }
export interface Counterexample { title: string; violates: string; statement: string; analysis: string[] }

export interface Experiment {
  id: 'supremo' | 'sucesion' | 'serie' | 'metricas' | 'delta' | 'uniforme' | 'derivada' | 'riemann' | 'intercambio' | 'potencias' | 'compacidad' | 'contraccion' | 'aproximacion' | 'medidacero' | 'lebesgue' | 'convergencia' | 'fubini' | 'normas' | 'lp' | 'hilbert' | 'parseval' | 'nucleos' | 'transformada' | 'plancherel' | 'dft' | 'distribuciones' | 'complejos' | 'cauchyriemann' | 'contorno' | 'laurent' | 'residuos' | 'argumento' | 'laplace' | 'bromwich' | 'convolucion' | 'edo' | 'transferencia' | 'neumann' | 'baire' | 'espectral' | 'sturm' | 'calorondas' | 'green' | 'numerico' | 'sobolev' | 'lti' | 'muestreo' | 'welch' | 'hilbert_t' | 'wavelets' | 'modos' | 'inversion' | 'malla' | 'polosz';
  title: string; studies: string; hypotheses: string; params: string; expected: string; conclusion: string; cannotConclude: string;
}

// ---------------------------------------------------------------- ejercicios
export type Skill = 'comprension' | 'definicion' | 'calculo' | 'demostracion' | 'contraejemplo' | 'computacional' | 'integrador';
export const SKILL_NAMES: Record<Skill, string> = {
  comprension: 'Comprensión conceptual', definicion: 'Aplicar definiciones', calculo: 'Cálculo', demostracion: 'Demostración',
  contraejemplo: 'Contraejemplos', computacional: 'Computacional', integrador: 'Integrador',
};
export interface Choice { text: string; correct: boolean; feedback: string }
export type Checker =
  | { type: 'numero'; value: number; tol: number; misconceptions?: { value: number; tol: number; feedback: string }[] }
  | { type: 'opcion'; options: Choice[] }
  | { type: 'multiple'; options: Choice[] }
  | { type: 'orden'; steps: string[]; feedbackWrong: string }
  | { type: 'autoevaluacion'; checklist: string[] };

export interface Exercise {
  id: string; skill: Skill; difficulty: 1 | 2 | 3 | 4 | 5;
  prompt: string; check: Checker;
  hints: [string, string];   // [conceptual, técnica]
  solution: string[];
}

/**
 * Estado de un problema en una fecha. «anunciado»: hay una demostración publicada sin comprobación independiente conocida.
 * Un anuncio no cierra el problema; pasa a «resuelto» (y sale de la lista) cuando la comunidad lo acepta.
 */
export interface OpenStatus { state: 'abierto' | 'anunciado'; checked: string; note: string }
/** Problema de investigación relacionado con la unidad, sin respuesta aceptada. No es un ejercicio. */
export interface OpenProblem { id: string; title: string; statement: string; known: string; status: OpenStatus; whyHere: string; refs: Ref[] }

export interface Unit {
  id: string; concept: string; title: string; block: Block;
  motivation: string[];
  prereqs: { id: string; why: string }[];
  goals: { concepts: string[]; results: string[]; proofs: string[]; enables: string[] };
  definitions: Definition[];
  theorems: Theorem[];
  examples: Example[];
  counterexamples: Counterexample[];
  experiments: Experiment[];
  exercises: Exercise[];
  connections: string[];
  refs: Ref[];
  notation?: string[];
  openProblems?: OpenProblem[];
}
