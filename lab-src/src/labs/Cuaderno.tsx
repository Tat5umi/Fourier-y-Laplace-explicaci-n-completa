/**
 * Cuaderno de investigación: pregunta → hipótesis → experimentos (corridas guardadas desde
 * los laboratorios) → observaciones → conclusiones. Todo en IndexedDB, exportable.
 */
import { useEffect, useMemo, useState } from 'react';
import { deleteInvestigation, deleteRun, download, exportAll, importAll, listInvestigations, listRuns, saveInvestigation, toCSV, uid, type Investigation, type Run } from '../storage/notebook';
import { Block, LabHeader, Md } from '../ui/kit';
import { coma } from '../core/formato';

const LAB_NAMES: Record<string, string> = {
  'constructor-fourier': 'Constructor · Fourier', 'constructor-serie': 'Constructor · Serie', 'constructor-laplace': 'Constructor · Laplace',
  'verificacion-cuadratura': 'Verificación · Cuadratura', 'verificacion-series': 'Verificación · Series', 'verificacion-inversion': 'Verificación · Inversión', 'verificacion-fft': 'Verificación · FFT',
  'plano-complejo': 'Plano complejo', 'sistemas-edo': 'Sistemas dinámicos',
};
const fmt = (v: unknown) => typeof v === 'number' ? (Number.isFinite(v) ? coma(Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(3) : Number(v.toPrecision(6))) : '—') : v === null || v === undefined ? '—' : String(v);
const date = (t: number) => new Date(t).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

