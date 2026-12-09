/**
 * Estado de las demostraciones (fase XIII-A, 8 de diciembre de 2026).
 *
 * Es un eje distinto del bibliográfico: que una referencia esté comprobada en el texto del libro
 * dice dónde se trata el resultado, no que la prueba del laboratorio sea correcta ni completa.
 *
 * - `completa`: cada paso se justifica con definiciones o resultados ya probados en el laboratorio
 *   (revisado leyendo el paso; no es una verificación formal).
 * - `condicionada`: la prueba es válida, pero algún paso se apoya en un resultado que el
 *   laboratorio cita y no prueba (se nombra en `gaps`).
 * - `condensada`: algún paso se afirma sin la justificación que necesita.
 * - `parcial`: la prueba reduce el resultado a otro que no se prueba, o sólo prueba una parte.
 * - `axioma`: no se demuestra.
 *
 * Sólo se listan los resultados que no son `completa`; el resto lo es por defecto.
 */
import type { Theorem } from './types';
import { UNITS } from './index';

export type ProofStatus = 'axioma' | 'completa' | 'condicionada' | 'condensada' | 'parcial';
export interface ProofAudit { status: ProofStatus; gaps: string[]; plan?: string }

export const AUDIT_DATE = '2026-12-08';

export const PROOF_AUDIT: Record<string, ProofAudit> = {
  'r-completitud': { status: 'axioma', gaps: [] },
  // ---------------------------------------------------------------- condicionadas a resultados citados
  'mz-criterio': { status: 'condicionada', gaps: ['Que $J_\\varepsilon=\\{x:\\omega_f(x)\\ge\\varepsilon\\}$ es cerrado (Apostol, teorema 7.47).'], plan: 'XIII-B: probarlo (la oscilación es semicontinua superiormente).' },
  'leb-L-bien': { status: 'condicionada', gaps: ['Aditividad de la integral en $U(I)$: $\\int(u+v)=\\int u+\\int v$ (Apostol, teorema 10.6).'], plan: 'XIII-B: probarlo sumando las sucesiones generadoras.' },
  'cl-levi': { status: 'condicionada', gaps: ['Aproximación de $f\\in L(I)$ por diferencias de superiores con $\\int v<\\varepsilon$ (Apostol, teorema 10.19).', 'Levi para series de funciones superiores (Apostol, teorema 10.23).'], plan: 'XIII-B.' },
  'fub-cortes': { status: 'condicionada', gaps: ['Caracterización de la medida cero en $\\mathbb R^2$ por escalonadas crecientes que divergen en el conjunto (Apostol, teorema 15.3).'], plan: 'XIII-B.' },
  'fub-tonelli': { status: 'condicionada', gaps: ['Una función medible dominada por una integrable es integrable (Apostol, teorema 10.35, en $\\mathbb R^2$).'], plan: 'XIII-B.' },
  'lp-holder': { status: 'condicionada', gaps: ['Una función medible dominada por una integrable es integrable (Apostol, teorema 10.35).'], plan: 'XIII-B.' },
  'fub-convolucion': { status: 'condicionada', gaps: ['Medibilidad de $(x,y)\\mapsto f(x-y)g(y)$ (se admite; Apostol, cap. 15).'], plan: 'XIII-B.' },
  'ca-homotopia': { status: 'condicionada', gaps: ['Interpolación poligonal de los caminos de una homotopía (Apostol, teorema 16.11).'], plan: 'XIII-B.' },
  'gr-representacion': { status: 'condicionada', gaps: ['Teorema de la divergencia (segunda identidad de Green) en $D\\setminus B(x_0,\\varepsilon)$: el currículo no lo contiene.'], plan: 'XIII-B: añadir el prerrequisito (enunciado preciso, versión usada y ruta de estudio).' },
  // ---------------------------------------------------------------- condensadas
  'af-abierta': { status: 'condensada', gaps: ['Paso 1: el argumento que lleva de una bola en $\\overline{T(B_X(0,k))}$ a una bola centrada en $0$ en $\\overline{T(B_X(0,1))}$ se resume en «por simetría y convexidad».'], plan: 'XIII-B: escribir el paso.' },
  'st-completitud': { status: 'condensada', gaps: ['Paso 4: la desigualdad de traza $|\\varphi(a)|^2\\le\\varepsilon\\int\\varphi\'^2+C_\\varepsilon\\int\\varphi^2$ se usa sin probarla.'], plan: 'XIII-B: probarla (teorema fundamental y Young).' },
  'mu-ventana': { status: 'condensada', gaps: ['Paso 2: la cota $|\\widehat{w^{(k)}}(f)|\\le V(w^{(k)})/(2\\pi|f|)$ usa integración por partes de Riemann–Stieltjes, que el laboratorio no desarrolla.'], plan: 'XIII-C.' },
  'mu-alias': { status: 'condensada', gaps: ['Paso 2: aplica la reconstrucción de Shannon a sinusoides, que no están en $L^2$; esa versión (en distribuciones) no se prueba.'], plan: 'XIII-C.' },
  'ht-kramers': { status: 'condensada', gaps: ['Paso 3: escribe la transformada de $\\operatorname{sgn}\\cdot h_p$ como convolución de distribuciones sin justificar que ese producto y esa convolución estén definidos.'], plan: 'XIII-C.' },
  // ---------------------------------------------------------------- parciales
  'nu-jordan': { status: 'parcial', gaps: ['Reduce a funciones monótonas y cita sin probarlos el teorema de Jordan para integrales de Dirichlet (Apostol 11.8) y el segundo teorema del valor medio (Bonnet).', 'La versión uniforme del enunciado no se prueba.'], plan: 'XIII-B.' },
};

