import { describe, it, expect } from 'vitest';
import * as J from '../src/worker/jobs';

describe('Trabajos de integración (lo que ejecutan los laboratorios)', () => {
  it('Fourier: gaussiana con parámetro, Plancherel y Heisenberg', () => {
    const r = J.fourierTransformJob({ f: 'exp(-a*t^2)', params: { a: 0.5 }, t0: -12, t1: 12, Omega: 12, nOmega: 481, fftN: 1024 });
    expect(r.warnings.length).toBe(0);
    expect(Math.abs(r.dispersions.product - 0.5)).toBeLessThan(1e-6);
    expect(Math.abs(r.dispersions.energyT - r.dispersions.energyW)).toBeLessThan(1e-6);
    expect(r.fftErr).toBeLessThan(1e-4);
    expect(r.recon.err.Linf).toBeLessThan(1e-4);
  });
  it('Fourier: truncamiento se advierte', () => {
    const r = J.fourierTransformJob({ f: 'exp(-abs(t))', params: {}, t0: -2, t1: 2, Omega: 10, nOmega: 201, fftN: 256 });
    expect(r.warnings.some((w) => w.includes('extremos'))).toBe(true);
  });
  it('Serie: onda cuadrada, órdenes de convergencia y Gibbs', () => {
    const r = J.fourierSeriesJob({ f: 'sign(t)', params: {}, L: Math.PI, N: 50, Ns: [10, 20, 40, 80, 160] });
    expect(r.gibbs.length).toBe(1);
    expect(Math.abs(r.gibbs[0].overshoot - 0.0895)).toBeLessThan(3e-3);
    expect(r.orders.L2S).toBeGreaterThan(0.4); // L² ~ N^{-1/2}
    expect(Math.abs(r.decay.p - 1)).toBeLessThan(0.1); // |c_n| ~ 1/n
    expect(r.rows[4].LinfS).toBeGreaterThan(0.5); // no converge uniformemente
  });
  it('Serie: triángulo continuo converge uniformemente con |c_n| ~ 1/n²', () => {
    const r = J.fourierSeriesJob({ f: 'abs(t)', params: {}, L: Math.PI, N: 30, Ns: [10, 20, 40, 80] });
    expect(Math.abs(r.decay.p - 2)).toBeLessThan(0.15);
    expect(r.rows[3].LinfS).toBeLessThan(0.02);
  });
  it('Laplace: simbólica = numérica e ida y vuelta con Talbot', () => {
    const r = J.laplaceJob({ f: 'exp(-t)*sin(3*t)', params: {}, sMax: 6, tMax: 8, checkInverse: true });
    expect(r.sym.ok).toBe(true);
    expect(r.symVsNum!).toBeLessThan(1e-9);
    expect(r.roundTrip.maxErr).toBeLessThan(1e-8);
    expect(Math.abs(r.sigma - -1)).toBeLessThan(0.1);
  });
  it('Laplace: e^{t²} no tiene transformada', () => {
    const r = J.laplaceJob({ f: 'exp(t^2)', params: {}, sMax: 6, tMax: 5, checkInverse: true });
    expect(r.superExp).toBe(true);
    expect(r.sym.ok).toBe(false);
  });
  it('Inversión: cuatro métodos frente a la exacta', () => {
    const r = J.inverseCompareJob({ F: '1/((s+1)^2+4)', params: {}, exact: 'exp(-t)*sin(2*t)/2', tMax: 10, talbotM: 32, stehfestN: 16, bromK: 4000, bromGamma: 1 });
    const e = Object.fromEntries(r.errors.map((x) => [x.name.split(' ')[0], x.maxAbs]));
    expect(e['Residuos']).toBeLessThan(1e-12);
    expect(e['Talbot']).toBeLessThan(1e-7);
    expect(e['Stehfest']).toBeGreaterThan(1e-3); // oscilante: Stehfest falla
  });
  it('Cuadratura: órdenes 2 y 4', () => {
    const r = J.quadConvergenceJob({ f: 'exp(t)*cos(t)', params: {}, a: 0, b: 2, Ns: [8, 16, 32, 64, 128] });
    expect(Math.abs(r.orders['Trapecio'].p - 2)).toBeLessThan(0.1);
    expect(Math.abs(r.orders['Simpson'].p - 4)).toBeLessThan(0.2);
  });
  it('Plano complejo: polos, franjas y f bilateral', () => {
    const r = J.complexPlaneJob({ F: '1/((s+1)*(s-2))', params: {}, re: [-4, 4], im: [-4, 4], n: 41, roc: 1 });
    expect(r.poles.length).toBe(2);
    expect(r.strips.length).toBe(3);
    expect(r.strips[1].stable).toBe(true);
    // ROC −1 < Re s < 2: f(t) = −e^{−t}/3 para t>0? comprobamos con fórmula: 1/((s+1)(s−2)) = (1/3)[1/(s−2) − 1/(s+1)]
    const i = r.ft!.ts.findIndex((t) => t > 1);
    const t = r.ft!.ts[i];
    expect(Math.abs(r.ft!.f[i] - (-Math.exp(-t) / 3))).toBeLessThan(1e-10);
  });
  it('EDO: oscilador forzado, simbólica vs Dormand–Prince', () => {
    const r = J.odeJob({ coeffs: [1, 0.4, 4], g: 'sin(t)', params: {}, y0: [1, 0], tMax: 20 });
    expect(r.sym.ok).toBe(true);
    expect(r.errs.dopriVsSym!).toBeLessThan(1e-8);
    expect(r.stability.startsWith('asintóticamente')).toBe(true);
    const sum = r.parts.transient.map((v: number, i: number) => v + r.parts.steady[i]);
    expect(Math.max(...sum.map((v: number, i: number) => Math.abs(v - r.symVals![i])))).toBeLessThan(1e-8);
  });
  it('EDO: respuesta al impulso', () => {
    const r = J.odeJob({ coeffs: [1, 0, 4], g: '0', params: {}, y0: [0, 0], tMax: 10, impulse: true });
    const i = 100, t = r.ts[i];
    expect(Math.abs(r.yD[i] - Math.sin(2 * t) / 2)).toBeLessThan(1e-8);
  });
  it('Señales: AM detecta portadora y bandas laterales; STFT agrupa por máximo', () => {
    const r = J.signalJob({ preset: 'am', fs: 8000, dur: 1, win: 'hann', pad: 4, W: 512, hop: 128, fmax: 0, floorDb: -60, band: [900, 1100] });
    expect(r.match!.rows.every((x) => x.found)).toBe(true);
    expect(r.parseval.rel).toBeLessThan(1e-12);
    expect(r.stft.db.length).toBeGreaterThan(10);
    expect(Math.abs(r.filtered!.energyRatio - 1)).toBeLessThan(0.02); // toda la energía está en [900, 1100]
  });
  it('Señales: datos propios y errores explícitos', () => {
    const x = Float32Array.from({ length: 2000 }, (_, n) => Math.sin(2 * Math.PI * 50 * n / 1000));
    const r = J.signalJob({ samples: x, fs: 1000, dur: 0, win: 'blackman', pad: 1, W: 256, hop: 64, fmax: 0, floorDb: -50, band: null });
    expect(Math.abs(r.peaks.sort((a, b) => b.amp - a.amp)[0].f - 50)).toBeLessThan(0.01); // Blackman sin relleno: error de interpolación < 0,02 casillas
    expect(() => J.signalJob({ samples: x, fs: 1000, dur: 0, win: 'hann', pad: 1, W: 4096, hop: 64, fmax: 0, floorDb: -50, band: null })).toThrow(/más larga/);
  });
  it('Convolución continua: e^{-t}u * rect, teorema de convolución', () => {
    const r = J.convolutionJob({ f: 'exp(-t)', g: '1', params: {}, sf: [0, 30], sg: [0, 1], exact: '(1-exp(-t))*u(t)*u(1-t) + (exp(1)-1)*exp(-t)*u(t-1)', dt: 0.01, nPts: 401 });
    expect(r.errQ!).toBeLessThan(1e-9);
    expect(r.errS!).toBeLessThan(2e-2);
    expect(Math.max(...r.thm.map((x) => x.err))).toBeLessThan(1e-7);
  });
  it('Convolución discreta: circular con L corto se solapa', () => {
    const r = J.discreteConvJob({ x: [1, 2, 3, 4], h: [1, 1, 1], L: 4 });
    expect(r.aliased).toBe(true); expect(r.errFold).toBeLessThan(1e-12); expect(r.errFFT).toBeLessThan(1e-12);
  });
  it('Incertidumbre: sech y aviso de truncamiento', () => {
    const r = J.uncertaintyJob({ f: 'sech(t)', params: {}, a: -40, b: 40, Omega: 40 });
    expect(Math.abs(r.productDeriv - Math.PI / 6)).toBeLessThan(1e-7);
    const w = J.uncertaintyJob({ f: 'exp(-t^2)', params: {}, a: -1, b: 1, Omega: 40 });
    expect(w.warnings.some((x) => x.includes('extremos'))).toBe(true);
  });
  it('EDP: calor, ondas y Laplace de punta a punta', () => {
    const h = J.heatJob({ f: 'u(t-0.3)*u(0.6-t)', params: {}, alpha: 1, L: 1, T: 0.05, N: 80, r: 0.4, scheme: 'ftcs', bc: 'dirichlet' });
    expect(h.errFinal).toBeLessThan(5e-3); expect(h.tvMax).toBeLessThanOrEqual(1 + 1e-9);
    const w = J.waveJob({ f: '0.1*(t<0.3 ? t/0.3 : (1-t)/0.7)', g: '0', params: {}, c: 1, L: 1, T: 2, N: 100, nu: 1 });
    expect(w.errFinal).toBeLessThan(1e-13);
    const l = J.laplacePdeJob({ h: 'sin(pi*t)', params: {}, N: 32, method: 'sor', omega: 1.6, tol: 1e-10 });
    expect(l.converged).toBe(true); expect(l.err).toBeLessThan(1e-3);
    expect(() => J.waveJob({ f: '0', g: '0', params: {}, c: -1, L: 1, T: 1, N: 50, nu: 0.5 })).toThrow(/positivos/);
  });
});