export default function Cuaderno() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [invs, setInvs] = useState<Investigation[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [cmp, setCmp] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const load = async () => { setRuns(await listRuns()); setInvs(await listInvestigations()); };
  useEffect(() => { load(); const h = () => load(); window.addEventListener('notebook-changed', h); return () => window.removeEventListener('notebook-changed', h); }, []);
  const inv = invs.find((i) => i.id === sel) ?? null;

  const create = async () => {
    const i: Investigation = { id: uid(), title: 'Nueva investigación', question: '', hypothesis: '', method: '', observations: '', conclusions: '', runIds: [], createdAt: Date.now(), updatedAt: Date.now() };
    await saveInvestigation(i); setSel(i.id);
  };
  const update = (p: Partial<Investigation>) => { if (!inv) return; const n = { ...inv, ...p }; setInvs(invs.map((x) => (x.id === n.id ? n : x))); saveInvestigation(n); };
  const compared = runs.filter((r) => cmp.includes(r.id));
  const keys = useMemo(() => [...new Set(compared.flatMap((r) => [...Object.keys(r.params).map((k) => 'p:' + k), ...Object.keys(r.metrics).map((k) => 'm:' + k)]))], [compared]);

  return (
    <div className="lab-page">
      <LabHeader kicker="Cuaderno de investigación" title="Pregunta, hipótesis, experimento, conclusión"
        problem="Un resultado numérico aislado no prueba nada. Una investigación registra qué se preguntó, qué se esperaba, cómo se midió y qué se concluyó, de forma que otra persona pueda repetirla."
        objective="Organizar las corridas guardadas desde los laboratorios en investigaciones, compararlas lado a lado, y exportar todo (JSON reproducible y CSV de datos)." />
      <div className="nb-bar">
        <button className="primary" onClick={create}>Nueva investigación</button>
        <button onClick={async () => download('cuaderno-fourier-laplace.json', await exportAll(), 'application/json')}>Exportar todo (JSON)</button>
        <label className="filebtn">Importar JSON<input type="file" accept="application/json" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const r = await importAll(await f.text()); setMsg(`Importadas ${r.investigations} investigaciones y ${r.runs} corridas.`); } catch (err: any) { setMsg('Error: ' + err.message); } }} /></label>
        <span className="flash">{msg}</span>
        <span className="note">Se guarda sólo en este navegador. Exporta para conservarlo o pasarlo a otro dispositivo.</span>
      </div>
      <div className="nb-grid">
        <aside>
          <Block title="Investigaciones">
            {!invs.length && <p className="note">Aún no hay investigaciones.</p>}
            <ul className="nb-list">{invs.map((i) => <li key={i.id}><button aria-pressed={sel === i.id} className={sel === i.id ? 'on' : ''} onClick={() => setSel(i.id)}><b>{i.title}</b><small>{i.runIds.length} corridas · {date(i.updatedAt)}</small></button></li>)}</ul>
          </Block>
          <Block title={`Corridas guardadas (${runs.length})`}>
            {!runs.length && <Md>{'Usa **Guardar en el cuaderno** en la pestaña *Computacional* de cualquier laboratorio.'}</Md>}
            <ul className="nb-list runs">{runs.map((r) => (
              <li key={r.id}>
                <div className="run">
                  {r.image && <img src={r.image} alt="" />}
                  <div><b>{r.title}</b><small>{LAB_NAMES[r.lab] ?? r.lab} · {date(r.createdAt)}</small>
                    <div className="run-actions">
                      <a href={r.hash}>Reproducir</a>
                      <label><input type="checkbox" checked={cmp.includes(r.id)} onChange={(e) => setCmp(e.target.checked ? [...cmp, r.id] : cmp.filter((x) => x !== r.id))} /> comparar</label>
                      {inv && <button className="link" onClick={() => update({ runIds: inv.runIds.includes(r.id) ? inv.runIds.filter((x) => x !== r.id) : [...inv.runIds, r.id] })}>{inv.runIds.includes(r.id) ? 'Quitar de' : 'Añadir a'} la investigación</button>}
                      {r.data && <button className="link" onClick={() => download(`${r.lab}-${r.id}.csv`, toCSV(r.data!.columns, r.data!.rows), 'text/csv')}>CSV</button>}
                      <button className="link danger" onClick={() => deleteRun(r.id)}>Borrar</button>
                    </div></div>
                </div>
              </li>))}</ul>
          </Block>
        </aside>
        <div className="nb-main">
          {compared.length >= 2 && <Block title={`Comparación de ${compared.length} corridas`}>
            <div className="tablewrap"><table className="metrics"><thead><tr><td></td>{compared.map((r) => <th key={r.id}>{r.title}</th>)}</tr></thead>
              <tbody>
                <tr><th>Laboratorio</th>{compared.map((r) => <td key={r.id}>{LAB_NAMES[r.lab] ?? r.lab}</td>)}</tr>
                <tr><th>Método</th>{compared.map((r) => <td key={r.id}>{r.method}</td>)}</tr>
                {keys.map((k) => <tr key={k}><th>{k.startsWith('p:') ? 'parámetro ' : 'resultado '}{k.slice(2)}</th>{compared.map((r) => <td key={r.id}>{fmt(k.startsWith('p:') ? r.params[k.slice(2)] : r.metrics[k.slice(2)])}</td>)}</tr>)}
              </tbody></table></div>
            <div className="cmp-imgs">{compared.map((r) => r.image && <img key={r.id} src={r.image} alt={r.title} />)}</div>
          </Block>}
          {!inv && compared.length < 2 && <div className="empty">
            <Md>{'**Cómo usarlo.** (1) Crea una investigación y escribe tu pregunta y tu hipótesis. (2) Ve a un laboratorio, prepara el experimento y, en la pestaña *Computacional*, pulsa **Guardar en el cuaderno**. (3) Vuelve aquí, añade las corridas a la investigación y compáralas. (4) Escribe observaciones y conclusiones. (5) Exporta el JSON: con él y los enlaces *Reproducir* cualquiera puede repetir tus experimentos.'}</Md>
            <Md>{'**Ejemplo de investigación.** *Pregunta:* ¿el orden de convergencia en $L^2$ de la serie de Fourier depende sólo del tipo de singularidad de $f$? *Hipótesis:* un salto da $\\|f-S_N\\|_2\\sim N^{-1/2}$ y una esquina $N^{-3/2}$, sin importar dónde estén. *Método:* Constructor → Serie con $\\mathrm{sign}(t-a)$ para varios $a$, y $|t-a|$; guardar cada corrida. *Conclusión:* comparar los órdenes en la tabla.'}</Md>
          </div>}
          {inv && <Block title="Investigación">
            <div className="form">
              <label>Título<input value={inv.title} onChange={(e) => update({ title: e.target.value })} /></label>
              <label>Pregunta matemática<textarea value={inv.question} onChange={(e) => update({ question: e.target.value })} placeholder="¿Qué quiero saber?" /></label>
              <label>Hipótesis<textarea value={inv.hypothesis} onChange={(e) => update({ hypothesis: e.target.value })} placeholder="¿Qué espero observar y por qué?" /></label>
              <label>Método<textarea value={inv.method} onChange={(e) => update({ method: e.target.value })} placeholder="Laboratorios, parámetros, métodos numéricos" /></label>
            </div>
            <h2 className="menor">Resultados ({inv.runIds.length} corridas)</h2>
            <div className="tablewrap"><table className="metrics"><tbody>{inv.runIds.map((id) => { const r = runs.find((x) => x.id === id); if (!r) return null; return (
              <tr key={id}><th><a href={r.hash}>{r.title}</a><br /><small>{LAB_NAMES[r.lab] ?? r.lab}</small></th><td>{Object.entries(r.metrics).map(([k, v]) => <div key={k}><small>{k}:</small> {fmt(v)}</div>)}</td><td>{r.image && <img className="thumb" src={r.image} alt="" />}</td></tr>); })}</tbody></table></div>
            <div className="form">
              <label>Observaciones<textarea value={inv.observations} onChange={(e) => update({ observations: e.target.value })} /></label>
              <label>Conclusiones<textarea value={inv.conclusions} onChange={(e) => update({ conclusions: e.target.value })} placeholder="¿Se confirmó la hipótesis? ¿Qué falta para demostrarlo?" /></label>
            </div>
            <div className="actions">
              <button onClick={() => { const rows = inv.runIds.map((id) => runs.find((x) => x.id === id)).filter(Boolean) as Run[]; const cols = [...new Set(rows.flatMap((r) => Object.keys(r.metrics)))]; download(`${inv.title}.csv`, toCSV(['corrida', 'laboratorio', ...cols], rows.map((r) => [r.title, r.lab, ...cols.map((c) => r.metrics[c] as any)]) as any), 'text/csv'); }}>Exportar resultados (CSV)</button>
              <button className="danger" onClick={() => { if (confirm('¿Borrar esta investigación? Las corridas se conservan.')) { deleteInvestigation(inv.id); setSel(null); } }}>Borrar investigación</button>
            </div>
          </Block>}
        </div>
      </div>
    </div>
  );
}