const BY_ID = new Map<string, Theorem>();
for (const u of UNITS) for (const t of u.theorems) BY_ID.set(t.id, t);

export function proofAudit(t: Theorem): ProofAudit {
  return PROOF_AUDIT[t.id] ?? (t.kind === 'axioma' ? { status: 'axioma', gaps: [] } : { status: 'completa', gaps: [] });
}

/** Resultados que usa la prueba (enunciado y pasos). */
function usesOf(t: Theorem): string[] {
  const s = new Set(t.uses ?? []);
  for (const st of t.proof?.steps ?? []) for (const u of st.uses ?? []) s.add(u);
  return [...s];
}

const chainMemo = new Map<string, string[]>();
/**
 * Resultados no completos (condicionados, condensados o parciales) de los que depende un teorema,
 * siguiendo los `uses` de forma transitiva. Vacío = la cadena hasta los axiomas está probada
 * en el laboratorio, según las dependencias declaradas (si faltan dependencias, es una cota superior).
 */
export function chainGaps(id: string, stack: Set<string> = new Set()): string[] {
  const memo = chainMemo.get(id);
  if (memo) return memo;
  const t = BY_ID.get(id);
  if (!t) return [];
  const out = new Set<string>();
  const st = proofAudit(t).status;
  if (st !== 'completa' && st !== 'axioma') out.add(id);
  stack.add(id);
  for (const u of usesOf(t)) if (!stack.has(u)) for (const g of chainGaps(u, stack)) out.add(g);
  stack.delete(id);
  const r = [...out];
  if (!stack.size) chainMemo.set(id, r);
  return r;
}

export function proofAuditSummary() {
  const counts: Record<ProofStatus, number> = { axioma: 0, completa: 0, condicionada: 0, condensada: 0, parcial: 0 };
  let chainComplete = 0, total = 0;
  for (const t of BY_ID.values()) { total++; counts[proofAudit(t).status]++; if (!chainGaps(t.id).length) chainComplete++; }
  return { total, counts, chainComplete };
}

export const STATUS_LABEL: Record<ProofStatus, string> = {
  axioma: 'axioma (no se demuestra)', completa: 'prueba completa', condicionada: 'prueba condicionada a resultados citados',
  condensada: 'prueba con pasos sin justificar', parcial: 'prueba parcial',
};
