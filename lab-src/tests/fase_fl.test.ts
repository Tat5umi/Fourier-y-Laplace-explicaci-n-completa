/**
 * Correcciones de la auditoría de Fourier y Laplace (docs/FASE_XIII_AUDITORIA_FOURIER_LAPLACE.md).
 */
import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/curriculum';
import { proofAudit } from '../src/curriculum/proofAudit';

const T = new Map(UNITS.flatMap((u) => u.theorems).map((t) => [t.id, t]));
const steps = (id: string) => T.get(id)!.proof!.steps;
const allUses = (id: string) => [...(T.get(id)!.uses ?? []), ...steps(id).flatMap((s) => s.uses ?? [])];

describe('Fase A · H1: integral gaussiana sin coordenadas polares', () => {
  it('ninguna justificación invoca coordenadas polares (no hay teorema del jacobiano en el laboratorio)', () => {
    const bad = [...T.values()].flatMap((t) => (t.proof?.steps ?? []).filter((s) => /polares/i.test(s.justification)).map(() => t.id));
    expect(bad).toEqual([]);
  });
  it('tf-gauss usa el lema nuevo, que tiene prueba completa', () => {
    expect(allUses('tf-gauss')).toContain('tf-integral-gauss');
    expect(proofAudit(T.get('tf-integral-gauss')!).status).toBe('completa');
  });
  it('los números del lema: J = x∫e^{−πx²t²}dt para varios x, ∫ x e^{−πx²(1+t²)} dx = 1/(2π(1+t²)), J = 1/2', () => {
    const simpson = (f: (x: number) => number, a: number, b: number, n = 20000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };
    const J = simpson((y) => Math.exp(-Math.PI * y * y), 0, 8);
    expect(J).toBeCloseTo(0.5, 10);
    for (const x of [0.3, 1, 2.5]) expect(x * simpson((t) => Math.exp(-Math.PI * x * x * t * t), 0, 8 / x)).toBeCloseTo(J, 9);
    for (const t of [0, 0.7, 3]) expect(simpson((x) => x * Math.exp(-Math.PI * x * x * (1 + t * t)), 0, 8)).toBeCloseTo(1 / (2 * Math.PI * (1 + t * t)), 9);
  });
});

describe('Fase A · H4: región de convergencia sin el teorema fundamental de Riemann', () => {
  it('ld-semiplano (f sólo localmente integrable) no usa resultados de la integral de Riemann', () => {
    expect(allUses('ld-semiplano').filter((x) => x.startsWith('ri-'))).toEqual([]);
  });
  it('la identidad del paso 2 se cumple con g(u) = u^{−1/2} (integrable, no acotada, sin primitiva Riemann en [0, T])', () => {
    const w = 0.8, Tt = 3;   // φ(t) = 2√t
    const simpson = (f: (x: number) => number, a: number, b: number, n = 200000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };
    // ∫₀^T e^{−wt} t^{−1/2} dt con el cambio t = v² (sin singularidad): 2∫₀^{√T} e^{−wv²} dv
    const lhs = 2 * simpson((v) => Math.exp(-w * v * v), 0, Math.sqrt(Tt));
    const rhs = Math.exp(-w * Tt) * 2 * Math.sqrt(Tt) + w * simpson((t) => Math.exp(-w * t) * 2 * Math.sqrt(t), 0, Tt);
    expect(lhs).toBeCloseTo(rhs, 7);   // Simpson con √t (derivada singular en 0): error ~1e−8
  });
});

describe('Fase A · H11, H12: citas que cubren el paso', () => {
  it('tf-inversion cita Riesz–Fischer para la subsucesión c.t.p.', () => {
    const s = steps('tf-inversion').find((x) => /subsucesión converge c\.t\.p\./.test(x.claim))!;
    expect(s.uses).toContain('lp-riesz-fischer');
  });
  it('lt-ideal ya no aplica la inversión en L¹ a una h que no está en L¹', () => {
    expect(allUses('lt-ideal')).not.toContain('tf-inversion');
    expect(allUses('lt-ideal')).toContain('pl-unitario');
  });
});

