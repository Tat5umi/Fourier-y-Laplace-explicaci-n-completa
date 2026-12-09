import { describe, it, expect } from 'vitest';
import { integrityProblems, layoutGraph, CONCEPTS, UNITS, ancestors, unitIdFromHash } from '../src/curriculum';
import { checkNumber, checkChoices, checkOrder, exerciseCredit, unitMastery, shuffled, parseNumber } from '../src/curriculum/check';
import { bisectSup, stepsFor, SUP_FAMILIES, SEQ_FAMILIES, lastExceedance, SERIES_FAMILIES, partialSums, riemannRearrangement,
  pNorm, pDist, unitSphere, triangleWorst, tentDistances, UC_FAMILIES, deltaFor, modulusOfContinuity, U_FAMILIES, supDistance, integralSimpson, firstUniformN,
  DIFF_FAMILIES, quotientTable, R_FAMILIES, darbouxSums, minDenominator, I_FAMILIES, interchangeStats,
  P_FAMILIES, powerPartial, radiusEstimates, COVER_FAMILIES, greedyCover, FP_FAMILIES, iterateFP, picardExp,
  B_FAMILIES, bernstein, FEJER_FAMILIES, fourierApprox, fejerKernel, dirichletKernel,
  rationalsInUnit, unionLength, coverRationals, cantorStage, L_FAMILIES, layerSum, C_FAMILIES,
  FUB_FAMILIES, iterated, absIntegralAntisym, doubleSeriesOrders, normConstant, sampledRatio, operatorNorms, truncPowerIntegral, holderPowers, pNorm as pN,
  polyInner, polyEval, gramSchmidtMonomials, H_FAMILIES, bestPolyApprox, PV_FAMILIES, parsevalPartial, supErrorFourier,
  lebesgueConstant, gibbsPeak, GIBBS_LIMIT, FT_FAMILIES, numericHat, gaussInversion, truncatedInversion,
  plancherelCheck, HZ_FAMILIES, heisenberg, dftNaive, fftRecursive, cabs, DFT_SIGNALS, dftCoefficients,
  TEST_FNS, deltaAction, derivativeChecks, weakSin, pvAction, nthRoots, cpow, cmul, cdiv, cmod, carg, cexp, HOLO_FAMILIES, directionalQuotients, cauchyRiemann,
  CX_FAMILIES, circleIntegral, circleExact, cauchyFormula, laurentCoef, LAURENT_FAMILIES, taylorInvPartial,
  RES_INTEGRALS, residueAtPole, ARG_FAMILIES, windingOfImage, polyRoots,
  L_FAMILIES_T, laplaceTruncated, BROM_FAMILIES, bromwichTruncated, bromwichResidues,
  CONV_PAIRS, convolveAt, valueLimits, ODE_FAMILIES, picardIterates, gronwallSeparation,
  stepExact, stepRK4, overshootFormula, loopRoots, hurwitz3, neumannErrors, lambdaOnSignApprox, lebesgueAsymptotic,
  jacobiEigen, greenSpectrum, greenKernel, SPEC_FUNCS, spectralReconstruction, SL_PROBLEMS, slEigenvalues, slEigenfunction, robinExact,
  PDE_DATA, sineCoeffs, heatSol, waveSol, dalembert, heatL2, waveEnergy, erfNum, poissonStep, heatStep, poissonLaplacian,
  heatExplicit, amplification, thomas, fem1d, femBar, barExact, barExactD, barFlux,
  rcH, idealStep, sineIntegral, measuredResponse, absIntegral, aliasFreq, shannonCos, windowedSpectrum, peakSidelobe, sincN,
  gaussianNoise, arProcess, welch, ratioStd, arPSD, hilbertFFT, analyticSignal, haarForward, haarInverse, WV_SIGNALS, compressHaar, compressFourier } from '../src/curriculum/experiments';
import { checkNumber as cn } from '../src/curriculum/check';

describe('Sistema pedagógico: integridad', () => {
  it('el mapa y las unidades no tienen problemas', () => { expect(integrityProblems()).toEqual([]); });
  it('la disposición respeta las dependencias (toda flecha baja de capa)', () => {
    const { nodes } = layoutGraph(), L = new Map(nodes.map((n) => [n.id, n.layer]));
    for (const c of CONCEPTS) for (const p of c.prereqs) expect(L.get(p)!).toBeLessThan(L.get(c.id)!);
  });
  it('ancestros en orden topológico', () => {
    const a = ancestors('fourier_l2'); expect(a.indexOf('reales')).toBeLessThan(a.indexOf('sucesiones')); expect(a).toContain('hilbert');
  });
  it('cada ejercicio numérico acepta su propia respuesta y rechaza sus errores típicos', () => {
    for (const u of UNITS) for (const e of u.exercises) if (e.check.type === 'numero') {
      expect(checkNumber(e.check, String(e.check.value)).correct, `${e.id}`).toBe(true);
      for (const m of e.check.misconceptions ?? []) { const v = checkNumber(e.check, String(m.value)); expect(v.correct).toBe(false); expect(v.feedback[0]).toBe(m.feedback); }
    }
  });
  it('cada ejercicio de orden acepta el orden correcto y rechaza la permutación mostrada', () => {
    for (const u of UNITS) for (const e of u.exercises) if (e.check.type === 'orden') {
      const n = e.check.steps.length; expect(checkOrder(e.check.steps, [...Array(n).keys()], '').correct).toBe(true);
      expect(checkOrder(e.check.steps, shuffled(n, 7), '').correct).toBe(false);
    }
  });
});

describe('Correctores y dominio', () => {
  it('lee expresiones numéricas', () => { expect(parseNumber('(3+sqrt(13))/2')).toBeCloseTo((3 + Math.sqrt(13)) / 2, 12); expect(parseNumber('3/2')).toBe(1.5); expect(() => parseNumber('x+1')).toThrow(); });
  it('opción múltiple: señala lo que sobra y lo que falta', () => {
    const o = [{ text: 'a', correct: true, feedback: 'A' }, { text: 'b', correct: false, feedback: 'B' }, { text: 'c', correct: true, feedback: 'C' }];
    expect(checkChoices(o, [0, 2], false).correct).toBe(true);
    const v = checkChoices(o, [0, 1], false); expect(v.correct).toBe(false); expect(v.feedback.join(' ')).toMatch(/Sobra «b».*Falta «c»/);
  });
  it('crédito: pistas restan, ver la solución anula, autoevaluación vale la mitad', () => {
    const base = { exerciseId: 'x', unitId: 'u', at: 0 };
    expect(exerciseCredit([{ ...base, correct: true, hints: 0, sawSolution: false }])).toBe(1);
    expect(exerciseCredit([{ ...base, correct: true, hints: 2, sawSolution: false }])).toBe(0.6);
    expect(exerciseCredit([{ ...base, correct: true, hints: 0, sawSolution: true }])).toBe(0);
    expect(exerciseCredit([{ ...base, correct: false, hints: 0, sawSolution: false, self: 1 }])).toBe(0.5);
  });
  it('abrir una unidad no da dominio; resolver todo sí', () => {
    const u = UNITS[0], ex = u.exercises.map((e) => ({ id: e.id, skill: e.skill, difficulty: e.difficulty }));
    expect(unitMastery(ex, []).mastered).toBe(false);
    const all = u.exercises.map((e) => ({ exerciseId: e.id, unitId: u.id, correct: e.check.type !== 'autoevaluacion', hints: 0, sawSolution: false, self: e.check.type === 'autoevaluacion' ? 1 : undefined, at: 0 }));
    const m = unitMastery(ex, all); expect(m.mastered).toBe(true); expect(m.proofs).toBeGreaterThan(0);
  });
});

describe('Experimentos de las unidades', () => {
  it('bisección del supremo: encierra el valor y usa los pasos previstos', () => {
    for (const f of SUP_FAMILIES) { const h = bisectSup(f.isUpper, f.lo, f.hi, 40), last = h[h.length - 1]; expect(last.lo).toBeLessThanOrEqual(f.sup + 1e-15); expect(last.hi).toBeGreaterThanOrEqual(f.sup - 1e-15); expect(last.hi - last.lo).toBeLessThan(1e-11); }
    expect(stepsFor(1, 1e-6)).toBe(20);
  });
  it('N(ε) teórico es suficiente: el último índice fuera de la banda es menor', () => {
    for (const s of SEQ_FAMILIES) if (s.Nth && s.limit !== null) for (const eps of [0.1, 0.01, 1e-3]) expect(lastExceedance(s.a, s.limit, eps, 20000)).toBeLessThan(s.Nth(eps));
    const r = SEQ_FAMILIES.find((s) => s.id === 'racional')!; expect(r.Nth!(1e-3)).toBe(4253); expect(lastExceedance(r.a, 1.5, 1e-3, 10000)).toBe(4252);
  });
  it('armónica: H₂ₙ − Hₙ ≥ 1/2', () => { const H = SEQ_FAMILIES.find((s) => s.id === 'armonica')!.a; for (const n of [10, 100, 1000]) expect(H(2 * n) - H(n)).toBeGreaterThanOrEqual(0.5); });
  it('Leibniz: |ln 2 − sₙ| ≤ 1/(n+1)', () => { const s = partialSums(SERIES_FAMILIES[3].term, 2000); s.forEach((v, i) => expect(Math.abs(Math.LN2 - v)).toBeLessThanOrEqual(1 / (i + 2) + 1e-15)); });
  it('Riemann: la reordenación se acerca al objetivo con error ≤ último término', () => {
    for (const x of [-1, 0, 1.5 * Math.LN2, 2]) { const r = riemannRearrangement(x, 200000); const k = r.sums.length - 1; expect(Math.abs(r.sums[k] - x)).toBeLessThanOrEqual(r.bound[k] + 1e-12); r.sums.forEach((v, i) => { if (Number.isFinite(r.bound[i])) expect(Math.abs(v - x)).toBeLessThanOrEqual(r.bound[i] + 1e-12); }); }
  });
});

describe('Fase VII: métricos, continuidad, convergencia uniforme', () => {
  it('las tres unidades nuevas están registradas y completas', () => {
    for (const id of ['metricos', 'continuidad', 'conv_uniforme']) expect(UNITS.some((u) => u.id === id)).toBe(true);
    expect(integrityProblems()).toEqual([]);
  });
  it('normas p: equivalencias en ℝⁿ y bolas unidad', () => {
    const v = [3, -4, 0];
    expect(pNorm(v, 1)).toBe(7); expect(pNorm(v, 2)).toBe(5); expect(pNorm(v, Infinity)).toBe(4);
    for (let k = 0; k < 200; k++) { const u = [Math.sin(k), Math.cos(3 * k), Math.sin(7 * k + 1)];
      expect(pNorm(u, Infinity)).toBeLessThanOrEqual(pNorm(u, 2) + 1e-15); expect(pNorm(u, 2)).toBeLessThanOrEqual(pNorm(u, 1) + 1e-15); expect(pNorm(u, 1)).toBeLessThanOrEqual(3 * pNorm(u, Infinity) + 1e-15); }
    for (const p of [0.5, 1, 2, Infinity]) { const b = unitSphere(p, 73); b.xs.forEach((x, i) => expect(pNorm([x, b.ys[i]], p)).toBeCloseTo(1, 12)); }
  });
  it('triangular: violada para p = 1/2 (cociente 2), respetada en la rejilla para p ≥ 1', () => {
    const w = triangleWorst(0.5); expect(w.ratio).toBeCloseTo(2, 12);
    expect(pDist([0, 0], [1, 1], 0.5)).toBeCloseTo(4, 12);
    for (const p of [1, 1.5, 2, 4, Infinity]) expect(triangleWorst(p).ratio).toBeLessThanOrEqual(1 + 1e-12);
  });
  it('tiendas: d₁ = 1/n, d₂ = √(2/(3n)), d∞ = 1', () => {
    for (const n of [2, 8, 50, 200]) { const d = tentDistances(n); expect(d.d1).toBeCloseTo(1 / n, 4); expect(d.d2).toBeCloseTo(Math.sqrt(2 / (3 * n)), 3); expect(d.dInf).toBe(1); }
  });
  it('δ(ε) medido coincide con el exacto donde hay fórmula', () => {
    for (const f of UC_FAMILIES.filter((u) => u.deltaExact)) for (const a of [0.1, 0.01]) for (const eps of [0.5, 0.1, 0.01]) {
      const [lo, hi] = f.dom(a), d = deltaFor(f.f, lo, hi, eps).delta, ex = f.deltaExact!(eps, a);
      expect(Math.abs(d - ex) / ex).toBeLessThan(1e-6);
    }
  });
  it('1/x y sin(1/x): δ(ε) → 0 al acercarse a 0; x·sin(1/x): no', () => {
    const at = (id: string, a: number) => { const f = UC_FAMILIES.find((u) => u.id === id)!; const [lo, hi] = f.dom(a); return deltaFor(f.f, lo, hi, 0.1).delta; };
    expect(at('inv', 0.01)).toBeLessThan(at('inv', 0.1) / 50);
    expect(at('sin1x', 0.01)).toBeLessThan(at('sin1x', 0.1) / 20);
    expect(at('xsin1x', 0.005)).toBeGreaterThan(0.5 * at('xsin1x', 0.05));
    expect(modulusOfContinuity(Math.sqrt, 0, 1, 0.04)).toBeCloseTo(0.2, 10);
  });
  it('convergencia uniforme: supremo medido = exacto (cuando se alcanza) e integrales', () => {
    for (const f of U_FAMILIES) for (const n of [1, 3, 10, 40]) { const m = supDistance(f, n, 20001), ex = f.supExact(n);
      if (f.supAttained) expect(Math.abs(m - ex) / ex).toBeLessThan(2e-3); else expect(m).toBeLessThanOrEqual(ex); }
    const ap = U_FAMILIES.find((u) => u.id === 'apostol2')!;
    for (const n of [1, 10, 100]) expect(integralSimpson((x) => ap.fn(n, x), 0, 1, 20001)).toBeCloseTo(ap.intExact!(n), 6);
    expect(ap.intExact!(10)).toBeCloseTo(100 / 132, 12);
    expect(firstUniformN(U_FAMILIES.find((u) => u.id === 'xn09')!, 0.01)).toBe(44);
    expect(firstUniformN(U_FAMILIES.find((u) => u.id === 'joroba')!, 0.1)).toBeNull();
  });
  it('los correctores reconocen las respuestas y los errores típicos de los ejercicios numéricos', () => {
    for (const u of UNITS.filter((x) => ['metricos', 'continuidad', 'conv_uniforme'].includes(x.id))) for (const e of u.exercises) if (e.check.type === 'numero') {
      expect(cn(e.check, String(e.check.value)).correct).toBe(true);
      for (const m of e.check.misconceptions ?? []) { const v = cn(e.check, String(m.value)); expect(v.correct).toBe(false); expect(v.feedback).toEqual([m.feedback]); }
    }
  });
});

