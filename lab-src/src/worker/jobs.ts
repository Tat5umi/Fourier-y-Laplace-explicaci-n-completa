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

type P = Record<string, number>;
const now = () => performance.now();
function realFn(src: string, params: P) { const c = compileReal(src, 't'); return (t: number) => c.f(t, params); }

// ------------------------------------------------------------------ Fourier
export function fourierTransformJob(a: { f: string; params: P; t0: number; t1: number; Omega: number; nOmega: number; fftN: number }) {
  const T0 = now(), f = realFn(a.f, a.params), warnings: string[] = [];
  const ts = linspace(a.t0, a.t1, 1201), ft = ts.map(f);
  if (!ft.every(Number.isFinite)) throw new Error('f(t) no es finita en algún punto del intervalo: revisa la expresión o el intervalo.');
  const peak = normInf(ft), edge = Math.max(Math.abs(ft[0]), Math.abs(ft[ft.length - 1]));
  if (peak > 0 && edge > 1e-3 * peak) warnings.push(`f no es despreciable en los extremos (|f| = ${edge.toExponential(2)} frente a un máximo de ${peak.toExponential(2)}): la transformada calculada es la de f truncada a [${a.t0}, ${a.t1}], no la de f.`);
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
  if (edgeF > 1e-3 * peakF) warnings.push(`|F(ω)| no es despreciable en ±Ω = ±${a.Omega} (${(edgeF / peakF).toExponential(1)} del máximo): Plancherel, σ_ω y la reconstrucción usan F truncada. Aumenta Ω.`);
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
  if (Math.abs(fl - fr) > 1e-6 * Math.max(1, normInf(fx))) warnings.push(`f(−L) ≠ f(L): la extensión periódica tiene un salto en ±L (de ${fr.toPrecision(4)} a ${fl.toPrecision(4)}). Ahí la serie converge al promedio y aparece Gibbs aunque f sea continua en (−L, L).`);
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
  run(`Bromwich-trapecio (K = ${a.bromK}, γ = ${gamma.toFixed(2)})`, 'Serie de Fourier sobre Re s = γ', (t) => bromwichFourier(F, t, { gamma, T: a.tMax * 1.05, K: a.bromK }));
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
  else { const r = quad(f, a.a, a.b, { absTol: 1e-15, relTol: 1e-14, maxEval: 2e6 }); ref = r.value; refNote = `Gauss–Kronrod con tolerancia 1e−14 (error estimado ${r.error.toExponential(1)})`; }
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

export const JOBS = { fourierTransformJob, fourierSeriesJob, laplaceJob, inverseCompareJob, quadConvergenceJob, fftBenchJob, complexPlaneJob, odeJob, suiteJob };
export type JobName = keyof typeof JOBS;
