/**
 * Trabajos de cálculo que corre el Web Worker. Cada uno recibe parámetros serializables
 * (texto de las funciones, números) y devuelve resultados serializables con sus métricas
 * de error y sus advertencias. Nada de aquí toca la interfaz.
 */
import { compileReal, compileComplex, substituteParams } from '../core/expr';
import type { Cx } from '../core/complex';
import { linspace, normL1, normL2, normInf, convergenceOrder, compare } from '../numeric/norms';
import { integrate, trapezoid, simpson, gaussLegendre, quad } from '../numeric/quad';
import { fft, dft } from '../numeric/fft';
import { dopri5, rk4 } from '../numeric/ode';
import { polyRoots, clusterRoots } from '../numeric/roots';
import { ctftQuad, ctftFFT, dispersions, inverseFromSamples, seriesCoefficients, partialSum, detectJumps, gibbsOvershoot } from '../transforms/fourier';
import { laplaceAt, growthRate, talbot, stehfest, bromwichFourier, inverseByResidues, contourResidue, truncatedLaplace, partialFractions, closedForm } from '../transforms/laplace';
import { laplaceSym, iltSym, rationalCoefficients, texOf } from '../symbolic/symbolic';
import { polyMul, polyAdd, polyTrim, polyToString } from '../numeric/poly';
import { SUITE, symbolicCases, runCase } from '../validation/suite';
import { WINDOWS, windowMetrics, amplitudeSpectrum, findPeaks, matchTruth, parsevalCheck, stft, idealBandpass, envelope, synth, type Win } from '../transforms/spectral';
import { convDirect, convFFT, convCircular, convContinuous, convSampled, convBenchmark, convAt, convBreakpoints } from '../transforms/convolution';
import { uncertainty } from '../transforms/uncertainty';
import { heatSolve, heatExactFactory, heatAmplification, waveSolve, waveExactFactory, waveDispersion, laplaceSolve, laplaceExactFactory, type HeatScheme, type IterMethod } from '../transforms/pde';
import { coma } from '../core/formato';

type P = Record<string, number>;
const now = () => performance.now();
function realFn(src: string, params: P) { const c = compileReal(src, 't'); return (t: number) => c.f(t, params); }

// ------------------------------------------------------------------ Fourier
export function fourierTransformJob(a: { f: string; params: P; t0: number; t1: number; Omega: number; nOmega: number; fftN: number }) {
  const T0 = now(), f = realFn(a.f, a.params), warnings: string[] = [];
  const ts = linspace(a.t0, a.t1, 1201), ft = ts.map(f);
  if (!ft.every(Number.isFinite)) throw new Error('f(t) no es finita en algún punto del intervalo: revisa la expresión o el intervalo.');
  const peak = normInf(ft), edge = Math.max(Math.abs(ft[0]), Math.abs(ft[ft.length - 1]));
  if (peak > 0 && edge > 1e-3 * peak) warnings.push(`f no es despreciable en los extremos (|f| = ${coma(edge.toExponential(2))} frente a un máximo de ${coma(peak.toExponential(2))}): la transformada calculada es la de f truncada a [${coma(a.t0)}; ${coma(a.t1)}], no la de f.`);
  const jumps = detectJumps(f, a.t0, a.t1);
  const omegas = linspace(-a.Omega, a.Omega, a.nOmega);
  const t1 = now();
  const Q = ctftQuad(f, a.t0, a.t1, omegas, jumps);
  const tQuad = now() - t1;
  if (!Q.converged) warnings.push('La cuadratura adaptativa no alcanzó la tolerancia en todas las frecuencias (integrando muy oscilante o con singularidades). El error estimado se muestra abajo.');
  const t2 = now();
  const Fz = ctftFFT(f, a.t0, a.t1, a.fftN);
  const tFFT = now() - t2;
  // comparar FFT con cuadratura dentro de la banda común
  const inBand = Fz.omega.map((w, i) => [w, i]).filter((p) => Math.abs(p[0]) <= a.Omega);
  let fftErr = 0;
  for (const [w, i] of inBand) {
    const k = Math.round(((w + a.Omega) / (2 * a.Omega)) * (a.nOmega - 1));
    if (Math.abs(omegas[k] - w) < 1e-9 * (1 + Math.abs(w))) fftErr = Math.max(fftErr, Math.hypot(Fz.re[i] - Q.re[k], Fz.im[i] - Q.im[k]));
  }
  // en vez de exigir coincidencia exacta de mallas, interpolamos la cuadratura en las ω de la FFT
  if (fftErr === 0 && inBand.length) {
    for (const [w, i] of inBand) {
      const x = ((w + a.Omega) / (2 * a.Omega)) * (a.nOmega - 1), k = Math.min(a.nOmega - 2, Math.floor(x)), u = x - k;
      const qr = Q.re[k] * (1 - u) + Q.re[k + 1] * u, qi = Q.im[k] * (1 - u) + Q.im[k + 1] * u;
      fftErr = Math.max(fftErr, Math.hypot(Fz.re[i] - qr, Fz.im[i] - qi));
    }
  }
  const disp = dispersions(ts, ft, omegas, Q.re, Q.im);
  const edgeF = Math.max(Math.hypot(Q.re[0], Q.im[0]), Math.hypot(Q.re[a.nOmega - 1], Q.im[a.nOmega - 1]));
  const peakF = Math.max(...Q.re.map((r, i) => Math.hypot(r, Q.im[i])));
  if (edgeF > 1e-3 * peakF) warnings.push(`|F(ω)| no es despreciable en ±Ω = ±${coma(a.Omega)} (${coma((edgeF / peakF).toExponential(1))} del máximo): Plancherel, σ_ω y la reconstrucción usan F truncada. Aumenta Ω.`);
  // reconstrucción con la inversa (trapecio sobre la malla de ω)
  const tr = linspace(a.t0, a.t1, 241), fr = tr.map((t) => inverseFromSamples(omegas, Q.re, Q.im, t)), fx = tr.map(f);
  const away = tr.map((t) => jumps.every((j) => Math.abs(t - j) > 0.05 * (a.t1 - a.t0)));
  const recon = compare(fr.filter((_, i) => away[i]), fx.filter((_, i) => away[i]), tr[1] - tr[0]);
  return {
    ts, ft, omegas, Fre: Q.re, Fim: Q.im, quadError: Q.error, quadEvals: Q.evals, quadConverged: Q.converged,
    fft: Fz, fftErr, jumps, dispersions: disp, recon: { ts: tr, fr, err: recon },
    warnings, timings: { total: now() - T0, quad: tQuad, fft: tFFT },
  };
}