describe('Fase VII: derivada, Riemann, intercambio', () => {
  it('las unidades están registradas y el mapa sigue íntegro', () => {
    for (const id of ['derivada', 'riemann', 'intercambio']) expect(UNITS.some((u) => u.id === id)).toBe(true);
    expect(integrityProblems()).toEqual([]);
  });
  it('cociente incremental: truncamiento O(h), centrado O(h²), redondeo para h pequeño', () => {
    const sen = DIFF_FAMILIES.find((d) => d.id === 'sen')!, tab = quotientTable(sen);
    const e = (v: number) => Math.abs(v - Math.cos(1));
    expect(e(tab[2].fwd) / (Math.sin(1) / 2 * 1e-3)).toBeCloseTo(1, 2);
    expect(e(tab[2].ctr)).toBeLessThan(2e-7);
    const best = tab.reduce((m, r, i) => (e(r.fwd) < e(tab[m].fwd) ? i : m), 0);
    expect(best + 1).toBeGreaterThanOrEqual(7); expect(best + 1).toBeLessThanOrEqual(9);
    expect(e(tab[14].fwd)).toBeGreaterThan(e(tab[7].fwd));
    const abs = quotientTable(DIFF_FAMILIES.find((d) => d.id === 'abs')!);
    for (const r of abs) { expect(r.fwd).toBe(1); expect(r.bwd).toBe(-1); expect(r.ctr).toBe(0); }
  });
  it('Darboux: U − L = 1/n para x² y el escalón; Dirichlet U − L = 1; Thomae U → 0', () => {
    const by = (id: string) => R_FAMILIES.find((r) => r.id === id)!;
    for (const n of [1, 4, 37, 100]) { const d = darbouxSums(by('cuad'), n); expect(d.U - d.L).toBeCloseTo(1 / n, 12); }
    const d4 = darbouxSums(by('cuad'), 4); expect(d4.U).toBeCloseTo(30 / 64, 14); expect(d4.L).toBeCloseTo(14 / 64, 14);
    for (const n of [3, 10, 101]) { const d = darbouxSums(by('salto'), n); expect(d.U - d.L).toBeCloseTo(1 / n, 12); expect(d.L).toBeLessThanOrEqual(1 - Math.SQRT1_2); expect(d.U).toBeGreaterThanOrEqual(1 - Math.SQRT1_2); }
    for (const n of [1, 10, 100]) { const d = darbouxSums(by('dirichlet'), n); expect(d.U - d.L).toBeCloseTo(1, 12); }
    expect(darbouxSums(by('thomae'), 4).U).toBeCloseTo(0.75, 14);
    expect(darbouxSums(by('thomae'), 1000).U).toBeLessThan(0.05);
    const s = darbouxSums(by('sen'), 1000); expect(s.L).toBeLessThan(2); expect(s.U).toBeGreaterThan(2); expect(s.U - s.L).toBeLessThan(0.01);
    expect(minDenominator(0.26, 0.3)).toBe(7); expect(minDenominator(0.25, 0.5)).toBe(2); expect(minDenominator(0.3, 0.32)).toBe(10); expect(minDenominator(0.301, 0.32)).toBe(13);
  });
  it('intercambio: supremos e integrales exactos frente a los medidos', () => {
    for (const f of I_FAMILIES) for (const n of [2, 10, 40]) {
      const st = interchangeStats(f, n, 20001);
      expect(st.integral).toBeCloseTo(f.intN(n), 6);
      if (f.id !== 'xn') expect(Math.abs(st.supF - f.supF(n)) / f.supF(n)).toBeLessThan(5e-3);
      if (f.supD && f.id !== 'lorentz') expect(Math.abs(st.supD - f.supD(n)) / f.supD(n)).toBeLessThan(5e-3);
    }
    const lz = I_FAMILIES.find((f) => f.id === 'lorentz')!; expect(interchangeStats(lz, 5, 20001).supD).toBeGreaterThan(0.99);
    expect(lz.supF(5)).toBe(0.1);
  });
});

describe('Fase VII: potencias, compacidad, completitud', () => {
  it('unidades registradas, mapa íntegro y correctores numéricos coherentes', () => {
    for (const id of ['potencias', 'compacidad', 'completitud']) expect(UNITS.some((u) => u.id === id)).toBe(true);
    expect(integrityProblems()).toEqual([]);
    for (const u of UNITS.filter((x) => ['potencias', 'compacidad', 'completitud', 'derivada', 'riemann', 'intercambio'].includes(x.id))) for (const e of u.exercises) if (e.check.type === 'numero') {
      expect(cn(e.check, String(e.check.value)).correct).toBe(true);
      for (const m of e.check.misconceptions ?? []) expect(cn(e.check, String(m.value)).correct).toBe(false);
    }
  });
  it('series de potencias: sumas parciales y radios', () => {
    for (const f of P_FAMILIES) for (const x of [0.3, -0.5, 0.7]) expect(powerPartial(f, 400, x)).toBeCloseTo(f.f(x), 10);
    const by = (id: string) => P_FAMILIES.find((p) => p.id === id)!;
    expect(radiusEstimates(by('geo'), 50).ratio).toBe(1);
    expect(radiusEstimates(by('atan'), 201).ratio).toBeCloseTo(1, 1);
    expect(radiusEstimates(by('lorentz'), 40).ratio).toBe(1);
    expect(radiusEstimates(by('exp'), 30).ratio).toBeCloseTo(30, 9);
    // Abel: ln(1 + x) en x = 1, error ≈ 1/(2N)
    expect(Math.abs(powerPartial(by('log'), 1000, 1) - Math.LN2)).toBeLessThan(1e-3);
    expect(Math.abs(powerPartial(by('geo'), 20, 0.5) - 2)).toBeCloseTo(2 ** -20, 15);
  });
  it('recubrimientos voraces: compacto ⇒ número estable; (0, 1] ⇒ crece como log₃(1/ε)', () => {
    const by = (id: string) => COVER_FAMILIES.find((c) => c.id === id)!;
    expect(greedyCover(by('const')).balls.length).toBe(6);
    const n = [2, 4, 6].map((k) => greedyCover(by('prop'), 10 ** -k).balls.length);
    expect(n[1] - n[0]).toBeGreaterThanOrEqual(3); expect(n[2] - n[1]).toBeGreaterThanOrEqual(3);
    for (const k of [2, 4, 6]) expect(greedyCover(by('prop2'), 10 ** -k).balls.length).toBe(4);
    expect(greedyCover(by('recta')).balls.length).toBe(26);
    for (const f of COVER_FAMILIES) { const g = greedyCover(f, 1e-3); expect(g.complete).toBe(true);
      const lo = f.open ? f.a + 1e-3 : f.a; for (let i = 0; i <= 200; i++) { const x = lo + ((f.b - lo) * i) / 200; expect(g.balls.some(([c, r]) => Math.abs(x - c) < r)).toBe(true); } }
  });
  it('punto fijo: Banach, iteraciones reales y Picard', () => {
    const cos = FP_FAMILIES.find((f) => f.id === 'cos')!, xs = iterateFP(cos, 100);
    const first = xs.findIndex((x) => Math.abs(x - cos.fixed!) < 1e-6); expect(first).toBe(32);
    const c = Math.abs(xs[1] - xs[0]); xs.forEach((x, n) => expect(Math.abs(x - cos.fixed!)).toBeLessThanOrEqual((cos.alpha! ** n / (1 - cos.alpha!)) * c + 1e-15));
    expect(iterateFP(FP_FAMILIES.find((f) => f.id === 'babilonia')!, 6)[6]).toBeCloseTo(Math.SQRT2, 15);
    expect(iterateFP(FP_FAMILIES.find((f) => f.id === 'mitad')!, 60)[60]).toBeLessThan(1e-17);
    const deb = iterateFP(FP_FAMILIES.find((f) => f.id === 'debil')!, 2000); expect(deb[2000] / Math.sqrt(2 * 2000)).toBeCloseTo(1, 1);
    const e = picardExp(0.5, 6);
    for (let k = 0; k <= 5; k++) { const bound = (0.5 ** (k + 1) / [1, 1, 2, 6, 24, 120, 720][k + 1]) * Math.exp(0.5); expect(e[k]).toBeLessThanOrEqual(bound * 1.0001); expect(e[k]).toBeGreaterThan(bound / Math.exp(0.5) * 0.99); }
  });
});

describe('Fase VII: densidad y aproximación', () => {
  it('unidad registrada y mapa íntegro', () => { expect(UNITS.some((u) => u.id === 'densidad')).toBe(true); expect(integrityProblems()).toEqual([]); });
  it('núcleo de Fejér: positivo, integral 1, cola O(1/N); Dirichlet: integral 1 y ∫|D| creciente', () => {
    const integ = (g: (x: number) => number) => integralSimpson(g, -Math.PI, Math.PI, 20001) / (2 * Math.PI);
    for (const N of [1, 5, 20]) { expect(integ((x) => fejerKernel(N, x))).toBeCloseTo(1, 6); expect(integ((x) => dirichletKernel(N, x))).toBeCloseTo(1, 6); }
    for (let i = 0; i <= 1000; i++) expect(fejerKernel(17, -Math.PI + (2 * Math.PI * i) / 1000)).toBeGreaterThanOrEqual(0);
    const tail = (N: number) => integralSimpson((x) => fejerKernel(N, x), 0.5, Math.PI, 4001); expect(tail(80)).toBeLessThan(tail(20) / 3);
    const L = (N: number) => integ((x) => Math.abs(dirichletKernel(N, x))); expect(L(64) - L(8)).toBeGreaterThan(0.6);
    // Fejér = media de las sumas parciales de Dirichlet
    const x = 0.7; expect(fejerKernel(6, x)).toBeCloseTo([0, 1, 2, 3, 4, 5].reduce((s, k) => s + dirichletKernel(k, x), 0) / 6, 12);
  });
  it('Fejér: sin Gibbs y convergencia uniforme para |x|; Gibbs ≈ 1,179 para Sₙ', () => {
    const sq = FEJER_FAMILIES.find((f) => f.id === 'cuadrada')!, tri = FEJER_FAMILIES.find((f) => f.id === 'triangulo')!;
    const xs = Array.from({ length: 4001 }, (_, i) => -Math.PI + (2 * Math.PI * i) / 4000);
    const maxS = Math.max(...xs.map((x) => fourierApprox(sq, 201, x, false))), maxC = Math.max(...xs.map((x) => fourierApprox(sq, 201, x, true)));
    expect(maxS).toBeCloseTo(1.17898, 2); expect(maxC).toBeLessThanOrEqual(1);
    const err = (N: number, c: boolean) => Math.max(...xs.map((x) => Math.abs(fourierApprox(tri, N, x, c) - Math.abs(x))));
    expect(err(64, true)).toBeLessThan(err(16, true) / 2.5); expect(err(64, false)).toBeLessThan(err(16, false) / 3);
    expect(fourierApprox(tri, 400, 1, false)).toBeCloseTo(1, 3);
  });
  it('Bernstein: x² exacto, pico ≈ 1/√(2πn)', () => {
    const sq = B_FAMILIES.find((f) => f.id === 'cuad')!, pk = B_FAMILIES.find((f) => f.id === 'pico')!;
    for (const n of [1, 10, 100]) for (const x of [0.1, 0.5, 0.83]) expect(bernstein(sq.f, n, x)).toBeCloseTo(x * x + (x * (1 - x)) / n, 12);
    for (const n of [100, 400]) expect(bernstein(pk.f, n, 0.5) * Math.sqrt(2 * Math.PI * n)).toBeCloseTo(1, 1);
    expect(bernstein(sq.f, 2000, 0.999)).toBeCloseTo(0.999 ** 2 + 0.999 * 0.001 / 2000, 10);
  });
});

