import type { Unit, Ref } from '../types';
import { EXTERNAL } from '../books';

const LIM = 'La biblioteca no trata espacios de Sobolev: referencia externa citada por capítulo, sin comprobar contra el texto; las pruebas son del laboratorio.';
const BZ = (where: string, covers: string, role: Ref['role'] = 'principal'): Ref => ({ book: 'externa', citation: EXTERNAL.brezis, where, covers, verified: 'externa', role, difference: LIM });
const STR = (where: string, page: string, covers: string, role: Ref['role'] = 'complementaria', difference?: string): Ref => ({ book: 'strauss', where, page, covers, verified: 'texto', role, difference });

export const SOBOLEV: Unit = {
  id: 'sobolev', concept: 'sobolev', block: 'X', title: 'Soluciones débiles, espacios de Sobolev y formulación variacional',
  motivation: [
    'Una barra hecha de dos materiales, con conductividad $p=1$ en una mitad y $p=10$ en la otra, no tiene solución clásica de $-(pu\')\'=f$: $u\'$ salta en la interfaz. Lo que sí es continuo es el **flujo** $pu\'$. La noción correcta de solución es **débil**: $\\int pu\'v\'=\\int fv$ para toda función de prueba $v$.',
    'El espacio natural para esa formulación es $H^1$: funciones de $L^2$ cuya derivada **débil** (la de la unidad de distribuciones) también está en $L^2$. Es un espacio de Hilbert, y el teorema de representación de Riesz (o su variante no simétrica, **Lax–Milgram**) da existencia y unicidad sin construir nada.',
    'Es exactamente el marco de los elementos finitos: Galerkin es restringir la formulación débil a un subespacio, y el **lema de Céa** dice que el error es, salvo constante, el mejor posible.',
  ],
  prereqs: [
    { id: 'lp', why: 'L², Hölder y completitud (Riesz–Fischer).' },
    { id: 'distribuciones', why: 'Derivadas débiles.' },
    { id: 'operadores', why: 'Representación de Riesz.' },
    { id: 'numerico_edp', why: 'Elementos finitos y ortogonalidad de Galerkin.' },
  ],
  goals: {
    concepts: ['derivada débil', 'H¹(I) y H¹₀(I)', 'forma bilineal acotada y coerciva', 'solución débil', 'regularidad'],
    results: ['H¹ es de Hilbert', 'en 1D, H¹ ⊂ C^{1/2}', 'desigualdad de Poincaré', 'Lax–Milgram', 'existencia y unicidad de solución débil', 'regularidad: débil + datos continuos ⇒ clásica', 'lema de Céa'],
    proofs: ['límites en L²', 'lema de du Bois-Reymond', 'Cauchy–Schwarz en u = ∫u′', 'Riesz + rango cerrado', 'subir regularidad por integración'],
    enables: ['elementos finitos en 2D', 'problemas con coeficientes discontinuos', 'cálculo de variaciones'],
  },
  notation: ['$I=(0,1)$. $H^1(I)=\\{u\\in L^2:u\'\\in L^2\\}$ con $\\langle u,v\\rangle_{H^1}=\\int uv+u\'v\'$. $H^1_0$: los de $H^1$ con $u(0)=u(1)=0$ (tiene sentido por la continuidad). $a(u,v)=\\int pu\'v\'+quv$.'],
  definitions: [
    { id: 'so-debil', name: 'Derivada débil; espacio de Sobolev H¹', statement: '$g\\in L^1_{\\text{loc}}(I)$ es la **derivada débil** de $u\\in L^1_{\\text{loc}}(I)$ si $\\int u\\varphi\'=-\\int g\\varphi$ para toda $\\varphi\\in C_c^\\infty(I)$. $H^1(I)$ es el conjunto de $u\\in L^2$ con derivada débil en $L^2$; $H^1_0(I)$, el de las que además se anulan en los extremos.', interpretation: ['Es la derivada distribucional cuando ésta es una función.', '$|x-\\tfrac12|\\in H^1$ con derivada $\\operatorname{sgn}(x-\\tfrac12)$; el escalón no está en $H^1$: su derivada es $\\delta$.'],
      refs: [BZ('cap. 8, §8.2', 'el espacio W^{1,p}(I) y la derivada débil'), STR('§12.1', '333–338', 'distribuciones y derivadas en sentido distribucional', 'complementaria')] },
  ],
  theorems: [
    { id: 'so-hilbert', kind: 'teorema', name: 'H¹(I) es un espacio de Hilbert', provenance: 'laboratorio', statement: 'Con el producto $\\langle u,v\\rangle_{H^1}=\\int uv+\\int u\'v\'$, $H^1(I)$ es completo. La derivada débil es única (c.t.p.) y coincide con la clásica si $u\\in C^1$.', hypotheses: ['$I$ intervalo'], conclusion: '$H^1$ de Hilbert', uses: ['lp-riesz-fischer', 'dist-regular'],
      proof: { goal: 'Pasar al límite en la definición de derivada débil.', strategy: 'Cauchy en $H^1$ ⇒ Cauchy en $L^2$ para $u_n$ y $u_n\'$.',
        steps: [
          { claim: 'Si $(u_n)$ es de Cauchy en $H^1$, $u_n\\to u$ y $u_n\'\\to g$ en $L^2$ (Riesz–Fischer).', justification: 'Completitud de $L^2$.', uses: ['lp-riesz-fischer'] },
          { claim: 'Para $\\varphi\\in C_c^\\infty$: $\\int u\\varphi\'=\\lim\\int u_n\\varphi\'=-\\lim\\int u_n\'\\varphi=-\\int g\\varphi$ (Cauchy–Schwarz en cada límite).', justification: 'Continuidad del producto interior.' },
          { claim: 'Así $g=u\'$ y $\\|u_n-u\\|_{H^1}\\to0$. Unicidad: si $\\int g\\varphi=0$ para toda $\\varphi$ de prueba, $g=0$ c.t.p.', justification: 'Las funciones de prueba separan las funciones localmente integrables.', uses: ['dist-regular'] },
        ], conclusion: 'Ventaja frente a $C^1$: completitud con una norma de tipo $L^2$, imprescindible para usar Riesz.' },
      refs: [BZ('cap. 8', 'completitud de H¹')] },
    { id: 'so-continuidad', kind: 'teorema', name: 'En dimensión 1, H¹ ⊂ C^{1/2}', provenance: 'laboratorio', statement: 'Toda $u\\in H^1(I)$ tiene un representante continuo $\\tilde u$ con $\\tilde u(x)-\\tilde u(y)=\\int_y^xu\'$ y $|\\tilde u(x)-\\tilde u(y)|\\le|x-y|^{1/2}\\|u\'\\|_{L^2}$. En particular, los valores en los extremos tienen sentido.', hypotheses: ['$u\\in H^1(I)$'], conclusion: 'continuidad de Hölder de orden $\\frac12$', uses: ['so-hilbert', 'h-cs', 'fub-fubini'],
      proof: { goal: 'Comparar $u$ con la primitiva de su derivada débil.', strategy: 'Lema de du Bois-Reymond: derivada débil nula ⇒ constante.',
        steps: [
          { claim: 'Sea $w(x)=\\int_0^xu\'$. Por Fubini, $\\int w\\varphi\'=-\\int u\'\\varphi$ para $\\varphi\\in C_c^\\infty$: $w\'=u\'$ débilmente.', justification: 'Intercambio de integrales en $\\{0<t<x<1\\}$.', uses: ['fub-fubini'] },
          { claim: '$h=u-w$ tiene derivada débil nula. Fijando $\\psi$ de prueba con $\\int\\psi=1$, toda $\\varphi$ de prueba se escribe $\\varphi=(\\int\\varphi)\\psi+\\chi\'$ con $\\chi$ de prueba; luego $\\int h\\varphi=c\\int\\varphi$ con $c=\\int h\\psi$, y $h=c$ c.t.p.', justification: 'Lema de du Bois-Reymond.' },
          { claim: '$\\tilde u=w+c$ es continua y $|\\tilde u(x)-\\tilde u(y)|=|\\int_y^xu\'|\\le|x-y|^{1/2}\\|u\'\\|_2$.', justification: 'Cauchy–Schwarz.', uses: ['h-cs'] },
        ], conclusion: 'En dimensión 2, $H^1$ contiene funciones no acotadas ($\\log\\log\\frac1{|x|}$): por eso la exactitud nodal y los valores puntuales se pierden.' },
      refs: [BZ('cap. 8, §8.2', 'representante continuo de las funciones de W^{1,p}(I)')] },
    { id: 'so-poincare', kind: 'proposicion', name: 'Desigualdad de Poincaré', provenance: 'laboratorio', statement: 'Para $u\\in H^1_0(0,1)$: $\\|u\\|_{L^2}\\le\\frac1{\\sqrt2}\\|u\'\\|_{L^2}$. La constante óptima es $\\frac1\\pi$ y se alcanza en $\\sin\\pi x$.', hypotheses: ['$u(0)=0$ (basta un extremo para la primera cota)'], conclusion: '$\\|u\\|\\le C\\|u\'\\|$', uses: ['so-continuidad', 'h-cs', 'fl-parseval'],
      proof: { goal: 'Controlar $u$ por su derivada usando el valor en un extremo.', strategy: 'Cauchy–Schwarz sobre $u(x)=\\int_0^xu\'$.',
        steps: [
          { claim: '$|u(x)|^2=\\left|\\int_0^xu\'\\right|^2\\le x\\|u\'\\|^2$.', justification: 'Cauchy–Schwarz.', uses: ['so-continuidad', 'h-cs'] },
          { claim: 'Integrando en $[0,1]$: $\\|u\\|^2\\le\\frac12\\|u\'\\|^2$.', justification: '$\\int_0^1x\\,dx=\\frac12$.' },
          { claim: 'Óptima: con $u=\\sum b_n\\sin n\\pi x$, $\\|u\\|^2=\\frac12\\sum b_n^2$ y $\\|u\'\\|^2=\\frac12\\sum n^2\\pi^2b_n^2\\ge\\pi^2\\|u\\|^2$.', justification: 'Parseval en senos.', uses: ['fl-parseval'] },
        ], conclusion: 'Así $\\|u\'\\|_2$ es una norma equivalente a la de $H^1$ en $H^1_0$: es la coercividad que necesita Lax–Milgram.' },
      refs: [BZ('cap. 8, desigualdad de Poincaré', 'desigualdad de Poincaré en un intervalo acotado'), STR('§11.1', '301–303', 'la constante óptima es el primer autovalor (principio de mínimo)', 'complementaria')] },
    { id: 'so-laxmilgram', kind: 'teorema', name: 'Teorema de Lax–Milgram', provenance: 'laboratorio', statement: 'Sea $H$ de Hilbert y $a:H\\times H\\to\\mathbb R$ bilineal, **acotada** ($|a(u,v)|\\le M\\|u\\|\\|v\\|$) y **coerciva** ($a(u,u)\\ge\\alpha\\|u\\|^2$, $\\alpha>0$). Para todo $F\\in H\'$ existe un único $u\\in H$ con $a(u,v)=F(v)$ para todo $v$, y $\\|u\\|\\le\\frac1\\alpha\\|F\\|$.', hypotheses: ['$a$ acotada y coerciva'], conclusion: 'existencia, unicidad y estabilidad', uses: ['op-riesz', 'h-proyeccion'],
      proof: { goal: 'Ver que el operador asociado a $a$ es biyectivo.', strategy: 'Riesz convierte la forma en un operador $A$.',
        steps: [
          { claim: 'Para cada $u$, $v\\mapsto a(u,v)$ es continuo: por Riesz, $a(u,v)=\\langle Au,v\\rangle$ con $A$ lineal y $\\|A\\|\\le M$. También $F(v)=\\langle f,v\\rangle$.', justification: 'Riesz.', uses: ['op-riesz'] },
          { claim: '$\\alpha\\|u\\|^2\\le\\langle Au,u\\rangle\\le\\|Au\\|\\|u\\|$: $\\|Au\\|\\ge\\alpha\\|u\\|$. Luego $A$ es inyectiva y su rango es cerrado (si $Au_n\\to y$, $(u_n)$ es de Cauchy).', justification: 'Coercividad.' },
          { claim: 'Si $z\\perp\\operatorname{ran}A$: $0=\\langle Az,z\\rangle\\ge\\alpha\\|z\\|^2$, $z=0$. Rango cerrado y denso: $A$ es sobre.', justification: 'Descomposición ortogonal.', uses: ['h-proyeccion'] },
          { claim: '$u=A^{-1}f$ y $\\|u\\|\\le\\frac1\\alpha\\|f\\|=\\frac1\\alpha\\|F\\|$.', justification: 'Cota de la inversa.' },
        ], conclusion: 'Si $a$ es simétrica, basta Riesz con el producto $a$ (que es equivalente al de $H$).' },
      refs: [BZ('cap. 5', 'teorema de Lax–Milgram')] },
    { id: 'so-variacional', kind: 'teorema', name: 'Solución débil de −(pu′)′ + qu = f; regularidad y lema de Céa', provenance: 'laboratorio', statement: 'Sean $p\\in L^\\infty$ con $p\\ge p_0>0$, $q\\in L^\\infty$ con $q\\ge0$, $f\\in L^2$. Existe una única $u\\in H^1_0$ con $\\int pu\'v\'+quv=\\int fv$ para toda $v\\in H^1_0$. Si $p\\in C^1$ y $q,f$ son continuas, $u\\in C^2$ y es solución clásica. Para cualquier subespacio cerrado $V_h\\subset H^1_0$ y la aproximación de Galerkin $u_h$: $\\|u-u_h\\|_{H^1}\\le\\frac M\\alpha\\inf_{v\\in V_h}\\|u-v\\|_{H^1}$ (Céa).', hypotheses: ['$p\\ge p_0>0$, $q\\ge0$'], conclusion: 'existencia, unicidad, regularidad y cuasi-optimalidad', uses: ['so-laxmilgram', 'so-poincare', 'so-continuidad', 'nu-galerkin'],
      proof: { goal: 'Verificar las hipótesis de Lax–Milgram en $H^1_0$; luego subir regularidad.', strategy: 'Poincaré da la coercividad.',
        steps: [
          { claim: 'Acotación: $|a(u,v)|\\le(\\|p\\|_\\infty+\\|q\\|_\\infty)\\|u\\|_{H^1}\\|v\\|_{H^1}$. Coercividad: $a(u,u)\\ge p_0\\|u\'\\|^2\\ge\\frac{p_0}{3/2}\\|u\\|_{H^1}^2$ por Poincaré ($\\|u\\|^2\\le\\frac12\\|u\'\\|^2$).', justification: 'Hölder y Poincaré.', uses: ['so-poincare'] },
          { claim: '$v\\mapsto\\int fv$ es continuo en $H^1_0$; por Lax–Milgram existe y es única $u$.', justification: 'Lax–Milgram.', uses: ['so-laxmilgram'] },
          { claim: 'Regularidad: tomando $v$ de prueba, $(pu\')\'=qu-f$ débilmente; el lado derecho es continuo, así que $pu\'$ tiene un representante $C^1$ (teorema anterior aplicado a $pu\'$), y si $p\\in C^1$, $u\'=\\frac{pu\'}p\\in C^1$: $u\\in C^2$.', justification: 'H¹ en 1D y división por $p>0$.', uses: ['so-continuidad'] },
          { claim: 'Céa: $a(u-u_h,v)=0$ en $V_h$; para $v\\in V_h$, $\\alpha\\|u-u_h\\|^2\\le a(u-u_h,u-u_h)=a(u-u_h,u-v)\\le M\\|u-u_h\\|\\|u-v\\|$.', justification: 'Ortogonalidad de Galerkin.', uses: ['nu-galerkin'] },
        ], conclusion: 'Con $p$ discontinua, la solución débil existe aunque no haya clásica; el flujo $pu\'$ es continuo (de hecho $H^1$).' },
      refs: [BZ('cap. 8, §8.4', 'formulación variacional de problemas de contorno en una dimensión, regularidad'), STR('§14.3', '397–400', 'cálculo de variaciones y principio de Dirichlet', 'complementaria', 'Strauss lo trata en el marco del cálculo de variaciones, sin espacios de Sobolev.')] },
  ],
  examples: [
    { title: 'Derivada débil de |x − ½|', level: 1, statement: 'Comprobar que $\\operatorname{sgn}(x-\\frac12)$ es la derivada débil de $|x-\\frac12|$.', solution: ['$\\int_0^1|x-\\tfrac12|\\varphi\'=\\int_{1/2}^1(x-\\tfrac12)\\varphi\'-\\int_0^{1/2}(x-\\tfrac12)\\varphi\'$; integrando por partes cada trozo (los términos en $\\frac12$ se anulan) se obtiene $-\\int\\operatorname{sgn}(x-\\tfrac12)\\varphi$.'], why: 'Esquinas sí; saltos no.' },
    { title: 'Poincaré con un polinomio', level: 2, statement: 'Comparar $\\|u\\|$ y $\\|u\'\\|$ para $u=x(1-x)$.', solution: ['$\\|u\\|^2=\\frac1{30}$, $\\|u\'\\|^2=\\frac13$: cociente $\\frac{\\|u\'\\|^2}{\\|u\\|^2}=10\\ge\\pi^2$.'], why: 'Consistente con la constante óptima.' },
    { title: 'Barra con dos materiales', level: 3, statement: 'Resolver débilmente $-(pu\')\'=1$, $u(0)=u(1)=0$, con $p=1$ en $(0,\\frac12)$ y $p=10$ en $(\\frac12,1)$.', solution: ['El flujo $pu\'=C-x$ es continuo. $u(1)=\\int_0^1\\frac{C-x}p=0$ ⇒ $C\\cdot0{,}55=0{,}1625$, $C\\approx0{,}29545$.', '$u\'$ salta de $C-\\frac12$ a $\\frac{C-1/2}{10}$ en $x=\\frac12$.'], why: 'No hay solución $C^2$, pero sí débil.' },
    { title: 'Coercividad', level: 4, statement: 'Para $a(u,v)=\\int u\'v\'$ en $H^1_0(0,1)$, hallar $\\alpha$ con $a(u,u)\\ge\\alpha\\|u\\|_{H^1}^2$.', solution: ['$\\|u\\|_{H^1}^2=\\|u\\|^2+\\|u\'\\|^2\\le(1+\\frac1{\\pi^2})\\|u\'\\|^2$.', '$\\alpha=\\frac{\\pi^2}{\\pi^2+1}\\approx0{,}908$.'], why: 'Poincaré óptimo.' },
    { title: 'Céa en la práctica', level: 5, statement: 'Para la barra del ejemplo 3, explicar por qué el error en energía de elementos finitos lineales es $O(h)$ si la interfaz es un nodo y $O(h^{1/2})$ si no.', solution: ['Si la interfaz es nodo, $u$ es suave en cada elemento: interpolación $O(h)$.', 'Si cae dentro de un elemento, en ese elemento $u\'$ salta $O(1)$ y el error de la mejor aproximación es $O(1)\\cdot h^{1/2}$.'], why: 'Céa traduce aproximación en error.' },
  ],
  counterexamples: [
    { title: 'El escalón no está en H¹', violates: 'derivada débil en L²', statement: '$H(x-\\frac12)$ tiene derivada distribucional $\\delta_{1/2}$, que no es función.', analysis: ['Las funciones de $H^1$ en 1D son continuas: no pueden saltar.'] },
    { title: 'Sin coercividad, sin unicidad', violates: 'coercividad', statement: 'Con condiciones de Neumann, $a(u,v)=\\int u\'v\'$ no es coerciva en $H^1$: las constantes tienen $a(c,c)=0$.', analysis: ['El problema de Neumann tiene solución sólo si $\\int f=0$ y es única salvo constantes.'] },
    { title: 'En 2D, H¹ no está en C', violates: 'dimensión 1', statement: '$u=\\log\\log\\frac{e}{|x|}$ está en $H^1$ del disco unidad y no es acotada.', analysis: ['Por eso no tiene sentido evaluar en un punto; los nodos de elementos finitos 2D se usan sólo como grados de libertad.'] },
    { title: 'Coeficiente que se anula', violates: '$p\\ge p_0>0$', statement: 'Con $p(x)=x$, la forma $\\int xu\'v\'$ no es coerciva en $H^1_0$.', analysis: ['El problema se vuelve singular (como Bessel); hace falta un espacio con peso.'] },
  ],
  experiments: [
    { id: 'sobolev', title: 'Solución débil con coeficiente discontinuo: elementos finitos y paridad de la malla', studies: 'la solución de elementos finitos de $-(pu\')\'=1$ con $p$ igual a $1$ y $10$ en cada mitad, frente a la solución débil exacta; la continuidad del flujo $pu\'$ y el salto de $u\'$; y el orden de convergencia según la interfaz caiga o no en un nodo',
      hypotheses: 'elementos finitos lineales con rigidez exacta $\\frac1{h^2}\\int_ep$; carga exacta; error en la norma de energía $\\left(\\int p(u\'-u_h\')^2\\right)^{1/2}$',
      params: 'el número de subintervalos $N$ (par: interfaz en un nodo; impar: dentro de un elemento)', expected: '$N$ par: valores nodales exactos y error $O(h)$; $N$ impar: error $O(h^{1/2})$',
      conclusion: 'la formulación débil resuelve problemas sin solución clásica, y la calidad de la aproximación depende de dónde está la singularidad',
      cannotConclude: 'el orden se estima con una sucesión finita de mallas; el exponente $\\frac12$ es asintótico.' },
  ],
  exercises: [
    { id: 'so-e1', skill: 'comprension', difficulty: 1, prompt: '¿Por qué se trabaja en $H^1$ y no en $C^2$?',
      check: { type: 'opcion', options: [
        { text: 'Porque H¹ es un espacio de Hilbert donde se aplica Riesz/Lax–Milgram, y admite soluciones sin segunda derivada clásica.', correct: true, feedback: 'Exacto.' },
        { text: 'Porque en H¹ todas las funciones son suaves.', correct: false, feedback: 'Al contrario: son menos regulares.' },
        { text: 'Porque C² no es un espacio vectorial.', correct: false, feedback: 'Sí lo es, pero no es de Hilbert con la norma de energía.' },
        { text: 'Por comodidad numérica.', correct: false, feedback: 'La razón es teórica.' }] },
      hints: ['¿Qué teorema da la existencia?', 'Completitud.'], solution: ['Completitud + producto interior.'] },
    { id: 'so-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca las funciones que están en $H^1(0,1)$.',
      check: { type: 'multiple', options: [
        { text: '|x − ½|', correct: true, feedback: 'Derivada sgn ∈ L².' },
        { text: 'x^{3/4}', correct: true, feedback: 'Derivada (3/4)x^{−1/4} ∈ L².' },
        { text: 'x^{1/4}', correct: false, feedback: 'Derivada x^{−3/4}/4 ∉ L².' },
        { text: 'H(x − ½)', correct: false, feedback: 'Su derivada es δ.' }] },
      hints: ['x^α ∈ H¹ ⇔ 2(α − 1) > −1.', 'Saltos no.'], solution: ['$|x-\\frac12|$ y $x^{3/4}$.'] },
    { id: 'so-e3', skill: 'calculo', difficulty: 2, prompt: 'En el ejemplo de la barra, calcula la constante de flujo $C$.',
      check: { type: 'numero', value: 0.1625 / 0.55, tol: 1e-4, misconceptions: [{ value: 0.5, tol: 1e-4, feedback: 'C = ½ sería el caso p constante.' }] },
      hints: ['∫(C − x)/p = 0.', '∫1/p = 0,55, ∫x/p = 0,1625.'], solution: ['$C=\\frac{0{,}1625}{0{,}55}\\approx0{,}29545$.'] },
    { id: 'so-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de Lax–Milgram.',
      check: { type: 'orden', steps: [
        'Por Riesz, a(u, v) = ⟨Au, v⟩ con A lineal y acotado.',
        'La coercividad da ‖Au‖ ≥ α‖u‖: A es inyectiva con rango cerrado.',
        'Un z ortogonal al rango cumple α‖z‖² ≤ ⟨Az, z⟩ = 0: el rango es denso.',
        'A es biyectiva y u = A⁻¹f con ‖u‖ ≤ ‖f‖/α.'], feedbackWrong: 'Riesz → inyectiva y rango cerrado → densidad → inversa.' },
      hints: ['¿Cómo se convierte una forma en un operador?', 'Rango cerrado + denso.'], solution: ['Ver la prueba del teorema.'] },
    { id: 'so-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Qué caso muestra que la coercividad es necesaria para la unicidad?',
      check: { type: 'opcion', options: [
        { text: '−u″ = f con condiciones de Neumann.', correct: true, feedback: 'Las constantes están en el núcleo.' },
        { text: '−u″ = f con Dirichlet.', correct: false, feedback: 'Es coercivo (Poincaré).' },
        { text: '−u″ + u = f con Neumann.', correct: false, feedback: 'El término u da coercividad.' },
        { text: 'La barra con dos materiales.', correct: false, feedback: 'Es coerciva (p ≥ 1).' }] },
      hints: ['¿Qué funciones tienen u′ = 0?', 'Sin término de orden cero.'], solution: ['Neumann puro.'] },
    { id: 'so-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, con $N$ impar, ¿cuál es el orden de convergencia observado del error en energía (aproximadamente)?',
      check: { type: 'numero', value: 0.5, tol: 0.1, misconceptions: [{ value: 1, tol: 0.1, feedback: 'Orden 1 es con N par (interfaz en un nodo).' }] },
      hints: ['Compara N = 33 y N = 65.', 'La singularidad cae dentro de un elemento.'], solution: ['$\\approx\\frac12$.'] },
    { id: 'so-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que si $u\\in H^1_0(0,1)$ es solución débil de $-u\'\'=f$ con $f$ continua, entonces $u\\in C^2$ y $-u\'\'=f$ en el sentido clásico. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Tomé v de prueba: ∫u′v′ = ∫fv ⇒ (u′)′ = −f débilmente.', 'F = −∫f es C¹ y tiene la misma derivada débil que u′.', 'Por du Bois-Reymond, u′ = F + c c.t.p.', 'El representante continuo de u es una primitiva de F + c: u ∈ C².'] },
      hints: ['Usa el teorema de continuidad en 1D dos veces.', 'Derivada débil nula ⇒ constante.'], solution: ['$u\'=-\\int_0^xf+c$ c.t.p.; su primitiva es $C^2$ y coincide con $u$.'] },
    { id: 'so-e8', skill: 'integrador', difficulty: 5, prompt: 'Recorre la cadena lógica que justifica los elementos finitos para $-(pu\')\'=f$: distribuciones → H¹ → Poincaré → Lax–Milgram → Galerkin → Céa → interpolación. Explica qué aporta cada eslabón y dónde falla si $p$ se anula. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Distribuciones: la derivada débil da sentido a u′ sin regularidad.', 'H¹: espacio de Hilbert.', 'Poincaré: coercividad en H¹₀.', 'Lax–Milgram: existencia y unicidad.', 'Galerkin + Céa: error ≤ (M/α)·mejor aproximación.', 'Interpolación: O(h) si u es regular a trozos.', 'Si p se anula, α → 0 y Céa no da nada.'] },
      hints: ['Cada teorema es una hipótesis del siguiente.', '¿Qué constante depende de p₀?'], solution: ['Ver los teoremas de la unidad y de la unidad numérica.'] },
  ],
  connections: [
    '**Distribuciones:** la derivada débil es la derivada distribucional restringida a funciones.',
    '**Riesz:** Lax–Milgram es su generalización no simétrica.',
    '**Elementos finitos:** Céa explica la convergencia y por qué la malla debe respetar las interfaces.',
    '**Espectral:** el operador de Green como inverso de la forma $a$ en $H^1_0$ es compacto en $L^2$ (inclusión de Rellich), lo que da otra prueba de la completitud de Sturm–Liouville.',
  ],
  refs: [
    BZ('caps. 5 y 8', 'Lax–Milgram; espacios de Sobolev en una dimensión y formulación variacional'),
    STR('§12.1 y §14.3', '333–338, 397–400', 'distribuciones; cálculo de variaciones', 'complementaria'),
  ],
};
