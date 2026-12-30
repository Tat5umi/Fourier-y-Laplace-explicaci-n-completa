/**
 * Modo examen: plantillas de problemas con parámetros aleatorios (generador con semilla), respuesta
 * numérica con tolerancia, pistas graduales y solución. Cada plantilla trae además una evaluación
 * numérica independiente de la fórmula (cuadratura, sumas parciales, raíces), que las pruebas usan
 * para comprobar la respuesta en muchas semillas.
 */
import { integralSimpson, mulberry32, polyRoots } from './experiments';

export interface ExamItem {
  templateId: string; unit: string; title: string; difficulty: 1 | 2 | 3;
  /** Unidades que combina una pregunta transversal (evaluación acumulativa). */
  cross?: string[];
  prompt: string; answer: number; tol: number;
  hints: [string, string, string]; solution: string[];
  misconceptions?: { value: number; tol: number; feedback: string }[];
  /** Evaluación numérica independiente (sólo para las pruebas). */
  numeric?: () => number;
}
export interface Rng { int: (a: number, b: number) => number; pick: <T>(xs: T[]) => T; real: (a: number, b: number, d?: number) => number }
const makeRng = (seed: number): Rng => {
  const r = mulberry32(seed);
  return {
    int: (a, b) => a + Math.floor(r() * (b - a + 1)),
    pick: (xs) => xs[Math.floor(r() * xs.length)],
    real: (a, b, d = 1) => Math.round((a + (b - a) * r()) * 10 ** d) / 10 ** d,
  };
};
/** Número en TeX con coma decimal. */
const n = (x: number) => String(x).replace('.', '{,}');
const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
const sum = (f: (k: number) => number, a: number, b: number) => { let s = 0; for (let k = a; k <= b; k++) s += f(k); return s; };
const harm = (k: number) => sum((j) => 1 / j, 1, k);

type Template = Omit<ExamItem, 'templateId'> & { id: string };
type Gen = { id: string; unit: string; title: string; difficulty: 1 | 2 | 3; cross?: string[]; gen: (r: Rng) => Omit<ExamItem, 'templateId' | 'unit' | 'title' | 'difficulty'> };

