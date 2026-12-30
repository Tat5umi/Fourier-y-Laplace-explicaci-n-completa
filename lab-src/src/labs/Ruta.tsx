/** Mapa de dependencias de toda la ruta: de los números reales a Fourier, Laplace, EDP y señales. */
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CONCEPTS, CONCEPT_BY_ID, UNIT_BY_ID, ancestors, dependents, layoutGraph } from '../curriculum';
import { BLOCKS, type Block } from '../curriculum/types';
import { unitMastery, type Attempt } from '../curriculum/check';
import { allAttempts } from '../storage/progress';
import { Md } from '../ui/kit';
import { MasteryBar, RefList, useProgressTick } from '../learn/LearnKit';

export const BLOCK_COLORS: Record<Block, string> = { I: '#1f4e8c', II: '#2a6fb0', III: '#42719a', IV: '#6a4c93', V: '#8a5fb3', VI: '#b03225', VII: '#875a8a', VIII: '#28704f', IX: '#b03a74', X: '#8f5200', XI: '#5b6b7f' };

export default function Ruta() {
  const tick = useProgressTick();
  const [att, setAtt] = useState<Attempt[]>([]);
  useEffect(() => { allAttempts().then(setAtt); }, [tick]);
  const [sel, setSel] = useState<string | null>(new URLSearchParams(location.hash.split('?')[1] ?? '').get('c'));
  const [view, setView] = useState<'mapa' | 'lista'>('mapa');
  const { nodes, layers } = useMemo(() => layoutGraph(), []);
  const W = 1180, H = layers * 92 + 40, px = (x: number) => 100 + x * (W - 200), py = (l: number) => 34 + l * 92;
  const pos = new Map(nodes.map((n) => [n.id, { x: px(n.x), y: py(n.layer) }]));
  const mastery = (id: string) => { const u = UNIT_BY_ID.get(id); if (!u) return null; return unitMastery(u.exercises.map((e) => ({ id: e.id, skill: e.skill, difficulty: e.difficulty })), att.filter((a) => a.unitId === id)); };
  const hl = sel ? new Set([sel, ...ancestors(sel)]) : null, dn = sel ? new Set(dependents(sel)) : null;
  const c = sel ? CONCEPT_BY_ID.get(sel) : null;
  const blocks = Object.keys(BLOCKS) as Block[];
  const done = CONCEPTS.filter((x) => x.status === 'completo').length;
  return (
    <div className="lab-page ruta">
      <header className="labhead">
        <div className="kicker">Ruta de estudio</div>
        <h1>Mapa de dependencias: de los números reales a las transformadas</h1>
        <p className="sub">{CONCEPTS.length} unidades en 11 bloques; {done} desarrolladas por completo. Cada flecha va de un prerrequisito al tema que lo usa. Elige un tema para ver qué necesita, qué habilita y en qué libros se estudia.</p>
      </header>
      <div className="seg"><button aria-pressed={view === 'mapa'} className={view === 'mapa' ? 'on' : ''} onClick={() => setView('mapa')}>Mapa</button><button aria-pressed={view === 'lista'} className={view === 'lista' ? 'on' : ''} onClick={() => setView('lista')}>Lista por bloques</button><a className="btnlink" href="#/biblioteca">Mapa bibliográfico</a></div>
      <div className="ruta-grid">
        {view === 'mapa' ? <div className="mapwrap">
          <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Mapa de dependencias entre temas" className="depmap">
            <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor" /></marker></defs>
            {CONCEPTS.flatMap((x) => x.prereqs.map((p) => {
              const a = pos.get(p)!, b = pos.get(x.id)!, on = hl && hl.has(p) && hl.has(x.id), down = sel === p && dn?.has(x.id);
              return <path key={p + '>' + x.id} d={`M${a.x},${a.y + 14} C${a.x},${(a.y + b.y) / 2} ${b.x},${(a.y + b.y) / 2} ${b.x},${b.y - 16}`} className={'edge' + (on ? ' on' : '') + (down ? ' down' : '') + (hl && !on && !down ? ' dim' : '')} markerEnd="url(#arr)" />;
            }))}
            {nodes.map((n) => {
              const x = CONCEPT_BY_ID.get(n.id)!, p = pos.get(n.id)!, m = mastery(n.id), dim = hl && !hl.has(n.id) && !dn?.has(n.id);
              const label = x.title.length > 26 ? x.title.slice(0, 25) + '…' : x.title;
              return (
                <g key={n.id} transform={`translate(${p.x},${p.y})`} className={'node' + (x.status === 'completo' ? ' done' : '') + (sel === n.id ? ' sel' : '') + (dim ? ' dim' : '')} onClick={() => setSel(n.id)} tabIndex={0} role="button" aria-pressed={sel === n.id} aria-label={x.title} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(n.id); } }}>
                  <rect x={-88} y={-15} width={176} height={30} rx={x.status === 'completo' ? 15 : 6} style={{ stroke: BLOCK_COLORS[x.block] }} />
                  {m && <rect x={-88} y={11} width={176 * m.score} height={4} rx={2} className={m.mastered ? 'mbar ok' : 'mbar'} />}
                  <text y={4} textAnchor="middle" aria-hidden="true">{label}</text>
                  <text y={-19} textAnchor="middle" className="blk" aria-hidden="true" style={{ '--b': BLOCK_COLORS[x.block] } as CSSProperties}>{x.block}</text>
                </g>);
            })}
          </svg>
          <p className="note">Bordes redondeados: unidad desarrollada (con demostraciones, ejercicios y experimentos). Bordes rectos: planificada, con sus prerrequisitos y referencias. La barra bajo el nombre es tu dominio medido con ejercicios.</p>
        </div> : <div className="blocklist">{blocks.map((b) => (
          <section key={b}><h2><span className="bchip" style={{ background: BLOCK_COLORS[b] }}>{b}</span> {BLOCKS[b]}</h2>
            <ul>{CONCEPTS.filter((x) => x.block === b).map((x) => { const m = mastery(x.id); return <li key={x.id}><button className="link" onClick={() => setSel(x.id)}>{x.title}</button> <span className={'status ' + x.status}>{x.status === 'completo' ? 'desarrollada' : 'planificada'}</span>{m && <MasteryBar compact score={m.score} mastered={m.mastered} reasons={m.reasons} />}</li>; })}</ul>
          </section>))}</div>}
        <aside className="ruta-side">
          {!c ? <div className="empty"><Md>{'Empieza por **Números reales: supremo y completitud**: es la raíz de todo el mapa. Los temas resaltados al elegir uno son sus prerrequisitos (hacia arriba) y los temas que lo usan (hacia abajo).'}</Md><a className="btnlink primary" href="#/u/reales">Empezar la ruta</a></div> : <>
            <div className="kicker" style={{ color: BLOCK_COLORS[c.block] }}>Bloque {c.block} · {BLOCKS[c.block]}</div>
            <h2>{c.title}</h2>
            <Md>{c.summary}</Md>
            {c.status === 'completo' ? <a className="btnlink primary" href={`#/u/${c.id}`}>Estudiar la unidad</a> : <p className="note">Unidad planificada: todavía sin desarrollar. Su lugar en el mapa y su bibliografía ya están fijados.</p>}
            {(() => { const m = mastery(c.id); return m ? <MasteryBar score={m.score} mastered={m.mastered} reasons={m.reasons} /> : null; })()}
            <h3>Necesita</h3>{c.prereqs.length ? <ul>{c.prereqs.map((p) => <li key={p}><button className="link" onClick={() => setSel(p)}>{CONCEPT_BY_ID.get(p)!.title}</button></li>)}</ul> : <p className="note">Es una raíz del mapa.</p>}
            <h3>Ruta completa de prerrequisitos</h3><p className="note">{ancestors(c.id).map((a) => CONCEPT_BY_ID.get(a)!.title).join(' → ') || '—'}</p>
            <h3>Habilita</h3>{dependents(c.id).length ? <ul>{dependents(c.id).map((p) => <li key={p}><button className="link" onClick={() => setSel(p)}>{CONCEPT_BY_ID.get(p)!.title}</button></li>)}</ul> : <p className="note">Ningún tema posterior del mapa.</p>}
            {c.labs?.length ? <><h3>Experimentar en el laboratorio</h3><ul>{c.labs.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul></> : null}
            <h3>Bibliografía</h3><RefList refs={c.refs} />
          </>}
        </aside>
      </div>
    </div>
  );
}