describe('Fase B · H5, H7, H9, H15, H16, H17: enunciados de Laplace y estabilidad', () => {
  it('H5: le-bibo exige «estrictamente propia» y trata aparte los grados iguales', () => {
    const t = T.get('le-bibo')!;
    expect(t.statement).toMatch(/estrictamente/);
    expect(t.statement).toMatch(/c\\,\\delta\+h_0/);
  });
  it('H5: con grados iguales, h = δ + e^{−t} no es una función de L¹ pero el sistema es estable (|y| ≤ (|c| + ‖h₀‖₁)‖u‖∞)', () => {
    // H = (s+2)/(s+1) = 1 + 1/(s+1); entrada acotada adversaria u = sgn(sen 3t)
    const dt = 1e-3, N = 20000, u = (t: number) => Math.sign(Math.sin(3 * t));
    let conv = 0, maxY = 0;
    for (let n = 1; n <= N; n++) { const t = n * dt; conv = conv * Math.exp(-dt) + u(t) * dt; maxY = Math.max(maxY, Math.abs(u(t) + conv)); }
    expect(maxY).toBeLessThanOrEqual(2 + 1e-2);   // |c| + ‖e^{−t}‖₁ = 2
  });
  it('H7: el paso que concluía h ∉ L¹ porque «no tiende a 0» se sustituyó por la cota ‖h‖₁ de la transformada', () => {
    const ss = steps('le-bibo');
    expect(ss.some((s) => /no tiende a \$0\$ y \$h\\notin L\^1\$/.test(s.claim))).toBe(false);
    expect(ss.some((s) => (s.uses ?? []).includes('la-ceros'))).toBe(true);
  });
  it('H9: ld-reglas (c) ya no exige que f′ sea de orden exponencial (lp-valores la invoca con f′ ∈ L¹)', () => {
    expect(T.get('ld-reglas')!.statement).not.toMatch(/ambas de orden exponencial/);
  });
  it('H16: regla de escala L[f(at)](s) = F(s/a)/a, comprobada con f = e^{−t}cos t', () => {
    const F = (s: number) => (s + 1) / ((s + 1) ** 2 + 1);
    for (const a of [0.5, 2, 3]) for (const s of [0.4, 1.7]) {
      // L[e^{−at}cos(at)](s) = (s+a)/((s+a)²+a²)
      expect(F(s / a) / a).toBeCloseTo((s + a) / ((s + a) ** 2 + a * a), 12);
    }
  });
  it('H15: la regla práctica del valor final dice «para F racional»', () => {
    expect(T.get('lp-valores')!.proof!.conclusion).toMatch(/para \$F\$ racional/);
  });
  it('H17: br-residuos y br-heaviside dicen de qué f hablan', () => {
    expect(T.get('br-residuos')!.statement).toMatch(/^Sea \$f\$ continua/);
    expect(T.get('br-heaviside')!.statement).toMatch(/es la transformada de una \$f\$/);
  });
  it('el término «racional propia» sólo queda donde significa grado ≤ (Nyquist)', () => {
    const hits = [...T.values()].filter((t) => /racional propia/.test(t.statement + JSON.stringify(t.hypotheses))).map((t) => t.id);
    expect(hits.every((id) => id.startsWith('ar-'))).toBe(true);
  });
});

