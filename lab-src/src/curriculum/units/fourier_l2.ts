import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';

const AM = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'apostol_am', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const ST = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'stein', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const LAY = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'complementaria', difference?: string): Ref => ({ book: 'lay', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const HYP = 'Apostol (teorema 11.16) prueba Parseval sólo para f continua y periódica; Stein (teorema 1.3) para f integrable Riemann en el círculo. La extensión a toda f ∈ L² (densidad de las continuas en L² con la integral de Lebesgue) es del laboratorio.';

export const FOURIER_L2: Unit = {
  id: 'fourier_l2', concept: 'fourier_l2', block: 'VI', title: 'Series de Fourier en L²: completitud y Parseval',
  motivation: [
    'La convergencia puntual de las series de Fourier es delicada: hay funciones continuas cuya serie diverge en un punto, y en un salto aparece Gibbs. En media cuadrática, en cambio, la teoría es perfecta: **para toda $f\\in L^2$, $\\|f-S_Nf\\|_2\\to0$**, sin hipótesis de regularidad.',
    'Esto es el teorema abstracto de la unidad anterior aplicado al sistema $\\{e^{inx}\\}$: sólo hay que probar que el sistema es **completo**. La prueba combina dos resultados ya demostrados: Fejér (los polinomios trigonométricos aproximan uniformemente a las continuas) y la mejor aproximación ($S_Nf$ es al menos tan buena como $\\sigma_Nf$ en $L^2$).',
    'Las consecuencias son concretas: la igualdad de Parseval $\\frac1{2\\pi}\\int|f|^2=\\sum|\\hat f(n)|^2$ (la energía se conserva al pasar a frecuencias), sumas como $\\sum\\frac1{n^2}=\\frac{\\pi^2}6$, la identificación $L^2\\cong\\ell^2(\\mathbb Z)$ y el lema de Riemann–Lebesgue.',
  ],
  prereqs: [
    { id: 'hilbert', why: 'Mejor aproximación, Bessel, Riesz–Fischer y caracterizaciones de sistemas completos.' },
    { id: 'densidad', why: 'Teorema de Fejér: σ_Nf → f uniformemente para f continua periódica.' },
    { id: 'convergencia_lebesgue', why: 'Convergencia dominada para la densidad de las continuas en L².' },
  ],
  goals: {
    concepts: ['sistema trigonométrico', 'coeficientes de Fourier f̂(n)', 'convergencia en media cuadrática', 'energía', 'isometría L² → ℓ²'],
    results: ['densidad de las continuas periódicas en L²', 'completitud del sistema trigonométrico', 'convergencia en L² de S_Nf', 'Parseval y su forma polarizada', 'L² ≅ ℓ²(ℤ)', 'Riemann–Lebesgue'],
    proofs: ['densidad por truncamiento + escalonadas + trapecios', 'completitud vía Fejér y mejor aproximación', 'Riemann–Lebesgue por densidad de escalonadas en L¹'],
    enables: ['convergencia puntual (núcleos)', 'transformada de Fourier y Plancherel', 'separación de variables en EDP', 'DFT y energía de señales'],
  },
  notation: ['$L^2=L^2(-\\pi,\\pi)$ con $\\langle f,g\\rangle=\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}f\\bar g$ y $\\|f\\|_2^2=\\frac1{2\\pi}\\int|f|^2$; $e_n(x)=e^{inx}$; $\\hat f(n)=\\langle f,e_n\\rangle$; $S_Nf=\\sum_{|n|\\le N}\\hat f(n)e_n$; $\\sigma_Nf$ es la media de Fejér. Con senos y cosenos: $|\\hat f(n)|^2+|\\hat f(-n)|^2=\\frac{a_n^2+b_n^2}2$ para $f$ real.'],
  definitions: [
    { id: 'fl-sistema', name: 'Sistema trigonométrico; serie de Fourier en L²', statement: 'El **sistema trigonométrico** es $\\{e_n\\}_{n\\in\\mathbb Z}$ en $L^2(-\\pi,\\pi)$. Para $f\\in L^2$, su **serie de Fourier** es $\\sum_n\\hat f(n)e^{inx}$, y se dice que **converge en media cuadrática** si $\\|f-S_Nf\\|_2\\to0$.',
      interpretation: ['La versión real $\\{\\frac1{\\sqrt2},\\cos nx,\\sin nx\\}$ con $\\frac1\\pi\\int$ es la de Apostol; ambas son equivalentes.', 'Convergencia en $L^2$ no implica convergencia en ningún punto concreto (contraejemplo).'],
      refs: [AM('§11.4, ejemplo del sistema trigonométrico', '376', 'serie de Fourier respecto del sistema trigonométrico'), ST('cap. 3, §1', '70', 'el espacio R de funciones integrables Riemann en el círculo y su producto interior', 'principal', 'Stein trabaja con funciones integrables Riemann, no con L² de Lebesgue.')] },
  ],
  theorems: [
    { id: 'fl-ortonormal', kind: 'lema', name: 'El sistema trigonométrico es ortonormal', provenance: 'laboratorio', statement: '$\\langle e_n,e_m\\rangle=\\delta_{nm}$ en $L^2(-\\pi,\\pi)$.', hypotheses: ['normalización $\\frac1{2\\pi}$'], conclusion: 'ortonormalidad', uses: ['fl-sistema', 'ri-tfc2'],
      proof: { goal: 'Calcular la integral.', strategy: 'Primitiva de la exponencial.',
        steps: [
          { claim: 'Si $n=m$, $\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}1=1$.', justification: 'Cálculo directo.' },
          { claim: 'Si $k=n-m\\ne0$, $\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}e^{ikx}\\dd x=\\frac1{2\\pi}\\left[\\frac{e^{ikx}}{ik}\\right]_{-\\pi}^{\\pi}=0$, porque $e^{ik\\pi}=e^{-ik\\pi}$.', justification: 'Teorema fundamental del cálculo.', uses: ['ri-tfc2'] },
        ], conclusion: 'Todo lo de la unidad anterior (Bessel, mejor aproximación, Riesz–Fischer) se aplica ya al sistema trigonométrico.' },
      refs: [ST('cap. 3, §1.1', '72–73', 'ortonormalidad de las exponenciales')] },
    { id: 'fl-densidad', kind: 'teorema', name: 'Las continuas periódicas son densas en L²', provenance: 'laboratorio', statement: 'Para cada $f\\in L^2(-\\pi,\\pi)$ y cada $\\varepsilon>0$ existe $g$ continua con $g(-\\pi)=g(\\pi)$ y $\\|f-g\\|_2<\\varepsilon$.', hypotheses: ['$f\\in L^2(-\\pi,\\pi)$ (integral de Lebesgue)'], conclusion: '$C(\\mathbb T)$ es denso en $L^2$', uses: ['cl-dominada-thm', 'leb-superior', 'leb-escalonada'],
      proof: { goal: 'Aproximar en tres etapas: acotada, escalonada, continua.', strategy: 'Cada etapa cuesta $\\varepsilon/3$; las dos primeras con convergencia dominada.',
        steps: [
          { claim: '**Truncar.** Sea $f_M=f$ donde $|f|\\le M$ y $f_M=M\\frac f{|f|}$ donde $|f|>M$. Entonces $|f-f_M|^2\\le|f|^2$ (integrable) y $f-f_M\\to0$ en todo punto cuando $M\\to\\infty$; por convergencia dominada, $\\|f-f_M\\|_2\\to0$.', justification: 'Convergencia dominada con dominante $|f|^2$.', uses: ['cl-dominada-thm'], hintConcept: 'La parte de $f$ por encima de $M$ tiene energía pequeña.' },
          { claim: '**Escalonar.** $f_M$ es integrable en un intervalo acotado, así que hay escalonadas $s_k\\to f_M$ c.t.p. (definición de la integral de Lebesgue por funciones superiores); recortándolas a $[-M,M]$ siguen siendo escalonadas y $|s_k-f_M|^2\\le4M^2$. Por convergencia dominada, $\\|f_M-s_k\\|_2\\to0$.', justification: 'Definición de la integral de Lebesgue y convergencia dominada con dominante constante en un intervalo acotado.', uses: ['leb-superior', 'cl-dominada-thm'], hintTech: 'Recortar: $\\max(-M,\\min(M,s_k))$ sigue siendo escalonada y converge a $f_M$ donde $s_k$ lo hace.' },
          { claim: '**Suavizar.** Una escalonada $s$ con $|s|\\le M$ tiene finitos saltos; sustituyendo cada salto por un segmento de ancho $\\delta$ (y ajustando los extremos para que $g(-\\pi)=g(\\pi)$) se obtiene $g$ continua con $|s-g|\\le2M$ en un conjunto de medida $\\le K\\delta$, donde $K$ es el número de saltos más uno. Así $\\|s-g\\|_2^2\\le\\frac{4M^2K\\delta}{2\\pi}\\to0$.', justification: 'Estimación directa.', uses: ['leb-escalonada'] },
        ], conclusion: 'Por la desigualdad triangular, $\\|f-g\\|_2<\\varepsilon$. La misma prueba vale en $L^1$ (con $|f|$ en lugar de $|f|^2$).' },
      refs: [ST(['cap. 2, §3', 'lema 3.2'], '47', 'aproximación de una función integrable Riemann por continuas en norma L¹', 'complementaria', 'Stein lo hace para funciones integrables Riemann (acotadas), donde no hace falta truncar.'), { book: 'externa', citation: 'G. B. Folland, Real Analysis, 2.ª ed., Wiley 1999', section: 'cap. 6', covers: 'densidad de las continuas de soporte compacto en Lᵖ', verified: 'externa', role: 'complementaria' }] },
    { id: 'fl-completo', kind: 'teorema', name: 'Completitud del sistema trigonométrico; convergencia en L²', provenance: 'libro', statement: 'El sistema $\\{e^{inx}\\}_{n\\in\\mathbb Z}$ es completo en $L^2(-\\pi,\\pi)$. Equivalentemente, para toda $f\\in L^2$: $\\|f-S_Nf\\|_2\\to0$.', hypotheses: ['$f\\in L^2(-\\pi,\\pi)$'], conclusion: '$S_Nf\\to f$ en $L^2$', uses: ['den-fejer', 'h-mejor', 'fl-densidad', 'h-completitud', 'fl-ortonormal'],
      proof: { goal: 'Probar la condición (d) de las caracterizaciones: los polinomios trigonométricos son densos en $L^2$.', strategy: 'Continuas densas en $L^2$; polinomios trigonométricos uniformemente densos en las continuas; y la norma uniforme controla la de $L^2$.',
        steps: [
          { claim: 'Para $g$ continua periódica: $\\|g-\\sigma_Ng\\|_2\\le\\sup|g-\\sigma_Ng|\\to0$.', justification: 'Fejér y $\\|h\\|_2^2=\\frac1{2\\pi}\\int|h|^2\\le\\sup|h|^2$.', uses: ['den-fejer'], hintConcept: 'Con la normalización $\\frac1{2\\pi}$, la norma $L^2$ es una media: nunca supera al supremo.' },
          { claim: 'Dada $f\\in L^2$ y $\\varepsilon>0$, tomamos $g$ continua periódica con $\\|f-g\\|_2<\\frac\\varepsilon2$ y $N$ con $\\|g-\\sigma_Ng\\|_2<\\frac\\varepsilon2$: el polinomio trigonométrico $\\sigma_Ng$ está a distancia $<\\varepsilon$ de $f$.', justification: 'Densidad de las continuas.', uses: ['fl-densidad'] },
          { claim: 'Por (d)⇒(b) de las caracterizaciones, el sistema es completo y $\\|f-S_Nf\\|_2\\to0$. Además, la convergencia es **monótona**: si $p$ es un polinomio trigonométrico de grado $\\le N$, $\\|f-S_Mf\\|_2\\le\\|f-p\\|_2$ para todo $M\\ge N$.', justification: 'Mejor aproximación.', uses: ['h-completitud', 'h-mejor'] },
        ], conclusion: 'Es la prueba de Apostol (teorema 11.16, para $f$ continua) y de Stein (teorema 1.1, para $f$ integrable Riemann), extendida a $L^2$ con la densidad.' },
      refs: [AM(['§11.14', 'teorema 11.16 (a)'], '391–392', 'l.i.m. S_N f = f para f continua y periódica, vía Fejér y el teorema 11.2', 'principal', HYP), ST(['cap. 3', 'teorema 1.1 y su prueba (lema 1.2)'], '70, 78–79', 'convergencia en media cuadrática para f integrable Riemann', 'principal', HYP)] },
    { id: 'fl-parseval', kind: 'teorema', name: 'Igualdad de Parseval (y su forma polarizada)', provenance: 'libro', logic: 'igualdad', statement: 'Para $f,g\\in L^2(-\\pi,\\pi)$: $\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}|f|^2=\\sum_{n\\in\\mathbb Z}|\\hat f(n)|^2$ y $\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}f\\bar g=\\sum_n\\hat f(n)\\overline{\\hat g(n)}$. Para $f$ real, en senos y cosenos: $\\frac1\\pi\\int_{-\\pi}^{\\pi}f^2=\\frac{a_0^2}2+\\sum_{n\\ge1}(a_n^2+b_n^2)$.', hypotheses: ['$f,g\\in L^2$'], conclusion: 'Parseval', uses: ['fl-completo', 'h-completitud'],
      proof: { goal: 'Es la condición (c) de las caracterizaciones de un sistema completo.', strategy: 'Aplicar el teorema abstracto y polarizar.',
        steps: [
          { claim: 'El sistema es completo, luego vale (c): $\\|f\\|_2^2=\\sum|\\hat f(n)|^2$.', justification: 'Caracterizaciones de la completitud.', uses: ['fl-completo', 'h-completitud'] },
          { claim: 'Aplicando la igualdad a $f+i^kg$, $k=0,1,2,3$, y usando la identidad de polarización $\\langle f,g\\rangle=\\frac14\\sum_k i^k\\|f+i^kg\\|^2$ a ambos lados, se obtiene la forma polarizada.', justification: 'Polarización en $L^2$ y en $\\ell^2$ (la misma fórmula).', hintTech: 'Los coeficientes de $f+i^kg$ son $\\hat f(n)+i^k\\hat g(n)$.' },
        ], conclusion: 'Energía en el tiempo = energía en frecuencia. En la página de Fourier del laboratorio esto aparece como el teorema de Plancherel para la transformada.' },
      refs: [AM(['§11.14', 'teorema 11.16 (b)'], '391', 'fórmula de Parseval para f continua y periódica', 'principal', HYP), AM(['§11.5', 'teorema 11.4'], '377', 'Parseval como l.i.m. en sistemas ortonormales', 'complementaria'), ST(['cap. 3', 'teorema 1.3 y lema 1.5'], '80–81', 'Parseval y su forma polarizada para f integrable Riemann', 'principal', HYP)] },
    { id: 'fl-isomorfismo', kind: 'corolario', name: 'L² ≅ ℓ²(ℤ)', provenance: 'laboratorio', statement: 'La aplicación $f\\mapsto(\\hat f(n))_{n\\in\\mathbb Z}$ es una biyección lineal de $L^2(-\\pi,\\pi)$ (módulo igualdad c.t.p.) sobre $\\ell^2(\\mathbb Z)$ que conserva el producto interior.', hypotheses: ['identificar funciones iguales c.t.p.'], conclusion: 'isomorfismo isométrico', uses: ['fl-parseval', 'h-rf', 'lp-riesz-fischer'],
      proof: { goal: 'Isometría + sobreyectividad.', strategy: 'Parseval y Riesz–Fischer.',
        steps: [
          { claim: 'Está bien definida y es isométrica por Parseval; en particular, inyectiva módulo c.t.p.: si $\\hat f=\\hat g$ entonces $\\|f-g\\|_2=0$, es decir, $f=g$ c.t.p.', justification: 'Parseval.', uses: ['fl-parseval'] },
          { claim: 'Dada $(c_n)\\in\\ell^2(\\mathbb Z)$, la serie $\\sum c_ne_n$ converge en $L^2$ (completo) a una $f$ con $\\hat f(n)=c_n$.', justification: 'Riesz–Fischer abstracto con $H=L^2$, completo por Riesz–Fischer.', uses: ['h-rf', 'lp-riesz-fischer'] },
        ], conclusion: 'Toda pregunta sobre $L^2$ se puede traducir a sucesiones de coeficientes; es la base del tratamiento numérico (DFT) y de las EDP.' },
      refs: [AM(['§11.6', 'teorema 11.5'], '379', 'Riesz–Fischer: coeficientes en ℓ² provienen de una f ∈ L²', 'complementaria')] },
    { id: 'fl-rl', kind: 'teorema', name: 'Lema de Riemann–Lebesgue', provenance: 'libro', statement: 'Si $f\\in L^1(-\\pi,\\pi)$, entonces $\\hat f(n)\\to0$ cuando $|n|\\to\\infty$.', hypotheses: ['$f$ integrable Lebesgue'], conclusion: '$\\hat f(n)\\to0$', uses: ['leb-superior', 'cl-levi', 'h-bessel'],
      proof: { goal: 'Probarlo para indicatrices de intervalos y extenderlo por densidad en $L^1$.', strategy: '$f\\mapsto\\hat f(n)$ es lineal y $|\\hat f(n)|\\le\\frac1{2\\pi}\\int|f|$.',
        steps: [
          { claim: 'Si $f=\\mathbf 1_{[a,b]}$, $\\hat f(n)=\\frac1{2\\pi}\\frac{e^{-ina}-e^{-inb}}{in}$, de módulo $\\le\\frac1{\\pi|n|}\\to0$. Por linealidad, vale para toda escalonada.', justification: 'Cálculo directo.' },
          { claim: 'Para $f\\in L^1$ y $\\varepsilon>0$ hay una escalonada $s$ con $\\int|f-s|<\\varepsilon$.', justification: '$f=u-v$ con $u,v$ superiores, límites crecientes de escalonadas; por convergencia monótona, la convergencia es en $L^1$.', uses: ['leb-superior', 'cl-levi'], hintConcept: 'Es exactamente cómo se construyó la integral de Lebesgue.' },
          { claim: '$|\\hat f(n)|\\le|\\hat f(n)-\\hat s(n)|+|\\hat s(n)|\\le\\frac\\varepsilon{2\\pi}+|\\hat s(n)|$, y el último término tiende a $0$.', justification: 'Desigualdad $|\\hat h(n)|\\le\\frac1{2\\pi}\\int|h|$.' },
        ], conclusion: 'Para $f\\in L^2$ es inmediato por Bessel; la versión $L^1$ es más fuerte porque $L^2(-\\pi,\\pi)\\subsetneq L^1(-\\pi,\\pi)$. No da ninguna velocidad (contraejemplo).' },
      refs: [AM(['§11.8', 'teorema 11.6'], '381', 'Riemann–Lebesgue para f ∈ L(I) con sen(αt + β)', 'principal', 'Apostol lo enuncia para cualquier intervalo I y parámetro real α → ∞, no sólo para n entero en (−π, π).'), ST(['cap. 3', 'teorema 1.4'], '80', 'Riemann–Lebesgue para f integrable Riemann (vía Bessel)', 'complementaria', 'Stein lo deduce de Bessel, para funciones integrables Riemann (que están en L²).')] },
  ],
  examples: [
    { title: 'ζ(2) = π²/6 con la onda sierra', level: 1, statement: 'Aplicar Parseval a $f(x)=x$ en $(-\\pi,\\pi)$.', solution: ['$\\hat f(0)=0$ y, integrando por partes, $\\hat f(n)=\\frac{(-1)^n i}{n}$ para $n\\ne0$: $|\\hat f(n)|^2=\\frac1{n^2}$.', '$\\|f\\|_2^2=\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}x^2\\dd x=\\frac{\\pi^2}3$.', 'Parseval: $\\frac{\\pi^2}3=2\\sum_{n\\ge1}\\frac1{n^2}$, luego $\\sum\\frac1{n^2}=\\frac{\\pi^2}6$.'], why: 'Un problema de teoría de números resuelto midiendo energía.' },
    { title: 'Suma de los impares con la onda cuadrada', level: 2, statement: 'Aplicar Parseval a $f=\\operatorname{sgn}x$.', solution: ['$\\hat f(n)=\\frac{2}{i\\pi n}$ para $n$ impar y $0$ para $n$ par.', '$\\|f\\|_2^2=1$.', '$1=2\\sum_{n\\text{ impar}\\ge1}\\frac4{\\pi^2n^2}$, luego $\\sum_{k\\ge0}\\frac1{(2k+1)^2}=\\frac{\\pi^2}8$.'], why: 'La serie de Fourier no converge uniformemente (Gibbs), pero sí en $L^2$: Parseval vale igual.' },
    { title: 'ζ(4) = π⁴/90', level: 3, statement: 'Aplicar Parseval a $f(x)=x^2$ en $(-\\pi,\\pi)$.', solution: ['$\\hat f(0)=\\frac{\\pi^2}3$; $\\hat f(n)=\\frac{2(-1)^n}{n^2}$ para $n\\ne0$.', '$\\|f\\|_2^2=\\frac1{2\\pi}\\int x^4=\\frac{\\pi^4}5$.', '$\\frac{\\pi^4}5=\\frac{\\pi^4}9+2\\sum\\frac4{n^4}$, luego $\\sum\\frac1{n^4}=\\frac18\\left(\\frac{\\pi^4}5-\\frac{\\pi^4}9\\right)=\\frac{\\pi^4}{90}$.'], why: 'Más regularidad ⇒ coeficientes más pequeños ⇒ series que convergen más rápido.' },
    { title: 'Desigualdad de Wirtinger', level: 4, statement: 'Si $f$ es $C^1$, $2\\pi$-periódica y $\\int_{-\\pi}^{\\pi}f=0$, probar que $\\int|f|^2\\le\\int|f\'|^2$, con igualdad sólo para $f=a\\cos x+b\\sin x$.', solution: ['Integrando por partes (la periodicidad anula el término de borde), $\\widehat{f\'}(n)=in\\hat f(n)$; y $\\hat f(0)=0$.', 'Parseval: $\\frac1{2\\pi}\\int|f\'|^2=\\sum n^2|\\hat f(n)|^2\\ge\\sum_{n\\ne0}|\\hat f(n)|^2=\\frac1{2\\pi}\\int|f|^2$.', 'Igualdad ⇔ $\\hat f(n)=0$ para $|n|\\ge2$.'], why: 'Parseval convierte derivadas en multiplicadores: base de la desigualdad isoperimétrica (Stein cap. 4).' },
    { title: 'Velocidad del error en L² según la regularidad', level: 5, statement: 'Estimar $\\|f-S_Nf\\|_2$ para la sierra ($x$), el triángulo ($|x|$) y la parábola ($x^2$).', solution: ['$\\|f-S_Nf\\|_2^2=\\sum_{|n|>N}|\\hat f(n)|^2$ (Parseval aplicado a $f-S_Nf$).', 'Sierra: $2\\sum_{n>N}\\frac1{n^2}\\approx\\frac2N$, error $\\sim N^{-1/2}$.', 'Triángulo: $\\sim\\sum_{n>N,\\ \\text{impar}}\\frac{8}{\\pi^2n^4}\\approx\\frac4{3\\pi^2N^3}$, error $\\sim N^{-3/2}$.', 'Parábola: $\\sum_{n>N}\\frac8{n^4}\\approx\\frac8{3N^3}$, error $\\sim N^{-3/2}$; en ambos casos la extensión periódica es continua con derivada saltando.', 'El experimento comprueba estas tasas.'], why: 'La cola de la serie de coeficientes es exactamente el error cuadrático.' },
  ],
  counterexamples: [
    { title: 'Convergencia en L² sin convergencia puntual', violates: 'confundir modos de convergencia', statement: 'Para la onda cuadrada, $S_Nf(0)=0\\ne f(0)$ según cómo se defina $f(0)$, y cerca del salto $\\sup|f-S_Nf|\\not\\to0$ (Gibbs ≈ 9 % del salto), aunque $\\|f-S_Nf\\|_2\\to0$.', analysis: ['La convergencia en $L^2$ no ve conjuntos de medida pequeña. Existen incluso funciones de $L^1$ cuya serie diverge en casi todo punto (Kolmogórov); para $L^2$, Carleson probó la convergencia c.t.p. (fuera del alcance de la biblioteca).'] },
    { title: 'Riemann–Lebesgue no da velocidad', violates: 'esperar una tasa uniforme', statement: 'Para cualquier sucesión $\\varepsilon_n\\downarrow0$ existe $f\\in L^1$ con $\\hat f(n)$ que no es $O(\\varepsilon_n)$.', analysis: ['Sólo la regularidad (derivadas, variación acotada) da tasas como $O(1/n)$.', 'Lo dejamos enunciado sin prueba: la construcción excede la biblioteca.'] },
    { title: 'ℓ² ⊄ ℓ¹: coeficientes de cuadrado sumable que no son sumables', violates: 'convergencia uniforme de la serie', statement: '$c_n=\\frac1n$ ($n\\ge1$) está en $\\ell^2$ y no en $\\ell^1$: $\\sum\\frac{e^{inx}}n$ define una $f\\in L^2$ (Riesz–Fischer), pero la serie no converge absolutamente, y su suma no es continua ($-\\log|2\\sin\\frac x2|$ en la parte real).', analysis: ['$\\sum|c_n|<\\infty$ sí garantiza convergencia uniforme (M-test) y $f$ continua.'] },
    { title: 'Un sistema ortonormal infinito que no es completo', violates: 'completitud', statement: '$\\{\\sin nx\\}_{n\\ge1}$ (normalizado) no es completo en $L^2(-\\pi,\\pi)$: $f=1$ es ortogonal a todos. Sí lo es en $L^2(0,\\pi)$.', analysis: ['Completitud depende del espacio: en $(0,\\pi)$ toda $f$ se extiende de forma impar.'] },
  ],
  experiments: [
    { id: 'parseval', title: 'Parseval parcial y error en L² frente al error uniforme', studies: 'las sumas parciales $\\sum_{|n|\\le N}|\\hat f(n)|^2$ frente a $\\|f\\|_2^2$, el error cuadrático $\\|f-S_Nf\\|_2^2$ (la cola de Parseval) y, para comparar, el error uniforme $\\sup|f-S_Nf|$ medido en una malla',
      hypotheses: 'coeficientes exactos (fórmulas cerradas) para sierra, cuadrada, triángulo y parábola; el error uniforme se mide numéricamente en 4001 puntos y no es exacto cerca de los saltos',
      params: 'la función y N', expected: 'el error $\\|f-S_Nf\\|_2$ tiende a $0$ siempre, como $N^{-1/2}$ en las discontinuas y como $N^{-3/2}$ en las continuas; el error uniforme no tiende a $0$ en las discontinuas (Gibbs)',
      conclusion: 'la convergencia en media cuadrática no exige continuidad; la uniforme sí',
      cannotConclude: 'el experimento verifica Parseval para cuatro funciones con coeficientes conocidos; no demuestra la completitud del sistema, que requiere el argumento de densidad.' },
  ],
  exercises: [
    { id: 'fl-e1', skill: 'comprension', difficulty: 1, prompt: 'Para $f=\\operatorname{sgn}x$, ¿qué afirmación es correcta?',
      check: { type: 'opcion', options: [
        { text: '‖f − S_Nf‖₂ → 0 pero sup|f − S_Nf| no tiende a 0.', correct: true, feedback: 'Convergencia en L² sin convergencia uniforme.' },
        { text: 'S_Nf → f uniformemente.', correct: false, feedback: 'Imposible: el límite uniforme de continuas es continuo.' },
        { text: 'La serie de Fourier no converge en ningún sentido.', correct: false, feedback: 'Converge en L² (y puntualmente fuera de los saltos).' },
        { text: 'Parseval no se aplica porque f es discontinua.', correct: false, feedback: 'Parseval vale para toda f ∈ L².' }] },
      hints: ['¿Puede un límite uniforme de continuas tener saltos?', 'Parseval vale en L².'], solution: ['Converge en $L^2$; no uniformemente.'] },
    { id: 'fl-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca los ingredientes usados en la prueba de la completitud del sistema trigonométrico.',
      check: { type: 'multiple', options: [
        { text: 'Teorema de Fejér', correct: true, feedback: 'Da polinomios trigonométricos uniformemente cerca de cada continua.' },
        { text: 'Densidad de las continuas en L²', correct: true, feedback: 'Para pasar de continuas a L².' },
        { text: '‖h‖₂ ≤ sup|h|', correct: true, feedback: 'Con la normalización 1/2π.' },
        { text: 'Convergencia puntual de S_Nf (Dirichlet)', correct: false, feedback: 'No hace falta: Fejér la sustituye.' },
        { text: 'Mejor aproximación', correct: true, feedback: 'S_Nf es al menos tan bueno como σ_Nf.' }] },
      hints: ['La prueba no usa ningún criterio de convergencia puntual.', 'Cuatro ingredientes.'], solution: ['Fejér, densidad, $\\|h\\|_2\\le\\sup|h|$ y mejor aproximación.'] },
    { id: 'fl-e3', skill: 'calculo', difficulty: 3, prompt: 'Usa Parseval con $f=|x|$ ($\\hat f(0)=\\frac\\pi2$, $|\\hat f(n)|^2=\\frac{4}{\\pi^2n^4}$ para $n$ impar, $0$ para $n$ par $\\ne0$, y $\\|f\\|_2^2=\\frac{\\pi^2}3$) para calcular $\\sum_{k\\ge0}\\frac1{(2k+1)^4}$.',
      check: { type: 'numero', value: Math.PI ** 4 / 96, tol: 1e-3, misconceptions: [{ value: Math.PI ** 4 / 48, tol: 1e-3, feedback: 'Recuerda que n y −n contribuyen los dos: hay un factor 2.' }, { value: Math.PI ** 4 / 90, tol: 1e-3, feedback: 'Ésa es la suma sobre todos los n ≥ 1.' }] },
      hints: ['π²/3 = π²/4 + 2·(4/π²)·Σ_{impar} 1/n⁴.', 'Despeja: Σ = (π²/12)·(π²/8).'], solution: ['$\\frac{\\pi^2}3-\\frac{\\pi^2}4=\\frac{\\pi^2}{12}=\\frac8{\\pi^2}\\sum_{\\text{impar}}\\frac1{n^4}$, luego $\\sum=\\frac{\\pi^4}{96}\\approx1{,}0147$.'] },
    { id: 'fl-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de que $\\|f-S_Nf\\|_2\\to0$ para toda $f\\in L^2$.',
      check: { type: 'orden', steps: [
        'Se elige g continua y periódica con ‖f − g‖₂ < ε/2.',
        'Por Fejér, hay N con sup|g − σ_Ng| < ε/2, luego ‖g − σ_Ng‖₂ < ε/2.',
        'Así el polinomio trigonométrico σ_Ng está a distancia < ε de f en L².',
        'Por la mejor aproximación, ‖f − S_Mf‖₂ ≤ ‖f − σ_Ng‖₂ < ε para todo M ≥ N.'], feedbackWrong: 'Primero densidad, luego Fejér, y la mejor aproximación al final.' },
      hints: ['Empieza aproximando f por algo continuo.', 'La mejor aproximación compara S_M con cualquier polinomio de grado ≤ M.'], solution: ['Densidad → Fejér → triangular → mejor aproximación.'] },
    { id: 'fl-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Cuál de estos sistemas ortonormales **no** es completo en $L^2(-\\pi,\\pi)$?',
      check: { type: 'opcion', options: [
        { text: '{sin nx / ‖sin nx‖₂}_{n≥1}', correct: true, feedback: 'f = 1 (o cualquier función par) es ortogonal a todos.' },
        { text: '{e^{inx}}_{n∈ℤ}', correct: false, feedback: 'Es el teorema de la unidad.' },
        { text: '{1, √2 cos nx, √2 sin nx}_{n≥1}', correct: false, feedback: 'Es el sistema trigonométrico real; completo.' },
        { text: '{e^{inx}}_{n∈ℤ} reordenado', correct: false, feedback: 'Reordenar no cambia la completitud.' }] },
      hints: ['Busca una función no nula ortogonal a todos.', 'Piensa en la paridad.'], solution: ['Los senos sólo generan las funciones impares.'] },
    { id: 'fl-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, para la sierra $f(x)=x$, el error cuadrático tras $N=10$ es $\\|f-S_{10}f\\|_2^2=\\frac{\\pi^2}3-2\\sum_{n=1}^{10}\\frac1{n^2}$. Calcúlalo (4 decimales).',
      check: { type: 'numero', value: Math.PI ** 2 / 3 - 2 * Array.from({ length: 10 }, (_, k) => 1 / (k + 1) ** 2).reduce((a, b) => a + b, 0), tol: 1e-3, misconceptions: [{ value: Math.PI ** 2 / 6 - Array.from({ length: 10 }, (_, k) => 1 / (k + 1) ** 2).reduce((a, b) => a + b, 0), tol: 1e-4, feedback: 'Olvidaste el factor 2 de n y −n.' }] },
      hints: ['Σ_{n≤10} 1/n² ≈ 1,5498.', 'π²/3 ≈ 3,2899.'], solution: ['$\\approx3{,}2899-3{,}0995\\approx0{,}1903$; compárese con $\\frac2N=0{,}2$.'] },
    { id: 'fl-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que si $f\\in L^2(-\\pi,\\pi)$ y todos sus coeficientes de Fourier son nulos, entonces $f=0$ c.t.p. ¿Por qué no basta la unicidad para continuas de la unidad de densidad? Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Usé Parseval: ‖f‖₂² = Σ|f̂(n)|² = 0.', 'Concluí f = 0 c.t.p. (no en todo punto).', 'Expliqué que la unicidad para continuas usa Fejér uniforme y no se aplica a f discontinuas.'] },
      hints: ['Parseval.', '‖f‖₂ = 0 ⇔ f = 0 c.t.p.'], solution: ['Parseval da $\\|f\\|_2=0$, luego $f=0$ c.t.p. La unicidad de la unidad de densidad asume $f$ continua; aquí la completitud en $L^2$ lo extiende a toda $f\\in L^2$, al precio de concluir sólo «c.t.p.».'] },
    { id: 'fl-e8', skill: 'integrador', difficulty: 5, prompt: 'Sea $u(t,x)$ la solución de la ecuación del calor $u_t=u_{xx}$ en el círculo con dato $f\\in L^2$: $u(t,\\cdot)=\\sum\\hat f(n)e^{-n^2t}e^{inx}$. Demuestra con Parseval que $\\|u(t)\\|_2\\le\\|f\\|_2$, que $\\|u(t)-f\\|_2\\to0$ cuando $t\\to0^+$ y que $u(t,\\cdot)$ es $C^\\infty$ para $t>0$. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Usé |e^{−n²t}| ≤ 1 y Parseval para ‖u(t)‖₂ ≤ ‖f‖₂.', 'Para t → 0 usé convergencia dominada en ℓ² (o un argumento ε/2 con la cola).', 'Para la suavidad usé que n^k e^{−n²t} está acotado y el M-test para las derivadas.', 'Relacioné el resultado con la página de EDP del laboratorio.'] },
      hints: ['‖u(t) − f‖₂² = Σ|f̂(n)|²(1 − e^{−n²t})².', 'Cada término → 0 y está dominado por |f̂(n)|².'], solution: ['$\\|u(t)\\|_2^2=\\sum|\\hat f(n)|^2e^{-2n^2t}\\le\\|f\\|_2^2$. $\\|u(t)-f\\|_2^2=\\sum|\\hat f(n)|^2(1-e^{-n^2t})^2\\to0$ por convergencia dominada para series. Para $t>0$, $\\sum|n|^k|\\hat f(n)|e^{-n^2t}<\\infty$ (pues $|\\hat f(n)|\\le\\|f\\|_2$), así que todas las series derivadas convergen uniformemente (M-test e intercambio de derivada y serie).'] },
  ],
  connections: [
    '**Núcleos de Dirichlet y Fejér (siguiente):** la convergencia puntual y uniforme necesita hipótesis adicionales (Dini, Jordan, Fejér); esta unidad muestra que en $L^2$ no hacen falta.',
    '**Transformada de Fourier y Plancherel:** la versión continua de Parseval, $\\|\\hat f\\|_2=\\|f\\|_2$, se prueba con la misma idea (densidad + identidad en una clase buena).',
    '**EDP del laboratorio:** la energía de la solución del calor decrece porque cada modo se multiplica por $e^{-n^2t}\\le1$ (ejercicio integrador); la cuerda vibrante conserva $\\sum n^2|\\hat f(n)|^2$.',
    '**DFT y procesamiento de señales:** Parseval discreto $\\sum|x_k|^2=\\frac1N\\sum|X_k|^2$ es la versión finita de esta unidad.',
  ],
  refs: [
    AM(['cap. 11, §11.4–11.8 y §11.14', 'teoremas 11.4, 11.5, 11.6, 11.16'], '376–392', 'sistema trigonométrico, Bessel, Parseval, Riesz–Fischer, Riemann–Lebesgue, Parseval para continuas vía Fejér', 'principal', HYP),
    ST(['cap. 3, §1', 'teoremas 1.1, 1.3, 1.4; lemas 1.2, 1.5'], '70–81', 'convergencia en media cuadrática, Parseval, Riemann–Lebesgue', 'principal', HYP),
    LAY('§6.8, aproximación de Fourier', '388–389', 'coeficientes de Fourier como proyecciones ortogonales en C[0, 2π]'),
    { book: 'marsden', section: '§10.2–10.3', covers: 'familias ortogonales, completitud y teoremas de convergencia', verified: 'indice', role: 'complementaria' },
  ],
};