describe('Fase VII: medida y Lebesgue', () => {
  it('unidades registradas, mapa íntegro, correctores numéricos coherentes', () => {
    for (const id of ['medida', 'lebesgue', 'convergencia_lebesgue']) expect(UNITS.some((u) => u.id === id)).toBe(true);
    expect(integrityProblems()).toEqual([]);
    for (const u of UNITS.filter((x) => ['medida', 'lebesgue', 'convergencia_lebesgue', 'densidad'].includes(x.id))) for (const e of u.exercises) if (e.check.type === 'numero') {
      expect(cn(e.check, String(e.check.value)).correct).toBe(true);
      for (const m of e.check.misconceptions ?? []) expect(cn(e.check, String(m.value)).correct).toBe(false);
    }
  });
  it('racionales, uniones y Cantor', () => {
    const q = rationalsInUnit(12); expect(q.slice(0, 7)).toEqual([0, 1, 1 / 2, 1 / 3, 2 / 3, 1 / 4, 3 / 4]); expect(new Set(rationalsInUnit(500)).size).toBe(500);
    expect(unionLength([[0, 1], [0.5, 2], [3, 4]])).toBeCloseTo(3, 14); expect(unionLength([[-1, 0.2], [0.9, 5]], 0, 1)).toBeCloseTo(0.3, 14);
    for (const eps of [0.1, 0.01]) { const iv = coverRationals(eps, 1000); expect(unionLength(iv)).toBeLessThan(eps); expect(unionLength(iv, 0, 1)).toBeLessThan(eps); }
    for (const n of [0, 3, 8]) { const c = cantorStage(n); expect(c.length).toBe(2 ** n); expect(unionLength(c)).toBeCloseTo((2 / 3) ** n, 12); }
    // 1/4 está en el Cantor: pertenece a algún intervalo de cada etapa
    for (const n of [1, 5, 10]) expect(cantorStage(n).some(([a, b]) => a <= 0.25 && 0.25 <= b)).toBe(true);
  });
  it('capas de Lebesgue: Σ h λ(kh) → ∫f, también para funciones no acotadas', () => {
    for (const f of L_FAMILIES) { const Y = f.bounded ? 1 : 1e4; const S = layerSum(f, 1e-3, Math.round(Y / 1e-3));
      const tailOK = f.id === 'raiz' ? 1 / Y : f.id === 'log' ? Math.exp(-Y) : 0;
      expect(Math.abs(S + tailOK - f.integral)).toBeLessThan(2e-3); }
    for (const f of L_FAMILIES) for (let y = 0.05; y < 3; y += 0.37) { if (f.id === 'dirichlet') continue; const N = 200000; let c = 0; for (let i = 0; i < N; i++) if (f.f((i + 0.5) / N) > y) c++; expect(c / N).toBeCloseTo(f.dist(y), 3); }
  });
  it('teoremas de convergencia: integrales y envolventes exactas', () => {
    for (const f of C_FAMILIES) for (const n of [1, 2, 7, 20]) {
      const N = 400000, h = (f.b - f.a) / N; let I = 0, E = 0;
      for (let i = 0; i < N; i++) { const x = f.a + (i + 0.5) * h; I += f.fn(n, x) * h; let m = -Infinity; for (let k = 1; k <= n; k++) m = Math.max(m, f.fn(k, x)); E += m * h; }
      if (f.id !== 'levi') expect(I).toBeCloseTo(f.intN(n), 2);
      expect(E).toBeCloseTo(f.envelope(n)!, 2);
    }
    const pico = C_FAMILIES.find((c) => c.id === 'pico')!; expect(pico.envelope(10)).toBeCloseTo(7381 / 2520, 12);
  });
});

describe('Fase VII: Fubini, normados, Lᵖ', () => {
  it('unidades registradas, mapa íntegro, correctores numéricos coherentes', () => {
    for (const id of ['fubini', 'normados', 'lp']) expect(UNITS.some((u) => u.id === id)).toBe(true);
    expect(integrityProblems()).toEqual([]);
    for (const u of UNITS.filter((x) => ['fubini', 'normados', 'lp'].includes(x.id))) for (const e of u.exercises) if (e.check.type === 'numero') {
      expect(cn(e.check, String(e.check.value)).correct).toBe(true);
      for (const m of e.check.misconceptions ?? []) expect(cn(e.check, String(m.value)).correct).toBe(false);
    }
  });
  it('Fubini: iteradas exactas, interiores comprobadas numéricamente, ∫∫|f| ≈ ln(1/δ)', () => {
    for (const f of FUB_FAMILIES) { expect(iterated(f, 'yx')).toBeCloseTo(f.iterYX, 6); expect(iterated(f, 'xy')).toBeCloseTo(f.iterXY, 6);
      for (const x of [0.3, 0.8]) { const xx = f.a + (f.b - f.a) * x; expect(integralSimpson((y) => f.f(xx, y), f.a, f.b, 20001)).toBeCloseTo(f.innerY(xx), 4); expect(integralSimpson((y) => f.f(y, xx), f.a, f.b, 20001)).toBeCloseTo(f.innerX(xx), 4); } }
    const d = absIntegralAntisym(1e-4) - absIntegralAntisym(1e-2); expect(d).toBeCloseTo(Math.log(100), 2);
    for (const N of [1, 5, 50]) expect(doubleSeriesOrders(N)).toEqual({ rowsFirst: 0, colsFirst: 1 });
  });
  it('normas: constantes exactas, nunca superadas por el muestreo y alcanzadas en (1, …, 1)', () => {
    for (const [p, q] of [[1, 2], [1, Infinity], [2, Infinity], [1.5, 4], [2, 1]] as [number, number][]) for (const n of [2, 5, 16]) {
      const C = normConstant(p, q, n), S = sampledRatio(p, q, n, 500); expect(S).toBeLessThanOrEqual(C * (1 + 1e-12)); if (p < q) expect(pN(Array(n).fill(1), p) / pN(Array(n).fill(1), q)).toBeCloseTo(C, 12); }
    const o = operatorNorms([[1, 2], [0, 1]]); expect(o.n1).toBe(3); expect(o.ninf).toBe(3); expect(o.n2).toBeCloseTo(1 + Math.SQRT2, 12);
    expect(o.s2).toBeCloseTo(o.n2, 4); expect(o.s1).toBeCloseTo(o.n1, 4); expect(o.sinf).toBeCloseTo(o.ninf, 4);
  });
  it('Lᵖ: integrales truncadas exactas y Hölder', () => {
    for (const [a, p] of [[0.5, 1], [1 / 3, 2], [0.5, 2], [0.75, 2]] as [number, number][]) for (const n of [3, 50]) {
      const N = 400000; let s = 0; for (let i = 0; i < N; i++) { const x = (i + 0.5) / N; s += Math.min(n, x ** -a) ** p / N; }
      expect(truncPowerIntegral(a, p, n) / s).toBeCloseTo(1, 2); }
    expect(truncPowerIntegral(0.5, 1, 10)).toBeCloseTo(1.9, 12);
    expect(truncPowerIntegral(0.5, 2, 1e6)).toBeCloseTo(1 + 2 * Math.log(1e6), 9);
    const h = holderPowers(0.25, 0.25, 2); expect(h.lhs).toBeCloseTo(h.rhs, 12);
    for (const [a, b, p] of [[0.1, 0.4, 1.5], [0.25, 0.1, 3], [0, 0.4, 1.25]]) { const r = holderPowers(a, b, p); if (r.valid) expect(r.lhs).toBeLessThanOrEqual(r.rhs * (1 + 1e-12)); }
  });
});

describe('fase VII: Hilbert y Fourier en L²', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('Gram–Schmidt sobre monomios da una base ortonormal proporcional a Legendre', () => {
    const b = gramSchmidtMonomials(8);
    for (let i = 0; i < b.length; i++) for (let j = 0; j <= i; j++) expect(polyInner(b[i], b[j])).toBeCloseTo(i === j ? 1 : 0, 9);
    // e₂ ∝ (3x² − 1)/2 y e₂ = √(5/2)·P₂
    const e2 = b[2]; expect(e2[1]).toBeCloseTo(0, 12); expect(e2[2] / e2[0]).toBeCloseTo(-3, 9);
    expect(polyEval(e2, 1)).toBeCloseTo(Math.sqrt(5 / 2), 9);
    expect(polyEval(b[3], 1)).toBeCloseTo(Math.sqrt(7 / 2), 9);
  });
  it('mejor aproximación: Bessel, error decreciente y valores exactos', () => {
    const exp = H_FAMILIES.find((h) => h.id === 'exp')!;
    const e1 = bestPolyApprox(exp, 1).err2, e = Math.E;
    expect(e1).toBeCloseTo((e * e - e ** -2) / 2 - (e - 1 / e) ** 2 / 2 - 6 / e ** 2, 6);
    for (const f of H_FAMILIES) { let prev = Infinity; for (const n of [0, 1, 2, 4, 8]) { const r = bestPolyApprox(f, n).err2; expect(r).toBeLessThanOrEqual(prev + 1e-9); expect(r).toBeGreaterThanOrEqual(0); prev = r; } }
    // la proyección es mejor que Taylor en L²
    const taylor1 = integralSimpson((x) => (Math.exp(x) - 1 - x) ** 2, -1, 1, 4001);
    expect(e1).toBeLessThan(taylor1); expect(taylor1).toBeCloseTo(0.12120453525, 6);
    // |x|: la proyección de grado 0 es la media 1/2, error 2/3 − 1/2
    expect(bestPolyApprox(H_FAMILIES.find((h) => h.id === 'abs')!, 0).err2).toBeCloseTo(2 / 3 - 0.5, 6);
    // la aproximación numérica coincide con la fórmula del error
    const b3 = bestPolyApprox(exp, 3); expect(integralSimpson((x) => (Math.exp(x) - b3.approx(x)) ** 2, -1, 1, 8001)).toBeCloseTo(b3.err2, 7);
  });
  it('Parseval: ζ(2), π²/8, π⁴/96 y ζ(4); tasas del error', () => {
    for (const f of PV_FAMILIES) { const r = parsevalPartial(f, 200000); expect(Math.abs(r.err2)).toBeLessThan(1e-4); }
    const sierra = PV_FAMILIES.find((p) => p.id === 'sierra')!; expect(parsevalPartial(sierra, 10).err2).toBeCloseTo(0.19033, 4);
    const tri = PV_FAMILIES.find((p) => p.id === 'triangulo')!, par = PV_FAMILIES.find((p) => p.id === 'parabola')!;
    // tasa N^{-3} para el error cuadrático de las continuas, N^{-1} para las discontinuas
    expect(parsevalPartial(par, 100).err2 * 100 ** 3).toBeCloseTo(8 / 3, 1);
    expect(parsevalPartial(sierra, 1000).err2 * 1000).toBeCloseTo(2, 2);
    expect(parsevalPartial(tri, 0).sum).toBeCloseTo(Math.PI ** 2 / 4, 12);
  });
  it('sumas parciales reales coinciden con las funciones y Gibbs no desaparece', () => {
    for (const f of PV_FAMILIES) {
      const x = 1.1, N = 4000; expect(f.S(N, x)).toBeCloseTo(f.f(x), f.continuous ? 6 : 3);
      // la norma L² de S_N (Simpson) coincide con la suma parcial de Parseval
      const n2 = integralSimpson((t) => f.S(12, t) ** 2, -Math.PI, Math.PI, 4001) / (2 * Math.PI);
      expect(n2).toBeCloseTo(parsevalPartial(f, 12).sum, 5);
    }
    const sq = PV_FAMILIES.find((p) => p.id === 'cuadrada')!, tri = PV_FAMILIES.find((p) => p.id === 'triangulo')!;
    expect(supErrorFourier(sq, 64)).toBeGreaterThan(0.5); expect(supErrorFourier(sq, 256)).toBeGreaterThan(0.5);
    expect(supErrorFourier(tri, 256)).toBeLessThan(0.01);
  });
  it('el enrutador reconoce todas las unidades, incluidas las que llevan dígitos', () => {
    for (const u of UNITS) expect(unitIdFromHash('#/u/' + u.id + '?ver=x')).toBe(u.id);
    for (const c of CONCEPTS) expect(unitIdFromHash('#/u/' + c.id)).toBe(c.id);
  });
  it('respuestas de los ejercicios numéricos', () => {
    expect(cn(ex('hilbert', 'h-e3').check as any, '0.27').correct).toBe(true);
    expect(cn(ex('hilbert', 'h-e6').check as any, '0.0527').correct).toBe(true);
    expect(cn(ex('hilbert', 'h-e6').check as any, '0.8647').correct).toBe(false);
    expect(cn(ex('fourier_l2', 'fl-e3').check as any, '1.0147').correct).toBe(true);
    expect(cn(ex('fourier_l2', 'fl-e3').check as any, '1.0823').correct).toBe(false);
    expect(cn(ex('fourier_l2', 'fl-e6').check as any, '0.1903').correct).toBe(true);
    expect(cn(ex('fourier_l2', 'fl-e6').check as any, '0.0952').correct).toBe(false);
  });
});

