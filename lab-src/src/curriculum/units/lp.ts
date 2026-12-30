import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';

const AM = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'apostol_am', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const ONLY2 = 'Apostol sólo trata L² (y L¹ = L(I)), y no cocienta por igualdad c.t.p.: trabaja con una seminorma («espacio semimétrico»). Hölder y Minkowski para p general no están en la biblioteca; las pruebas son del laboratorio, con Folland (externo, no verificado) como referencia estándar.';
const FOL = { book: 'externa' as const, citation: 'G. B. Folland, Real Analysis, 2.ª ed., Wiley 1999', verified: 'externa' as const, role: 'complementaria' as const };

export const LP: Unit = {
  id: 'lp', concept: 'lp', block: 'V', title: 'Espacios Lᵖ: Hölder, Minkowski y Riesz–Fischer',
  motivation: [
    'La energía de una señal es $\\int|f|^2$; su «masa», $\\int|f|$; su amplitud máxima, $\\sup|f|$. Cada una define un espacio: $L^2$, $L^1$, $L^\\infty$, y en general $L^p$ con $\\|f\\|_p=\\left(\\int|f|^p\\right)^{1/p}$. Las series de Fourier convergen de forma natural en $L^2$, y la transformada de Fourier está definida en $L^1$ y se extiende a $L^2$.',
    'El resultado central es que estos espacios son **completos** (Riesz–Fischer). Es exactamente lo que le faltaba a $C[a,b]$ con el error medio: los límites de funciones continuas en media están en $L^p$. Sin completitud no habría teoría de Fourier en $L^2$: no se podría garantizar que una sucesión de coeficientes con $\\sum|c_n|^2<\\infty$ corresponde a una función.',
    'Las herramientas son dos desigualdades: Hölder ($\\int|fg|\\le\\|f\\|_p\\|g\\|_q$) y Minkowski (la desigualdad triangular de $\\|\\cdot\\|_p$). Ambas salen de una desigualdad numérica elemental (Young).',
  ],
  prereqs: [
    { id: 'normados', why: 'Normas, Banach, criterio de las series.' },
    { id: 'lebesgue', why: 'L(I), funciones medibles, iguales c.t.p.' },
    { id: 'convergencia_lebesgue', why: 'Levi y convergencia dominada (completitud).' },
  ],
  goals: {
    concepts: ['Lᵖ(I) como espacio de clases', 'exponentes conjugados', 'L^∞ y supremo esencial', 'convergencia en Lᵖ', 'inclusiones entre Lᵖ'],
    results: ['Young', 'Hölder (y Cauchy–Schwarz)', 'Minkowski', '‖f‖_p = 0 ⇔ f = 0 c.t.p.', 'Riesz–Fischer (completitud)', 'convergencia en Lᵖ ⇒ subsucesión c.t.p.', 'inclusiones en intervalos acotados'],
    proofs: ['Young', 'Hölder', 'Minkowski', 'Riesz–Fischer', 'inclusión L² ⊂ L¹ en intervalos acotados'],
    enables: ['espacios de Hilbert (L²)', 'series de Fourier en L²', 'transformada de Fourier en L¹ y L²', 'Sobolev'],
  },
  notation: ['$1\\le p<\\infty$; $q=\\frac p{p-1}$ es el **exponente conjugado** ($\\frac1p+\\frac1q=1$; $q=\\infty$ si $p=1$). $\\|f\\|_\\infty=\\operatorname{ess\\,sup}|f|=\\inf\\{M:|f|\\le M\\text{ c.t.p.}\\}$.'],
  definitions: [
    { id: 'lp-espacio', name: 'El espacio Lᵖ(I)', statement: 'Para $1\\le p<\\infty$, $\\mathcal L^p(I)$ es el conjunto de funciones medibles $f$ con $|f|^p\\in L(I)$, y $\\|f\\|_p=\\left(\\int_I|f|^p\\right)^{1/p}$. $L^p(I)$ es el cociente de $\\mathcal L^p(I)$ por la relación «$f=g$ c.t.p.». $L^\\infty(I)$: medibles acotadas c.t.p., con el supremo esencial.',
      interpretation: ['Un elemento de $L^p$ es una **clase** de funciones; no tiene sentido «el valor en un punto».', '$L^1(I)=L(I)/\\!\\sim$; $L^2$ = funciones de cuadrado integrable (energía finita).', 'Apostol escribe $L^2(I)$ para el conjunto sin cocientar y lo trata como espacio semimétrico.'],
      refs: [AM(['§10.22', 'definición 10.53 y teorema 10.54'], '358', 'L²(I): funciones medibles de cuadrado integrable; es un espacio vectorial', 'principal', ONLY2), AM('§10.23', '360', 'L²(I) como espacio semimétrico', 'complementaria'), { ...FOL, section: 'cap. 6', covers: 'Lᵖ general' }] },
  ],
  theorems: [
    { id: 'lp-young', kind: 'lema', name: 'Desigualdad de Young', provenance: 'laboratorio', statement: 'Si $a,b\\ge0$ y $\\frac1p+\\frac1q=1$ con $1<p<\\infty$: $ab\\le\\frac{a^p}p+\\frac{b^q}q$, con igualdad si y sólo si $a^p=b^q$.', hypotheses: ['$a,b\\ge0$', '$p,q$ conjugados'], conclusion: '$ab\\le\\frac{a^p}p+\\frac{b^q}q$', uses: ['d-tvm', 'd-monotonia'],
      proof: { goal: 'Usar la concavidad del logaritmo (o un estudio de una función de una variable).', strategy: 'Para $a,b>0$: $\\ln\\left(\\frac{a^p}p+\\frac{b^q}q\\right)\\ge\\frac1p\\ln a^p+\\frac1q\\ln b^q=\\ln(ab)$.',
        steps: [
          { claim: 'Si $a=0$ o $b=0$ es trivial. Si no, $\\ln$ es cóncava en $(0,\\infty)$: $\\ln(\\lambda u+(1-\\lambda)v)\\ge\\lambda\\ln u+(1-\\lambda)\\ln v$ para $\\lambda\\in[0,1]$.', justification: '$(\\ln)\'\'=-\\frac1{x^2}<0$; una función con segunda derivada negativa es cóncava (consecuencia del valor medio).', uses: ['d-tvm', 'd-monotonia'], hintTech: 'Concavidad: la cuerda queda por debajo de la gráfica.' },
          { claim: 'Con $\\lambda=\\frac1p$, $u=a^p$, $v=b^q$: $\\ln\\left(\\frac{a^p}p+\\frac{b^q}q\\right)\\ge\\ln a+\\ln b$.', justification: '$1-\\frac1p=\\frac1q$.' },
          { claim: 'Aplicando la exponencial (creciente): $ab\\le\\frac{a^p}p+\\frac{b^q}q$. Por la concavidad estricta, hay igualdad si y sólo si $u=v$, es decir, $a^p=b^q$. (Si $a=0$, la igualdad pide $b^q=0$, que es lo mismo; igual si $b=0$.)', justification: 'Monotonía de $\\exp$.' },
        ], conclusion: 'Para $p=q=2$ es $ab\\le\\frac{a^2+b^2}2$, que equivale a $(a-b)^2\\ge0$.' } },
    { id: 'lp-holder', kind: 'teorema', name: 'Desigualdad de Hölder', provenance: 'laboratorio', statement: 'Si $f\\in L^p(I)$, $g\\in L^q(I)$ con $\\frac1p+\\frac1q=1$ ($1\\le p\\le\\infty$), entonces $fg\\in L^1(I)$ y $\\int|fg|\\le\\|f\\|_p\\|g\\|_q$. Para $p=q=2$ es la desigualdad de Cauchy–Schwarz.', hypotheses: ['$f\\in L^p$, $g\\in L^q$', '$p,q$ conjugados'], conclusion: '$\\|fg\\|_1\\le\\|f\\|_p\\|g\\|_q$', uses: ['lp-young', 'leb-medible', 'leb-cero'],
      proof: { goal: 'Normalizar y aplicar Young punto a punto.', strategy: 'Si $\\|f\\|_p=\\|g\\|_q=1$, integrar $|f||g|\\le\\frac{|f|^p}p+\\frac{|g|^q}q$ da $\\le1$.',
        steps: [
          { claim: 'Si $\\|f\\|_p=0$, $f=0$ c.t.p. y $fg=0$ c.t.p.: trivial. Igual si $\\|g\\|_q=0$. Caso $p=1$, $q=\\infty$: $|fg|\\le\\|g\\|_\\infty|f|$ c.t.p.', justification: 'Funciones nulas c.t.p.', uses: ['leb-cero'] },
          { claim: 'Si no, $F=\\frac{|f|}{\\|f\\|_p}$ y $G=\\frac{|g|}{\\|g\\|_q}$ tienen $\\int F^p=\\int G^q=1$, y por Young $FG\\le\\frac{F^p}p+\\frac{G^q}q$ en cada punto.', justification: 'Young con $a=F(x)$, $b=G(x)$.', uses: ['lp-young'] },
          { claim: '$FG$ es medible y está dominada por una integrable: $FG\\in L$, con $\\int FG\\le\\frac1p+\\frac1q=1$.', justification: 'Medible dominada por integrable; monotonía.', uses: ['leb-medible', 'cl-medible-dominada'], hintConcept: 'Después de normalizar, la cota es exactamente 1.' },
          { claim: 'Deshaciendo la normalización: $\\int|fg|\\le\\|f\\|_p\\|g\\|_q$.', justification: 'Homogeneidad.' },
        ], conclusion: 'Hay igualdad si y sólo si $|f|^p$ y $|g|^q$ son proporcionales c.t.p. El experimento lo verifica con potencias.' },
      refs: [AM(['§10.22', 'teorema 10.55'], '358', 'producto interior en L² y desigualdad de Cauchy–Schwarz (caso p = 2)', 'principal', ONLY2), AM(['§1.19', 'teorema 1.23'], '17', 'Cauchy–Schwarz para sumas', 'complementaria'), { ...FOL, section: 'cap. 6, §6.1', covers: 'Hölder y Minkowski' }] },
    { id: 'lp-minkowski', kind: 'teorema', name: 'Desigualdad de Minkowski', provenance: 'laboratorio', statement: 'Si $f,g\\in L^p(I)$, $1\\le p\\le\\infty$, entonces $f+g\\in L^p(I)$ y $\\|f+g\\|_p\\le\\|f\\|_p+\\|g\\|_p$. Así $\\|\\cdot\\|_p$ es una norma en $L^p(I)$.', hypotheses: ['$f,g\\in L^p$'], conclusion: '$\\|f+g\\|_p\\le\\|f\\|_p+\\|g\\|_p$', uses: ['lp-holder'],
      proof: { goal: 'Escribir $|f+g|^p=|f+g|\\,|f+g|^{p-1}$ y aplicar Hölder a cada sumando.', strategy: 'El exponente conjugado de $p$ cumple $(p-1)q=p$.',
        steps: [
          { claim: '$f+g\\in L^p$: $|f+g|^p\\le(2\\max(|f|,|g|))^p\\le2^p(|f|^p+|g|^p)$, integrable. Los casos $p=1$ y $p=\\infty$ son la desigualdad triangular punto a punto.', justification: 'Cota elemental; medible dominada por integrable.' },
          { claim: '$\\int|f+g|^p\\le\\int|f|\\,|f+g|^{p-1}+\\int|g|\\,|f+g|^{p-1}$.', justification: 'Desigualdad triangular punto a punto.' },
          { claim: 'Por Hölder, cada término es $\\le\\|f\\|_p\\left(\\int|f+g|^{(p-1)q}\\right)^{1/q}=\\|f\\|_p\\|f+g\\|_p^{p/q}$ (y lo mismo con $g$), pues $(p-1)q=p$.', justification: 'Hölder con exponentes $p$ y $q$.', uses: ['lp-holder'], hintTech: '$|f+g|^{p-1}\\in L^q$ porque su potencia $q$ es $|f+g|^p$.' },
          { claim: 'Así $\\|f+g\\|_p^p\\le(\\|f\\|_p+\\|g\\|_p)\\|f+g\\|_p^{p-1}$; dividiendo (si $\\|f+g\\|_p\\ne0$) se obtiene la desigualdad.', justification: '$p-\\frac pq=1$.' },
        ], conclusion: 'Junto con «$\\|f\\|_p=0\\Rightarrow f=0$ c.t.p.» (en el cociente, $f=0$), $L^p(I)$ es un espacio normado. Para $p<1$ falla (las «bolas» no son convexas, como en la unidad de espacios métricos).' },
      refs: [{ ...FOL, section: 'cap. 6, §6.1', covers: 'desigualdad de Minkowski' }, AM(['cap. 1', 'ejercicio 1.25'], '33', 'Minkowski para sumas en ℝⁿ (p = 2), como ejercicio', 'complementaria')] },
    { id: 'lp-riesz-fischer', kind: 'teorema', name: 'Teorema de Riesz–Fischer (completitud de Lᵖ)', provenance: 'libro', statement: '$L^p(I)$ es un espacio de Banach para $1\\le p<\\infty$. Además, si $\\|f_n-f\\|_p\\to0$, alguna subsucesión converge a $f$ c.t.p.', hypotheses: ['$1\\le p<\\infty$'], conclusion: '$L^p(I)$ completo', uses: ['nor-series', 'lp-minkowski', 'cl-levi', 'cl-dominada-thm'],
      proof: { goal: 'Por el criterio de las series: si $\\sum\\|g_k\\|_p=B<\\infty$, la serie $\\sum g_k$ converge en $L^p$.', strategy: 'Controlar $G=\\sum|g_k|$ con Minkowski y Levi; luego convergencia dominada.',
        steps: [
          { claim: 'Sea $G_n=\\sum_{k\\le n}|g_k|$. Por Minkowski, $\\|G_n\\|_p\\le B$, es decir $\\int G_n^p\\le B^p$.', justification: 'Desigualdad de Minkowski.', uses: ['lp-minkowski'] },
          { claim: '$G_n^p$ crece hacia $G^p$ con $G=\\sum|g_k|$; por Levi, $G^p\\in L$ con $\\int G^p\\le B^p$. En particular $G<\\infty$ c.t.p.', justification: 'Teorema de Levi.', uses: ['cl-levi'] },
          { claim: 'Donde $G<\\infty$, la serie $\\sum g_k(x)$ converge absolutamente: sea $f(x)$ su suma. $|f|\\le G$, así que $f\\in L^p$.', justification: 'Convergencia absoluta de series numéricas.', uses: ['se-abs'] },
          { claim: '$\\left|f-\\sum_{k\\le n}g_k\\right|^p\\le(2G)^p$, integrable, y tiende a $0$ c.t.p.: por convergencia dominada, $\\left\\|f-\\sum_{k\\le n}g_k\\right\\|_p\\to0$.', justification: 'Convergencia dominada.', uses: ['cl-dominada-thm'], hintConcept: 'La misma $G$ sirve de dominante para toda la sucesión.' },
          { claim: 'Por el criterio de las series, $L^p$ es completo. La prueba del criterio extrae una subsucesión $f_{n_k}$ con $\\|f_{n_{k+1}}-f_{n_k}\\|_p<2^{-k}$, y los pasos 2–3 muestran que converge c.t.p.', justification: 'Criterio de completitud por series.', uses: ['nor-series'] },
        ], conclusion: 'La sucesión completa puede no converger en ningún punto (contraejemplo de la «máquina de escribir»), aunque converja en $L^p$.' },
      refs: [AM(['§10.24', 'teorema 10.56'], '360', 'series en L² con Σ‖gₙ‖ < ∞ convergen c.t.p. y en norma'), AM(['§10.25', 'teorema 10.57 (Riesz–Fischer)'], '362', 'toda sucesión de Cauchy de L² converge en L²', 'principal', 'Apostol lo prueba para p = 2 con la misma estructura; el caso general es igual con Minkowski en lugar de Cauchy–Schwarz.')] },
    { id: 'lp-inclusion', kind: 'proposicion', name: 'Inclusiones en un intervalo acotado', provenance: 'laboratorio', statement: 'Si $I$ es acotado de longitud $|I|$ y $1\\le p<r\\le\\infty$, entonces $L^r(I)\\subseteq L^p(I)$ y $\\|f\\|_p\\le|I|^{\\frac1p-\\frac1r}\\|f\\|_r$. En particular $L^2(I)\\subseteq L^1(I)$ con $\\|f\\|_1\\le\\sqrt{|I|}\\,\\|f\\|_2$.', hypotheses: ['$I$ acotado', '$p<r$'], conclusion: '$L^r\\subseteq L^p$', uses: ['lp-holder'],
      proof: { goal: 'Aplicar Hölder a $|f|^p\\cdot1$.', strategy: 'Exponentes $\\frac rp$ y su conjugado.',
        steps: [
          { claim: 'Si $r=\\infty$, $\\int|f|^p\\le\\|f\\|_\\infty^p|I|$ y basta tomar raíces. Si $r<\\infty$, con $s=\\frac rp>1$ y su conjugado $s\'$: $\\int|f|^p\\cdot1\\le\\left(\\int|f|^r\\right)^{p/r}\\left(\\int1\\right)^{1/s\'}$.', justification: 'Hölder; $1\\in L^{s\'}(I)$ porque $I$ es acotado.', uses: ['lp-holder'] },
          { claim: '$\\frac1{s\'}=1-\\frac pr$; elevando a $\\frac1p$: $\\|f\\|_p\\le|I|^{\\frac1p-\\frac1r}\\|f\\|_r$.', justification: 'Álgebra de exponentes.' },
        ], conclusion: 'En $\\mathbb R$ no hay inclusiones: $\\frac1x\\mathbf 1_{[1,\\infty)}\\in L^2\\setminus L^1$ y $x^{-1/2}\\mathbf 1_{(0,1]}\\in L^1\\setminus L^2$. Por eso la transformada de Fourier en $L^2(\\mathbb R)$ no puede definirse con la integral directamente.' } },
  ],
  examples: [
    { title: '¿En qué Lᵖ está x^{−a}?', level: 1, statement: 'Para $a>0$, ¿para qué $p$ está $x^{-a}$ en $L^p(0,1]$?', solution: ['$\\int_0^1x^{-ap}\\dd x<\\infty\\iff ap<1\\iff p<\\frac1a$.', 'Ejemplo: $x^{-1/2}\\in L^1$ y $\\notin L^2$; $x^{-1/3}\\in L^2$.', 'El experimento calcula las integrales truncadas $\\int\\min(n,x^{-a})^p$: convergen si $ap<1$ y crecen sin cota si $ap\\ge1$.'], why: 'Cerca de una singularidad, $p$ grande es más exigente.' },
    { title: 'Hölder con igualdad', level: 2, statement: 'Para $f=x^{-1/4}$ y $g=x^{-1/4}$ en $(0,1]$, comparar $\\int fg$ con $\\|f\\|_2\\|g\\|_2$.', solution: ['$\\int x^{-1/2}=2$.', '$\\|f\\|_2^2=\\int x^{-1/2}=2$, así que $\\|f\\|_2\\|g\\|_2=2$.', 'Igualdad: $f$ y $g$ son proporcionales, como predice la condición de igualdad de Cauchy–Schwarz.'], why: 'Prueba la condición de igualdad en un caso concreto.' },
    { title: 'Convergencia en L² sin convergencia uniforme', level: 3, statement: 'Mostrar que $x^n\\to0$ en $L^2(0,1)$ y calcular la velocidad.', solution: ['$\\|x^n\\|_2^2=\\frac1{2n+1}\\to0$.', 'No hay convergencia uniforme ($\\sup=1$) y el límite puntual $\\mathbf 1_{\\{1\\}}$ es $0$ en $L^2$ (igual c.t.p. a $0$).'], why: 'En $L^p$ la convergencia mide el error medio, no el máximo.' },
    { title: 'La máquina de escribir', level: 4, statement: 'Enumerar los intervalos diádicos $[\\frac j{2^k},\\frac{j+1}{2^k}]$ ($k=0,1,\\dots$; $j=0,\\dots,2^k-1$) y sea $f_n$ la indicatriz del $n$-ésimo. Probar que $f_n\\to0$ en $L^p(0,1)$ pero $f_n(x)$ no converge para ningún $x$.', solution: ['$\\|f_n\\|_p^p$ = longitud del intervalo $=2^{-k}\\to0$.', 'Para cada $x$ y cada $k$, algún intervalo de nivel $k$ contiene a $x$: $f_n(x)=1$ para infinitos $n$, y $=0$ para infinitos otros.', 'La subsucesión de los intervalos $[0,2^{-k}]$ sí tiende a $0$ en todo $x>0$, como garantiza Riesz–Fischer.'], why: 'Convergencia en $L^p$ no implica convergencia c.t.p.; sólo para una subsucesión.' },
    { title: 'Coeficientes de una función de L²', level: 5, statement: 'Si $f\\in L^2(-\\pi,\\pi)$, probar que sus coeficientes de Fourier existen y que $|\\hat f(n)|\\le\\frac1{\\sqrt{2\\pi}}\\|f\\|_2$.', solution: ['$L^2(-\\pi,\\pi)\\subseteq L^1(-\\pi,\\pi)$ (intervalo acotado): $fe^{-inx}\\in L^1$.', '$|\\hat f(n)|=\\frac1{2\\pi}\\left|\\int fe^{-inx}\\right|\\le\\frac1{2\\pi}\\|f\\|_1\\le\\frac{\\sqrt{2\\pi}}{2\\pi}\\|f\\|_2$.', 'La cota buena es Bessel: $\\sum|\\hat f(n)|^2\\le\\frac1{2\\pi}\\|f\\|_2^2$ (bloque VI).'], why: 'Las inclusiones $L^p$ en dominios acotados dan sentido a la teoría de Fourier en $L^2$.' },
  ],
  counterexamples: [
    { title: 'Convergencia en Lᵖ sin convergencia en ningún punto', violates: 'convergencia c.t.p.', statement: 'La «máquina de escribir» (ejemplo de nivel 4).', analysis: ['Riesz–Fischer sólo garantiza una subsucesión c.t.p.'] },
    { title: 'Convergencia c.t.p. sin convergencia en Lᵖ', violates: 'dominación', statement: '$f_n=n^{1/p}\\mathbf 1_{(0,1/n)}\\to0$ c.t.p. y $\\|f_n\\|_p=1$.', analysis: ['Sin dominación no se puede pasar de c.t.p. a $L^p$.'] },
    { title: 'Sin inclusiones en ℝ', violates: 'dominio acotado', statement: '$\\frac1x\\mathbf 1_{[1,\\infty)}\\in L^2(\\mathbb R)\\setminus L^1(\\mathbb R)$ y $x^{-1/2}\\mathbf 1_{(0,1]}\\in L^1\\setminus L^2$.', analysis: ['$L^2$ admite colas más gruesas que $L^1$ ($\\frac1x$ en el infinito) y $L^1$ admite singularidades más fuertes que $L^2$ ($x^{-1/2}$ en $0$): ninguno contiene al otro.'] },
    { title: 'Para p < 1 no hay norma', violates: '$p\\ge1$', statement: 'Con $p=\\frac12$, $f=\\mathbf 1_{[0,1/2]}$, $g=\\mathbf 1_{(1/2,1]}$: $\\left(\\int|f+g|^{1/2}\\right)^2=1>\\frac12=\\left(\\int f^{1/2}\\right)^2+\\left(\\int g^{1/2}\\right)^2$.', analysis: ['Minkowski falla: es el mismo fenómeno que la bola no convexa de $d_{1/2}$ en $\\mathbb R^2$.'] },
  ],
  experiments: [
    { id: 'lp', title: 'Normas de potencias y la desigualdad de Hölder', studies: 'las integrales truncadas $\\int_0^1\\min(n,x^{-a})^p$ (finitas en el límite si y sólo si $ap<1$) y la comparación $\\int fg$ frente a $\\|f\\|_p\\|g\\|_q$ para $f=x^{-\\alpha}$, $g=x^{-\\beta}$',
      hypotheses: 'todas las integrales con fórmulas cerradas (no numéricas): ∫ min(n, x^{−a})ᵖ = n^{p − 1/a} + ∫_{n^{−1/a}}^1 x^{−ap}; ∫ x^{−α−β} = 1/(1 − α − β)',
      params: 'a, p (y α, β para Hölder)', expected: 'si ap < 1 las truncadas convergen a 1/(1 − ap); si ap = 1 crecen como ln n; si ap > 1 como n^{p − 1/a}. Hölder: el cociente ∫fg/(‖f‖_p‖g‖_q) es ≤ 1 y vale 1 cuando αp = βq',
      conclusion: 'la pertenencia a Lᵖ depende de la integrabilidad de |f|ᵖ, y Hölder es óptima (se alcanza con potencias proporcionales)',
      cannotConclude: 'el crecimiento de las truncadas para finitos n ilustra la divergencia, pero el criterio ap < 1 lo da el cálculo exacto, no el experimento.' },
  ],
  exercises: [
    { id: 'lp-e1', skill: 'comprension', difficulty: 1, prompt: '¿Qué es un elemento de $L^p(I)$?',
      check: { type: 'opcion', options: [
        { text: 'Una clase de funciones medibles iguales c.t.p., con |f|ᵖ integrable.', correct: true, feedback: 'Por eso ‖f‖_p = 0 implica f = 0 en Lᵖ.' },
        { text: 'Una función continua con ∫|f|ᵖ < ∞.', correct: false, feedback: 'Lᵖ contiene muchas funciones discontinuas (es la completación).' },
        { text: 'Una función acotada.', correct: false, feedback: 'x^{−1/3} ∈ L²(0, 1] no es acotada.' },
        { text: 'Una función con valor bien definido en cada punto.', correct: false, feedback: 'Cambiar f en un conjunto de medida cero no cambia el elemento.' }] },
      hints: ['¿Qué pasa con ‖𝟏_ℚ‖_p?', 'Igualdad c.t.p.'], solution: ['Una clase de equivalencia de funciones medibles con $\\int|f|^p<\\infty$.'] },
    { id: 'lp-e2', skill: 'definicion', difficulty: 3, prompt: 'Marca las funciones que están en $L^2(0,1]$.',
      check: { type: 'multiple', options: [
        { text: 'x^{−1/3}', correct: true, feedback: '2/3 < 1.' },
        { text: 'x^{−1/2}', correct: false, feedback: '∫ x^{−1} = ∞.' },
        { text: '−ln x', correct: true, feedback: '∫ ln² x = 2.' },
        { text: '𝟏_ℚ', correct: true, feedback: 'Es 0 en L².' },
        { text: '1/(x|ln(x/2)|)', correct: false, feedback: 'Su cuadrado no es integrable cerca de 0.' }] },
      hints: ['x^{−a} ∈ L² ⇔ 2a < 1.', 'Los logaritmos crecen más despacio que cualquier potencia.'], solution: ['Sí: $x^{-1/3}$, $-\\ln x$, $\\mathbf 1_{\\mathbb Q}$. No: $x^{-1/2}$, $\\frac1{x|\\ln(x/2)|}$.'] },
    { id: 'lp-e3', skill: 'calculo', difficulty: 2, prompt: 'Calcula $\\|x^{-1/3}\\|_2$ en $L^2(0,1]$.',
      check: { type: 'numero', value: Math.sqrt(3), tol: 1e-9, misconceptions: [{ value: 3, tol: 1e-9, feedback: 'Eso es ‖f‖₂²; falta la raíz cuadrada.' }, { value: 1.5, tol: 1e-9, feedback: 'Eso es ∫x^{−1/3} (norma 1), no ∫x^{−2/3}.' }] },
      hints: ['∫₀¹ x^{−2/3} dx = 3.', '‖f‖₂ = (∫|f|²)^{1/2}.'], solution: ['$\\int_0^1x^{-2/3}=3$, así que $\\|f\\|_2=\\sqrt3$.'] },
    { id: 'lp-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de Hölder.',
      check: { type: 'orden', steps: [
        'Se descartan los casos ‖f‖_p = 0 o ‖g‖_q = 0.',
        'Se normaliza: F = |f|/‖f‖_p, G = |g|/‖g‖_q, con ∫Fᵖ = ∫G^q = 1.',
        'Por Young, FG ≤ Fᵖ/p + G^q/q en cada punto.',
        'Integrando, ∫FG ≤ 1/p + 1/q = 1, y se deshace la normalización.'], feedbackWrong: 'La normalización va antes de Young; la integración al final.' },
      hints: ['Young es una desigualdad entre números.', 'Normalizar → Young → integrar.'], solution: ['Es la prueba de esta unidad.'] },
    { id: 'lp-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Qué ejemplo muestra que convergencia en $L^p$ no implica convergencia c.t.p.?',
      check: { type: 'opcion', options: [
        { text: 'La máquina de escribir (indicatrices de los intervalos diádicos en orden).', correct: true, feedback: '‖fₙ‖_p → 0 y fₙ(x) no converge en ningún x.' },
        { text: 'xⁿ en [0, 1]', correct: false, feedback: 'Converge c.t.p. (a 0).' },
        { text: 'n^{1/p}𝟏_(0,1/n)', correct: false, feedback: 'Converge c.t.p. y no en Lᵖ: es el contraejemplo recíproco.' },
        { text: 'sen(nx)/n', correct: false, feedback: 'Converge uniformemente.' }] },
      hints: ['Necesitas norma pequeña y que cada punto sea «visitado» infinitas veces.', 'Intervalos que barren [0, 1] cada vez más estrechos.'], solution: ['La máquina de escribir.'] },
    { id: 'lp-e6', skill: 'computacional', difficulty: 2, prompt: 'En el experimento, para $a=\\frac12$ y $p=1$, la integral truncada es $\\int_0^1\\min(n,x^{-1/2})=2-\\frac1n$. ¿Cuánto vale para $n=10$?',
      check: { type: 'numero', value: 1.9, tol: 1e-9, misconceptions: [{ value: 2, tol: 1e-9, feedback: 'Ése es el límite.' }, { value: 1.8, tol: 1e-9, feedback: 'Revisa: 2 − 1/10.' }] },
      hints: ['Corte en x = n^{−2}.', '2 − 1/n.'], solution: ['$2-\\frac1{10}=1{,}9$.'] },
    { id: 'lp-e7', skill: 'demostracion', difficulty: 3, prompt: 'Demuestra que en $L^2(-\\pi,\\pi)$, $\\|f\\|_1\\le\\sqrt{2\\pi}\\|f\\|_2$. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Escribí ∫|f| = ∫|f|·1.', 'Apliqué Cauchy–Schwarz (Hölder con p = q = 2).', 'Calculé ‖1‖₂ = √(2π).'] },
      hints: ['Cauchy–Schwarz con g = 1.', '∫_{−π}^{π} 1 = 2π.'], solution: ['$\\int|f|\\cdot1\\le\\|f\\|_2\\|1\\|_2=\\sqrt{2\\pi}\\|f\\|_2$.'] },
    { id: 'lp-e8', skill: 'integrador', difficulty: 5, prompt: 'Sea $(c_n)_{n\\in\\mathbb Z}$ con $\\sum|c_n|^2<\\infty$. Demuestra que las sumas $S_N=\\sum_{|n|\\le N}c_ne^{inx}$ forman una sucesión de Cauchy en $L^2(-\\pi,\\pi)$ y que, por Riesz–Fischer, convergen a una $f\\in L^2$ cuyos coeficientes son los $c_n$. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Calculé ‖S_M − S_N‖₂² = 2π Σ_{N<|n|≤M}|cₙ|² con la ortogonalidad de las exponenciales.', 'Concluí que (S_N) es de Cauchy y, por Riesz–Fischer, converge a f ∈ L².', 'Probé que f̂(k) = lím Ŝ_N(k) = c_k, porque f ↦ f̂(k) es continua en L² (|f̂(k)| ≤ (2π)^{−1/2}‖f‖₂).'] },
      hints: ['∫ e^{inx} e^{−imx} dx = 2π δ_{nm}.', 'Los coeficientes dependen continuamente de f en L².'],
      solution: ['Por ortogonalidad, $\\|S_M-S_N\\|_2^2=2\\pi\\sum_{N<|n|\\le M}|c_n|^2$, que tiende a $0$: es de Cauchy.', 'Por Riesz–Fischer, $S_N\\to f$ en $L^2$.', '$|\\hat f(k)-\\hat S_N(k)|\\le\\frac1{\\sqrt{2\\pi}}\\|f-S_N\\|_2\\to0$, y $\\hat S_N(k)=c_k$ para $N\\ge|k|$: $\\hat f(k)=c_k$. Es la parte «sobreyectiva» del isomorfismo $L^2\\cong\\ell^2$ (bloque VI).'] },
  ],
  connections: [
    '**Hilbert:** $L^2$ es el único $L^p$ cuya norma viene de un producto interior: $\\langle f,g\\rangle=\\int f\\bar g$. La unidad siguiente explota esa estructura.',
    '**Series de Fourier:** el ejercicio integrador es la mitad del isomorfismo $L^2(-\\pi,\\pi)\\cong\\ell^2(\\mathbb Z)$; la otra mitad es Parseval.',
    '**Transformada de Fourier:** $\\|\\hat f\\|_\\infty\\le\\|f\\|_1$, y Plancherel $\\|\\hat f\\|_2=\\sqrt{2\\pi}\\|f\\|_2$ (con la convención $e^{-ix\\xi}$); Hausdorff–Young interpola: $\\|\\hat f\\|_q\\le C\\|f\\|_p$ para $1\\le p\\le2$.',
  ],
  refs: [
    AM(['cap. 10, §10.21–10.25', 'definiciones 10.51, 10.53; teoremas 10.52, 10.54–10.57'], '357–362', 'producto interior, L², seminorma, series en L², Riesz–Fischer', 'principal', ONLY2),
    { ...FOL, section: 'cap. 6', covers: 'Lᵖ, Hölder, Minkowski, completitud, inclusiones' },
    { book: 'stein', section: 'cap. 3, §1', covers: 'L² como espacio de Hilbert y convergencia en media', verified: 'indice', role: 'complementaria', difference: 'Stein (vol. I) usa L² sin desarrollar la integral de Lebesgue.' },
  ],
};
