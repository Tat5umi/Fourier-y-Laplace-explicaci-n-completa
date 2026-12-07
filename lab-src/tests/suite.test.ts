import { describe, it, expect } from 'vitest';
import { SUITE, symbolicCases, runCase } from '../src/validation/suite';

describe('Validación numérica', () => {
  for (const c of SUITE) {
    it(`[${c.group}] ${c.name}`, () => {
      const r = runCase(c);
      expect(r.pass, `${c.method}: valor ${r.value}, esperado ${r.expected}, error ${r.error}, tol ${r.tol}. ${r.detail ?? ''}`).toBe(true);
    });
  }
});

describe('Validación simbólica', async () => {
  const cases = await symbolicCases();
  for (const c of cases) {
    it(`[${c.group}] ${c.name}`, () => {
      const r = runCase(c);
      expect(r.pass, `${c.method}: ${r.detail ?? ''} error ${r.error}`).toBe(true);
    });
  }
});
