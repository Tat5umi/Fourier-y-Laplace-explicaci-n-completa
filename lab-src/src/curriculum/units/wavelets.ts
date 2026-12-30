import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';
import { EXTERNAL } from '../books';

const LIM = 'La biblioteca no desarrolla wavelets: referencia externa citada por capítulo, sin comprobar contra el texto; las pruebas son del laboratorio.';
const MA = (donde: Lugar, covers: string, role: Ref['role'] = 'principal'): Ref => ({ book: 'externa', citation: EXTERNAL.mallat, ...lugar(donde), covers, verified: 'externa', role, difference: LIM });

export const WAVELETS: Unit = {
  id: 'wavelets', concept: 'wavelets', block: 'XI', title: 'Wavelets: transformada continua, base de Haar y multirresolución',
  motivation: [
    'La base de Fourier es ideal para señales suaves y estacionarias, pero un solo salto contamina **todos** sus coeficientes (decaen como $1/n$) y no dice **dónde** ocurre nada. Las ventanas de Welch y la señal analítica localizan, pero con una resolución fija.',
    'Una **wavelet** es una onda corta $\\psi$ de media nula; sus versiones trasladadas y dilatadas $\\psi_{a,b}=|a|^{-1/2}\\psi(\\frac{t-b}a)$ miden el contenido de la señal cerca del instante $b$ y a la escala $a$. A escala pequeña, buena resolución en tiempo; a escala grande, en frecuencia: la caja de Heisenberg se deforma, pero su área es constante.',
    'La versión discreta más simple, la **base de Haar** (1910), ya muestra las dos propiedades clave: es una base ortonormal de $L^2(\\mathbb R)$ (se prueba aquí) y sus coeficientes son pequeños donde la señal es suave y grandes sólo cerca de las singularidades. De ahí la compresión (JPEG 2000) y la detección de discontinuidades.',
  ],
  prereqs: [
    { id: 'plancherel', why: 'Isometría de la transformada en L² e incertidumbre.' },
    { id: 'muestreo', why: 'Ventanas, resolución y análisis tiempo-frecuencia.' },
    { id: 'hilbert', why: 'Bases ortonormales y proyecciones.' },
  ],
  goals: {
    concepts: ['wavelet admisible', 'transformada wavelet continua', 'escalograma', 'base de Haar', 'análisis multirresolución', 'compresión por umbral'],
    results: ['fórmula de Calderón (isometría de la transformada continua)', 'la base de Haar es ortonormal y completa', 'decaimiento de coeficientes: 2^{−3j/2} en zonas suaves frente a 2^{−j/2} en saltos', 'transformada rápida de Haar en O(N)'],
    proofs: ['Plancherel en la variable de traslación', 'proyecciones sobre funciones escalonadas diádicas', 'valor medio en cada soporte'],
    enables: ['compresión de señales e imágenes', 'eliminación de ruido por umbral', 'métodos numéricos multiescala'],
  },
  notation: ['$\\hat f(\\xi)=\\int fe^{-2\\pi ix\\xi}$. Haar: $\\psi=\\mathbf 1_{[0,1/2)}-\\mathbf 1_{[1/2,1)}$, $\\phi=\\mathbf 1_{[0,1)}$, $\\psi_{j,k}(t)=2^{j/2}\\psi(2^jt-k)$. $V_j$: funciones de $L^2$ constantes en los intervalos $[k2^{-j},(k+1)2^{-j})$.'],
  definitions: [
    { id: 'wv-def', convention: 'ambas', name: 'Wavelet admisible; transformada wavelet continua', statement: '$\\psi\\in L^2(\\mathbb R)$ es **admisible** si $C_\\psi=\\int_{\\mathbb R}\\frac{|\\hat\\psi(\\xi)|^2}{|\\xi|}\\dd\\xi<\\infty$ (en particular $\\hat\\psi(0)=\\int\\psi=0$). La **transformada wavelet continua** de $f\\in L^2$ es $Wf(a,b)=\\langle f,\\psi_{a,b}\\rangle=\\int f(t)|a|^{-1/2}\\overline{\\psi\\left(\\frac{t-b}a\\right)}\\dd t$, $a\\ne0$, $b\\in\\mathbb R$.', interpretation: ['$|Wf(a,b)|^2$ (escalograma) es la energía cerca del instante $b$ en la escala $a$ (frecuencia $\\sim\\frac1a$).', 'Ejemplos: Haar, sombrero mexicano $(1-t^2)e^{-t^2/2}$, Morlet.'], refs: [MA('cap. 4', 'transformada wavelet continua y condición de admisibilidad')] },
  ],
  theorems: [
    { id: 'wv-calderon', convention: 'ordinaria', kind: 'teorema', name: 'Fórmula de Calderón: la transformada wavelet es una isometría', provenance: 'laboratorio', statement: 'Si $\\psi$ es admisible y $f\\in L^2$, entonces $\\int_{\\mathbb R\\setminus\\{0\\}}\\int_{\\mathbb R}|Wf(a,b)|^2\\dd b\\,\\frac{\\dd a}{a^2}=C_\\psi\\|f\\|_2^2$.', hypotheses: ['$C_\\psi<\\infty$'], conclusion: 'isometría (salvo la constante $C_\\psi$)', uses: ['pl-unitario', 'fub-tonelli', 'tf-reglas'],
      proof: { goal: 'Ver $Wf(a,\\cdot)$ como una convolución y aplicar Plancherel en $b$.', strategy: 'Transformar en $b$, integrar en $a$ con Tonelli.',
        steps: [
          { claim: '$Wf(a,b)=(f*\\tilde\\psi_a)(b)$ con $\\tilde\\psi_a(t)=|a|^{-1/2}\\overline{\\psi(-t/a)}$, cuya transformada es $|a|^{1/2}\\overline{\\hat\\psi(a\\xi)}$.', justification: 'Reglas de dilatación y conjugación.', uses: ['tf-reglas'] },
          { claim: 'Por Plancherel en $b$: $\\int|Wf(a,b)|^2\\dd b=\\int|\\hat f(\\xi)|^2|a||\\hat\\psi(a\\xi)|^2\\dd\\xi$.', justification: 'Plancherel (la convolución de $L^2$ con $L^1\\cap L^2$, o por densidad).', uses: ['pl-unitario'] },
          { claim: 'Integrando en $a$ con peso $a^{-2}$ e intercambiando (Tonelli): $\\int|\\hat f(\\xi)|^2\\left(\\int\\frac{|\\hat\\psi(a\\xi)|^2}{|a|}\\dd a\\right)\\dd\\xi$.', justification: 'Integrandos no negativos.', uses: ['fub-tonelli'] },
          { claim: 'Con el cambio $u=a\\xi$, la integral interior vale $C_\\psi$ para todo $\\xi\\ne0$. Plancherel otra vez: $C_\\psi\\|f\\|^2$.', justification: 'Cambio de variable.' },
        ], conclusion: 'Polarizando se obtiene la fórmula de inversión $f=\\frac1{C_\\psi}\\iint Wf(a,b)\\psi_{a,b}\\frac{\\dd a\\dd b}{a^2}$ (en sentido débil). La representación es redundante: el escalograma tiene mucha más información que $f$.' },
      refs: [MA('cap. 4, §4.3', 'fórmula de reconstrucción de Calderón y conservación de la energía')] },
    { id: 'wv-haar', kind: 'teorema', name: 'La base de Haar es una base ortonormal de L²(ℝ)', provenance: 'laboratorio', statement: '$\\{\\psi_{j,k}:j,k\\in\\mathbb Z\\}$ es una base ortonormal de $L^2(\\mathbb R)$. Además $V_{j+1}=V_j\\oplus W_j$ con $W_j=\\overline{\\operatorname{span}}\\{\\psi_{j,k}\\}_k$, y $\\{\\phi(\\cdot-k)\\}\\cup\\{\\psi_{j,k}\\}_{j\\ge0}$ es otra base ortonormal.', hypotheses: [], conclusion: 'base ortonormal', uses: ['h-completitud', 'h-proyeccion', 'den-denso'],
      proof: { goal: 'Ortonormalidad directa; completitud por proyecciones sobre escalonadas diádicas.', strategy: 'Las proyecciones $P_j$ sobre $V_j$ convergen a $I$ cuando $j\\to\\infty$ y a $0$ cuando $j\\to-\\infty$.',
        steps: [
          { claim: 'Ortonormalidad: en el mismo nivel, soportes disjuntos; en niveles $j<j\'$, $\\psi_{j\',k\'}$ vive en un intervalo donde $\\psi_{j,k}$ es constante y $\\int\\psi_{j\',k\'}=0$. Y $\\|\\psi_{j,k}\\|=1$.', justification: 'Cálculo directo.' },
          { claim: '$P_jf$ es el promedio de $f$ en cada intervalo diádico de longitud $2^{-j}$, y $P_{j+1}-P_j$ es la proyección sobre $W_j$ (el promedio en un intervalo menos el de su padre es múltiplo de la Haar correspondiente).', justification: 'Proyección ortogonal sobre escalonadas.', uses: ['h-proyeccion'] },
          { claim: '$P_jf\\to f$ si $j\\to\\infty$: cierto para $f$ continua de soporte compacto (continuidad uniforme), que son densas en $L^2$; y $\\|P_j\\|\\le1$.', justification: 'Densidad + operadores uniformemente acotados.', uses: ['den-denso'] },
          { claim: '$P_jf\\to0$ si $j\\to-\\infty$: para $f\\in L^1\\cap L^2$, $|P_jf|\\le2^j\\|f\\|_1$ en intervalos de longitud $2^{-j}$, luego $\\|P_jf\\|_2^2\\le2^{j}\\|f\\|_1^2\\to0$; por densidad, para toda $f$.', justification: 'Cota directa.' },
          { claim: 'Así $f=\\lim_{J\\to\\infty}(P_J-P_{-J})f=\\sum_j(P_{j+1}-P_j)f=\\sum_{j,k}\\langle f,\\psi_{j,k}\\rangle\\psi_{j,k}$: el sistema es completo.', justification: 'Telescópica.', uses: ['h-completitud'] },
        ], conclusion: 'Es el primer ejemplo de **análisis multirresolución**: espacios encajados $V_j$, generados por traslaciones de una función de escala, con $\\bigcap V_j=\\{0\\}$ y $\\overline{\\bigcup V_j}=L^2$.' },
      refs: [MA('cap. 7, §7.1–7.2', 'aproximaciones multirresolución y bases ortonormales de wavelets; la base de Haar')] },
    { id: 'wv-decaimiento', kind: 'proposicion', name: 'Coeficientes de Haar: pequeños donde f es suave', provenance: 'laboratorio', statement: 'Si $f\\in C^1$ en el soporte $I_{j,k}=[k2^{-j},(k+1)2^{-j}]$, entonces $|\\langle f,\\psi_{j,k}\\rangle|\\le\\frac14\\max_{I_{j,k}}|f\'|\\,2^{-3j/2}$. Si $f$ tiene un salto de tamaño $s$ en el interior de $I_{j,k}$ y es constante a cada lado, a distancia $d$ del extremo más cercano, entonces $|\\langle f,\\psi_{j,k}\\rangle|=|s|\\,2^{j/2}d\\le\\frac12|s|\\,2^{-j/2}$, con igualdad si el salto está en el centro.', hypotheses: ['regularidad local'], conclusion: 'decaimiento $2^{-3j/2}$ frente a $2^{-j/2}$', uses: ['d-tvm'],
      proof: { goal: 'Usar que $\\psi_{j,k}$ tiene media nula.', strategy: 'Restar $f(c)$ y aplicar el valor medio.',
        steps: [
          { claim: '$\\langle f,\\psi_{j,k}\\rangle=\\int_{I_{j,k}}(f(t)-f(c))\\psi_{j,k}(t)\\dd t$ con $c$ el centro, porque $\\int\\psi_{j,k}=0$.', justification: 'Media nula.' },
          { claim: '$|f(t)-f(c)|\\le\\max|f\'||t-c|$ y $\\int_I|t-c||\\psi_{j,k}|=2^{j/2}\\cdot2\\int_0^{2^{-j-1}}u\\dd u=2^{j/2}\\cdot2^{-2j-2}$.', justification: 'Valor medio.', uses: ['d-tvm'] },
          { claim: 'Producto: $\\le\\frac14\\max|f\'|2^{-3j/2}$. Para un salto $s$ a distancia $d$ del extremo más cercano, con $f$ constante a cada lado, se resta la constante de la izquierda (la media de $\\psi_{j,k}$ es nula): queda $s$ por la integral de $\\psi_{j,k}$ a la derecha del salto, que vale $-2^{j/2}d$. En el centro, $d=2^{-j-1}$ y el coeficiente es $-\\frac s2\\,2^{-j/2}$.', justification: 'Cálculo directo.' },
        ], conclusion: 'En la escala $j$ sólo $O(1)$ coeficientes «ven» el salto; los demás son $O(2^{-3j/2})$. Fourier, en cambio, reparte el salto en todos sus coeficientes ($\\sim1/n$).' },
      refs: [MA('cap. 6 y cap. 9', 'regularidad y decaimiento de los coeficientes wavelet; aproximación no lineal')] },
    { id: 'wv-rapida', kind: 'proposicion', name: 'Transformada rápida de Haar en O(N)', provenance: 'laboratorio', statement: 'Para $N=2^J$ muestras, la transformada de Haar ortonormal se calcula con el esquema $a_k\'=\\frac{a_{2k}+a_{2k+1}}{\\sqrt2}$, $d_k=\\frac{a_{2k}-a_{2k+1}}{\\sqrt2}$, aplicado recursivamente a las $a\'$. Cuesta $N+\\frac N2+\\dots\\le2N$ operaciones, es ortogonal (conserva $\\sum x^2$) y se invierte con la transpuesta.', hypotheses: ['$N=2^J$'], conclusion: 'coste lineal y ortogonalidad', uses: ['wv-haar'],
      proof: { goal: 'Cada paso es una rotación de $45^\\circ$ en pares de coordenadas.', strategy: 'Matriz $\\frac1{\\sqrt2}\\begin{pmatrix}1&1\\\\1&-1\\end{pmatrix}$, ortogonal.',
        steps: [
          { claim: 'Cada paso aplica la matriz ortogonal anterior a pares disjuntos: conserva la norma.', justification: 'Ortogonalidad.' },
          { claim: 'Coste: el paso $m$ procesa $N/2^{m-1}$ valores; la suma geométrica es $<2N$.', justification: 'Serie geométrica.' },
          { claim: 'Con $x$ = valores de $f\\in V_J$ en los intervalos, los $d$ del paso $m$ son los coeficientes $\\langle f,\\psi_{J-m,k}\\rangle$ (escalados por $2^{J/2}$).', justification: 'Promedios diádicos.', uses: ['wv-haar'] },
        ], conclusion: 'Más rápida que la FFT ($O(N\\log N)$).' },
      refs: [MA('cap. 7, §7.3', 'algoritmo rápido de la transformada wavelet ortogonal (bancos de filtros)')] },
    { id: 'wv-daubechies', kind: 'teorema', name: 'Wavelets de Daubechies (soporte compacto y N momentos nulos)', provenance: 'laboratorio', statement: 'Para cada $N\\ge1$ existe una función real $\\psi_N\\in L^2(\\mathbb R)$ con soporte en un intervalo de longitud $2N-1$ tal que $\\{2^{j/2}\\psi_N(2^jt-k)\\}_{j,k\\in\\mathbb Z}$ es una base ortonormal de $L^2(\\mathbb R)$ y $\\int t^m\\psi_N(t)\\dd t=0$ para $m=0,\\dots,N-1$. Para $N=1$ es la wavelet de Haar, y la regularidad de $\\psi_N$ crece linealmente con $N$.', hypotheses: ['$N\\ge1$'], conclusion: 'base ortonormal de wavelets con soporte compacto y $N$ momentos nulos', uses: [],
      cited: { version: 'El laboratorio usa la existencia y los momentos nulos para explicar por qué, para $f$ suave, los coeficientes de detalle decaen más rápido que con Haar (contraejemplo «Haar no es suave»). Las constantes de regularidad no se usan.', why: 'La construcción necesita factorizar un polinomio trigonométrico no negativo (lema de Riesz–Fejér), probar la convergencia del producto infinito $\\prod_k m_0(\\xi/2^k)$ y verificar la ortonormalidad (criterio de Cohen); el laboratorio sólo desarrolla el caso de Haar.', missing: ['Análisis multirresolución general y ecuación de dos escalas $\\varphi(t)=\\sqrt2\\sum_kh_k\\varphi(2t-k)$.', 'Lema de Riesz–Fejér (factorización espectral).', 'Convergencia del producto infinito y criterio de ortonormalidad de Cohen.'], route: ['Wavelet de Haar y análisis multirresolución (esta unidad).', 'Plancherel (bloque de Fourier en $L^2$).', 'S. Mallat, *A Wavelet Tour of Signal Processing* (capítulo de bases de wavelets).', 'I. Daubechies (1988).'] },
      refs: [{ book: 'externa', citation: EXTERNAL.daubechies, section: '§3–4', covers: 'construcción de bases ortonormales de wavelets con soporte compacto', verified: 'externa', role: 'principal' }] },
  ],
  examples: [
    { title: 'Haar de una rampa', level: 1, statement: 'Calcular $\\langle t,\\psi_{0,0}\\rangle$.', solution: ['$\\int_0^{1/2}t\\dd t-\\int_{1/2}^1t\\dd t=\\frac18-\\frac38=-\\frac14$.', 'Coincide con la cota $\\frac14\\max|f\'|2^0$.'], why: 'La cota es óptima para funciones lineales.' },
    { title: 'Transformada rápida de 4 muestras', level: 2, statement: 'Transformar $(4,2,5,5)$.', solution: ['Paso 1: $a=(\\frac6{\\sqrt2},\\frac{10}{\\sqrt2})$, $d=(\\frac2{\\sqrt2},0)$.', 'Paso 2: $a=8$, $d=-2$.', 'Resultado $(8,-2,\\sqrt2,0)$; norma al cuadrado $64+4+2+0=70=16+4+25+25$ ✓.'], why: 'Conservación de la energía.' },
    { title: 'Admisibilidad', level: 3, statement: '¿Es admisible la gaussiana $e^{-\\pi t^2}$?', solution: ['$\\hat\\psi(0)=1\\ne0$: $\\frac{|\\hat\\psi|^2}{|\\xi|}$ no es integrable cerca de $0$.', 'No. El sombrero mexicano (segunda derivada de una gaussiana) sí.'], why: 'Media nula es necesaria.' },
    { title: 'Escalograma de un salto', level: 4, statement: '¿Cómo se ve $|Wf(a,b)|$ para $f=H(t)$ con Haar?', solution: ['$Wf(a,b)\\ne0$ sólo si el soporte $[b,b+a]$ contiene el $0$; allí $|Wf|\\sim\\sqrt a$.', 'Un «cono de influencia» que apunta al salto.'], why: 'Detección de singularidades.' },
    { title: 'Compresión', level: 5, statement: 'Para $f$ con un salto y suave en el resto, ¿cuántos coeficientes de Haar hacen falta para error $\\varepsilon$ en $L^2$?', solution: ['Los coeficientes cerca del salto suman energía $\\sim\\sum2^{-j}$; los suaves, $\\sum_j2^j\\cdot2^{-3j}$.', 'Con un umbral $\\tau$: se conservan $O(\\log\\frac1\\tau)$ coeficientes del salto y $O(\\tau^{-2/3})$ suaves, con error $O(\\tau^{2/3})$. Para error $\\varepsilon$ bastan $O(\\varepsilon^{-1})$ coeficientes (Haar sólo tiene un momento nulo); con Fourier hacen falta $O(\\varepsilon^{-2})$.'], why: 'Aproximación no lineal.' },
  ],
  counterexamples: [
    { title: 'Función sin media nula', violates: 'admisibilidad', statement: 'Con $\\psi$ gaussiana, $C_\\psi=\\infty$ y no hay fórmula de reconstrucción.', analysis: ['Las escalas grandes capturan energía infinita.'] },
    { title: 'Haar no es suave', violates: 'regularidad de la wavelet', statement: 'Aproximar $\\sin2\\pi t$ con pocos coeficientes de Haar produce escalones visibles: el error en $L^\\infty$ decae sólo como $2^{-J}$.', analysis: ['Wavelets de Daubechies con más momentos nulos (citadas sin prueba) dan $2^{-pJ}$.'] },
    { title: 'Fourier gana en señales suaves periódicas', violates: 'singularidades', statement: 'Para $e^{\\cos2\\pi t}$ (analítica y periódica), los coeficientes de Fourier decaen exponencialmente; los de Haar, sólo como $2^{-3j/2}$.', analysis: ['Ninguna base es la mejor para todo.'] },
    { title: 'Invariancia por traslación', violates: 'traslación arbitraria', statement: 'Trasladar la señal media muestra cambia mucho los coeficientes de Haar discretos.', analysis: ['La transformada discreta no es invariante por traslación; la continua sí.'] },
  ],
  experiments: [
    { id: 'wavelets', title: 'Coeficientes de Haar y compresión: Haar frente a Fourier', studies: 'la transformada rápida de Haar de $1024$ muestras de tres señales (suave periódica, con salto, con una ráfaga localizada), el mapa de coeficientes por nivel y posición, y el error de reconstrucción al conservar los $M$ coeficientes más grandes en la base de Haar y en la de Fourier',
      hypotheses: 'transformada de Haar ortonormal; FFT para Fourier contando cada coeficiente complejo como dos reales; error relativo en $\\ell^2$',
      params: 'la señal y $M$', expected: 'salto: Haar comprime mejor; suave periódica: Fourier comprime mucho mejor; los coeficientes grandes de Haar se concentran sobre el salto y la ráfaga',
      conclusion: 'la base adecuada es la que concentra la energía de la señal en pocos coeficientes',
      cannotConclude: 'Haar es la wavelet menos regular; con wavelets suaves la ventaja en zonas suaves sería mayor.' },
  ],
  exercises: [
    { id: 'wv-e1', skill: 'comprension', difficulty: 1, prompt: '¿Qué ventaja tienen las wavelets frente a Fourier?',
      check: { type: 'opcion', options: [
        { text: 'Localizan en tiempo y escala: un salto sólo afecta a pocos coeficientes.', correct: true, feedback: 'Exacto.' },
        { text: 'Son siempre más rápidas de calcular.', correct: false, feedback: 'Haar sí (O(N)), pero no es la razón principal.' },
        { text: 'Tienen resolución en frecuencia perfecta.', correct: false, feedback: 'Peor que Fourier a escalas finas.' },
        { text: 'No necesitan media nula.', correct: false, feedback: 'La necesitan.' }] },
      hints: ['¿Cuántos coeficientes de Fourier ve un salto?', 'Soporte compacto.'], solution: ['Localización.'] },
    { id: 'wv-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca las funciones admisibles como wavelet.',
      check: { type: 'multiple', options: [
        { text: 'Haar', correct: true, feedback: 'Media nula, ψ̂ = O(ξ) en 0.' },
        { text: 'Sombrero mexicano (1 − t²)e^{−t²/2}', correct: true, feedback: 'Media nula.' },
        { text: 'Gaussiana e^{−πt²}', correct: false, feedback: 'Media 1.' },
        { text: '1_{[0,1]}', correct: false, feedback: 'Media 1.' }] },
      hints: ['∫ψ = 0.', 'C_ψ < ∞.'], solution: ['Haar y el sombrero mexicano.'] },
    { id: 'wv-e3', skill: 'calculo', difficulty: 2, prompt: 'Calcula $\\langle t,\\psi_{1,0}\\rangle$ con $\\psi_{1,0}=\\sqrt2\\,\\psi(2t)$.',
      check: { type: 'numero', value: -Math.sqrt(2) / 16, tol: 1e-6, misconceptions: [{ value: -0.25, tol: 1e-6, feedback: 'Ése es el coeficiente de nivel 0.' }] },
      hints: ['√2(∫₀^{1/4} t − ∫_{1/4}^{1/2} t).', '1/32 − 3/32.'], solution: ['$\\sqrt2\\left(\\frac1{32}-\\frac3{32}\\right)=-\\frac{\\sqrt2}{16}$.'] },
    { id: 'wv-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de completitud de Haar.',
      check: { type: 'orden', steps: [
        'P_j es el promedio en intervalos diádicos de longitud 2^{−j}.',
        'P_{j+1} − P_j es la proyección sobre el nivel j de Haar.',
        'P_j f → f cuando j → ∞ (densidad de continuas) y → 0 cuando j → −∞.',
        'Sumando la telescópica, f = Σ ⟨f, ψ_{j,k}⟩ψ_{j,k}.'], feedbackWrong: 'Promedios → diferencias → límites → telescópica.' },
      hints: ['¿Qué es V_j?', 'Los dos extremos de j.'], solution: ['Ver la prueba del teorema.'] },
    { id: 'wv-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Para qué señal comprime mejor Fourier que Haar?',
      check: { type: 'opcion', options: [
        { text: 'e^{cos 2πt} (suave y periódica).', correct: true, feedback: 'Coeficientes con decaimiento exponencial.' },
        { text: 'Un escalón.', correct: false, feedback: 'Haar gana.' },
        { text: 'Una ráfaga corta.', correct: false, feedback: 'Haar localiza.' },
        { text: 'Ruido blanco.', correct: false, feedback: 'Ninguna comprime.' }] },
      hints: ['Regularidad global.', 'Periodicidad.'], solution: ['La suave periódica.'] },
    { id: 'wv-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, con la señal con salto y $M=64$ coeficientes, ¿qué base da menor error (escribe 1 para Haar, 2 para Fourier)?',
      check: { type: 'numero', value: 1, tol: 1e-9, misconceptions: [{ value: 2, tol: 1e-9, feedback: 'Con el salto, Fourier necesita muchos coeficientes.' }] },
      hints: ['Mira la tabla del experimento.', 'Salto ⇒ localización.'], solution: ['Haar.'] },
    { id: 'wv-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que si $\\psi\\in L^1\\cap L^2$ con $\\int|t||\\psi|<\\infty$ y $\\int\\psi=0$, entonces $\\psi$ es admisible. ¿Para qué hace falta $\\psi\\in L^2$? Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['ψ̂ es C¹ con derivada acotada (momento de orden 1).', 'ψ̂(0) = 0 ⇒ |ψ̂(ξ)| ≤ C|ξ| cerca de 0.', '|ψ̂|²/|ξ| ≤ C²|ξ| cerca de 0: integrable.', 'Lejos de 0, |ψ̂|²/|ξ| ≤ |ψ̂|², integrable por Plancherel (ψ ∈ L²).', 'Expliqué por qué hace falta ψ ∈ L²: la definición de admisible la exige, y la cota de la cola usa Plancherel (ψ ∈ L¹ sólo da ψ̂ acotada y → 0, sin velocidad).'] },
      hints: ['Derivar bajo la integral.', 'Separa |ξ| ≤ 1 y |ξ| > 1.'], solution: ['$\\hat\\psi$ es $C^1$ con $|\\hat\\psi\\,\'|\\le2\\pi\\int|t||\\psi|$ (derivación bajo la integral) y $\\hat\\psi(0)=\\int\\psi=0$; por el valor medio, $|\\hat\\psi(\\xi)|\\le C|\\xi|$, así que $\\int_{|\\xi|\\le1}\\frac{|\\hat\\psi|^2}{|\\xi|}\\le C^2\\int_{|\\xi|\\le1}|\\xi|<\\infty$. Para $|\\xi|>1$, $\\frac{|\\hat\\psi|^2}{|\\xi|}\\le|\\hat\\psi|^2$, integrable porque $\\|\\hat\\psi\\|_2=\\|\\psi\\|_2$ (Plancherel): aquí se usa $\\psi\\in L^2$. Además la propia definición de admisible pide $\\psi\\in L^2$. Con sólo $\\psi\\in L^1$, Riemann–Lebesgue da $\\hat\\psi\\to0$ sin velocidad, y este argumento no controla la cola: si fuera, por ejemplo, $|\\hat\\psi(\\xi)|\\ge c(\\log|\\xi|)^{-1/2}$ para $|\\xi|$ grande, la integral $\\int_{|\\xi|>1}|\\hat\\psi|^2/|\\xi|$ divergería.'] },
    { id: 'wv-e8', skill: 'integrador', difficulty: 5, prompt: 'Compara cuatro herramientas para analizar una señal no estacionaria (un chirp con un clic): periodograma, Welch, señal analítica y escalograma wavelet. ¿Qué localiza cada una, qué resolución tiene y en qué falla? Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Periodograma: global, sin tiempo; ve el rango de frecuencias del chirp.', 'Welch: varianza baja, resolución fija 1/L, sin tiempo.', 'Señal analítica: frecuencia instantánea del chirp (una componente), el clic la contamina.', 'Wavelet: el clic aparece como cono en escalas finas; el chirp, como una cresta.'] },
      hints: ['¿Cuál tiene eje temporal?', 'Multicomponente.'], solution: ['Sólo la señal analítica y las wavelets localizan en tiempo; las wavelets separan el clic (escala fina) del chirp (cresta).'] },
  ],
  connections: [
    '**Plancherel e incertidumbre:** las cajas tiempo-frecuencia de las wavelets tienen área constante.',
    '**Hilbert:** bases ortonormales y proyecciones encajadas.',
    '**Fourier:** las wavelets complementan, no sustituyen, a Fourier.',
    '**Elementos finitos:** las bases jerárquicas multiescala usan la misma idea.',
  ],
  refs: [MA('caps. 4, 6, 7 y 9', 'transformada continua, regularidad, multirresolución, aproximación no lineal')],
};
