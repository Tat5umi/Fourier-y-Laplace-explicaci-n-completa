/**
 * Análisis espectral de señales muestreadas: ventanas y sus métricas, espectro de amplitud,
 * detección de picos con interpolación, STFT, filtro ideal en frecuencia y señales sintéticas
 * con "verdad de terreno" conocida para medir el error de cada estimación.
 *
 * Convenciones. x[n] = x(n/fs), n = 0..N−1. X[k] = Σ x[n] w[n] e^{−2πikn/M} con M ≥ N
 * (relleno con ceros). Frecuencia de la casilla k: k·fs/M. Una sinusoide A·cos(2πf₀t) con
 * f₀ en una casilla da |X[k]| = A·Σw/2, de ahí la corrección de amplitud 2|X|/Σw.
 */
import { fft, nextPow2 } from '../numeric/fft';
import { coma } from '../core/formato';

export type Win = 'rect' | 'hann' | 'hamming' | 'blackman' | 'flattop';
export const WINDOWS: { value: Win; label: string }[] = [
  { value: 'rect', label: 'Rectangular (sin ventana)' }, { value: 'hann', label: 'Hann' }, { value: 'hamming', label: 'Hamming' },
  { value: 'blackman', label: 'Blackman' }, { value: 'flattop', label: 'Flat-top' },
];
const COS: Record<Win, number[]> = {
  rect: [1], hann: [0.5, 0.5], hamming: [0.54, 0.46], blackman: [0.42, 0.5, 0.08],
  // Flat-top de 5 términos (coeficientes normalizados con a0 = 1 en el centro; Harris 1978 / D'Antona)
  flattop: [0.21557895, 0.41663158, 0.277263158, 0.083578947, 0.006947368],
};

/** Ventana periódica ("DFT-par"): w[n] = Σ (−1)^j a_j cos(2πjn/N). Es la adecuada para análisis espectral. */
export function spectralWindow(name: Win, n: number): Float64Array {
  const a = COS[name], w = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < a.length; j++) s += (j % 2 ? -1 : 1) * a[j] * Math.cos((2 * Math.PI * j * i) / n); w[i] = s; }
  return w;
}

export interface WindowMetrics {
  cg: number; enbw: number; bw3: number; nullHalfWidth: number; psl: number; scallop: number;
  response: { bins: number[]; db: number[] };
}
/**
 * Métricas de una ventana medidas con su propia transformada (relleno ×pad), no copiadas de tablas:
 * ganancia coherente, ancho de banda equivalente de ruido (ENBW, en casillas), ancho a −3 dB,
 * semiancho del lóbulo principal (primer nulo), lóbulo lateral máximo (PSL, dB) y pérdida
 * por festoneo (dB, tono a media casilla).
 */
export function windowMetrics(name: Win, n = 512, pad = 64): WindowMetrics {
  const w = spectralWindow(name, n);
  let s1 = 0, s2 = 0; for (const v of w) { s1 += v; s2 += v * v; }
  const M = n * pad, re = new Float64Array(M), im = new Float64Array(M);
  for (let i = 0; i < n; i++) re[i] = w[i];
  fft(re, im);
  const half = M / 2, mag = new Float64Array(half);
  for (let k = 0; k < half; k++) mag[k] = Math.hypot(re[k], im[k]) / s1;
  let k0 = 1; while (k0 < half - 1 && !(mag[k0] <= mag[k0 - 1] && mag[k0] <= mag[k0 + 1])) k0++;
  let psl = 0; for (let k = k0; k < half; k++) psl = Math.max(psl, mag[k]);
  let k3 = 0; while (k3 < half && mag[k3] > Math.SQRT1_2) k3++;
  const x3 = k3 - 1 + (mag[k3 - 1] - Math.SQRT1_2) / (mag[k3 - 1] - mag[k3]);
  const shown = Math.min(half, 12 * pad), bins: number[] = [], db: number[] = [];
  for (let k = 0; k < shown; k += Math.max(1, pad / 16)) { bins.push(k / pad); db.push(20 * Math.log10(Math.max(1e-12, mag[k]))); }
  return { cg: s1 / n, enbw: (n * s2) / (s1 * s1), bw3: (2 * x3) / pad, nullHalfWidth: k0 / pad, psl: 20 * Math.log10(psl), scallop: -20 * Math.log10(mag[pad / 2]), response: { bins, db } };
}

