/**
 * Motor de la página «Hoy»: repetición espaciada (FSRS), práctica intercalada y prioridad por el grafo
 * de dependencias. Lógica pura: recibe el estado y la hora, devuelve el plan; el almacenamiento está en
 * src/storage/srs.ts.
 *
 * Evidencia que lo motiva (ver docs/PROPUESTA_ATLAS.md): práctica de recuperación (Adesope et al., 2017),
 * espaciado (algoritmo FSRS, benchmark abierto srs-benchmark), práctica intercalada (Rohrer et al., 2020).
 */
import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { Unit } from './types';
import { TEMPLATES, generate, type ExamItem } from './exam';

export type CardKind = 'hipotesis' | 'paso' | 'contraejemplo';
export interface StudyCard {
  id: string; kind: CardKind; unit: string;
  /** Resultado del currículo al que se refiere (para el grafo); en contraejemplos, la unidad. */
  item: string;
  front: string; question: string; back: string;
  /** Opciones para las tarjetas de calificación automática. */
  options?: string[]; correct?: number;
}

/** Barajado determinista (para que una tarjeta muestre siempre sus opciones en el mismo orden). */
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rngOf(seed: number) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1_000_000) / 1_000_000; }; }
function shuffled<T>(xs: T[], seed: number): T[] { const r = rngOf(seed), a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Tres opciones: la correcta y dos distractores distintos de ella; devuelve también el índice correcto. */
function choice(id: string, right: string, pool: string[]): { options: string[]; correct: number } | null {
  const others = [...new Set(pool.filter((p) => p !== right))];
  if (others.length < 2) return null;
  const opts = shuffled([right, ...shuffled(others, hash(id + '#d')).slice(0, 2)], hash(id));
  return { options: opts, correct: opts.indexOf(right) };
}

/** Tarjetas que se generan de una unidad. */
export function cardsForUnit(u: Unit): StudyCard[] {
  const out: StudyCard[] = [];
  for (const t of u.theorems) {
    if (t.cited) continue;
    if (t.hypotheses.length) {
      const pit = t.proof?.pitfalls?.[0];
      out.push({ id: `hipotesis:${t.id}`, kind: 'hipotesis', unit: u.id, item: t.id, front: `**${t.name}**`, question: 'Enuncia el resultado con todas sus hipótesis. ¿Qué falla si quitas cada una?',
        back: `${t.statement}\n\n**Hipótesis:** ${t.hypotheses.join('; ')}.${pit ? `\n\n**Cuidado:** ${pit}` : ''}` });
    }
    const steps = t.proof?.steps ?? [];
    if (steps.length >= 3) steps.forEach((s, i) => {
      const id = `paso:${t.id}:${i + 1}`;
      const c = choice(id, s.justification, steps.map((x) => x.justification));
      if (c) out.push({ id, kind: 'paso', unit: u.id, item: t.id, front: `**${t.name}**, paso ${i + 1} de ${steps.length}: ${s.claim}`, question: '¿Por qué vale este paso?', back: s.justification, ...c });
    });
  }
  u.counterexamples.forEach((x, i) => {
    const id = `contraejemplo:${u.id}:${i + 1}`;
    const c = choice(id, x.violates, u.counterexamples.map((y) => y.violates));
    if (c) out.push({ id, kind: 'contraejemplo', unit: u.id, item: u.id, front: `**${x.title}.** ${x.statement}`, question: '¿Qué hipótesis viola este contraejemplo?', back: x.analysis.join(' '), ...c });
  });
  return out;
}

// ---------------------------------------------------------------- estado FSRS
export interface SerialCard { due: string; stability: number; difficulty: number; elapsed_days: number; scheduled_days: number; reps: number; lapses: number; learning_steps: number; state: number; last_review?: string }
export interface SrsState { cards: Record<string, SerialCard>; log: { id: string; at: number; rating: number }[]; activeUnits: string[] }
export const emptyState = (): SrsState => ({ cards: {}, log: [], activeUnits: [] });

const F = fsrs(generatorParameters({ enable_fuzz: false, request_retention: 0.9, maximum_interval: 365 }));
const toCard = (c: SerialCard): Card => ({ ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined, state: c.state as State });
const fromCard = (c: Card): SerialCard => ({ due: c.due.toISOString(), stability: c.stability, difficulty: c.difficulty, elapsed_days: c.elapsed_days, scheduled_days: c.scheduled_days, reps: c.reps, lapses: c.lapses, learning_steps: c.learning_steps, state: c.state, last_review: c.last_review ? c.last_review.toISOString() : undefined });

export const RATINGS = { otraVez: Rating.Again, dificil: Rating.Hard, bien: Rating.Good, facil: Rating.Easy } as const;

/** Registra una respuesta y devuelve el estado nuevo (no muta el anterior). */
export function review(st: SrsState, id: string, rating: Grade, now: Date): SrsState {
  const prev = st.cards[id] ? toCard(st.cards[id]) : createEmptyCard(now);
  const next = F.next(prev, now, rating).card;
  return { ...st, cards: { ...st.cards, [id]: fromCard(next) }, log: [...st.log, { id, at: now.getTime(), rating }].slice(-2000) };
}
/** Probabilidad de recordar la tarjeta ahora (FSRS); `null` si nunca se estudió. */
export function recall(st: SrsState, id: string, now: Date): number | null {
  const c = st.cards[id]; if (!c) return null;
  if (c.state === State.New) return null;
  return F.get_retrievability(toCard(c), now, false) as number;
}

// ---------------------------------------------------------------- grafo
/** Para cada resultado, sus dependencias directas (enunciado y pasos). */
export function usesMap(units: Unit[]) {
  const m = new Map<string, string[]>();
  for (const u of units) for (const t of u.theorems) m.set(t.id, [...new Set([...(t.uses ?? []), ...(t.proof?.steps ?? []).flatMap((s) => s.uses ?? [])])]);
  return m;
}
export function ancestors(id: string, uses: Map<string, string[]>): Set<string> {
  const seen = new Set<string>(), st = [...(uses.get(id) ?? [])];
  while (st.length) { const x = st.pop()!; if (seen.has(x)) continue; seen.add(x); st.push(...(uses.get(x) ?? [])); }
  return seen;
}
const DAY = 86_400_000;
/** Resultados débiles: fallados en los últimos 7 días o con probabilidad de recuerdo < 0,7 en alguna tarjeta. */
export function weakItems(st: SrsState, cards: StudyCard[], now: Date): Set<string> {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const weak = new Set<string>();
  for (const e of st.log) if (e.rating === Rating.Again && now.getTime() - e.at <= 7 * DAY) { const c = byId.get(e.id); if (c && c.kind !== 'contraejemplo') weak.add(c.item); }
  for (const c of cards) { if (c.kind === 'contraejemplo') continue; const r = recall(st, c.id, now); if (r !== null && r < 0.7) weak.add(c.item); }
  return weak;
}

// ---------------------------------------------------------------- plan del día
export interface Plan { due: StudyCard[]; prereq: StudyCard[]; nuevos: StudyCard[]; blocked: { item: string; por: string[] }[] }

export function planToday(units: Unit[], st: SrsState, now: Date, opts: { newPerDay?: number; maxReviews?: number; maxPrereq?: number } = {}): Plan {
  const newPerDay = opts.newPerDay ?? 8, maxReviews = opts.maxReviews ?? 40, maxPrereq = opts.maxPrereq ?? 5;
  const active = units.filter((u) => st.activeUnits.includes(u.id));
  const cards = active.flatMap(cardsForUnit);
  const uses = usesMap(units);
  const studiedItems = new Set(cards.filter((c) => st.cards[c.id] && st.cards[c.id].state !== State.New).map((c) => c.item));
  const weak = weakItems(st, cards, now);

  // 1. repasos vencidos, los más atrasados primero
  const due = cards.filter((c) => st.cards[c.id] && new Date(st.cards[c.id].due).getTime() <= now.getTime())
    .sort((a, b) => new Date(st.cards[a.id].due).getTime() - new Date(st.cards[b.id].due).getTime()).slice(0, maxReviews);
  const dueIds = new Set(due.map((c) => c.id));
  // 2. repaso anticipado de prerrequisitos débiles (aunque no hayan vencido)
  //    (sin las repasadas hace menos de una hora: adelantarlas en el acto anularía el espaciado)
  const recent = (id: string) => { const lr = st.cards[id]?.last_review; return !!lr && now.getTime() - new Date(lr).getTime() < 3_600_000; };
  const prereq = cards.filter((c) => weak.has(c.item) && st.cards[c.id] && !dueIds.has(c.id) && !recent(c.id)).slice(0, maxPrereq);
  // 3. nuevas: sólo si ningún antecesor está débil y si los prerrequisitos de las unidades activas ya se introdujeron
  const activeItems = new Set(active.flatMap((u) => u.theorems.map((t) => t.id)));
  // el límite de nuevas es por día: cuentan las tarjetas cuyo primer repaso fue hoy (si no, cada nueva respondida liberaría un cupo)
  const firstSeen = new Map<string, number>();
  for (const e of st.log) if (!firstSeen.has(e.id)) firstSeen.set(e.id, e.at);
  const sameDay = (t: number) => new Date(t).toDateString() === now.toDateString();
  const introducedCount = [...firstSeen.values()].filter(sameDay).length;
  const room = Math.max(0, newPerDay - introducedCount);
  const blocked: Plan['blocked'] = [];
  const nuevos: StudyCard[] = [];
  const introducedToday = new Set<string>();
  for (const c of cards) {
    if (nuevos.length >= room) break;
    if (st.cards[c.id]) continue;
    if (c.kind !== 'contraejemplo') {
      const anc = ancestors(c.item, uses);
      const weakAnc = [...anc].filter((x) => weak.has(x));
      if (weakAnc.length) { if (!blocked.some((b) => b.item === c.item)) blocked.push({ item: c.item, por: weakAnc }); continue; }
      const pending = (uses.get(c.item) ?? []).filter((x) => activeItems.has(x) && !studiedItems.has(x) && !introducedToday.has(x) && x !== c.item);
      if (pending.length) continue;
    }
    nuevos.push(c); introducedToday.add(c.item);
  }
  return { due, prereq, nuevos, blocked };
}

// ---------------------------------------------------------------- práctica intercalada
/** Semilla del día (AAAAMMDD en hora local): el mismo día, los mismos problemas. */
export const daySeed = (now: Date) => now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();

/** `k` problemas de plantillas de las unidades activas, de bloques distintos y sin dos seguidos del mismo bloque. */
export function interleaved(units: Unit[], activeUnits: string[], seed: number, k = 3): ExamItem[] {
  const blockOf = new Map(units.map((u) => [u.id, u.block as string]));
  const pool = TEMPLATES.filter((t) => !t.cross && activeUnits.includes(t.unit));
  const byBlock = new Map<string, typeof pool>();
  for (const t of pool) { const b = blockOf.get(t.unit)!; byBlock.set(b, [...(byBlock.get(b) ?? []), t]); }
  const blocks = shuffled([...byBlock.keys()].sort(), seed);
  const out: ExamItem[] = [];
  for (let round = 0; out.length < k && round < 10; round++) {
    for (const b of blocks) {
      if (out.length >= k) break;
      const ts = shuffled(byBlock.get(b)!, seed + round * 7919 + hash(b));
      const t = ts[round % ts.length];
      if (out.some((q) => q.templateId === t.id)) continue;
      if (out.length && blockOf.get(out[out.length - 1].unit) === b && blocks.length > 1) continue;
      out.push(generate(t.id, seed + out.length));
    }
  }
  return out;
}

/** Calificación automática de una tarjeta de opciones → valoración FSRS. */
export const autoRating = (correct: boolean): Grade => (correct ? Rating.Good : Rating.Again);
