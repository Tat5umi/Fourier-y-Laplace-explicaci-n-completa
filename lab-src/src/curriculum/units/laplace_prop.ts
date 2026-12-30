import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';

const SC = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'schiff', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const BO = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'complementaria', difference?: string): Ref => ({ book: 'boyce', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const PC = 'Schiff y Boyce piden funciones continuas a trozos de orden exponencial; aquí basta convergencia absoluta de las transformadas (Tonelli).';

export const LAPLACE_PROP: Unit = {
  id: 'laplace_prop', concept: 'laplace_prop', block: 'IX', title: 'Propiedades de Laplace: convolución, impulsos y valores límite',
  motivation: [
    'La utilidad de Laplace descansa en unas pocas reglas: las traslaciones y la derivada (unidad anterior) y, sobre todo, el **teorema de convolución**: la salida de un sistema lineal invariante y causal, $y=h*u$ con $(h*u)(t)=\\int_0^th(\\tau)u(t-\\tau)\\dd\\tau$, se transforma en el producto $Y=HU$.',
    'Esta unidad prueba ese teorema con Fubini–Tonelli, deduce la regla de la integral, transforma funciones periódicas, justifica el uso de $\\delta$ y $\\delta_a$ (con la teoría de distribuciones), y demuestra los **teoremas del valor inicial y final**, que permiten leer $f(0^+)$ y $f(\\infty)$ directamente en $F(s)$, con sus hipótesis (el del valor final falla sin ellas).',
    'También responde a una pregunta que el uso mecánico ignora: ¿cuándo se puede transformar una serie término a término?',
  ],
  prereqs: [
    { id: 'laplace_def', why: 'Existencia, analiticidad, Lerch, regla de la derivada.' },
    { id: 'convergencia_lebesgue', why: 'Convergencia dominada para límites bajo la integral.' },
    { id: 'fubini', why: 'Tonelli y Fubini para el teorema de convolución.' },
    { id: 'distribuciones', why: 'δ como distribución y derivadas de funciones con saltos.' },
  ],
  goals: {
    concepts: ['convolución causal', 'función de transferencia', 'respuesta al impulso', 'δ y δ_a en Laplace', 'valores inicial y final'],
    results: ['L[f ∗ g] = FG', 'L[∫₀ᵗ f] = F/s', 'transformada de funciones periódicas', 'L[δ_a] = e^{−as}', 'teorema del valor inicial', 'teorema del valor final', 'transformación término a término de series'],
    proofs: ['convolución por Tonelli + Fubini en el triángulo', 'valor inicial por convergencia dominada', 'valor final con la regla de la derivada', 'series con la cota |aₙ| ≤ Kαⁿ/n!'],
    enables: ['EDO por Laplace con forzamientos generales', 'ecuaciones integrales de Volterra', 'sistemas LTI y funciones de transferencia'],
  },
  notation: ['$(f*g)(t)=\\int_0^tf(\\tau)g(t-\\tau)\\dd\\tau$ para funciones nulas en $t<0$. $\\delta_a$ es la distribución $\\varphi\\mapsto\\varphi(a)$; para $a\\ge0$, $\\mathcal L[\\delta_a](s)=\\langle\\delta_a,e^{-st}\\rangle$.'],
  definitions: [
    { id: 'lp-conv-def', name: 'Convolución causal; función de transferencia', statement: 'Para $f,g$ localmente integrables en $[0,\\infty)$: $(f*g)(t)=\\int_0^tf(\\tau)g(t-\\tau)\\dd\\tau$. Si un sistema lineal invariante en el tiempo y causal responde a $u$ con $y=h*u$, $h$ es su **respuesta al impulso** y $H=\\mathcal L[h]$ su **función de transferencia**.', interpretation: ['Es la convolución en $\\mathbb R$ de la unidad de Fourier, restringida a señales causales (nulas en $t<0$).', '$f*g=g*f$, y $1*f=\\int_0^tf$.'], refs: [SC('§2.7', '91–92', 'convolución y teorema de convolución', 'principal', PC), BO('cap. 6, §6.6', '344–345', 'integral de convolución y sus propiedades')] },
  ],
  theorems: [
    { id: 'lp-convolucion', kind: 'teorema', name: 'Teorema de convolución de Laplace', provenance: 'libro', statement: 'Si $\\int_0^\\infty e^{-xt}|f|$ y $\\int_0^\\infty e^{-xt}|g|$ son finitas, entonces $f*g$ está definida c.t.p., $\\int_0^\\infty e^{-xt}|f*g|<\\infty$ y $\\mathcal L[f*g](s)=F(s)G(s)$ para $\\operatorname{Re}s\\ge x$.', hypotheses: ['convergencia absoluta de $F$ y $G$ en $\\operatorname{Re}s=x$'], conclusion: '$\\mathcal L[f*g]=FG$', uses: ['fub-tonelli', 'fub-fubini', 'ld-existencia'],
      proof: { goal: 'Integral doble sobre el triángulo $0\\le\\tau\\le t$.', strategy: 'Tonelli para la convergencia absoluta; Fubini para intercambiar.',
        steps: [
          { claim: '$\\int_0^\\infty e^{-xt}\\int_0^t|f(\\tau)||g(t-\\tau)|\\dd\\tau\\dd t=\\int_0^\\infty e^{-x\\tau}|f(\\tau)|\\int_\\tau^\\infty e^{-x(t-\\tau)}|g(t-\\tau)|\\dd t\\dd\\tau=\\left(\\int e^{-x\\tau}|f|\\right)\\left(\\int e^{-xu}|g|\\right)$.', justification: 'Tonelli en $\\{0\\le\\tau\\le t\\}$ y el cambio $u=t-\\tau$.', uses: ['fub-tonelli'] },
          { claim: 'En particular $(f*g)(t)$ es finita c.t.p. y $e^{-xt}(f*g)$ es integrable.', justification: 'Paso 1.' },
          { claim: 'Con el integrando sin valores absolutos (y $e^{-st}=e^{-s\\tau}e^{-s(t-\\tau)}$), Fubini da $\\mathcal L[f*g](s)=F(s)G(s)$.', justification: 'Fubini; el módulo está acotado por el paso 1.', uses: ['fub-fubini'] },
        ], conclusion: 'La salida de un sistema LTI causal es $Y=HU$: multiplicar por la función de transferencia.' },
      refs: [SC(['§2.7', 'teorema 2.39'], '92', 'teorema de convolución', 'principal', PC), BO(['cap. 6, §6.6', 'teorema 6.6.1'], '345', 'transformada de la convolución', 'complementaria', 'Boyce pide que las transformadas existan para s > a ≥ 0 y da la prueba con la región en cuña.')] },
    { id: 'lp-integral', kind: 'corolario', name: 'Transformada de la integral', provenance: 'laboratorio', statement: 'Si $F$ converge absolutamente en $\\operatorname{Re}s=x>0$, entonces $\\mathcal L\\left[\\int_0^tf(\\tau)\\dd\\tau\\right](s)=\\frac{F(s)}s$ para $\\operatorname{Re}s\\ge x$.', hypotheses: ['$x>0$'], conclusion: '$\\mathcal L[\\int_0^tf]=F/s$', uses: ['lp-convolucion'],
      proof: { goal: 'Es la convolución con la función $1$.', strategy: '$\\mathcal L[1]=\\frac1s$.',
        steps: [
          { claim: '$\\int_0^tf(\\tau)\\dd\\tau=(f*1)(t)$.', justification: 'Definición.' },
          { claim: '$\\int_0^\\infty e^{-xt}\\cdot1\\dd t=\\frac1x<\\infty$ para $x>0$; por el teorema de convolución, $\\mathcal L[f*1]=F\\cdot\\frac1s$.', justification: 'Teorema de convolución.', uses: ['lp-convolucion'] },
        ], conclusion: 'Integrar en $t$ es dividir por $s$; derivar, multiplicar por $s$ (salvo condiciones iniciales).' } },
    { id: 'lp-periodica', kind: 'teorema', name: 'Funciones periódicas', provenance: 'libro', statement: 'Si $f$ es localmente integrable y $T$-periódica en $[0,\\infty)$, entonces $F(s)=\\frac1{1-e^{-sT}}\\int_0^Te^{-st}f(t)\\dd t$ para $\\operatorname{Re}s>0$.', hypotheses: ['$f$ $T$-periódica'], conclusion: 'fórmula de la transformada periódica', uses: ['ld-existencia', 'se-geometrica'],
      proof: { goal: 'Partir en períodos y sumar una serie geométrica.', strategy: 'Cada período es el primero trasladado.',
        steps: [
          { claim: '$\\int_{nT}^{(n+1)T}e^{-st}f(t)\\dd t=e^{-nsT}\\int_0^Te^{-st}f(t)\\dd t$.', justification: 'Cambio $t\\mapsto t+nT$ y periodicidad.' },
          { claim: '$F(s)=\\sum_{n\\ge0}e^{-nsT}F_T(s)=\\frac{F_T(s)}{1-e^{-sT}}$, pues $|e^{-sT}|<1$.', justification: 'Serie geométrica (la convergencia absoluta permite sumar por períodos).', uses: ['se-geometrica'] },
        ], conclusion: 'Los ceros de $1-e^{-sT}$, $s=\\frac{2\\pi ik}T$, son los candidatos a polos: las frecuencias de la serie de Fourier.' },
      refs: [SC(['§2.2', 'teorema 2.4'], '47', 'transformada de funciones periódicas')] },
    { id: 'lp-delta', kind: 'proposicion', name: 'Impulsos: L[δ_a] = e^{−as}', provenance: 'laboratorio', statement: 'Para $a\\ge0$ se define $\\mathcal L[\\delta_a](s)=e^{-as}$ (la acción de $\\delta_a$ sobre $e^{-st}$). Es coherente con la regla de la derivada aplicada a $u_a$ ($u_a\'=\\delta_a$ en sentido distribucional), con los límites de pulsos de área $1$, $\\mathcal L\\left[\\frac1\\varepsilon\\mathbf 1_{[a,a+\\varepsilon]}\\right]\\to e^{-as}$, y con la respuesta de un sistema a pulsos cortos: si $h$ es continua y $p_\\varepsilon=\\frac1\\varepsilon\\mathbf 1_{[0,\\varepsilon]}$, entonces $(h*p_\\varepsilon)(t)\\to h(t)$ para cada $t>0$ (la versión demostrada de «$h*\\delta=h$»).', hypotheses: ['$a\\ge0$'], conclusion: '$\\mathcal L[\\delta_a]=e^{-as}$', uses: ['dist-saltos', 'ld-reglas', 'dist-debil'],
      proof: { goal: 'Comprobar las tres coherencias.', strategy: 'Cálculo directo.',
        steps: [
          { claim: 'Regla de la derivada formal: $\\mathcal L[u_a\']=s\\cdot\\frac{e^{-as}}s-u_a(0^-)=e^{-as}$ (para $a>0$, $u_a(0)=0$).', justification: 'Regla de la derivada y $u_a\'=\\delta_a$.', uses: ['ld-reglas', 'dist-saltos'] },
          { claim: '$\\mathcal L\\left[\\frac1\\varepsilon\\mathbf 1_{[a,a+\\varepsilon]}\\right]=e^{-as}\\frac{1-e^{-\\varepsilon s}}{\\varepsilon s}\\to e^{-as}$ cuando $\\varepsilon\\to0$.', justification: 'Cálculo directo; los pulsos tienden a $\\delta_a$ débilmente.', uses: ['dist-debil'] },
          { claim: 'Con $a=0$, $\\mathcal L[\\delta]=1$, y «$H\\cdot\\mathcal L[\\delta]=H$» dice formalmente que la respuesta al impulso es $h=\\mathcal L^{-1}H$. Lo que se demuestra es la versión con pulsos: para $t>0$ y $\\varepsilon<t$, $(h*p_\\varepsilon)(t)=\\frac1\\varepsilon\\int_{t-\\varepsilon}^th(\\tau)\\dd\\tau\\to h(t)$.', justification: 'Definición de la convolución causal; la media de una función continua en un intervalo que se encoge tiende a su valor (teorema del valor medio integral, o la continuidad directamente). El teorema de convolución para distribuciones no se demuestra en el laboratorio: aquí sólo se usa como notación.', uses: ['ri-tfc1'] },
        ], conclusion: 'Así se justifica el «impulso unitario» de la página de sistemas. Con $a=0$ hay que precisar que $\\delta$ está «dentro» de $[0,\\infty)$ (convención $0^-$).' },
      refs: [SC('§2.5', '74–87', 'operador de Dirac mediante la integral de Riemann–Stieltjes', 'principal', 'Schiff da una teoría rigurosa de δ con la integral de Riemann–Stieltjes; aquí se usa la teoría de distribuciones de la unidad correspondiente.'), { book: 'boyce', section: 'cap. 6, §6.5', page: '339–343', covers: 'funciones impulso', verified: 'indice', role: 'complementaria' }] },
    { id: 'lp-valores', kind: 'teorema', name: 'Teoremas del valor inicial y del valor final', provenance: 'libro', statement: '**Inicial:** si $f$ es localmente integrable con $F$ absolutamente convergente en algún punto y $f(0^+)$ existe, entonces $\\lim_{s\\to+\\infty}sF(s)=f(0^+)$. **Final:** si $f$ es continua, $f\'$ continua a trozos e integrable en $[0,\\infty)$ (por tanto existe $f(\\infty)=\\lim_{t\\to\\infty}f(t)$), entonces $\\lim_{s\\to0^+}sF(s)=f(\\infty)$.', hypotheses: ['inicial: existe $f(0^+)$', 'final: $f\'\\in L^1(0,\\infty)$'], conclusion: 'valores límite desde $F$', uses: ['cl-dominada-thm', 'ld-reglas'],
      proof: { goal: 'Inicial: cambio de escala; final: regla de la derivada en $s\\to0$.', strategy: 'Convergencia dominada en ambos casos.',
        steps: [
          { claim: 'Inicial: con $u=st$ ($s$ real), $sF(s)=\\int_0^\\infty e^{-u}f(u/s)\\dd u$; para cada $u$, $f(u/s)\\to f(0^+)$, y la parte $u\\ge s\\,t_1$ se controla con la convergencia absoluta.', justification: 'Convergencia dominada en $[0,st_1]$ con $f$ acotada cerca de $0$ (existe $f(0^+)$); la cola es $\\le s\\int_{t_1}^\\infty e^{-st}|f|\\to0$ comparando con $e^{-x_1t}$.', uses: ['cl-dominada-thm'] },
          { claim: 'Final: $sF(s)-f(0)=\\int_0^\\infty e^{-st}f\'(t)\\dd t$ para $s>0$ (regla de la derivada).', justification: 'Regla de la derivada (c): $f$ es continua y tiene límite en $\\infty$, luego está acotada (orden exponencial $0$), y $f\'$ es continua a trozos.', uses: ['ld-reglas'] },
          { claim: 'Cuando $s\\to0^+$, $e^{-st}f\'\\to f\'$ con dominante $|f\'|\\in L^1$: el límite es $\\int_0^\\infty f\'=f(\\infty)-f(0)$.', justification: 'Convergencia dominada.', uses: ['cl-dominada-thm'] },
        ], conclusion: 'El valor final **no** vale si $f(\\infty)$ no existe: para $f=\\sin t$, $sF(s)=\\frac s{s^2+1}\\to0$, pero $\\sin t$ no tiene límite (contraejemplo). Regla práctica **para $F$ racional**: si todos los polos de $sF(s)$ están en $\\operatorname{Re}s<0$, $f$ es una suma de exponenciales que decaen más una constante, y el teorema se aplica.' },
      refs: [SC(['§2.6', 'teoremas 2.34 y 2.36'], '88–89', 'teoremas del valor inicial y del valor terminal', 'principal', 'Schiff pide las hipótesis del teorema de la derivada (y la existencia de lím f para el valor final); aquí, para el final, se pide f′ ∈ L¹, que implica la existencia del límite.')] },
    { id: 'lp-series', kind: 'teorema', name: 'Transformación de series término a término', provenance: 'libro', statement: 'Si $f(t)=\\sum_{n\\ge0}a_nt^n$ para $t\\ge0$, con $|a_n|\\le\\frac{K\\alpha^n}{n!}$, entonces $F(s)=\\sum_{n\\ge0}\\frac{a_nn!}{s^{n+1}}$ para $\\operatorname{Re}s>\\alpha$.', hypotheses: ['$|a_n|\\le K\\alpha^n/n!$'], conclusion: 'transformación término a término', uses: ['fub-tonelli', 'i-serie-integral'],
      proof: { goal: 'Justificar el intercambio serie–integral.', strategy: 'Tonelli con la serie de los módulos.',
        steps: [
          { claim: '$\\sum_n|a_n|t^n\\le K\\sum_n\\frac{(\\alpha t)^n}{n!}=Ke^{\\alpha t}$.', justification: 'Hipótesis.' },
          { claim: 'Para $\\operatorname{Re}s=x>\\alpha$: $\\int_0^\\infty e^{-xt}\\sum_n|a_n|t^n\\dd t\\le\\frac K{x-\\alpha}<\\infty$, luego se puede integrar término a término.', justification: 'Tonelli (o convergencia dominada para series).', uses: ['fub-tonelli', 'i-serie-integral'] },
          { claim: '$\\mathcal L[t^n]=\\frac{n!}{s^{n+1}}$.', justification: 'Unidad anterior.' },
        ], conclusion: 'Sin la cota, falla: $e^{-t^2}=\\sum\\frac{(-1)^nt^{2n}}{n!}$ da la serie $\\sum\\frac{(-1)^n(2n)!}{n!s^{2n+1}}$, divergente para todo $s$.' },
      refs: [SC(['§1.6', 'teorema 1.18'], '18', 'transformación término a término bajo |aₙ| ≤ Kαⁿ/n!')] },
  ],
  examples: [
    { title: 'Convolución de exponenciales', level: 1, statement: 'Calcular $e^{-t}*e^{-2t}$ directamente y con Laplace.', solution: ['$\\int_0^te^{-\\tau}e^{-2(t-\\tau)}\\dd\\tau=e^{-2t}(e^t-1)=e^{-t}-e^{-2t}$.', 'Laplace: $\\frac1{(s+1)(s+2)}$, cuya inversa es la misma.'], why: 'El teorema en el caso más simple.' },
    { title: 'Resonancia', level: 2, statement: 'Calcular $\\sin t*\\sin t$.', solution: ['$\\mathcal L=\\frac1{(s^2+1)^2}$; residuo doble en $\\pm i$ o tabla: $\\frac{\\sin t-t\\cos t}2$.', 'Crece linealmente: forzar un oscilador a su frecuencia propia.'], why: 'Polos dobles en el eje imaginario ⇒ crecimiento $t$.' },
    { title: 'Ecuación integral de Volterra', level: 3, statement: 'Resolver $y(t)=1+\\int_0^t(t-\\tau)y(\\tau)\\dd\\tau$.', solution: ['$y=1+t*y$, luego $Y=\\frac1s+\\frac1{s^2}Y$, $Y=\\frac s{s^2-1}$.', '$y=\\cosh t$.'], why: 'La convolución convierte ecuaciones integrales en algebraicas.' },
    { title: 'Valor final y estabilidad', level: 4, statement: 'Para $Y(s)=\\frac{5}{s(s^2+3s+2)}$ y $Y(s)=\\frac{1}{s(s-1)}$, ¿qué da $\\lim_{s\\to0}sY(s)$?', solution: ['Primero: polos de $sY$ en $-1,-2$: el teorema se aplica, $y(\\infty)=\\frac52$.', 'Segundo: $sY=\\frac1{s-1}\\to-1$, pero $y=e^t-1\\to\\infty$: hay un polo en el semiplano derecho y el teorema no se aplica.'], why: 'Las hipótesis del valor final no son decorativas.' },
    { title: 'Respuesta al impulso de un oscilador', level: 5, statement: 'Hallar la respuesta de $y\'\'+2y\'+5y=\\delta(t-1)$, $y(0)=y\'(0)=0$.', solution: ['$(s^2+2s+5)Y=e^{-s}$, $Y=\\frac{e^{-s}}{(s+1)^2+4}$.', '$\\mathcal L^{-1}\\left[\\frac1{(s+1)^2+4}\\right]=\\frac12e^{-t}\\sin2t$; con el retardo: $y=\\frac12u_1(t)e^{-(t-1)}\\sin2(t-1)$.', '$y$ es continua y $y\'$ salta $1$ en $t=1$, como corresponde a $y\'\'\\ni\\delta_1$.'], why: 'Impulso, retardo y polos complejos a la vez.' },
  ],
  counterexamples: [
    { title: 'Valor final sin límite', violates: 'existencia de f(∞)', statement: '$f=\\sin t$: $sF(s)=\\frac s{s^2+1}\\to0$ cuando $s\\to0$, pero $\\sin t$ no tiene límite.', analysis: ['Los polos $\\pm i$ de $sF$ están en el eje imaginario.'] },
    { title: '1 no es la unidad de la convolución', violates: 'pensar f ∗ 1 = f', statement: '$(f*1)(t)=\\int_0^tf$, no $f$. La unidad es $\\delta$, que no es una función.', analysis: ['Boyce lo señala al introducir la convolución.'] },
    { title: 'Término a término sin la cota', violates: '|aₙ| ≤ Kαⁿ/n!', statement: '$e^{-t^2}$ tiene transformada (entera), pero la serie transformada término a término diverge para todo $s$.', analysis: ['Los coeficientes $\\frac1{n!}$ de $t^{2n}$ corresponden a $|a_{2n}|\\sim\\frac{1}{n!}$, mucho mayores que $\\frac{\\alpha^{2n}}{(2n)!}$.'] },
    { title: 'La transformada del producto no es el producto de las transformadas', violates: 'confundir producto y convolución', statement: '$\\mathcal L[t\\cdot t]=\\frac2{s^3}$, pero $\\mathcal L[t]\\,\\mathcal L[t]=\\frac1{s^4}=\\mathcal L\\left[\\frac{t^3}6\\right]=\\mathcal L[t*t]$.', analysis: ['El producto de transformadas corresponde a la convolución, no al producto puntual.'] },
  ],
  experiments: [
    { id: 'convolucion', title: 'Convolución numérica frente al producto de transformadas', studies: 'la convolución causal $(f*g)(t)$ calculada por cuadratura en una malla, comparada con la inversa exacta de $FG$; y los límites $sF(s)$ cuando $s\\to\\infty$ y $s\\to0$ frente a $f(0^+)$ y $f(\\infty)$',
      hypotheses: 'regla del trapecio sobre $[0,t]$ con 400 subintervalos; las inversas de $FG$ se conocen en forma cerrada',
      params: 'el par de funciones', expected: 'error de cuadratura $O(h^2)$ ($\\sim10^{-5}$); valores límite que coinciden con $f(0^+)$ y $f(\\infty)$ salvo en el caso oscilante, donde el valor final no se aplica',
      conclusion: 'convolucionar en $t$ es multiplicar en $s$',
      cannotConclude: 'las cuatro parejas son funciones de orden exponencial con transformadas racionales o con retardo; no se ilustra el caso general de L¹ con peso.' },
  ],
  exercises: [
    { id: 'lp-e1', skill: 'comprension', difficulty: 1, prompt: '¿Qué hace un sistema LTI causal en el dominio de Laplace?',
      check: { type: 'opcion', options: [
        { text: 'Multiplica la transformada de la entrada por la función de transferencia: Y = HU.', correct: true, feedback: 'Teorema de convolución.' },
        { text: 'Suma H a U.', correct: false, feedback: 'Es un producto.' },
        { text: 'Convoluciona H con U.', correct: false, feedback: 'En s se multiplica; se convoluciona en t.' },
        { text: 'Deriva U.', correct: false, feedback: 'No en general.' }] },
      hints: ['y = h ∗ u en el tiempo.', 'Teorema de convolución.'], solution: ['$Y=HU$.'] },
    { id: 'lp-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca las igualdades correctas.',
      check: { type: 'multiple', options: [
        { text: 'L[f ∗ g] = FG', correct: true, feedback: 'Teorema de convolución.' },
        { text: 'L[fg] = F ∗ G', correct: false, feedback: 'No con la convolución causal en s (sería una convolución compleja a lo largo de una recta).' },
        { text: 'L[∫₀ᵗ f] = F/s', correct: true, feedback: 'Convolución con 1.' },
        { text: 'L[δ_a] = e^{−as}', correct: true, feedback: 'Para a ≥ 0.' },
        { text: 'f ∗ 1 = f', correct: false, feedback: 'Es la integral de f.' }] },
      hints: ['La unidad de la convolución es δ.', 'El producto en t no se transforma en producto en s.'], solution: ['Correctas: la primera, la tercera y la cuarta.'] },
    { id: 'lp-e3', skill: 'calculo', difficulty: 2, prompt: 'Usa el valor final para hallar $\\lim_{t\\to\\infty}y(t)$ si $Y(s)=\\frac{5}{s(s^2+3s+2)}$.',
      check: { type: 'numero', value: 2.5, tol: 1e-9, misconceptions: [{ value: 5, tol: 1e-9, feedback: 'Evalúa sY en s = 0: 5/2.' }, { value: 0, tol: 1e-9, feedback: 'Eso sería sin el polo en 0.' }] },
      hints: ['sY(s) = 5/(s² + 3s + 2).', 'Evalúa en s = 0.'], solution: ['$\\frac52$.'] },
    { id: 'lp-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba del teorema de convolución.',
      check: { type: 'orden', steps: [
        'Con Tonelli se calcula la integral doble de los módulos y se ve que es el producto de las dos integrales absolutas.',
        'Por tanto f ∗ g está definida c.t.p. y e^{−xt}(f ∗ g) es integrable.',
        'Se escribe e^{−st} = e^{−sτ}e^{−s(t−τ)} en el triángulo 0 ≤ τ ≤ t.',
        'Fubini permite intercambiar el orden y se obtiene F(s)G(s).'], feedbackWrong: 'Primero Tonelli (módulos), después Fubini (sin módulos).' },
      hints: ['¿Qué teorema permite intercambiar sin saber de antemano que es integrable?', 'Primero valores absolutos (Tonelli), después el cambio de variable u = t − τ.'], solution: ['Tonelli → integrabilidad → factorización → Fubini.'] },
    { id: 'lp-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Para qué $f$ el teorema del valor final da un resultado falso?',
      check: { type: 'opcion', options: [
        { text: 'f(t) = cos t', correct: true, feedback: 'sF(s) → 0, pero cos t no tiene límite.' },
        { text: 'f(t) = 1 − e^{−t}', correct: false, feedback: 'Se aplica: límite 1.' },
        { text: 'f(t) = e^{−t}', correct: false, feedback: 'Se aplica: límite 0.' },
        { text: 'f(t) = t e^{−t}', correct: false, feedback: 'Se aplica: límite 0.' }] },
      hints: ['Busca polos de sF en el eje imaginario.', 'Busca una f sin límite en infinito.'], solution: ['$\\cos t$.'] },
    { id: 'lp-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, ¿cuánto vale $(\\sin*\\sin)(\\pi)$?',
      check: { type: 'numero', value: Math.PI / 2, tol: 1e-4, misconceptions: [{ value: 0, tol: 1e-4, feedback: 'Recuerda: (sen t − t cos t)/2 en t = π.' }, { value: Math.PI, tol: 1e-4, feedback: 'Falta dividir por 2.' }] },
      hints: ['(sen ∗ sen)(t) = (sen t − t cos t)/2.', 'cos π = −1.'], solution: ['$\\frac{0+\\pi}2=\\frac\\pi2$.'] },
    { id: 'lp-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que $f*g=g*f$ y que $(f*g)*h=f*(g*h)$ para funciones causales con transformadas absolutamente convergentes, usando Lerch y el teorema de convolución. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Transformé ambos lados: FG = GF y (FG)H = F(GH).', 'Usé que las convoluciones tienen transformada absolutamente convergente (Tonelli).', 'Concluí con Lerch (igualdad c.t.p.).'] },
      hints: ['Transforma y usa la unicidad.', 'Para la asociatividad, compara (FG)H con F(GH).'], solution: ['Las transformadas coinciden y Lerch da la igualdad c.t.p. (o, directamente, el cambio $\\tau\\mapsto t-\\tau$ para la conmutatividad).'] },
    { id: 'lp-e8', skill: 'integrador', difficulty: 5, prompt: 'Un circuito RC tiene función de transferencia $H(s)=\\frac1{1+RCs}$. Halla su respuesta al impulso, su respuesta al escalón (por convolución y por $H/s$) y su respuesta a la onda cuadrada periódica de período $T$ en régimen estacionario, usando la fórmula de funciones periódicas. Relaciónalo con la página de sistemas. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['h(t) = (1/RC)e^{−t/RC}.', 'Respuesta al escalón: 1 − e^{−t/RC}, por h ∗ 1 y por L⁻¹[H/s].', 'Para la onda cuadrada usé U = U_T/(1 − e^{−sT}) e identifiqué la parte periódica de Y.', 'Interpreté RC como constante de tiempo y 1/(2πRC) como frecuencia de corte.'] },
      hints: ['Polo en −1/RC.', 'El régimen estacionario es la parte de Y con polos en el eje imaginario.'], solution: ['$h=\\frac1{RC}e^{-t/RC}$; escalón: $1-e^{-t/RC}$. Onda cuadrada: $Y=H\\frac{U_T}{1-e^{-sT}}$; los polos $\\frac{2\\pi ik}T$ dan la parte periódica (filtrado de cada armónico por $H(2\\pi ik/T)$) y el polo $-\\frac1{RC}$, el transitorio.'] },
  ],
  connections: [
    '**Página de convolución y de sistemas:** el producto $HU$ y la respuesta al impulso que allí se calculan son este teorema.',
    '**Laplace en EDO (siguiente):** con la regla de la derivada y la convolución, la solución de $Ly=u$ es $y=h*u+$ (respuesta libre).',
    '**Fourier:** si los polos de $H$ están en $\\operatorname{Re}s<0$, $H(2\\pi i\\xi)$ es la respuesta en frecuencia (transformada de Fourier de $h$).',
    '**Distribuciones:** $\\delta$, $\\delta_a$ y $\\delta\'$ tienen transformada de Laplace; son la unidad, el retardo y la derivada.',
  ],
  refs: [
    SC('§1.6, §2.2, §2.5–2.7', '16–23, 47–52, 74–103', 'propiedades, periódicas, Dirac, valores asintóticos y convolución', 'principal', PC),
    { book: 'boyce', section: 'cap. 6, §6.3–6.6', page: '327–352', covers: 'funciones escalón, forzamientos discontinuos, impulsos y convolución (§6.6 leído por OCR; el resto, por el índice)', verified: 'indice', role: 'complementaria' },
  ],
};
