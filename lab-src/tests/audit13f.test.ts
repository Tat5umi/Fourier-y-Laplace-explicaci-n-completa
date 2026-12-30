/**
 * Fase XIII-F: clasificación de referencias (demuestra / enuncia / menciona…) y funciones de estudio.
 */
import { describe, expect, it } from 'vitest';
import { UNITS, ITEMS } from '../src/curriculum';
import { refSupport, MANUAL } from '../src/curriculum/refSupport';
import type { Ref } from '../src/curriculum/types';
import { errorLog, exportStudy, fold, getHistory, getMarks, getNotes, importStudy, pushHistory, search, setNote, toggleMark, type KV } from '../src/storage/study';
import { exerciseCredit, type Attempt } from '../src/curriculum/check';

const allRefs = () => {
  const rows: { ctx: string; owner: string; unit: string; prov?: string; r: Ref }[] = [];
  for (const u of UNITS) {
    (u.refs ?? []).forEach((r) => rows.push({ ctx: 'unidad', owner: u.id, unit: u.id, r }));
    u.definitions.forEach((d) => (d.refs ?? []).forEach((r) => rows.push({ ctx: 'def', owner: d.id, unit: u.id, r })));
    u.theorems.forEach((t) => (t.refs ?? []).forEach((r) => rows.push({ ctx: t.cited ? 'citado' : 'thm', owner: t.id, unit: u.id, prov: t.provenance, r })));
    (u.openProblems ?? []).forEach((o) => o.refs.forEach((r) => rows.push({ ctx: 'abierto', owner: o.id, unit: u.id, r })));
  }
  return rows;
};

describe('XIII-F · «demuestra» frente a «menciona»', () => {
  const rows = allRefs();
  it('toda referencia tiene una clasificación de apoyo', () => {
    expect(rows.length).toBe(689);
    for (const x of rows) expect(x.r.support, x.owner).toBeTruthy();
  });
  it('reglas: unidad → contexto, definición → define, «lo enuncia para…» no es «sólo enuncia», «enuncia sin prueba» sí', () => {
    const base: Ref = { book: 'apostol_am', section: 'x', verified: 'texto', covers: 'x', role: 'principal' };
    expect(refSupport(base, 'unidad', 'u')).toBe('contexto');
    expect(refSupport(base, 'definicion', 'd')).toBe('define');
    expect(refSupport({ ...base, difference: 'Apostol lo enuncia para intervalos cualesquiera.' }, 'teorema', 't')).toBe('demuestra');
    expect(refSupport({ ...base, difference: 'Strauss lo enuncia sin prueba.' }, 'teorema', 't')).toBe('enuncia');
    expect(refSupport({ ...base, difference: 'Stein lo plantea como problema guiado.' }, 'teorema', 't')).toBe('ejercicio');
    expect(refSupport({ ...base, role: 'complementaria' }, 'teorema', 't')).toBe('relacionado');
  });
  it('revisión manual de operadores, densidad espectral y wavelets: cada referencia de esas unidades está anotada a mano o es de contexto/definición', () => {
    for (const x of rows.filter((x) => ['operadores', 'psd', 'wavelets'].includes(x.unit))) {
      if (x.ctx === 'unidad' || x.ctx === 'def' || x.ctx === 'citado') continue;
      expect(MANUAL.some((m) => m.owner === x.owner && m.citation === x.r.citation), x.owner + ' ' + x.r.citation).toBe(true);
    }
  });
  it('recuento: resultados no citados con una fuente que los demuestra, y con esa fuente verificada en el texto', () => {
    const thm = UNITS.flatMap((u) => u.theorems.filter((t) => !t.cited));
    const dem = thm.filter((t) => (t.refs ?? []).some((r) => r.support === 'demuestra'));
    const demTexto = thm.filter((t) => (t.refs ?? []).some((r) => r.support === 'demuestra' && r.verified === 'texto'));
    expect(thm.length).toBe(328);   // XIV-C: +5 nuevos y Mercer deja de ser citado
    expect(dem.length).toBe(218);   // XIII-F: 240; XIV-B: 217 (23 pasan a «deriva», «relacionado» o «ejercicio»); XIV-C: +Mercer (artículo de 1909, externa)
    expect(demTexto.length).toBe(193);   // XIII-F: 213
  });
  it('un resultado marcado como «libro» tiene alguna fuente que lo demuestra', () => {
    const bad = UNITS.flatMap((u) => u.theorems).filter((t) => t.provenance === 'libro' && !t.cited && !(t.refs ?? []).some((r) => r.support === 'demuestra'));
    expect(bad.map((t) => t.id)).toEqual([]);
  });
});