describe('fase VII: núcleos y transformada en L¹', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('constantes de Lebesgue: valores exactos, cota inferior y crecimiento logarítmico', () => {
    expect(lebesgueConstant(0)).toBeCloseTo(1, 8);
    expect(lebesgueConstant(1)).toBeCloseTo(1 / 3 + (2 * Math.sqrt(3)) / Math.PI, 6);
    for (const n of [1, 5, 20, 100]) expect(lebesgueConstant(n)).toBeGreaterThanOrEqual((4 / Math.PI ** 2) * Math.log(n + 1));
    expect(lebesgueConstant(160) - lebesgueConstant(80)).toBeCloseTo((4 / Math.PI ** 2) * Math.log(2), 2);
  });
  it('Gibbs: el pico tiende a (2/π)Si(π) y está en π/(N+1)', () => {
    expect(GIBBS_LIMIT).toBeCloseTo(1.1789797444721674, 9);
    const g = gibbsPeak(401); expect(g.peak).toBeCloseTo(GIBBS_LIMIT, 4); expect(g.at).toBeCloseTo(Math.PI / 402, 3);
    expect(gibbsPeak(101).peak).toBeGreaterThan(1.178);
  });
  it('transformadas exactas coinciden con la cuadratura; f̂(0) = ∫f', () => {
    for (const f of FT_FAMILIES) for (const xi of [0, 0.3, 1.7, 5]) expect(Math.abs(numericHat(f, xi) - f.hat(xi))).toBeLessThan(1e-4);
    for (const f of FT_FAMILIES) expect(f.hat(0)).toBeCloseTo(numericHat(f, 0), 4);
    // teorema de convolución: triángulo = caja ∗ caja
    const box = FT_FAMILIES[0], tri = FT_FAMILIES[1];
    for (const xi of [0.2, 1.3, 2.7]) expect(tri.hat(xi)).toBeCloseTo(box.hat(xi) ** 2, 12);
  });
  it('inversión: Gauss da f en puntos de continuidad y ½ en el salto; la truncada tiene Gibbs', () => {
    const [box, tri, , gauss] = FT_FAMILIES;
    expect(gaussInversion(box, 0.5, 1e-3)).toBeCloseTo(0.5, 6);
    expect(gaussInversion(box, 0, 1e-4)).toBeCloseTo(1, 6);
    expect(gaussInversion(tri, 0.3, 1e-4)).toBeCloseTo(0.7, 2);
    // f ∗ K_δ explícita para la gaussiana
    expect(gaussInversion(gauss, 0.7, 0.5)).toBeCloseTo(Math.exp((-Math.PI * 0.49) / 1.5) / Math.sqrt(1.5), 10);
    expect(truncatedInversion(box, 0.5, 80)).toBeCloseTo(0.5, 2);
    expect(truncatedInversion(box, 0, 5)).toBeCloseTo((2 / Math.PI) * 1.6339648461, 5);
    let m = 0; for (let i = 0; i <= 400; i++) m = Math.max(m, truncatedInversion(box, 0.4 + i * 0.00025, 40, 20001));
    expect(m).toBeGreaterThan(1.07);
  });
  it('respuestas de los ejercicios numéricos', () => {
    expect(cn(ex('nucleos', 'nu-e3').check as any, '1.436').correct).toBe(true);
    expect(cn(ex('nucleos', 'nu-e3').check as any, '1').correct).toBe(false);
    expect(cn(ex('nucleos', 'nu-e6').check as any, '1.179').correct).toBe(true);
    expect(cn(ex('nucleos', 'nu-e6').check as any, '1.852').correct).toBe(false);
    expect(cn(ex('transformada_l1', 'tf-e3').check as any, '0.1843').correct).toBe(true);
    expect(cn(ex('transformada_l1', 'tf-e3').check as any, '1.6').correct).toBe(false);
    expect(cn(ex('transformada_l1', 'tf-e6').check as any, '1.0402').correct).toBe(true);
  });
});

describe('fase VII: Plancherel y DFT', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('Plancherel: la energía espectral converge a la temporal con colas 1/R y 1/R³', () => {
    const [box, tri, ex1, gauss] = FT_FAMILIES;
    expect(plancherelCheck(box, 50).energy).toBeCloseTo(1, 4);
    expect(plancherelCheck(box, 50).tail).toBeCloseTo(1 / (Math.PI ** 2 * 50), 4);
    expect(plancherelCheck(tri, 5).energy).toBeCloseTo(2 / 3, 10);
    expect(Math.abs(plancherelCheck(tri, 50).tail)).toBeLessThan(1e-7);
    expect(plancherelCheck(ex1, 50).energy).toBeCloseTo(1, 8);
    expect(Math.abs(plancherelCheck(gauss, 5).tail)).toBeLessThan(1e-12);
    expect(plancherelCheck(gauss, 5).spec).toBeCloseTo(1 / Math.SQRT2, 12);
  });
  it('Heisenberg: 1 para la gaussiana, 2 para e^{−|x|}, 6/5 para el triángulo, sin depender de a', () => {
    const want: Record<string, number> = { gauss: 1, exponencial: 2, triangulo: 1.2 };
    for (const f of HZ_FAMILIES) for (const a of [0.25, 1, 4]) { const r = heisenberg(f, a); expect(r.product * 16 * Math.PI ** 2).toBeCloseTo(want[f.id], 3); expect(r.product).toBeGreaterThanOrEqual(r.bound * (1 - 1e-6)); }
    // la varianza en frecuencia por Plancherel coincide con la calculada directamente con ψ̂ (gaussiana)
    const g = HZ_FAMILIES[0], a = 2, hat = g.hat(a);
    const direct = integralSimpson((xi) => xi * xi * hat(xi) ** 2, -20, 20, 40001) / integralSimpson((xi) => hat(xi) ** 2, -20, 20, 40001);
    expect(heisenberg(g, a).vxi).toBeCloseTo(direct, 8);
  });
  it('FFT = DFT, recuento de multiplicaciones y Parseval discreto', () => {
    for (const N of [2, 8, 64, 256]) {
      const x = Array.from({ length: N }, (_, n) => ({ re: Math.cos(1.3 * n) + 0.2 * n, im: Math.sin(0.7 * n * n) }));
      const a = dftNaive(x), b = fftRecursive(x);
      expect(Math.max(...a.X.map((z, k) => cabs({ re: z.re - b.X[k].re, im: z.im - b.X[k].im })))).toBeLessThan(1e-9 * N);
      expect(a.mults).toBe(N * N); expect(b.mults).toBe((N / 2) * Math.log2(N));
      const e1 = x.reduce((s, z) => s + z.re ** 2 + z.im ** 2, 0), e2 = b.X.reduce((s, z) => s + cabs(z) ** 2, 0) / N;
      expect(e2).toBeCloseTo(e1, 6);
    }
    expect(() => fftRecursive([{ re: 1, im: 0 }, { re: 1, im: 0 }, { re: 1, im: 0 }])).toThrow();
  });
  it('señales: picos exactos, alias y fuga', () => {
    const N = 64, spec = (id: string) => fftRecursive(Array.from({ length: N }, (_, n) => ({ re: DFT_SIGNALS.find((s) => s.id === id)!.x(n, N), im: 0 }))).X.map(cabs);
    const e = spec('entera'); expect(e[5]).toBeCloseTo(32, 9); expect(e[59]).toBeCloseTo(32, 9); expect(Math.max(...e.filter((_, k) => k !== 5 && k !== 59))).toBeLessThan(1e-9);
    const al = spec('alias'); expect(al[3]).toBeCloseTo(32, 9);
    const fu = spec('fuga'); expect(Math.min(...fu)).toBeGreaterThan(0.1);
    expect(Math.max(...spec('impulso').map((v) => Math.abs(v - 1)))).toBeLessThan(1e-12);
  });
  it('aliasing: X_k/N = Σ f̂(k + jN) para la onda triangular', () => {
    const tri = (u: number) => Math.abs(u - Math.round(u));
    for (const N of [16, 64]) {
      const c = dftCoefficients(tri, N);
      let pred = 0; for (let j = -2000; j <= 2000; j++) { const m = 1 + j * N; if (m % 2) pred += -1 / (Math.PI ** 2 * m * m); }
      expect(c[1].re).toBeCloseTo(pred, 6); expect(c[0].re).toBeCloseTo(0.25, 1);
      expect(Math.abs(c[1].re + 1 / Math.PI ** 2) * 3 * N * N).toBeCloseTo(1, 1);
    }
  });
  it('respuestas de los ejercicios numéricos', () => {
    expect(cn(ex('plancherel', 'pl-e3').check as any, '0.6667').correct).toBe(true);
    expect(cn(ex('plancherel', 'pl-e3').check as any, '1').correct).toBe(false);
    expect(cn(ex('plancherel', 'pl-e6').check as any, '2').correct).toBe(true);
    expect(cn(ex('dft', 'dft-e3').check as any, '32').correct).toBe(true);
    expect(cn(ex('dft', 'dft-e3').check as any, '64').correct).toBe(false);
    expect(cn(ex('dft', 'dft-e6').check as any, '5120').correct).toBe(true);
    expect(cn(ex('dft', 'dft-e6').check as any, '10240').correct).toBe(false);
  });
});

