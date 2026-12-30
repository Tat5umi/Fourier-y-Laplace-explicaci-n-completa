/**
 * Registro del sistema pedagógico y comprobaciones de integridad (usadas por las pruebas):
 * grafo acíclico, prerrequisitos existentes, referencias cruzadas resueltas, correctores válidos.
 */
import { refSupport } from './refSupport';
import type { Concept, Unit, Theorem, Definition, Exercise } from './types';
import { CONCEPTS, CONCEPT_BY_ID } from './graph';
import { REALES } from './units/reales';
import { SUCESIONES } from './units/sucesiones';
import { SERIES } from './units/series';
import { METRICOS } from './units/metricos';
import { CONTINUIDAD } from './units/continuidad';
import { CONV_UNIFORME } from './units/conv_uniforme';
import { DERIVADA } from './units/derivada';
import { RIEMANN } from './units/riemann';
import { INTERCAMBIO } from './units/intercambio';
import { POTENCIAS } from './units/potencias';
import { COMPACIDAD } from './units/compacidad';
import { COMPLETITUD } from './units/completitud';
import { DENSIDAD } from './units/densidad';
import { MEDIDA } from './units/medida';
import { LEBESGUE } from './units/lebesgue';
import { CONVERGENCIA_LEBESGUE } from './units/convergencia_lebesgue';
import { FUBINI } from './units/fubini';
import { NORMADOS } from './units/normados';
import { LP } from './units/lp';
import { HILBERT } from './units/hilbert';
import { FOURIER_L2 } from './units/fourier_l2';
import { NUCLEOS } from './units/nucleos';
import { TRANSFORMADA_L1 } from './units/transformada_l1';
import { PLANCHEREL } from './units/plancherel';
import { DFT } from './units/dft';
import { DISTRIBUCIONES } from './units/distribuciones';
import { COMPLEJOS } from './units/complejos';
import { HOLOMORFAS } from './units/holomorfas';
import { CAUCHY } from './units/cauchy';
import { LAURENT } from './units/laurent';
import { RESIDUOS } from './units/residuos';
import { ARGUMENTO } from './units/argumento';
import { LAPLACE_DEF } from './units/laplace_def';
import { BROMWICH } from './units/bromwich';
import { LAPLACE_PROP } from './units/laplace_prop';
import { EDO } from './units/edo';
import { LAPLACE_EDO } from './units/laplace_edo';
import { OPERADORES } from './units/operadores';
import { TEOREMAS_AF } from './units/teoremas_af';
import { ESPECTRAL } from './units/espectral';
import { STURM } from './units/sturm';
import { CALOR_ONDAS } from './units/calor_ondas';
import { GREEN } from './units/green';
import { NUMERICO_EDP } from './units/numerico_edp';
import { SOBOLEV } from './units/sobolev';
import { LTI } from './units/lti';
import { MUESTREO } from './units/muestreo';
import { PSD } from './units/psd';
import { REVIEW } from './revisionXIV';
import { HILBERT_T } from './units/hilbert_t';
import { WAVELETS } from './units/wavelets';
import { TRANSFORMADA_Z } from './units/transformada_z';

export const UNITS: Unit[] = [REALES, SUCESIONES, SERIES, METRICOS, CONTINUIDAD, CONV_UNIFORME, DERIVADA, RIEMANN, INTERCAMBIO, POTENCIAS, COMPACIDAD, COMPLETITUD, DENSIDAD, MEDIDA, LEBESGUE, CONVERGENCIA_LEBESGUE, FUBINI, NORMADOS, LP, HILBERT, FOURIER_L2, NUCLEOS, TRANSFORMADA_L1, PLANCHEREL, DFT, DISTRIBUCIONES, COMPLEJOS, HOLOMORFAS, CAUCHY, LAURENT, RESIDUOS, ARGUMENTO, LAPLACE_DEF, BROMWICH, LAPLACE_PROP, EDO, LAPLACE_EDO, OPERADORES, TEOREMAS_AF, ESPECTRAL, STURM, CALOR_ONDAS, GREEN, NUMERICO_EDP, SOBOLEV, LTI, MUESTREO, TRANSFORMADA_Z, PSD, HILBERT_T, WAVELETS];

// XIV-B: revisión pasaje por pasaje de las fuentes que no son Apostol (antes de clasificar el apoyo,
// para que un `support` explícito de la revisión gane a las reglas).
for (const rv of REVIEW) for (const u of UNITS) for (const t of u.theorems) if (t.id === rv.owner) for (const r of t.refs ?? []) if (r.book === rv.book) Object.assign(r, rv.set);
// XIII-F: anota en cada referencia qué hace la fuente con el enunciado (demuestra, enuncia, menciona…).
for (const u of UNITS) {
  for (const r of u.refs ?? []) r.support = refSupport(r, 'unidad', u.id);
  for (const d of u.definitions) for (const r of d.refs ?? []) r.support = refSupport(r, 'definicion', d.id);
  for (const t of u.theorems) for (const r of t.refs ?? []) r.support = refSupport(r, t.cited ? 'citado' : 'teorema', t.id);
  for (const o of u.openProblems ?? []) for (const r of o.refs) r.support = refSupport(r, 'abierto', o.id);
}
export const UNIT_BY_ID = new Map(UNITS.map((u) => [u.id, u]));
export { CONCEPTS, CONCEPT_BY_ID };