export function fourierSeriesJob(a: { f: string; params: P; L: number; N: number; Ns: number[] }) {
  const T0 = now(), f = realFn(a.f, a.params), L = a.L, warnings: string[] = [];
  const jumps = detectJumps(f, -L, L);
  const Nmax = Math.max(a.N, ...a.Ns);
  const c = seriesCoefficients(f, L, Nmax, jumps);
  if (!c.converged) warnings.push('Algunas integrales de coeficientes no alcanzaron la tolerancia: f podría no ser integrable o tener singularidades.');
  const xs = linspace(-L, L, 1601), h = xs[1] - xs[0], fx = xs.map(f);
  if (!fx.every(Number.isFinite)) warnings.push('f no es finita en algún punto de la malla: las normas L∞ no tienen sentido; mira L² y L¹.');
  const SN = xs.map((t) => partialSum(c, t, a.N)), FN = xs.map((t) => partialSum(c, t, a.N, true));
  const mags = c.cRe.map((r, n) => Math.hypot(r, c.cIm[n]));
  const nsFit = mags.map((_, n) => n).filter((n) => n >= 3 && mags[n] > 1e-13);
  const decay = convergenceOrder(nsFit, nsFit.map((n) => mags[n]));
  const away = xs.map((t) => jumps.every((j) => Math.abs(t - j) > 0.08 * L) && Math.abs(Math.abs(t) - L) > 0.08 * L);
  const finite = fx.map(Number.isFinite);
  const rows = a.Ns.map((N) => {
    const eS = xs.map((t, i) => (finite[i] ? partialSum(c, t, N) - fx[i] : 0));
    const eF = xs.map((t, i) => (finite[i] ? partialSum(c, t, N, true) - fx[i] : 0));
    return { N, L1S: normL1(eS, h), L2S: normL2(eS, h), LinfS: normInf(eS), LinfAwayS: normInf(eS.filter((_, i) => away[i])), L2F: normL2(eF, h), LinfF: normInf(eF) };
  });
  const orders = {
    L2S: convergenceOrder(rows.map((r) => r.N), rows.map((r) => r.L2S)).p,
    LinfS: convergenceOrder(rows.map((r) => r.N), rows.map((r) => r.LinfS)).p,
    LinfAwayS: convergenceOrder(rows.map((r) => r.N), rows.map((r) => r.LinfAwayS)).p,
    L2F: convergenceOrder(rows.map((r) => r.N), rows.map((r) => r.L2F)).p,
  };
  const energy = quad((t) => f(t) ** 2, -L, L).value / (2 * L);
  const parseval: number[] = []; let acc = c.cRe[0] ** 2; parseval.push(acc);
  for (let n = 1; n <= Nmax; n++) { acc += 2 * (c.cRe[n] ** 2 + c.cIm[n] ** 2); parseval.push(acc); }
  const gibbs = jumps.map((x0) => ({ x0, overshoot: gibbsOvershoot(f, c, x0, a.N) }));
  // salto en la frontera periódica
  const fl = f(-L + 1e-9), fr = f(L - 1e-9);
  if (Math.abs(fl - fr) > 1e-6 * Math.max(1, normInf(fx))) warnings.push(`f(−L) ≠ f(L): la extensión periódica tiene un salto en ±L (de ${coma(fr.toPrecision(4))} a ${coma(fl.toPrecision(4))}). Ahí la serie converge al promedio y aparece Gibbs aunque f sea continua en (−L, L).`);
  return { xs, fx, SN, FN, cRe: c.cRe, cIm: c.cIm, mags, decay, rows, orders, energy, parseval, jumps, gibbs, coefError: c.error, warnings, ms: now() - T0 };
}

// ------------------------------------------------------------------ Laplace
export function laplaceJob(a: { f: string; params: P; sMax: number; tMax: number; checkInverse: boolean }) {
  const T0 = now(), f = realFn(a.f, a.params), warnings: string[] = [];
  const g = growthRate(f, 40);
  const sym = laplaceSym(substituteParams(a.f, a.params));
  if (g.superExp) warnings.push('f crece más rápido que cualquier exponencial (no es de orden exponencial). La integral de Laplace diverge para todo s: no existe la transformada. Abajo se ve cómo las integrales truncadas no se estabilizan.');
  const sigmaC = Number.isFinite(g.sigma) ? g.sigma : 0;
  const sMin = Math.max(sigmaC, -5) + 0.15;
  const ss = g.superExp ? [] : linspace(sMin, Math.max(sMin + 1, a.sMax), 40);
  let Fsym: ((s: Cx) => Cx) | null = null;
  if (sym.ok) { try { Fsym = compileComplex(sym.text!, 's').f as any; } catch { Fsym = null; } }
  const num = ss.map((s) => laplaceAt(f, [s, 0], detectJumps(f, 0, a.tMax)));
  const Fnum = num.map((p) => p.F[0]), numErr = num.map((p) => p.error), conv = num.every((p) => p.converged);
  if (!conv && !g.superExp) warnings.push('Algunas integrales no convergieron con la tolerancia pedida: puede que s esté demasiado cerca de la abscisa de convergencia.');
  const FsymVals = Fsym ? ss.map((s) => Fsym!([s, 0])[0]) : null;
  const symVsNum = FsymVals ? Math.max(...FsymVals.map((v, i) => Math.abs(v - Fnum[i]) / Math.max(1, Math.abs(v)))) : null;
  // integrales truncadas: debajo y encima de la abscisa
  const Ts = linspace(1, a.tMax * 2, 40);
  const below = truncatedLaplace(f, sigmaC - 0.5, Ts), above = g.superExp ? truncatedLaplace(f, sigmaC + 3, Ts) : truncatedLaplace(f, sigmaC + 0.5, Ts);
  // ida y vuelta: Talbot sobre F simbólica (o numérica si no hay simbólica)
  let roundTrip: any = null;
  if (a.checkInverse && !g.superExp) {
    const tt = linspace(a.tMax / 40, a.tMax, 40), fx = tt.map(f);
    const rat = sym.ok ? rationalCoefficients(sym.text!) : null;
    if (rat && Fsym) {
      const poles = clusterRoots(polyRoots(rat.den.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult }));
      const fi = tt.map((t) => inverseByResidues(Fsym!, poles, t));
      roundTrip = { ts: tt, finv: fi, f: fx, maxErr: normInf(fi.map((v, i) => v - fx[i])), source: 'F simbólica racional, invertida por residuos', method: 'Residuos' };
    } else {
      const Fuse: (s: Cx) => Cx = Fsym ?? ((s: Cx) => laplaceAt(f, s).F);
      const M = Fsym ? 32 : 16;
      const fi = tt.map((t) => talbot(Fuse, t, M));
      roundTrip = { ts: tt, finv: fi, f: fx, maxErr: normInf(fi.map((v, i) => v - fx[i])), source: Fsym ? 'F simbólica, invertida con Talbot' : 'F numérica en puntos complejos, invertida con Talbot (más lento y menos preciso)', method: `Talbot (M = ${M})` };
    }
    if (!Fsym) warnings.push('Sin forma cerrada: la ida y vuelta usa F calculada numéricamente en puntos complejos (cuadratura dentro de Talbot), así que su error combina ambos métodos.');
  }
  const ts = linspace(0, a.tMax, 600), ft = ts.map(f);
  return { ts, ft, sigma: g.sigma, superExp: g.superExp, sym, symTex: sym.ok ? sym.tex : null, ss, Fnum, numErr, FsymVals, symVsNum, truncated: { Ts, below, above, sBelow: sigmaC - 0.5, sAbove: g.superExp ? sigmaC + 3 : sigmaC + 0.5 }, roundTrip, warnings, ms: now() - T0 };
}

