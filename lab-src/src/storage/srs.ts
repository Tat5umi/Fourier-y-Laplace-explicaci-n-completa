/** Persistencia del estado de repetición espaciada de la página «Hoy» (en este navegador). */
import { emptyState, type SrsState } from '../curriculum/today';
import { kv, type KV } from './study';

const KEY = 'hoy.srs';
export function loadSrs(s: KV = kv()): SrsState {
  try { const v = s.getItem(KEY); if (!v) return emptyState(); const d = JSON.parse(v); return { ...emptyState(), ...d }; } catch { return emptyState(); }
}
export function saveSrs(st: SrsState, s: KV = kv()) { try { s.setItem(KEY, JSON.stringify(st)); } catch { /* lleno o bloqueado */ } }