describe('fase VII–VIII: distribuciones, complejos y Cauchy–Riemann', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('aproximaciones de δ y derivadas distribucionales', () => {
    for (const T of TEST_FNS) {
      for (const k of ['gauss', 'caja', 'dirichlet'] as const) expect(deltaAction(k, 0.01, T)).toBeCloseTo(T.phi(0), 2);
      const d = derivativeChecks(T);
      expect(d.Hprime).toBeCloseTo(T.phi(0), 8); expect(d.absSecond).toBeCloseTo(2 * T.phi(0), 8); expect(d.sgnPrime).toBeCloseTo(2 * T.phi(0), 8);
    }
    const g = TEST_FNS[0];
    for (const e of [0.3, 0.1]) expect(deltaAction('gauss', e, g)).toBeCloseTo(1 / Math.sqrt(1 + 2 * e * e), 8);
    const sh = TEST_FNS[2]; expect(Math.abs(weakSin(32, sh))).toBeLessThan(1e-10); expect(Math.abs(weakSin(1, sh))).toBeGreaterThan(0.05);
    expect(pvAction(g)).toBeCloseTo(0, 12); expect(Math.abs(pvAction(sh))).toBeGreaterThan(0.1);
    // ⟨p.v. 1/x, φ⟩ por el límite de ∫_{|x|>ε} φ/x
    const lim = integralSimpson((x) => sh.phi(x) / x, 1e-4, sh.L, 400001) + integralSimpson((x) => sh.phi(x) / x, -sh.L, -1e-4, 400001);
    expect(lim).toBeCloseTo(pvAction(sh), 3);
  });
  it('números complejos: raíces, De Moivre, producto, exponencial', () => {
    for (const z of [[1, 0], [-8, 0], [0, 1], [1, 1]] as [number, number][]) for (const n of [2, 3, 5, 8]) {
      const r = nthRoots(z, n);
      for (const w of r) { const p = cpow(w, n); expect(Math.hypot(p[0] - z[0], p[1] - z[1])).toBeLessThan(1e-12 * (1 + cmod(z))); }
      const s = r.reduce((a, w) => [a[0] + w[0], a[1] + w[1]], [0, 0]); expect(Math.hypot(s[0], s[1])).toBeLessThan(1e-12);
      const p = r.reduce((a, w) => cmul(a, w), [1, 0] as [number, number]), sg = n % 2 ? 1 : -1;
      expect(p[0]).toBeCloseTo(sg * z[0], 10); expect(p[1]).toBeCloseTo(sg * z[1], 10);
    }
    expect(cpow([1, 1], 8)[0]).toBeCloseTo(16, 12); expect(cmod(cpow([1, 1], 10))).toBeCloseTo(32, 10);
    const a: [number, number] = [0.3, -1.2], b: [number, number] = [-0.7, 2.5], e1 = cexp([a[0] + b[0], a[1] + b[1]]), e2 = cmul(cexp(a), cexp(b));
    expect(e1[0]).toBeCloseTo(e2[0], 12); expect(e1[1]).toBeCloseTo(e2[1], 12);
    const q = cdiv(cmul(a, b), b); expect(q[0]).toBeCloseTo(a[0], 12);
    expect(carg([-1, 1e-9]) - carg([-1, -1e-9])).toBeCloseTo(2 * Math.PI, 8);
    const w: [number, number] = [Math.cos(3 * Math.PI / 4), Math.sin(3 * Math.PI / 4)]; expect(carg(cmul(w, w))).toBeCloseTo(-Math.PI / 2, 12);
  });
  it('Cauchy–Riemann y cocientes direccionales', () => {
    const F = (id: string) => HOLO_FAMILIES.find((f) => f.id === id)!;
    const spread = (id: string, z: [number, number]) => { const q = directionalQuotients(F(id), z); return Math.max(...q.map((a) => Math.max(...q.map((b) => Math.hypot(a.q[0] - b.q[0], a.q[1] - b.q[1]))))); };
    expect(spread('cuadrado', [1, 1])).toBeLessThan(1e-4); expect(spread('exp', [-0.5, 2])).toBeLessThan(1e-4);
    expect(spread('conj', [1, 1])).toBeCloseTo(2, 6); expect(spread('modulo2', [0, 0])).toBeLessThan(1e-4); expect(spread('modulo2', [1, 1])).toBeGreaterThan(1);
    expect(spread('raizxy', [0, 0])).toBeGreaterThan(0.5);
    const c0 = cauchyRiemann(F('raizxy'), [0, 0]); expect(Math.abs(c0.r1) + Math.abs(c0.r2)).toBeLessThan(1e-2);
    const c1 = cauchyRiemann(F('exp'), [-0.5, 2]); expect(Math.abs(c1.r1) + Math.abs(c1.r2)).toBeLessThan(1e-8); expect(c1.ux).toBeCloseTo(Math.exp(-0.5) * Math.cos(2), 8);
    const c2 = cauchyRiemann(F('conj'), [1, 1]); expect(c2.r1).toBeCloseTo(2, 8);
    const q = directionalQuotients(F('conj'), [1, 1], 1e-5, 8)[1].q; expect(q[1]).toBeCloseTo(-1, 8);
  });
  it('respuestas de los ejercicios numéricos', () => {
    expect(cn(ex('distribuciones', 'dist-e3').check as any, '1.8279').correct).toBe(true);
    expect(cn(ex('distribuciones', 'dist-e3').check as any, '0.9139').correct).toBe(false);
    expect(cn(ex('distribuciones', 'dist-e6').check as any, '0.92057').correct).toBe(true);
    expect(cn(ex('complejos', 'cx-e3').check as any, '32').correct).toBe(true);
    expect(cn(ex('complejos', 'cx-e3').check as any, '1024').correct).toBe(false);
    expect(cn(ex('complejos', 'cx-e6').check as any, '1').correct).toBe(true);
    expect(cn(ex('holomorfas', 'ho-e3').check as any, '5').correct).toBe(true);
    expect(cn(ex('holomorfas', 'ho-e6').check as any, '-1').correct).toBe(true);
    expect(cn(ex('holomorfas', 'ho-e6').check as any, '1').correct).toBe(false);
  });
});

describe('fase VIII: Cauchy, Taylor y Laurent', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('integrales sobre circunferencias coinciden con Cauchy y residuos', () => {
    const circles: [[number, number], number][] = [[[0, 1], 1], [[0, 0], 2], [[0, -1], 1], [[2, 0], 1], [[0, 0], 0.5]];
    for (const f of CX_FAMILIES) for (const [a, r] of circles) {
      if (f.sing.some((p) => Math.abs(Math.hypot(p[0] - a[0], p[1] - a[1]) - r) < 1e-9)) continue;
      const v = circleIntegral(f.f, a, r, 512), e = circleExact(f.id, a, r);
      expect(Math.hypot(v[0] - e[0], v[1] - e[1])).toBeLessThan(1e-9);
    }
    const rac = CX_FAMILIES.find((f) => f.id === 'racional')!;
    expect(circleIntegral(rac.f, [0, 1], 1, 512)[0]).toBeCloseTo(Math.PI, 10);
    expect(circleIntegral(rac.f, [0, 0], 2, 512)[0]).toBeCloseTo(0, 10);
    // convergencia exponencial de la regla del trapecio
    const ez = CX_FAMILIES.find((f) => f.id === 'expz')!, e8 = Math.abs(circleIntegral(ez.f, [0, 0], 1, 8)[1] - 2 * Math.PI), e16 = Math.abs(circleIntegral(ez.f, [0, 0], 1, 16)[1] - 2 * Math.PI);
    expect(e16).toBeLessThan(e8 * 1e-5);
  });
  it('fórmula integral de Cauchy para f, f′, f″', () => {
    const z0: [number, number] = [0.3, 0.2], ez = [Math.exp(0.3) * Math.cos(0.2), Math.exp(0.3) * Math.sin(0.2)];
    for (const n of [0, 1, 2, 3]) { const v = cauchyFormula((z) => [Math.exp(z[0]) * Math.cos(z[1]), Math.exp(z[0]) * Math.sin(z[1])], z0, n, [0, 0], 1, 64); expect(Math.hypot(v[0] - ez[0], v[1] - ez[1])).toBeLessThan(1e-12); }
    const sq = (z: [number, number]): [number, number] => [z[0] * z[0] - z[1] * z[1], 2 * z[0] * z[1]];
    const d1 = cauchyFormula(sq as any, [0.5, -0.4], 1, [0, 0], 1.5, 64); expect(d1[0]).toBeCloseTo(1, 12); expect(d1[1]).toBeCloseTo(-0.8, 12);
    // desigualdades de Cauchy: |f⁽ⁿ⁾(0)| ≤ n! M / rⁿ para e^z en |z| = 1 (M = e)
    for (const n of [1, 2, 4]) { const v = cauchyFormula((z) => [Math.exp(z[0]) * Math.cos(z[1]), Math.exp(z[0]) * Math.sin(z[1])], [0, 0], n, [0, 0], 1, 64); let fct = 1; for (let k = 2; k <= n; k++) fct *= k; expect(Math.hypot(v[0], v[1])).toBeLessThanOrEqual(fct * Math.E); }
  });
  it('coeficientes de Laurent por contorno y dependencia del anillo', () => {
    for (const f of LAURENT_FAMILIES) for (const r of f.radii) for (let n = -6; n <= 6; n++) {
      const c = laurentCoef(f.f, f.a, r, n); expect(Math.hypot(c[0] - f.exact(n, r), c[1])).toBeLessThan(1e-9);
    }
    const dp = LAURENT_FAMILIES[0];
    expect(laurentCoef(dp.f, dp.a, 0.5, -1)[0]).toBeCloseTo(-1, 10); expect(laurentCoef(dp.f, dp.a, 2, -1)[0]).toBeCloseTo(0, 10);
  });
  it('serie de 1/(1+x²): converge en |x| < 1, diverge en |x| > 1', () => {
    expect(taylorInvPartial(0.5, 60)).toBeCloseTo(0.8, 12);
    expect(Math.abs(taylorInvPartial(1.1, 60))).toBeGreaterThan(10);
    expect(Math.abs(taylorInvPartial(1.1, 61) - taylorInvPartial(1.1, 60))).toBeGreaterThan(1e3);
  });
  it('respuestas de los ejercicios numéricos', () => {
    expect(cn(ex('cauchy', 'ca-e3').check as any, '17.0795').correct).toBe(true);
    expect(cn(ex('cauchy', 'ca-e3').check as any, '6.2832').correct).toBe(false);
    expect(cn(ex('cauchy', 'ca-e6').check as any, '3.14159').correct).toBe(true);
    expect(cn(ex('laurent', 'la-e3').check as any, '0.16667').correct).toBe(true);
    expect(cn(ex('laurent', 'la-e3').check as any, '0.5').correct).toBe(false);
    expect(cn(ex('laurent', 'la-e6').check as any, '1').correct).toBe(true);
    expect(cn(ex('laurent', 'la-e6').check as any, '-1').correct).toBe(false);
  });
});

describe('fase VIII: residuos y principio del argumento', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('integrales reales por residuos coinciden con la cuadratura', () => {
    for (const I of RES_INTEGRALS) for (const p of I.param.values) expect(Math.abs(I.numeric(p) - I.exact(p))).toBeLessThan(1e-6);
    expect(RES_INTEGRALS[0].exact(0)).toBeCloseTo(Math.PI / Math.SQRT2, 14);
    const pot = RES_INTEGRALS.find((q) => q.id === 'potencia')!; expect(pot.exact(0.25)).toBeCloseTo(pot.exact(0.75), 12);
  });
  it('residuos en polos por la fórmula límite', () => {
    const r1 = residueAtPole((z) => cdiv([1, 0], [z[0] * z[0] - z[1] * z[1] + 1, 2 * z[0] * z[1]]), [0, 1], 1); expect(r1[0]).toBeCloseTo(0, 10); expect(r1[1]).toBeCloseTo(-0.5, 10);
    const r2 = residueAtPole((z) => cdiv(cexp(z), cmul(z, z)), [0, 0], 2); expect(r2[0]).toBeCloseTo(1, 10);
    const r3 = residueAtPole((z) => cdiv([1, 0], cmul(z, cmul(z, [z[0] - 1, z[1]]))), [0, 0], 2); expect(r3[0]).toBeCloseTo(-1, 10);
    // 1/(1+z⁴) en e^{iπ/4}: −z/4
    const z1: [number, number] = [Math.SQRT1_2, Math.SQRT1_2], r4 = residueAtPole((z) => { const z2 = cmul(z, z); return cdiv([1, 0], [cmul(z2, z2)[0] + 1, cmul(z2, z2)[1]]); }, z1, 1);
    expect(r4[0]).toBeCloseTo(-z1[0] / 4, 9); expect(r4[1]).toBeCloseTo(-z1[1] / 4, 9);
  });
  it('principio del argumento: vueltas = ceros − polos', () => {
    const roots = polyRoots([1, 3, 0, 0, 0, 1]);
    for (const z of roots) { const p = [1, 3, 0, 0, 0, 1].reduceRight<[number, number]>((acc, c) => [acc[0] * z[0] - acc[1] * z[1] + c, acc[0] * z[1] + acc[1] * z[0]], [0, 0]); expect(Math.hypot(p[0], p[1])).toBeLessThan(1e-10); }
    const P = ARG_FAMILIES[0];
    expect(Math.round(windingOfImage(P.f, [0, 0], 1).winding)).toBe(roots.filter((z) => Math.hypot(z[0], z[1]) < 1).length);
    expect(Math.round(windingOfImage(P.f, [0, 0], 2).winding)).toBe(5);
    const R = ARG_FAMILIES[1];
    expect(windingOfImage(R.f, [0, 0], 1).winding).toBeCloseTo(1, 6); expect(windingOfImage(R.f, [0, 0], 0.4).winding).toBeCloseTo(-1, 6);
    const E2 = ARG_FAMILIES[2]; expect(windingOfImage(E2.f, [0, 0], 3).winding).toBeCloseTo(1, 6); expect(windingOfImage(E2.f, [0, 0], 0.5).winding).toBeCloseTo(0, 6);
    // Rouché: z⁷ − 5z³ + 12 tiene 0 ceros en |z| < 1 y 7 en |z| < 2
    const q = (z: [number, number]): [number, number] => { const z3 = cpow(z, 3), z7 = cpow(z, 7); return [z7[0] - 5 * z3[0] + 12, z7[1] - 5 * z3[1]]; };
    expect(windingOfImage(q, [0, 0], 1).winding).toBeCloseTo(0, 6); expect(windingOfImage(q, [0, 0], 2).winding).toBeCloseTo(7, 6);
    // Nyquist: K/(s+1)^3 cruza el eje real negativo en −K/8
    const L = (w: number, K: number) => cdiv([K, 0], cpow([1, w], 3)); const c = L(Math.sqrt(3), 8); expect(c[0]).toBeCloseTo(-1, 10); expect(c[1]).toBeCloseTo(0, 10);
  });
  it('respuestas de los ejercicios numéricos', () => {
    expect(cn(ex('residuos', 're-e3').check as any, '0.4252').correct).toBe(true);
    expect(cn(ex('residuos', 're-e3').check as any, '23.21').correct).toBe(false);
    expect(cn(ex('residuos', 're-e6').check as any, '3.1416').correct).toBe(true);
    expect(cn(ex('argumento', 'ar-e3').check as any, '7').correct).toBe(true);
    expect(cn(ex('argumento', 'ar-e3').check as any, '3').correct).toBe(false);
    expect(cn(ex('argumento', 'ar-e6').check as any, '-1').correct).toBe(true);
    expect(cn(ex('argumento', 'ar-e6').check as any, '1').correct).toBe(false);
  });
});