export function inverseCompareJob(a: { F: string; params: P; exact?: string; tMax: number; talbotM: number; stehfestN: number; bromK: number; bromGamma: number }) {
  const T0 = now(), warnings: string[] = [];
  const Fc = compileComplex(a.F, 's'), F = (s: Cx) => Fc.f(s, a.params);
  const ts = linspace(a.tMax / 60, a.tMax, 60);
  const exactFn = a.exact ? realFn(a.exact, a.params) : null;
  const fx = exactFn ? ts.map(exactFn) : null;
  const methods: { name: string; vals: number[]; ms: number; note: string }[] = [];
  const run = (name: string, note: string, fn: (t: number) => number) => { const t0 = now(); const vals = ts.map((t) => { try { return fn(t); } catch { return NaN; } }); methods.push({ name, vals, ms: now() - t0, note }); };
  const Fsub = substituteParams(a.F, a.params);
  const rat = rationalCoefficients(Fsub);
  let poles: { p: Cx; mult: number }[] = [];
  let closed: { text: string; tex: string } | null = null;
  if (rat) {
    poles = clusterRoots(polyRoots(rat.den.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult }));
    if (rat.num.length >= rat.den.length) warnings.push('F no es propia (grado del numerador ≥ grado del denominador): su inversa contiene deltas, que no son funciones; los métodos numéricos no la pueden representar.');
    run('Residuos', 'Integral de contorno alrededor de cada polo (exacto salvo redondeo)', (t) => inverseByResidues(F, poles, t));
    closed = closedForm(partialFractions(F, poles));
  } else warnings.push('F no es una función racional en s con coeficientes numéricos: no se aplica el método de residuos automático.');
  const maxRe = poles.length ? Math.max(...poles.map((q) => q.p[0])) : 0;
  run(`Talbot (M = ${a.talbotM})`, 'Contorno deformado; F en ℂ', (t) => talbot(F, t, a.talbotM));
  run(`Stehfest (N = ${a.stehfestN})`, 'Sólo F real; no sirve para f oscilantes', (t) => stehfest(F, t, a.stehfestN));
  const gamma = Math.max(a.bromGamma, maxRe + 0.5);
  run(`Bromwich-trapecio (K = ${a.bromK}, γ = ${coma(gamma.toFixed(2))})`, 'Serie de Fourier sobre Re s = γ', (t) => bromwichFourier(F, t, { gamma, T: a.tMax * 1.05, K: a.bromK }));
  const sym = iltSym(Fsub);
  let symVals: number[] | null = null;
  if (sym.ok) { try { const g = compileReal(sym.text!, 't'); symVals = ts.map((t) => g.f(t)); } catch { symVals = null; } }
  const ref = fx ?? symVals;
  const errors = methods.map((m) => ({ name: m.name, maxAbs: ref ? normInf(m.vals.map((v, i) => v - ref[i])) : NaN, ms: m.ms, note: m.note }));
  return { ts, methods, exact: fx, sym, symVals, closed, refSource: fx ? 'f exacta escrita por ti' : symVals ? 'inversa simbólica (Nerdamer)' : null, errors, poles, rational: !!rat, warnings, ms: now() - T0 };
}

// ------------------------------------------------------------------ Verificación
export function quadConvergenceJob(a: { f: string; params: P; a: number; b: number; Ns: number[]; exact?: string }) {
  const f = realFn(a.f, a.params);
  let ref: number, refNote: string;
  if (a.exact && a.exact.trim()) { ref = compileReal(a.exact, 't').f(0, a.params); refNote = 'valor exacto escrito por ti'; }
  else { const r = quad(f, a.a, a.b, { absTol: 1e-15, relTol: 1e-14, maxEval: 2e6 }); ref = r.value; refNote = `Gauss–Kronrod con tolerancia 1e−14 (error estimado ${coma(r.error.toExponential(1))})`; }
  const methods = {
    Trapecio: a.Ns.map((n) => Math.abs(trapezoid(f, a.a, a.b, n) - ref)),
    Simpson: a.Ns.map((n) => Math.abs(simpson(f, a.a, a.b, n % 2 ? n + 1 : n) - ref)),
    'Gauss–Legendre': a.Ns.filter((n) => n <= 200).map((n) => Math.abs(gaussLegendre(f, a.a, a.b, n) - ref)),
  };
  const evals = { Trapecio: a.Ns.map((n) => n + 1), Simpson: a.Ns.map((n) => (n % 2 ? n + 2 : n + 1)), 'Gauss–Legendre': a.Ns.filter((n) => n <= 200) };
  const orders = Object.fromEntries(Object.entries(methods).map(([k, e]) => [k, convergenceOrder((evals as any)[k], e)]));
  const gk = integrate((x) => [f(x)], a.a, a.b, { absTol: 1e-13, relTol: 1e-12 });
  return { ref, refNote, methods, evals, orders, gk: { value: gk.value[0], err: Math.abs(gk.value[0] - ref), evals: gk.evals, estimated: gk.error } };
}

export function fftBenchJob(a: { Ns: number[] }) {
  const rows = a.Ns.map((n) => {
    const re = Float64Array.from({ length: n }, () => Math.random() - 0.5), im = new Float64Array(n);
    const r1 = re.slice(), i1 = im.slice();
    let t0 = now(); let reps = 0; while (now() - t0 < 30 || reps < 3) { const r = r1.slice(), i = i1.slice(); fft(r, i); reps++; }
    const tF = (now() - t0) / reps;
    let tD = NaN, err = NaN;
    if (n <= 4096) { t0 = now(); const d = dft(re, im); tD = now() - t0; const r = r1.slice(), i = i1.slice(); fft(r, i); err = 0; for (let k = 0; k < n; k++) err = Math.max(err, Math.hypot(r[k] - d.re[k], i[k] - d.im[k])); }
    return { n, fft: tF, dft: tD, err, ratio: tD / tF };
  });
  return { rows };
}