export const TEMPLATES: Gen[] = [
  { id: 'geometrica', unit: 'series', title: 'Serie geométrica', difficulty: 1, gen: (r) => {
    const p = r.int(1, 4), q = r.int(p + 1, 7), a = r.int(1, 5), ans = a / (1 - p / q);
    return { prompt: `Calcula $\\displaystyle\\sum_{n=0}^{\\infty} ${a}\\left(\\frac{${p}}{${q}}\\right)^n$.`, answer: ans, tol: 1e-6,
      hints: ['Es una serie geométrica: identifica la razón y el primer término.', '$\\sum_{n\\ge0}ar^n=\\frac{a}{1-r}$ si $|r|<1$.', `$a=${a}$, $r=\\frac{${p}}{${q}}$.`],
      solution: [`$\\frac{${a}}{1-${p}/${q}}=${n(+ans.toFixed(6))}$.`], misconceptions: [{ value: a * (p / q) / (1 - p / q), tol: 1e-6, feedback: 'Empezaste en n = 1: la serie empieza en n = 0.' }],
      numeric: () => sum((k) => a * (p / q) ** k, 0, 4000) };
  } },
  { id: 'telescopica', unit: 'series', title: 'Serie telescópica', difficulty: 2, gen: (r) => {
    const k = r.int(1, 4), ans = harm(k) / k;
    return { prompt: `Calcula $\\displaystyle\\sum_{n=1}^{\\infty}\\frac{1}{n(n+${k})}$.`, answer: ans, tol: 1e-6,
      hints: ['Descompón en fracciones simples.', `$\\frac1{n(n+${k})}=\\frac1{${k}}\\left(\\frac1n-\\frac1{n+${k}}\\right)$.`, `Al sumar, sobreviven $\\frac1{${k}}\\left(1+\\frac12+\\dots+\\frac1{${k}}\\right)$.`],
      solution: [`$\\frac{H_{${k}}}{${k}}=${n(+ans.toFixed(6))}$.`], numeric: () => sum((m) => 1 / (m * (m + k)), 1, 2000000) };
  } },
  { id: 'radio', unit: 'potencias', title: 'Radio de convergencia', difficulty: 1, gen: (r) => {
    const p = r.int(1, 5), b = r.int(2, 9);
    return { prompt: `Halla el radio de convergencia de $\\displaystyle\\sum_{n\\ge1}\\frac{n^{${p}}}{${b}^n}x^n$.`, answer: b, tol: 1e-9,
      hints: ['Usa el criterio del cociente o de la raíz.', '$\\sqrt[n]{n^p}\\to1$.', `$\\limsup\\sqrt[n]{|a_n|}=\\frac1{${b}}$.`],
      solution: [`$R=${b}$.`], misconceptions: [{ value: 1 / b, tol: 1e-9, feedback: 'Ése es el límite de la raíz; el radio es su inverso.' }] };
  } },
  { id: 'banach_cota', unit: 'completitud', title: 'Cota a priori del punto fijo de Banach', difficulty: 2, gen: (r) => {
    // T(x) = a + sen(x)/m es contracción de constante q = 1/m (|T'| ≤ 1/m); x_0 = 0, x_1 = a.
    const a = r.int(1, 6), m = r.int(2, 5), k = r.int(3, 8), q = 1 / m, eps = 10 ** -k;
    const bound = (j: number) => (q ** j * a) / (1 - q);
    let N = 0; while (bound(N) > eps) N++;
    let Nwrong = 0; while (q ** Nwrong * a > eps) Nwrong++;
    const mis = Nwrong !== N ? [{ value: Nwrong, tol: 0.1, feedback: 'Falta el factor $\\frac1{1-q}$: la cota a priori es $d(x_n,x^*)\\le\\frac{q^n}{1-q}\\,d(x_1,x_0)$, no $q^n\\,d(x_1,x_0)$.' }] : [];
    return { prompt: `Sea $T(x)=${a}+\\frac{\\sin x}{${m}}$ en $\\mathbb R$ e iteremos $x_{n+1}=T(x_n)$ desde $x_0=0$. ¿Cuál es el menor $n$ para el que la cota a priori del teorema de Banach garantiza $|x_n-x^*|\\le10^{-${k}}$?`, answer: N, tol: 0.1,
      hints: ['Halla una constante de contracción con el teorema del valor medio.', `$|T'(x)|\\le\\frac1{${m}}=q$ y $d(x_1,x_0)=|T(0)-0|=${a}$.`, `Busca el menor $n$ con $\\frac{q^n}{1-q}\\cdot${a}\\le10^{-${k}}$.`],
      solution: [`$q=\\frac1{${m}}$, $d(x_1,x_0)=${a}$; la cota $\\frac{q^n}{1-q}${a}$ baja de $10^{-${k}}$ por primera vez en $n=${N}$. (Es una cota: el error real puede alcanzarse antes.)`], misconceptions: mis };
  } },
  { id: 'limite_e', unit: 'sucesiones', title: 'Límite notable', difficulty: 1, gen: (r) => {
    const a = r.int(1, 4), c = r.int(1, 3);
    return { prompt: `Calcula $\\displaystyle\\lim_{n\\to\\infty}\\left(1+\\frac{${a}}{n}\\right)^{${c}n}$.`, answer: Math.exp(a * c), tol: 1e-6,
      hints: ['Escribe la potencia como exponencial de un logaritmo.', '$n\\log(1+a/n)\\to a$.', `El exponente tiende a $${a}\\cdot${c}$.`],
      solution: [`$e^{${a * c}}\\approx${n(+Math.exp(a * c).toFixed(4))}$.`], numeric: () => (1 + a / 1e7) ** (c * 1e7) };
  } },
  { id: 'derivada_prod', unit: 'derivada', title: 'Derivada de un producto', difficulty: 1, gen: (r) => {
    const a = r.int(2, 5), b = r.int(-2, 2) || 1, ans = Math.exp(b) * (a + b);
    return { prompt: `Sea $f(x)=x^{${a}}e^{${b}x}$. Calcula $f'(1)$.`, answer: ans, tol: 1e-6,
      hints: ['Regla del producto.', `$f'(x)=${a}x^{${a - 1}}e^{${b}x}+${b}x^{${a}}e^{${b}x}$.`, 'Evalúa en $x=1$.'],
      solution: [`$f'(1)=e^{${b}}(${a}+${b})\\approx${n(+ans.toFixed(5))}$.`], numeric: () => { const f = (x: number) => x ** a * Math.exp(b * x), h = 1e-5; return (f(1 + h) - f(1 - h)) / (2 * h); } };
  } },
  { id: 'integral_pot', unit: 'riemann', title: 'Integral de una potencia', difficulty: 1, gen: (r) => {
    const k = r.int(2, 6), c = r.int(2, 4), ans = c ** (k + 1) / (k + 1);
    return { prompt: `Calcula $\\displaystyle\\int_0^{${c}}x^{${k}}\\dd x$.`, answer: ans, tol: 1e-9,
      hints: ['Teorema fundamental del cálculo.', `Una primitiva es $\\frac{x^{${k + 1}}}{${k + 1}}$.`, `Evalúa en $${c}$ y en $0$.`],
      solution: [`$\\frac{${c}^{${k + 1}}}{${k + 1}}=${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((x) => x ** k, 0, c, 2001) };
  } },
  { id: 'fubini_rect', unit: 'fubini', title: 'Integral doble en un rectángulo', difficulty: 2, gen: (r) => {
    const a = r.int(1, 3), b = r.int(1, 3), ans = (a * b * (a * a + b * b)) / 3 + (a * a * b * b) / 2;
    return { prompt: `Calcula $\\displaystyle\\iint_{[0,${a}]\\times[0,${b}]}(x+y)^2\\dd A$.`, answer: ans, tol: 1e-9,
      hints: ['Fubini: integra primero en $y$.', 'Desarrolla $(x+y)^2=x^2+2xy+y^2$.', `$\\int_0^{${b}}(x^2+2xy+y^2)\\dd y=${b}x^2+${b * b}x+\\frac{${b ** 3}}{3}$.`],
      solution: [`$\\frac{${a}\\cdot${b}(${a}^2+${b}^2)}{3}+\\frac{${a}^2${b}^2}{2}=${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((x) => integralSimpson((y) => (x + y) ** 2, 0, b, 201), 0, a, 201) };
  } },
  { id: 'norma_lp', unit: 'lp', title: 'Norma Lᵖ de una potencia', difficulty: 2, gen: (r) => {
    const k = r.int(1, 3), p = r.int(2, 4), ans = (1 / (k * p + 1)) ** (1 / p);
    return { prompt: `Calcula $\\|x^{${k}}\\|_{L^{${p}}(0,1)}$.`, answer: ans, tol: 1e-6,
      hints: ['$\\|f\\|_p=\\left(\\int|f|^p\\right)^{1/p}$.', `$\\int_0^1x^{${k * p}}\\dd x=\\frac1{${k * p + 1}}$.`, `Eleva a $\\frac1{${p}}$.`],
      solution: [`$(${k * p + 1})^{-1/${p}}\\approx${n(+ans.toFixed(6))}$.`], misconceptions: [{ value: 1 / (k * p + 1), tol: 1e-6, feedback: 'Falta la raíz p-ésima.' }], numeric: () => integralSimpson((x) => x ** (k * p), 0, 1, 2001) ** (1 / p) };
  } },
  { id: 'proyeccion', unit: 'hilbert', title: 'Distancia a las constantes en L²', difficulty: 2, gen: (r) => {
    const k = r.int(1, 5), ans = Math.sqrt(1 / (2 * k + 1) - 1 / (k + 1) ** 2);
    return { prompt: `Calcula la distancia en $L^2(0,1)$ de $x^{${k}}$ al subespacio de las constantes.`, answer: ans, tol: 1e-6,
      hints: ['La mejor constante es la proyección: el promedio.', `$c=\\int_0^1x^{${k}}=\\frac1{${k + 1}}$.`, '$d^2=\\|f\\|^2-c^2$ (Pitágoras).'],
      solution: [`$d=\\sqrt{\\frac1{${2 * k + 1}}-\\frac1{${(k + 1) ** 2}}}\\approx${n(+ans.toFixed(6))}$.`], numeric: () => Math.sqrt(integralSimpson((x) => (x ** k - 1 / (k + 1)) ** 2, 0, 1, 2001)) };
  } },
  { id: 'parseval', unit: 'fourier_l2', title: 'Parseval', difficulty: 2, gen: (r) => {
    const a = r.int(1, 4), ans = (2 * a * a * Math.PI ** 2) / 3;
    return { prompt: `Sea $f(x)=${a}x$ en $(-\\pi,\\pi)$ con serie $\\sum b_n\\sin nx$. Calcula $\\sum_{n\\ge1}b_n^2$.`, answer: ans, tol: 1e-6,
      hints: ['Parseval para la serie en senos: $\\frac1\\pi\\int_{-\\pi}^{\\pi}f^2=\\sum b_n^2$.', `$\\int_{-\\pi}^{\\pi}${a * a}x^2\\dd x=\\frac{2\\cdot${a * a}\\pi^3}{3}$.`, 'Divide por $\\pi$.'],
      solution: [`$\\frac{2\\cdot${a * a}\\pi^2}{3}\\approx${n(+ans.toFixed(5))}$.`], numeric: () => sum((m) => ((2 * a) / m) ** 2, 1, 400000) };
  } },
  { id: 'salto', unit: 'nucleos', title: 'Valor de la serie en un salto', difficulty: 1, gen: (r) => {
    const A = r.int(-3, 5), B = r.int(-3, 5);
    return { prompt: `$f=${A}$ en $(-\\pi,0)$ y $f=${B}$ en $(0,\\pi)$, extendida con periodo $2\\pi$. ¿A qué converge su serie de Fourier en $x=0$?`, answer: (A + B) / 2, tol: 1e-9,
      hints: ['Criterio de Dirichlet/Jordan en un salto.', 'La serie converge al promedio de los límites laterales.', `$\\frac{${A}+${B}}{2}$.`],
      solution: [`$${n((A + B) / 2)}$.`] };
  } },
  { id: 'tf_exp', unit: 'transformada_l1', title: 'Transformada de e^{−a|x|}', difficulty: 2, gen: (r) => {
    const a = r.int(1, 4), xi = r.real(0.1, 1, 1), ans = (2 * a) / (a * a + 4 * Math.PI ** 2 * xi * xi);
    return { prompt: `Con $\\hat f(\\xi)=\\int f(x)e^{-2\\pi ix\\xi}\\dd x$, calcula $\\hat f(${n(xi)})$ para $f(x)=e^{-${a}|x|}$.`, answer: ans, tol: 1e-6,
      hints: ['Separa en $x>0$ y $x<0$.', `$\\int_0^\\infty e^{-(${a}+2\\pi i\\xi)x}\\dd x=\\frac1{${a}+2\\pi i\\xi}$.`, '$\\hat f=\\frac{2a}{a^2+4\\pi^2\\xi^2}$.'],
      solution: [`$\\frac{${2 * a}}{${a * a}+4\\pi^2\\cdot${n(xi)}^2}\\approx${n(+ans.toFixed(6))}$.`], numeric: () => 2 * integralSimpson((x) => Math.exp(-a * x) * Math.cos(2 * Math.PI * x * xi), 0, 40, 40001) };
  } },
  { id: 'sinc2', unit: 'plancherel', title: 'Integral por Plancherel', difficulty: 2, gen: (r) => {
    const a = r.int(1, 5), ans = Math.PI * a;
    return { prompt: `Calcula $\\displaystyle\\int_{-\\infty}^{\\infty}\\left(\\frac{\\sin ${a}x}{x}\\right)^2\\dd x$.`, answer: ans, tol: 1e-4,
      hints: ['Plancherel: la energía se conserva en frecuencia.', '$\\frac{\\sin ax}{x}$ es la transformada (inversa) de un pulso rectangular.', 'Con la convención en $\\omega$: $\\int|f|^2=\\frac1{2\\pi}\\int|F|^2$ y $F=\\pi\\mathbf 1_{|\\omega|<a}$.'],
      solution: [`$\\frac1{2\\pi}\\cdot\\pi^2\\cdot2${a}=${a}\\pi\\approx${n(+ans.toFixed(5))}$.`], numeric: () => 2 * integralSimpson((x) => (x < 1e-9 ? a * a : (Math.sin(a * x) / x) ** 2), 0, 2000, 2000001) + 1 / 2000 };
  } },
  { id: 'dft_cos', unit: 'dft', title: 'DFT de un coseno', difficulty: 1, gen: (r) => {
    const N = r.pick([8, 16, 32, 64]), k = r.int(1, N / 2 - 1);
    return { prompt: `Sea $x_n=\\cos(2\\pi\\,${k}n/${N})$, $n=0,\\dots,${N - 1}$. Calcula $|X_{${k}}|$ con $X_k=\\sum x_ne^{-2\\pi ikn/N}$.`, answer: N / 2, tol: 1e-9,
      hints: ['Escribe el coseno con exponenciales.', 'Ortogonalidad discreta: $\\sum_ne^{2\\pi i(j-k)n/N}=N\\delta_{jk}$.', 'Sólo sobrevive la mitad del coseno.'],
      solution: [`$\\frac{${N}}2=${N / 2}$.`], misconceptions: [{ value: N, tol: 1e-9, feedback: 'El coseno reparte su energía entre k y N − k: cada uno lleva N/2.' }],
      numeric: () => { let re = 0, im = 0; for (let m = 0; m < N; m++) { const v = Math.cos((2 * Math.PI * k * m) / N); re += v * Math.cos((2 * Math.PI * k * m) / N); im -= v * Math.sin((2 * Math.PI * k * m) / N); } return Math.hypot(re, im); } };
  } },
  { id: 'delta_prima', unit: 'distribuciones', title: 'Acción de δ′', difficulty: 2, gen: (r) => {
    const a = r.int(-3, 3), m = r.int(2, 4), ans = -m * a ** (m - 1);
    return { prompt: `Calcula $\\langle\\delta'_{${a}},\\varphi\\rangle$ para $\\varphi(x)=x^{${m}}$ (cerca de $${a}$), donde $\\delta'_a$ es la derivada de $\\delta(x-a)$.`, answer: ans, tol: 1e-9,
      hints: ['Derivada de una distribución: $\\langle T\',\\varphi\\rangle=-\\langle T,\\varphi\'\\rangle$.', '$\\langle\\delta_a\',\\varphi\\rangle=-\\varphi\'(a)$.', `$\\varphi'(x)=${m}x^{${m - 1}}$.`],
      solution: [`$-${m}\\cdot(${a})^{${m - 1}}=${ans}$.`], misconceptions: [{ value: -ans, tol: 1e-9, feedback: 'Falta el signo menos de la derivada distribucional.' }] };
  } },
  { id: 'modulo_pot', unit: 'complejos', title: 'Módulo de una potencia', difficulty: 1, gen: (r) => {
    const a = r.int(1, 3), b = r.int(1, 3), m = r.int(2, 6), ans = (a * a + b * b) ** (m / 2);
    return { prompt: `Calcula $|(${a}+${b}i)^{${m}}|$.`, answer: ans, tol: 1e-9,
      hints: ['El módulo es multiplicativo.', `$|${a}+${b}i|=\\sqrt{${a * a + b * b}}$.`, `Eleva a ${m}.`],
      solution: [`$(${a * a + b * b})^{${m}/2}\\approx${n(+ans.toFixed(4))}$.`] };
  } },
  { id: 'cauchy_formula', unit: 'cauchy', title: 'Fórmula integral de Cauchy', difficulty: 2, gen: (r) => {
    const c = r.real(-0.8, 0.8, 1) || 0.5, m = r.int(2, 5), ans = c ** m;
    return { prompt: `Calcula $\\displaystyle\\frac1{2\\pi i}\\oint_{|z|=1}\\frac{z^{${m}}}{z-(${n(c)})}\\dd z$.`, answer: ans, tol: 1e-9,
      hints: ['¿Está el polo dentro del círculo?', 'Fórmula de Cauchy: $\\frac1{2\\pi i}\\oint\\frac{f(z)}{z-a}\\dd z=f(a)$.', `$f(z)=z^{${m}}$, $a=${n(c)}$.`],
      solution: [`$(${n(c)})^{${m}}\\approx${n(+ans.toFixed(6))}$.`],
      numeric: () => integralSimpson((t) => { const zr = Math.cos(t), zi = Math.sin(t); let pr = 1, pi = 0; for (let k = 0; k < m; k++) [pr, pi] = [pr * zr - pi * zi, pr * zi + pi * zr]; const dr = zr - c, di = zi; const qr = (pr * dr + pi * di) / (dr * dr + di * di), qi = (pi * dr - pr * di) / (dr * dr + di * di); return qr * zr - qi * zi; }, 0, 2 * Math.PI, 4001) / (2 * Math.PI) };
  } },
  { id: 'res_racional', unit: 'residuos', title: 'Integral impropia por residuos', difficulty: 2, gen: (r) => {
    const a = r.int(1, 4), sq = r.pick([1, 2]), ans = sq === 1 ? Math.PI / a : Math.PI / (2 * a ** 3);
    return { prompt: `Calcula $\\displaystyle\\int_{-\\infty}^{\\infty}\\frac{\\dd x}{(x^2+${a * a})^{${sq}}}$.`, answer: ans, tol: 1e-6,
      hints: ['Cierra por el semiplano superior; el arco no aporta.', `Único polo en $z=${a}i$ (de orden ${sq}).`, sq === 1 ? `Residuo $\\frac1{2\\cdot${a}i}$.` : `Residuo: derivada de $(z+${a}i)^{-2}$ en $${a}i$.`],
      solution: [`$${sq === 1 ? `\\frac{\\pi}{${a}}` : `\\frac{\\pi}{2\\cdot${a}^3}`}\\approx${n(+ans.toFixed(6))}$.`], numeric: () => 2 * integralSimpson((x) => 1 / (x * x + a * a) ** sq, 0, 4000, 400001) + (sq === 1 ? 2 / 4000 : 0) };
  } },
  { id: 'res_trig', unit: 'residuos', title: 'Integral trigonométrica', difficulty: 3, gen: (r) => {
    const b = r.int(1, 3), a = b + r.int(1, 3), ans = (2 * Math.PI) / Math.sqrt(a * a - b * b);
    return { prompt: `Calcula $\\displaystyle\\int_0^{2\\pi}\\frac{\\dd\\theta}{${a}+${b}\\cos\\theta}$.`, answer: ans, tol: 1e-6,
      hints: ['Cambio $z=e^{i\\theta}$: el intervalo es el círculo unidad.', `Queda $\\oint\\frac{2\\dd z}{i(${b}z^2+${2 * a}z+${b})}$.`, 'Sólo la raíz de módulo menor que $1$ está dentro.'],
      solution: [`$\\frac{2\\pi}{\\sqrt{${a * a}-${b * b}}}\\approx${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((t) => 1 / (a + b * Math.cos(t)), 0, 2 * Math.PI, 4001) };
  } },
  { id: 'rouche', unit: 'argumento', title: 'Ceros en el disco por Rouché', difficulty: 2, gen: (r) => {
    const k = r.int(1, 4), nn = k + r.int(2, 4), A = r.int(4, 8);
    return { prompt: `¿Cuántos ceros (con multiplicidad) tiene $z^{${nn}}+${A}z^{${k}}+1$ en $|z|<1$?`, answer: k, tol: 1e-9,
      hints: ['Rouché: compara con el término dominante en $|z|=1$.', `En $|z|=1$: $|${A}z^{${k}}|=${A}>|z^{${nn}}+1|$.`, `$${A}z^{${k}}$ tiene ${k} ceros en el disco.`],
      solution: [`${k}.`], misconceptions: [{ value: nn, tol: 1e-9, feedback: 'Ése es el total de raíces; Rouché cuenta sólo las del disco.' }],
      numeric: () => { const cs = Array(nn + 1).fill(0); cs[0] = 1; cs[k] = A; cs[nn] = 1; return polyRoots(cs, 2000).filter((z) => Math.hypot(z[0], z[1]) < 1).length; } };
  } },
  { id: 'laplace_pot', unit: 'laplace_def', title: 'Transformada de tⁿe^{at}', difficulty: 1, gen: (r) => {
    const m = r.int(1, 3), a = r.int(-2, 1), s = a + r.int(1, 3), ans = fact(m) / (s - a) ** (m + 1);
    return { prompt: `Calcula $\\mathcal L[t^{${m}}e^{${a}t}](${s})$.`, answer: ans, tol: 1e-9,
      hints: ['Primera traslación: $\\mathcal L[e^{at}f](s)=F(s-a)$.', '$\\mathcal L[t^m](s)=\\frac{m!}{s^{m+1}}$.', `Evalúa en $s-a=${s - a}$.`],
      solution: [`$\\frac{${m}!}{${s - a}^{${m + 1}}}=${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((t) => t ** m * Math.exp((a - s) * t), 0, 60, 60001) };
  } },
  { id: 'valor_final', unit: 'laplace_prop', title: 'Teorema del valor final', difficulty: 1, gen: (r) => {
    const a = r.int(1, 4), b = a + r.int(1, 3), c = r.int(1, 9), ans = c / (a * b);
    return { prompt: `Si $Y(s)=\\dfrac{${c}}{s(s+${a})(s+${b})}$, calcula $\\lim_{t\\to\\infty}y(t)$.`, answer: ans, tol: 1e-9,
      hints: ['Comprueba que $sY$ no tiene polos con $\\operatorname{Re}s\\ge0$.', 'Valor final: $\\lim_{s\\to0}sY(s)$.', `$\\frac{${c}}{${a}\\cdot${b}}$.`],
      solution: [`$${n(+ans.toFixed(6))}$.`] };
  } },
  { id: 'bromwich', unit: 'bromwich', title: 'Inversa por residuos', difficulty: 2, gen: (r) => {
    const a = r.int(1, 3), b = a + r.int(1, 3), t = r.pick([0.5, 1, 2]), ans = (Math.exp(-a * t) - Math.exp(-b * t)) / (b - a);
    return { prompt: `Calcula $f(${n(t)})$ si $\\mathcal L[f]=\\dfrac{1}{(s+${a})(s+${b})}$.`, answer: ans, tol: 1e-6,
      hints: ['Suma de residuos de $e^{st}F(s)$.', `Polos simples en $-${a}$ y $-${b}$.`, `$f=\\frac{e^{-${a}t}-e^{-${b}t}}{${b - a}}$.`],
      solution: [`$\\approx${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((u) => Math.exp(-a * u) * Math.exp(-b * (t - u)), 0, t, 2001) };
  } },
  { id: 'gronwall', unit: 'edo', title: 'Cota de Grönwall', difficulty: 1, gen: (r) => {
    const L = r.int(1, 3), T = r.pick([1, 2]), d = r.pick([0.001, 0.01]), ans = d * Math.exp(L * T);
    return { prompt: `$f$ es Lipschitz con $L=${L}$. Dos soluciones de $y'=f(t,y)$ difieren en $${n(d)}$ en $t=0$. Cota de Grönwall para su diferencia en $t=${T}$.`, answer: ans, tol: 1e-6,
      hints: ['Grönwall.', '$|y-z|\\le|y_0-z_0|e^{L|t-t_0|}$.', `$${n(d)}\\,e^{${L * T}}$.`],
      solution: [`$\\approx${n(+ans.toFixed(6))}$.`] };
  } },
  { id: 'hurwitz', unit: 'laplace_edo', title: 'Ganancia crítica (Hurwitz)', difficulty: 2, gen: (r) => {
    const a = r.int(2, 6), b = r.int(2, 6);
    return { prompt: `¿Para qué valor de $K$ deja de ser estable $s^3+${a}s^2+${b}s+K$ (con $K>0$)?`, answer: a * b, tol: 1e-9,
      hints: ['Criterio de Hurwitz para grado 3.', 'Estable ⇔ $a,b,c>0$ y $ab>c$.', `$K<${a}\\cdot${b}$.`],
      solution: [`$K=${a * b}$ (raíces en el eje imaginario $\\pm i\\sqrt{${b}}$).`], numeric: () => { const rr = polyRoots([a * b, b, a, 1], 3000); return Math.abs(Math.max(...rr.map((z) => z[0]))) < 1e-6 ? a * b : NaN; } };
  } },
  { id: 'dirichlet_autov', unit: 'sturm', title: 'Autovalor de Dirichlet', difficulty: 1, gen: (r) => {
    const L = r.pick([1, 2, 3, 0.5]), k = r.int(1, 4), ans = (k * Math.PI / L) ** 2;
    return { prompt: `Calcula el ${k}.º autovalor de $-y''=\\lambda y$ en $[0,${n(L)}]$ con $y(0)=y(${n(L)})=0$.`, answer: ans, tol: 1e-6,
      hints: ['Autofunciones $\\sin\\frac{n\\pi x}{L}$.', '$\\lambda_n=\\left(\\frac{n\\pi}{L}\\right)^2$.', `$n=${k}$, $L=${n(L)}$.`],
      solution: [`$\\left(\\frac{${k}\\pi}{${n(L)}}\\right)^2\\approx${n(+ans.toFixed(4))}$.`] };
  } },
  { id: 'rayleigh', unit: 'espectral', title: 'Cota de Rayleigh', difficulty: 2, gen: (r) => {
    const m = r.int(1, 5), val = 10;
    return { prompt: `Calcula el cociente de Rayleigh $\\dfrac{\\int_0^1w'^2}{\\int_0^1w^2}$ para $w=${m}x(1-x)$ (cota superior de $\\lambda_1=\\pi^2$).`, answer: val, tol: 1e-9,
      hints: ['El cociente no cambia al multiplicar $w$ por una constante.', '$\\int_0^1(1-2x)^2=\\frac13$.', '$\\int_0^1x^2(1-x)^2=\\frac1{30}$.'],
      solution: ['$10\\ge\\pi^2\\approx9{,}87$.'], misconceptions: [{ value: Math.PI ** 2, tol: 1e-3, feedback: 'π² es el autovalor exacto; el cociente de esta w es mayor.' }], numeric: () => integralSimpson((x) => (m * (1 - 2 * x)) ** 2, 0, 1, 2001) / integralSimpson((x) => (m * x * (1 - x)) ** 2, 0, 1, 2001) };
  } },
  { id: 'calor_modo', unit: 'calor_ondas', title: 'Decaimiento de un modo', difficulty: 1, gen: (r) => {
    const A = r.int(1, 5), k = r.int(1, 3), t = r.pick([0.01, 0.05, 0.1]), ans = A * Math.exp(-((k * Math.PI) ** 2) * t);
    return { prompt: `$u_t=u_{xx}$ en $(0,1)$, Dirichlet, $u(x,0)=${A}\\sin(${k}\\pi x)$. Calcula el máximo de $u(\\cdot,${n(t)})$.`, answer: ans, tol: 1e-6,
      hints: ['El dato es un único modo.', `Cada modo decae como $e^{-(k\\pi)^2t}$.`, `$${A}e^{-${k * k}\\pi^2\\cdot${n(t)}}$.`],
      solution: [`$\\approx${n(+ans.toFixed(6))}$.`] };
  } },
  { id: 'paso_explicito', unit: 'numerico_edp', title: 'Paso de tiempo máximo', difficulty: 1, gen: (r) => {
    const N = r.pick([10, 20, 50, 100]), alpha = r.pick([0.5, 1, 2]), ans = 1 / (N * N) / (2 * alpha);
    return { prompt: `Esquema explícito para $u_t=${n(alpha)}u_{xx}$ en $(0,1)$ con $\\Delta x=1/${N}$. ¿Cuál es el mayor $\\Delta t$ estable?`, answer: ans, tol: 1e-6,
      hints: ['Condición de von Neumann.', '$\\frac{\\alpha\\Delta t}{\\Delta x^2}\\le\\frac12$.', `$\\Delta t\\le\\frac{\\Delta x^2}{2\\cdot${n(alpha)}}$.`],
      solution: [`$${n(+ans.toExponential(4))}$.`] };
  } },
  { id: 'rc_ganancia', unit: 'lti', title: 'Ganancia de un filtro RC', difficulty: 1, gen: (r) => {
    const tau = r.pick([0.1, 0.2, 0.5, 1]), w = r.int(1, 20), ans = 1 / Math.sqrt(1 + (w * tau) ** 2);
    return { prompt: `Filtro RC con $\\tau=${n(tau)}$. Calcula $|H(\\omega)|$ en $\\omega=${w}$ rad/s.`, answer: ans, tol: 1e-6,
      hints: ['$H(\\omega)=\\frac{1}{1+i\\omega\\tau}$.', 'Módulo de un cociente.', `$\\omega\\tau=${n(+(w * tau).toFixed(3))}$.`],
      solution: [`$\\frac1{\\sqrt{1+${n(+(w * tau).toFixed(3))}^2}}\\approx${n(+ans.toFixed(6))}$.`], misconceptions: [{ value: 1 / (1 + w * tau), tol: 1e-6, feedback: 'El módulo de 1 + iωτ es √(1 + ω²τ²), no 1 + ωτ.' }] };
  } },
  { id: 'alias', unit: 'muestreo', title: 'Frecuencia alias', difficulty: 1, gen: (r) => {
    const fs = r.pick([8, 10, 12, 20]), f0 = r.int(fs / 2 + 1, 2 * fs - 1), m = Math.round(f0 / fs), ans = Math.abs(f0 - m * fs);
    return { prompt: `Un tono de $${f0}$ Hz se muestrea a $f_s=${fs}$ Hz y se reconstruye con Shannon. ¿Qué frecuencia (Hz) se obtiene?`, answer: ans, tol: 1e-9,
      hints: ['El espectro de las muestras es periódico de periodo $f_s$.', 'Busca $|f_0-mf_s|\\le f_s/2$.', `$m=${m}$.`],
      solution: [`$|${f0}-${m}\\cdot${fs}|=${ans}$ Hz.`] };
  } },
  { id: 'z_fracciones', unit: 'transformada_z', title: 'Inversión de una transformada Z', difficulty: 2, gen: (r) => {
    const [a, b] = r.pick([[0.5, 0.25], [0.5, -0.5], [0.8, 0.4], [2, 0.5], [-0.5, 0.25]]), k = r.int(2, 4), h = (m: number) => (a ** (m + 1) - b ** (m + 1)) / (a - b), ans = h(k);
    const f = (p: number) => `1${p < 0 ? '+' : '-'}${n(Math.abs(p))}z^{-1}`;
    return { prompt: `Sea $x$ causal con $X(z)=\\frac1{(${f(a)})(${f(b)})}$. Calcula $x[${k}]$.`, answer: ans, tol: 1e-6,
      hints: ['Fracciones simples en $z^{-1}$.', '$\\frac1{1-pz^{-1}}$ con ROC exterior es $p^nu[n]$.', `$x[n]=\\frac{a^{n+1}-b^{n+1}}{a-b}$ con $a=${n(a)}$, $b=${n(b)}$.`],
      solution: [`$x[${k}]=\\sum_{j=0}^{${k}}a^jb^{${k}-j}=${n(+ans.toFixed(6))}$.`], misconceptions: [{ value: (a * b) ** k, tol: 1e-6, feedback: 'El producto de transformadas es la convolución, no el producto de las señales.' }] };
  } },
  { id: 'psd_ma', unit: 'psd', title: 'Densidad de una media móvil', difficulty: 2, gen: (r) => {
    const c = r.real(-0.9, 0.9, 1), s2 = r.pick([1, 2, 4]), ans = s2 * (1 + c) ** 2;
    return { prompt: `$y[n]=x[n]+${n(c)}\\,x[n-1]$ con $x$ ruido blanco de varianza $${s2}$. Calcula $S(0)$.`, answer: ans, tol: 1e-6,
      hints: ['Wiener–Khinchin: $S=\\sigma^2|H|^2$.', '$H(0)=\\sum h[n]$.', `$H(0)=1+${n(c)}$.`],
      solution: [`$${s2}(1+${n(c)})^2=${n(+ans.toFixed(4))}$.`], misconceptions: [{ value: s2 * (1 + c * c), tol: 1e-6, feedback: 'Ésa es la potencia r[0]; S(0) = σ²|H(0)|².' }] };
  } },
  { id: 'hilbert_ind', unit: 'hilbert_t', title: 'Hilbert de una indicatriz', difficulty: 2, gen: (r) => {
    const a = r.int(1, 3), x = a + r.int(1, 3), ans = Math.log(Math.abs((x + a) / (x - a))) / Math.PI;
    return { prompt: `Calcula $\\mathcal H\\mathbf 1_{[-${a},${a}]}(${x})$ con $\\mathcal Hf=\\operatorname{vp}\\frac1{\\pi x}*f$.`, answer: ans, tol: 1e-6,
      hints: ['Para $|x|>a$ la integral es ordinaria.', '$\\frac1\\pi\\int_{-a}^a\\frac{\\dd t}{x-t}$.', '$\\frac1\\pi\\log\\left|\\frac{x+a}{x-a}\\right|$.'],
      solution: [`$\\frac1\\pi\\log\\frac{${x + a}}{${x - a}}\\approx${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((t) => 1 / (x - t), -a, a, 4001) / Math.PI };
  } },
  { id: 'haar_rampa', unit: 'wavelets', title: 'Coeficiente de Haar de una rampa', difficulty: 2, gen: (r) => {
    const j = r.int(0, 3), ans = -(2 ** (-1.5 * j)) / 4;
    return { prompt: `Calcula $\\langle t,\\psi_{${j},0}\\rangle$ con $\\psi_{j,0}(t)=2^{j/2}\\psi(2^jt)$, $\\psi=\\mathbf 1_{[0,1/2)}-\\mathbf 1_{[1/2,1)}$.`, answer: ans, tol: 1e-6,
      hints: ['El soporte es $[0,2^{-j}]$.', 'Integra $t$ en cada mitad con signo opuesto.', 'Resultado: $-\\frac14\\,2^{-3j/2}$.'],
      solution: [`$-\\frac14\\cdot2^{-${(1.5 * j).toFixed(1).replace('.0', '')}}\\approx${n(+ans.toFixed(6))}$.`], numeric: () => { const h = 2 ** -j; return 2 ** (j / 2) * (integralSimpson((t) => t, 0, h / 2, 201) - integralSimpson((t) => t, h / 2, h, 201)); } };
  } },
  { id: 'poisson_semiplano', unit: 'green', title: 'Poisson en el semiplano', difficulty: 2, gen: (r) => {
    const x = r.real(-2, 2, 1), y = r.real(0.2, 2, 1), ans = (Math.atan((1 - x) / y) + Math.atan((1 + x) / y)) / Math.PI;
    return { prompt: `Resuelve $\\Delta u=0$ en $y>0$, acotada, con $u(x,0)=\\mathbf 1_{[-1,1]}(x)$. Calcula $u(${n(x)},${n(y)})$.`, answer: ans, tol: 1e-6,
      hints: ['$u=P_y*h$ con el núcleo de Poisson del semiplano.', '$P_y(x)=\\frac1\\pi\\frac{y}{x^2+y^2}$.', '$u=\\frac1\\pi\\left(\\arctan\\frac{1-x}y+\\arctan\\frac{1+x}y\\right)$.'],
      solution: [`$\\approx${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((s) => y / (Math.PI * ((x - s) ** 2 + y * y)), -1, 1, 4001) };
  } },
  { id: 'h1_potencia', unit: 'sobolev', title: 'Seminorma H¹ de una potencia', difficulty: 2, gen: (r) => {
    const a = r.pick([0.75, 1, 1.5, 2, 3]), ans = (a * a) / (2 * a - 1);
    return { prompt: `Calcula $\\|u'\\|_{L^2(0,1)}^2$ para $u=x^{${n(a)}}$.`, answer: ans, tol: 1e-6,
      hints: [`$u'=${n(a)}x^{${n(+(a - 1).toFixed(2))}}$.`, '$\\int_0^1x^{2a-2}\\dd x=\\frac1{2a-1}$ si $2a-1>0$.', `$\\frac{${n(a)}^2}{${n(+(2 * a - 1).toFixed(2))}}$.`],
      solution: [`$\\approx${n(+ans.toFixed(6))}$.`], numeric: () => integralSimpson((v) => 4 * a * a * v ** (8 * a - 5), 0, 1, 2001) }; // x = v⁴
  } },
  { id: 'rango_uno', unit: 'operadores', title: 'Norma de un operador de rango uno', difficulty: 2, gen: (r) => {
    const a = r.int(0, 3), ans = 1 / (2 * a + 1);
    return { prompt: `Calcula la norma en $L^2(0,1)$ de $Kf(s)=\\int_0^1s^{${a}}t^{${a}}f(t)\\dd t$.`, answer: ans, tol: 1e-9,
      hints: [`$Kf=\\langle f,u\\rangle u$ con $u=s^{${a}}$.`, 'La norma de $\\langle\\cdot,u\\rangle u$ es $\\|u\\|^2$.', `$\\int_0^1s^{${2 * a}}\\dd s$.`],
      solution: [`$\\frac1{${2 * a + 1}}$.`], misconceptions: [{ value: Math.sqrt(1 / (2 * a + 1)), tol: 1e-6, feedback: 'Eso es ‖u‖; la norma del operador es ‖u‖².' }] };
  } },
  // ------------------------------------------------ preguntas transversales (XIII-E): combinan bloques
  { id: 'cruz_parseval_zeta', unit: 'fourier_l2', cross: ['series', 'fourier_l2'], title: 'Parseval para sumar una serie', difficulty: 3, gen: (r) => {
    const k = r.int(1, 9), ans = (k * Math.PI ** 4) / 90;
    return { prompt: `Usando la serie de Fourier de $f(x)=x^2$ en $(-\\pi,\\pi)$ y la igualdad de Parseval, calcula $\\displaystyle ${k}\\sum_{n=1}^\\infty\\frac1{n^4}$.`, answer: ans, tol: 1e-6,
      hints: ['$x^2=\\frac{\\pi^2}3+\\sum_{n\\ge1}\\frac{4(-1)^n}{n^2}\\cos nx$.', 'Parseval: $\\frac1\\pi\\int_{-\\pi}^\\pi f^2=\\frac{a_0^2}2+\\sum(a_n^2+b_n^2)$ con $a_0=\\frac{2\\pi^2}3$, $a_n=\\frac{4(-1)^n}{n^2}$.', '$\\frac{2\\pi^4}5=\\frac{2\\pi^4}9+16\\sum\\frac1{n^4}$, luego $\\sum\\frac1{n^4}=\\frac{\\pi^4}{90}$.'],
      solution: [`$${k}\\cdot\\frac{\\pi^4}{90}=${n(+ans.toFixed(6))}$.`], misconceptions: [{ value: (k * Math.PI ** 2) / 6, tol: 1e-6, feedback: 'Eso es ζ(2): Parseval con f(x) = x da Σ1/n²; aquí f(x) = x² da Σ1/n⁴.' }],
      numeric: () => k * (sum((m) => 1 / m ** 4, 1, 200000) + 1 / (3 * 200000 ** 3)) };
  } },
  { id: 'cruz_conv_laplace', unit: 'laplace_prop', cross: ['lti', 'laplace_prop'], title: 'Convolución por Laplace', difficulty: 2, gen: (r) => {
    const a = r.int(1, 3), b = a + r.int(1, 3), T = r.real(0.5, 2.5, 1), ans = (Math.exp(-a * T) - Math.exp(-b * T)) / (b - a);
    return { prompt: `Sea $h(t)=e^{-${a}t}$ la respuesta al impulso de un sistema causal y $x(t)=e^{-${b}t}$ la entrada ($t\\ge0$). Calcula la salida $y=h*x$ en $t=${n(T)}$ usando la transformada de Laplace.`, answer: ans, tol: 1e-6,
      hints: ['La convolución causal se transforma en producto: $Y=HX$.', `$Y(s)=\\frac1{(s+${a})(s+${b})}=\\frac1{${b - a}}\\left(\\frac1{s+${a}}-\\frac1{s+${b}}\\right)$.`, `$y(t)=\\frac{e^{-${a}t}-e^{-${b}t}}{${b - a}}$.`],
      solution: [`$y(${n(T)})=${n(+ans.toFixed(6))}$.`], misconceptions: [{ value: Math.exp(-a * T) * Math.exp(-b * T), tol: 1e-6, feedback: 'Multiplicaste en el tiempo: el producto se hace en el dominio de s, no en t.' }],
      numeric: () => integralSimpson((u) => Math.exp(-a * u) * Math.exp(-b * (T - u)), 0, T, 4001) };
  } },
  { id: 'cruz_gaver', unit: 'bromwich', cross: ['laplace_def', 'convergencia_lebesgue', 'bromwich'], title: 'Primera aproximación de Gaver', difficulty: 3, gen: (r) => {
    const c = r.int(1, 3), t = r.pick([0.5, 1, 2]), a = Math.LN2 / t, ans = 2 * a * (1 / (a + c) - 1 / (2 * a + c));
    return { prompt: `Para $F(s)=\\frac1{s+${c}}$ (es decir, $f(t)=e^{-${c}t}$), calcula la aproximación de Gaver $f_1(t)=2a\\,[F(a)-F(2a)]$ con $a=\\frac{\\ln2}t$, en $t=${n(t)}$. Compárala mentalmente con $f(t)$.`, answer: ans, tol: 1e-6,
      hints: ['$f_1(t)=\\int_0^\\infty K_1(u)f(u)\\dd u$ con $K_1(u)=2a(1-e^{-au})e^{-au}\\ge0$ e $\\int K_1=1$: un promedio de $f$ alrededor de $t$.', `$a=\\frac{\\ln2}{${n(t)}}$; sustituye en $F(a)=\\frac1{a+${c}}$ y $F(2a)=\\frac1{2a+${c}}$.`, `$2a\\left(\\frac1{a+${c}}-\\frac1{2a+${c}}\\right)$.`],
      solution: [`$f_1(${n(t)})\\approx${n(+ans.toFixed(6))}$, frente a $f(${n(t)})=${n(+Math.exp(-c * t).toFixed(6))}$: el error es del orden de $\\frac1n$ con $n=1$.`], misconceptions: [{ value: a * (1 / (a + c) - 1 / (2 * a + c)), tol: 1e-6, feedback: 'Falta el factor 2 de la normalización (2n)!/(n!(n−1)!) con n = 1.' }],
      numeric: () => integralSimpson((u) => 2 * a * (1 - Math.exp(-a * u)) * Math.exp(-a * u) * Math.exp(-c * u), 0, 80 / Math.min(a, 1), 40001) };
  } },
  { id: 'cruz_calor2d', unit: 'numerico_edp', cross: ['calor_ondas', 'numerico_edp'], title: 'Paso de tiempo máximo del calor en 2D', difficulty: 2, gen: (r) => {
    const N = r.pick([10, 20, 25, 40, 50]), k = r.pick([0.5, 1, 2]), h = 1 / N, ans = (h * h) / (4 * k);
    return { prompt: `Para $u_t=${n(k)}\\,\\Delta u$ en el cuadrado unidad con el esquema explícito de cinco puntos y $h=\\frac1{${N}}$, ¿cuál es el mayor $\\Delta t$ que garantiza el principio del máximo discreto?`, answer: ans, tol: 1e-9,
      hints: ['Escribe el paso como combinación de $u_{ij}$ y sus cuatro vecinos y exige coeficientes no negativos.', `El coeficiente de $u_{ij}$ es $1-4s$ con $s=\\frac{${n(k)}\\,\\Delta t}{h^2}$.`, '$s\\le\\frac14$, es decir, $\\Delta t\\le\\frac{h^2}{4\\kappa}$.'],
      solution: [`$\\Delta t=\\frac{h^2}{4\\cdot${n(k)}}=${n(+ans.toPrecision(6))}$.`], misconceptions: [{ value: (h * h) / (2 * k), tol: 1e-9, feedback: 'Ésa es la condición en una dimensión (s ≤ 1/2); en 2D hay cuatro vecinos: s ≤ 1/4.' }],
      numeric: () => { let lo = 0, hi = 1; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (1 - (4 * k * m) / (h * h) >= 0) lo = m; else hi = m; } return lo; } };
  } },
];

/** Genera un examen reproducible: mismas semillas y unidades ⇒ mismas preguntas. */
export function buildExam(seed: number, units: string[], count: number): ExamItem[] {
  const pool = TEMPLATES.filter((t) => units.includes(t.unit));
  if (!pool.length) return [];
  const r = makeRng(seed), order = pool.map((t) => ({ t, k: r.real(0, 1, 6) })).sort((a, b) => a.k - b.k).map((x) => x.t);
  const out: ExamItem[] = [];
  for (let i = 0; i < count; i++) {
    const t = order[i % order.length], g = t.gen(makeRng(seed * 7919 + i * 104729 + 1));
    out.push({ templateId: t.id, unit: t.unit, title: t.title, difficulty: t.difficulty, cross: t.cross, ...g });
  }
  return out;
}
/** Generar una plantilla concreta con una semilla (para las pruebas). */
export function generate(templateId: string, seed: number): ExamItem {
  const t = TEMPLATES.find((x) => x.id === templateId)!; return { templateId: t.id, unit: t.unit, title: t.title, difficulty: t.difficulty, ...t.gen(makeRng(seed)) };
}
/** Crédito de una pregunta: 1 sin pistas; 0,85, 0,6 y 0,4 con 1, 2 o 3 pistas; 0 si es incorrecta o se vio la solución antes. */
/**
 * Evaluación acumulativa: una pregunta de cada bloque hasta `upTo` (en el orden I, II, …) que tenga
 * plantillas, más todas las preguntas transversales cuyas unidades estén en esos bloques.
 * `blockOf` da el bloque de una unidad.
 */
export function buildCumulative(seed: number, upTo: string, blocks: string[], blockOf: (unit: string) => string | undefined): ExamItem[] {
  const allowed = new Set(blocks.slice(0, blocks.indexOf(upTo) + 1));
  const r = makeRng(seed), out: ExamItem[] = [];
  const mk = (t: Gen, i: number): ExamItem => ({ templateId: t.id, unit: t.unit, title: t.title, difficulty: t.difficulty, cross: t.cross, ...t.gen(makeRng(seed * 7919 + i * 104729 + 1)) });
  let i = 0;
  for (const b of blocks) {
    if (!allowed.has(b)) continue;
    const pool = TEMPLATES.filter((t) => !t.cross && blockOf(t.unit) === b);
    if (pool.length) out.push(mk(r.pick(pool), i++));
  }
  for (const t of TEMPLATES) if (t.cross && t.cross.every((u) => allowed.has(blockOf(u) ?? ''))) out.push(mk(t, i++));
  return out;
}
export const examCredit = (correct: boolean, hints: number) => (correct ? [1, 0.85, 0.6, 0.4][Math.min(hints, 3)] : 0);
export type { Template };