export interface Spectrum { f: Float64Array; amp: Float64Array; M: number; df: number; sumW: number }
/** Espectro de amplitud de un lado, corregido por la ganancia coherente de la ventana. */
export function amplitudeSpectrum(x: ArrayLike<number>, fs: number, win: Win, pad = 1): Spectrum {
  const N = x.length;
  if (N < 8) throw new Error('Se necesitan al menos 8 muestras.');
  const M = Math.min(1 << 23, nextPow2(N) * Math.max(1, pad)), w = spectralWindow(win, N);
  const re = new Float64Array(M), im = new Float64Array(M);
  let sumW = 0;
  for (let i = 0; i < N; i++) { re[i] = x[i] * w[i]; sumW += w[i]; }
  fft(re, im);
  const H = M / 2 + 1, f = new Float64Array(H), amp = new Float64Array(H);
  for (let k = 0; k < H; k++) { f[k] = (k * fs) / M; amp[k] = ((k === 0 || k === M / 2 ? 1 : 2) * Math.hypot(re[k], im[k])) / sumW; }
  return { f, amp, M, df: fs / M, sumW };
}

export interface Peak { f: number; amp: number; db: number; k: number }
/**
 * Picos locales por encima de `floorDb` (relativo al máximo), con interpolación parabólica
 * sobre la magnitud en dB (exacta para un lóbulo gaussiano; error pequeño para Hann/Blackman).
 * `ampInterp = false` usa la amplitud de la casilla máxima (lo correcto con flat-top).
 */
export function findPeaks(sp: Spectrum, maxPeaks = 12, floorDb = -60, fmin = 0, ampInterp = true): Peak[] {
  const { amp, df } = sp, n = amp.length;
  let mx = 0; for (let k = 0; k < n; k++) if (sp.f[k] >= fmin) mx = Math.max(mx, amp[k]);
  if (mx === 0) return [];
  const thr = mx * 10 ** (floorDb / 20), out: Peak[] = [];
  const dB = (k: number) => 20 * Math.log10(Math.max(1e-300, amp[k]));
  for (let k = 1; k < n - 1; k++) {
    if (sp.f[k] < fmin || amp[k] < thr || amp[k] < amp[k - 1] || amp[k] <= amp[k + 1]) continue;
    const a = dB(k - 1), b = dB(k), c = dB(k + 1), den = a - 2 * b + c;
    const p = den !== 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / den)) : 0;
    // con flat-top la cima es plana a ±0,01 dB: interpolar la amplitud empeora la estimación
    const pdb = ampInterp ? b - 0.25 * (a - c) * p : b;
    out.push({ f: (k + p) * df, db: pdb, amp: 10 ** (pdb / 20), k });
  }
  return out.sort((u, v) => v.amp - u.amp).slice(0, maxPeaks).sort((u, v) => u.f - v.f);
}

/** Parseval discreto: Σ|x|² = (1/M) Σ|X|² (sin ventana; con relleno con ceros también vale). */
export function parsevalCheck(x: ArrayLike<number>) {
  const N = x.length, M = nextPow2(N), re = new Float64Array(M), im = new Float64Array(M);
  let et = 0; for (let i = 0; i < N; i++) { re[i] = x[i]; et += x[i] * x[i]; }
  fft(re, im);
  let ef = 0; for (let k = 0; k < M; k++) ef += re[k] * re[k] + im[k] * im[k];
  ef /= M;
  return { et, ef, rel: Math.abs(et - ef) / Math.max(1e-300, et) };
}

export interface STFT { times: number[]; freqs: number[]; db: number[][]; frames: number; bins: number; pooledT: number; pooledF: number; dt: number; dfBin: number }
/**
 * STFT con ventana de W muestras y salto `hop`. Devuelve |S| en dB relativo al máximo global.
 * Para dibujar, las casillas se agrupan tomando el máximo (nunca se promedia ni se suaviza:
 * un pico no puede desaparecer al agrupar). El factor de agrupación se informa.
 */