// ------------------------------------------------------------------ Plano complejo
export function complexPlaneJob(a: { F: string; params: P; re: [number, number]; im: [number, number]; n: number; roc?: number }) {
  const Fc = compileComplex(a.F, 's'), F = (s: Cx) => Fc.f(s, a.params);
  const xs = linspace(a.re[0], a.re[1], a.n), ys = linspace(a.im[0], a.im[1], a.n);
  const logAbs: number[][] = [], phase: number[][] = [];
  for (const y of ys) {
    const r1: number[] = [], r2: number[] = [];
    for (const x of xs) { const v = F([x, y]), m = Math.hypot(v[0], v[1]); r1.push(Number.isFinite(m) && m > 0 ? Math.log10(m) : m === 0 ? -16 : NaN); r2.push(Math.atan2(v[1], v[0])); }
    logAbs.push(r1); phase.push(r2);
  }
  const Fsub = substituteParams(a.F, a.params);
  const rat = rationalCoefficients(Fsub);
  let poles: { p: Cx; mult: number }[] = [], zeros: { p: Cx; mult: number }[] = [];
  if (rat) {
    poles = clusterRoots(polyRoots(rat.den.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult }));
    zeros = rat.num.length > 1 ? clusterRoots(polyRoots(rat.num.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult })) : [];
  }
  // regiones de convergencia posibles: franjas entre partes reales distintas de los polos
  const reals = [...new Set(poles.map((q) => +q.p[0].toFixed(9)))].sort((x, y) => x - y);
  const strips: { lo: number; hi: number; kind: string; stable: boolean; causal: boolean }[] = [];
  const bounds = [-Infinity, ...reals, Infinity];
  for (let i = 0; i < bounds.length - 1; i++) {
    const lo = bounds[i], hi = bounds[i + 1];
    strips.push({ lo, hi, kind: lo === -Infinity ? 'izquierda: señal anticausal (f = 0 para t > 0)' : hi === Infinity ? 'derecha: señal causal (f = 0 para t < 0)' : 'franja: señal bilateral', stable: lo < 0 && 0 < hi, causal: hi === Infinity });
  }
  // f(t) para la ROC elegida (residuos; bilateral)
  let ft: { ts: number[]; f: number[] } | null = null;
  if (rat && a.roc !== undefined && strips[a.roc]) {
    const S = strips[a.roc], ts = linspace(-8, 8, 401);
    const f = ts.map((t) => {
      let acc = 0;
      poles.forEach((P, i) => {
        let dmin = Infinity; poles.forEach((Q, j) => { if (j !== i) dmin = Math.min(dmin, Math.hypot(P.p[0] - Q.p[0], P.p[1] - Q.p[1])); });
        const rho = Math.min(0.3 * (Number.isFinite(dmin) ? dmin : 1), 0.25);
        const left = P.p[0] <= S.lo + 1e-12; // polos a la izquierda de la franja → parte causal
        if (left && t >= 0) acc += contourResidue(F, P.p, t, rho)[0];
        if (!left && t < 0) acc -= contourResidue(F, P.p, t, rho)[0];
      });
      return acc;
    });
    ft = { ts, f };
  }
  const axis = ys.map((y) => { const v = F([0, y]); return Math.hypot(v[0], v[1]); });
  return { xs, ys, logAbs, phase, poles, zeros, rational: !!rat, strips, ft, axis, tex: texOf(Fsub) };
}

// ------------------------------------------------------------------ EDO
export function odeJob(a: { coeffs: number[]; g: string; params: P; y0: number[]; tMax: number; impulse?: boolean }) {
  const T0 = now(), warnings: string[] = [];
  const order = a.coeffs.length - 1; // coeffs: [a_n, ..., a_0]
  if (order < 1) throw new Error('El orden debe ser al menos 1.');
  if (a.coeffs[0] === 0) throw new Error('El coeficiente principal a_n no puede ser 0.');
  const an = a.coeffs[0];
  const g = a.impulse ? (() => 0) : realFn(a.g, a.params);
  // sistema de primer orden: Y = (y, y', …, y^(n−1)); impulso → salto en y^(n−1)(0⁺) de 1/a_n
  const y0 = a.y0.slice(0, order);
  while (y0.length < order) y0.push(0);
  const y0eff = y0.slice(); if (a.impulse) y0eff[order - 1] += 1 / an;
  const F = (t: number, Y: number[]) => {
    const out = Y.slice(1);
    let s = g(t);
    for (let k = 0; k < order; k++) s -= a.coeffs[order - k] * Y[k];
    out.push(s / an); return out;
  };
  const ts = linspace(0, a.tMax, 401);
  const t1 = now(); const D = dopri5(F, y0eff, 0, a.tMax, { rtol: 1e-10, atol: 1e-12, output: ts }); const tD = now() - t1;
  const t2 = now(); const R = rk4(F, y0eff, 0, a.tMax, 400); const tR = now() - t2;
  if (!D.ok) warnings.push('Dormand–Prince: ' + D.message);
  // simbólico: Y(s) = (G(s) + Q(s)) / P(s)
  const s = (k: number) => (k === 0 ? '1' : k === 1 ? 's' : `s^${k}`);
  const P = a.coeffs.map((c, i) => `(${c})*${s(order - i)}`).join('+');
  const qTerms: string[] = [];
  for (let k = 1; k <= order; k++) { const ak = a.coeffs[order - k]; for (let j = 0; j < k; j++) if (y0[j] && ak) qTerms.push(`(${ak * y0[j]})*${s(k - 1 - j)}`); }
  const Q = qTerms.length ? qTerms.join('+') : '0';
  let Gs = '0', gNote = '';
  if (a.impulse) Gs = '1';
  else if (a.g.trim() && a.g.trim() !== '0') { const L = laplaceSym(substituteParams(a.g, a.params)); if (L.ok) Gs = L.text!; else { Gs = ''; gNote = L.reason ?? ''; } }
  let sym: any = { ok: false, reason: gNote || 'Sin transformada simbólica de g.' }, Ysrc = '';
  let symVals: number[] | null = null, ratY: { num: number[]; den: number[] } | null = null;
  if (Gs !== '') {
    Ysrc = `((${Gs})+(${Q}))/(${P})`;
    // Y = (G_n + Q·G_d)/(G_d·P): aritmética de polinomios exacta si G es racional
    const ratG = Gs === '0' ? { num: [0], den: [1] } : Gs === '1' ? { num: [1], den: [1] } : rationalCoefficients(Gs);
    if (ratG) {
      const Qc: number[] = new Array(order).fill(0);
      for (let k = 1; k <= order; k++) { const ak = a.coeffs[order - k]; for (let j = 0; j < k; j++) Qc[order - 1 - (k - 1 - j)] += ak * y0[j]; }
      ratY = { num: polyTrim(polyAdd(ratG.num, polyMul(Qc, ratG.den))), den: polyMul(ratG.den, a.coeffs) };
      Ysrc = `(${polyToString(ratY.num)})/(${polyToString(ratY.den)})`;
      const Yc = compileComplex(Ysrc, 's'), Yf = (z: Cx) => Yc.f(z);
      const polesY = clusterRoots(polyRoots(ratY.den.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult }));
      const cf = closedForm(partialFractions(Yf, polesY));
      sym = { ok: true, text: cf.text, tex: cf.tex, method: 'Fracciones parciales por residuos (coeficientes numéricos)' };
    } else {
      const r = iltSym(Ysrc);
      sym = r.ok ? { ...r, method: 'Inversa simbólica (Nerdamer)' } : r;
    }
  }
  if (sym.ok) { try { const c = compileReal(sym.text, 't'); symVals = ts.map((t) => c.f(t)); } catch (e: any) { symVals = null; warnings.push('No se pudo evaluar la forma cerrada: ' + e.message); } }
  // polos de P: estabilidad
  const pc = clusterRoots(polyRoots(a.coeffs.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult }));
  const maxRe = Math.max(...pc.map((q) => q.p[0]));
  const stability = maxRe < -1e-9 ? 'asintóticamente estable: todos los polos de P(s) tienen parte real negativa' : maxRe > 1e-9 ? 'inestable: hay un polo con parte real positiva' : (pc.some((q) => Math.abs(q.p[0]) < 1e-9 && q.mult > 1) ? 'inestable: polo múltiple sobre el eje imaginario' : 'marginalmente estable: polos simples sobre el eje imaginario');
  // transitorio vs. estacionario: residuos de Y en polos de P vs. en polos de G (si Y es racional)
  let parts: any = null;
  if (ratY) {
    const Yc = compileComplex(Ysrc, 's'), Yf = (z: Cx) => Yc.f(z);
    const all = clusterRoots(polyRoots(ratY.den.map((c) => [c, 0] as Cx)), 1e-5).map((c) => ({ p: c.z, mult: c.mult }));
    const isP = (z: Cx) => pc.some((q) => Math.hypot(q.p[0] - z[0], q.p[1] - z[1]) < 1e-4);
    parts = { transient: ts.map((t) => inverseByResidues(Yf, all.filter((q) => isP(q.p)), t)), steady: ts.map((t) => inverseByResidues(Yf, all.filter((q) => !isP(q.p)), t)) };
  }
  const yD = D.y.map((v) => v[0]), yR = R.y.map((v) => v[0]);
  const errs = { rk4VsDopri: normInf(yR.map((v, i) => v - yD[i])), dopriVsSym: symVals ? normInf(yD.map((v, i) => v - symVals![i])) : null, rk4VsSym: symVals ? normInf(yR.map((v, i) => v - symVals![i])) : null };
  return { ts, yD, yR, sym, symVals, Ysrc, P, Q, Gs, poles: pc, stability, parts, errs, stats: { dopriSteps: D.steps, dopriRejected: D.rejected, msD: tD, msR: tR }, warnings, ms: now() - T0 };
}