/** Todas las definiciones y teoremas de todas las unidades, con la unidad que los contiene. */
export const ITEMS = new Map<string, { unit: Unit; item: Theorem | Definition; type: 'teorema' | 'definicion' }>();
for (const u of UNITS) {
  for (const d of u.definitions) ITEMS.set(d.id, { unit: u, item: d, type: 'definicion' });
  for (const t of u.theorems) ITEMS.set(t.id, { unit: u, item: t, type: 'teorema' });
}

/** Conceptos que dependen directamente de `id`. */
export const dependents = (id: string) => CONCEPTS.filter((c) => c.prereqs.includes(id)).map((c) => c.id);

/** Prerrequisitos transitivos de `id`, en orden topológico (los más básicos primero). */
export function ancestors(id: string): string[] {
  const seen = new Set<string>(), out: string[] = [];
  const visit = (x: string) => { for (const p of CONCEPT_BY_ID.get(x)?.prereqs ?? []) if (!seen.has(p)) { seen.add(p); visit(p); out.push(p); } };
  visit(id); return out;
}

export function integrityProblems(): string[] {
  const p: string[] = [];
  const ids = new Set(CONCEPTS.map((c) => c.id));
  if (ids.size !== CONCEPTS.length) p.push('Hay ids de concepto repetidos.');
  for (const c of CONCEPTS) {
    for (const q of c.prereqs) if (!ids.has(q)) p.push(`${c.id}: prerrequisito inexistente ${q}`);
    if (!c.refs.length) p.push(`${c.id}: sin referencias`);
    for (const r of c.refs) if (r.book === 'externa' && r.verified !== 'externa') p.push(`${c.id}: una fuente externa no puede figurar como verificada`);
    if (c.status === 'completo' && !UNIT_BY_ID.has(c.id)) p.push(`${c.id}: marcado completo sin unidad`);
  }
  // ciclos (DFS con colores)
  const color = new Map<string, number>();
  const dfs = (x: string, path: string[]): void => {
    color.set(x, 1);
    for (const q of CONCEPT_BY_ID.get(x)?.prereqs ?? []) {
      if (color.get(q) === 1) p.push(`ciclo: ${[...path, x, q].join(' → ')}`);
      else if (!color.get(q)) dfs(q, [...path, x]);
    }
    color.set(x, 2);
  };
  for (const c of CONCEPTS) if (!color.get(c.id)) dfs(c.id, []);
  // unidades
  for (const u of UNITS) {
    if (!ids.has(u.concept)) p.push(`${u.id}: concepto inexistente`);
    if (CONCEPT_BY_ID.get(u.concept)?.status !== 'completo') p.push(`${u.id}: el concepto no está marcado completo`);
    const need: [string, unknown[]][] = [['motivación', u.motivation], ['definiciones', u.definitions], ['teoremas', u.theorems], ['ejemplos', u.examples], ['contraejemplos', u.counterexamples], ['experimentos', u.experiments], ['ejercicios', u.exercises], ['referencias', u.refs]];
    for (const [n, arr] of need) if (!arr.length) p.push(`${u.id}: falta ${n}`);
    if (new Set(u.examples.map((e) => e.level)).size < 4) p.push(`${u.id}: los ejemplos deben cubrir al menos 4 niveles de dificultad`);
    const skills = new Set(u.exercises.map((e) => e.skill));
    for (const s of ['comprension', 'definicion', 'calculo', 'demostracion', 'contraejemplo', 'computacional', 'integrador']) if (!skills.has(s as any)) p.push(`${u.id}: falta un ejercicio de ${s}`);
    for (const t of u.theorems) {
      for (const x of t.uses ?? []) if (!ITEMS.has(x)) p.push(`${u.id}/${t.id}: usa ${x}, que no existe`);
      if (t.kind !== 'axioma' && !t.proof && !t.cited) p.push(`${u.id}/${t.id}: teorema sin demostración`);
      if (t.cited && t.proof) p.push(`${u.id}/${t.id}: citado y a la vez con demostración`);
      if (t.cited && (!t.cited.missing.length || !t.cited.route.length || !t.refs?.length)) p.push(`${u.id}/${t.id}: resultado citado sin prerrequisitos, ruta o referencias`);
      if (!t.hypotheses || !t.conclusion) p.push(`${u.id}/${t.id}: faltan hipótesis o conclusión`);
      for (const s of t.proof?.steps ?? []) { if (!s.justification) p.push(`${u.id}/${t.id}: paso sin justificación`); for (const x of s.uses ?? []) if (!ITEMS.has(x)) p.push(`${u.id}/${t.id}: un paso usa ${x}, que no existe`); }
      // Un resultado sólo puede usar resultados de su unidad o de unidades que el mapa declara como prerrequisito (fase XIII-A).
      const anc = new Set(ancestors(u.concept));
      for (const x of new Set([...(t.uses ?? []), ...(t.proof?.steps ?? []).flatMap((s) => s.uses ?? [])])) {
        const w = ITEMS.get(x)?.unit;
        if (w && w.id !== u.id && !anc.has(w.concept)) p.push(`${u.id}/${t.id}: usa ${x} (unidad ${w.id}), que el mapa no declara como prerrequisito`);
      }
      for (const r of t.refs ?? []) if (r.verified === 'texto' && !r.page) p.push(`${u.id}/${t.id}: referencia verificada en el texto sin página`);
    }
    for (const e of u.exercises) p.push(...exerciseProblems(u.id, e));
    for (const r of u.refs) if (r.verified === 'texto' && !r.page) p.push(`${u.id}: referencia verificada en el texto sin página`);
    for (const pr of u.prereqs) if (ids.has(pr.id) && !ancestors(u.concept).includes(pr.id)) p.push(`${u.id}: el prerrequisito ${pr.id} no figura (ni directa ni transitivamente) en el mapa`);
  }
  return p;
}

