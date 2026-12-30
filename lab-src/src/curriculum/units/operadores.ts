import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';
import { EXTERNAL } from '../books';

const LIM = 'La biblioteca no contiene un texto de análisis funcional: referencia externa citada por sección, sin comprobar contra el texto; las pruebas son del laboratorio.';

const KF = (donde: Lugar, covers: string, role: Ref['role'] = 'principal'): Ref => ({ book: 'externa', citation: EXTERNAL.kreyszigFA, ...lugar(donde), covers, verified: 'externa', role, difference: LIM });
const BZ = (donde: Lugar, covers: string): Ref => ({ book: 'externa', citation: EXTERNAL.brezis, ...lugar(donde), covers, verified: 'externa', role: 'complementaria' });

export const OPERADORES: Unit = {
  id: 'operadores', concept: 'operadores', block: 'VII', title: 'Operadores acotados, dualidad y representación de Riesz',
  motivation: [
    'Casi todo lo que hicimos con transformadas son **operadores lineales**: la transformada de Fourier, la convolución con un núcleo, la resolvente $(sI-A)^{-1}$, el operador integral de Picard. La pregunta común es cuándo se pueden **invertir** y con qué estabilidad.',
    'La herramienta más simple es la **serie de Neumann**: si $\\|T\\|<1$, entonces $(I-T)^{-1}=\\sum T^k$. Explica por qué la ecuación integral de Volterra siempre tiene solución, y también por qué la cota $\\|T\\|<1$ es sólo suficiente.',
    'El **espacio dual** formaliza «medir con funcionales». En un espacio de Hilbert, el **teorema de representación de Riesz** dice que todo funcional continuo es un producto interior: es la base del adjunto, de la formulación débil de las EDP y de los elementos finitos.',
  ],
  prereqs: [
    { id: 'normados', why: 'Norma de operador, continuidad ⇔ acotación, completitud por series.' },
    { id: 'hilbert', why: 'Proyección sobre subespacios cerrados, Cauchy–Schwarz.' },
    { id: 'lp', why: 'Hölder (dual de ℓᵖ) y ejemplos de operadores integrales.' },
  ],
  goals: {
    concepts: ['espacio B(X, Y)', 'espacio dual', 'operador adjunto', 'serie de Neumann', 'operador integral', 'radio espectral'],
    results: ['B(X, Y) es Banach si Y lo es', 'serie de Neumann', 'dual de ℓᵖ', 'representación de Riesz', 'existencia y norma del adjunto'],
    proofs: ['completitud por límite puntual', 'serie geométrica en B(X)', 'funcional test |b_k|^{q−1}', 'proyección sobre el núcleo'],
    enables: ['teoremas fundamentales (Banach–Steinhaus)', 'teorema espectral', 'formulación variacional y elementos finitos'],
  },
  notation: ['$B(X,Y)$: operadores lineales acotados con $\\|T\\|=\\sup_{\\|x\\|\\le1}\\|Tx\\|$; $X\'=B(X,\\mathbb K)$; $T^*$ adjunto; $\\frac1p+\\frac1q=1$.'],
  definitions: [
    { id: 'op-dual', name: 'Espacio dual; adjunto en un espacio de Hilbert', statement: 'El **dual** de un normado $X$ es $X\'=B(X,\\mathbb K)$ con la norma de operador. Si $H_1,H_2$ son de Hilbert y $T\\in B(H_1,H_2)$, su **adjunto** es el operador $T^*\\in B(H_2,H_1)$ con $\\langle Tx,y\\rangle=\\langle x,T^*y\\rangle$ para todo $x,y$. $T$ es **autoadjunto** si $T=T^*$.', interpretation: ['En $\\mathbb C^n$ con el producto usual, $T^*$ es la traspuesta conjugada.', 'Para un operador integral $Kf(s)=\\int k(s,t)f(t)\\dd t$ en $L^2$, $K^*$ tiene núcleo $\\overline{k(t,s)}$.'], refs: [KF('§2.10 y §3.9', 'espacio dual y adjunto en Hilbert')] },
  ],
  theorems: [
    { id: 'op-banach', kind: 'teorema', name: 'B(X, Y) es de Banach si Y lo es', provenance: 'laboratorio', statement: 'Si $Y$ es de Banach, $B(X,Y)$ con la norma de operador es de Banach. En particular, el dual $X\'$ de cualquier normado es de Banach.', hypotheses: ['$Y$ completo'], conclusion: '$B(X,Y)$ completo', uses: ['nor-operador', 'nor-norma'],
      proof: { goal: 'Una sucesión de Cauchy de operadores converge en norma.', strategy: 'Definir el límite punto a punto y controlar uniformemente en la bola unidad.',
        steps: [
          { claim: 'Si $(T_n)$ es de Cauchy, para cada $x$, $\\|T_nx-T_mx\\|\\le\\|T_n-T_m\\|\\|x\\|$: $(T_nx)$ es de Cauchy en $Y$ y converge; sea $Tx=\\lim T_nx$.', justification: 'Completitud de $Y$.' },
          { claim: '$T$ es lineal (límite de lineales).', justification: 'Linealidad del límite.' },
          { claim: 'Dado $\\varepsilon$, existe $N$ con $\\|T_nx-T_mx\\|\\le\\varepsilon\\|x\\|$ para $n,m\\ge N$; haciendo $m\\to\\infty$, $\\|T_nx-Tx\\|\\le\\varepsilon\\|x\\|$.', justification: 'Continuidad de la norma.' },
          { claim: 'Luego $T_n-T$ es acotado (y así $T$ también) y $\\|T_n-T\\|\\le\\varepsilon$ para $n\\ge N$.', justification: 'Definición de la norma de operador.', uses: ['nor-operador'] },
        ], conclusion: 'No hace falta que $X$ sea completo; sólo $Y$.' },
      refs: [KF('§2.10', 'completitud de B(X, Y)')] },
    { id: 'op-neumann', kind: 'teorema', name: 'Serie de Neumann', provenance: 'laboratorio', statement: 'Sea $X$ de Banach y $T\\in B(X)$ con $\\|T\\|<1$. Entonces $I-T$ es invertible, $(I-T)^{-1}=\\sum_{k\\ge0}T^k$ y $\\|(I-T)^{-1}\\|\\le\\frac1{1-\\|T\\|}$. Más en general, basta que $\\sum\\|T^k\\|<\\infty$ (por ejemplo, si $\\|T^k\\|^{1/k}\\to r<1$).', hypotheses: ['$X$ de Banach', '$\\sum\\|T^k\\|<\\infty$'], conclusion: '$(I-T)^{-1}=\\sum T^k$', uses: ['op-banach', 'nor-series', 'se-geometrica'],
      proof: { goal: 'La serie geométrica de operadores converge y su suma es el inverso.', strategy: 'Suma telescópica.',
        steps: [
          { claim: '$\\|T^k\\|\\le\\|T\\|^k$ y $\\sum\\|T\\|^k=\\frac1{1-\\|T\\|}$: la serie converge absolutamente en $B(X)$, que es de Banach.', justification: 'Criterio de series en Banach.', uses: ['op-banach', 'nor-series', 'se-geometrica'] },
          { claim: 'Con $S_N=\\sum_{k\\le N}T^k$: $(I-T)S_N=S_N(I-T)=I-T^{N+1}\\to I$ en norma.', justification: 'Telescópica.' },
          { claim: 'Pasando al límite (la composición es continua en norma): $(I-T)S=S(I-T)=I$.', justification: '$\\|AB\\|\\le\\|A\\|\\|B\\|$.' },
        ], conclusion: 'El operador de Volterra cumple $\\|(\\lambda V)^k\\|\\le\\frac{|\\lambda|^k}{k!}$, así que $I-\\lambda V$ es invertible para todo $\\lambda$, aunque $\\|V\\|$ sea grande.' },
      refs: [KF('§7.3', 'serie de Neumann e inverso de I − T'), BZ('cap. 6', 'espectro y serie de Neumann')] },
    { id: 'op-dual-lp', kind: 'teorema', name: 'Dual de ℓᵖ', provenance: 'laboratorio', statement: 'Para $1\\le p<\\infty$, la aplicación $b\\mapsto\\varphi_b$, $\\varphi_b(x)=\\sum b_kx_k$, es un isomorfismo isométrico de $\\ell^q$ sobre $(\\ell^p)\'$.', hypotheses: ['$1\\le p<\\infty$'], conclusion: '$(\\ell^p)\'\\cong\\ell^q$', uses: ['lp-holder', 'op-dual'],
      proof: { goal: 'Ver $\\|\\varphi_b\\|=\\|b\\|_q$ y que todo funcional es de esa forma.', strategy: 'Hölder en una dirección; un vector de prueba en la otra.',
        steps: [
          { claim: '$|\\varphi_b(x)|\\le\\|b\\|_q\\|x\\|_p$ por Hölder: $\\|\\varphi_b\\|\\le\\|b\\|_q$.', justification: 'Hölder (versión de sucesiones).', uses: ['lp-holder'] },
          { claim: 'Dado $\\varphi\\in(\\ell^p)\'$, sea $b_k=\\varphi(e_k)$. Para $p>1$ y $x^{(N)}_k=|b_k|^{q-1}\\overline{\\operatorname{sgn}b_k}$ ($k\\le N$), se tiene $\\varphi(x^{(N)})=\\sum_{k\\le N}|b_k|^q$ y $\\|x^{(N)}\\|_p=\\left(\\sum_{k\\le N}|b_k|^q\\right)^{1/p}$.', justification: '$(q-1)p=q$.', hintTech: 'Divide $\\varphi(x^{(N)})\\le\\|\\varphi\\|\\|x^{(N)}\\|_p$.' },
          { claim: 'Así $\\left(\\sum_{k\\le N}|b_k|^q\\right)^{1/q}\\le\\|\\varphi\\|$ para todo $N$: $b\\in\\ell^q$ con $\\|b\\|_q\\le\\|\\varphi\\|$. (Para $p=1$: $|b_k|\\le\\|\\varphi\\|$.)', justification: '$1-\\frac1p=\\frac1q$.' },
          { claim: '$\\varphi$ y $\\varphi_b$ coinciden en las sucesiones finitas, que son densas en $\\ell^p$ si $p<\\infty$; por continuidad, $\\varphi=\\varphi_b$.', justification: 'Densidad y continuidad.' },
        ], conclusion: 'Para $p=\\infty$ falla: $(\\ell^\\infty)\'$ es estrictamente mayor que $\\ell^1$ (hace falta Hahn–Banach para verlo).' },
      refs: [KF('§2.10', 'dual de ℓᵖ'), BZ('cap. 4', 'dual de Lᵖ')] },
    { id: 'op-riesz', kind: 'teorema', name: 'Teorema de representación de Riesz', provenance: 'laboratorio', statement: 'Si $H$ es de Hilbert y $\\varphi\\in H\'$, existe un único $z\\in H$ con $\\varphi(x)=\\langle x,z\\rangle$ para todo $x$, y $\\|\\varphi\\|=\\|z\\|$.', hypotheses: ['$H$ completo'], conclusion: '$H\'\\cong H$ (antilinealmente)', uses: ['h-proyeccion', 'h-cs'],
      proof: { goal: 'Construir $z$ con la proyección sobre el núcleo.', strategy: 'El núcleo de $\\varphi$ tiene codimensión 1; su complemento ortogonal es una recta.',
        steps: [
          { claim: 'Si $\\varphi=0$, $z=0$. Si no, $N=\\ker\\varphi$ es un subespacio cerrado propio, y $N^\\perp\\ne\\{0\\}$: hay $w\\in N^\\perp$ con $\\varphi(w)=1$.', justification: 'Descomposición $H=N\\oplus N^\\perp$ por la proyección.', uses: ['h-proyeccion'] },
          { claim: 'Para todo $x$: $x-\\varphi(x)w\\in N$, luego $\\langle x-\\varphi(x)w,w\\rangle=0$, es decir, $\\varphi(x)=\\frac{\\langle x,w\\rangle}{\\|w\\|^2}$.', justification: 'Ortogonalidad.' },
          { claim: '$z=w/\\|w\\|^2$ sirve. Unicidad: si $\\langle x,z-z\'\\rangle=0$ para todo $x$, con $x=z-z\'$ sale $z=z\'$.', justification: 'Definitud del producto interior.' },
          { claim: '$|\\varphi(x)|\\le\\|x\\|\\|z\\|$ (Cauchy–Schwarz) y $\\varphi(z)=\\|z\\|^2$: $\\|\\varphi\\|=\\|z\\|$.', justification: 'Cauchy–Schwarz.', uses: ['h-cs'] },
        ], conclusion: 'La completitud es esencial: sin ella, $N^\\perp$ puede ser $\\{0\\}$.' },
      refs: [KF('§3.8', 'representación de Riesz'), BZ('cap. 5', 'representación de Riesz–Fréchet')] },
    { id: 'op-adjunto', kind: 'teorema', name: 'Existencia y norma del adjunto', provenance: 'laboratorio', statement: 'Todo $T\\in B(H_1,H_2)$ tiene un único adjunto $T^*$, que es lineal, acotado, con $\\|T^*\\|=\\|T\\|$, $T^{**}=T$ y $\\|T^*T\\|=\\|T\\|^2$.', hypotheses: ['$H_1,H_2$ de Hilbert'], conclusion: '$\\|T^*\\|=\\|T\\|$', uses: ['op-riesz', 'h-cs'],
      proof: { goal: 'Aplicar Riesz al funcional $x\\mapsto\\langle Tx,y\\rangle$.', strategy: 'Para cada $y$ fijo es continuo.',
        steps: [
          { claim: 'Para $y$ fijo, $x\\mapsto\\langle Tx,y\\rangle$ es lineal con norma $\\le\\|T\\|\\|y\\|$; por Riesz hay un único $T^*y$ con $\\langle Tx,y\\rangle=\\langle x,T^*y\\rangle$ y $\\|T^*y\\|\\le\\|T\\|\\|y\\|$.', justification: 'Riesz.', uses: ['op-riesz'] },
          { claim: '$T^*$ es lineal (unicidad) y $\\|T^*\\|\\le\\|T\\|$. Como $T^{**}=T$, también $\\|T\\|\\le\\|T^*\\|$.', justification: 'Simetría.' },
          { claim: '$\\|Tx\\|^2=\\langle T^*Tx,x\\rangle\\le\\|T^*T\\|\\|x\\|^2$, luego $\\|T\\|^2\\le\\|T^*T\\|\\le\\|T^*\\|\\|T\\|=\\|T\\|^2$.', justification: 'Cauchy–Schwarz.', uses: ['h-cs'] },
        ], conclusion: 'La identidad $\\|T^*T\\|=\\|T\\|^2$ permite calcular normas por autovalores: $\\|T\\|=\\sqrt{\\lambda_{\\max}(T^*T)}$ en dimensión finita.' },
      refs: [KF('§3.9', 'operador adjunto en Hilbert y sus propiedades')] },
  ],
  examples: [
    { title: 'Norma de un operador integral de rango uno', level: 1, statement: 'Calcular la norma de $Kf(s)=\\int_0^1stf(t)\\dd t$ en $L^2[0,1]$.', solution: ['$Kf=\\langle f,u\\rangle u$ con $u(s)=s$.', '$\\|K\\|=\\|u\\|^2=\\int_0^1s^2\\dd s=\\frac13$.'], why: 'Rango uno: la norma es la de la proyección escalada.' },
    { title: 'Operador de Volterra', level: 2, statement: 'Para $Vf(s)=\\int_0^sf$ en $C[0,1]$, calcular $\\|V^k\\|$.', solution: ['$V^kf(s)=\\int_0^s\\frac{(s-t)^{k-1}}{(k-1)!}f(t)\\dd t$ (inducción).', '$\\|V^k\\|=\\frac1{k!}$ (tomando $f=1$). Así $\\|V^k\\|^{1/k}\\to0$: radio espectral $0$.'], why: 'La serie de Neumann converge para todo $\\lambda$.' },
    { title: 'Neumann con $\\|T\\|\\ge1$', level: 3, statement: 'Resolver $f-\\lambda Kf=1$ para el núcleo $st$ y cualquier $\\lambda\\ne3$.', solution: ['$f=1+\\lambda cs$ con $c=\\langle f,u\\rangle$; integrando contra $s$: $c=\\frac12+\\frac\\lambda3c$, $c=\\frac{1/2}{1-\\lambda/3}$.', 'La serie de Neumann converge sólo si $|\\lambda|<3$, pero la ecuación es resoluble para todo $\\lambda\\ne3$.'], why: 'Neumann es suficiente, no necesario.' },
    { title: 'Adjunto de la convolución', level: 4, statement: 'Hallar el adjunto de $Cf=g*f$ en $L^2(\\mathbb R)$ con $g\\in L^1$.', solution: ['$\\langle g*f,h\\rangle=\\iint g(x-y)f(y)\\overline{h(x)}\\dd y\\dd x=\\langle f,\\tilde g*h\\rangle$ con $\\tilde g(x)=\\overline{g(-x)}$ (Fubini).', 'En frecuencia: multiplicar por $\\hat g$ tiene adjunto multiplicar por $\\overline{\\hat g}$.'], why: 'Autoadjunto ⇔ $\\hat g$ real ⇔ $g$ hermítica.' },
    { title: 'Riesz y el problema de Dirichlet', level: 5, statement: 'Explicar cómo Riesz da la existencia de solución débil de $-u\'\'=f$, $u(0)=u(1)=0$.', solution: ['En $H=H^1_0$ con $\\langle u,v\\rangle=\\int u\'v\'$, el funcional $v\\mapsto\\int fv$ es continuo (Poincaré).', 'Riesz da un único $u$ con $\\int u\'v\'=\\int fv$ para todo $v$: es la solución débil. Se desarrolla en la unidad de Sobolev.'], why: 'Es la base de los elementos finitos.' },
  ],
  counterexamples: [
    { title: 'Sin completitud, Riesz falla', violates: 'completitud de H', statement: 'En el subespacio $c_{00}\\subset\\ell^2$ de sucesiones finitas, $\\varphi(x)=\\sum\\frac{x_k}k$ es continuo, pero el único candidato $z=(1/k)$ no está en $c_{00}$.', analysis: ['La proyección necesita completitud.'] },
    { title: 'Dual de ℓ^∞ no es ℓ¹', violates: '$p<\\infty$', statement: 'El funcional «límite» en el subespacio de sucesiones convergentes se extiende (Hahn–Banach) a $\\ell^\\infty$, pero no es de la forma $\\sum b_kx_k$ con $b\\in\\ell^1$.', analysis: ['Las sucesiones finitas no son densas en $\\ell^\\infty$.'] },
    { title: '‖T‖ < 1 no es necesario', violates: 'recíproco de Neumann', statement: 'El Volterra con $\\lambda=10$ tiene $\\|\\lambda V\\|=10$, y aun así $I-\\lambda V$ es invertible.', analysis: ['Lo que importa es el radio espectral $\\lim\\|T^k\\|^{1/k}$.'] },
    { title: 'Operador lineal no acotado', violates: 'acotación', statement: '$D:f\\mapsto f\'$ en $C^1[0,1]\\subset C[0,1]$ con la norma uniforme: $\\|D\\sin(nx)\\|=n$.', analysis: ['Por eso las EDO se resuelven invirtiendo operadores integrales, que sí son acotados.'] },
  ],
  experiments: [
    { id: 'neumann', title: 'Serie de Neumann para ecuaciones integrales', studies: 'las sumas parciales de la serie de Neumann para $f-\\lambda Kf=1$ con el núcleo de Fredholm $st$ y con el núcleo de Volterra $\\mathbf 1_{t<s}$, frente a las soluciones exactas',
      hypotheses: 'discretización de $[0,1]$ con 201 nodos y regla del trapecio; las soluciones exactas son $1+\\lambda cs$ y $e^{\\lambda s}$',
      params: 'el núcleo, $\\lambda$ y el número de términos', expected: 'Fredholm: convergencia geométrica con razón $|\\lambda|/3$ si $|\\lambda|<3$ y divergencia si no; Volterra: convergencia superexponencial ($\\lambda^k/k!$) para todo $\\lambda$',
      conclusion: 'la convergencia la decide el radio espectral, no la norma',
      cannotConclude: 'el error de discretización (orden $\\lambda^2h^2$) limita la precisión final: $\\sim10^{-6}$ con $\\lambda=1$, pero un error relativo $\\sim10^{-3}$ con el Volterra y $\\lambda=10$.' },
  ],
  exercises: [
    { id: 'op-e1', skill: 'comprension', difficulty: 1, prompt: '¿Qué afirma el teorema de representación de Riesz?',
      check: { type: 'opcion', options: [
        { text: 'Todo funcional lineal continuo en un Hilbert es x ↦ ⟨x, z⟩ para un único z.', correct: true, feedback: 'Exacto, y además ‖φ‖ = ‖z‖.' },
        { text: 'Todo operador acotado es autoadjunto.', correct: false, feedback: 'Falso.' },
        { text: 'Todo funcional lineal es continuo.', correct: false, feedback: 'Sólo en dimensión finita.' },
        { text: 'El dual de ℓ^∞ es ℓ¹.', correct: false, feedback: 'Falso.' }] },
      hints: ['Funcionales y productos interiores.', 'Hace falta completitud.'], solution: ['$\\varphi(x)=\\langle x,z\\rangle$.'] },
    { id: 'op-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca los operadores autoadjuntos en $L^2[0,1]$.',
      check: { type: 'multiple', options: [
        { text: 'Kf(s) = ∫ st f(t) dt', correct: true, feedback: 'Núcleo simétrico real.' },
        { text: 'Vf(s) = ∫₀ˢ f', correct: false, feedback: 'Su adjunto es ∫ₛ¹ f.' },
        { text: 'Multiplicar por una función real acotada', correct: true, feedback: 'Sí.' },
        { text: 'Multiplicar por i', correct: false, feedback: 'Es antiautoadjunto.' }] },
      hints: ['Núcleo k(s, t) = k(t, s) real.', 'Calcula ⟨Tf, g⟩.'], solution: ['El núcleo $st$ y la multiplicación por función real.'] },
    { id: 'op-e3', skill: 'calculo', difficulty: 2, prompt: 'Calcula $\\|K\\|$ en $L^2[0,1]$ para $Kf(s)=\\int_0^1stf(t)\\dd t$.',
      check: { type: 'numero', value: 1 / 3, tol: 1e-4, misconceptions: [{ value: 0.5, tol: 1e-6, feedback: '1/2 sería ‖u‖₁; la norma es ‖u‖₂² = 1/3.' }, { value: 1 / Math.sqrt(3), tol: 1e-6, feedback: 'Eso es ‖u‖₂; el operador es ⟨f, u⟩u, de norma ‖u‖².' }] },
      hints: ['K f = ⟨f, u⟩u con u(s) = s.', '∫₀¹ s² ds.'], solution: ['$\\frac13$.'] },
    { id: 'op-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de Riesz.',
      check: { type: 'orden', steps: [
        'Si φ ≠ 0, N = ker φ es cerrado propio y existe w ∈ N^⊥ con φ(w) = 1.',
        'Para todo x, x − φ(x)w ∈ N, así que es ortogonal a w.',
        'De ahí φ(x) = ⟨x, w⟩/‖w‖² y z = w/‖w‖².',
        'Cauchy–Schwarz y φ(z) = ‖z‖² dan ‖φ‖ = ‖z‖.'], feedbackWrong: 'Núcleo → ortogonalidad → fórmula → norma.' },
      hints: ['La proyección da N^⊥ ≠ {0}.', '¿Qué vector de N construyes a partir de x?'], solution: ['Ver la prueba del teorema.'] },
    { id: 'op-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Qué ejemplo muestra que $\\|T\\|<1$ no es necesario para invertir $I-T$?',
      check: { type: 'opcion', options: [
        { text: 'El Volterra λV con λ = 10.', correct: true, feedback: 'Radio espectral 0.' },
        { text: 'El núcleo st con λ = 4.', correct: false, feedback: 'Es invertible, pero la serie de Neumann diverge; no muestra que la serie converja.' },
        { text: 'T = 2I.', correct: false, feedback: 'I − 2I = −I es invertible, pero la serie no converge; Neumann no se aplica.' },
        { text: 'T = 0.', correct: false, feedback: '‖T‖ = 0 < 1.' }] },
      hints: ['Busca una serie que converja aunque ‖T‖ ≥ 1.', '‖Vᵏ‖ = 1/k!.'], solution: ['El Volterra: $\\sum\\|\\lambda^kV^k\\|=e^{|\\lambda|}$.'] },
    { id: 'op-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, con el núcleo $st$ y $\\lambda=2$, ¿cuánto vale la solución exacta en $s=1$?',
      check: { type: 'numero', value: 1 + 2 * (0.5 / (1 - 2 / 3)), tol: 1e-6, misconceptions: [{ value: 2, tol: 1e-6, feedback: 'Olvidaste dividir por 1 − λ/3.' }] },
      hints: ['f = 1 + λcs, c = (1/2)/(1 − λ/3).', 'c = 1,5.'], solution: ['$f(1)=1+2\\cdot1{,}5=4$.'] },
    { id: 'op-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que $\\|V^k\\|=\\frac1{k!}$ para el Volterra en $C[0,1]$ con la norma uniforme. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Probé por inducción la fórmula del núcleo (s − t)^{k−1}/(k − 1)!.', 'Acoté |Vᵏf(s)| ≤ ‖f‖ sᵏ/k!.', 'Usé f = 1 para alcanzar la cota.'] },
      hints: ['Fubini en el paso inductivo.', '∫₀ˢ (s − t)^{k−1}/(k − 1)! dt = sᵏ/k!.'], solution: ['$V^{k+1}f(s)=\\int_0^s\\int_0^r\\frac{(r-t)^{k-1}}{(k-1)!}f(t)\\dd t\\dd r=\\int_0^s\\frac{(s-t)^k}{k!}f(t)\\dd t$. Con $f=1$, $V^k1=\\frac{s^k}{k!}$, de norma $\\frac1{k!}$.'] },
    { id: 'op-e8', skill: 'integrador', difficulty: 5, prompt: 'Relaciona Picard–Lindelöf para $y\'=a(t)y+b(t)$ en $[0,h]$, con $y(0)=y_0$, con la serie de Neumann: escribe la ecuación como $(I-T)y=g$ con $T$ de tipo Volterra, acota $\\|T^k\\|$ y deduce la convergencia de las iteraciones sin usar la norma de Bielecki. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Ty(t) = ∫₀ᵗ a(s)y(s)ds, g = y₀ + ∫₀ᵗ b.', '‖Tᵏ‖ ≤ (‖a‖_∞ h)ᵏ/k! en C[0, h].', 'Neumann converge y las iteraciones de Picard son sus sumas parciales.'] },
      hints: ['Es un Volterra con peso a(s).', 'Misma inducción que en el ejercicio anterior.'], solution: ['$y_{k}=\\sum_{j\\le k}T^jg$: las iteraciones de Picard son exactamente las sumas parciales de Neumann, y $\\|T^k\\|\\le\\frac{(\\|a\\|_\\infty h)^k}{k!}$ en $C[0,h]$ con la norma del supremo, de modo que $\\sum\\|T^k\\|\\le e^{\\|a\\|_\\infty h}<\\infty$ para todo $h$.'] },
  ],
  connections: [
    '**EDO:** las iteraciones de Picard para ecuaciones lineales son sumas parciales de Neumann.',
    '**Laplace y EDO:** la resolvente $(sI-A)^{-1}=\\sum A^k/s^{k+1}$ para $|s|>\\|A\\|$ es una serie de Neumann.',
    '**Plancherel:** la transformada de Fourier es un operador unitario: $\\mathcal F^*=\\mathcal F^{-1}$.',
    '**Sobolev y elementos finitos:** Riesz (y su generalización, Lax–Milgram) da la existencia de soluciones débiles.',
  ],
  refs: [
    KF('caps. 2–3 y §7.3', 'operadores acotados, dual, Hilbert, Riesz, adjunto, serie de Neumann'),
    BZ('caps. 4–6', 'dual de Lᵖ, Hilbert, espectro'),
  ],
};
