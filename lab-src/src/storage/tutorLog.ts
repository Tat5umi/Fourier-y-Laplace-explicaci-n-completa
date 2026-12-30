/** Registro local de las pistas pedidas en el modo guiado (tutor de nivel 0). No sale del navegador. */
import type { HintEvent } from '../curriculum/tutor';
import { kv, type KV } from './study';

const KEY = 'tutor.pistas', MAX = 2000;
export function readHints(s: KV = kv()): HintEvent[] { try { const v = s.getItem(KEY); return v ? (JSON.parse(v) as HintEvent[]) : []; } catch { return []; } }
export function logHint(e: HintEvent, s: KV = kv()) { try { s.setItem(KEY, JSON.stringify([...readHints(s), e].slice(-MAX))); } catch { /* lleno o bloqueado */ } }