export function stft(x: ArrayLike<number>, fs: number, W: number, hop: number, win: Win, fmax = fs / 2, maxT = 480, maxF = 400): STFT {
  if (W > x.length) throw new Error(`La ventana (${W} muestras) es más larga que la señal (${x.length}).`);
  if (hop < 1) throw new Error('El salto debe ser al menos 1 muestra.');
  const M = nextPow2(W), w = spectralWindow(win, W), nb = Math.min(M / 2 + 1, Math.floor((fmax / fs) * M) + 1);
  const nFrames = Math.floor((x.length - W) / hop) + 1;
  const pt = Math.max(1, Math.ceil(nFrames / maxT)), pf = Math.max(1, Math.ceil(nb / maxF));
  const re = new Float64Array(M), im = new Float64Array(M);
  const rows: Float64Array[] = [], times: number[] = [];
  let gmax = 0, cur: Float64Array | null = null, cnt = 0;
  for (let fr = 0; fr < nFrames; fr++) {
    re.fill(0); im.fill(0);
    const s = fr * hop; for (let i = 0; i < W; i++) re[i] = x[s + i] * w[i];
    fft(re, im);
    if (!cur) { cur = new Float64Array(Math.ceil(nb / pf)); times.push((s + W / 2) / fs); }
    for (let k = 0; k < nb; k++) { const m = Math.hypot(re[k], im[k]), j = Math.floor(k / pf); if (m > cur[j]) cur[j] = m; if (m > gmax) gmax = m; }
    if (++cnt === pt || fr === nFrames - 1) { rows.push(cur); cur = null; cnt = 0; }
  }
  const freqs: number[] = []; for (let j = 0; j < Math.ceil(nb / pf); j++) freqs.push(((j * pf) * fs) / M);
  // Matriz para heatmap: filas = frecuencias, columnas = tiempos
  const db = freqs.map((_, j) => rows.map((r) => Math.max(-120, 20 * Math.log10(Math.max(1e-300, r[j] / gmax)))));
  return { times, freqs, db, frames: nFrames, bins: nb, pooledT: pt, pooledF: pf, dt: W / fs, dfBin: fs / W };
}

/** Filtro pasa banda ideal (multiplicar por la indicatriz de [f1, f2] en frecuencia). Relleno ×2 para reducir el solapamiento circular. */
export function idealBandpass(x: ArrayLike<number>, fs: number, f1: number, f2: number): Float32Array {
  const N = x.length, M = nextPow2(2 * N), re = new Float64Array(M), im = new Float64Array(M);
  for (let i = 0; i < N; i++) re[i] = x[i];
  fft(re, im);
  for (let k = 0; k < M; k++) { const f = (Math.min(k, M - k) * fs) / M; if (f < f1 || f > f2) { re[k] = 0; im[k] = 0; } }
  fft(re, im, true);
  const y = new Float32Array(N); for (let i = 0; i < N; i++) y[i] = re[i];
  return y;
}

/** Envolvente mín/máx para dibujar una señal larga sin perder picos. */
export function envelope(x: ArrayLike<number>, fs: number, maxPts = 3000) {
  const N = x.length, b = Math.max(1, Math.ceil(N / maxPts)), t: number[] = [], lo: number[] = [], hi: number[] = [];
  for (let s = 0; s < N; s += b) { let mn = Infinity, mx = -Infinity; for (let i = s; i < Math.min(N, s + b); i++) { if (x[i] < mn) mn = x[i]; if (x[i] > mx) mx = x[i]; } t.push(s / fs); lo.push(mn); hi.push(mx); }
  return { t, lo, hi, block: b };
}

// ---------------------------------------------------------------- señales sintéticas
export interface Truth { f: number; amp: number; label: string }
export interface Synthetic { x: Float32Array; fs: number; truth: Truth[]; note: string }
export const PRESETS: { value: string; label: string }[] = [
  { value: 'fuga', label: 'Fuga espectral: tono fuerte y uno débil (−60 dB)' },
  { value: 'cercanos', label: 'Resolución: dos tonos separados 1,2 casillas' },
  { value: 'am', label: 'Modulación de amplitud (bandas laterales)' },
  { value: 'ruido', label: 'Tono enterrado en ruido (SNR −23 dB)' },
  { value: 'alias', label: 'Aliasing: tono por encima de Nyquist' },
  { value: 'chirp', label: 'Chirp lineal 100 → 3000 Hz' },
  { value: 'notas', label: 'Notas y acorde con armónicos' },
  { value: 'golpe', label: 'Tono con un golpe instantáneo' },
];
/** Normal estándar reproducible (LCG + Box–Muller). */
export function gaussianNoise(n: number, seed = 12345): Float64Array {
  let s = seed >>> 0; const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 1) / 4294967297; };
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 2) { const r = Math.sqrt(-2 * Math.log(u())), th = 2 * Math.PI * u(); out[i] = r * Math.cos(th); if (i + 1 < n) out[i + 1] = r * Math.sin(th); }
  return out;
}
export const aliasOf = (f: number, fs: number) => Math.abs(f - fs * Math.round(f / fs));