const mem = (): KV => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } }; };
const A = (exerciseId: string, correct: boolean, at: number, unitId = 'u'): Attempt => ({ exerciseId, unitId, correct, hints: 0, sawSolution: false, at });

describe('XIII-F · funciones de estudio', () => {
  it('notas: guardar, sobrescribir y borrar con texto vacío', () => {
    const s = mem(); setNote(s, 'a', 'hola', 1); setNote(s, 'a', 'adiós', 2); expect(getNotes(s).a).toEqual({ text: 'adiós', at: 2 });
    setNote(s, 'a', '  '); expect(getNotes(s).a).toBeUndefined();
  });
  it('marcadores: alternan y el último queda primero', () => {
    const s = mem(); expect(toggleMark(s, 'x')).toBe(true); toggleMark(s, 'y'); expect(getMarks(s)).toEqual(['y', 'x']); expect(toggleMark(s, 'x')).toBe(false); expect(getMarks(s)).toEqual(['y']);
  });
  it('historial: funde visitas consecutivas y guarda 50 como máximo', () => {
    const s = mem(); pushHistory(s, 'a', 1); pushHistory(s, 'a', 2); pushHistory(s, 'b', 3); expect(getHistory(s)).toEqual([{ unit: 'b', at: 3 }, { unit: 'a', at: 2 }]);
    pushHistory(s, 'a', 4); expect(getHistory(s)).toEqual([{ unit: 'a', at: 4 }, { unit: 'b', at: 3 }]);
    for (let i = 0; i < 80; i++) pushHistory(s, 'u' + i, 10 + i); expect(getHistory(s).length).toBe(50);
  });
  it('registro de errores: sólo incorrectos sin autoevaluación, recientes primero, y marca los corregidos después', () => {
    const log = errorLog([A('e1', false, 1), A('e1', true, 5), A('e2', false, 3), { ...A('e3', false, 4), self: 0.5 }]);
    expect(log.map((x) => [x.exerciseId, x.fixedLater])).toEqual([['e2', false], ['e1', true]]);
  });
  it('búsqueda: sin tildes ni mayúsculas, todas las palabras, el nombre pesa más; encuentra resultados reales', () => {
    expect(fold('Convergencía DOMINADA')).toBe('convergencia dominada');
    const idx = [...ITEMS.entries()].map(([id, v]) => ({ id, name: (v.item as any).name as string, text: ((v.item as any).statement ?? '') as string }));
    expect(search(idx, 'convergencia dominada')[0].id).toBe('cl-dominada-thm');
    expect(search(idx, 'parseval').some((x) => x.id === 'fl-parseval')).toBe(true);
    expect(search(idx, 'x')).toEqual([]);   // palabras de una letra se ignoran
  });
  it('exportar e importar: ida y vuelta sin duplicar intentos y fusionando notas (gana la más reciente)', () => {
    const s1 = mem(); setNote(s1, 'a', 'vieja', 1); toggleMark(s1, 'm1'); pushHistory(s1, 'u1', 5);
    const att = [A('e1', true, 10), A('e2', false, 11)];
    const dump = JSON.parse(JSON.stringify(exportStudy(s1, att, 99)));
    const s2 = mem(); setNote(s2, 'a', 'nueva', 7); toggleMark(s2, 'm2');
    const extra = importStudy(s2, dump, [att[0]]);
    expect(extra).toEqual([att[1]]);
    expect(getNotes(s2).a.text).toBe('nueva');
    expect(getMarks(s2).sort()).toEqual(['m1', 'm2']);
    const s3 = mem(); pushHistory(s3, 'u1', 2); importStudy(s3, dump, []);
    expect(getHistory(s3)).toEqual([{ unit: 'u1', at: 5 }]);   // una entrada por unidad, la más reciente
    expect(() => importStudy(s2, { version: 2 }, [])).toThrow(/versión 1/);
  });
});

describe('XIII-F · hueco detectado por mutación', () => {
  it('crédito exacto de un ejercicio: 1 sin pistas, 0,85 con una, 0,6 con dos, 0 si vio la solución, 0,5·fracción si es autoevaluación', () => {
    const a = (hints: number, extra: Partial<Attempt> = {}): Attempt => ({ exerciseId: 'e', unitId: 'u', correct: true, hints, sawSolution: false, at: 0, ...extra });
    expect(exerciseCredit([a(0)])).toBe(1);
    expect(exerciseCredit([a(1)])).toBe(0.85);
    expect(exerciseCredit([a(2)])).toBe(0.6);
    expect(exerciseCredit([a(0, { sawSolution: true })])).toBe(0);
    expect(exerciseCredit([a(0, { self: 0.8 })])).toBeCloseTo(0.4, 12);
    expect(exerciseCredit([a(2), a(1)])).toBe(0.85);   // cuenta el mejor intento
  });
});