describe('fase VIII–IX: Laplace y Bromwich', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  const L = (id: string) => L_FAMILIES_T.find((f) => f.id === id)!;
  it('transformadas truncadas convergen a F(s) por encima de σ_c y divergen por debajo', () => {
    expect(laplaceTruncated(L('exp'), 2, 30)).toBeCloseTo(1, 8);
    expect(laplaceTruncated(L('exp'), 0.5, 20)).toBeGreaterThan(100);
    expect(laplaceTruncated(L('seno'), 2, 30)).toBeCloseTo(3 / 13, 8);
    expect(laplaceTruncated(L('raiz'), 2, 30)).toBeCloseTo(Math.sqrt(Math.PI / 2), 6);
    // σ_c = 0 < σ_a = 1: la integral converge en s = 2 y en s = 0,5 (oscilando); la de |f| no en s = 0,5
    const a = laplaceTruncated(L('oscila'), 2, 8), b = laplaceTruncated(L('oscila'), 2, 9); expect(Math.abs(a - b)).toBeLessThan(1e-3);
    const c = laplaceTruncated(L('oscila'), 0.5, 8), d = laplaceTruncated(L('oscila'), 0.5, 9); expect(Math.abs(c - d)).toBeLessThan(0.05);
    const absI = (T: number) => integralSimpson((u) => u ** -0.5 * Math.abs(Math.sin(u)), 1, Math.exp(T), 200001);
    expect(absI(9) - absI(7)).toBeGreaterThan(20);
    // regla de las derivadas: L[t³](2) = 6/16
    expect(integralSimpson((t) => Math.exp(-2 * t) * t ** 3, 0, 40, 40001)).toBeCloseTo(6 / 16, 8);
  });
  it('Bromwich truncada converge a f; residuos coinciden donde el arco se anula', () => {
    for (const f of BROM_FAMILIES) for (const t of [0.5, 2]) {
      if (f.id !== 'escalon') expect(bromwichResidues(f, t)).toBeCloseTo(f.f(t), 8);
      expect(Math.abs(bromwichTruncated(f, t, 1, 400, 100001) - f.f(t))).toBeLessThan(f.id === 'escalon' ? 2e-3 : 2e-4);
    }
    const esc = BROM_FAMILIES.find((f) => f.id === 'escalon')!;
    expect(bromwichTruncated(esc, 1, 1, 400, 100001)).toBeCloseTo(0.5, 2);
    expect(bromwichResidues(esc, 0.5)).toBe(0); expect(bromwichResidues(esc, 2)).toBeCloseTo(1, 8);
    // independencia de la recta x
    const dp = BROM_FAMILIES[0]; expect(bromwichTruncated(dp, 1, 0.5, 400, 100001)).toBeCloseTo(bromwichTruncated(dp, 1, 2, 400, 100001), 3);
    // error decrece con R: más rápido para 1/((s+1)(s+2)) que para e^{−s}/s
    const e1 = (r: number) => Math.abs(bromwichTruncated(dp, 1.5, 1, r, 40001) - dp.f(1.5));
    expect(e1(160)).toBeLessThan(e1(20) / 10);
  });
  it('respuestas de los ejercicios numéricos', () => {
    expect(cn(ex('laplace_def', 'ld-e3').check as any, '0.375').correct).toBe(true);
    expect(cn(ex('laplace_def', 'ld-e3').check as any, '0.1875').correct).toBe(false);
    expect(cn(ex('laplace_def', 'ld-e6').check as any, '1.2533').correct).toBe(true);
    expect(cn(ex('bromwich', 'br-e3').check as any, '0.4559').correct).toBe(true);
    expect(cn(ex('bromwich', 'br-e3').check as any, '1').correct).toBe(false);
    expect(cn(ex('bromwich', 'br-e6').check as any, '0.5').correct).toBe(true);
  });
});

describe('fase IX–X: convolución y EDO', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('la convolución por cuadratura coincide con la inversa de FG', () => {
    for (const p of CONV_PAIRS) for (const t of [0.5, 2, 5]) {
      expect(Math.abs(convolveAt(p, t) - p.exact(t))).toBeLessThan(p.id === 'retardo' ? 1e-2 : 1e-4);
    }
    const s = CONV_PAIRS.find((p) => p.id === 'senos')!;
    expect(convolveAt(s, Math.PI, 2000)).toBeCloseTo(Math.PI / 2, 5);
    // conmutatividad numérica
    const e = CONV_PAIRS[0]; const swapped = { ...e, f: e.g, g: e.f };
    expect(convolveAt(swapped, 1.7)).toBeCloseTo(convolveAt(e, 1.7), 10);
  });
  it('valor inicial y final: se cumplen salvo en el caso oscilante', () => {
    for (const p of CONV_PAIRS) {
      const v = valueLimits(p);
      expect(v.sBig).toBeCloseTo(p.f0, 4);
      if (p.fInf !== null) expect(v.sSmall).toBeCloseTo(p.fInf, 4);
    }
    const s = valueLimits(CONV_PAIRS.find((p) => p.id === 'senos')!); expect(s.sSmall).toBeCloseTo(0, 4); // pero sin t no tiene límite
  });
  it('Picard: Taylor de e^t, explosión, no unicidad y Grönwall', () => {
    const F = (id: string) => ODE_FAMILIES.find((f) => f.id === id)!;
    const lin = picardIterates(F('lineal'), 6);
    const i1 = lin.ts.findIndex((t) => Math.abs(t - 1) < 1e-9);
    expect(lin.iterates[4][i1]).toBeCloseTo(1 + 1 + 0.5 + 1 / 6 + 1 / 24, 5);
    const errs = lin.iterates.map((y) => Math.abs(y[lin.ts.length - 1] - Math.exp(1.6)));
    for (let k = 1; k < errs.length; k++) expect(errs[k]).toBeLessThan(errs[k - 1]);
    // y′ = y²: la iteración 8 aún falla por > 0,5 en t = 0,9 pero acierta en t = 0,2
    const sq = picardIterates(F('cuadrado'), 8), n = sq.ts.length - 1;
    expect(Math.abs(sq.iterates[8][n] - 10)).toBeGreaterThan(0.5); expect(Math.abs(sq.iterates[2][n] - 10)).toBeGreaterThan(5);
    const i2 = sq.ts.findIndex((t) => t >= 0.2 - 1e-9); expect(sq.iterates[8][i2]).toBeCloseTo(1.25, 3);
    // √|y| desde 0: las iteraciones se quedan en 0, aunque t²/4 también es solución
    const r = picardIterates(F('raiz'), 5); expect(Math.max(...r.iterates[5].map(Math.abs))).toBe(0);
    const ts = [0.5, 1, 2], fr = F('raiz');
    for (const t of ts) { const h = 1e-6; expect((fr.exact(t + h) - fr.exact(t - h)) / (2 * h)).toBeCloseTo(Math.sqrt(fr.exact(t)), 6); }
    // sin y: solución exacta cumple la ecuación; separación ≤ δe^t
    const se = F('seno'); for (const t of [0.3, 2]) { const h = 1e-6; expect((se.exact(t + h) - se.exact(t - h)) / (2 * h)).toBeCloseTo(Math.sin(se.exact(t)), 6); }
    for (const g of gronwallSeparation(1e-3, [0, 1, 2, 5])) expect(g.sep).toBeLessThanOrEqual(g.bound * (1 + 1e-9));
  });
  it('e^{tA} del ejemplo y respuestas de los ejercicios', () => {
    // A = [[0,1],[−2,−3]]: e^{tA}x₀ resuelve x′ = Ax (comprobado con Euler fino)
    const eA = (t: number) => [[2 * Math.exp(-t) - Math.exp(-2 * t), Math.exp(-t) - Math.exp(-2 * t)], [-2 * Math.exp(-t) + 2 * Math.exp(-2 * t), -Math.exp(-t) + 2 * Math.exp(-2 * t)]];
    let x = [1, 0]; const h = 1e-5; for (let i = 0; i < 100000; i++) x = [x[0] + h * x[1], x[1] + h * (-2 * x[0] - 3 * x[1])];
    expect(x[0]).toBeCloseTo(eA(1)[0][0], 4); expect(x[1]).toBeCloseTo(eA(1)[1][0], 4);
    expect(cn(ex('laplace_prop', 'lp-e3').check as any, '2.5').correct).toBe(true);
    expect(cn(ex('laplace_prop', 'lp-e6').check as any, String(Math.PI / 2)).correct).toBe(true);
    expect(cn(ex('edo', 'edo-e3').check as any, '1').correct).toBe(true);
    expect(cn(ex('edo', 'edo-e3').check as any, '0.25').correct).toBe(false);
    expect(cn(ex('edo', 'edo-e6').check as any, '0.00995').correct).toBe(true);
    expect(cn(ex('edo', 'edo-e6').check as any, '0.00833').correct).toBe(false);
  });
});

describe('fase IX: Laplace en EDO', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('RK4 coincide con la respuesta exacta y el sobreimpulso con la fórmula', () => {
    for (const z of [0.1, 0.5, 0.9]) {
      const s = stepRK4(z);
      expect(Math.max(...s.ts.map((t, i) => Math.abs(s.ys[i] - stepExact(z, t))))).toBeLessThan(1e-7);
      expect(Math.max(...s.ys) - 1).toBeCloseTo(overshootFormula(z), 4);
      const ip = s.ys.indexOf(Math.max(...s.ys)); expect(s.ts[ip]).toBeCloseTo(Math.PI / Math.sqrt(1 - z * z), 1);
    }
    expect(stepExact(0.5, 60)).toBeCloseTo(1, 10);
  });
  it('Hurwitz de grado 3 frente a las raíces numéricas', () => {
    for (const K of [0.5, 4, 7.9]) expect(loopRoots(K).maxRe).toBeLessThan(0);
    for (const K of [8.1, 12]) expect(loopRoots(K).maxRe).toBeGreaterThan(0);
    expect(Math.abs(loopRoots(8).maxRe)).toBeLessThan(1e-6);
    // muestreo aleatorio determinista de (a, b, c) > 0
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) {
      const a = 4 * rnd() + 0.05, b = 4 * rnd() + 0.05, c = 6 * rnd() + 0.05;
      if (Math.abs(a * b - c) < 0.05) continue;
      const r = polyRoots([c, b, a, 1]); const stable = Math.max(...r.map((z) => z[0])) < 0;
      expect(stable).toBe(hurwitz3(a, b, c));
    }
    const bad = polyRoots([2, 1, 1, 1]); expect(Math.max(...bad.map((z) => z[0]))).toBeGreaterThan(0);
  });
  it('respuestas de los ejercicios', () => {
    expect(cn(ex('laplace_edo', 'le-e3').check as any, '8').correct).toBe(true);
    expect(cn(ex('laplace_edo', 'le-e3').check as any, '9').correct).toBe(false);
    expect(cn(ex('laplace_edo', 'le-e6').check as any, '0.163').correct).toBe(true);
    expect(cn(ex('laplace_edo', 'le-e6').check as any, '1.163').correct).toBe(false);
    // ejemplo 5: ζ para 10 % de sobreimpulso
    const z = Math.log(10) / Math.sqrt(Math.PI ** 2 + Math.log(10) ** 2); expect(overshootFormula(z)).toBeCloseTo(0.1, 10); expect(z).toBeCloseTo(0.591, 3);
  });
});

describe('fase VII: operadores y serie de Neumann', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('Neumann: Fredholm converge con razón |λ|/3 y diverge si |λ| ≥ 3; Volterra converge siempre', () => {
    const a = neumannErrors('fredholm', 2); expect(a.errs[30]).toBeLessThan(1e-4);
    const ratio = a.errs[8] / a.errs[7]; expect(ratio).toBeCloseTo(2 / 3, 2);
    const b = neumannErrors('fredholm', 4); expect(b.errs[30]).toBeGreaterThan(b.errs[10]);
    expect(b.exact[200]).toBeCloseTo(1 + 4 * (0.5 / (1 - 4 / 3)), 10);
    const v = neumannErrors('volterra', 10, 60); expect(v.errs[5] / Math.exp(10)).toBeGreaterThan(0.1);
    expect(v.errs[60] / Math.exp(10)).toBeLessThan(1e-2); expect(neumannErrors('volterra', 1, 30).errs[30]).toBeLessThan(1e-5);
  });
  it('normas y respuestas', () => {
    // ‖K‖ = 1/3: Kf = ⟨f,u⟩u; con f = u se alcanza
    const n = 2000, h = 1 / n; let uu = 0; for (let i = 0; i <= n; i++) uu += (i === 0 || i === n ? 0.5 : 1) * (i * h) ** 2; uu *= h;
    expect(uu).toBeCloseTo(1 / 3, 6);
    expect(cn(ex('operadores', 'op-e3').check as any, '0.33333').correct).toBe(true);
    expect(cn(ex('operadores', 'op-e3').check as any, '0.5').correct).toBe(false);
    expect(cn(ex('operadores', 'op-e6').check as any, '4').correct).toBe(true);
    expect(cn(ex('operadores', 'op-e6').check as any, '2').correct).toBe(false);
  });
});