export function synth(name: string, fs: number, dur: number): Synthetic {
  if (!(fs > 0) || !(dur > 0)) throw new Error('fs y la duración deben ser positivas.');
  const N = Math.round(fs * dur);
  if (N > 4_000_000) throw new Error(`fs × duración = ${N} muestras: el máximo es 4 000 000.`);
  if (N < 64) throw new Error('Se necesitan al menos 64 muestras: aumenta fs o la duración.');
  const x = new Float32Array(N), T = (n: number) => n / fs, tone = (f: number, A: number, ph = 0) => { for (let n = 0; n < N; n++) x[n] += A * Math.cos(2 * Math.PI * f * T(n) + ph); };
  const df = 1 / dur, nyq = fs / 2;
  const need = (f: number) => { if (f >= nyq) throw new Error(`Este experimento usa ${f.toFixed(0)} Hz y fs/2 = ${coma(nyq)} Hz: aumenta fs.`); };
  switch (name) {
    case 'fuga': {
      const f1 = Math.round(0.125 * fs * dur) / dur + 0.5 * df, f2 = f1 + 10 * df; need(f2);
      tone(f1, 1); tone(f2, 1e-3, 1);
      return { x, fs, truth: [{ f: f1, amp: 1, label: 'tono fuerte (a media casilla)' }, { f: f2, amp: 1e-3, label: 'tono débil, −60 dB' }], note: 'El tono fuerte cae a media casilla (peor caso de fuga). Con la ventana rectangular sus lóbulos laterales tapan al débil; con Hann o Blackman aparece.' };
    }
    case 'cercanos': {
      const f1 = Math.round(0.125 * fs * dur) / dur, f2 = f1 + 1.2 * df; need(f2);
      tone(f1, 1); tone(f2, 1, 0.7);
      return { x, fs, truth: [{ f: f1, amp: 1, label: 'tono 1' }, { f: f2, amp: 1, label: 'tono 2 (a 1,2 casillas)' }], note: `Separación ${coma((1.2 * df).toPrecision(3))} Hz = 1,2/T. Sin relleno, las casillas están a 1/T y ninguna ventana muestra dos picos. Con relleno ×8, la rectangular, Hann y Hamming los separan; Blackman y flat-top no, porque su lóbulo principal es más ancho que la separación. El relleno revela lo que la ventana ya resolvía; no puede resolver lo que ella funde.` };
    }
    case 'am': {
      const fc = Math.min(1000, 0.2 * fs), fm = fc / 25; need(fc + fm);
      for (let n = 0; n < N; n++) x[n] = (1 + 0.5 * Math.cos(2 * Math.PI * fm * T(n))) * Math.cos(2 * Math.PI * fc * T(n));
      return { x, fs, truth: [{ f: fc - fm, amp: 0.25, label: 'banda lateral inferior' }, { f: fc, amp: 1, label: 'portadora' }, { f: fc + fm, amp: 0.25, label: 'banda lateral superior' }], note: '(1 + m cos ω_m t) cos ω_c t = cos ω_c t + (m/2)[cos(ω_c − ω_m)t + cos(ω_c + ω_m)t]: una identidad trigonométrica que el espectro hace visible.' };
    }
    case 'ruido': {
      const f0 = Math.min(440, 0.1 * fs), g = gaussianNoise(N);
      tone(f0, 0.1); for (let n = 0; n < N; n++) x[n] += g[n];
      return { x, fs, truth: [{ f: f0, amp: 0.1, label: 'tono (A = 0,1, ruido σ = 1)' }], note: 'Potencia del tono A²/2 = 0,005; del ruido σ² = 1: SNR = −23 dB en el tiempo. La FFT de N puntos concentra el tono en una casilla y reparte el ruido en N/2: ganancia ≈ 10·log10(N/2) dB.' };
    }
    case 'alias': {
      const f0 = 0.85 * fs, fa = aliasOf(f0, fs);
      tone(f0, 1); tone(0.1 * fs, 0.5);
      return { x, fs, truth: [{ f: 0.1 * fs, amp: 0.5, label: 'tono legítimo' }, { f: fa, amp: 1, label: `alias del tono de ${f0.toFixed(0)} Hz` }], note: `Se muestreó cos(2π·${f0.toFixed(0)}·t) con fs = ${coma(fs)}: como ${f0.toFixed(0)} > fs/2, las muestras son idénticas a las de un tono de |f − fs| = ${fa.toFixed(0)} Hz. Después del muestreo no hay forma de distinguirlos.` };
    }
    case 'chirp': {
      const fa = 100, fb = Math.min(3000, 0.45 * fs), k = (fb - fa) / dur;
      for (let n = 0; n < N; n++) { const t = T(n); x[n] = Math.cos(2 * Math.PI * (fa * t + 0.5 * k * t * t)); }
      return { x, fs, truth: [], note: `Frecuencia instantánea f(t) = ${coma(fa)} + ${k.toFixed(0)}·t Hz. El espectro global no dice cuándo suena cada frecuencia; el espectrograma sí.` };
    }
    case 'notas': {
      const fr = [261.63, 329.63, 392.0], seg = dur / 4; need(3 * 392);
      for (let n = 0; n < N; n++) { const t = T(n), s = Math.min(3, Math.floor(t / seg)); const fs_ = s < 3 ? [fr[s]] : fr; let v = 0; for (const f of fs_) for (let h = 1; h <= 3; h++) v += (0.6 / h) * Math.sin(2 * Math.PI * h * f * t); const env = Math.min(1, (t - s * seg) * 50) * Math.exp(-1.5 * (t - s * seg)); x[n] = (v / fs_.length) * env; }
      return { x, fs, truth: [], note: 'Do, Mi, Sol y luego el acorde, cada nota con armónicos 2f y 3f. Las líneas horizontales del espectrograma son los armónicos.' };
    }
    case 'golpe': {
      const f0 = Math.min(440, 0.1 * fs); tone(f0, 0.5);
      const c = Math.floor(N / 2); for (let n = c; n < Math.min(N, c + Math.max(1, Math.round(fs / 4000))); n++) x[n] += 4;
      return { x, fs, truth: [{ f: f0, amp: 0.5, label: 'tono' }], note: 'Un golpe de ~0,25 ms tiene un espectro casi plano: en el espectrograma es una línea vertical. Su nitidez depende de la longitud de la ventana.' };
    }
  }
  throw new Error(`Señal desconocida: ${name}`);
}

