/**
 * Lectura de señales en CSV. Acepta una columna (valores; fs se indica aparte) o varias
 * (la primera es el tiempo y se elige la columna de datos). Separadores: coma, punto y coma,
 * tabulador o espacios; con ';' se admite la coma decimal. Falla de forma explícita, con el
 * número de línea, ante valores no numéricos o un muestreo no uniforme: la DFT supone
 * muestras equiespaciadas y un remuestreo silencioso cambiaría los datos.
 */
import { coma } from './formato';
export interface ParsedSignal { x: Float32Array; fs: number; t0: number; columns: number; header: string[] | null; warnings: string[] }

export function parseSignalCSV(text: string, opts: { fs?: number; column?: number; uniformTol?: number } = {}): ParsedSignal {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (!lines.length) throw new Error('El archivo está vacío.');
  const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : lines[0].includes(',') ? ',' : /\s+/;
  const num = (s: string) => { const v = s.trim().replace(/^"|"$/g, ''); return Number(sep === ';' ? v.replace(',', '.') : v); };
  const split = (l: string) => l.split(sep as any).filter((c) => c !== '');
  let header: string[] | null = null, start = 0;
  const first = split(lines[0]);
  if (first.some((c) => !Number.isFinite(num(c)))) { header = first.map((c) => c.replace(/^"|"$/g, '')); start = 1; }
  const ncol = split(lines[start] ?? '').length;
  if (!ncol) throw new Error('No hay filas de datos.');
  const col = opts.column ?? (ncol === 1 ? 0 : 1);
  if (col < 0 || col >= ncol) throw new Error(`La columna ${col + 1} no existe: el archivo tiene ${ncol}.`);
  const n = lines.length - start, x = new Float32Array(n), t = ncol > 1 ? new Float64Array(n) : null;
  for (let i = 0; i < n; i++) {
    const c = split(lines[start + i]);
    if (c.length !== ncol) throw new Error(`Línea ${start + i + 1}: tiene ${c.length} columnas y se esperaban ${ncol}.`);
    const v = num(c[col]);
    if (!Number.isFinite(v)) throw new Error(`Línea ${start + i + 1}: «${c[col]}» no es un número.`);
    x[i] = v;
    if (t) { const tv = num(c[0]); if (!Number.isFinite(tv)) throw new Error(`Línea ${start + i + 1}: el tiempo «${c[0]}» no es un número.`); t[i] = tv; }
  }
  if (n < 16) throw new Error(`Sólo hay ${n} muestras: se necesitan al menos 16.`);
  const warnings: string[] = [];
  let fs: number, t0 = 0;
  if (t) {
    const d = Array.from({ length: n - 1 }, (_, i) => t[i + 1] - t[i]).sort((a, b) => a - b), dt = d[Math.floor(d.length / 2)];
    if (!(dt > 0)) throw new Error('Los tiempos no son crecientes.');
    const tol = opts.uniformTol ?? 1e-3;
    for (let i = 0; i < n - 1; i++) {
      const di = t[i + 1] - t[i];
      if (Math.abs(di - dt) > tol * dt) throw new Error(`Muestreo no uniforme en la línea ${start + i + 2}: Δt = ${coma(di.toPrecision(4))} frente a la mediana ${coma(dt.toPrecision(4))}. La DFT supone muestras equiespaciadas; remuestrea los datos antes de analizarlos.`);
    }
    fs = 1 / dt; t0 = t[0];
    if (opts.fs && Math.abs(opts.fs - fs) > 1e-6 * fs) warnings.push(`Se ignoró fs = ${coma(opts.fs)}: la columna de tiempo implica fs = ${coma(fs.toPrecision(6))}.`);
  } else {
    if (!opts.fs || !(opts.fs > 0)) throw new Error('El archivo tiene una sola columna: indica la frecuencia de muestreo fs.');
    fs = opts.fs;
  }
  let mean = 0; for (const v of x) mean += v; mean /= n;
  let mx = 0; for (const v of x) mx = Math.max(mx, Math.abs(v));
  if (mx > 0 && Math.abs(mean) > 0.1 * mx) warnings.push(`La señal tiene media ${coma(mean.toPrecision(3))} (componente continua grande): su pico en f = 0 puede tapar el resto. Considera restarla.`);
  return { x, fs, t0, columns: ncol, header, warnings };
}