describe('Fase C · H3, H10: invariancia de S y Dini en la recta', () => {
  it('H3: las transformadas de distribuciones se apoyan en dist-schwartz, con prueba completa', () => {
    for (const id of ['dist-tf-ejemplos', 'dist-poisson']) expect(T.get(id)!.uses).toContain('dist-schwartz');
    expect(proofAudit(T.get('dist-schwartz')!).status).toBe('completa');
  });
  it('H3: la cota de las seminormas se cumple para φ = x e^{−πx²} (j, k ≤ 2), con transformadas exactas', () => {
    // φ(x) = x e^{−πx²}  ⇒  φ̂(ξ) = −iξ e^{−πξ²}
    const P = Math.PI, g = (x: number) => Math.exp(-P * x * x);
    const der = (f: (x: number) => number, k: number): ((x: number) => number) => (k === 0 ? f : der((x) => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4, k - 1));
    const phiHatAbs = (xi: number) => Math.abs(xi) * g(xi);
    const L1 = (f: (x: number) => number) => { let s = 0; for (let x = -8; x <= 8; x += 1e-3) s += Math.abs(f(x)) * 1e-3; return s; };
    const grid = Array.from({ length: 801 }, (_, i) => -8 + i * 0.02);
    for (let k = 0; k <= 2; k++) {   // j = 0: sup|ξ^k φ̂| ≤ (2π)^{−k} ‖φ^{(k)}‖₁
      const lhs = Math.max(...grid.map((xi) => Math.abs(xi) ** k * phiHatAbs(xi)));
      expect(lhs).toBeLessThanOrEqual((2 * P) ** -k * L1(der((x) => x * g(x), k)) * 1.001);
    }
    // j = 1: d/dξ(−iξe^{−πξ²}) = −i(1 − 2πξ²)e^{−πξ²}; cota con ψ = −2πi x φ, ‖ψ‖₁ = 2π∫x²e^{−πx²} = 1
    const lhs1 = Math.max(...Array.from({ length: 801 }, (_, i) => -8 + i * 0.02).map((xi) => Math.abs(1 - 2 * P * xi * xi) * g(xi)));
    expect(lhs1).toBeLessThanOrEqual(2 * P * L1((x) => x * x * g(x)) * 1.001);
  });
  it('H10: integral de Dirichlet, con la cota |∫₀^R sin v/v − π/2| ≤ 2/R', () => {
    const Si = (R: number) => { const n = Math.ceil(R * 400); const h = R / n; let s = 1 + Math.sin(R) / R; for (let i = 1; i < n; i++) { const v = i * h; s += (i % 2 ? 4 : 2) * Math.sin(v) / v; } return (s * h) / 3; };
    for (const R of [1, 5, 20, 100, 400]) expect(Math.abs(Si(R) - Math.PI / 2)).toBeLessThanOrEqual(2 / R);
  });
  it('H10: Dini en la recta, para g = e^{−|x|} en t = 0 (pico Lipschitz) y para un salto de g = 1_{[0,1]} en t = 0', () => {
    // ∫ g(−v) sin(Rv)/(πv) dv con g par = (2/π)∫₀^∞ e^{−v} sin(Rv)/v dv = (2/π) arctan R → 1 = g(0)
    for (const R of [10, 100, 1000]) { const err = 1 - (2 / Math.PI) * Math.atan(R); expect(err).toBeGreaterThan(0); expect(err).toBeLessThanOrEqual(2 / (Math.PI * R)); }
    // salto: ∫₀^1 sin(Rv)/(πv) dv = Si(R)/π → 1/2 = (g(0⁺) + g(0⁻))/2
    const Si = (R: number) => { const n = Math.ceil(R * 400); const h = R / n; let s = 1 + Math.sin(R) / R; for (let i = 1; i < n; i++) { const v = i * h; s += (i % 2 ? 4 : 2) * Math.sin(v) / v; } return (s * h) / 3; };
    expect(Si(500) / Math.PI).toBeCloseTo(0.5, 2);
  });
  it('H10: br-formula usa el lema, no «la misma prueba que en el círculo»', () => {
    expect(allUses('br-formula')).toContain('tf-dini-recta');
    expect(steps('br-formula').some((s) => /misma prueba/.test(s.justification))).toBe(false);
  });
});