/**
 * Empareja cada componente verdadera con el pico detectado más cercano. La tolerancia de cada
 * componente es `tolHz`, pero nunca la mitad de la distancia a su vecina o más: un pico a medio
 * camino entre dos componentes no puede atribuirse a ninguna.
 * Estados: 'ok' (pico propio, amplitud a menos de 3 dB), 'masked' (el pico cercano es mucho más
 * alto o bajo: es un lóbulo lateral de otra cosa), 'merged' (dos componentes producen un solo
 * pico: no están resueltas), 'missing'.
 */
export function matchTruth(truth: Truth[], peaks: Peak[], tolHz: number) {
  const tol = truth.map((tr, i) => Math.min(tolHz, ...truth.filter((_, k) => k !== i).map((o) => 0.5 * Math.abs(o.f - tr.f) * (1 - 1e-9))));
  const pairs: [number, number, number][] = [];
  truth.forEach((tr, i) => peaks.forEach((p, j) => { const d = Math.abs(p.f - tr.f); if (d < tol[i]) pairs.push([d, i, j]); }));
  pairs.sort((a, b) => a[0] - b[0]);
  const ofTruth = new Map<number, number>(), used = new Set<number>();
  for (const [, i, j] of pairs) if (!ofTruth.has(i) && !used.has(j)) { ofTruth.set(i, j); used.add(j); }
  // componentes vecinas (más cerca que tolHz) sin dos picos propios: fundidas si hay un pico entre ellas
  const merged = new Set<number>();
  truth.forEach((ti, i) => truth.forEach((tk, k) => {
    if (k <= i || Math.abs(ti.f - tk.f) >= 2 * tolHz || (ofTruth.has(i) && ofTruth.has(k))) return;
    const lo = Math.min(ti.f, tk.f) - tolHz, hi = Math.max(ti.f, tk.f) + tolHz;
    const big = Math.max(ti.amp, tk.amp);
    if (peaks.some((p) => p.f >= lo && p.f <= hi && Math.abs(20 * Math.log10(p.amp / big)) <= 6)) { merged.add(i); merged.add(k); }
  }));
  const rows = truth.map((tr, i) => {
    const p = ofTruth.has(i) ? peaks[ofTruth.get(i)!] : null;
    const ampErrDb = p ? 20 * Math.log10(p.amp / tr.amp) : null;
    const status: 'ok' | 'masked' | 'missing' | 'merged' = merged.has(i) ? 'merged' : !p ? 'missing' : Math.abs(ampErrDb!) <= 3 ? 'ok' : 'masked';
    return { ...tr, found: status === 'ok', status, fEst: p?.f ?? null, ampEst: p?.amp ?? null, fErr: p ? p.f - tr.f : null, ampErrDb };
  });
  const spurious = peaks.filter((_, i) => !used.has(i));
  return { rows, spurious };
}
