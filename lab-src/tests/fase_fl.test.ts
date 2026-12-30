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
