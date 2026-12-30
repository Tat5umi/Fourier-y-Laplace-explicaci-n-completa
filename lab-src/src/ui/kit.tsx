/**
 * Componentes de interfaz compartidos. No contienen matemática: sólo muestran,
 * piden datos y llaman al motor.
 */
import { isValidElement, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import katex from 'katex';
import { MACROS } from './macros';
import { previewTex } from '../core/expr';
import { saveRun, toCSV, download } from '../storage/notebook';
import { coma, comaTex, dicho } from '../core/formato';

// ---------------------------------------------------------------- tipografía matemática
export function Tex({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useMemo(() => { try { return katex.renderToString(comaTex(tex), { displayMode: display, throwOnError: false, strict: false, macros: { ...MACROS } }); } catch { return tex; } }, [tex, display]);
  return <span className={display ? 'tex-display' : 'tex'} dangerouslySetInnerHTML={{ __html: html }} />;
}
/** Texto con matemáticas entre $…$ (en línea) y $$…$$ (en bloque). */
export function Md({ children, as = 'p' }: { children: string; as?: 'p' | 'div' | 'span' | 'li' }) {
  const html = useMemo(() => {
    const ent = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // `código` se muestra tal cual (sin cursivas ni negritas dentro: las rutas llevan _ y *).
    const esc = (s: string) => s.split(/(`[^`\n]+`)/g).map((q) => q.length > 2 && q.startsWith('`') && q.endsWith('`') ? `<code>${ent(q.slice(1, -1))}</code>`
      : ent(q).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\n]+?)\*(?![*\w])/g, '$1<i>$2</i>').replace(/_(.+?)_/g, '<i>$1</i>')).join('');
    return children.split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g).map((p) => {
      if (p.startsWith('$$')) return katex.renderToString(comaTex(p.slice(2, -2)), { displayMode: true, throwOnError: false, strict: false, macros: { ...MACROS } });
      if (p.startsWith('$')) return katex.renderToString(comaTex(p.slice(1, -1)), { throwOnError: false, strict: false, macros: { ...MACROS } });
      return esc(p);
    }).join('');
  }, [children]);
  const Tag = as as any;
  return <Tag dangerouslySetInnerHTML={{ __html: html }} />;
}

// ---------------------------------------------------------------- estado en la URL (reproducibilidad)
export function useHashState<T extends Record<string, any>>(defaults: T): [T, (p: Partial<T>) => void, () => void] {
  const read = (): T => {
    const q = location.hash.split('?')[1] ?? '';
    const sp = new URLSearchParams(q), out: any = { ...defaults };
    for (const k of Object.keys(defaults)) {
      const v = sp.get(k); if (v === null) continue;
      const d = (defaults as any)[k];
      out[k] = typeof d === 'number' ? Number(v) : typeof d === 'boolean' ? v === '1' : typeof d === 'object' ? JSON.parse(v) : v;
    }
    return out;
  };
  const [state, setState] = useState<T>(read);
  const set = (p: Partial<T>) => setState((s) => {
    const n = { ...s, ...p };
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(n)) sp.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : typeof v === 'object' ? JSON.stringify(v) : String(v));
    history.replaceState(null, '', location.hash.split('?')[0] + '?' + sp.toString());
    return n;
  });
  const reset = () => { history.replaceState(null, '', location.hash.split('?')[0]); setState({ ...defaults }); };
  return [state, set, reset];
}

// ---------------------------------------------------------------- entradas
export function MathInput({ label, value, onChange, variable, hint, id }: { label: string; value: string; onChange: (v: string) => void; variable: string; hint?: string; id: string }) {
  const [txt, setTxt] = useState(value);
  useEffect(() => setTxt(value), [value]);
  const pv = previewTex(txt);
  const commit = () => { if (txt !== value) onChange(txt); };
  return (
    <div className="mathinput">
      <label htmlFor={id}>{label}</label>
      <input id={id} value={txt} spellCheck={false} autoComplete="off" onChange={(e) => setTxt(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} aria-describedby={id + '-pv'} className={pv.error ? 'bad' : ''} />
      <div id={id + '-pv'} className="preview" aria-live="polite">
        {pv.error ? <span className="fail-inline">{pv.error}</span> : <Tex tex={`${variable === 's' ? 'F(s)' : 'f(t)'} = ${pv.tex}`} />}
      </div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

/** Texto de una etiqueta que puede llevar fórmulas: es el nombre del mando para un lector de pantalla. */
export function nombreDe(x: ReactNode): string {
  if (typeof x === 'string' || typeof x === 'number') return String(x);
  if (Array.isArray(x)) return x.map(nombreDe).join('');
  if (!isValidElement<{ tex?: string; children?: ReactNode }>(x)) return '';
  return x.props.tex !== undefined ? dicho(x.props.tex) : nombreDe(x.props.children);
}
const nombreMando = (label: ReactNode) => (typeof label === 'string' ? undefined : nombreDe(label) || undefined);

export function NumField({ label, value, onChange, step = 0.1, min, max, id, unit }: { label: ReactNode; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; id: string; unit?: string }) {
  const [txt, setTxt] = useState(String(value));
  useEffect(() => setTxt(String(value)), [value]);
  const commit = () => { const v = Number(txt); if (Number.isFinite(v) && (min === undefined || v >= min) && (max === undefined || v <= max)) onChange(v); else setTxt(String(value)); };
  return (
    <label className="numfield" htmlFor={id}><span>{label}</span>
      <input id={id} type="number" aria-label={nombreMando(label)} value={txt} step={step} min={min} max={max} onChange={(e) => setTxt(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />
      {unit && <em>{unit}</em>}
    </label>
  );
}

export function Slider({ label, value, onChange, min, max, step, id }: { label: ReactNode; value: number; onChange: (v: number) => void; min: number; max: number; step: number; id: string }) {
  return (
    <label className="slider" htmlFor={id}><span>{label}</span>
      <input id={id} type="range" aria-label={nombreMando(label)} min={min} max={max} step={step} value={value} aria-valuetext={coma(Number(value.toPrecision(4)))} onChange={(e) => onChange(Number(e.target.value))} />
      <output aria-hidden="true">{coma(Number(value.toPrecision(4)))}</output>
    </label>
  );
}

export function Select<T extends string>({ label, value, onChange, options, id }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; id: string }) {
  return (
    <label className="select" htmlFor={id}><span>{label}</span>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    </label>
  );
}

/** Deslizadores automáticos para los parámetros libres de una expresión. */
export function ParamSliders({ names, values, onChange, idp }: { names: string[]; values: Record<string, number>; onChange: (v: Record<string, number>) => void; idp: string }) {
  if (!names.length) return null;
  return (
    <div className="params">
      <div className="params-title">Parámetros detectados en la expresión</div>
      {names.map((n) => <Slider key={n} id={`${idp}-${n}`} label={<Tex tex={n} />} value={values[n] ?? 1} min={-5} max={5} step={0.05} onChange={(v) => onChange({ ...values, [n]: v })} />)}
    </div>
  );
}

// ---------------------------------------------------------------- estructura de un laboratorio
export type Level = 'visual' | 'computacional' | 'teorico';
export function LevelTabs({ level, onChange }: { level: Level; onChange: (l: Level) => void }) {
  const items: [Level, string, string][] = [['visual', 'Visual', 'Observar el fenómeno'], ['computacional', 'Computacional', 'Calcular, medir y contrastar'], ['teorico', 'Teórico', 'Definiciones, hipótesis y demostraciones']];
  // Patrón de pestañas: una sola parada de tabulación y las flechas cambian de nivel.
  const mover = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = items.findIndex(([k]) => k === level), n = items.length;
    const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault(); onChange(items[j][0]);
    (e.currentTarget.children[j] as HTMLElement).focus();
  };
  return (
    <div className="levels" role="tablist" aria-label="Nivel de estudio" onKeyDown={mover}>
      {items.map(([k, t, d]) => (
        <button key={k} role="tab" aria-selected={level === k} tabIndex={level === k ? 0 : -1} className={level === k ? 'on' : ''} onClick={() => onChange(k)}>
          <b>{t}</b><small>{d}</small>
        </button>
      ))}
    </div>
  );
}

export function LabHeader({ kicker, title, problem, objective }: { kicker: string; title: string; problem: string; objective: string }) {
  return (
    <header className="labhead">
      <div className="kicker">{kicker}</div>
      <h1>{title}</h1>
      <div className="po">
        <div><h2>Problema matemático</h2><Md>{problem}</Md></div>
        <div><h2>Objetivo experimental</h2><Md>{objective}</Md></div>
      </div>
    </header>
  );
}

export function Block({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return <section className={'block ' + className}><h2>{title}</h2>{children}</section>;
}

export function Warnings({ items }: { items: string[] }) {
  if (!items.length) return null;
  return <div className="warns" role="status">{items.map((w, i) => <div key={i} className="warn"><b>Atención.</b> <Md as="span">{w}</Md></div>)}</div>;
}
export function Failure({ message }: { message: string }) {
  return <div className="fail" role="alert"><b>No se puede calcular.</b> {message}</div>;
}
export function Busy({ label = 'Calculando en segundo plano…' }: { label?: string }) {
  return <div className="busy" aria-live="polite"><span className="spin" />{label}</div>;
}

export interface MetricRow { label: string; value: number | string | null | undefined; note?: string; kind?: 'exact' | 'approx' | 'error' | 'info' }
export function Metrics({ rows }: { rows: MetricRow[] }) {
  const fmt = (v: MetricRow['value']) => v === null || v === undefined ? '—' : typeof v === 'number' ? (Number.isFinite(v) ? coma(Math.abs(v) !== 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5) ? v.toExponential(3) : Number(v.toPrecision(6))) : String(v)) : v;
  return (
    <table className="metrics">
      <tbody>{rows.map((r, i) => (
        <tr key={i} className={r.kind ?? ''}><th><Md as="span">{r.label}</Md></th><td>{fmt(r.value)}</td><td className="note">{r.note ? <Md as="span">{r.note}</Md> : null}</td></tr>
      ))}</tbody>
    </table>
  );
}

/** Barra de acciones de reproducibilidad. */
export function Actions({ lab, title, method, params, metrics, csv, plotEl, onReset }: {
  lab: string; title: string; method: string; params: Record<string, unknown>; metrics: Record<string, number | string | null>;
  csv?: () => { columns: string[]; rows: number[][] }; plotEl?: () => HTMLElement | null; onReset: () => void;
}) {
  const [msg, setMsg] = useState('');
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2500); };
  const save = async () => {
    const { snapshot } = await import('../viz/Plot');
    const image = await snapshot(plotEl?.() ?? null);
    const d = csv?.();
    await saveRun({ lab, title, method, params, metrics, image, data: d, hash: location.hash });
    flash('Guardado en el cuaderno.');
  };
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="actions">
      <button className="primary" onClick={save}>Guardar en el cuaderno</button>
      {csv && <button onClick={() => { const d = csv(); download(`${lab}.csv`, toCSV(d.columns, d.rows), 'text/csv'); }}>Exportar CSV</button>}
      <button onClick={() => { navigator.clipboard?.writeText(location.href); flash('Enlace copiado: reproduce este experimento exacto.'); }}>Copiar enlace del experimento</button>
      <button onClick={onReset}>Restablecer</button>
      <span className="flash" aria-live="polite">{msg}</span>
    </div>
  );
}

export function Refs({ items }: { items: string[] }) {
  return <ul className="refs">{items.map((r, i) => <li key={i}><Md as="span">{r}</Md></li>)}</ul>;
}

/** Ejecuta un cálculo asíncrono cuando cambian sus dependencias, con estado de carga y error. */
export function useCompute<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | null; error: string | null; busy: boolean } {
  const [st, setSt] = useState<{ data: T | null; error: string | null; busy: boolean }>({ data: null, error: null, busy: true });
  const seq = useRef(0);
  useEffect(() => {
    const my = ++seq.current;
    setSt((s) => ({ ...s, busy: true, error: null }));
    const h = setTimeout(() => {
      fn().then((d) => { if (my === seq.current) setSt({ data: d, error: null, busy: false }); })
        .catch((e) => { if (my === seq.current) setSt({ data: null, error: e.message, busy: false }); });
    }, 120);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return st;
}