export async function suiteJob() {
  const cases = [...SUITE, ...(await symbolicCases())];
  return cases.map((c) => { const r = runCase(c); return { id: r.id, group: r.group, name: r.name, method: r.method, value: r.value, expected: r.expected, error: r.error, tol: r.tol, pass: r.pass, detail: r.detail, ms: r.ms }; });
}


// ------------------------------------------------------------------ Señales
export function windowsJob() {
  return WINDOWS.map((w) => ({ ...w, ...windowMetrics(w.value) }));
}

export function signalJob(a: { preset?: string; fs: number; dur: number; samples?: Float32Array; win: Win; pad: number; W: number; hop: number; fmax: number; floorDb: number; band?: [number, number] | null }) {
  const T0 = now(), warnings: string[] = [];
  const s = a.samples ? { x: a.samples, fs: a.fs, truth: [] as any[], note: '' } : synth(a.preset ?? 'fuga', a.fs, a.dur);
  const x = s.x, fs = s.fs, N = x.length, nyq = fs / 2;
  if (N < 64) throw new Error('La señal tiene menos de 64 muestras.');
  let peakAbs = 0; for (let i = 0; i < N; i++) peakAbs = Math.max(peakAbs, Math.abs(x[i]));
  if (!(peakAbs > 0) || !Number.isFinite(peakAbs)) throw new Error('La señal es idénticamente nula o contiene valores no finitos.');
  const fmax = Math.min(a.fmax > 0 ? a.fmax : nyq, nyq);
  // espectro
  const T1 = now(), sp = amplitudeSpectrum(x, fs, a.win, a.pad), tSpec = now() - T1;
  const wm = windowMetrics(a.win, 256, 32), resHz = fs / N;
  const peaks = findPeaks(sp, 16, a.floorDb, 0, a.win !== 'flattop');
  const match = s.truth.length ? matchTruth(s.truth, peaks, Math.max(2 * wm.nullHalfWidth, 1) * resHz) : null;
  // dibujo del espectro: máximo por grupos (nunca promedio) hasta fmax
  const kmax = Math.min(sp.f.length - 1, Math.ceil(fmax / sp.df)), grp = Math.max(1, Math.ceil(kmax / 4000));
  const spf: number[] = [], spdb: number[] = [];
  let mx = 0; for (let k = 0; k <= kmax; k++) mx = Math.max(mx, sp.amp[k]);
  for (let k = 0; k <= kmax; k += grp) { let m = 0, kk = k; for (let j = k; j < Math.min(kmax + 1, k + grp); j++) if (sp.amp[j] >= m) { m = sp.amp[j]; kk = j; } spf.push(sp.f[kk]); spdb.push(20 * Math.log10(Math.max(1e-12 * mx, m))); }
  // STFT
  if (a.W > N) throw new Error(`La ventana del espectrograma (${a.W} muestras) es más larga que la señal (${N}).`);
  const T2 = now(), S = stft(x, fs, a.W, Math.max(1, Math.round(a.hop)), a.win, fmax), tStft = now() - T2;
  const pars = parsevalCheck(x);
  const env = envelope(x, fs);
  let filtered: any = null;
  if (a.band) {
    const [f1, f2] = a.band;
    if (!(f2 > f1) || f1 < 0) throw new Error('La banda del filtro debe cumplir 0 ≤ f₁ < f₂.');
    const y = idealBandpass(x, fs, f1, f2); const e = envelope(y, fs);
    let ey = 0, ex = 0; for (let i = 0; i < N; i++) { ey += y[i] * y[i]; ex += x[i] * x[i]; }
    filtered = { samples: y, env: e, energyRatio: ey / ex };
  }
  if (a.W / fs > 0.5 * N / fs) warnings.push('La ventana del espectrograma cubre más de la mitad de la señal: casi no hay resolución temporal.');
  const info: string[] = [];
  if (a.pad > 1) info.push(`El relleno con ceros (×${a.pad}) muestrea más fino el mismo espectro de la señal enventanada: suaviza las curvas, localiza mejor los picos y puede revelar dos picos que la malla de casillas no veía, pero **no** separa tonos que el lóbulo principal de la ventana funde (ancho a −3 dB: ${coma((wm.bw3 * resHz).toPrecision(3))} Hz).`);
  return {
    N, fs, dur: N / fs, note: s.note, truth: s.truth, env, spectrum: { f: spf, db: spdb, grouped: grp, df: sp.df, M: sp.M },
    peaks, match, window: { name: a.win, ...wm, response: undefined }, resHz, binHz: sp.df,
    stft: S, parseval: pars, filtered, warnings, info, timing: { spectrum: tSpec, stft: tStft, total: now() - T0 },
    samples: a.samples ? undefined : x,
  };
}

