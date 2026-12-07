/**
 * Transformada discreta de Fourier.
 *   X_k = Σ_{n=0}^{N−1} x_n e^{−2πi kn/N},   x_n = (1/N) Σ_k X_k e^{2πi kn/N}
 * - fft: radix-2 iterativa (Cooley–Tukey, inversión de bits + mariposas), O(N log N).
 * - Para N que no es potencia de 2: algoritmo de Bluestein (chirp-z), que reescribe la DFT
 *   como una convolución y la calcula con FFT de tamaño potencia de 2. También O(N log N).
 * - dft: definición directa O(N²), sólo para validar.
 */
export function isPow2(n: number) { return n > 0 && (n & (n - 1)) === 0; }
export function nextPow2(n: number) { let p = 1; while (p < n) p <<= 1; return p; }

function fftPow2(re: Float64Array, im: Float64Array, inverse: boolean) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const a = i + j, b = a + len / 2;
        const vr = re[b] * cr - im[b] * ci, vi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - vr; im[b] = im[a] - vi; re[a] += vr; im[a] += vi;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

function bluestein(re: Float64Array, im: Float64Array, inverse: boolean) {
  const n = re.length, m = nextPow2(2 * n - 1), s = inverse ? 1 : -1;
  const cr = new Float64Array(n), ci = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const a = (s * Math.PI * ((k * k) % (2 * n))) / n; // k² mod 2n evita pérdida de precisión
    cr[k] = Math.cos(a); ci[k] = Math.sin(a);
  }
  const ar = new Float64Array(m), ai = new Float64Array(m), br = new Float64Array(m), bi = new Float64Array(m);
  for (let k = 0; k < n; k++) { ar[k] = re[k] * cr[k] - im[k] * ci[k]; ai[k] = re[k] * ci[k] + im[k] * cr[k]; }
  br[0] = cr[0]; bi[0] = -ci[0];
  for (let k = 1; k < n; k++) { br[k] = br[m - k] = cr[k]; bi[k] = bi[m - k] = -ci[k]; }
  fftPow2(ar, ai, false); fftPow2(br, bi, false);
  for (let k = 0; k < m; k++) { const r = ar[k] * br[k] - ai[k] * bi[k]; ai[k] = ar[k] * bi[k] + ai[k] * br[k]; ar[k] = r; }
  fftPow2(ar, ai, true);
  for (let k = 0; k < n; k++) {
    const xr = ar[k] / m, xi = ai[k] / m;
    re[k] = xr * cr[k] - xi * ci[k]; im[k] = xr * ci[k] + xi * cr[k];
  }
}

/** FFT in situ para cualquier N. Si inverse, aplica la inversa con el factor 1/N. */
export function fft(re: Float64Array, im: Float64Array, inverse = false) {
  const n = re.length;
  if (n <= 1) return;
  if (isPow2(n)) fftPow2(re, im, inverse); else bluestein(re, im, inverse);
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/** DFT directa O(N²) (referencia). */
export function dft(re: ArrayLike<number>, im: ArrayLike<number>, inverse = false) {
  const n = re.length, s = inverse ? 1 : -1;
  const R = new Float64Array(n), I = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    let sr = 0, si = 0;
    for (let j = 0; j < n; j++) {
      const a = (s * 2 * Math.PI * ((k * j) % n)) / n, c = Math.cos(a), d = Math.sin(a);
      sr += re[j] * c - im[j] * d; si += re[j] * d + im[j] * c;
    }
    R[k] = inverse ? sr / n : sr; I[k] = inverse ? si / n : si;
  }
  return { re: R, im: I };
}

export type WindowName = 'rect' | 'hann' | 'hamming' | 'blackman';
export function windowFn(name: WindowName, n: number): Float64Array {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = (2 * Math.PI * i) / (n - 1);
    w[i] = name === 'hann' ? 0.5 - 0.5 * Math.cos(x) : name === 'hamming' ? 0.54 - 0.46 * Math.cos(x)
      : name === 'blackman' ? 0.42 - 0.5 * Math.cos(x) + 0.08 * Math.cos(2 * x) : 1;
  }
  return w;
}
/** Reordena para que la frecuencia cero quede en el centro. */
export function fftshift<T extends ArrayLike<number>>(a: T): number[] {
  const n = a.length, h = Math.floor(n / 2), out: number[] = new Array(n);
  for (let i = 0; i < n; i++) out[i] = a[(i + n - h) % n] as number;
  return out;
}