describe('fase VII: teoremas fundamentales', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('Λ_N f_N con |f_N| ≤ 1 casi alcanza L_N, y L_N − (4/π²) log N → 1,27', () => {
    expect(lebesgueConstant(1)).toBeCloseTo(1 / 3 + (2 * Math.sqrt(3)) / Math.PI, 5);
    expect(lebesgueConstant(100)).toBeCloseTo(3.1388, 3);
    for (const N of [5, 20, 100]) {
      const a = lambdaOnSignApprox(N), L = lebesgueConstant(N);
      expect(a).toBeLessThanOrEqual(L + 1e-9); expect(a).toBeGreaterThan(0.97 * L);
    }
    expect(lebesgueConstant(500) - lebesgueAsymptotic(500)).toBeCloseTo(1.27, 1);
    expect(lambdaOnSignApprox(200)).toBeGreaterThan(lambdaOnSignApprox(20) + 0.8);
  });
  it('respuestas', () => {
    expect(cn(ex('teoremas_af', 'af-e3').check as any, '1.436').correct).toBe(true);
    expect(cn(ex('teoremas_af', 'af-e6').check as any, '3.14').correct).toBe(true);
    expect(cn(ex('teoremas_af', 'af-e6').check as any, '1.87').correct).toBe(false);
  });
});

describe('fase VII: teorema espectral', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('Jacobi diagonaliza matrices simétricas', () => {
    const A = [[4, 1, 2], [1, 3, 0], [2, 0, 5]];
    const { values, vectors } = jacobiEigen(A);
    values.forEach((l, k) => { const v = vectors[k]; const Av = A.map((r) => r.reduce((s, a, j) => s + a * v[j], 0)); Av.forEach((x, i) => expect(x).toBeCloseTo(l * v[i], 10)); });
    expect(values.reduce((a, b) => a + b, 0)).toBeCloseTo(12, 10);
  });
  it('Nyström del Green: μₙ ≈ 1/(n²π²), φₙ ≈ √2 sin nπx, Σμ² ≈ 1/90, Σμ ≈ 1/6', () => {
    const sp = greenSpectrum(80);
    for (let n = 1; n <= 6; n++) expect(n * n * Math.PI ** 2 * sp.mu[n - 1]).toBeCloseTo(1, 2);
    expect(Math.PI ** 2 * sp.mu[0]).toBeCloseTo(1, 3);
    for (let n = 1; n <= 3; n++) { const e = Math.max(...sp.xs.map((x, i) => Math.abs(sp.phi[n - 1][i] - Math.sqrt(2) * Math.sin(n * Math.PI * x)))); expect(e).toBeLessThan(5e-3); }
    expect(sp.mu.reduce((a, m) => a + m * m, 0)).toBeCloseTo(1 / 90, 4);
    expect(sp.mu.reduce((a, m) => a + m, 0)).toBeCloseTo(1 / 6, 4);
    // ortonormalidad discreta
    const h = 1 / 80; expect(sp.phi[0].reduce((s, v, i) => s + h * v * sp.phi[1][i], 0)).toBeCloseTo(0, 10);
    // reconstrucción
    const f = SPEC_FUNCS[0].f; const e5 = spectralReconstruction(sp, f, 5).err, e40 = spectralReconstruction(sp, f, 40).err;
    expect(e40).toBeLessThan(e5); expect(spectralReconstruction(sp, f, 80).err).toBeLessThan(1e-10);
    // ∬G² = 1/90 por cuadratura
    let I = 0; const M = 400; for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) I += greenKernel((i + 0.5) / M, (j + 0.5) / M) ** 2 / (M * M);
    expect(I).toBeCloseTo(1 / 90, 5);
  });
  it('respuestas', () => {
    expect(cn(ex('espectral', 'es-e3').check as any, '10').correct).toBe(true);
    expect(cn(ex('espectral', 'es-e3').check as any, String(Math.PI ** 2)).correct).toBe(false);
    expect(cn(ex('espectral', 'es-e6').check as any, '0.011111').correct).toBe(true);
    expect(cn(ex('espectral', 'es-e6').check as any, '0.1666667').correct).toBe(false);
  });
});

describe('fase X: Sturm–Liouville', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  const P = (id: string) => SL_PROBLEMS.find((p) => p.id === id)!;
  it('disparo: Dirichlet n²π², Robin = ecuación de Strauss, Liouville asintótica, oscilación y ortogonalidad', () => {
    const d = slEigenvalues(P('dirichlet'), 5); d.forEach((l, i) => expect(l).toBeCloseTo(((i + 1) * Math.PI) ** 2, 4));
    const r = slEigenvalues(P('robin'), 5), re = robinExact(5); r.forEach((l, i) => expect(l).toBeCloseTo(re[i], 4));
    expect(r.filter((l) => l < 0).length).toBe(1); expect(r[0]).toBeCloseTo(-3.93892, 4);
    const v = slEigenvalues(P('variable'), 5), L = 2 * (Math.SQRT2 - 1);
    const gaps = v.map((l, i) => l - ((i + 1) * Math.PI / L) ** 2); expect(Math.abs(gaps[4])).toBeLessThan(0.1); expect(Math.abs(gaps[4] - gaps[3])).toBeLessThan(0.01);
    for (const id of ['dirichlet', 'robin', 'variable']) { const ev = slEigenvalues(P(id), 5); ev.forEach((l, i) => expect(slEigenfunction(P(id), l).zeros).toBe(i)); }
    const e1 = slEigenfunction(P('variable'), v[0]).phi, e2 = slEigenfunction(P('variable'), v[1]).phi, h = 1 / 400;
    expect(Math.abs(e1.reduce((s, x, i) => s + (i === 0 || i === 400 ? 0.5 : 1) * h * x * e2[i], 0))).toBeLessThan(1e-6);
  });
  it('Green con Robin del ejemplo y respuestas', () => {
    // G = min(2 − max)/2 resuelve −y″ = 1, y(0) = 0, y′(1) + y(1) = 0: y = −x²/2 + 3x/4
    const G = (x: number, s: number) => (Math.min(x, s) * (2 - Math.max(x, s))) / 2;
    const y = (x: number) => integralSimpson((s) => G(x, s), 0, 1, 2001);
    const exact = (x: number) => -x * x / 2 + 0.75 * x; // −y″ = 1, y(0) = 0, y′(1) + y(1) = 0
    for (const x of [0.2, 0.5, 0.9]) expect(y(x)).toBeCloseTo(exact(x), 6);
    expect(cn(ex('sturm', 'st-e3').check as any, '-3.939').correct).toBe(true);
    expect(cn(ex('sturm', 'st-e3').check as any, '3.939').correct).toBe(false);
    expect(cn(ex('sturm', 'st-e6').check as any, '3').correct).toBe(true);
  });
});

describe('fase X: calor y ondas', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  const D = (id: string) => PDE_DATA.find((d) => d.id === id)!;
  it('coeficientes, serie del calor, máximo y energía', () => {
    const b = sineCoeffs(D('escalon').f); expect(b[0]).toBeCloseTo(4 / Math.PI, 8); expect(b[1]).toBeCloseTo(0, 8);
    expect(heatSol(b, 0.5, 0.1)).toBeCloseTo(0.47448, 4);
    const tri = sineCoeffs(D('triangulo').f); expect(tri[0]).toBeCloseTo(8 / Math.PI ** 2, 8);
    const xs = Array.from({ length: 101 }, (_, i) => i / 100);
    let prev = Infinity; for (const t of [0.01, 0.05, 0.1, 0.3]) { const m = Math.max(...xs.map((x) => Math.abs(heatSol(tri, x, t)))); expect(m).toBeLessThanOrEqual(prev); expect(m).toBeLessThanOrEqual(1 + 1e-9); prev = m; }
    expect(heatL2(tri, 0)).toBeCloseTo(1 / 3, 4); expect(heatL2(tri, 0.1)).toBeLessThan(heatL2(tri, 0.05));
    // energía de la cuerda pulsada: ½∫φ′² = ½·4 = 2
    expect(waveEnergy(tri)).toBeCloseTo(2, 1);
  });
  it('serie de ondas = d’Alembert con extensión impar; periodo 2', () => {
    for (const id of ['triangulo', 'asimetrico']) {
      const f = D(id).f, b = sineCoeffs(f);
      for (const t of [0.1, 0.37, 0.8]) for (const x of [0.13, 0.5, 0.77]) expect(waveSol(b, x, t)).toBeCloseTo(dalembert(f, x, t), 2);
      for (const x of [0.2, 0.6]) expect(dalembert(f, x, 2)).toBeCloseTo(f(x), 12);
      for (const x of [0.2, 0.6]) expect(dalembert(f, x, 1)).toBeCloseTo(-f(1 - x), 12);
    }
  });
  it('respuestas', () => {
    expect(cn(ex('calor_ondas', 'co-e3').check as any, '1.2732').correct).toBe(true);
    expect(cn(ex('calor_ondas', 'co-e3').check as any, '0.6366').correct).toBe(false);
    expect(cn(ex('calor_ondas', 'co-e6').check as any, '0.4745').correct).toBe(true);
  });
});

describe('fase X: funciones de Green', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('Poisson del semiplano y calor en la recta: numérico = cerrado, armónica, masa, límite', () => {
    expect(erfNum(0.5)).toBeCloseTo(0.5204998778, 9); expect(erfNum(-1)).toBeCloseTo(-0.8427007929, 9);
    for (const y of [0.05, 0.5, 2]) for (const x of [-1.5, 0, 0.7]) { const p = poissonStep(x, y); expect(p.num).toBeCloseTo(p.exact, 6); }
    for (const t of [0.01, 0.2, 1]) for (const x of [-1.5, 0, 0.7]) { const h = heatStep(x, t); expect(h.num).toBeCloseTo(h.exact, 8); }
    expect(Math.abs(poissonLaplacian(0.3, 0.5))).toBeLessThan(1e-4);
    expect(poissonStep(0, 1).exact).toBeCloseTo(0.5, 12); expect(heatStep(0, 1).exact).toBeCloseTo(0.5204998778, 8);
    expect(integralSimpson((x) => heatStep(x, 0.7).exact, -30, 30, 1201)).toBeCloseTo(2, 6);
    expect(Math.abs(poissonStep(0, 0.01).exact - 1)).toBeLessThan(0.01); expect(poissonStep(1, 1e-4).exact).toBeCloseTo(0.5, 3);
  });
  it('respuestas', () => {
    expect(cn(ex('green', 'gr-e3').check as any, '0.5').correct).toBe(true);
    expect(cn(ex('green', 'gr-e6').check as any, '0.5205').correct).toBe(true);
    expect(cn(ex('green', 'gr-e6').check as any, '1').correct).toBe(false);
  });
});

describe('fase X: diferencias finitas y elementos finitos', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  const phi = (x: number) => 1 - Math.abs(2 * x - 1);
  it('esquema explícito: converge con s ≤ 1/2, explota con s = 0,6; principio del máximo discreto', () => {
    const b = sineCoeffs(phi);
    const err = (s: number, J: number) => { const r = heatExplicit(phi, J, s, 0.1); return Math.max(...r.u.map((v, j) => Math.abs(v - heatSol(b, r.xs[j], r.tFinal)))); };
    expect(err(0.4, 20)).toBeLessThan(5e-3); expect(err(0.5, 20)).toBeLessThan(5e-3);
    expect(err(0.4, 40)).toBeLessThan(err(0.4, 20) / 3); // O(Δx²) con s fijo
    expect(err(0.6, 20)).toBeGreaterThan(1);
    const r = heatExplicit(phi, 20, 0.5, 0.1); expect(Math.max(...r.u)).toBeLessThanOrEqual(1); expect(Math.min(...r.u)).toBeGreaterThanOrEqual(0);
    expect(amplification(0.6, 19, 20)).toBeCloseTo(1 - 2.4 * Math.sin((19 * Math.PI) / 40) ** 2, 12);
    expect(amplification(0.6, 19, 20)).toBeLessThan(-1); expect(amplification(0.5, 19, 20)).toBeGreaterThanOrEqual(-1);
  });
  it('elementos finitos 1D: nodos exactos, energía O(h), Thomas', () => {
    expect(thomas([0, 1, 1], [2, 2, 2], [1, 1, 0], [3, 4, 3])).toEqual([1, 1, 1].map((v) => expect.closeTo(v, 12)));
    const f = (x: number) => Math.PI ** 2 * Math.sin(Math.PI * x), u = (x: number) => Math.sin(Math.PI * x), du = (x: number) => Math.PI * Math.cos(Math.PI * x);
    const r = [8, 16, 32, 64].map((N) => fem1d(N, f, u, du));
    r.forEach((q) => expect(q.nodalErr).toBeLessThan(1e-8));
    expect(Math.log2(r[2].energyErr / r[3].energyErr)).toBeCloseTo(1, 1);
    r.forEach((q, i) => expect(q.energyErr).toBeLessThanOrEqual((1 / [8, 16, 32, 64][i]) * Math.PI ** 2));
    const one = fem1d(4, () => 1, (x) => (x * (1 - x)) / 2, (x) => 0.5 - x); expect(one.nodal[1]).toBeCloseTo(3 / 32, 12); expect(one.nodal[2]).toBeCloseTo(1 / 8, 12);
  });
  it('respuestas', () => {
    expect(cn(ex('numerico_edp', 'nu-e3').check as any, '-1.4').correct).toBe(true);
    expect(cn(ex('numerico_edp', 'nu-e3').check as any, '1.4').correct).toBe(false);
    expect(cn(ex('numerico_edp', 'nu-e6').check as any, '1').correct).toBe(true);
  });
});