// ------------------------------------------------------------------ Convolución
export function convolutionJob(a: { f: string; g: string; params: P; sf: [number, number]; sg: [number, number]; exact?: string; dt: number; nPts: number }) {
  const T0 = now(), f = realFn(a.f, a.params), g = realFn(a.g, a.params), warnings: string[] = [];
  for (const [nm, iv] of [['f', a.sf], ['g', a.sg]] as const) if (!(iv[1] > iv[0])) throw new Error(`El soporte de ${nm} debe cumplir a < b.`);
  const ts = linspace(a.sf[0] + a.sg[0], a.sf[1] + a.sg[1], a.nPts);
  const fv = ts.map(f), gv = ts.map(g);
  for (const [nm, fn, iv] of [['f', f, a.sf], ['g', g, a.sg]] as const) { const xs = linspace(iv[0], iv[1], 801); if (!xs.map(fn).every(Number.isFinite)) throw new Error(`${nm} no es finita en algún punto de su soporte [${coma(iv[0])}; ${coma(iv[1])}].`); }
  const T1 = now(), cq = convContinuous(f, g, a.sf, a.sg, ts), tq = now() - T1;
  if (!cq.allConverged) warnings.push('La cuadratura adaptativa no alcanzó la tolerancia en algún t: el error estimado puede ser mayor que el indicado.');
  const T2 = now(), cs = convSampled(f, g, a.sf, a.sg, a.dt), tsamp = now() - T2;
  // comparar la suma de Riemann con la cuadratura en los mismos t (interpolación lineal de la discreta)
  // f*g vale 0 en los extremos a₁+a₂ y b₁+b₂ del soporte: se añaden esos dos nodos antes de interpolar
  const sv = [0, ...cs.values, 0], t0s = cs.ts[0] - a.dt;
  const interp = (t: number) => { const k = (t - t0s) / a.dt, i = Math.floor(k); if (i < 0 || i + 1 >= sv.length) return 0; const w = k - i; return (1 - w) * sv[i] + w * sv[i + 1]; };
  const sampAt = ts.map(interp);
  let exact: number[] | null = null, errQ = null as number | null, errS = null as number | null;
  if (a.exact && a.exact.trim()) {
    const e = realFn(a.exact, a.params); exact = ts.map(e);
    errQ = Math.max(...exact.map((v, i) => Math.abs(v - cq.values[i]))); errS = Math.max(...exact.map((v, i) => Math.abs(v - sampAt[i])));
  }
  const errSQ = Math.max(...cq.values.map((v, i) => Math.abs(v - sampAt[i])));
  // Teorema de convolución en tres frecuencias: F(f*g) = F(f)·F(g)
  const om = [0.5, 1.3, 2.7];
  const Ff = ctftQuad(f, a.sf[0], a.sf[1], om, detectJumps(f, a.sf[0], a.sf[1])), Fg = ctftQuad(g, a.sg[0], a.sg[1], om, detectJumps(g, a.sg[0], a.sg[1]));
  // F(f*g) se calcula integrando la propia convolución, evaluada exactamente (por cuadratura) en cada nodo
  const jf = detectJumps(f, a.sf[0], a.sf[1]), jg = detectJumps(g, a.sg[0], a.sg[1]);
  const cfun = (t: number) => convAt(f, g, a.sf, a.sg, jf, jg, t, 1e-12).value;
  const bp = convBreakpoints(f, g, a.sf, a.sg);
  const Fc = ctftQuad(cfun, ts[0], ts[ts.length - 1], om, bp);
  const thm = om.map((w, i) => {
    const pr = Ff.re[i] * Fg.re[i] - Ff.im[i] * Fg.im[i], pi = Ff.re[i] * Fg.im[i] + Ff.im[i] * Fg.re[i];
    return { omega: w, lhsRe: Fc.re[i], lhsIm: Fc.im[i], rhsRe: pr, rhsIm: pi, err: Math.hypot(Fc.re[i] - pr, Fc.im[i] - pi) / Math.max(1e-300, Math.hypot(pr, pi)) };
  });
  return { ts, fv, gv, quad: cq.values, quadErr: cq.errors, sampled: { ts: cs.ts, values: cs.values }, exact, errQ, errS, errSQ, thm, warnings, timing: { quad: tq, sampled: tsamp, total: now() - T0 }, evals: cq.evals };
}

/** Convolución de secuencias: lineal directa, lineal por FFT y circular de longitud L (con su error de solapamiento). */
export function discreteConvJob(a: { x: number[]; h: number[]; L: number }) {
  if (!a.x.length || !a.h.length) throw new Error('Las dos secuencias deben tener al menos un término.');
  if (!(a.L >= 1)) throw new Error('L debe ser un entero positivo.');
  const lin = convDirect(a.x, a.h), viaFFT = convFFT(a.x, a.h), circ = convCircular(a.x, a.h, Math.round(a.L));
  // la circular de longitud L es la lineal "doblada" módulo L
  const folded = new Float64Array(Math.round(a.L)); lin.forEach((v, i) => (folded[i % a.L] += v));
  let eF = 0, eC = 0; for (let i = 0; i < lin.length; i++) eF = Math.max(eF, Math.abs(lin[i] - viaFFT[i]));
  for (let i = 0; i < folded.length; i++) eC = Math.max(eC, Math.abs(folded[i] - circ[i]));
  const need = a.x.length + a.h.length - 1;
  return { lin: Array.from(lin), viaFFT: Array.from(viaFFT), circ: Array.from(circ), folded: Array.from(folded), errFFT: eF, errFold: eC, need, aliased: a.L < need };
}

export function convBenchJob(a: { maxPow: number }) {
  const sizes: number[] = []; for (let p = 4; p <= Math.min(18, a.maxPow); p++) sizes.push(1 << p);
  const r = convBenchmark(sizes);
  const cross = r.find((x) => Number.isFinite(x.direct) && x.fft < x.direct)?.n ?? null;
  const dOrd = convergenceOrder(r.filter((x) => Number.isFinite(x.direct) && x.n >= 256).map((x) => x.n), r.filter((x) => Number.isFinite(x.direct) && x.n >= 256).map((x) => x.direct));
  return { rows: r, crossover: cross, directExponent: -dOrd.p };
}

// ------------------------------------------------------------------ Incertidumbre
export function uncertaintyJob(a: { f: string; params: P; a: number; b: number; Omega: number }) {
  const T0 = now(), f = realFn(a.f, a.params), warnings: string[] = [];
  if (!(a.b > a.a)) throw new Error('El intervalo debe cumplir a < b.');
  const xs = linspace(a.a, a.b, 1201), fx = xs.map(f);
  if (!fx.every(Number.isFinite)) throw new Error('f no es finita en algún punto del intervalo.');
  const r = uncertainty(f, a.a, a.b, a.Omega);
  if (r.edge > 1e-4) warnings.push(`f no es despreciable en los extremos (|f(borde)|/máx = ${coma(r.edge.toExponential(2))}): se mide la f truncada a [${coma(a.a)}; ${coma(a.b)}], que tiene saltos en los bordes y por tanto σ_ω = ∞.`);
  if (!r.quadOk) warnings.push('Alguna cuadratura no alcanzó la tolerancia pedida.');
  const last = r.spectral[r.spectral.length - 1];
  if (!r.diverges && last.captured < 0.999) warnings.push(`En [−Ω, Ω] sólo está el ${coma((100 * last.captured).toFixed(3))} % de la energía de F: la σ_ω espectral está subestimada. Aumenta Ω o confía en la identidad de la derivada.`);
  // densidades para dibujar
  const E = r.energy, dens = fx.map((v) => (v * v) / E);
  const om = linspace(-a.Omega, a.Omega, 801), F = ctftQuad(f, a.a, a.b, om.filter((w) => w >= 0), r.jumps);
  const P = F.re.map((re, i) => re * re + F.im[i] ** 2), Pfull = [...P.slice(1).reverse(), ...P];
  const dW = Pfull.map((p) => p / (2 * Math.PI * E));
  return { ...r, ts: xs, f: fx, dens, omegas: om, densW: dW, warnings, ms: now() - T0 };
}

