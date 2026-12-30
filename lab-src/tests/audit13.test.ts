/**
 * Regresión de la fase XIII-A: cada corrección de la auditoría matemática tiene aquí una prueba
 * que falla si el error vuelve. Las cifras se recalculan de forma independiente (no se copian de la clave).
 */
import { describe, expect, it } from 'vitest';
import { UNITS, integrityProblems } from '../src/curriculum';
import { PROOF_AUDIT, proofAudit, chainGaps, proofAuditSummary } from '../src/curriculum/proofAudit';
import { greedyCover, COVER_FAMILIES } from '../src/curriculum/experiments';

const ex = (id: string) => UNITS.flatMap((u) => u.exercises).find((e) => e.id === id)!;
const thm = (id: string) => UNITS.flatMap((u) => u.theorems).find((t) => t.id === id)!;

describe('XIII-A · correcciones de contenido', () => {
  it('C-1: en cl-e2, x^{−1/2}·sen(nx) NO cumple las hipótesis de convergencia dominada (no converge c.t.p.)', () => {
    const c = ex('cl-e2').check;
    if (c.type !== 'multiple') throw new Error('tipo');
    const o = c.options.find((x) => x.text.includes('sen(nx)'))!;
    expect(o.correct).toBe(false);
    expect(o.feedback).toMatch(/Riemann–Lebesgue/);
    // Comprobación independiente: sin(n x) en x = 1 no es de Cauchy (oscila con amplitud ~1).
    const v = Array.from({ length: 2000 }, (_, n) => Math.sin(n + 1));
    const tail = v.slice(1000);
    expect(Math.max(...tail) - Math.min(...tail)).toBeGreaterThan(1.9);
  });

  it('A-5: wv-e7 exige ψ ∈ L¹ ∩ L² (la admisibilidad está definida en L²)', () => {
    expect(ex('wv-e7').prompt).toContain('L^1\\cap L^2');
  });

  it('M-1: desde x₀ = 1, cos x = x necesita 32 iteraciones para error < 1e−6', () => {
    const p = 0.7390851332151607; let x = 1, n = 0;
    while (Math.abs(x - p) >= 1e-6) { x = Math.cos(x); n++; }
    expect(n).toBe(32);
    const txt = JSON.stringify(UNITS.find((u) => u.id === 'completitud')!.examples);
    expect(txt).toContain('bastan $32$ iteraciones');
    expect(txt).not.toContain('bastan 2$');
  });

  it('M-2: k-e6 tiene respuesta exacta 11 (tolerancia 0) y el voraz del experimento usa 11 bolas', () => {
    const c = ex('k-e6').check;
    if (c.type !== 'numero') throw new Error('tipo');
    expect(c.value).toBe(11); expect(c.tol).toBe(0);
    expect(c.misconceptions?.some((m) => m.value === 10)).toBe(true);
    const fam = COVER_FAMILIES.find((f) => f.id === 'prop')!;
    const r = greedyCover(fam, 3 ** -10);
    expect(r.complete).toBe(true);
    expect(r.balls.length).toBe(11);
    // Cota inferior: la bola que contiene el primer punto t sin cubrir termina antes de 3t, así que 10 bolas no llegan a 1.
    let t = 3 ** -10;
    for (const [c, rad] of r.balls) { expect(c - rad).toBeLessThan(t); expect(c + rad).toBeLessThan(3 * t); t = c + rad; }
  });

  it('M-3: la alternativa por lím sup elige N ≥ N_ε antes de pedir |u_N − L| ≤ ε', () => {
    const alt = thm('s-cauchy-conv').alternatives![0].proof.steps.map((s) => s.claim).join(' ');
    expect(alt).toContain('N_\\varepsilon');
  });

  it('M-4: ningún resultado usa resultados de unidades que el mapa no declara como prerrequisito', () => {
    expect(integrityProblems().filter((p) => p.includes('no declara como prerrequisito'))).toEqual([]);
  });
});

describe('XIII-A · estado de las demostraciones (eje independiente de la bibliografía)', () => {
  it('cada entrada del registro corresponde a un resultado existente y nombra sus lagunas', () => {
    for (const [id, a] of Object.entries(PROOF_AUDIT)) {
      expect(thm(id), id).toBeTruthy();
      if (a.status !== 'axioma') expect(a.gaps.length, id).toBeGreaterThan(0);
      expect(a.status).not.toBe('completa'); // el registro sólo lista lo que NO es completo
    }
  });

  it('los axiomas no tienen demostración y nada marcado como prueba completa carece de ella', () => {
    for (const u of UNITS) for (const t of u.theorems) {
      const s = proofAudit(t).status;
      if (s === 'axioma') expect(t.kind).toBe('axioma');
      else if (s === 'citado') { expect(t.proof, t.id).toBeFalsy(); expect(t.cited, t.id).toBeTruthy(); }
      else expect(t.proof, t.id).toBeTruthy();
    }
  });

  it('recuento (XIII-A: 292/276/185; XIII-B: 312/298/296; XIII-C: 320/307/305; XIII-F: 325/311/309; XIV-C: 330/317/315; transformada Z: 347/334/332)', () => {
    const s = proofAuditSummary();
    expect(s.total).toBe(347);   // +leb-invariancia, +dist-derivada-L2, +dist-primitiva, +dist-heisenberg-L2   // fases A y C (Fourier–Laplace): +tf-integral-gauss, +tf-dirichlet-integral, +tf-dini-recta, +dist-schwartz   // XIV-C: +u-dini, +nu-onda-2d, +fub-heine-borel, +fub-fundamental, +fub-transferencia
    expect(s.counts).toEqual({ axioma: 1, completa: 334, condicionada: 1, condensada: 0, parcial: 0, citado: 11 });
    // Cadena completa hasta los axiomas según las dependencias declaradas (cota superior).
    expect(s.chainComplete).toBe(332);   // XIII-F: 309; XIV-C: 315
  });

  it('las lagunas se propagan por la cadena: tras XIII-B Plancherel queda completo y la representación de Green depende del teorema de la divergencia citado', () => {
    expect(chainGaps('pl-plancherel')).toEqual([]);
    expect(chainGaps('gr-representacion')).toContain('gr-divergencia');
    expect(chainGaps('r-arquimedes')).toEqual([]);
  });
});