function exerciseProblems(uid: string, e: Exercise): string[] {
  const p: string[] = [], c = e.check;
  if (!e.solution.length) p.push(`${uid}/${e.id}: sin solución`);
  if (e.hints.length !== 2) p.push(`${uid}/${e.id}: deben ser dos pistas (conceptual y técnica)`);
  if (c.type === 'opcion' && c.options.filter((o) => o.correct).length !== 1) p.push(`${uid}/${e.id}: opción única con ${c.options.filter((o) => o.correct).length} correctas`);
  if (c.type === 'multiple' && !c.options.some((o) => o.correct)) p.push(`${uid}/${e.id}: ninguna opción correcta`);
  if ((c.type === 'opcion' || c.type === 'multiple') && c.options.some((o) => !o.feedback)) p.push(`${uid}/${e.id}: opción sin retroalimentación`);
  if (c.type === 'numero' && !Number.isFinite(c.value)) p.push(`${uid}/${e.id}: valor no finito`);
  if (c.type === 'numero') for (const m of c.misconceptions ?? []) if (Math.abs(m.value - c.value) <= c.tol * Math.max(1, Math.abs(c.value))) p.push(`${uid}/${e.id}: un error típico coincide con la respuesta`);
  if (c.type === 'orden' && c.steps.length < 3) p.push(`${uid}/${e.id}: muy pocos pasos para ordenar`);
  if (c.type === 'autoevaluacion' && c.checklist.length < 2) p.push(`${uid}/${e.id}: lista de control demasiado corta`);
  return p;
}

// ---------------------------------------------------------------- disposición del mapa
export interface LayoutNode { id: string; x: number; y: number; layer: number }
/**
 * Disposición en capas: la capa de un nodo es la longitud del camino más largo desde una raíz
 * (así toda flecha va de una capa menor a una mayor). Dentro de cada capa se ordena por bloque y
 * luego por el baricentro de los prerrequisitos (una pasada), para reducir cruces.
 */
export function layoutGraph(concepts: Concept[] = CONCEPTS): { nodes: LayoutNode[]; layers: number } {
  const by = new Map(concepts.map((c) => [c.id, c])), layer = new Map<string, number>();
  const L = (id: string): number => { if (layer.has(id)) return layer.get(id)!; const c = by.get(id)!; const v = c.prereqs.filter((p) => by.has(p)).reduce((m, p) => Math.max(m, L(p) + 1), 0); layer.set(id, v); return v; };
  concepts.forEach((c) => L(c.id));
  const nLayers = Math.max(...layer.values()) + 1, rows: string[][] = Array.from({ length: nLayers }, () => []);
  concepts.forEach((c) => rows[layer.get(c.id)!].push(c.id));
  const pos = new Map<string, number>(), blockIdx = (id: string) => 'I II III IV V VI VII VIII IX X XI'.split(' ').indexOf(by.get(id)!.block);
  rows.forEach((row, li) => {
    const bary = (id: string) => { const ps = by.get(id)!.prereqs.filter((p) => pos.has(p)); return ps.length ? ps.reduce((s, p) => s + pos.get(p)!, 0) / ps.length : blockIdx(id); };
    row.sort((a, b) => (li === 0 ? blockIdx(a) - blockIdx(b) : bary(a) - bary(b) || blockIdx(a) - blockIdx(b)));
    row.forEach((id, i) => pos.set(id, row.length === 1 ? 0.5 : i / (row.length - 1)));
  });
  return { nodes: concepts.map((c) => ({ id: c.id, layer: layer.get(c.id)!, y: layer.get(c.id)!, x: pos.get(c.id)! })), layers: nLayers };
}

/** Id de unidad a partir del hash `#/u/<id>` (los ids pueden llevar dígitos: fourier_l2, transformada_l1). */
export const unitIdFromHash = (hash: string) => hash.match(/^#\/u\/([a-z0-9_]+)/)?.[1] ?? '';