/** Para la animación de la convolución: f(τ), g(t₀−τ) y su producto en una malla de τ, y el valor (f*g)(t₀). */
export function convSlideJob(a: { f: string; g: string; params: P; sf: [number, number]; sg: [number, number]; t0: number; n: number }) {
  const f = realFn(a.f, a.params), g = realFn(a.g, a.params);
  const lo = Math.min(a.sf[0], a.t0 - a.sg[1]), hi = Math.max(a.sf[1], a.t0 - a.sg[0]);
  const tau = linspace(lo - 0.05 * (hi - lo), hi + 0.05 * (hi - lo), a.n);
  const inF = (x: number) => x >= a.sf[0] && x <= a.sf[1], inG = (x: number) => x >= a.sg[0] && x <= a.sg[1];
  const fv = tau.map((x) => (inF(x) ? f(x) : 0)), gv = tau.map((x) => (inG(a.t0 - x) ? g(a.t0 - x) : 0));
  const jf = detectJumps(f, a.sf[0], a.sf[1]), jg = detectJumps(g, a.sg[0], a.sg[1]);
  const v = convAt(f, g, a.sf, a.sg, jf, jg, a.t0);
  return { tau, fv, gv, prod: fv.map((x, i) => x * gv[i]), value: v.value, error: v.error };
}

// ------------------------------------------------------------------ EDP
const linf = (a: number[], b: number[]) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
const SCHEME_NAME: Record<HeatScheme, string> = { ftcs: 'FTCS (explícito)', btcs: 'BTCS (implícito)', cn: 'Crank–Nicolson' };

export function heatJob(a: { f: string; params: P; alpha: number; L: number; T: number; N: number; r: number; scheme: HeatScheme; bc: 'dirichlet' | 'neumann' }) {
  const T0 = now(), f = realFn(a.f, a.params), warnings: string[] = [];
  const o = { alpha: a.alpha, L: a.L, T: a.T, N: Math.round(a.N), r: a.r, scheme: a.scheme, bc: a.bc };
  if (a.bc === 'dirichlet' && (Math.abs(f(0)) > 1e-9 || Math.abs(f(a.L)) > 1e-9)) warnings.push(`f(0) = ${coma(f(0).toPrecision(3))}, f(L) = ${coma(f(a.L).toPrecision(3))}: no son compatibles con u = 0 en los bordes. La solución exacta existe, pero tiene un salto en t = 0 en las esquinas; cerca de ellas los esquemas convergen más despacio.`);
  const num = heatSolve(f, o), T1 = now();
  const ex = heatExactFactory(f, o);
  const tEx = now() - T1;
  const stride = Math.max(1, Math.ceil(num.xs.length / 400));
  const xsS = num.xs.filter((_, i) => i % stride === 0);
  // error en el tiempo (sin t = 0, donde la serie truncada tiene Gibbs si f tiene saltos)
  const errHist: { t: number; err: number }[] = [];
  const idx = num.snapT.map((_, i) => i).filter((i) => i > 0).filter((_, k, arr) => k % Math.max(1, Math.ceil(arr.length / 40)) === 0 || k === arr.length - 1);
  for (const i of idx) { const t = num.snapT[i], uu = num.snapU[i].filter((_, j) => j % stride === 0); errHist.push({ t, err: linf(uu, xsS.map((x) => ex.at(x, t))) }); }
  const exSnap = num.snapT.map((t, i) => (i === 0 ? xsS.map((x) => f(x)) : xsS.map((x) => ex.at(x, t))));
  const uFinalS = num.u.filter((_, j) => j % stride === 0), exFinal = xsS.map((x) => ex.at(x, num.tFinal));
  const errFinal = num.blewUp > 0 ? Infinity : linf(uFinalS, exFinal);
  const thetas = linspace(0, Math.PI, 121), G = heatAmplification(a.scheme, num.r, thetas), Gmax = Math.max(...G.map(Math.abs));
  if (a.scheme === 'ftcs' && num.r > 0.5) warnings.push(`r = ${coma(num.r.toFixed(4))} > 1/2: FTCS es **inestable**. El modo de mayor frecuencia se multiplica por |G(π)| = ${coma(Gmax.toFixed(4))} en cada paso; tras ${num.steps} pasos, un error de redondeo de 10⁻¹⁶ crece hasta ~${coma((1e-16 * Gmax ** num.steps).toExponential(1))}.`);
  if (num.blewUp > 0) warnings.push(`La solución numérica explotó en el paso ${num.blewUp} (t = ${coma(num.tFinal.toPrecision(4))}).`);
  if (num.tvMax > 1 + 1e-6) warnings.push(`La variación total creció hasta ${coma(num.tvMax.toFixed(3))} veces la inicial: la solución exacta nunca la aumenta, así que son **oscilaciones espurias** del esquema${a.scheme === 'cn' ? ' (en Crank–Nicolson, G(π) → −1 cuando r es grande: las frecuencias altas cambian de signo en cada paso y casi no se amortiguan)' : ''}.`);
  const tail = ex.tailBound(Math.min(...num.snapT.filter((t) => t > 0)));
  return {
    xs: num.xs, snapT: num.snapT, snapU: num.snapU, u: num.u, xsS, exSnap, stride, exFinal, uFinalS, errFinal, errHist, dt: num.dt, dx: num.dx, r: num.r, steps: num.steps, tFinal: num.tFinal,
    thetas, G, Gmax, maxViolation: num.maxViolation, tvMax: num.tvMax, blewUp: num.blewUp, coefErr: ex.coef.error, tail, scheme: SCHEME_NAME[a.scheme],
    warnings, timing: { total: now() - T0, exact: tEx },
  };
}

