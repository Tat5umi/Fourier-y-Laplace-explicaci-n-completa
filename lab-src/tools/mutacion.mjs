/**
 * Pruebas de mutación (fase XIII-F): ¿detectan las pruebas un error introducido a propósito?
 * Cada mutante cambia una sola cosa en el código, ejecuta las pruebas indicadas y restaura el archivo.
 * Un mutante «sobrevive» si las pruebas siguen pasando: eso señala un hueco en las pruebas.
 * Uso: node tools/mutacion.mjs   (desde lab-src; tarda unos minutos)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const M = [
  { file: 'src/core/edp2d.ts', from: 'export const heatAmp2D = (s: number) => 1 - 8 * s;', to: 'export const heatAmp2D = (s: number) => 1 - 4 * s;', tests: 'tests/edp2d.test.ts tests/audit13d.test.ts', what: 'factor de amplificación del calor 2D' },
  { file: 'src/core/edp2d.ts', from: 'u[i + 1][j] + u[i - 1][j] + u[i][j + 1] + u[i][j - 1] - 4 * u[i][j]', to: 'u[i + 1][j] + u[i - 1][j] + u[i][j + 1] + u[i][j - 1] - 3.9 * u[i][j]', tests: 'tests/edp2d.test.ts tests/audit13d.test.ts', what: 'laplaciano de cinco puntos' },
  { file: 'src/core/edp2d.ts', from: 'u1[i][j] = u0[i][j] + 0.5 * n2 * lap(u0, i, j);', to: 'u1[i][j] = u0[i][j] + n2 * lap(u0, i, j);', tests: 'tests/edp2d.test.ts tests/audit13d.test.ts', what: 'arranque de segundo orden del salto de rana' },
  { file: 'src/curriculum/experiments_xiii.ts', from: 'for (let i = n + 1; i <= 2 * n; i++) c *= i; for (let i = 2; i <= n - 1; i++) c /= i;  // a·(2n)!/(n!(n−1)!)', to: 'for (let i = n + 1; i <= 2 * n; i++) c *= i; for (let i = 2; i <= n; i++) c /= i;  // a·(2n)!/(n!(n−1)!)', tests: 'tests/audit13c.test.ts', what: 'normalización del funcional de Gaver' },
  { file: 'src/curriculum/experiments_xiii.ts', from: "l2tail2: (N) => (8 / Math.PI ** 2) * Math.max(0, ODD2 - oddSum(N, 2)),", to: "l2tail2: (N) => (4 / Math.PI ** 2) * Math.max(0, ODD2 - oddSum(N, 2)),", tests: 'tests/audit13c.test.ts', what: 'cola de Parseval de la onda cuadrada' },
  { file: 'src/curriculum/check.ts', from: 'if (a.correct) best = Math.max(best, a.hints === 0 ? 1 : a.hints === 1 ? 0.85 : 0.6);', to: 'if (a.correct) best = Math.max(best, a.hints === 0 ? 1 : a.hints === 1 ? 0.9 : 0.6);', tests: 'tests/curriculum.test.ts tests/audit13e.test.ts tests/audit13f.test.ts', what: 'crédito con una pista' },
  { file: 'src/curriculum/proofModes.ts', from: 'const score = 0.5 * (pos / n) + 0.5 * (justOk.filter(Boolean).length / n);', to: 'const score = 0.6 * (pos / n) + 0.4 * (justOk.filter(Boolean).length / n);', tests: 'tests/audit13e.test.ts', what: 'puntaje de la reconstrucción' },
  { file: 'src/curriculum/diagnosis.ts', from: 'if (hintDependence > 0.5 && correct.length >= 3)', to: 'if (hintDependence > 1.5 && correct.length >= 3)', tests: 'tests/audit13e.test.ts', what: 'aviso de dependencia de pistas' },
  { file: 'src/curriculum/proofAudit.ts', from: "if (t.cited) return { status: 'citado'", to: "if (t.cited) return { status: 'completa'", tests: 'tests/audit13.test.ts tests/audit13b.test.ts', what: 'un citado no puede contar como completo' },
  { file: 'src/curriculum/exam.ts', from: 'const k = r.int(1, 9), ans = (k * Math.PI ** 4) / 90;', to: 'const k = r.int(1, 9), ans = (k * Math.PI ** 4) / 96;', tests: 'tests/exam.test.ts', what: 'respuesta de la plantilla de Parseval' },
  { file: 'src/curriculum/refSupport.ts', from: "  if (ctx === 'definicion') return 'define';", to: "  if (ctx === 'definicion') return 'demuestra';", tests: 'tests/audit13f.test.ts', what: 'una definición no «demuestra»' },
];

let killed = 0; const out = [];
for (const m of M) {
  const src = readFileSync(m.file, 'utf8');
  if (!src.includes(m.from)) { out.push(`NO APLICABLE  ${m.what} (el texto ya no existe en ${m.file})`); continue; }
  writeFileSync(m.file, src.replace(m.from, m.to));
  let ok;
  try { execSync(`npx vitest run ${m.tests}`, { stdio: 'ignore' }); ok = true; } catch { ok = false; }
  writeFileSync(m.file, src);
  if (!ok) killed++;
  out.push(`${ok ? 'SOBREVIVE' : 'DETECTADO'}  ${m.what}  (${m.file})`);
}
console.log(out.join('\n'));
console.log(`\n${killed} de ${M.length} mutantes detectados.`);
