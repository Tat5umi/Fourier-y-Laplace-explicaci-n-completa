import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';
import { EXTERNAL } from '../books';

const LIM = 'La biblioteca no contiene un texto de análisis funcional: referencia externa citada por sección, sin comprobar contra el texto; las pruebas son del laboratorio.';
const KF = (donde: Lugar, covers: string, role: Ref['role'] = 'principal'): Ref => ({ book: 'externa', citation: EXTERNAL.kreyszigFA, ...lugar(donde), covers, verified: 'externa', role, difference: LIM });
const BZ = (donde: Lugar, covers: string): Ref => ({ book: 'externa', citation: EXTERNAL.brezis, ...lugar(donde), covers, verified: 'externa', role: 'complementaria', difference: LIM });
const ST = (donde: Lugar, page: string, covers: string, difference?: string): Ref => ({ book: 'stein', ...lugar(donde), page, covers, verified: 'texto', role: 'principal', difference });

export const TEOREMAS_AF: Unit = {
  id: 'teoremas_af', concept: 'teoremas_af', block: 'VII', title: 'Baire, Banach–Steinhaus, aplicación abierta y Hahn–Banach',
  motivation: [
    'Hay una pregunta que llevamos arrastrando desde la unidad de núcleos: ¿existe una función **continua** cuya serie de Fourier **diverge** en un punto? Du Bois-Reymond construyó una a mano, y Stein–Shakarchi la reproducen con una construcción explícita. El análisis funcional lo obtiene sin construir nada: las constantes de Lebesgue $L_N\\to\\infty$ y el **principio de acotación uniforme** (Banach–Steinhaus) bastan.',
    'Los tres principios fundamentales, **Banach–Steinhaus**, **aplicación abierta** (y su corolario, la inversa acotada) y **Hahn–Banach**, son los que hacen del análisis funcional una teoría y no una colección de ejemplos. Los dos primeros dependen de la completitud a través del **teorema de Baire**; el tercero, del axioma de elección.',
  ],
  prereqs: [
    { id: 'operadores', why: 'Normas de operador, dual, B(X, Y) completo.' },
    { id: 'completitud', why: 'Espacios métricos completos (base del teorema de Baire).' },
    { id: 'nucleos', why: 'Constantes de Lebesgue y Sₙf = f ∗ Dₙ.' },
  ],
  goals: {
    concepts: ['conjunto denso en ninguna parte', 'categoría de Baire', 'acotación puntual frente a uniforme', 'aplicación abierta', 'gráfico cerrado', 'extensión de funcionales'],
    results: ['teorema de Baire', 'Banach–Steinhaus', 'existencia de funciones continuas con serie de Fourier divergente', 'aplicación abierta e inversa acotada', 'gráfico cerrado', 'Hahn–Banach y sus corolarios'],
    proofs: ['bolas encajadas', 'Baire aplicado a los conjuntos {‖Tₙx‖ ≤ k}', 'extensión en una dimensión + Zorn'],
    enables: ['teorema espectral', 'formulación débil', 'teoría de distribuciones (dualidad)'],
  },
  notation: ['$X$, $Y$ de Banach salvo que se diga otra cosa; $B_X(x,r)$ bola abierta; $\\overline A$ clausura; $\\operatorname{int}A$ interior.'],
  definitions: [
    { id: 'af-categoria', name: 'Conjunto denso en ninguna parte; primera categoría', statement: 'Un subconjunto $A$ de un espacio métrico es **denso en ninguna parte** si $\\operatorname{int}\\overline A=\\varnothing$; es **de primera categoría** (magro) si es unión numerable de conjuntos densos en ninguna parte. Una aplicación $T:X\\to Y$ es **abierta** si envía abiertos en abiertos; su **gráfico** es $\\{(x,Tx)\\}\\subset X\\times Y$.', interpretation: ['$\\mathbb Q$ es de primera categoría en $\\mathbb R$ (unión numerable de puntos), aunque sea denso.', 'Ser «magro» es una noción de pequeñez topológica, distinta de medida nula: hay conjuntos magros de medida total.'], refs: [KF('§4.7', 'categoría y teorema de Baire')] },
  ],
  theorems: [
    { id: 'af-baire', kind: 'teorema', name: 'Teorema de categoría de Baire', provenance: 'laboratorio', statement: 'En un espacio métrico completo $X\\ne\\varnothing$, una intersección numerable de abiertos densos es densa. Equivalentemente, $X$ no es unión numerable de cerrados de interior vacío: si $X=\\bigcup F_k$ con $F_k$ cerrados, algún $F_k$ contiene una bola.', hypotheses: ['$X$ completo'], conclusion: '$\\bigcap U_k$ es denso', uses: ['cmp-cerrado'],
      proof: { goal: 'Dado un abierto $W\\ne\\varnothing$, encontrar un punto de $W\\cap\\bigcap U_k$.', strategy: 'Bolas cerradas encajadas con radios $\\to0$.',
        steps: [
          { claim: '$U_1\\cap W$ es abierto no vacío (densidad): contiene una bola cerrada $\\overline B(x_1,r_1)$ con $r_1<1$.', justification: 'Abierto denso.' },
          { claim: 'Inductivamente, $U_{k}\\cap B(x_{k-1},r_{k-1})$ contiene $\\overline B(x_k,r_k)$ con $r_k<1/k$.', justification: 'Misma razón.' },
          { claim: '$(x_k)$ es de Cauchy ($x_m\\in B(x_k,r_k)$ para $m\\ge k$) y converge a $x$, que está en cada $\\overline B(x_k,r_k)$ por ser cerradas.', justification: 'Completitud.', uses: ['cmp-cerrado'] },
          { claim: '$x\\in W\\cap\\bigcap_kU_k$.', justification: 'Por construcción.' },
        ], conclusion: 'La versión con cerrados se obtiene tomando complementos: $U_k=X\\setminus F_k$.' },
      refs: [KF('§4.7', 'teorema de Baire'), BZ('cap. 2', 'lema de Baire')] },
    { id: 'af-bs', kind: 'teorema', name: 'Banach–Steinhaus (acotación uniforme)', provenance: 'laboratorio', statement: 'Sea $X$ de Banach, $Y$ normado y $\\{T_\\alpha\\}\\subset B(X,Y)$ tal que $\\sup_\\alpha\\|T_\\alpha x\\|<\\infty$ para cada $x$. Entonces $\\sup_\\alpha\\|T_\\alpha\\|<\\infty$. Contrapositivo: si $\\sup\\|T_\\alpha\\|=\\infty$, el conjunto de $x$ con $\\sup_\\alpha\\|T_\\alpha x\\|=\\infty$ es denso (y su complemento es magro).', hypotheses: ['$X$ completo', 'acotación puntual'], conclusion: 'acotación uniforme', uses: ['af-baire', 'nor-operador'],
      proof: { goal: 'Encontrar una bola en la que todos los $T_\\alpha$ están acotados.', strategy: 'Baire aplicado a $F_k=\\{x:\\sup_\\alpha\\|T_\\alpha x\\|\\le k\\}$.',
        steps: [
          { claim: 'Cada $F_k$ es cerrado (intersección de cerrados $\\{\\|T_\\alpha x\\|\\le k\\}$) y $X=\\bigcup F_k$ por la acotación puntual.', justification: 'Continuidad de cada $T_\\alpha$.' },
          { claim: 'Por Baire, algún $F_k$ contiene una bola $\\overline B(x_0,r)$.', justification: 'Baire.', uses: ['af-baire'] },
          { claim: 'Si $\\|z\\|\\le r$: $\\|T_\\alpha z\\|=\\|T_\\alpha(x_0+z)-T_\\alpha x_0\\|\\le2k$. Luego $\\|T_\\alpha\\|\\le\\frac{2k}r$ para todo $\\alpha$.', justification: 'Linealidad.', uses: ['nor-operador'] },
          { claim: 'Contrapositivo: si $\\sup_\\alpha\\|T_\\alpha\\|=\\infty$, ningún $F_k$ contiene una bola, porque el paso anterior daría una cota. Así, $\\{x:\\sup_\\alpha\\|T_\\alpha x\\|<\\infty\\}=\\bigcup_kF_k$ es una unión numerable de cerrados de interior vacío (magro), y su complemento $\\bigcap_k(X\\setminus F_k)$ es una intersección numerable de abiertos densos, luego es denso.', justification: 'Baire: en un espacio completo, una intersección numerable de abiertos densos es densa.', uses: ['af-baire'] },
        ], conclusion: 'La completitud de $X$ es imprescindible (contraejemplo en $c_{00}$).' },
      refs: [KF('§4.7', 'teorema de acotación uniforme'), BZ('cap. 2', 'teorema de Banach–Steinhaus')] },
    { id: 'af-fourier', kind: 'corolario', name: 'Existen funciones continuas con serie de Fourier divergente', provenance: 'libro', statement: 'Existe $f\\in C(\\mathbb T)$ con $\\sup_N|S_Nf(0)|=\\infty$. De hecho, el conjunto de tales $f$ es denso en $C(\\mathbb T)$ y su complemento es de primera categoría.', hypotheses: ['$C(\\mathbb T)$ con la norma uniforme'], conclusion: 'divergencia en $0$ para una $f$ continua', uses: ['af-bs', 'nu-lebesgue', 'nu-conv'],
      proof: { goal: 'Ver que los funcionales $\\Lambda_Nf=S_Nf(0)$ no están uniformemente acotados.', strategy: 'Calcular $\\|\\Lambda_N\\|=L_N$.',
        steps: [
          { claim: '$\\Lambda_Nf=\\frac1{2\\pi}\\int_{-\\pi}^\\pi f(t)D_N(t)\\dd t$, luego $\\|\\Lambda_N\\|\\le L_N=\\frac1{2\\pi}\\int|D_N|$.', justification: '$S_Nf=f*D_N$ y $D_N$ par.', uses: ['nu-conv'] },
          { claim: 'Con $g=\\operatorname{sgn}D_N$ (a trozos) y continuas $f_j\\to g$ en casi todo punto con $|f_j|\\le1$, $\\Lambda_Nf_j\\to L_N$ (convergencia dominada): $\\|\\Lambda_N\\|=L_N$.', justification: 'Aproximar la función signo por continuas.' },
          { claim: '$L_N\\ge\\frac4{\\pi^2}\\log N\\to\\infty$.', justification: 'Constantes de Lebesgue.', uses: ['nu-lebesgue'] },
          { claim: 'Por Banach–Steinhaus en el espacio de Banach $C(\\mathbb T)$, no puede ser $\\sup_N|\\Lambda_Nf|<\\infty$ para toda $f$.', justification: 'Contrapositivo.', uses: ['af-bs'] },
        ], conclusion: 'La prueba es no constructiva. Stein–Shakarchi construyen una $f$ concreta pegando polinomios trigonométricos con picos crecientes.' },
      refs: [ST('cap. 3, §2.2', '83–87', 'construcción explícita de una función continua con serie de Fourier divergente en un punto', 'Stein construye la función; aquí se deduce de Banach–Steinhaus sin construirla.')] },
    { id: 'af-abierta', kind: 'teorema', name: 'Aplicación abierta, inversa acotada y gráfico cerrado', provenance: 'laboratorio', statement: 'Sean $X,Y$ de Banach y $T\\in B(X,Y)$ sobreyectivo. Entonces $T$ es abierto. Corolarios: (i) si además $T$ es inyectivo, $T^{-1}$ es acotado; (ii) un operador lineal $T:X\\to Y$ con gráfico cerrado es acotado.', hypotheses: ['$X$, $Y$ de Banach', '$T$ sobre'], conclusion: '$T$ abierto; $T^{-1}$ acotado', uses: ['af-baire', 'nor-series'],
      proof: { goal: 'Ver que $T(B_X(0,1))$ contiene una bola de $Y$.', strategy: 'Baire da una bola en la clausura; un argumento de series quita la clausura.',
        steps: [
          { claim: '$Y=\\bigcup_k\\overline{T(B_X(0,k))}$ (por ser $T$ sobre). Por Baire, algún $\\overline{T(B_X(0,k))}$ contiene una bola $B_Y(y_0,r)$.', justification: 'Baire en $Y$ completo: una unión numerable de cerrados de interior vacío tiene interior vacío.', uses: ['af-baire'] },
          { claim: 'Entonces $\\overline{T(B_X(0,2k))}\\supseteq B_Y(0,r)$: si $\\|y\\|<r$, $y_0+y\\in\\overline{T(B_X(0,k))}$ y $-y_0\\in\\overline{T(B_X(0,k))}$ (simetría: $B_X(0,k)=-B_X(0,k)$ y $T$ es lineal), así que $y=(y_0+y)+(-y_0)\\in\\overline{T(B_X(0,k))}+\\overline{T(B_X(0,k))}\\subseteq\\overline{T(B_X(0,k))+T(B_X(0,k))}\\subseteq\\overline{T(B_X(0,2k))}$.', justification: 'La suma es continua (suma de clausuras ⊆ clausura de la suma); $B_X(0,k)+B_X(0,k)\\subseteq B_X(0,2k)$ por la desigualdad triangular.', hintTech: 'Sólo se usan simetría y la desigualdad triangular; la convexidad aparece a través de $B+B\\subseteq2B$.' },
          { claim: 'Escalando por $\\frac1{2k}$ ($T$ lineal): $\\overline{T(B_X(0,1))}\\supseteq B_Y(0,2\\delta)$ con $2\\delta=\\frac r{2k}$, y en general $\\overline{T(B_X(0,\\rho))}\\supseteq B_Y(0,2\\delta\\rho)$ para todo $\\rho>0$.', justification: 'Homogeneidad: $T(\\rho B)=\\rho T(B)$ y la clausura conmuta con homotecias.' },
          { claim: 'Dado $y$ con $\\|y\\|<\\delta$: como $y\\in\\overline{T(B_X(0,\\frac12))}$, hay $x_1$ con $\\|x_1\\|<\\frac12$ y $\\|y-Tx_1\\|<\\frac\\delta2$; como $y-Tx_1\\in\\overline{T(B_X(0,\\frac14))}$, hay $x_2$ con $\\|x_2\\|<\\frac14$ y $\\|y-Tx_1-Tx_2\\|<\\frac\\delta4$; y así sucesivamente.', justification: 'El paso anterior con $\\rho=2^{-n}$.' },
          { claim: '$x=\\sum x_n$ converge en $X$ (completo) con $\\|x\\|<1$ y $Tx=y$ ($T$ continuo): $T(B_X(0,1))\\supseteq B_Y(0,\\delta)$. Por linealidad, si $U$ es abierto y $B_X(x,\\rho)\\subseteq U$, entonces $T(U)\\supseteq Tx+\\rho T(B_X(0,1))\\supseteq B_Y(Tx,\\rho\\delta)$: $T$ es abierto.', justification: 'Series absolutamente convergentes en Banach.', uses: ['nor-series'] },
          { claim: '(i) Si $T$ es biyectivo, $T(B_X(0,1))\\supset B_Y(0,\\delta)$ equivale a $\\|T^{-1}\\|\\le1/\\delta$. (ii) El gráfico $G$ es de Banach; la proyección $G\\to X$ es una biyección acotada y su inversa $x\\mapsto(x,Tx)$ es acotada por (i).', justification: 'Corolarios.' },
        ], conclusion: 'Hace falta completitud en ambos lados.' },
      refs: [KF('§4.12–4.13', 'aplicación abierta y gráfico cerrado'), BZ('cap. 2', 'aplicación abierta y gráfico cerrado')] },
    { id: 'af-hb', kind: 'teorema', name: 'Hahn–Banach (versión normada)', provenance: 'laboratorio', statement: 'Si $M$ es un subespacio de un normado real $X$ y $\\varphi\\in M\'$, existe $\\Phi\\in X\'$ que extiende $\\varphi$ con $\\|\\Phi\\|=\\|\\varphi\\|$. Corolario: para cada $x_0\\ne0$ hay $\\Phi\\in X\'$ con $\\|\\Phi\\|=1$ y $\\Phi(x_0)=\\|x_0\\|$; por tanto $\\|x\\|=\\max_{\\|\\Phi\\|\\le1}|\\Phi(x)|$.', hypotheses: ['$X$ normado', '$\\varphi$ continuo en $M$'], conclusion: 'extensión con la misma norma', uses: ['op-dual'],
      proof: { goal: 'Extender una dimensión cada vez y concluir con Zorn.', strategy: 'Elegir el valor en la nueva dirección entre dos cotas compatibles.',
        steps: [
          { claim: 'Si $\\varphi=0$, sirve $\\Phi=0$. Si no, normalizando, $\\|\\varphi\\|=1$. Para $x_1\\notin M$ y $M_1=M+\\mathbb Rx_1$ hay que elegir $c=\\Phi(x_1)$ con $|\\varphi(m)+tc|\\le\\|m+tx_1\\|$.', justification: 'Basta para $t=\\pm1$ por homogeneidad.' },
          { claim: 'Eso exige $\\varphi(m)-\\|m-x_1\\|\\le c\\le\\|m\'+x_1\\|-\\varphi(m\')$ para todo $m,m\'$, y es posible porque $\\varphi(m)+\\varphi(m\')\\le\\|m+m\'\\|\\le\\|m-x_1\\|+\\|m\'+x_1\\|$.', justification: 'Desigualdad triangular.' },
          { claim: 'Las extensiones con norma $\\le1$, ordenadas por inclusión, forman un conjunto inductivo; por el lema de Zorn hay una maximal, y por el paso anterior su dominio es $X$.', justification: 'Zorn (axioma de elección).' },
          { claim: 'Corolario: en $M=\\mathbb Rx_0$, $\\varphi(tx_0)=t\\|x_0\\|$ tiene norma $1$; se extiende.', justification: 'Aplicación directa.' },
        ], conclusion: 'En un Hilbert no hace falta: la extensión es $\\langle\\cdot,z\\rangle$ con $z$ proyectado sobre $\\overline M$ (Riesz).' },
      refs: [KF('§4.2–4.3', 'Hahn–Banach para espacios vectoriales y normados'), BZ('cap. 1', 'forma analítica de Hahn–Banach')] },
  ],
  examples: [
    { title: 'Normas de los funcionales Sₙf(0)', level: 1, statement: 'Calcular $\\|\\Lambda_N\\|$ para $N=1$.', solution: ['$D_1=1+2\\cos t$; $L_1=\\frac1{2\\pi}\\int|1+2\\cos t|\\dd t=\\frac13+\\frac{2\\sqrt3}\\pi\\approx1{,}436$.'], why: 'Las normas crecen: $L_{10}\\approx2{,}22$, $L_{100}\\approx3{,}14$.' },
    { title: 'Baire implica no numerabilidad', level: 2, statement: 'Probar que $\\mathbb R$ no es numerable usando Baire.', solution: ['Si $\\mathbb R=\\{q_1,q_2,\\dots\\}$, sería unión numerable de cerrados $\\{q_k\\}$ de interior vacío.'], why: 'Baire es una forma fuerte de «los completos son grandes».' },
    { title: 'Inversa acotada en una EDO', level: 3, statement: 'Ver que $L=-\\frac{\\dd^2}{\\dd x^2}$ con datos de Dirichlet tiene inversa acotada de $C[0,1]$ en $C^2_0$.', solution: ['$L^{-1}f=\\int_0^1G(x,y)f(y)\\dd y$ con $G$ continua (función de Green), luego, como operador de $C[0,1]$ en $C[0,1]$ con la norma del supremo, $\\|L^{-1}\\|\\le\\max|G|=\\frac14$. Para la norma de $C^2$ hay que acotar también $(L^{-1}f)\'\'=-f$ y $(L^{-1}f)\'$, que se hace igual con $\\partial_xG$.', 'Por el teorema de la inversa acotada, también basta saber que $L$ es biyección continua entre Banach adecuados.'], why: 'Anticipa la unidad de Green.' },
    { title: 'Hahn–Banach en ℓ^∞: límites de Banach', level: 4, statement: 'Extender el funcional «límite» de $c$ a $\\ell^\\infty$.', solution: ['En $c$ (sucesiones convergentes), $\\lim$ tiene norma $1$.', 'Hahn–Banach da $\\Phi\\in(\\ell^\\infty)\'$ con $\\Phi=\\lim$ en $c$; no es de la forma $\\sum b_kx_k$ con $b\\in\\ell^1$ (se anula en $c_{00}$ y vale $1$ en $(1,1,\\dots)$).'], why: 'Prueba que $(\\ell^\\infty)\'\\ne\\ell^1$.' },
    { title: 'Densidad de las funciones con serie divergente', level: 5, statement: 'Explicar por qué las $f$ continuas con serie de Fourier divergente en todos los racionales forman un conjunto denso.', solution: ['Para cada racional $r_j$, el conjunto $E_j$ de $f$ con serie divergente en $r_j$ tiene complemento magro (Banach–Steinhaus).', 'La intersección numerable de complementos de magros sigue siendo de complemento magro y, por Baire, es densa.'], why: 'El fenómeno no es excepcional en el sentido de Baire; aun así, por Carleson, la serie de toda $f\\in L^2$ converge en casi todo punto.' },
  ],
  counterexamples: [
    { title: 'Sin completitud falla Banach–Steinhaus', violates: 'completitud de X', statement: 'En $c_{00}$ con $\\|\\cdot\\|_\\infty$, $\\varphi_n(x)=nx_n$ está acotada en cada $x$ (sucesión finita), pero $\\|\\varphi_n\\|=n$.', analysis: ['$c_{00}$ es unión numerable de subespacios de dimensión finita, cerrados y de interior vacío: no es de Baire.'] },
    { title: 'Biyección acotada con inversa no acotada', violates: 'completitud del codominio', statement: '$T:\\ell^1\\to\\ell^1$, $(Tx)_k=x_k/k$ es inyectiva y acotada, pero $T^{-1}e_k=ke_k$. Sobre su imagen (no cerrada) la inversa no es acotada.', analysis: ['La imagen no es completa; si lo fuera, la inversa sería acotada.'] },
    { title: 'Gráfico cerrado sin completitud', violates: 'completitud de X', statement: '$\\frac{\\dd}{\\dd x}:C^1[0,1]\\subset C[0,1]\\to C[0,1]$ tiene gráfico cerrado (convergencia uniforme de derivadas) pero no es acotado.', analysis: ['El dominio con la norma uniforme no es completo.'] },
    { title: 'Medida nula ≠ primera categoría', violates: 'confundir nociones de pequeñez', statement: 'El complemento de un $G_\\delta$ denso de medida nula (unión de intervalos de longitud $\\varepsilon2^{-k}$ alrededor de los racionales, intersectada en $\\varepsilon$) es magro y de medida total.', analysis: ['«Genérico» en el sentido de Baire y «casi todo punto» pueden discrepar.'] },
  ],
  experiments: [
    { id: 'baire', title: 'Banach–Steinhaus en acción: Sₙf(0) para funciones continuas acotadas por 1', studies: 'las constantes de Lebesgue $L_N=\\|\\Lambda_N\\|$ frente a $\\frac4{\\pi^2}\\log N$, y el valor $\\Lambda_Nf_N$ para la función continua $f_N$ que aproxima $\\operatorname{sgn}D_N$ (con $\\|f_N\\|_\\infty\\le1$)',
      hypotheses: 'integrales por Simpson; $f_N=\\tanh(D_N/\\varepsilon)$ con $\\varepsilon=0{,}05$, continua y acotada por $1$',
      params: '$N$', expected: '$L_N$ crece como $\\frac4{\\pi^2}\\log N+$ constante; $\\Lambda_Nf_N$ casi alcanza $L_N$ aunque $\\|f_N\\|\\le1$',
      conclusion: 'los funcionales $\\Lambda_N$ no están uniformemente acotados, que es exactamente la hipótesis que falla en Banach–Steinhaus',
      cannotConclude: 'no se exhibe una única $f$ con $\\sup_N|S_Nf(0)|=\\infty$: cada $f_N$ sirve para un $N$; la función única la da el teorema (o la construcción de Stein).' },
  ],
  exercises: [
    { id: 'af-e1', skill: 'comprension', difficulty: 1, prompt: '¿Qué hipótesis es esencial en Banach–Steinhaus?',
      check: { type: 'opcion', options: [
        { text: 'Que el dominio X sea completo.', correct: true, feedback: 'Sin ella falla (c₀₀).' },
        { text: 'Que el codominio sea de Hilbert.', correct: false, feedback: 'Basta normado.' },
        { text: 'Que los operadores sean compactos.', correct: false, feedback: 'No hace falta.' },
        { text: 'Que la familia sea numerable.', correct: false, feedback: 'Puede ser arbitraria.' }] },
      hints: ['¿Dónde se usa Baire?', 'Baire requiere completitud.'], solution: ['Completitud de $X$.'] },
    { id: 'af-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca los conjuntos de primera categoría en $\\mathbb R$.',
      check: { type: 'multiple', options: [
        { text: 'ℚ', correct: true, feedback: 'Unión numerable de puntos.' },
        { text: 'El conjunto de Cantor', correct: true, feedback: 'Cerrado de interior vacío.' },
        { text: '[0, 1]', correct: false, feedback: 'Tiene interior.' },
        { text: 'ℝ ∖ ℚ', correct: false, feedback: 'Por Baire, no es magro.' }] },
      hints: ['Unión numerable de densos en ninguna parte.', 'ℝ no es magro en sí mismo.'], solution: ['$\\mathbb Q$ y Cantor.'] },
    { id: 'af-e3', skill: 'calculo', difficulty: 2, prompt: 'Calcula $L_1=\\frac1{2\\pi}\\int_{-\\pi}^\\pi|1+2\\cos t|\\dd t$.',
      check: { type: 'numero', value: 1 / 3 + (2 * Math.sqrt(3)) / Math.PI, tol: 1e-4, misconceptions: [{ value: 1, tol: 1e-4, feedback: 'Eso es sin valor absoluto.' }] },
      hints: ['1 + 2cos t < 0 en |t| > 2π/3.', 'Separa la integral en los dos tramos.'], solution: ['$\\frac13+\\frac{2\\sqrt3}\\pi\\approx1{,}4360$.'] },
    { id: 'af-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de Banach–Steinhaus.',
      check: { type: 'orden', steps: [
        'Fₖ = {x : sup ‖Tₐx‖ ≤ k} es cerrado y su unión es X.',
        'Por Baire, algún Fₖ contiene una bola cerrada B(x₀, r).',
        'Para ‖z‖ ≤ r, ‖Tₐz‖ ≤ ‖Tₐ(x₀ + z)‖ + ‖Tₐx₀‖ ≤ 2k.',
        'Luego ‖Tₐ‖ ≤ 2k/r para todo α.'], feedbackWrong: 'Cerrados → Baire → traslación → cota.' },
      hints: ['¿Qué conjuntos cubren X?', 'Traslada la bola al origen.'], solution: ['Ver la prueba del teorema.'] },
    { id: 'af-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Qué ejemplo muestra que Banach–Steinhaus falla sin completitud?',
      check: { type: 'opcion', options: [
        { text: 'φₙ(x) = n xₙ en c₀₀ con la norma del supremo.', correct: true, feedback: 'Acotada puntualmente, ‖φₙ‖ = n.' },
        { text: 'Sₙf(0) en C(𝕋).', correct: false, feedback: 'Ahí sí vale el teorema; muestra divergencia.' },
        { text: 'La identidad en ℓ².', correct: false, feedback: 'Acotada.' },
        { text: 'x ↦ x₁ en ℓ¹.', correct: false, feedback: 'Un solo funcional acotado.' }] },
      hints: ['Busca un espacio incompleto.', 'Sucesiones con soporte finito.'], solution: ['$c_{00}$ con $\\varphi_n(x)=nx_n$.'] },
    { id: 'af-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, ¿cuánto vale aproximadamente $L_{100}$ (dos decimales)?',
      check: { type: 'numero', value: 3.139, tol: 0.003, misconceptions: [{ value: 1.866, tol: 0.01, feedback: 'Eso es sólo (4/π²)·log 100: falta la constante.' }] },
      hints: ['L_N ≈ (4/π²) log N + 1,27.', '(4/π²)·log 100 ≈ 1,87.'], solution: ['$L_{100}\\approx3{,}139$: $\\frac4{\\pi^2}\\log100\\approx1{,}866$ más la constante $\\approx1{,}27$.'] },
    { id: 'af-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra el teorema del gráfico cerrado a partir del de la inversa acotada. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['El gráfico G es subespacio cerrado de X × Y, luego de Banach.', 'P: G → X, P(x, Tx) = x, es lineal, acotada y biyectiva.', 'Por la inversa acotada, P⁻¹ es acotada: ‖x‖ + ‖Tx‖ ≤ C‖x‖.', 'Concluí ‖Tx‖ ≤ C‖x‖.'] },
      hints: ['Norma en X × Y: ‖x‖ + ‖y‖.', '¿Qué proyección es biyectiva?'], solution: ['$P^{-1}x=(x,Tx)$ acotada da $\\|Tx\\|\\le\\|x\\|+\\|Tx\\|\\le C\\|x\\|$.'] },
    { id: 'af-e8', skill: 'integrador', difficulty: 5, prompt: 'Contrasta tres resultados sobre la serie de Fourier de una $f$ continua: Fejér (las medias de Cesàro convergen uniformemente), Banach–Steinhaus (hay $f$ con $S_Nf(0)$ no acotada) y Carleson (convergencia en casi todo punto para $f\\in L^2$). ¿Por qué no se contradicen? Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Fejér usa un núcleo positivo con norma L¹ = 1 (uniformemente acotado).', 'Dirichlet tiene ‖Dₙ‖₁ → ∞: Banach–Steinhaus.', 'Carleson habla de casi todo punto; la divergencia puede darse en un conjunto magro pero de medida nula.', 'Distinguí «genérico» (Baire) de «casi todo punto» (medida).'] },
      hints: ['Compara ‖Fₙ‖₁ y ‖Dₙ‖₁.', 'Magro no es lo mismo que medida nula.'], solution: ['Fejér: $\\|F_N\\|_1=1$, operadores uniformemente acotados ⇒ convergencia en un denso implica en todo. Dirichlet: $L_N\\to\\infty$ ⇒ divergencia genérica en un punto. Carleson: el conjunto de divergencia tiene medida nula, aunque para $f$ genérica sea un $G_\\delta$ denso. Medida y categoría miden tamaños distintos.'] },
  ],
  connections: [
    '**Núcleos:** las constantes de Lebesgue eran el síntoma; Banach–Steinhaus convierte el síntoma en un teorema de existencia.',
    '**Distribuciones:** Banach–Steinhaus en $\\mathcal D\'$ garantiza que el límite débil de distribuciones es una distribución.',
    '**Elementos finitos:** la inversa acotada da estabilidad: pequeñas perturbaciones de los datos producen pequeñas perturbaciones de la solución.',
  ],
  refs: [
    KF('cap. 4', 'Hahn–Banach, Baire, acotación uniforme, aplicación abierta, gráfico cerrado'),
    BZ('caps. 1–2', 'Hahn–Banach, Baire, Banach–Steinhaus, gráfico cerrado'),
    ST('cap. 3, §2.2', '83–87', 'función continua con serie de Fourier divergente', 'Construcción explícita; aquí, existencia por Banach–Steinhaus.'),
  ],
};