export function waveJob(a: { f: string; g: string; params: P; c: number; L: number; T: number; N: number; nu: number }) {
  const T0 = now(), f = realFn(a.f, a.params), gsrc = a.g.trim(), g = gsrc && gsrc !== '0' ? realFn(gsrc, a.params) : null, warnings: string[] = [];
  if (Math.abs(f(0)) > 1e-9 || Math.abs(f(a.L)) > 1e-9) warnings.push('f no se anula en los extremos: incompatible con la cuerda fija. La extensión impar tiene saltos que viajan sin suavizarse.');
  const o = { c: a.c, L: a.L, T: a.T, N: Math.round(a.N), nu: a.nu };
  const num = waveSolve(f, g, o), ex = waveExactFactory(f, g, o);
  const errHist = num.snapT.map((t, i) => ({ t, err: linf(num.snapU[i], num.xs.map((x) => ex(x, t))) })).filter((_, i, arr) => i % Math.max(1, Math.ceil(arr.length / 60)) === 0 || i === arr.length - 1);
  const exFinal = num.xs.map((x) => ex(x, num.tFinal)), errFinal = num.blewUp > 0 ? Infinity : linf(num.u, exFinal);
  const exSnap = num.snapT.map((t) => num.xs.map((x) => ex(x, t)));
  const thetas = linspace(0.01, Math.PI, 120), disp = waveDispersion(num.nu, thetas);
  if (num.nu > 1) warnings.push(`ν = cΔt/Δx = ${coma(num.nu.toFixed(4))} > 1: se viola la condición CFL. El dominio de dependencia numérico (|x − x₀| ≤ Δx/Δt · t) no contiene al físico (|x − x₀| ≤ ct), y el esquema es inestable.`);
  if (num.blewUp > 0) warnings.push(`La solución numérica explotó en el paso ${num.blewUp}.`);
  return { xs: num.xs, snapT: num.snapT, snapU: num.snapU, u: num.u, exFinal, exSnap, errFinal, errHist, dt: num.dt, dx: num.dx, nu: num.nu, steps: num.steps, tFinal: num.tFinal, energyDrift: num.energyDrift, energy: num.energy, blewUp: num.blewUp, thetas, disp, warnings, ms: now() - T0 };
}

export function laplacePdeJob(a: { h: string; params: P; N: number; method: IterMethod; omega: number; tol: number }) {
  const T0 = now(), h = realFn(a.h, a.params), warnings: string[] = [];
  if (Math.abs(h(0)) > 1e-9 || Math.abs(h(1)) > 1e-9) warnings.push('h(0) o h(1) no son 0: el dato de borde es discontinuo en las esquinas superiores. La solución exacta existe (es acotada), pero no es continua en esas esquinas y la serie converge lentamente allí.');
  const N = Math.round(a.N), r = laplaceSolve(h, N, a.method, a.omega, a.tol), tSolve = now() - T0;
  const ex = laplaceExactFactory(h), n = N + 1, exact = new Array(n * n);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) exact[j * n + i] = j === N ? h(i / N) : ex(i / N, j / N);
  let err = 0; for (let k = 0; k < n * n; k++) { const j = Math.floor(k / n), i = k % n; if (j === N || i === 0 || i === N) continue; err = Math.max(err, Math.abs(r.u[k] - exact[k])); }
  if (!r.converged) warnings.push(`No alcanzó la tolerancia en ${r.iterations} iteraciones (última corrección ${coma(r.lastDelta.toExponential(2))}).`);
  const grid = (v: number[]) => Array.from({ length: n }, (_, j) => v.slice(j * n, (j + 1) * n));
  return { N, u: grid(r.u), exact: grid(exact), err, iterations: r.iterations, converged: r.converged, history: r.history, rho: r.rho, rhoTheory: r.rhoTheory, omegaOpt: r.omegaOpt, rhoJ: r.rhoJ, warnings, ms: tSolve, method: a.method };
}

export function sorSweepJob(a: { h: string; params: P; N: number }) {
  const h = realFn(a.h, a.params), N = Math.min(64, Math.round(a.N)), out: { omega: number; iterations: number }[] = [];
  const opt = 2 / (1 + Math.sin(Math.PI / N));
  const oms = [...linspace(1, 1.98, 15), opt].sort((x, y) => x - y);
  for (const om of oms) { const r = laplaceSolve(h, N, 'sor', om, 1e-8, 200000); out.push({ omega: om, iterations: r.iterations }); }
  return { N, omegaOpt: opt, rows: out };
}

/** Orden de convergencia en malla: refina N manteniendo la relación entre Δt y Δx. */
export function pdeConvergenceJob(a: { kind: 'calor' | 'ondas' | 'laplace'; f: string; g?: string; params: P; scheme?: HeatScheme; ratio: 'r' | 'lambda'; value: number; alpha?: number; c?: number; L?: number; T?: number }) {
  const rows: { N: number; err: number; ms: number }[] = [];
  if (a.kind === 'calor') {
    const f = realFn(a.f, a.params), o = { alpha: a.alpha!, L: a.L!, T: a.T!, bc: 'dirichlet' as const }, ex = heatExactFactory(f, o);
    for (const N of [10, 20, 40, 80, 160]) {
      const dx = o.L / N, r = a.ratio === 'r' ? a.value : (a.alpha! * a.value * dx) / (dx * dx); // λ = Δt/Δx fijo ⇒ r = αλ/Δx
      const t0 = now(), s = heatSolve(f, { ...o, N, r, scheme: a.scheme! }); const ms = now() - t0;
      rows.push({ N, err: s.blewUp > 0 ? Infinity : linf(s.u, s.xs.map((x) => ex.at(x, s.tFinal))), ms });
    }
  } else if (a.kind === 'ondas') {
    const f = realFn(a.f, a.params), g = a.g && a.g.trim() !== '0' ? realFn(a.g, a.params) : null, o = { c: a.c!, L: a.L!, T: a.T! }, ex = waveExactFactory(f, g, o);
    for (const N of [25, 50, 100, 200, 400]) { const t0 = now(), s = waveSolve(f, g, { ...o, N, nu: a.value }); rows.push({ N, err: s.blewUp > 0 ? Infinity : linf(s.u, s.xs.map((x) => ex(x, s.tFinal))), ms: now() - t0 }); }
  } else {
    const h = realFn(a.f, a.params), ex = laplaceExactFactory(h);
    for (const N of [8, 16, 32, 64, 128]) {
      const t0 = now(), r = laplaceSolve(h, N, 'sor', 2 / (1 + Math.sin(Math.PI / N)), 1e-12), n = N + 1; let e = 0;
      for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) e = Math.max(e, Math.abs(r.u[j * n + i] - ex(i / N, j / N)));
      rows.push({ N, err: e, ms: now() - t0 });
    }
  }
  const ok = rows.filter((r) => Number.isFinite(r.err) && r.err > 1e-14);
  const ord = ok.length >= 3 ? convergenceOrder(ok.slice(-3).map((r) => r.N), ok.slice(-3).map((r) => r.err)) : null;
  return { rows, order: ord ? ord.p : null };
}

export const JOBS = { fourierTransformJob, fourierSeriesJob, laplaceJob, inverseCompareJob, quadConvergenceJob, fftBenchJob, complexPlaneJob, odeJob, suiteJob, windowsJob, signalJob, convolutionJob, discreteConvJob, convBenchJob, uncertaintyJob, convSlideJob, heatJob, waveJob, laplacePdeJob, sorSweepJob, pdeConvergenceJob };
export type JobName = keyof typeof JOBS;
