/**
 * Envoltura de Plotly.js (MIT): gráficas científicas con zoom, lectura de valores al pasar
 * el cursor, ejes logarítmicos, superficies 3D en WebGL y descarga en PNG.
 * Se carga de forma diferida para que la primera pantalla sea rápida.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { describirGrafica } from './descripcion';

let plotlyP: Promise<any> | null = null;
export const loadPlotly = () => (plotlyP ??= import('plotly.js-dist-min').then((m: any) => m.default ?? m));

const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
export function theme() {
  return {
    fg: css('--fg') || '#14213d', muted: css('--muted') || '#5b6580', grid: css('--grid') || '#e8ecf2', line: css('--line') || '#dfe4ec',
    c1: css('--c1'), c2: css('--c2'), c3: css('--c3'), c4: css('--c4'), c5: css('--c5'), axis: css('--axis'), accent: css('--accent'), card: css('--card'),
  };
}

/** Plotly (desde la 3) sólo acepta `title: { text }`; un título escrito como texto se ignora sin avisar. */
export function conTitulos(x: any): any {
  if (!x || typeof x !== 'object' || Array.isArray(x) || ArrayBuffer.isView(x)) return x;
  let out = x;
  for (const k of ['title', 'scene', 'colorbar', 'marker', 'coloraxis', ...Object.keys(x).filter((q) => /^[xyz]axis\d*$/.test(q))]) {
    const v = x[k]; if (v == null) continue;
    const w = k === 'title' ? (typeof v === 'string' ? { text: v } : v) : conTitulos(v);
    if (w !== v) out = { ...out, [k]: w };
  }
  return out;
}

export function baseLayout(sinNormalizar: any = {}) {
  const extra = conTitulos(sinNormalizar);
  const t = theme();
  const ax = { gridcolor: t.grid, zerolinecolor: t.axis, linecolor: t.line, tickfont: { size: 12 }, title: { font: { size: 12 }, standoff: 6 } };
  const eje = (e: any = {}) => ({ ...ax, ...e, title: { ...ax.title, ...(e.title ?? {}) } });
  return {
    paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: '"IBM Plex Sans", system-ui, sans-serif', color: t.fg, size: 12 },
    separators: ',\u202f', // coma decimal en ejes y etiquetas
    margin: { l: 56, r: 14, t: 30, b: 44 },
    legend: { orientation: 'h', y: 1.02, yanchor: 'bottom', x: 0, font: { size: 12 } },
    hoverlabel: { font: { family: '"IBM Plex Sans", system-ui' } },
    ...extra,
    xaxis: eje(extra.xaxis),
    yaxis: eje(extra.yaxis),
  };
}

export function Plot({ data, layout, height = 320, onReady, ariaLabel }: { data: any[]; layout?: any; height?: number; onReady?: (el: HTMLDivElement) => void; ariaLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadPlotly().then((P) => {
      if (!alive || !ref.current) return;
      // al imprimir no hay cambio de tamaño de ventana que avise a Plotly: se le da el ancho de la hoja
      const ancho = document.documentElement.classList.contains('imprimiendo') ? { width: ref.current.clientWidth } : { autosize: true };
      P.react(ref.current, data.map(conTitulos), { ...baseLayout(layout), height, ...ancho }, {
        responsive: true, displaylogo: false, scrollZoom: false,
        toImageButtonOptions: { format: 'png', filename: 'laboratorio-fourier-laplace', scale: 2 },
        modeBarButtonsToRemove: ['select2d', 'lasso2d'],
      }).then(() => onReady?.(ref.current!));
    }).catch((e) => setErr('No se pudo cargar el motor de gráficas: ' + e.message));
    return () => { alive = false; };
  }, [data, layout, height]);
  useEffect(() => () => { if (ref.current) loadPlotly().then((P) => ref.current && P.purge(ref.current)); }, []);
  const descripcion = useMemo(() => describirGrafica(ariaLabel, data, layout), [ariaLabel, data, layout]);
  if (err) return <div className="fail" role="alert">{err}</div>;
  return <div ref={ref} className="plot-box" style={{ minHeight: height }} role="group" aria-roledescription="gráfica" aria-label={descripcion} />;
}

/** PNG de una gráfica ya dibujada (para el cuaderno). */
export async function snapshot(el: HTMLElement | null, w = 900, h = 420): Promise<string | undefined> {
  if (!el) return undefined;
  const P = await loadPlotly();
  try { return await P.toImage(el, { format: 'png', width: w, height: h }); } catch { return undefined; }
}