describe('fase X: Sobolev y solución débil', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('solución débil de la barra: condiciones, flujo continuo, salto de u′', () => {
    expect(barExact(0)).toBe(0); expect(barExact(1)).toBeCloseTo(0, 12);
    expect(barExact(0.5 - 1e-12)).toBeCloseTo(barExact(0.5 + 1e-12), 9);
    expect(barExactD(0.4999) * 1).toBeCloseTo(barExactD(0.5001) * 10, 3);
    expect(barFlux).toBeCloseTo(0.1625 / 0.55, 12);
    // satisface la forma débil con v = sin(πx): ∫p u′ v′ = ∫ v
    const lhs = integralSimpson((x) => (x < 0.5 ? 1 : 10) * barExactD(x) * Math.PI * Math.cos(Math.PI * x), 0, 0.5, 2001) + integralSimpson((x) => 10 * barExactD(x) * Math.PI * Math.cos(Math.PI * x), 0.5, 1, 2001);
    expect(lhs).toBeCloseTo(2 / Math.PI, 8);
  });
  it('elementos finitos: N par nodos exactos y orden 1; N impar orden ½', () => {
    [8, 16, 32].forEach((N) => expect(femBar(N).nodalErr).toBeLessThan(1e-12));
    expect(femBar(9).nodalErr).toBeGreaterThan(1e-6);
    const e = [32, 64, 128].map((N) => femBar(N).energyErr); expect(Math.log2(e[1] / e[2])).toBeCloseTo(1, 1);
    const o = [33, 65, 129].map((N) => femBar(N).energyErr); const ord = Math.log(o[1] / o[2]) / Math.log(129 / 65);
    expect(ord).toBeGreaterThan(0.4); expect(ord).toBeLessThan(0.65);
  });
  it('respuestas', () => {
    expect(cn(ex('sobolev', 'so-e3').check as any, '0.29545').correct).toBe(true);
    expect(cn(ex('sobolev', 'so-e3').check as any, '0.5').correct).toBe(false);
    expect(cn(ex('sobolev', 'so-e6').check as any, '0.5').correct).toBe(true);
  });
});

describe('fase XI: sistemas LTI', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('RC: ganancia y fase medidas = H(ω); ideal: Gibbs y ∫|h| logarítmica', () => {
    for (const w of [1, 5, 15]) { const m = measuredResponse('rc', w), h = rcH(w); expect(m.mag).toBeCloseTo(h.mag, 4); expect(m.phase).toBeCloseTo(h.phase, 4); }
    expect(rcH(5).mag).toBeCloseTo(1 / Math.SQRT2, 12); expect(rcH(5).phase).toBeCloseTo(-Math.PI / 4, 12);
    expect(measuredResponse('ideal', 2).mag).toBeCloseTo(1, 1); expect(measuredResponse('ideal', 10).mag).toBeLessThan(0.05);
    expect(sineIntegral(Math.PI)).toBeCloseTo(1.851937052, 7);
    expect(idealStep(Math.PI / 5)).toBeCloseTo(0.5 + 1.851937052 / Math.PI, 6);
    expect(absIntegral('rc', 40)).toBeCloseTo(1, 10);
    const a = absIntegral('ideal', 10), b = absIntegral('ideal', 100);
    expect(b - a).toBeCloseTo((4 / Math.PI ** 2) * Math.log(10), 1); expect(a).toBeGreaterThan((4 / Math.PI ** 2) * Math.log(50 / Math.PI));
  });
  it('respuestas', () => {
    expect(cn(ex('lti', 'lt-e3').check as any, '0.4472').correct).toBe(true);
    expect(cn(ex('lti', 'lt-e3').check as any, '0.3333').correct).toBe(false);
    expect(cn(ex('lti', 'lt-e6').check as any, '1.0895').correct).toBe(true);
  });
});

describe('fase XI: muestreo y ventanas', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('alias, reconstrucción de Shannon y ventanas', () => {
    expect(aliasFreq(7, 10)).toBe(3); expect(aliasFreq(13, 10)).toBe(3); expect(aliasFreq(18, 10)).toBe(2); expect(aliasFreq(4, 10)).toBe(4);
    for (const [f0, fs] of [[3, 10], [7, 10], [13, 16]]) for (const tt of [0.31, 0.5, 0.77]) expect(shannonCos(f0, fs, tt, 2000)).toBeCloseTo(Math.cos(2 * Math.PI * aliasFreq(f0, fs) * tt), 2);
    expect(peakSidelobe('rect')).toBeCloseTo(-13.26, 1); expect(peakSidelobe('hann')).toBeCloseTo(-31.47, 1);
    const r = windowedSpectrum('rect', 10.3), h = windowedSpectrum('hann', 10.3);
    const far = (s: number[]) => Math.max(...s.slice(16 * 30, 16 * 31)); expect(far(h)).toBeLessThan(far(r) - 30);
    // energía por muestras de sinc con T = 1/2
    let e = 0; for (let k = -20000; k <= 20000; k++) e += 0.5 * sincN(k / 2) ** 2; expect(e).toBeCloseTo(1, 4);
  });
  it('respuestas', () => {
    expect(cn(ex('muestreo', 'mu-e3').check as any, '3').correct).toBe(true);
    expect(cn(ex('muestreo', 'mu-e3').check as any, '7').correct).toBe(false);
    expect(cn(ex('muestreo', 'mu-e6').check as any, '-31.5').correct).toBe(true);
  });
});

describe('fase XI: densidad espectral y Welch', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('ruido gaussiano, periodograma inconsistente y Welch 1/√K', () => {
    const g = gaussianNoise(200000, 7); const m = g.reduce((a, b) => a + b, 0) / g.length, v = g.reduce((a, b) => a + (b - m) ** 2, 0) / g.length;
    expect(Math.abs(m)).toBeLessThan(0.01); expect(v).toBeCloseTo(1, 1);
    const y = arProcess(4096);
    const r1 = ratioStd(...Object.values(welch(y, 1)) as [number[], number[]]);
    expect(r1.std).toBeGreaterThan(0.75); expect(r1.std).toBeLessThan(1.3);
    for (const K of [16, 64]) { const r = ratioStd(...Object.values(welch(y, K)) as [number[], number[]]); expect(r.std).toBeGreaterThan(0.6 / Math.sqrt(K)); expect(r.std).toBeLessThan(1.6 / Math.sqrt(K)); expect(r.mean).toBeCloseTo(1, 0); }
    // con ruido blanco: E P = σ² y Var P = σ⁴ en la rejilla (promedio sobre frecuencias)
    const x = gaussianNoise(8192, 99); const p = welch(x, 1).est; const mp = p.reduce((a, b) => a + b, 0) / p.length, vp = p.reduce((a, b) => a + (b - mp) ** 2, 0) / p.length;
    expect(mp).toBeCloseTo(1, 1); expect(vp).toBeGreaterThan(0.8); expect(vp).toBeLessThan(1.2);
    expect(arPSD(0)).toBeCloseTo(100, 10);
  });
  it('respuestas', () => {
    expect(cn(ex('psd', 'psd-e3').check as any, '4').correct).toBe(true);
    expect(cn(ex('psd', 'psd-e3').check as any, '2').correct).toBe(false);
    expect(cn(ex('psd', 'psd-e6').check as any, '0.25').correct).toBe(true);
  });
});

describe('fase XI: transformada de Hilbert', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('H cos = sin, H² = −I, isometría, Bedrosian y su fallo', () => {
    const N = 1024, ts = Array.from({ length: N }, (_, i) => i / N);
    const c = ts.map((t) => Math.cos(2 * Math.PI * 5 * t)), h = hilbertFFT(c);
    ts.forEach((t, i) => expect(h[i]).toBeCloseTo(Math.sin(2 * Math.PI * 5 * t), 10));
    const f = ts.map((t) => Math.exp(Math.cos(2 * Math.PI * t))), hh = hilbertFFT(hilbertFFT(f)), mean = f.reduce((a, b) => a + b, 0) / N;
    f.forEach((v, i) => expect(hh[i]).toBeCloseTo(-(v - mean), 9));
    const hf = hilbertFFT(f), e1 = f.reduce((a, v) => a + (v - mean) ** 2, 0), e2 = hf.reduce((a, v) => a + v * v, 0); expect(e2).toBeCloseTo(e1, 8);
    expect(f.reduce((a, v, i) => a + (v - mean) * hf[i], 0)).toBeCloseTo(0, 8);
    const am = analyticSignal('am'); expect(am.eEnv).toBeLessThan(1e-9); expect(am.eFreq).toBeLessThan(1e-6); expect(Math.max(...am.env)).toBeCloseTo(1.5, 6);
    const low = analyticSignal('baja'); expect(low.eEnv).toBeGreaterThan(0.01);
    const ch = analyticSignal('chirp'); expect(ch.eFreq).toBeLessThan(0.05);
  });
  it('respuestas', () => {
    expect(cn(ex('hilbert_t', 'ht-e3').check as any, '0.3497').correct).toBe(true);
    expect(cn(ex('hilbert_t', 'ht-e3').check as any, '-0.3497').correct).toBe(false);
    expect(cn(ex('hilbert_t', 'ht-e6').check as any, '1.5').correct).toBe(true);
  });
});

describe('fase XI: wavelets de Haar', () => {
  const ex = (u: string, id: string) => UNITS.find((x) => x.id === u)!.exercises.find((e) => e.id === id)!;
  it('transformada rápida ortonormal, ejemplo de 4 muestras, decaimiento y compresión', () => {
    const r = haarForward([4, 2, 5, 5]); expect(r.approx).toBeCloseTo(8, 12); expect(r.details[0][0]).toBeCloseTo(-2, 12); expect(r.details[1][0]).toBeCloseTo(Math.SQRT2, 12); expect(r.details[1][1]).toBeCloseTo(0, 12);
    const x = Array.from({ length: 1024 }, (_, i) => WV_SIGNALS[0].f(i / 1024));
    const h = haarForward(x); const back = haarInverse(h.approx, h.details); back.forEach((v, i) => expect(v).toBeCloseTo(x[i], 10));
    expect(h.approx ** 2 + h.details.flat().reduce((s, v) => s + v * v, 0)).toBeCloseTo(x.reduce((s, v) => s + v * v, 0), 8);
    // nivel fino: el coeficiente sobre el salto domina; los suaves ~ 2^{−3j/2} (escalados por 2^{J/2} en la versión discreta)
    const fine = h.details[9].map(Math.abs); const jumpIdx = Math.floor(0.37 * 512);
    expect(Math.max(...fine)).toBeCloseTo(fine[jumpIdx], 12); const smooth = Math.max(...fine.filter((_, k) => Math.abs(k - jumpIdx) > 2)); expect(fine[jumpIdx] / smooth).toBeGreaterThan(20);
    expect(compressHaar(x, 64).err).toBeLessThan(compressFourier(x, 64).err);
    const s = Array.from({ length: 1024 }, (_, i) => WV_SIGNALS[2].f(i / 1024)); expect(compressFourier(s, 32).err).toBeLessThan(compressHaar(s, 32).err / 100);
  });
  it('respuestas', () => {
    expect(cn(ex('wavelets', 'wv-e3').check as any, String(-Math.SQRT2 / 16)).correct).toBe(true);
    expect(cn(ex('wavelets', 'wv-e3').check as any, '-0.25').correct).toBe(false);
    expect(cn(ex('wavelets', 'wv-e6').check as any, '1').correct).toBe(true);
  });
});
