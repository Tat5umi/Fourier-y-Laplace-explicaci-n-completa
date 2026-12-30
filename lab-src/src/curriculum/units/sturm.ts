import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';
import { EXTERNAL } from '../books';

const STR = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'strauss', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const BO = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'boyce', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const OCR = 'Boyce es un PDF escaneado: las páginas se leyeron por OCR (página del PDF = página impresa).';

export const STURM: Unit = {
  id: 'sturm', concept: 'sturm', block: 'X', title: 'Problemas de frontera y Sturm–Liouville',
  motivation: [
    'Al separar variables en la ecuación del calor con conductividad, densidad o condiciones de radiación generales, no aparecen senos y cosenos, sino las autofunciones de un problema de **Sturm–Liouville** $-(py\')\'+qy=\\lambda ry$ con condiciones de frontera separadas. La pregunta es la misma que con Fourier: ¿forman una base?, ¿son reales los autovalores?, ¿cuántos negativos hay?',
    'La respuesta combina dos unidades anteriores: la **identidad de Lagrange** hace que el operador sea simétrico en $L^2_r$, y su **función de Green** es un operador compacto autoadjunto; el teorema espectral hace el resto.',
    'Boyce y Strauss enuncian estos resultados; la completitud y la existencia de infinitos autovalores las remiten a textos avanzados. Aquí se prueban.',
  ],
  prereqs: [
    { id: 'edo', why: 'Existencia, unicidad y wronskiano para la ecuación lineal de segundo orden.' },
    { id: 'hilbert', why: 'Ortogonalidad en L² con peso.' },
    { id: 'espectral', why: 'Teorema espectral para el operador de Green.' },
  ],
  goals: {
    concepts: ['operador de Sturm–Liouville', 'condiciones separadas y simétricas', 'producto interior con peso', 'función de Green', 'autovalor simple', 'oscilación'],
    results: ['identidad de Lagrange', 'autovalores reales y autofunciones ortogonales', 'autovalores simples', 'función de Green', 'completitud y λₙ → +∞', 'ausencia de autovalores negativos (condición de Strauss)'],
    proofs: ['integración por partes', 'wronskiano', 'construcción de G con dos soluciones', 'teorema espectral en L²_r'],
    enables: ['separación de variables (calor, ondas)', 'funciones de Green en EDP', 'métodos numéricos de autovalores'],
  },
  notation: ['$Ly=-(py\')\'+qy$ en $[a,b]$, con $p\\in C^1$, $p>0$, $q,r$ continuas, $r>0$. Condiciones $\\alpha_1y(a)+\\alpha_2y\'(a)=0$, $\\beta_1y(b)+\\beta_2y\'(b)=0$. $\\langle u,v\\rangle_r=\\int_a^bu\\bar vr$.'],
  definitions: [
    { id: 'st-problema', name: 'Problema regular de Sturm–Liouville', statement: 'Hallar $\\lambda\\in\\mathbb C$ y $y\\ne0$ de clase $C^2$ con $Ly=\\lambda ry$ en $[a,b]$ y las dos condiciones separadas (con $(\\alpha_1,\\alpha_2)\\ne0$, $(\\beta_1,\\beta_2)\\ne0$ reales). Es **regular** si $p>0$, $r>0$ en todo el intervalo cerrado. Las condiciones son **simétricas** si $[p(u\'\\bar v-u\\bar v\')]_a^b=0$ para todo par $u,v$ que las cumple.', interpretation: ['Dirichlet, Neumann y Robin son casos particulares; las periódicas son simétricas pero no separadas.', 'Si $p$ o $r$ se anulan en un extremo (Bessel, Legendre), el problema es **singular**.'],
      refs: [BO('cap. 11, §11.3', '652–654', 'problema de Sturm–Liouville con condiciones separadas; hipótesis p, p′, q, r continuas, p > 0, r > 0', 'principal', OCR), STR('§5.3', '119–121', 'condiciones de frontera simétricas', 'complementaria')] },
  ],
  theorems: [
    { id: 'st-lagrange', kind: 'lema', name: 'Identidad de Lagrange', provenance: 'libro', statement: 'Para $u,v\\in C^2[a,b]$: $\\int_a^b(Lu\\,\\bar v-u\\,\\overline{Lv})\\dd x=\\left[p(u\\bar v\'-u\'\\bar v)\\right]_a^b$. Si $u,v$ cumplen las condiciones separadas, el corchete se anula: $\\langle Lu,v\\rangle=\\langle u,Lv\\rangle$ (en $L^2$ sin peso).', hypotheses: ['$p\\in C^1$', 'condiciones separadas'], conclusion: '$L$ simétrico', uses: ['ri-tfc2'],
      proof: { goal: 'Integrar por partes dos veces.', strategy: 'La derivada del corchete es exactamente el integrando.',
        steps: [
          { claim: '$\\frac{\\dd}{\\dd x}[p(u\\bar v\'-u\'\\bar v)]=u(p\\bar v\')\'-(pu\')\'\\bar v=Lu\\,\\bar v-u\\,\\overline{Lv}$ (los términos $q$ se cancelan y $pu\'\\bar v\'$ también).', justification: 'Regla del producto.' },
          { claim: 'Integrando: identidad de Lagrange.', justification: 'Teorema fundamental.', uses: ['ri-tfc2'] },
          { claim: 'En $x=a$: si $\\alpha_2\\ne0$, $u\'=-\\frac{\\alpha_1}{\\alpha_2}u$ y $v\'$ igual, así que $u\\bar v\'-u\'\\bar v=0$; si $\\alpha_2=0$, $u(a)=v(a)=0$. Igual en $b$.', justification: 'Condiciones con coeficientes reales.' },
        ], conclusion: 'Es la versión unidimensional de la segunda identidad de Green.' },
      refs: [BO(['cap. 11, §11.3', 'ecuaciones (6)–(8)'], '653–654', 'identidad de Lagrange y (L[u], v) − (u, L[v]) = 0', 'principal', OCR), STR('§5.3', '119–120', 'condiciones simétricas vía la identidad de Green', 'complementaria')] },
    { id: 'st-reales', kind: 'teorema', name: 'Autovalores reales y autofunciones ortogonales', provenance: 'libro', statement: 'Todos los autovalores son reales, las autofunciones pueden elegirse reales, y autofunciones de autovalores distintos son ortogonales en $L^2_r$: $\\int_a^b\\varphi_m\\varphi_nr\\dd x=0$.', hypotheses: ['problema regular con condiciones separadas'], conclusion: 'reales y ortogonales', uses: ['st-lagrange'],
      proof: { goal: 'Usar la simetría con $u=v=\\varphi$ y con $u\\ne v$.', strategy: 'Igualar $\\lambda\\langle\\varphi,\\varphi\\rangle_r$ con su conjugado.',
        steps: [
          { claim: 'Si $L\\varphi=\\lambda r\\varphi$: $\\lambda\\int r|\\varphi|^2=\\langle L\\varphi,\\varphi\\rangle=\\langle\\varphi,L\\varphi\\rangle=\\bar\\lambda\\int r|\\varphi|^2$, y $\\int r|\\varphi|^2>0$.', justification: 'Lagrange y $r>0$.', uses: ['st-lagrange'] },
          { claim: 'Como $\\lambda$ y los coeficientes son reales, $\\operatorname{Re}\\varphi$ e $\\operatorname{Im}\\varphi$ también son autofunciones; alguna es no nula.', justification: 'Linealidad.' },
          { claim: 'Si $\\lambda_m\\ne\\lambda_n$: $(\\lambda_m-\\lambda_n)\\int r\\varphi_m\\varphi_n=\\langle L\\varphi_m,\\varphi_n\\rangle-\\langle\\varphi_m,L\\varphi_n\\rangle=0$.', justification: 'Lagrange.' },
        ], conclusion: 'El peso $r$ aparece porque el autovalor multiplica a $r\\varphi$.' },
      refs: [BO(['cap. 11, §11.3', 'teoremas 11.3.1–11.3.2'], '654–656', 'autovalores reales y ortogonalidad respecto del peso r', 'principal', OCR), STR(['§5.3', 'teoremas 1–2'], '120–121', 'ortogonalidad y realidad para condiciones simétricas', 'complementaria')] },
    { id: 'st-simples', kind: 'proposicion', name: 'Los autovalores son simples', provenance: 'laboratorio', statement: 'Con condiciones separadas, cada autovalor tiene un espacio de autofunciones de dimensión $1$.', hypotheses: ['condiciones separadas'], conclusion: 'multiplicidad $1$', uses: ['edo-lineal'],
      proof: { goal: 'Dos autofunciones del mismo $\\lambda$ tienen wronskiano nulo.', strategy: 'La condición en $a$ fija la dirección de $(y(a),y\'(a))$.',
        steps: [
          { claim: 'Si $\\varphi,\\psi$ son autofunciones de $\\lambda$, los vectores $(\\varphi(a),\\varphi\'(a))$ y $(\\psi(a),\\psi\'(a))$ son ortogonales a $(\\alpha_1,\\alpha_2)\\ne0$ en $\\mathbb R^2$: son proporcionales.', justification: 'Una ecuación lineal en el plano.' },
          { claim: 'Entonces $W(\\varphi,\\psi)(a)=0$ y, por unicidad del problema de valor inicial, $\\psi=c\\varphi$.', justification: 'Sistemas lineales.', uses: ['edo-lineal'] },
        ], conclusion: 'Con condiciones periódicas (no separadas) puede haber multiplicidad 2: $\\cos nx$ y $\\sin nx$.' },
      refs: [BO(['cap. 11, §11.3', 'teorema 11.3.3 y problema 20'], '656, 663', 'autovalores simples y sucesión creciente', 'principal', 'Boyce enuncia el teorema 11.3.3 y omite la prueba («algo más avanzada»); el problema 20 esboza la simplicidad con el wronskiano. ' + OCR)] },
    { id: 'st-green', kind: 'teorema', name: 'Función de Green de un problema de Sturm–Liouville', provenance: 'laboratorio', statement: 'Si $0$ no es autovalor, sean $u_1$ (cumple la condición en $a$) y $u_2$ (cumple la de $b$) soluciones no nulas de $Lu=0$; entonces $c=-p\\,W(u_1,u_2)=p(u_1\'u_2-u_1u_2\')$ es una constante no nula, y $G(x,y)=\\frac{u_1(\\min(x,y))\\,u_2(\\max(x,y))}{c}$ es continua y simétrica, y $y(x)=\\int_a^bG(x,s)f(s)\\dd s$ es la única solución de $Ly=f$ con las condiciones de frontera.', hypotheses: ['$0$ no es autovalor'], conclusion: '$L^{-1}$ es un operador integral con núcleo continuo simétrico', uses: ['edo-lineal', 'st-lagrange', 'ri-tfc1'],
      proof: { goal: 'Construir $G$ y verificar la ecuación.', strategy: 'Variación de parámetros con dos soluciones adaptadas a cada extremo.',
        steps: [
          { claim: '$(pW)\'=u_1(pu_2\')\'-(pu_1\')\'u_2=u_1qu_2-qu_1u_2=0$: $pW$ es constante. Si fuera $0$, $u_2=ku_1$ cumpliría ambas condiciones y $0$ sería autovalor; luego $c\\ne0$.', justification: 'Fórmula de Abel.', uses: ['edo-lineal'] },
          { claim: '$y(x)=\\frac1c\\left(u_2(x)\\int_a^xu_1f+u_1(x)\\int_x^bu_2f\\right)$ cumple $y\'=\\frac1c(u_2\'\\int_a^xu_1f+u_1\'\\int_x^bu_2f)$ (los términos de frontera se cancelan).', justification: 'Derivación de integrales con límite variable.', uses: ['ri-tfc1'] },
          { claim: 'Derivando $py\'$ otra vez: $(py\')\'=\\frac1c\\left((pu_2\')\'\\int u_1f+(pu_1\')\'\\int u_2f\\right)+\\frac{p(u_1u_2\'-u_1\'u_2)}cf=qy-f$, es decir, $Ly=-(py\')\'+qy=f$.', justification: '$pW=-c$.' },
          { claim: '$y$ hereda la condición en $a$ de $u_1$ (el término con $u_2$ se anula en $x=a$) y en $b$ la de $u_2$. La unicidad: la diferencia de dos soluciones sería autofunción de $0$.', justification: 'Construcción.' },
        ], conclusion: 'Para $-y\'\'$ en $[0,1]$ con Dirichlet: $u_1=x$, $u_2=1-x$, $c=1$: el $G$ de la unidad espectral.' },
      refs: [STR('§7.3 y §11.4', '188–190, 314–317', 'funciones de Green y operadores diferenciales simétricos', 'complementaria', 'Strauss construye G en varias dimensiones; la fórmula con u₁, u₂ es la estándar de EDO.')] },
    { id: 'st-completitud', kind: 'teorema', name: 'Completitud y λₙ → +∞', provenance: 'laboratorio', statement: 'Para un problema regular con condiciones separadas, los autovalores forman una sucesión $\\lambda_1<\\lambda_2<\\dots\\to+\\infty$ y las autofunciones normalizadas son una base ortonormal de $L^2_r(a,b)$. Además, si $q\\ge0$ y las condiciones cumplen $[pyy\']_a^b\\le0$ (condición de Strauss), todos los autovalores son $\\ge0$.', hypotheses: ['problema regular', 'condiciones separadas'], conclusion: 'base ortonormal de autofunciones', uses: ['st-green', 'st-reales', 'st-simples', 'es-espectral', 'es-hs'],
      proof: { goal: 'Aplicar el teorema espectral al operador de Green en $L^2_r$.', strategy: 'Desplazar el espectro para que $0$ no sea autovalor; luego invertir.',
        steps: [
          { claim: 'Hay a lo sumo una cantidad numerable de autovalores (son ortogonales en un separable), y existe $c\\in\\mathbb R$ que no es autovalor; sustituyendo $q$ por $q-cr$ se puede suponer que $0$ no lo es.', justification: 'Desplazamiento.', uses: ['st-reales'] },
          { claim: 'En $L^2_r$, $Tf=\\int G(x,s)f(s)r(s)\\dd s$ es compacto (núcleo continuo) y autoadjunto (G simétrico real); $T\\varphi=\\mu\\varphi$ con $\\mu\\ne0$ ⇔ $L\\varphi=\\frac1\\mu r\\varphi$. $\\ker T=\\{0\\}$ porque $L(Tf)=rf$.', justification: 'Green y Hilbert–Schmidt.', uses: ['st-green', 'es-hs'] },
          { claim: 'Por el teorema espectral, las autofunciones de $T$ (las de $L$) son una base de $L^2_r$, y $|\\mu_n|\\to0$, es decir, $|\\lambda_n|\\to\\infty$. Son simples, luego se pueden ordenar.', justification: 'Teorema espectral.', uses: ['es-espectral', 'st-simples'] },
          { claim: 'Desigualdad de traza: para $\\varphi\\in C^1[a,b]$, $\\ell=b-a$ y $\\varepsilon>0$, $|\\varphi(a)|^2\\le\\varepsilon\\int_a^b\\varphi\'^2+\\left(\\frac1\\ell+\\frac1\\varepsilon\\right)\\int_a^b\\varphi^2$, e igual para $\\varphi(b)$.', justification: 'Para cada $x$, $\\varphi(a)^2=\\varphi(x)^2-\\int_a^x2\\varphi\\varphi\'$, luego $\\varphi(a)^2\\le\\varphi(x)^2+\\int_a^b2|\\varphi||\\varphi\'|$. Promediar en $x\\in[a,b]$ y usar $2|uv|\\le\\varepsilon v^2+\\frac1\\varepsilon u^2$ (Young).', hintTech: 'El promedio convierte el valor puntual $\\varphi(x)^2$ en $\\frac1\\ell\\int\\varphi^2$.' },
          { claim: 'Cota inferior: multiplicando $-(p\\varphi\')\'+q\\varphi=\\lambda r\\varphi$ por $\\varphi$ e integrando por partes, $\\lambda\\int r\\varphi^2=\\int(p\\varphi\'^2+q\\varphi^2)-[p\\varphi\\varphi\']_a^b$. Con condiciones separadas $\\alpha_1\\varphi(a)+\\alpha_2\\varphi\'(a)=0$ (y análogas en $b$), $-p(a)\\varphi(a)\\varphi\'(a)$ es $0$ si $\\alpha_2=0$ y $\\frac{\\alpha_1}{\\alpha_2}p(a)\\varphi(a)^2$ si no: el término de frontera es $c_a\\varphi(a)^2+c_b\\varphi(b)^2$ con constantes fijas.', justification: 'Integración por partes; despejar $\\varphi\'$ de la condición de frontera.' },
          { claim: 'Con $p\\ge p_0>0$, $r\\ge r_0>0$, $|q|\\le Q$ y $K=\\max(|c_a|,|c_b|,1)$, la traza con $\\varepsilon=\\frac{p_0}{2K}$ da $\\lambda\\int r\\varphi^2\\ge p_0\\int\\varphi\'^2-Q\\int\\varphi^2-2K\\left(\\varepsilon\\int\\varphi\'^2+C_\\varepsilon\\int\\varphi^2\\right)\\ge-(Q+2KC_\\varepsilon)\\int\\varphi^2$, luego $\\lambda\\ge-\\frac{Q+2KC_\\varepsilon}{r_0}$. Si $q\\ge0$ y $[p\\varphi\\varphi\']_a^b\\le0$, la identidad da directamente $\\lambda\\ge0$.', justification: 'Hipótesis de regularidad del problema; elegir $\\varepsilon$ para absorber el término de $\\varphi\'$.', hintConcept: 'Los autovalores están acotados inferiormente; como $|\\lambda_n|\\to\\infty$, deben tender a $+\\infty$ y sólo finitos son negativos.' },
        ], conclusion: 'Sólo hay finitos autovalores negativos y $\\lambda_n\\to+\\infty$.' },
      refs: [STR(['§5.3 y §5.4', 'teorema 3 (§5.3) y teorema 1 (§5.4)'], '122, 125', 'ausencia de autovalores negativos y λₙ → +∞', 'principal', 'Strauss remite la prueba de λₙ → +∞ al cap. 11 o a Coddington–Levinson; aquí sale del teorema espectral.'), BO(['cap. 11, §11.3', 'teorema 11.3.4'], '658–659', 'convergencia del desarrollo en autofunciones para f suave a trozos', 'complementaria', 'Boyce lo enuncia sin prueba. ' + OCR)] },
    { id: 'st-oscilacion', kind: 'teorema', name: 'Teorema de oscilación de Sturm', provenance: 'laboratorio', statement: 'Para el problema regular $-(py\')\'+qy=\\lambda ry$ en $[a,b]$ ($p\\in C^1$, $p,r>0$, $q$ continua) con condiciones separadas, y autovalores $\\lambda_1<\\lambda_2<\\cdots$, la autofunción $\\varphi_n$ de $\\lambda_n$ tiene exactamente $n-1$ ceros en $(a,b)$.', hypotheses: ['problema regular', 'condiciones separadas'], conclusion: 'el número de ceros ordena los autovalores', uses: ['st-simples'],
      cited: { version: 'El experimento de la unidad cuenta ceros para identificar el índice de cada autovalor calculado por disparo; ése es todo el uso.', why: 'La prueba necesita la transformación de Prüfer y la dependencia continua y monótona del ángulo de Prüfer respecto de $\\lambda$; el laboratorio no desarrolla dependencia continua de soluciones de EDO respecto de parámetros.', proofIdea: 'Con $y=\\rho\\sin\\theta$, $py\'=\\rho\\cos\\theta$ se obtiene $\\theta\'=\\frac1p\\cos^2\\theta+(\\lambda r-q)\\sin^2\\theta$. Los ceros de $y$ son los instantes en que $\\theta\\in\\pi\\mathbb Z$, y $\\theta$ cruza esos valores sólo hacia arriba. El ángulo final $\\theta(b;\\lambda)$ crece estrictamente y de forma continua con $\\lambda$, tiende a $\\infty$ cuando $\\lambda\\to\\infty$; los autovalores son los $\\lambda$ en que $\\theta(b;\\lambda)$ alcanza el valor que impone la condición en $b$ más $(n-1)\\pi$.', missing: ['Dependencia continua de las soluciones respecto de un parámetro.', 'Transformación de Prüfer y monotonía de $\\theta(b;\\lambda)$ en $\\lambda$ (vía teorema de comparación de Sturm).', 'Que $\\theta(b;\\lambda)\\to\\infty$ cuando $\\lambda\\to\\infty$.'], route: ['Existencia y unicidad para EDO lineales (bloque de EDO).', 'Teorema de comparación de Sturm (identidad de Picone).', 'Transformación de Prüfer.', 'E. A. Coddington y N. Levinson, *Theory of Ordinary Differential Equations*, cap. 8.'] },
      refs: [{ book: 'externa', citation: EXTERNAL.coddington, section: 'cap. 8', covers: 'problemas de autovalores autoadjuntos en un intervalo finito; teorema de oscilación', verified: 'externa', role: 'principal' }] },
  ],
  examples: [
    { title: 'Neumann', level: 1, statement: 'Autovalores de $-y\'\'=\\lambda y$, $y\'(0)=y\'(1)=0$.', solution: ['$\\lambda_0=0$ con $y=1$; $\\lambda_n=n^2\\pi^2$ con $\\cos n\\pi x$.'], why: '$0$ es autovalor: para la función de Green hay que desplazar.' },
    { title: 'Robin con autovalor negativo', level: 2, statement: 'Para $y\'(0)+2y(0)=0$, $y\'(1)+3y(1)=0$ (Strauss: $a_0=-2$, $a_l=3$), probar que hay un autovalor negativo.', solution: ['Con $\\lambda=-\\gamma^2$: $(\\gamma^2-6)\\sinh\\gamma+\\gamma\\cosh\\gamma=0$.', 'En $\\gamma\\to0^+$ vale $\\approx-5\\gamma<0$; en $\\gamma=3$, $3\\sinh3+3\\cosh3>0$: hay una raíz, $\\gamma\\approx1{,}985$, $\\lambda\\approx-3{,}939$.'], why: 'La frontera en $0$ «absorbe energía negativa».' },
    { title: 'Función de Green con Robin', level: 3, statement: 'Hallar $G$ para $-y\'\'=f$, $y(0)=0$, $y\'(1)+y(1)=0$.', solution: ['$u_1=x$, $u_2=2-x$ ($u_2\'(1)+u_2(1)=-1+1=0$).', '$c=-W(u_1,u_2)=-(x\\cdot(-1)-1\\cdot(2-x))=2$, luego $G=\\frac{\\min(x,s)\\,(2-\\max(x,s))}{2}$.'], why: 'Mismo patrón que en Dirichlet.' },
    { title: 'Coeficiente variable', level: 4, statement: 'Estimar $\\lambda_1$ de $-((1+x)y\')\'=\\lambda y$, Dirichlet en $[0,1]$.', solution: ['Liouville: $\\lambda_n\\approx\\left(\\frac{n\\pi}{\\int_0^1(1+x)^{-1/2}\\dd x}\\right)^2=\\left(\\frac{n\\pi}{2(\\sqrt2-1)}\\right)^2$.', 'Para $n=1$: $\\approx14{,}38$; el disparo numérico da $14{,}338$.'], why: 'La asintótica es buena incluso para $n=1$.' },
    { title: 'Desarrollo en autofunciones', level: 5, statement: 'Resolver $u_t=u_{xx}$ en $(0,1)$ con las condiciones de Robin del ejemplo 2 ($u_x(0)+2u(0)=0$, $u_x(1)+3u(1)=0$) y $u(x,0)=f$.', solution: ['$u=\\sum c_ne^{-\\lambda_nt}\\varphi_n$, $c_n=\\langle f,\\varphi_n\\rangle$.', 'El modo con $\\lambda_0<0$ crece como $e^{3{,}94t}$: la frontera inyecta calor.'], why: 'El signo de los autovalores decide la estabilidad de la EDP.' },
  ],
  counterexamples: [
    { title: 'Condiciones periódicas: autovalores dobles', violates: 'condiciones separadas', statement: '$-y\'\'=\\lambda y$ con $y(0)=y(2\\pi)$, $y\'(0)=y\'(2\\pi)$ tiene $\\cos nx$ y $\\sin nx$ para $\\lambda=n^2$.', analysis: ['Sigue siendo simétrico: reales y ortogonales, pero no simples.'] },
    { title: 'Condiciones no simétricas: autovalores complejos', violates: 'simetría', statement: '$-y\'\'=\\lambda y$ con $y(0)=0$, $y(1)=y\'(0)$: las autofunciones son $\\sin\\beta x$ con $\\sin\\beta=\\beta$, cuyas raíces no nulas son complejas (por ejemplo $\\beta\\approx7{,}498+2{,}769i$), así que $\\lambda=\\beta^2\\approx48{,}55+41{,}52i$ no es real.', analysis: ['Sin el corchete nulo, la identidad de Lagrange no da $\\lambda=\\bar\\lambda$.'] },
    { title: 'Problema singular sin base de autofunciones', violates: 'regularidad', statement: '$-y\'\'=\\lambda y$ en $[0,\\infty)$ con $y(0)=0$ no tiene autofunciones en $L^2$: espectro continuo $[0,\\infty)$.', analysis: ['La transformada de Fourier en senos sustituye a la serie.'] },
    { title: 'p que cambia de signo', violates: '$p>0$', statement: '$-(xy\')\'=\\lambda y$ en $[-1,1]$: $p$ cambia de signo y se anula en $0$ (problema singular).', analysis: ['La cota inferior de la prueba falla: la energía $\\int p\\varphi\'^2$ puede ser negativa.'] },
  ],
  experiments: [
    { id: 'sturm', title: 'Autovalores de Sturm–Liouville por el método del disparo', studies: 'los autovalores obtenidos integrando la EDO con RK4 desde $x=0$ y buscando (por bisección) los $\\lambda$ en que se cumple la condición en $x=1$; el número de ceros de cada autofunción; la comparación con fórmulas exactas (Dirichlet, Robin) y con la asintótica de Liouville (coeficiente variable)',
      hypotheses: 'RK4 con 400 pasos; barrido de $\\lambda$ en $[-20,400]$ con 840 intervalos; para Robin, raíces de la ecuación trascendente de Strauss por bisección',
      params: 'el problema y el índice $n$', expected: 'coincidencia con las fórmulas a $10^{-5}$; la $n$-ésima autofunción tiene $n-1$ ceros interiores; un único autovalor negativo en el caso de Robin',
      conclusion: 'la teoría espectral se traduce en un algoritmo: contar ceros ordena los autovalores (teorema de oscilación de Sturm, que aquí se observa pero no se demuestra)',
      cannotConclude: 'el barrido podría saltarse dos autovalores muy próximos; aquí no ocurre porque son simples y bien separados.' },
  ],
  exercises: [
    { id: 'st-e1', skill: 'comprension', difficulty: 1, prompt: '¿Por qué los autovalores de un problema de Sturm–Liouville regular son reales?',
      check: { type: 'opcion', options: [
        { text: 'Porque la identidad de Lagrange hace al operador simétrico con las condiciones separadas.', correct: true, feedback: 'Exacto.' },
        { text: 'Porque los coeficientes son positivos.', correct: false, feedback: 'q puede ser negativo; lo que importa es la simetría.' },
        { text: 'Porque la EDO es de segundo orden.', correct: false, feedback: 'Hay operadores de segundo orden con autovalores complejos.' },
        { text: 'Porque las autofunciones son reales.', correct: false, feedback: 'Es al revés: primero λ real.' }] },
      hints: ['⟨Lφ, φ⟩ = ⟨φ, Lφ⟩.', 'Compara λ con su conjugado.'], solution: ['Simetría.'] },
    { id: 'st-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca las condiciones de frontera simétricas para $-y\'\'$ en $[0,1]$.',
      check: { type: 'multiple', options: [
        { text: 'y(0) = y(1) = 0', correct: true, feedback: 'Dirichlet.' },
        { text: 'y′(0) = 0, y′(1) + 3y(1) = 0', correct: true, feedback: 'Separadas.' },
        { text: 'y(0) = y(1), y′(0) = y′(1)', correct: true, feedback: 'Periódicas.' },
        { text: 'y(0) = 0, y′(0) = 0', correct: false, feedback: 'Dos condiciones en el mismo extremo: problema de valor inicial.' }] },
      hints: ['El corchete p(uv′ − u′v) debe anularse.', 'Dos condiciones en un extremo no dejan autovalores.'], solution: ['Dirichlet, Robin separadas y periódicas.'] },
    { id: 'st-e3', skill: 'calculo', difficulty: 2, prompt: 'En el ejemplo de Robin ($a_0=-2$, $a_l=3$), ¿cuánto vale el autovalor negativo (tres decimales)?',
      check: { type: 'numero', value: -3.93892, tol: 2e-4, misconceptions: [{ value: 3.93892, tol: 2e-4, feedback: 'Es negativo: λ = −γ².' }, { value: -1.98467, tol: 2e-4, feedback: 'Ése es γ; el autovalor es −γ².' }] },
      hints: ['(γ² − 6) senh γ + γ cosh γ = 0.', 'γ ≈ 1,985.'], solution: ['$\\lambda_0\\approx-3{,}939$.'] },
    { id: 'st-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de completitud.',
      check: { type: 'orden', steps: [
        'Se desplaza q para que 0 no sea autovalor.',
        'Se construye la función de Green con dos soluciones adaptadas a cada extremo.',
        'El operador integral con G en L²_r es compacto, autoadjunto e inyectivo.',
        'El teorema espectral da la base de autofunciones y |λₙ| → ∞.'], feedbackWrong: 'Desplazar → Green → compacto → espectral.' },
      hints: ['¿Qué falta para poder invertir L?', '¿Qué teorema se aplica al inverso?'], solution: ['Ver la prueba del teorema.'] },
    { id: 'st-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Qué problema tiene autovalores de multiplicidad 2?',
      check: { type: 'opcion', options: [
        { text: '−y″ = λy con condiciones periódicas', correct: true, feedback: 'cos nx y sin nx.' },
        { text: '−y″ = λy con Dirichlet', correct: false, feedback: 'Separadas: simples.' },
        { text: '−y″ = λy con Neumann', correct: false, feedback: 'Separadas: simples.' },
        { text: '−((1 + x)y′)′ = λy con Dirichlet', correct: false, feedback: 'Separadas: simples.' }] },
      hints: ['La simplicidad usa condiciones separadas.', 'Busca condiciones que mezclen los extremos.'], solution: ['Periódicas.'] },
    { id: 'st-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, ¿cuántos ceros interiores tiene la autofunción del cuarto autovalor (contando desde el menor)?',
      check: { type: 'numero', value: 3, tol: 1e-9, misconceptions: [{ value: 4, tol: 1e-9, feedback: 'La n-ésima tiene n − 1 ceros interiores.' }] },
      hints: ['La primera no tiene ceros.', 'Mira la tabla del experimento.'], solution: ['$3$.'] },
    { id: 'st-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que si $q\\ge0$ y las condiciones son Dirichlet o Neumann, todos los autovalores son $\\ge0$, y que $0$ es autovalor sólo en el caso Neumann con $q\\equiv0$. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Multipliqué Lφ = λrφ por φ e integré por partes.', 'El término de frontera p φφ′ se anula.', 'Obtuve λ∫rφ² = ∫(pφ′² + qφ²) ≥ 0.', 'Igualdad ⇒ φ′ = 0 y qφ = 0: φ constante, sólo compatible con Neumann y q = 0.'] },
      hints: ['Energía.', '¿Qué funciones tienen φ′ ≡ 0?'], solution: ['$\\lambda\\int r\\varphi^2=\\int p\\varphi\'^2+q\\varphi^2\\ge0$; si es $0$, $\\varphi$ es constante y $q\\varphi=0$: con Dirichlet $\\varphi=0$, con Neumann $\\varphi=1$ si $q\\equiv0$.'] },
    { id: 'st-e8', skill: 'integrador', difficulty: 5, prompt: 'Una barra con conductividad $p(x)=1+x$ y extremos a temperatura $0$ parte de $u(x,0)=\\sin\\pi x$. Usa la teoría de esta unidad para describir $u(x,t)$ para $t$ grande, estimar la tasa de decaimiento y explicar por qué no basta con la serie de senos. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Separé variables: u = Σ cₙ e^{−λₙt} φₙ con −((1+x)φ′)′ = λφ.', 'Para t grande domina el primer modo: u ≈ c₁e^{−14,34t}φ₁.', 'Los senos no son autofunciones de este operador: sus coeficientes se acoplan.', 'La completitud en L² garantiza la convergencia del desarrollo.'] },
      hints: ['λ₁ ≈ 14,34 (experimento).', '¿Es sen πx autofunción?'], solution: ['$u\\approx c_1e^{-14{,}34t}\\varphi_1(x)$, $c_1=\\int_0^1\\sin(\\pi x)\\varphi_1$. La serie de senos no diagonaliza el operador con $p$ variable; la base correcta es la de Sturm–Liouville.'] },
  ],
  connections: [
    '**Teorema espectral:** Sturm–Liouville regular es el ejemplo canónico.',
    '**Calor y ondas (siguiente):** cada modo evoluciona de forma independiente con su autovalor.',
    '**Bessel y Legendre:** problemas singulares en los que el mismo programa funciona con condiciones de acotación.',
    '**Funciones de Green:** la construcción unidimensional anticipa la de EDP.',
  ],
  refs: [
    BO('cap. 11, §11.3', '652–663', 'problemas de Sturm–Liouville: realidad, ortogonalidad, simplicidad, desarrollos', 'principal', OCR),
    STR('§4.3, §5.3–5.4 y §11.4', '93–103, 119–125, 314–317', 'condiciones de Robin, condiciones simétricas, completitud, operadores diferenciales simétricos', 'principal'),
  ],
};
