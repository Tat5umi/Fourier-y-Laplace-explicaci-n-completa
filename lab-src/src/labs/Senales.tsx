/**
 * Laboratorio de señales: espectro con ventanas, detección de picos contra una verdad conocida,
 * espectrograma (STFT) sin suavizado, filtro ideal y audio real (archivo o micrófono) procesado
 * en el dispositivo.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { compute } from '../worker/client';
import { Plot, theme } from '../viz/Plot';
import { REF } from '../content/refs';
import { PRESETS, WINDOWS, type Win } from '../transforms/spectral';
import { parseSignalCSV } from '../core/csv';
import { decodeAudioFile, recordMicrophone, play, stop, fingerprint, MAX_SECONDS } from '../ui/audio';
import { Actions, Block, Busy, Failure, LabHeader, LevelTabs, Md, Metrics, NumField, Refs, Select, Tex, Warnings, useCompute, useHashState, type Level } from '../ui/kit';
import { coma, entero } from '../core/formato';

const DEF = { src: 'preset' as 'preset' | 'datos', preset: 'fuga', fs: 8000, dur: 1, win: 'hann' as Win, pad: 4, W: 512, hop: 128, fmax: 0, floorDb: -80, band: false, f1: 900, f2: 1100, zoom: true, level: 'visual' as Level };
interface Data { x: Float32Array; fs: number; name: string; kind: 'csv' | 'audio' | 'micrófono'; fp: string; warnings: string[] }
const HEAT = [[0, '#0e1726'], [0.35, '#1f4e8c'], [0.7, '#2e7d5b'], [0.9, '#f3c26b'], [1, '#fff6d8']];
const fmtHz = (f: number) => (f >= 1000 ? coma((f / 1000).toPrecision(5)) + ' kHz' : coma(f.toPrecision(5)) + ' Hz');

export default function Senales() {
  const [st, set, reset] = useHashState(DEF);
  const [data, setData] = useState<Data | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<{ text: string; name: string } | null>(null);
  const [csvFs, setCsvFs] = useState(1000);
  const [csvCol, setCsvCol] = useState(2);
  const [rec, setRec] = useState<number | null>(null);
  const plotRef = useRef<HTMLElement | null>(null);
  const useData = st.src === 'datos' && data;
  const ready = st.src === 'preset' || !!data;

  // CSV: se vuelve a leer cuando cambian fs o la columna
  useEffect(() => {
    if (!csvText) return;
    try { const p = parseSignalCSV(csvText.text, { fs: csvFs, column: csvCol - 1 }); fingerprint(p.x).then((fp) => setData({ x: p.x, fs: p.fs, name: csvText.name, kind: 'csv', fp, warnings: p.warnings })); setLoadErr(null); }
    catch (e: any) { setLoadErr(e.message); setData(null); }
  }, [csvText, csvFs, csvCol]);

  const q = useCompute(() => ready ? compute('signalJob', {
    preset: st.preset, fs: st.fs, dur: st.dur, samples: useData ? data!.x : undefined, ...(useData ? { fs: data!.fs } : {}),
    win: st.win, pad: st.pad, W: st.W, hop: st.hop, fmax: st.fmax, floorDb: st.floorDb, band: st.band ? [st.f1, st.f2] : null,
  }, 90000) : Promise.reject(new Error('Carga un archivo CSV o de audio, o graba con el micrófono.')),
  [st.src, st.preset, st.fs, st.dur, st.win, st.pad, st.W, st.hop, st.fmax, st.floorDb, st.band, st.f1, st.f2, data]);
  const wq = useCompute(() => st.level === 'computacional' ? compute('windowsJob', {}) : Promise.resolve(null), [st.level]);
  const r: any = q.data, t = theme();
  const samples: ArrayLike<number> | null = useData ? data!.x : r?.samples ?? null;
  // rango de la vista: alrededor de las componentes conocidas (es sólo encuadre; los datos no cambian)
  const zoom = useMemo(() => {
    if (!r || !st.zoom || !r.truth.length) return null;
    const fs_ = r.truth.map((x: any) => x.f), lo = Math.min(...fs_), hi = Math.max(...fs_), m = Math.max(40 * r.resHz, 0.6 * (hi - lo));
    return [Math.max(0, lo - m), hi + m];
  }, [r, st.zoom]);

  const onFile = async (file: File) => {
    setLoadErr(null); set({ src: 'datos' });
    try {
      if (/\.(csv|txt|tsv|dat)$/i.test(file.name)) { setCsvText({ text: await file.text(), name: file.name }); return; }
      setCsvText(null);
      const a = await decodeAudioFile(file);
      setData({ x: a.x, fs: a.fs, name: file.name, kind: 'audio', fp: await fingerprint(a.x), warnings: [...(a.truncated ? [`Se analizan sólo los primeros ${MAX_SECONDS} s.`] : []), ...(a.channels > 1 ? [`Se promediaron ${a.channels} canales a mono.`] : [])] });
    } catch (e: any) { setLoadErr(e.message); setData(null); }
  };
  const onMic = async () => {
    setLoadErr(null); setCsvText(null); set({ src: 'datos' });
    try { const a = await recordMicrophone(4, setRec); setRec(null); setData({ x: a.x, fs: a.fs, name: 'grabación', kind: 'micrófono', fp: await fingerprint(a.x), warnings: [] }); }
    catch (e: any) { setRec(null); setLoadErr(e.name === 'NotAllowedError' ? 'Permiso de micrófono denegado.' : e.message); }
  };
  useEffect(() => () => stop(), []);

  const csvExport = () => ({ columns: ['f_Hz', 'amplitud_dB'], rows: r.spectrum.f.map((f: number, i: number) => [f, r.spectrum.db[i]]) });
  const fsNow = useData ? data!.fs : st.fs;

  return (
    <div className="lab-page">
      <LabHeader kicker="Laboratorio 5 · Señales" title="Espectro, ventanas y espectrograma de señales reales"
        problem="La FFT de una señal muestreada no es su transformada de Fourier: es la de la señal **truncada, enventanada y muestreada**. ¿Qué componentes son reales y cuáles son artefactos (fuga, lóbulos laterales, aliasing)? ¿Qué resolución hay de verdad?"
        objective="Analizar señales sintéticas con componentes conocidas (para medir el error de cada estimación) y señales propias (CSV, archivo de audio o micrófono), comparando ventanas y midiendo resolución, fuga y ganancia de procesamiento." />
      <div className="lab-grid">
        <aside className="controls-panel">
          <Block title="Señal">
            <div className="seg" role="group" aria-label="Origen">
              <button aria-pressed={st.src === 'preset'} className={st.src === 'preset' ? 'on' : ''} onClick={() => set({ src: 'preset' })}>Sintética</button>
              <button aria-pressed={st.src === 'datos'} className={st.src === 'datos' ? 'on' : ''} onClick={() => set({ src: 'datos' })}>Mis datos</button>
            </div>
            {st.src === 'preset' ? <>
              <Select id="pre" label="Experimento" value={st.preset} onChange={(preset) => set({ preset })} options={PRESETS} />
              <div className="row2">
                <NumField id="fs" label="fs (Hz)" value={st.fs} step={1000} min={100} onChange={(fs) => set({ fs })} />
                <NumField id="dur" label="Duración (s)" value={st.dur} step={0.25} min={0.01} onChange={(dur) => set({ dur })} />
              </div>
            </> : <>
              <label className="filebtn">Abrir CSV o audio<input type="file" accept=".csv,.txt,.tsv,.dat,audio/*" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} /></label>{' '}
              <button className="filebtn" onClick={onMic} disabled={rec !== null}>{rec !== null ? `Grabando… ${rec}` : 'Grabar 4 s'}</button>
              {csvText && <div className="row2" style={{ marginTop: 10 }}>
                <NumField id="cfs" label="fs (si no hay columna t)" value={csvFs} min={1} onChange={setCsvFs} />
                <NumField id="ccol" label="Columna de datos" value={csvCol} step={1} min={1} onChange={(v) => setCsvCol(Math.max(1, Math.round(v)))} />
              </div>}
              <div className="hint">CSV: una columna de valores (indica fs) o columnas <code>t, x, …</code> con muestreo uniforme. Audio: WAV, MP3, OGG… hasta {MAX_SECONDS} s. Todo se procesa en tu dispositivo.</div>
              {data && <p className="note">{data.name} · {entero(data.x.length)} muestras · fs = {coma(data.fs)} Hz · huella {data.fp}</p>}
            </>}
          </Block>
          <Block title="Análisis">
            <Select id="win" label="Ventana" value={st.win} onChange={(win) => set({ win })} options={WINDOWS} />
            <div className="row2">
              <Select id="pad" label="Relleno con ceros" value={String(st.pad)} onChange={(v) => set({ pad: Number(v) })} options={[1, 2, 4, 8, 16].map((k) => ({ value: String(k), label: k === 1 ? 'ninguno' : `×${k}` }))} />
              <NumField id="fl" label="Umbral de picos (dB)" value={st.floorDb} step={10} max={-10} onChange={(floorDb) => set({ floorDb })} />
            </div>
            <div className="row2">
              <Select id="W" label="Ventana STFT (muestras)" value={String(st.W)} onChange={(v) => set({ W: Number(v), hop: Number(v) / 4 })} options={[64, 128, 256, 512, 1024, 2048, 4096, 8192].map((k) => ({ value: String(k), label: `${k} (${coma((1000 * k / fsNow).toPrecision(3))} ms)` }))} />
              <NumField id="hop" label="Salto (muestras)" value={st.hop} step={16} min={1} onChange={(hop) => set({ hop: Math.max(1, Math.round(hop)) })} />
            </div>
            <NumField id="fmax" label="Frecuencia máxima mostrada (Hz, 0 = fs/2)" value={st.fmax} step={500} min={0} onChange={(fmax) => set({ fmax })} />
            <label className="chk"><input type="checkbox" checked={st.band} onChange={(e) => set({ band: e.target.checked })} /> filtro pasa banda ideal</label>
            {st.band && <div className="row2"><NumField id="f1" label="f₁ (Hz)" value={st.f1} step={50} min={0} onChange={(f1) => set({ f1 })} /><NumField id="f2" label="f₂ (Hz)" value={st.f2} step={50} min={0} onChange={(f2) => set({ f2 })} /></div>}
          </Block>
        </aside>
        <div className="results-panel">
          <LevelTabs level={st.level} onChange={(level) => set({ level })} />
          {st.level === 'teorico' ? <SignalTheory /> : <>
            {loadErr && <Failure message={loadErr} />}
            {q.error && !loadErr && (ready ? <Failure message={q.error} /> : <div className="note-box">{q.error}</div>)}
            {q.busy && !r && ready && <Busy />}
            {r && <>
              <Warnings items={[...(useData ? data!.warnings : []), ...r.warnings]} />
              {r.note && <div className="note-box"><Md as="span">{r.note}</Md></div>}
              <Block title="Señal en el tiempo">
                <div className="actions">
                  {samples && <button onClick={() => { try { play(samples, r.fs); } catch (e: any) { alert(e.message); } }}>▶ Escuchar</button>}
                  {r.filtered && <button onClick={() => { try { play(r.filtered.samples, r.fs); } catch (e: any) { alert(e.message); } }}>▶ Escuchar filtrada</button>}
                  <button onClick={stop}>■ Detener</button>
                  <span className="note">{entero(r.N)} muestras, {coma(r.dur.toPrecision(4))} s{r.env.block > 1 ? ` · envolvente mín/máx por bloques de ${r.env.block}` : ''}</span>
                </div>
                <Plot ariaLabel="señal" height={220} data={[
                  { x: [...r.env.t, ...[...r.env.t].reverse()], y: [...r.env.hi, ...[...r.env.lo].reverse()], fill: 'toself', fillcolor: t.c1 + '55', line: { color: t.c1, width: 1 }, name: 'x(t)', hoverinfo: 'skip' },
                  ...(r.filtered ? [{ x: [...r.filtered.env.t, ...[...r.filtered.env.t].reverse()], y: [...r.filtered.env.hi, ...[...r.filtered.env.lo].reverse()], fill: 'toself', fillcolor: t.c2 + '66', line: { color: t.c2, width: 1 }, name: `filtrada [${coma(st.f1)}; ${coma(st.f2)}] Hz` }] : []),
                ]} layout={{ xaxis: { title: 't (s)' }, showlegend: !!r.filtered }} />
              </Block>
              <Block title="Espectro de amplitud">
                <Plot ariaLabel="espectro" height={320} onReady={(el) => (plotRef.current = el)} data={[
                  { x: r.spectrum.f, y: r.spectrum.db, name: `|X| (${st.win})`, line: { color: t.c1, width: 1.3 } },
                  { x: r.peaks.map((p: any) => p.f), y: r.peaks.map((p: any) => p.db), mode: 'markers', name: 'picos detectados', marker: { color: t.c2, size: 7, symbol: 'circle-open', line: { width: 2 } } },
                  ...(r.truth.length ? [{ x: r.truth.map((p: any) => p.f), y: r.truth.map((p: any) => 20 * Math.log10(p.amp)), mode: 'markers', name: 'componentes reales', marker: { color: t.c3, size: 11, symbol: 'line-ew', line: { width: 3, color: t.c3 } } }] : []),
                ]} layout={{ xaxis: { title: 'f (Hz)', ...(zoom ? { range: zoom } : {}) }, yaxis: { title: 'amplitud (dB)', range: [st.floorDb - 20, 6] } }} />
                {r.truth.length > 0 && <label className="chk"><input type="checkbox" checked={st.zoom} onChange={(e) => set({ zoom: e.target.checked })} /> acercar a las componentes (doble clic en la gráfica para ver todo)</label>}
                {st.level === 'computacional' && r.info.map((m: string, i: number) => <div key={i} className="note-box"><Md as="span">{m}</Md></div>)}
                {r.match && <table className="metrics"><thead><tr><th>Componente</th><th>Real</th><th>Estimada</th><th>Error</th></tr></thead><tbody>
                  {r.match.rows.map((m: any, i: number) => <tr key={i} className={m.status === 'ok' ? 'exact' : 'error'}><td>{m.label}</td><td>{fmtHz(m.f)}, {coma((20 * Math.log10(m.amp)).toFixed(1))} dB</td>
                    <td>{m.status === 'missing' || (m.status === 'merged' && m.fEst === null) ? 'no detectada' : `${fmtHz(m.fEst)}, ${coma((20 * Math.log10(m.ampEst)).toFixed(2))} dB`}</td>
                    <td>{m.status === 'ok' ? `${coma(m.fErr.toExponential(1))} Hz, ${coma(m.ampErrDb.toFixed(3))} dB` : m.status === 'masked' ? `tapada: el pico más cercano está ${m.ampErrDb.toFixed(0)} dB por encima` : m.status === 'merged' ? 'fundida con otra componente en un solo pico (no resuelta)' : '—'}</td></tr>)}
                </tbody></table>}
                {r.match && r.match.spurious.length > 0 && <p className="note">{r.match.spurious.length} picos sobre el umbral no corresponden a ninguna componente: son lóbulos laterales de la ventana, ruido o alias.</p>}
              </Block>
              <Block title="Espectrograma (STFT)">
                <Plot ariaLabel="espectrograma" height={340} data={[{ type: 'heatmap', x: r.stft.times, y: r.stft.freqs, z: r.stft.db, zmin: st.floorDb, zmax: 0, colorscale: HEAT, colorbar: { title: 'dB', thickness: 10 }, hovertemplate: 't = %{x:.4f} s<br>f = %{y:.1f} Hz<br>%{z:.1f} dB<extra></extra>' }]}
                  layout={{ xaxis: { title: 't (s)' }, yaxis: { title: 'f (Hz)' }, margin: { r: 60 } }} />
                <Md>{`Celda: $\\Delta t=${(r.stft.dt * 1000).toPrecision(3)}$ ms, $\\Delta f=${r.stft.dfBin.toPrecision(3)}$ Hz; $\\Delta t\\cdot\\Delta f = 1$ siempre (casillas), y el ancho efectivo en frecuencia es ENBW·Δf = ${coma((r.window.enbw * r.stft.dfBin).toPrecision(3))} Hz. ${r.stft.pooledT > 1 || r.stft.pooledF > 1 ? `Para dibujar, cada píxel es el **máximo** de ${r.stft.pooledT}×${r.stft.pooledF} casillas (nunca un promedio: un pico no puede desaparecer).` : 'Cada píxel es una casilla de la STFT, sin suavizar.'}`}</Md>
              </Block>
              {st.level === 'computacional' && <>
                <Block title="Mediciones">
                  <Metrics rows={[
                    { label: 'Resolución de frecuencia $1/T = f_s/N$', value: r.resHz, note: 'Hz. La fija la duración, no el relleno' },
                    { label: 'Separación entre casillas $f_s/M$', value: r.binHz, note: `Hz (M = ${r.spectrum.M}, con relleno ×${st.pad})` },
                    { label: `Ancho a −3 dB del lóbulo principal (${st.win})`, value: r.window.bw3 * r.resHz, note: `Hz = ${coma(r.window.bw3.toFixed(3))} casillas` },
                    { label: 'Lóbulo lateral máximo', value: r.window.psl, note: 'dB, medido' },
                    { label: 'Pérdida por festoneo (tono a media casilla)', value: r.window.scallop, note: 'dB, sin interpolar' },
                    { label: 'Ganancia de procesamiento $10\\log_{10}(N/(2\\,\\mathrm{ENBW}))$', value: 10 * Math.log10(r.N / (2 * r.window.enbw)), note: 'dB: cuánto sube un tono sobre el ruido blanco por casilla' },
                    { label: 'Parseval $|\\sum|x|^2-\\frac1M\\sum|X|^2|/\\sum|x|^2$', value: r.parseval.rel, kind: 'error' },
                    { label: 'Tiempo: espectro / STFT', value: `${coma(r.timing.spectrum.toFixed(1))} ms / ${coma(r.timing.stft.toFixed(1))} ms`, kind: 'info', note: `${r.stft.frames} tramas` },
                    ...(r.filtered ? [{ label: 'Energía que conserva el filtro', value: r.filtered.energyRatio, kind: 'info' as const }] : []),
                  ]} />
                  <h3 className="menor">Picos detectados</h3>
                  <div className="tablewrap"><table className="metrics"><thead><tr><th>f (Hz)</th><th>Amplitud</th><th>dB</th></tr></thead><tbody>{r.peaks.map((p: any, i: number) => <tr key={i}><td>{coma(p.f.toFixed(4))}</td><td>{coma(p.amp.toPrecision(5))}</td><td>{coma(p.db.toFixed(2))}</td></tr>)}</tbody></table></div>
                  <Actions lab="senales" title={useData ? `Espectro de ${data!.name}` : `Señal: ${PRESETS.find((p) => p.value === st.preset)?.label}`} method={`FFT ${st.win}, relleno ×${st.pad}; STFT W=${st.W}, salto ${st.hop}`}
                    params={{ ...(useData ? { archivo: data!.name, huella: data!.fp, fs: data!.fs, N: data!.x.length } : { experimento: st.preset, fs: st.fs, duracion: st.dur }), ventana: st.win, relleno: st.pad, W: st.W, salto: st.hop }}
                    metrics={{ resolucion_Hz: r.resHz, psl_dB: r.window.psl, picos: r.peaks.length, ...(r.match ? Object.fromEntries(r.match.rows.map((m: any, i: number) => [`comp${i + 1}_error_Hz`, m.fErr])) : {}) }}
                    csv={csvExport} plotEl={() => plotRef.current} onReset={() => { reset(); setData(null); setCsvText(null); }} />
                  {useData && <p className="note">El enlace del experimento guarda los ajustes, no tus datos. La huella identifica el archivo exacto que analizaste.</p>}
                </Block>
                <WindowTable rows={wq.data as any} busy={wq.busy} />
              </>}
            </>}
          </>}
        </div>
      </div>
    </div>
  );
}

function WindowTable({ rows, busy }: { rows: any[] | null; busy: boolean }) {
  const t = theme(), colors = [t.axis, t.c1, t.c3, t.c4, t.c2];
  if (busy || !rows) return <Busy label="Midiendo las ventanas…" />;
  return (
    <Block title="Las ventanas, medidas">
      <Md>{'Cada número se calcula aquí con la transformada de la ventana (relleno ×64), no se copia de una tabla. Compáralos con Harris (1978).'}</Md>
      <div className="tablewrap"><table className="metrics"><thead><tr><th>Ventana</th><th>Lóbulo lateral (dB)</th><th>Primer nulo (casillas)</th><th>−3 dB (casillas)</th><th>ENBW (casillas)</th><th>Festoneo (dB)</th></tr></thead>
        <tbody>{rows.map((w) => <tr key={w.value}><td>{w.label}</td><td>{coma(w.psl.toFixed(2))}</td><td>±{w.nullHalfWidth}</td><td>{coma(w.bw3.toFixed(3))}</td><td>{coma(w.enbw.toFixed(4))}</td><td>{coma(w.scallop.toFixed(3))}</td></tr>)}</tbody></table></div>
      <Plot ariaLabel="respuesta de las ventanas" height={300} data={rows.map((w, i) => ({ x: w.response.bins, y: w.response.db, name: w.label, line: { color: colors[i], width: 1.4 } }))}
        layout={{ xaxis: { title: 'desplazamiento (casillas)' }, yaxis: { title: 'dB', range: [-120, 3] } }} />
      <Md>{'El compromiso es inevitable: lóbulos laterales más bajos (menos fuga) exigen un lóbulo principal más ancho (menos resolución). Flat-top casi no tiene error de amplitud, pero su cima plana impide localizar la frecuencia.'}</Md>
    </Block>
  );
}

function SignalTheory() {
  return (
    <div className="theory">
      <h2>Lo que calcula la FFT</h2>
      <Md>{'Sea $x(t)$ una señal y $x[n]=x(n/f_s)$, $n=0,\\dots,N-1$, sus muestras multiplicadas por una ventana $w[n]$. La DFT con relleno a $M\\ge N$ puntos es'}</Md>
      <Md>{'$$X[k]=\\sum_{n=0}^{N-1}w[n]\\,x[n]\\,e^{-2\\pi i kn/M}=X_w\\!\\left(\\tfrac{k f_s}{M}\\right),\\qquad X_w(f)=\\sum_n w[n]x[n]e^{-2\\pi i f n/f_s}.$$'}</Md>
      <Md>{'Es decir: **muestras de la transformada en tiempo discreto (DTFT) de la señal enventanada**. Tres cosas separan $X[k]$ de $\\hat x(f)$, y cada una produce un artefacto distinto.'}</Md>
      <h2>1. Muestreo: aliasing</h2>
      <Md>{'**Teorema (Poisson).** Si $\\hat x$ es integrable y decae lo suficiente, la DTFT de las muestras es la periodización $\\;X_d(f)=f_s\\sum_{m\\in\\mathbb Z}\\hat x(f-mf_s)$. Las réplicas se superponen salvo que $\\hat x(f)=0$ para $|f|\\ge f_s/2$.'}</Md>
      <Md>{'**Teorema (Shannon).** Si además $\\hat x(f)=0$ para $|f|\\ge f_s/2$, entonces $x(t)=\\sum_n x[n]\\,\\mathrm{sinc}(f_st-n)$, con $\\mathrm{sinc}\\,u=\\sin(\\pi u)/(\\pi u)$, y las muestras determinan $x$. La hipótesis es **estricta**: $\\sin(\\pi f_s t)$ tiene frecuencia exactamente $f_s/2$ y todas sus muestras son $0$.'}</Md>
      <Md>{'**Consecuencia.** Un tono de frecuencia $f$ produce las mismas muestras que uno de frecuencia $|f-mf_s|$ para todo entero $m$; tras muestrear se ve en $f_a=|f-f_s\\,\\mathrm{round}(f/f_s)|$. Ningún cálculo posterior puede deshacerlo: el filtro antialiasing tiene que actuar **antes** del muestreo.'}</Md>
      <h2>2. Truncamiento y ventana: fuga</h2>
      <Md>{'Multiplicar por $w$ en el tiempo es convolucionar en frecuencia: $X_w=X_d*W$. Un tono puro $A\\cos(2\\pi f_0 t)$ se convierte en $\\tfrac A2[W(f-f_0)+W(f+f_0)]$: la forma de $W$ (lóbulo principal y lóbulos laterales) aparece en el espectro. Con la ventana rectangular, $|W(f)|=|\\sin(\\pi Nf/f_s)/\\sin(\\pi f/f_s)|$, cuyo primer lóbulo lateral está a $-13{,}26$ dB y decae sólo como $1/f$: un tono fuerte **tapa** a uno débil aunque estén lejos.'}</Md>
      <Md>{'**Sin fuga, por excepción.** Si $f_0$ es un múltiplo exacto de $f_s/N$ (el tono hace un número entero de ciclos), la DFT sin relleno muestrea $W$ justo en sus ceros y no hay fuga. Con señales reales esto no ocurre.'}</Md>
      <h2>3. Resolución y relleno con ceros</h2>
      <Md>{'**Proposición.** Rellenar con ceros hasta $M$ puntos no cambia $X_w(f)$: sólo la muestrea más fino. *Prueba:* los términos añadidos son nulos en la suma que define $X_w$. $\\square$'}</Md>
      <Md>{'Por tanto, si dos tonos se separan o se funden lo decide $X_w$, es decir, el ancho del lóbulo principal de $W$: del orden de $f_s/N=1/T$ multiplicado por un factor propio de cada ventana (1 para la rectangular, 1,6 para Blackman, 3,7 para flat-top, a −3 dB). El relleno no cambia $X_w$, pero sí cuántas muestras de $X_w$ vemos: sin relleno las casillas están a $1/T$ y dos picos separados $1{,}2/T$ pueden caer en una sola casilla. El experimento «Resolución» lo mide: sin relleno no se separan con ninguna ventana; con relleno ×8 sí con la rectangular, Hann y Hamming, y nunca con Blackman ni flat-top.'}</Md>
      <h2>Ruido y ganancia de procesamiento</h2>
      <Md>{'Para ruido blanco de varianza $\\sigma^2$, el valor esperado de $|X[k]|^2$ es $\\sigma^2\\sum w^2$, y el de un tono en su casilla es $(A\\sum w/2)^2$. El cociente señal/ruido por casilla mejora respecto del de la señal en el tiempo ($A^2/2\\sigma^2$) en un factor $N/(2\\,\\mathrm{ENBW})$, con $\\mathrm{ENBW}=N\\sum w^2/(\\sum w)^2$. Por eso un tono 23 dB por debajo del ruido aparece nítido en el espectro de 8000 muestras.'}</Md>
      <h2>Tiempo y frecuencia: la STFT</h2>
      <Md>{'$S(t,f)=\\sum_n x[n]\\,w[n-t f_s]\\,e^{-2\\pi i fn/f_s}$ analiza tramos de $W$ muestras. Cada casilla mide $\\Delta t=W/f_s$ por $\\Delta f=f_s/W$, y su producto es $1$ sea cual sea $W$: no se puede afinar una sin engrosar la otra. Es la versión discreta del principio de incertidumbre (ver el laboratorio **Incertidumbre**); Gabor (1946) mostró que la ventana gaussiana minimiza el producto de las dispersiones.'}</Md>
      <h2>Lo que este laboratorio no hace</h2>
      <Md>{'No filtra antes de muestrear (los datos ya llegan muestreados), no remuestrea datos con muestreo no uniforme (los rechaza) y no promedia tramas (método de Welch): cada espectro es una sola realización, con la varianza que eso implica en el ruido.'}</Md>
      <Refs items={[REF.OSG_6, REF.BRI, REF.SS_7, REF.SS_5_3, REF.SS_5_4, REF.HARRIS, REF.SHANNON, REF.GABOR]} />
    </div>
  );
}