describe('Fase D · H2, H8, H13, H14', () => {
  it('H2: Heisenberg ya no afirma una versión con hipótesis más débiles que la prueba no cubre', () => {
    const t = T.get('pl-heisenberg')!;
    expect(JSON.stringify(t.hypotheses)).not.toMatch(/basta/);
    expect(t.proof!.conclusion).toMatch(/demostrada en la unidad de distribuciones/);
    expect(proofAudit(T.get('dist-heisenberg-L2')!).status).toBe('completa');
  });
  it('H8: las relaciones entre convenciones, con f = e^{−|t|} (F_ω f = 2/(1+ω²))', () => {
    const Fw = (w: number) => 2 / (1 + w * w), fhat = (xi: number) => 2 / (1 + 4 * Math.PI ** 2 * xi * xi);
    for (const w of [0, 0.7, 3]) expect(Fw(w)).toBeCloseTo(fhat(w / (2 * Math.PI)), 12);
    // Plancherel angular: ∫ |F_ω f|² dω = 2π ∫ e^{−2|t|} dt = 2π
    let s = 0; const h = 1e-3; for (let w = -2000; w <= 2000; w += h) s += Fw(w) ** 2 * h;
    expect(s).toBeCloseTo(2 * Math.PI, 3);
    // inversa con 1/(2π) en t = 0: (1/2π)∫ 2/(1+ω²) dω = 1 = f(0)
    let q = 0; for (let w = -1e5; w <= 1e5; w += 0.05) q += Fw(w) * 0.05;
    expect(q / (2 * Math.PI)).toBeCloseTo(1, 4);
  });
  it('H8: todo resultado que escribe e^{±iωt} y cita una unidad de Fourier cita también el diccionario de convenciones', () => {
    const fourierIds = new Set(UNITS.filter((u) => ['transformada_l1', 'plancherel'].includes(u.id)).flatMap((u) => u.theorems.map((t) => t.id)));
    const offenders = [...T.values()].filter((t) => {
      const txt = t.statement + (t.proof?.steps ?? []).map((s) => s.claim).join(' ');
      const angular = /e\^\{-?i\\omega/.test(txt);
      const citesFourier = [...(t.uses ?? []), ...(t.proof?.steps ?? []).flatMap((s) => s.uses ?? [])].some((x) => fourierIds.has(x) && x !== 'pl-convenciones');
      return angular && citesFourier && !allUses(t.id).includes('pl-convenciones') && t.id !== 'pl-convenciones';
    }).map((t) => t.id);
    expect(offenders).toEqual([]);
    // el test no es vacuo: hay resultados en convención angular que citan unidades de Fourier
    const covered = [...T.values()].filter((t) => /e\^\{-?i\\omega/.test(t.statement + (t.proof?.steps ?? []).map((s) => s.claim).join(' ')) && allUses(t.id).includes('pl-convenciones')).map((t) => t.id);
    expect(covered.length).toBeGreaterThanOrEqual(2);
  });
  it('H13: lp-delta separa la notación de lo demostrado; la respuesta a pulsos cortos converge a h', () => {
    expect(steps('lp-delta').some((s) => /^Teorema de convolución en sentido distribucional\.$/.test(s.justification))).toBe(false);
    const hF = (t: number) => Math.exp(-t) * Math.sin(3 * t), t0 = 1.3;
    for (const eps of [0.1, 0.01, 0.001]) {
      let s = 0; const n = 2000; for (let i = 0; i < n; i++) s += hF(t0 - eps + (i + 0.5) * (eps / n)) * (eps / n);
      expect(Math.abs(s / eps - hF(t0))).toBeLessThanOrEqual(3.2 * eps);   // |h′| ≤ √10 < 3,2
    }
  });
  it('H14: dist-xT escribe por qué θ ∈ S', () => {
    expect(steps('dist-xT').some((s) => (s.uses ?? []).includes('cl-derivar') && /Leibniz/.test(s.justification))).toBe(true);
  });
});

import planoSrc from '../src/labs/PlanoComplejo.tsx?raw';
describe('Fase E · H6: el laboratorio «Plano complejo» no presenta como demostrado lo que el currículo no contiene', () => {
  it('el enunciado sobre la bilateral va precedido del aviso y dice «estrictamente propias»', () => {
    const src: string = planoSrc;
    const iAviso = src.indexOf('Sin demostración en el laboratorio'), iEnun = src.indexOf('Enunciado (causalidad y estabilidad');
    expect(iAviso).toBeGreaterThan(0);
    expect(iEnun).toBeGreaterThan(iAviso);
    expect(src).not.toMatch(/<h[23]>Teorema \(causalidad y estabilidad/);
    expect(src.slice(iEnun, iEnun + 200)).toMatch(/estrictamente propias/);
  });
});

describe('Cierre de huecos anotados: invariancia de la integral y regla de la derivada en L²', () => {
  it('leb-invariancia tiene prueba completa y la citan los cambios de variable lineales de Fourier', () => {
    expect(proofAudit(T.get('leb-invariancia')!).status).toBe('completa');
    for (const id of ['tf-reglas', 'tf-convolucion', 'fub-convolucion', 'pl-convenciones', 'mu-ventana']) expect(allUses(id), id).toContain('leb-invariancia');
  });
  it('leb-invariancia en números: ∫ e^{−|δx+a|} dx = 2/|δ|', () => {
    for (const [d, a] of [[2, 0.3], [-0.5, 1], [3, -2]]) {
      let s = 0; const h = 1e-4; for (let x = -60; x <= 60; x += h) s += Math.exp(-Math.abs(d * x + a)) * h;
      expect(s).toBeCloseTo(2 / Math.abs(d), 3);
    }
  });
  it('dist-derivada-L2 con ψ = e^{−|x|} (no es C¹): F(ψ′) = 2πiξ·Fψ, comprobado por cuadratura', () => {
    expect(proofAudit(T.get('dist-derivada-L2')!).status).toBe('completa');
    const P = Math.PI;
    for (const xi of [0.1, 0.4, 1.3]) {
      // F(ψ′)(ξ) = ∫ −sgn(x) e^{−|x|} e^{−2πixξ} dx: parte real nula por simetría; parte imaginaria = 2∫₀^∞ e^{−x} sin(2πxξ) dx
      let im = 0; const h = 1e-4; for (let x = h / 2; x < 40; x += h) im += 2 * Math.exp(-x) * Math.sin(2 * P * x * xi) * h;
      const Fpsi = 2 / (1 + 4 * P * P * xi * xi);
      expect(im).toBeCloseTo(2 * P * xi * Fpsi, 5);   // 2πiξ·Fψ es imaginario puro
    }
  });
});

describe('Heisenberg en L² (versión general)', () => {
  it('con ψ = e^{−|x|}, que no está en S: ∫x²|ψ|² = 1/2, ∫ξ²|ψ̂|² = 1/(4π²), producto 1/(8π²) ≥ 1/(16π²)', () => {
    const P = Math.PI; let a = 0, b = 0, n = 0;
    for (let x = -30; x <= 30; x += 1e-3) { const g = Math.exp(-2 * Math.abs(x)); n += g * 1e-3; a += x * x * g * 1e-3; }
    for (let xi = -4000; xi <= 4000; xi += 1e-3) { const F = 2 / (1 + 4 * P * P * xi * xi); b += xi * xi * F * F * 1e-3; }
    expect(n).toBeCloseTo(1, 3); expect(a).toBeCloseTo(0.5, 3); expect(b).toBeCloseTo(1 / (4 * P * P), 3);
    expect(a * b).toBeGreaterThanOrEqual(1 / (16 * P * P));
  });
  it('la identidad del paso 5 (1 = −2 Re ∫ x ψ′ ψ̄) con ψ = e^{−|x|}', () => {
    let s = 0; for (let x = -30; x <= 30; x += 1e-4) s += -2 * x * (-Math.sign(x) * Math.exp(-Math.abs(x))) * Math.exp(-Math.abs(x)) * 1e-4;
    expect(s).toBeCloseTo(1, 3);
  });
});
