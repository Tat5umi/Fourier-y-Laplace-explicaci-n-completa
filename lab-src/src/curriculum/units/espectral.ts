import type { Unit, Ref } from '../types';
import { EXTERNAL } from '../books';

const LIM = 'Referencia externa citada por capítulo, sin comprobar contra el texto; las pruebas son del laboratorio.';
const KF = (where: string, covers: string): Ref => ({ book: 'externa', citation: EXTERNAL.kreyszigFA, where, covers, verified: 'externa', role: 'complementaria', difference: LIM });
const STR = (where: string, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'strauss', where, page, covers, verified: 'texto', role, difference });
const DIF = 'Strauss supone que los mínimos del cociente de Rayleigh existen (y, para la completitud, que λₙ → ∞); aquí la existencia se obtiene de la compacidad del operador de Green, que es el inverso de −Δ.';

export const ESPECTRAL: Unit = {
  id: 'espectral', concept: 'espectral', block: 'VII', title: 'Operadores compactos autoadjuntos y teorema espectral',
  motivation: [
    'Las series de Fourier, las de Bessel, las de Legendre y las de cualquier problema de Sturm–Liouville son casos de un único teorema: un operador **compacto y autoadjunto** en un Hilbert se diagonaliza en una base ortonormal de autovectores, con autovalores reales que tienden a $0$.',
    'El operador diferencial $-\\frac{d^2}{dx^2}$ no es acotado, pero su **inverso**, el operador integral con la función de Green $G(x,y)=\\min(x,y)(1-\\max(x,y))$, sí es compacto y autoadjunto. Sus autovectores son $\\sqrt2\\sin n\\pi x$ y sus autovalores $\\frac1{n^2\\pi^2}$: la completitud de la base de senos sale del teorema espectral sin calcular nada.',
    'Strauss (cap. 11) obtiene los autovalores como mínimos del cociente de Rayleigh, pero supone que los mínimos existen. Aquí la compacidad da esa existencia.',
  ],
  prereqs: [
    { id: 'operadores', why: 'Adjunto, norma de operador, Riesz.' },
    { id: 'compacidad', why: 'Compacidad secuencial.' },
    { id: 'fourier_l2', why: 'Base de Fourier, Parseval y Hilbert–Schmidt.' },
    { id: 'fubini', why: 'Acotación de operadores integrales.' },
  ],
  goals: {
    concepts: ['operador compacto', 'operador de Hilbert–Schmidt', 'cociente de Rayleigh', 'autovalores y autovectores', 'alternativa de Fredholm'],
    results: ['límites de operadores de rango finito son compactos', 'Hilbert–Schmidt ⇒ compacto', '‖T‖ = sup |⟨Tx, x⟩| y es autovalor', 'teorema espectral', 'principio de máximo de Rayleigh', 'alternativa de Fredholm'],
    proofs: ['argumento diagonal', 'sucesión maximizante + compacidad', 'inducción sobre complementos ortogonales'],
    enables: ['Sturm–Liouville', 'separación de variables', 'elementos finitos (Rayleigh–Ritz)'],
  },
  notation: ['$H$ Hilbert separable; $K(H)$ operadores compactos; $R_T(x)=\\frac{\\langle Tx,x\\rangle}{\\|x\\|^2}$ cociente de Rayleigh; $\\|k\\|_{L^2}$ norma de Hilbert–Schmidt.'],
  definitions: [
    { id: 'es-compacto', name: 'Operador compacto; operador de Hilbert–Schmidt', statement: '$T\\in B(X,Y)$ es **compacto** si toda sucesión acotada $(x_n)$ tiene una subsucesión con $(Tx_{n_k})$ convergente. Un operador integral $Kf(x)=\\int k(x,y)f(y)dy$ en $L^2(D)$ con $k\\in L^2(D\\times D)$ es **de Hilbert–Schmidt**; su norma de Hilbert–Schmidt es $\\|k\\|_{L^2}$.', interpretation: ['En dimensión infinita la identidad no es compacta: $(e_n)$ no tiene subsucesión convergente.', 'Compacto = «casi de dimensión finita».'], refs: [KF('cap. 8', 'operadores compactos')] },
  ],
  theorems: [
    { id: 'es-hs', kind: 'teorema', name: 'Hilbert–Schmidt ⇒ compacto', provenance: 'laboratorio', statement: 'Todo límite en norma de operadores de rango finito es compacto. Si $k\\in L^2(D\\times D)$, el operador integral $K$ es límite en norma de operadores de rango finito, con $\\|K\\|\\le\\|k\\|_{L^2}$; por tanto es compacto.', hypotheses: ['$k\\in L^2(D\\times D)$'], conclusion: '$K$ compacto', uses: ['h-cs', 'h-completitud', 'fub-fubini', 'k-secuencial'],
      proof: { goal: 'Aproximar $K$ por rango finito y pasar la compacidad al límite.', strategy: 'Desarrollar $k$ en la base producto $e_i(x)\\overline{e_j(y)}$.',
        steps: [
          { claim: '$\\|Kf\\|^2=\\int|\\int k(x,y)f(y)dy|^2dx\\le\\int\\int|k|^2dy\\,\\|f\\|^2dx=\\|k\\|_{L^2}^2\\|f\\|^2$.', justification: 'Cauchy–Schwarz en $y$ y Fubini.', uses: ['h-cs', 'fub-fubini'] },
          { claim: 'Si $(e_i)$ es base ortonormal de $L^2(D)$, $\\{e_i(x)\\overline{e_j(y)}\\}$ lo es de $L^2(D\\times D)$; truncando el desarrollo de $k$ se obtienen $k_N$ de rango finito con $\\|k-k_N\\|_{L^2}\\to0$, luego $\\|K-K_N\\|\\to0$.', justification: 'Completitud de la base producto.', uses: ['h-completitud'] },
          { claim: 'Si $T_N\\to T$ en norma con $T_N$ de rango finito y $(x_n)$ acotada: por un argumento diagonal se extrae una subsucesión con $(T_Nx_{n_k})_k$ convergente para todo $N$.', justification: 'Rango finito: Bolzano–Weierstrass en dimensión finita.', uses: ['k-secuencial'] },
          { claim: '$\\|Tx_{n_k}-Tx_{n_l}\\|\\le2\\|T-T_N\\|\\sup\\|x_n\\|+\\|T_Nx_{n_k}-T_Nx_{n_l}\\|$: la subsucesión es de Cauchy y converge.', justification: 'Desigualdad triangular de $\\varepsilon/3$.' },
        ], conclusion: 'El operador de Green de $-u\'\'$ en $[0,1]$ tiene núcleo continuo, luego es de Hilbert–Schmidt y compacto.' },
      refs: [KF('§8.1–8.3', 'operadores compactos y límites de rango finito')] },
    { id: 'es-rayleigh', kind: 'teorema', name: 'La norma de un compacto autoadjunto es un autovalor', provenance: 'laboratorio', statement: 'Si $T$ es compacto, autoadjunto y $T\\ne0$, entonces $\\|T\\|=\\sup_{\\|x\\|=1}|\\langle Tx,x\\rangle|$ y uno de $\\pm\\|T\\|$ es autovalor, con autovector que realiza el supremo. Los autovalores de un autoadjunto son reales y los autovectores de autovalores distintos, ortogonales.', hypotheses: ['$T$ compacto', '$T=T^*$'], conclusion: '$\\pm\\|T\\|$ es autovalor', uses: ['es-hs', 'op-adjunto', 'h-paralelogramo'],
      proof: { goal: 'Ver que una sucesión maximizante del cociente de Rayleigh converge a un autovector.', strategy: 'Compacidad + identidad $\\|Tx-\\lambda x\\|^2=\\|Tx\\|^2-2\\lambda\\langle Tx,x\\rangle+\\lambda^2$.',
        steps: [
          { claim: 'Sea $M=\\sup|\\langle Tx,x\\rangle|\\le\\|T\\|$. Por la identidad de polarización y el paralelogramo, $|\\langle Tx,y\\rangle|\\le M$ para $\\|x\\|=\\|y\\|=1$, luego $\\|T\\|=M$.', justification: '$4\\operatorname{Re}\\langle Tx,y\\rangle=\\langle T(x+y),x+y\\rangle-\\langle T(x-y),x-y\\rangle$.', uses: ['h-paralelogramo'] },
          { claim: 'Hay $\\|x_n\\|=1$ con $\\langle Tx_n,x_n\\rangle\\to\\lambda=\\pm M$. Entonces $\\|Tx_n-\\lambda x_n\\|^2\\le M^2-2\\lambda\\langle Tx_n,x_n\\rangle+\\lambda^2\\to0$.', justification: 'Expansión del cuadrado.' },
          { claim: 'Por compacidad, $Tx_{n_k}\\to y$; entonces $\\lambda x_{n_k}\\to y$, $\\|y\\|=M\\ne0$, y $Ty=\\lambda y$.', justification: 'Continuidad de $T$.', uses: ['es-hs'] },
          { claim: 'Si $Tx=\\lambda x$: $\\lambda\\|x\\|^2=\\langle Tx,x\\rangle=\\langle x,Tx\\rangle=\\bar\\lambda\\|x\\|^2$. Si $Tx=\\lambda x$, $Ty=\\mu y$ con $\\lambda\\ne\\mu$: $(\\lambda-\\mu)\\langle x,y\\rangle=0$.', justification: 'Autoadjunción.', uses: ['op-adjunto'] },
        ], conclusion: 'Es exactamente la existencia del «mínimo» que Strauss supone: para $T=G$ (Green), maximizar $\\langle Gf,f\\rangle$ equivale a minimizar el cociente de Rayleigh de $-\\Delta$.' },
      refs: [STR('cap. 11, §11.1, teoremas 11.1.1–11.1.2', '301–303', 'principio de mínimo para el primer y el n-ésimo autovalor de −Δ', 'principal', DIF)] },
    { id: 'es-espectral', kind: 'teorema', name: 'Teorema espectral para compactos autoadjuntos', provenance: 'laboratorio', statement: 'Sea $T$ compacto y autoadjunto en un Hilbert $H$. Existe un sistema ortonormal (finito o numerable) $(\\varphi_n)$ de autovectores con autovalores reales $\\lambda_n\\ne0$, $|\\lambda_1|\\ge|\\lambda_2|\\ge\\dots$, $\\lambda_n\\to0$ si son infinitos, tal que $Tx=\\sum_n\\lambda_n\\langle x,\\varphi_n\\rangle\\varphi_n$ para todo $x$ y $H=\\ker T\\oplus\\overline{\\operatorname{span}}\\{\\varphi_n\\}$. Si $\\ker T=\\{0\\}$, $(\\varphi_n)$ es una base ortonormal.', hypotheses: ['$T$ compacto', '$T=T^*$'], conclusion: 'diagonalización en una base de autovectores', uses: ['es-rayleigh', 'h-proyeccion', 'h-bessel'],
      proof: { goal: 'Construir los autovectores uno a uno restringiendo a complementos ortogonales.', strategy: 'Inducción + $|\\lambda_n|\\to0$ por compacidad.',
        steps: [
          { claim: '$\\varphi_1$, $\\lambda_1=\\pm\\|T\\|$ por el teorema anterior. $H_2=\\{\\varphi_1\\}^\\perp$ es invariante ($\\langle Tx,\\varphi_1\\rangle=\\lambda_1\\langle x,\\varphi_1\\rangle=0$) y $T|_{H_2}$ es compacto autoadjunto: se obtiene $\\varphi_2$, etc.', justification: 'Rayleigh en el complemento.', uses: ['es-rayleigh'] },
          { claim: 'Si el proceso no para, $|\\lambda_n|\\to0$: si no, $\\|T\\varphi_n-T\\varphi_m\\|^2=\\lambda_n^2+\\lambda_m^2\\ge2\\delta^2$, y $(T\\varphi_n)$ no tendría subsucesión convergente.', justification: 'Compacidad.' },
          { claim: 'Para $x\\in H$, $y_N=x-\\sum_{n\\le N}\\langle x,\\varphi_n\\rangle\\varphi_n\\perp\\varphi_1,\\dots,\\varphi_N$, así que $\\|Ty_N\\|\\le|\\lambda_{N+1}|\\|y_N\\|\\le|\\lambda_{N+1}|\\|x\\|\\to0$.', justification: 'Bessel y la construcción.', uses: ['h-bessel'] },
          { claim: 'Luego $Tx=\\sum\\lambda_n\\langle x,\\varphi_n\\rangle\\varphi_n$. Si $x\\perp$ todos los $\\varphi_n$, $Tx=0$: $\\overline{\\operatorname{span}}\\{\\varphi_n\\}^\\perp=\\ker T$.', justification: 'Proyección ortogonal.', uses: ['h-proyeccion'] },
        ], conclusion: 'Con $T=G$, $\\ker G=\\{0\\}$ (si $Gf=0$ entonces $f=-(Gf)\'\'=0$), y la base de autovectores es la de senos: completitud de la serie de senos sin usar Fejér.' },
      refs: [STR('cap. 11, §11.3, teorema 11.3.2', '310–313', 'completitud de las autofunciones de Dirichlet y Neumann en L²', 'principal', DIF), KF('§8.6 y cap. 9', 'teoría espectral de compactos y autoadjuntos')] },
    { id: 'es-minimax', kind: 'teorema', name: 'Principio de máximo de Rayleigh y minimax', provenance: 'laboratorio', statement: 'Si $T$ es compacto, autoadjunto y positivo con autovalores $\\mu_1\\ge\\mu_2\\ge\\dots>0$: $\\mu_n=\\max\\{R_T(x):x\\perp\\varphi_1,\\dots,\\varphi_{n-1}\\}=\\min_{\\dim V=n-1}\\max_{x\\perp V}R_T(x)$. Para $T=(-\\Delta)^{-1}$ con Dirichlet, $\\lambda_n=1/\\mu_n$ y esto es el principio de mínimo (y el minimax) de Strauss.', hypotheses: ['$T$ compacto autoadjunto positivo'], conclusion: 'caracterización variacional de $\\mu_n$', uses: ['es-espectral'],
      proof: { goal: 'Usar el desarrollo espectral de $\\langle Tx,x\\rangle$.', strategy: '$R_T(x)=\\frac{\\sum\\mu_k|c_k|^2}{\\|x\\|^2}$ con $c_k=\\langle x,\\varphi_k\\rangle$.',
        steps: [
          { claim: 'Si $x\\perp\\varphi_1,\\dots,\\varphi_{n-1}$: $R_T(x)\\le\\mu_n\\frac{\\sum_{k\\ge n}|c_k|^2}{\\|x\\|^2}\\le\\mu_n$, con igualdad en $\\varphi_n$.', justification: 'Desarrollo espectral.', uses: ['es-espectral'] },
          { claim: 'Para cualquier $V$ de dimensión $n-1$, existe $x\\ne0$ en $\\operatorname{span}(\\varphi_1,\\dots,\\varphi_n)\\cap V^\\perp$ (dimensión), y $R_T(x)\\ge\\mu_n$.', justification: 'Contar dimensiones.' },
          { claim: 'Así $\\max_{x\\perp V}R_T\\ge\\mu_n$ para todo $V$, con igualdad en $V=\\operatorname{span}(\\varphi_1,\\dots,\\varphi_{n-1})$.', justification: 'Combinar.' },
        ], conclusion: 'Rayleigh–Ritz: restringir a un subespacio de dimensión finita (polinomios, elementos finitos) da cotas de los autovalores.' },
      refs: [STR('cap. 11, §11.2, teorema 11.2.1', '305–309', 'principio minimax y método de Rayleigh–Ritz', 'principal', DIF)] },
    { id: 'es-fredholm', kind: 'corolario', name: 'Alternativa de Fredholm', provenance: 'laboratorio', statement: 'Sea $T$ compacto autoadjunto y $\\lambda\\ne0$. Si $\\lambda$ no es autovalor, $T-\\lambda I$ es invertible con inversa acotada: $(T-\\lambda)^{-1}y=\\sum\\frac{\\langle y,\\varphi_n\\rangle}{\\lambda_n-\\lambda}\\varphi_n-\\frac{Py}{\\lambda}$, con $P$ la proyección sobre $\\ker T$. Si $\\lambda=\\lambda_N$, $(T-\\lambda)x=y$ tiene solución si y sólo si $y\\perp\\ker(T-\\lambda)$, y entonces infinitas.', hypotheses: ['$T$ compacto autoadjunto', '$\\lambda\\ne0$'], conclusion: 'existencia ⇔ ortogonalidad', uses: ['es-espectral'],
      proof: { goal: 'Resolver en coordenadas espectrales.', strategy: 'Dividir coeficiente a coeficiente.',
        steps: [
          { claim: 'Escribiendo $x=Px+\\sum x_n\\varphi_n$, la ecuación es $-\\lambda Px=Py$ y $(\\lambda_n-\\lambda)x_n=y_n$.', justification: 'Desarrollo espectral.', uses: ['es-espectral'] },
          { claim: 'Si $\\lambda$ no es autovalor, $\\delta=\\inf|\\lambda_n-\\lambda|>0$ (porque $\\lambda_n\\to0\\ne\\lambda$), y $\\|x\\|\\le\\max(\\frac1\\delta,\\frac1{|\\lambda|})\\|y\\|$.', justification: 'Cota por coeficientes.' },
          { claim: 'Si $\\lambda=\\lambda_N$, los coeficientes $y_n$ con $\\lambda_n=\\lambda$ deben anularse, y los $x_n$ correspondientes son libres.', justification: 'Ecuación por coeficientes.' },
        ], conclusion: 'Es el teorema 11.5.1 de Strauss en lenguaje de operadores.' },
      refs: [STR('cap. 11, §11.5, teorema 11.5.1', '318–319', 'alternativa de Fredholm para −Δu − au = f', 'principal', 'Strauss la prueba a partir de la completitud que antes supuso; aquí se deduce del teorema espectral.')] },
    { id: 'es-mercer', kind: 'teorema', name: 'Teorema de Mercer', provenance: 'laboratorio', statement: 'Sea $K$ continua en $[a,b]^2$, simétrica y semidefinida positiva: $\\iint K(x,y)f(x)f(y)\\,dx\\,dy\\ge0$ para toda $f\\in L^2(a,b)$. Si $\\lambda_n>0$ y $\\varphi_n$ son los autovalores no nulos y las autofunciones ortonormales de $Tf(x)=\\int_a^bK(x,y)f(y)\\,dy$, entonces $K(x,y)=\\sum_n\\lambda_n\\varphi_n(x)\\varphi_n(y)$ con convergencia absoluta y uniforme en $[a,b]^2$. En particular $\\sum_n\\lambda_n=\\int_a^bK(x,x)\\,dx$.', hypotheses: ['$K$ continua, simétrica', '$K$ semidefinida positiva'], conclusion: 'desarrollo uniforme del núcleo; traza = suma de autovalores', uses: ['es-espectral', 'es-hs'],
      cited: { version: 'Se usa en el ejercicio de la traza de la función de Green de $-u\'\'$ en $[0,1]$ con Dirichlet, que es continua, simétrica y semidefinida positiva (su operador es el inverso de uno positivo).', why: 'Todos los ingredientes están al alcance del laboratorio, pero la prueba no está escrita; queda pendiente (no se presenta como demostrada).', proofIdea: '(1) Las $\\varphi_n$ son continuas ($\\varphi_n=\\frac1{\\lambda_n}T\\varphi_n$). (2) $K_N=K-\\sum_{n\\le N}\\lambda_n\\varphi_n\\otimes\\varphi_n$ es semidefinida positiva y continua, luego $K_N(x,x)\\ge0$: $\\sum_n\\lambda_n\\varphi_n(x)^2\\le K(x,x)$. (3) Cauchy–Schwarz: la serie converge uniformemente en $y$ para cada $x$, y su suma es $K(x,\\cdot)$ porque $K(x,\\cdot)$ es ortogonal a $\\ker T$. (4) En la diagonal la convergencia es monótona hacia una continua: Dini la hace uniforme, y Cauchy–Schwarz la extiende a todo $[a,b]^2$.', missing: ['Que un núcleo continuo semidefinido positivo es $\\ge0$ en la diagonal.', 'Teorema de Dini.', 'Que $K(x,\\cdot)\\perp\\ker T$ y el desarrollo de un elemento de $(\\ker T)^\\perp$ en la base de autofunciones.'], route: ['Teorema espectral para operadores compactos autoadjuntos (esta unidad).', 'Operadores de Hilbert–Schmidt.', 'Teorema de Dini (convergencia uniforme).', 'J. Mercer (1909); F. Riesz y B. Sz.-Nagy, *Leçons d\'analyse fonctionnelle*.'] },
      refs: [{ book: 'externa', citation: EXTERNAL.mercer, where: 'parte IV', covers: 'desarrollo absoluto y uniforme de un núcleo de tipo positivo', verified: 'externa', role: 'principal' }] },
  ],
  examples: [
    { title: 'El operador de Green de −u″', level: 1, statement: 'Verificar que $Gf(x)=\\int_0^1G(x,y)f(y)dy$ con $G=\\min(x,y)(1-\\max(x,y))$ resuelve $-u\'\'=f$, $u(0)=u(1)=0$.', solution: ['$u(x)=(1-x)\\int_0^xyf+x\\int_x^1(1-y)f$.', 'Derivando dos veces: $u\'\'=-f$; y $u(0)=u(1)=0$.'], why: 'Invertir el operador diferencial da un operador integral compacto.' },
    { title: 'Autovalores de G', level: 2, statement: 'Hallar autovalores y autovectores de $G$.', solution: ['$G\\varphi=\\mu\\varphi$ ⇒ $-\\mu\\varphi\'\'=\\varphi$, $\\varphi(0)=\\varphi(1)=0$.', '$\\varphi_n=\\sqrt2\\sin n\\pi x$, $\\mu_n=\\frac1{n^2\\pi^2}$.'], why: 'Teorema espectral ⇒ la base de senos es completa en $L^2(0,1)$.' },
    { title: 'Norma de Hilbert–Schmidt', level: 3, statement: 'Comprobar $\\sum\\mu_n^2=\\iint G^2$.', solution: ['$\\sum\\frac1{n^4\\pi^4}=\\frac1{90}$.', '$\\iint G^2=2\\int_0^1\\int_0^x y^2(1-x)^2dydx=\\frac23\\int_0^1x^3(1-x)^2dx=\\frac23\\cdot\\frac1{60}=\\frac1{90}$.'], why: 'La norma de Hilbert–Schmidt es $\\left(\\sum\\mu_n^2\\right)^{1/2}$.' },
    { title: 'Rayleigh–Ritz con un polinomio', level: 4, statement: 'Estimar $\\lambda_1$ de $-u\'\'$ con la función de prueba $w=x(1-x)$.', solution: ['$\\frac{\\int w\'^2}{\\int w^2}=\\frac{1/3}{1/30}=10$.', 'Cota superior: $\\lambda_1=\\pi^2\\approx9{,}87\\le10$.'], why: 'Toda función de prueba da una cota superior del primer autovalor de $-\\Delta$.' },
    { title: 'Alternativa de Fredholm', level: 5, statement: '¿Para qué $f$ tiene solución $-u\'\'-\\pi^2u=f$, $u(0)=u(1)=0$?', solution: ['$\\pi^2=\\lambda_1$ es autovalor: hay solución si y sólo si $\\int_0^1f(x)\\sin\\pi x\\,dx=0$.', 'Por ejemplo, $f=\\sin2\\pi x$ sí; $f=1$ no.'], why: 'Resonancia en términos de ortogonalidad.' },
  ],
  counterexamples: [
    { title: 'Autoadjunto no compacto sin autovalores', violates: 'compacidad', statement: 'La multiplicación por $x$ en $L^2(0,1)$ es autoadjunta y acotada, pero no tiene autovectores ($x\\varphi=\\lambda\\varphi$ ⇒ $\\varphi=0$ c.t.p.).', analysis: ['Su espectro es $[0,1]$, todo continuo: el teorema espectral general necesita medidas espectrales.'] },
    { title: 'Compacto no autoadjunto sin autovalores', violates: 'autoadjunción', statement: 'El Volterra $Vf=\\int_0^xf$ es compacto y no tiene autovalores no nulos (radio espectral $0$).', analysis: ['No se diagonaliza; su «espectro» es $\\{0\\}$.'] },
    { title: 'El derivado no es acotado', violates: 'acotación', statement: '$-\\frac{d^2}{dx^2}$ tiene autovalores $n^2\\pi^2\\to\\infty$: no es acotado ni compacto.', analysis: ['Por eso se trabaja con su inverso $G$.'] },
    { title: 'Sin núcleo trivial la base no es completa', violates: '$\\ker T=\\{0\\}$', statement: 'El operador de rango uno $\\langle f,u\\rangle u$ tiene un solo autovector no nulo.', analysis: ['Los autovectores completan sólo $\\overline{\\operatorname{ran}T}$.'] },
  ],
  experiments: [
    { id: 'espectral', title: 'Autovalores del operador de Green por Nyström y Jacobi', studies: 'los autovalores de la matriz $\\big(hG(x_i,x_j)\\big)$ (método de Nyström en el punto medio) frente a $\\frac1{n^2\\pi^2}$, los autovectores frente a $\\sqrt2\\sin n\\pi x$, y la reconstrucción de una función con los primeros $n$ autovectores',
      hypotheses: '$N=80$ nodos en el punto medio; autovalores por el método de Jacobi (rotaciones) para matrices simétricas',
      params: 'el número de autovectores en la reconstrucción y la función', expected: '$n^2\\pi^2\\mu_n\\approx1$ para $n\\ll N$; la suma $\\sum\\mu_n^2$ cerca de $1/90$; error de reconstrucción decreciente',
      conclusion: 'el teorema espectral aplicado al inverso de $-u\'\'$ produce la serie de senos',
      cannotConclude: 'los autovalores altos ($n$ comparable a $N$) están mal aproximados: la malla no resuelve oscilaciones rápidas.' },
  ],
  exercises: [
    { id: 'es-e1', skill: 'comprension', difficulty: 1, prompt: '¿Por qué se diagonaliza el inverso de $-u\'\'$ y no el propio operador?',
      check: { type: 'opcion', options: [
        { text: 'Porque el inverso es compacto y autoadjunto; el operador diferencial no es acotado.', correct: true, feedback: 'Exacto.' },
        { text: 'Porque el inverso tiene más autovalores.', correct: false, feedback: 'Tienen los mismos autovectores.' },
        { text: 'Porque el operador diferencial no es lineal.', correct: false, feedback: 'Es lineal.' },
        { text: 'Por comodidad numérica.', correct: false, feedback: 'Es una razón teórica.' }] },
      hints: ['¿Qué hipótesis pide el teorema espectral?', 'Los autovalores n²π² no están acotados.'], solution: ['Compacidad.'] },
    { id: 'es-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca los operadores compactos en $L^2(0,1)$.',
      check: { type: 'multiple', options: [
        { text: 'El operador de Green G', correct: true, feedback: 'Núcleo continuo.' },
        { text: 'La identidad', correct: false, feedback: 'No en dimensión infinita.' },
        { text: 'El Volterra V', correct: true, feedback: 'Núcleo en L².' },
        { text: 'Multiplicar por x', correct: false, feedback: 'No compacto.' },
        { text: 'Un operador de rango finito', correct: true, feedback: 'Sí.' }] },
      hints: ['Hilbert–Schmidt ⇒ compacto.', 'La identidad no envía la bola en un compacto.'], solution: ['$G$, $V$ y rango finito.'] },
    { id: 'es-e3', skill: 'calculo', difficulty: 2, prompt: 'Calcula el cociente de Rayleigh $\\int w\'^2/\\int w^2$ para $w=x(1-x)$.',
      check: { type: 'numero', value: 10, tol: 1e-9, misconceptions: [{ value: Math.PI ** 2, tol: 1e-3, feedback: 'π² es el autovalor exacto; el cociente para esta w es mayor.' }] },
      hints: ['∫w′² = ∫(1 − 2x)² = 1/3.', '∫w² = 1/30.'], solution: ['$10$.'] },
    { id: 'es-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba del teorema espectral.',
      check: { type: 'orden', steps: [
        'Por Rayleigh, ±‖T‖ es autovalor: se obtiene φ₁.',
        'El complemento ortogonal de φ₁ es invariante; se repite y se obtienen φ₂, φ₃, …',
        'Por compacidad, |λₙ| → 0.',
        'El resto y_N es ortogonal a φ₁, …, φ_N y ‖Ty_N‖ ≤ |λ_{N+1}|‖x‖ → 0.'], feedbackWrong: 'Primer autovector → inducción → λₙ → 0 → convergencia del desarrollo.' },
      hints: ['¿Por qué existe el primer autovector?', '¿Qué controla el resto?'], solution: ['Ver la prueba del teorema.'] },
    { id: 'es-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Qué operador muestra que la compacidad es necesaria para tener autovectores?',
      check: { type: 'opcion', options: [
        { text: 'Multiplicar por x en L²(0, 1).', correct: true, feedback: 'Autoadjunto, sin autovectores.' },
        { text: 'El operador de Green.', correct: false, feedback: 'Compacto.' },
        { text: 'La identidad.', correct: false, feedback: 'Todo vector es autovector.' },
        { text: 'El Volterra.', correct: false, feedback: 'Es compacto (falla la autoadjunción).' }] },
      hints: ['Busca autoadjunto no compacto.', 'xφ = λφ c.t.p.'], solution: ['La multiplicación por $x$.'] },
    { id: 'es-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, ¿cuánto vale $\\sum_n\\mu_n^2$ exacta (norma de Hilbert–Schmidt al cuadrado)?',
      check: { type: 'numero', value: 1 / 90, tol: 1e-4, misconceptions: [{ value: 1 / 6, tol: 1e-4, feedback: '1/6 es Σμₙ (la traza ∫G(x, x)dx), no Σμₙ².' }] },
      hints: ['Σ 1/(n⁴π⁴).', 'ζ(4) = π⁴/90.'], solution: ['$\\frac1{90}$.'] },
    { id: 'es-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que $\\sum_n\\mu_n=\\int_0^1G(x,x)dx=\\frac16$ (traza) usando el desarrollo $G(x,y)=\\sum\\mu_n\\varphi_n(x)\\varphi_n(y)$ (teorema de Mercer, que puedes suponer). Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Integré la diagonal: ∫G(x, x) = Σμₙ∫φₙ².', 'Usé ‖φₙ‖ = 1.', 'Calculé ∫x(1 − x)dx = 1/6.', 'Comprobé Σ1/(n²π²) = 1/6.'] },
      hints: ['G(x, x) = x(1 − x).', 'ζ(2) = π²/6.'], solution: ['$\\int_0^1x(1-x)dx=\\frac16=\\sum\\frac1{n^2\\pi^2}$: es otra prueba de $\\zeta(2)=\\frac{\\pi^2}6$.'] },
    { id: 'es-e8', skill: 'integrador', difficulty: 5, prompt: 'Explica cómo el teorema espectral, la alternativa de Fredholm y Rayleigh–Ritz justifican tres cosas que se usan en EDP: (a) la separación de variables para $u_t=u_{xx}$, (b) la solubilidad de $-u\'\'-au=f$, (c) las cotas superiores de autovalores con elementos finitos. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['(a) Base ortonormal de autofunciones ⇒ u = Σ cₙ e^{−λₙt} φₙ converge en L².', '(b) Fredholm: solución si a no es autovalor, o si f ⊥ autofunciones.', '(c) Minimax: restringir a un subespacio de dimensión finita sólo puede aumentar los autovalores de −Δ.'] },
      hints: ['Calor: cada modo decae con su autovalor.', 'Ritz minimiza en un subespacio.'], solution: ['Ver los tres teoremas: espectral ⇒ (a); alternativa ⇒ (b); minimax ⇒ (c).'] },
  ],
  connections: [
    '**Sturm–Liouville (siguiente bloque):** todo problema regular tiene un operador de Green compacto autoadjunto en un $L^2$ con peso.',
    '**Fourier en L²:** la completitud del sistema trigonométrico, probada allí con Fejér, aparece aquí como consecuencia espectral.',
    '**Elementos finitos:** Rayleigh–Ritz da cotas superiores de los autovalores.',
    '**Strauss, cap. 11:** el mismo programa con hipótesis de existencia de mínimos que aquí se demuestran.',
  ],
  refs: [
    STR('cap. 11, §11.1–11.5', '301–321', 'autovalores como mínimos, minimax, completitud, operadores simétricos, alternativa de Fredholm', 'principal', DIF),
    KF('caps. 8–9', 'operadores compactos y autoadjuntos'),
  ],
};
