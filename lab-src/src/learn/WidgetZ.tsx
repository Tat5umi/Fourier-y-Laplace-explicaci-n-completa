/** Experimento de la unidad de la transformada Z. Los cálculos están en curriculum/experiments_z.ts. */
import { useMemo, useState } from 'react';
import { Tex } from '../ui/kit';
import { Plot, theme } from '../viz/Plot';
import { coma } from '../core/formato';
import { respuestaZ, respuestaCerrada, gananciaZ, inversaTrapecio, aliasTiempo } from '../curriculum/experiments_z';

const e = (x: number) => (Number.isFinite(x) ? coma(x.toExponential(2)) : '—');
const ANG: [number, string][] = [[Math.PI / 6, 'π/6'], [Math.PI / 4, 'π/4'], [Math.PI / 2, 'π/2'], [(3 * Math.PI) / 4, '3π/4']];

export function PolosZWidget() {
  const [r, setR] = useState(0.9), [th, setTh] = useState(Math.PI / 4), [rho, setRho] = useState(1), [N, setN] = useState(32), t = theme();
  const h = useMemo(() => respuestaZ(r, th, 41), [r, th]);
  const dif = Math.max(...h.map((v, n) => Math.abs(v - respuestaCerrada(r, th, n))));
  const Ws = useMemo(() => Array.from({ length: 361 }, (_, i) => -Math.PI + (i * Math.PI) / 180), []);
  const g = useMemo(() => (r < 1 ? Ws.map((W) => gananciaZ(r, th, W)) : []), [r, th, Ws]);
  const circ = Array.from({ length: 121 }, (_, i) => (i * Math.PI) / 60), dentro = rho > r;
  const filas = [0, 5, 10].map((n) => ({ n, v: inversaTrapecio(r, th, rho, N, n), x: h[n], a: aliasTiempo(r, th, rho, N, n) }));
  return (
    <div className="widget">
      <div className="row3">
        <label className="select">radio r del polo<select value={r} onChange={(x) => setR(+x.target.value)}>{[0.5, 0.8, 0.9, 0.97, 1, 1.05].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">ángulo θ<select value={th} onChange={(x) => setTh(+x.target.value)}>{ANG.map(([v, l]) => <option key={l} value={v}>{l}</option>)}</select></label>
        <label className="select">radio ρ de la inversión<select value={rho} onChange={(x) => setRho(+x.target.value)}>{[0.7, 1, 1.1, 1.3].map((v) => <option key={v} value={v}>{coma(v)}</option>)}</select></label>
        <label className="select">puntos N<select value={N} onChange={(x) => setN(+x.target.value)}>{[16, 32, 64, 128].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
      </div>
      <p className="note"><Tex tex={'H(z)=\\frac{1}{(1-pz^{-1})(1-\\bar pz^{-1})},\\quad p=re^{i\\theta},\\qquad h[n]=r^n\\,\\frac{\\operatorname{sen}((n+1)\\theta)}{\\operatorname{sen}\\theta}'} /></p>
      <div className="row2">
        <Plot ariaLabel={`plano z: polos de radio ${coma(r)}, circunferencia unidad y circunferencia de inversión de radio ${coma(rho)}`} height={270} data={[
          { x: circ.map(Math.cos), y: circ.map(Math.sin), mode: 'lines', name: '|z| = 1', line: { color: t.axis } },
          { x: circ.map((a) => rho * Math.cos(a)), y: circ.map((a) => rho * Math.sin(a)), mode: 'lines', name: '|z| = ρ', line: { color: t.c3, dash: 'dash' } },
          { x: [r * Math.cos(th), r * Math.cos(th)], y: [r * Math.sin(th), -r * Math.sin(th)], mode: 'markers', name: 'polos', marker: { color: t.c1, size: 11, symbol: 'x' } }]}
          layout={{ xaxis: { title: 'Re z', range: [-1.5, 1.5] }, yaxis: { title: 'Im z', range: [-1.5, 1.5], scaleanchor: 'x' } }} />
        <Plot ariaLabel={r < 1 ? 'respuesta al impulso: oscila y se apaga' : r === 1 ? 'respuesta al impulso: oscila sin apagarse' : 'respuesta al impulso: oscila y crece'} height={270} data={[
          { x: h.map((_, n) => n), y: h, mode: 'lines+markers', name: 'h[n]', line: { color: t.c1, width: 1 }, marker: { size: 5 } }]}
          layout={{ xaxis: { title: 'n' } }} />
      </div>
      {r < 1
        ? <Plot ariaLabel="ganancia sobre la circunferencia unidad" height={230} data={[{ x: Ws, y: g, mode: 'lines', name: '|H(e^{iΩ})|', line: { color: t.c1 } }]} layout={{ xaxis: { title: 'Ω (rad por muestra)' } }} />
        : <p className="note">Con r ≥ 1 el sistema causal no es estable: la serie no converge en |z| = 1 y no hay respuesta en frecuencia que dibujar.</p>}
      <div className="tablewrap"><table className="metrics"><thead><tr><th scope="col">n</th><th scope="col">h[n]</th><th scope="col">inversión con N puntos</th><th scope="col">error</th><th scope="col">alias previsto</th></tr></thead>
        <tbody>{filas.map((f) => <tr key={f.n}><th scope="row">{f.n}</th><td>{coma(f.x.toFixed(6))}</td><td>{Math.abs(f.v) < 1e6 ? coma(f.v.toFixed(6)) : e(f.v)}</td><td>{e(f.v - f.x)}</td><td>{e(f.a)}</td></tr>)}</tbody></table></div>
      <p className="note">{dentro ? 'El error coincide con el alias previsto, salvo redondeo.' : 'ρ no es mayor que r: la circunferencia está fuera de la ROC de la señal causal, y la integral no da h[n].'} Recurrencia frente a fórmula cerrada: diferencia máxima {e(dif)}.</p>
    </div>
  );
}
