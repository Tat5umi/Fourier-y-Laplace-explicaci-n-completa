# Auditoría matemática especializada de Fourier y Laplace

Diagnóstico sin cambios de código. Se hizo el 29 de diciembre de 2026, después de la fase XIV, sobre el commit `a1b8074`. Las correcciones propuestas esperan aprobación.

Método. Cada cifra sale de recorrer el currículo con scripts. Cada hallazgo sale de leer el enunciado, las hipótesis y cada paso de la prueba, y de comprobar sus dependencias declaradas. Cuando el problema dependía de algo externo, se verificó: que un resultado esté o no probado en otra unidad, el texto de los PDF o el código de los laboratorios. Lo que no se pudo comprobar se dice explícitamente. Ningún resultado se declara válido sólo porque sus tests numéricos pasen.

---

## 1. Estado real del repositorio

Las cifras del encargo eran históricas. Estas son las medidas hoy:

| | encargo (histórico) | hoy |
|---|---|---|
| unidades / bloques | 50 / 11 | 50 / 11 |
| teoremas, lemas y proposiciones | 292 | **330** (317 con prueba completa, 11 citados, 1 condicionado, 1 axioma; 315 con la cadena completa hasta los axiomas) |
| pasos de demostración | 944 | 1079 |
| ejemplos / contraejemplos | 250 / 200 | 250 / 200 |
| experimentos | 50 | 53 |
| ejercicios | 400 | 413 |
| plantillas de examen | 35 | 42 |
| referencias | 630 | 680 en unidades y resultados (685 contando los problemas abiertos) |
| pruebas automáticas | 225 | 319 en Vitest, más 86 en el navegador y 11 mutantes, todos detectados |

En las 22 unidades que se auditan aquí hay 139 resultados: 131 con prueba y 8 citados. De ellos, 71 tienen demostración escrita por el laboratorio y 68 siguen una fuente.

## 2. Inventario de las unidades auditadas

| bloque | unidad | def. | resultados | estado de las pruebas | ej. | cex. | exp. | ejerc. | refs |
|---|---|---|---|---|---|---|---|---|---|
| VI | `fourier_l2` | 1 | 6 | 6 completas | 5 | 4 | 1 | 8 | 17 |
| VI | `nucleos` | 2 | 12 | 10 completas, 2 citados (Carleson, Kolmogorov) | 5 | 4 | 2 | 10 | 27 |
| VI | `transformada_l1` | 2 | 7 | 7 completas | 5 | 4 | 1 | 8 | 16 |
| VI | `plancherel` | 1 | 4 | 4 completas | 5 | 4 | 1 | 8 | 12 |
| VI | `dft` | 1 | 5 | 5 completas | 5 | 4 | 1 | 8 | 14 |
| VI | `distribuciones` | 3 | 6 | 6 completas | 5 | 4 | 1 | 8 | 20 |
| VIII | `complejos`, `holomorfas`, `cauchy`, `laurent`, `residuos`, `argumento` | 10 | 41 | 41 completas | 30 | 24 | 6 | 48 | 91 |
| VIII | `bromwich` | 1 | 9 | 7 completas, 2 citados (Stehfest, Talbot) | 5 | 4 | 2 | 11 | 18 |
| IX | `laplace_def` | 1 | 7 | 7 completas | 5 | 4 | 1 | 8 | 12 |
| IX | `laplace_prop` | 1 | 6 | 6 completas | 5 | 4 | 1 | 8 | 11 |
| IX | `laplace_edo` | 1 | 4 | 4 completas | 5 | 4 | 1 | 8 | 8 |
| X | `calor_ondas`, `green` | 3 | 12 | 9 completas, 2 citados, 1 condicionado | 10 | 8 | 2 | 17 | 23 |
| XI | `lti`, `muestreo`, `psd`, `hilbert_t` | 4 | 20 | 18 completas, 2 citados (Paley–Wiener, M. Riesz) | 20 | 16 | 4 | 33 | 39 |

Estas unidades se apoyan en otras que también se revisaron cuando una prueba dependía de ellas: Lebesgue, Fubini, convergencia uniforme y Hilbert.

## 3. Auditoría de Fourier

| tema | dónde | estado |
|---|---|---|
| Definición y convención | `tf-def`: $\hat f(\xi)=\int f(x)e^{-2\pi ix\xi}dx$ | Correcta y declarada. Ver H8 sobre la convivencia con la convención angular. |
| Existencia, espacios | $L^1$ (`tf-def`), $L^2$ (`pl-def`, `pl-extension`), $\mathcal S'$ (`dist-ft`) | $L^1$ y $L^2$ correctos; $\mathcal S'$ con hueco (H3). |
| Propiedades algebraicas, traslación, modulación, escala | `tf-reglas` | Fórmulas y signos verificados. |
| Derivación y multiplicación por $x$ | `tf-reglas` | Correctas con sus hipótesis ($f\in C^1$, $f'\in L^1$; $xf\in L^1$ con derivación bajo la integral). La condición $f\to0$ es redundante, se deduce de las demás, pero no es un error. |
| Convolución | `tf-convolucion` | Correcta (Tonelli y luego Fubini). |
| Inversión | `tf-inversion` | Correcta; un paso sin la referencia que usa (H11). |
| Transformada de la gaussiana | `tf-gauss` | **Hueco** en $\int e^{-\pi x^2}=1$ (H1). |
| Plancherel, extensión a $L^2$, unitariedad | `pl-plancherel`, `pl-extension`, `pl-unitario` | Pruebas correctas, pero dependen de `tf-gauss` (H1). |
| Parseval (series) | `fl-parseval`, `fl-completo` | Correcto. |
| Regularidad y decaimiento | `tf-rl`, `tf-reglas`, contraejemplos | La implicación «regularidad ⇒ decaimiento» se obtiene iterando `tf-reglas`. El recíproco no está, salvo Paley–Wiener citado. Es falta de profundidad, no un error. |
| Schwartz, distribuciones temperadas | `dist-prueba`, `dist-def`, `dist-ft` | Definiciones correctas; falta probar que $\mathcal F$ deja invariante $\mathcal S$ (H3). |
| Derivadas distribucionales, identidades | `dist-saltos`, `dist-xT`, `dist-tf-ejemplos`, `dist-poisson` | Correctas, condicionadas a H3; `dist-xT` es una prueba condensada (H14). |
| Fourier y operadores diferenciales; EDP | `tf-reglas`, `green`, `calor_ondas` | Correcto. `gr-representacion` depende del teorema de la divergencia, que está citado; así figura. |
| Incertidumbre | `pl-heisenberg` | Correcto en $\mathcal S$; la frase «basta con…» no está probada (H2). |

## 4. Auditoría de Laplace

| tema | dónde | estado |
|---|---|---|
| Transformada unilateral, orden exponencial, existencia | `ld-def`, `ld-existencia` | Correcto. |
| Transformada bilateral | — | **No existe en el currículo**; sólo en el laboratorio «Plano complejo» (H6). |
| Convergencia de la integral impropia; región de convergencia | `ld-semiplano` | El enunciado es correcto, pero la justificación del paso 2 no lo es (H4). |
| Linealidad, traslación en $t$ y en $s$ | `ld-reglas` (a), (b) | Correcto. |
| Escalamiento | — | No aparece como resultado; es de una línea. Falta menor. |
| Derivación e integración | `ld-reglas` (c), `lp-integral` | Correcto con sus hipótesis; ver H9 sobre cómo se invocan. |
| Convolución | `lp-convolucion` | Correcto (Tonelli sobre $\{0\le\tau\le t\}$). |
| Analiticidad, derivadas | `ld-analitica` | Correcto (Morera, convergencia uniforme). |
| Unicidad (Lerch) | `ld-lerch` | Correcto. |
| Polos y comportamiento temporal | `br-residuos`, `br-heaviside`, `le-bibo` | Ver H5 y H7. |
| Fórmula de Bromwich | `br-formula`, `br-arco` | Correctas. El lema del arco vale para todo $p>0$ gracias a Jordan. El paso 3 de `br-formula` remite a «la misma prueba» (H10). |
| **Valor inicial y final** | `lp-valores` | **Con hipótesis explícitas y contraejemplo** ($\sin t$; $\frac1{s(s-1)}$ en `laplace_edo`). No se presentan como reglas universales en ninguna parte: la plantilla de examen pide polos en $\operatorname{Re}s<0$ y el widget avisa cuando $f(\infty)$ no existe. Detalles menores en H9 y H15. |
| EDO, condiciones iniciales | `le-metodo` | Correcto: justifica el método para entradas de orden exponencial (Grönwall). |
| Sistemas, transferencia, estabilidad, respuesta al impulso | `le-transferencia`, `le-bibo`, `le-hurwitz3`, `le-segundo`, `lt-*` | `le-bibo` tiene un problema de enunciado (H5) y un paso condensado (H7). El resto es correcto. |
| Relación con Fourier | `ld-fourier` | Correcta para la unilateral, con la convención declarada. |

## 5. Revisión de demostraciones

En los 139 resultados auditados **no se encontró ningún resultado falso con las hipótesis tal como el laboratorio usa los términos**. Se encontraron pruebas con un paso no justificado, un enunciado ambiguo que con la lectura estándar de un término da un enunciado falso, y citas que no cubren el paso donde se usan.

En cada prueba se señala el **primer paso inválido**:

| hallazgo | prueba | primer paso inválido | por qué |
|---|---|---|---|
| H1 | `tf-gauss` | paso 1 | $\int e^{-\pi x^2}=1$ se justifica «con Fubini y coordenadas polares». El cambio a polares (jacobiano) no está demostrado en el laboratorio: aparece sólo como *ejemplo* en `fubini.ts`. |
| H2 | `pl-heisenberg` | paso 3, con las hipótesis debilitadas | La hipótesis dice que basta con $\psi,x\psi,\psi'\in L^2$, pero el paso 3 usa `tf-reglas`, que exige $\psi\in C^1$ y $\psi'\in L^1$. En $\mathcal S$ la prueba es correcta. |
| H3 | `dist-ft` (definición) | — | Define $\hat T$ con $\langle T,\hat\varphi\rangle$ suponiendo que $\varphi\in\mathcal S\Rightarrow\hat\varphi\in\mathcal S$ con $\mathcal F$ continua; eso no está probado. |
| H4 | `ld-semiplano` | paso 2 | Integra por partes con $f\in L^1_{loc}$ invocando el teorema fundamental del cálculo de *Riemann* y que «$\varphi$ es absolutamente continua». El teorema fundamental de Lebesgue no está en el laboratorio. |
| H5 | `le-bibo` | enunciado | «racional propia» sin precisar el grado. Con la lectura estándar (grado de $P\le$ grado de $Q$), $H=1+\frac1{s+1}$ da $h=\delta+e^{-t}$: el sistema es estable y $h\notin L^1$ como función, así que (i) es falso. Además el paso 3 necesita $|H|\le M|s|^{-p}$. |
| H7 | `le-bibo` | paso 4 | «El término dominante no tiende a $0$, luego $h\notin L^1$»: no tender a $0$ no impide estar en $L^1$. |
| H10 | `br-formula` | paso 3 | «Dini en $\mathbb R$, misma prueba que en el círculo». En $\mathbb R$, el término constante exige la integral de Dirichlet $\int_0^\infty\frac{\sin v}v\,dv=\frac\pi2$, que sólo converge condicionalmente y que en el laboratorio sólo aparece como ejemplo (`re-series`). |
| H12 | `lt-ideal` | paso 1 | Cita la inversión en $L^1$ para una $h$ que la propia proposición prueba que no está en $L^1$. El cálculo es correcto como inversa en $L^2$ (`pl-unitario`). |

Puntos que se pidió revisar y se encontraron bien justificados:

- **Intercambios de derivación e integración:** `tf-reglas`, `ld-analitica`, `cl-derivar`.
- **Convergencia dominada:** `tf-basicas`, `ld-limite`, `lp-valores` y el paso 2 de la inversión.
- **Convergencia en norma:** `pl-extension` y `pl-unitario`.
- **Integración compleja:** `br-arco`, con la desigualdad de Jordan y la estimación ML.
- **Coherencia entre unidades:** no hay pruebas que dependan de resultados todavía no establecidos. Lo comprueba el test de integridad, que exige que todo lo usado esté entre los prerrequisitos.

## 6. Auditoría de los experimentos numéricos

Los 20 experimentos de estas unidades declaran las hipótesis del cálculo, lo que se espera ver, una conclusión válida y «lo que la simulación no permite concluir». La comprobación estructural se hizo sobre el currículo.

| experimento | métrica de error | interpretación | estado |
|---|---|---|---|
| Inversión numérica (Talbot, Gaver–Stehfest, Gaver, Bromwich) | error máximo en cuatro instantes, con y sin ruido | Distingue teorema, observación y cita. Gaver (`br-gaver`) y la amplificación del ruido (`br-amplificacion`) están demostrados; las tasas de Talbot y Stehfest están citadas y se presentan así; el carácter mal planteado está demostrado (`br-mal-puesto`). | Correcto. Auditado a fondo en XIII-C. |
| Bromwich truncada frente a residuos | error puntual | La integral es condicionalmente convergente y Gibbs aparece en los saltos; está en el texto y en un contraejemplo. | Correcto. |
| Modos de convergencia de Fourier | normas $L^2$ (exacta por Parseval), $L^1$, supremo, puntual | Los órdenes observados se presentan como compatibles con la teoría, no como prueba. | Correcto. |
| DFT, FFT, aliasing, fuga | errores contra fórmulas cerradas | Las 86 pruebas en el navegador incluyen FFT contra DFT, lóbulos, ENBW y festoneo de ventanas, y aliasing. | Correcto. |
| Muestreo y ventanas | — | La cota de fuga está demostrada (`mu-ventana`); el nivel del primer lóbulo de Hann se declara medido, no deducido. | Correcto. |
| Estudio de malla en 2D | máximo nodal, $L^2$ discreta, $L^2$ y $H^1$ | Tras XIV-C, el orden de la membrana está demostrado en $L^2$ discreta y se declara sólo observado en la norma del máximo. | Correcto. |
| Welch, Hilbert, Plancherel truncado | — | Declaran sus límites. | Correcto. |

**Sin hallazgos críticos ni altos.** Riesgo residual: los experimentos comparan con fórmulas exactas implementadas en el mismo código. Para la membrana y Mercer, XIV-C añadió implementaciones independientes; para los demás la independencia es parcial.

## 7. Auditoría bibliográfica

| fuente pedida | situación |
|---|---|
| Stein y Shakarchi | En la biblioteca. Las 25 referencias que decían «demuestra» se revisaron pasaje por pasaje en XIV-B. Dos se corrigieron: la fórmula de Fejér es un ejercicio y la ortonormalidad está en la p. 77, sólo observada. |
| Schiff | En la biblioteca. Revisada en XIV-B. **No demuestra la inversión de Fourier** (su teorema A.14 remite a Jerri), así que su prueba de Bromwich es una reducción. |
| Oppenheim (y Willsky) | *Signals and Systems*, en la biblioteca, revisado; sus argumentos son derivaciones formales. **Oppenheim y Schafer** (*Discrete-Time Signal Processing*) no está citado ni disponible. |
| Kreyszig | Dos obras distintas. *Matemáticas avanzadas para ingeniería*: escaneada, en la biblioteca. *Introductory Functional Analysis*: externa, no disponible; se clasificó por su contenido conocido y figura como «externa». |
| Folland | Citado en 8 unidades como referencia externa; no está en la biblioteca, así que no se verificaron páginas. |
| Rudin | Sólo se nombra en la ruta de estudio del citado `lti-paley-wiener`; no hay ninguna referencia a él. |
| Evans, Titchmarsh, Zygmund, Doetsch | No citados ni disponibles. Doetsch aparece sólo de forma indirecta, en las remisiones de Schiff y en una nota de `ld-analitica`. |

Clasificación de las 201 referencias de resultados de estas unidades, según el criterio del encargo:

| categoría | número |
|---|---|
| se consultó el texto y se verificó la página | 172 (88 «demuestra», 17 «deriva», 10 «enuncia», 5 «ejercicio», 52 «relacionado») |
| sólo se verificó el capítulo o la sección (índice) | 6 |
| sólo hay una referencia bibliográfica general («externa») | 23 |
| demostración propia del laboratorio | 71 de los 139 resultados |

Resultados avanzados citados sin demostración (los 8 de estas unidades): Paley–Wiener, M. Riesz, Carleson, Kolmogorov, Talbot, Gaver–Stehfest, Tychonoff (unicidad del calor en $\mathbb R$) y el teorema de la divergencia. Cada uno tiene versión, prerrequisitos que faltan y ruta de estudio, y su referencia es «externa», sin página. Mercer dejó de estar citado en XIV-C.

## 8. Conexiones entre ambas transformadas

| conexión | estado |
|---|---|
| Laplace unilateral = Fourier de la señal amortiguada | `ld-fourier`: demostrada, con la convención declarada. |
| Cuándo Fourier se obtiene de Laplace | Implícito: si $\sigma_a<0$, $F(i\omega)$ es la transformada de Fourier. No hay un enunciado explícito. Falta menor. |
| Región de convergencia y existencia | Unilateral: demostrado (`ld-semiplano`, `ld-existencia`). Bilateral: no está (H6). |
| Polos, decaimiento y estabilidad | `le-bibo`, `br-residuos`, `edo-estabilidad`: correctos en lo esencial, con H5 y H7. |
| Interpretación como operadores | `lt-convolucion` (todo sistema LTI acotado en tiempo discreto es una convolución) y `lt-autofunciones`. El análogo en tiempo continuo se remite, honestamente, al teorema del núcleo de Schwartz. |
| EDO y EDP | `le-metodo`, `calor_ondas`, `green`: correctos. |
| Convolución y producto en ambos dominios | `tf-convolucion` y `lp-convolucion`: correctos. La versión distribucional ($\delta*f=f$) se usa sin prueba (H13). |

Conexiones afirmadas pero insuficientemente justificadas: la convención (H8), la bilateral (H6) y la convolución distribucional (H13).

## 9. Evaluación pedagógica

- **Progresión:** todas las unidades tienen la secuencia pedida (motivación, prerrequisitos, definiciones, resultados con pruebas, ejemplos, contraejemplos, experimentos, ejercicios y conexiones). El modelo de datos la impone y la interfaz la muestra en ese orden. La «intuición» va en la motivación y en las interpretaciones de cada definición, no en una sección propia.
- **Laboratorios interactivos:** «Señales», «Convolución», «Sistemas» y «Constructor» calculan y comparan con fórmulas cerradas o con integradores independientes, y explican qué se compara. **«Plano complejo» enuncia un teorema sin prueba ni respaldo en el currículo** (causalidad y estabilidad mediante la región de convergencia, `PlanoComplejo.tsx:122`): es el único sitio donde un laboratorio afirma un resultado que el currículo no contiene (H6).
- **Reconstrucción de demostraciones:** existe desde XIII-E para toda prueba de tres o más pasos.
- **Dónde convendría más trabajo:**
  - ejercicios que pidan justificar hipótesis en los teoremas de valor inicial y final (hay uno de cálculo y contraejemplos, pero ninguno de «demuestra que aquí no aplica»);
  - la convención de Fourier (convertir resultados entre $\xi$ y $\omega$);
  - estabilidad con $H$ no estrictamente propia;
  - un ejercicio que haga el cálculo de la gaussiana sin coordenadas polares.

## 10. Errores y riesgos encontrados

Clasificación del encargo: **crítico** (error matemático o resultado falso), **alto** (hipótesis insuficientes, justificación incompleta o referencia incorrecta), **medio** (profundidad o explicación débil), **bajo** (notación o presentación).

**No hay hallazgos críticos.** H5 es el más cercano: es falso con la lectura estándar del término «propia» y verdadero con la que el laboratorio usa en otro lugar.

| id | gravedad | archivo y ubicación | resultado | problema | corrección recomendada | dependencias |
|---|---|---|---|---|---|---|
| H1 | **alto** | `transformada_l1.ts:60`, paso 1 | `tf-gauss` | $\int e^{-\pi x^2}=1$ depende de un cambio a polares no demostrado | Sustitución $y=xt$ con Tonelli: $I^2=4\int_0^\infty\!\int_0^\infty xe^{-\pi x^2(1+t^2)}dx\,dt=\frac2\pi\int_0^\infty\frac{dt}{1+t^2}=1$ | `tf-inversion`, `pl-*`, `green`, `calor_ondas` (toda la teoría en $L^2$) |
| H2 | **alto** | `plancherel.ts:58`, hipótesis | `pl-heisenberg` | «basta: $\psi,x\psi,\psi'\in L^2$…» no está probado | Quitar el «basta» o probar la regla de la derivada en $L^2$ | ninguna |
| H3 | **alto** | `distribuciones.ts:35` | `dist-ft` | presupone $\mathcal F(\mathcal S)=\mathcal S$ con continuidad | Proposición nueva: $x^j\partial^k\leftrightarrow\partial^j\xi^k$ con `tf-reglas`, más la inversión. Alternativa: marcarla como citada | `dist-tf-ejemplos`, `dist-poisson`, `hilbert_t` |
| H4 | **alto** | `laplace_def.ts:39`, paso 2 | `ld-semiplano` | integración por partes con el teorema fundamental de Riemann para $f\in L^1_{loc}$ | Obtenerla con Fubini: $w\int_0^Te^{-wt}\varphi\,dt=\int_0^Tg(\tau)(e^{-w\tau}-e^{-wT})d\tau$ | región de convergencia, `ld-lerch` (indirectamente) |
| H5 | **alto** | `laplace_edo.ts:39`, enunciado | `le-bibo` | «racional propia» ambiguo; con grado de $P$ igual al de $Q$, (i) es falso | «Estrictamente propia (grado de $P$ < grado de $Q$)», o tratar aparte el término directo $c\,\delta$ | `lt-bibo`, ejercicios y plantilla de examen de estabilidad |
| H6 | **alto** | `PlanoComplejo.tsx:122`; currículo | bilateral y región en franja | teorema enunciado en un laboratorio sin prueba ni unidad que lo respalde | Definición y resultados de la bilateral (región = franja, unicidad dada la región, Fourier si la franja contiene el eje imaginario), o rotular el texto del laboratorio como «sin demostración en el laboratorio» | laboratorio «Plano complejo» |
| H7 | medio | `laplace_edo.ts:39`, paso 4 | `le-bibo` | «no tiende a 0 ⇒ no está en $L^1$» es insuficiente | Si $h\in L^1$, $H$ es continua y acotada en $\operatorname{Re}s\ge0$: contradice un polo allí | — |
| H8 | medio | `lti.ts:48`, `lti.ts:56`; `bromwich.ts` | convenciones | conviven $e^{-2\pi ix\xi}$ y $e^{-i\omega t}$, con citas cruzadas sin el cambio de escala | Proposición de convenciones ($\mathcal F_\omega f(\omega)=\hat f(\omega/2\pi)$, $\int|\mathcal F_\omega f|^2=2\pi\|f\|_2^2$, inversa con $\frac1{2\pi}$) y citarla | `lt-autofunciones`, `lt-ideal`, `br-formula` |
| H9 | medio | `laplace_prop.ts:60`, paso 2 | `lp-valores` (valor final) | invoca `ld-reglas`, que pide $f'$ de orden exponencial; sólo se supone $f'\in L^1$ | Relajar `ld-reglas` (c), cuya prueba sólo usa el orden de $f$ | — |
| H10 | medio | `bromwich.ts:30`, paso 3 | `br-formula` | «misma prueba que en el círculo» oculta la integral de Dirichlet | Lema de la integral de Dirichlet (por ejemplo, con $\int_0^\infty e^{-xt}dx=\frac1t$ y Fubini sobre $[0,R]\times(0,\infty)$) y Dini en $\mathbb R$ con los pasos escritos | `br-residuos`, `br-heaviside`, `le-*` |
| H11 | medio | `transformada_l1.ts:83`, paso 4 | `tf-inversion` | «una subsucesión converge c.t.p.» sin citar el resultado | Citar `lp-riesz-fischer`: su enunciado incluye que de la convergencia en $L^p$ se extrae una subsucesión que converge c.t.p. (hay que añadir `lp` a los prerrequisitos de la unidad si no está entre sus ancestros) | — |
| H12 | medio | `lti.ts:56`, paso 1 | `lt-ideal` | cita la inversión en $L^1$ para una $h\notin L^1$ | Citar `pl-unitario` | — |
| H13 | medio | `laplace_prop.ts:52`, paso 3 | `lp-delta` | «teorema de convolución en sentido distribucional» sin prueba | Enunciarlo como coherencia formal, o probar $\delta*f=f$ para $f$ continua | `le-transferencia` (respuesta al impulso) |
| H14 | bajo | `distribuciones.ts:63`, paso 1 | `dist-xT` | que $\theta\in\mathcal S$ se afirma con una frase | Escribir las cotas de las derivadas | — |
| H15 | bajo | `laplace_prop.ts:60`, conclusión | `lp-valores` | «regla práctica: polos de $sF$ en $\operatorname{Re}s<0$» sin decir «para $F$ racional» | Añadir la condición | — |
| H16 | bajo | `laplace_def.ts` | escalamiento | $\mathcal L[f(at)](s)=\frac1aF(s/a)$ no figura | Añadirlo a `ld-reglas` | — |
| H17 | **alto** | `bromwich.ts:47` y `:55` | `br-residuos`, `br-heaviside` | concluyen «$f(t)=\sum\operatorname{Res}$» sin decir de qué $f$ se habla; la prueba usa las hipótesis de `br-formula`, que no aparecen | Enunciar las hipótesis sobre $f$ (y, en Heaviside, que esa $f$ existe y es única) | `le-bibo`, `le-segundo` |

Riesgos que no son errores:

1. **Profundidad desigual en $\mathcal S'$.** Las identidades distribucionales son correctas, pero descansan en H3.
2. **Dependencia de fuentes no disponibles:** Folland, Kreyszig FA, Mallat y Brezis. Sus clasificaciones no se pudieron contrastar con el texto.
3. **Experimentos.** Son correctos como ilustración, pero la mayoría compara con fórmulas del mismo código.

## 11. Priorización de correcciones

1. **H1 (gaussiana).** Es la base de inversión y Plancherel; la corrección es corta y no cambia ningún enunciado.
2. **H5 y H7 (estabilidad).** Es el único enunciado falso con una lectura razonable; afecta a ejercicios y exámenes.
3. **H4 (región de convergencia).** Es una justificación inválida en un resultado de base; la corrección con Fubini es corta.
4. **H3 (Schwartz)** y **H10 (Dirichlet).** Sostienen toda la teoría de distribuciones y la fórmula de Bromwich, y necesitan un resultado nuevo cada una.
5. **H2, H8, H9, H11, H12, H13.** Ajustes de hipótesis, convenciones y citas.
6. **H6 (bilateral).** Decidir entre añadir los resultados o rotular el laboratorio. El encargo dice que no se amplíe el temario, así que la opción mínima es rotular.
7. **H14 a H16.** Presentación.

## 12. Plan de implementación

Queda pendiente de aprobación; no se ha tocado código.

| fase | contenido | archivos | verificación |
|---|---|---|---|
| A | H1, H4, H11, H12: correcciones de prueba que no cambian enunciados | `transformada_l1.ts`, `laplace_def.ts`, `lti.ts` | test de integridad; test de dependencias que impida que `tf-gauss` use resultados sin probar; KaTeX |
| B | H5, H7, H9, H15, H16: enunciados de Laplace y estabilidad | `laplace_edo.ts`, `laplace_prop.ts`, `laplace_def.ts`, plantillas de examen | test numérico de $H=1+\frac1{s+1}$ como contraejemplo de la versión ambigua; revisar los ejercicios afectados |
| C | H3 y H10: dos lemas nuevos (invariancia de $\mathcal S$, integral de Dirichlet y Dini en $\mathbb R$) | `distribuciones.ts`, `bromwich.ts` o `transformada_l1.ts` | cadena completa de `dist-ft` y `br-formula`; comprobación numérica de la integral de Dirichlet |
| D | H2, H8, H13, H14: hipótesis, convenciones, coherencia distribucional | `plancherel.ts`, `lti.ts`, `laplace_prop.ts`, `distribuciones.ts` | revisión de las citas cruzadas con un test que compruebe que las unidades en convención angular citan la proposición de convenciones |
| E | H6: rótulo en «Plano complejo», o resultados de la bilateral si se aprueba ampliar | `PlanoComplejo.tsx` | prueba en el navegador |

Cada fase terminará con los recuentos actualizados, los tests, la mutación, el recorrido en el navegador y un informe de siete puntos, como en las fases anteriores.

---

## Registro de correcciones (aprobadas el 29 de diciembre de 2026)

### Fase A · H1, H4, H11, H12 (sin cambiar enunciados)

- **H1.** Lema nuevo `tf-integral-gauss`: $\int e^{-\pi x^2}=1$ con el cambio $y=xt$ en una variable (teorema fundamental y regla de la cadena en $[0,R]$, convergencia monótona) y Tonelli, sin coordenadas polares. `tf-gauss` lo usa. Test: ninguna justificación del currículo invoca coordenadas polares; comprobación numérica de las tres identidades del lema.
- **H4.** `ld-semiplano`: la continuidad de $\varphi$ sale de la convergencia dominada y la «integración por partes», de Fubini en el triángulo $0\le u\le t\le T$. Ya no usa resultados de Riemann (test), y la identidad se comprueba con $g(u)=u^{-1/2}$, integrable pero sin primitiva de Riemann en $[0,T]$.
- **H11.** `tf-inversion` cita `lp-riesz-fischer` para la subsucesión que converge c.t.p.
- **H12.** `lt-ideal` calcula $h$ como transformada inversa en $L^2$ (`pl-unitario`), no con la inversión en $L^1$.

**Nota.** H17 estaba en el borrador de trabajo de la auditoría, pero se omitió por error en la tabla del diagnóstico entregado. Se añadió al detectarlo, antes de la fase B, y se corrigió en ella.

### Fase B · H5, H7, H9, H15, H16, H17 (enunciados de Laplace y estabilidad)

- **H5.** `le-bibo` exige que $H$ sea racional **estrictamente** propia. Añade el caso de grados iguales: $H=c+H_0$ y $h=c\,\delta+h_0$, que es estable si y sólo si $h_0\in L^1$, aunque $h\notin L^1$. El término se unificó en la fórmula de Heaviside, en un ejercicio y en el laboratorio «Constructor»; en Nyquist, «propia» en sentido amplio es correcto y se mantuvo. El ejercicio de estabilidad tiene una opción nueva con grados iguales.
- **H7.** El paso «no tiende a 0, luego no está en $L^1$» se sustituyó por el argumento correcto: si $h\in L^1$, la transformada está acotada por $\|h\|_1$ en $\operatorname{Re}s>0$ y coincide con $P/Q$ (teorema de identidad), lo que es incompatible con un polo de parte real $\ge0$.
- **H9.** `ld-reglas` (c) sólo exige orden exponencial de $f$; la de $f'$ sólo da convergencia absoluta. `lp-valores` la invoca justificando que $f$ está acotada.
- **H15.** La regla práctica del valor final dice «para $F$ racional».
- **H16.** Regla de escala $\mathcal L[f(at)](s)=\frac1aF(s/a)$ en `ld-reglas` (d).
- **H17.** `br-residuos` y `br-heaviside` enuncian las hipótesis sobre $f$.
- Tests: comprobación de texto de cada cambio; el sistema $H=\frac{s+2}{s+1}$ con una entrada acotada adversaria da salida acotada por $|c|+\|h_0\|_1=2$; comprobación numérica de la regla de escala.

### Fase C · H3 y H10 (tres lemas nuevos)

- **H3.** `dist-schwartz`: si $\varphi\in\mathcal S$, entonces $\hat\varphi\in\mathcal S$, con $\sup|\xi^k\hat\varphi^{(j)}|\le(2\pi)^{-k}\|\partial^k[(2\pi x)^j\varphi]\|_1$; de ahí la continuidad en $\mathcal S$ y, con la inversión, la biyectividad. `dist-tf-ejemplos` y `dist-poisson` lo citan. Referencia complementaria verificada en el PDF: Stein–Shakarchi, cap. 5, teorema 1.3 (p. 137) y corolario 1.10 (p. 142). La cita se escribió primero con sección y páginas equivocadas (§1.3, pp. 140–142) y se corrigió antes de publicar.
- **H10.** `tf-dirichlet-integral`: $\left|\int_0^R\frac{\sin v}v\,dv-\frac\pi2\right|\le\frac2R$, con $\frac1v=\int_0^\infty e^{-vt}dt$ y Fubini en $[0,R]\times(0,\infty)$. `tf-dini-recta`: criterio de Dini en $\mathbb R$ con los tres términos escritos (Dini y Riemann–Lebesgue cerca y lejos de $0$, Dirichlet para la constante). `br-formula` lo usa en lugar de «la misma prueba que en el círculo».
- Tests: la cota de las seminormas con $\varphi=xe^{-\pi x^2}$ y su transformada exacta; la cota $\frac2R$ de Dirichlet para $R$ entre 1 y 400; Dini en la recta en un pico lipschitziano, con error $\le\frac2{\pi R}$, y en un salto, donde da el promedio $\frac12$.

### Fase D · H2, H8, H13, H14

- **H2.** `pl-heisenberg` pide $\psi\in\mathcal S$. La conclusión explica que la versión en $L^2$ con $x\psi,\xi\hat\psi\in L^2$ necesita la regla de la derivada para derivadas débiles, que el laboratorio no demuestra.
- **H8.** Proposición `pl-convenciones` (en la unidad de Plancherel, porque usa Plancherel): $\mathcal F_\omega f(\omega)=\hat f(\omega/2\pi)$, convolución, inversa con $\frac1{2\pi}$, Plancherel con $2\pi$ y derivada con $i\omega$. La citan `lt-autofunciones`, `lt-ideal` y `br-formula`. `bromwich` declara `plancherel` como prerrequisito: el test de integridad lo exigió. Un test comprueba que todo resultado que escribe $e^{\pm i\omega t}$ y usa una unidad de Fourier cita el diccionario, y que esa comprobación no está vacía.
- **H13.** `lp-delta`: «$h*\delta=h$» queda como notación, y lo demostrado es la versión con pulsos, $(h*p_\varepsilon)(t)\to h(t)$ para $h$ continua. Test numérico con error $\le\sup|h'|\,\varepsilon$.
- **H14.** `dist-xT`: paso nuevo con las cotas de las derivadas de $\theta$ (derivación bajo la integral cerca de $0$ y Leibniz lejos).

### Fase E · H6

- «Plano complejo» lleva un aviso antes del enunciado sobre la transformada bilateral. Dice que ese material no está demostrado en el laboratorio y señala lo que sí lo está: la región de convergencia unilateral, la relación con Fourier y el criterio de los polos. El rótulo «Teorema» pasa a «Enunciado … sin demostración aquí», restringido a transformadas estrictamente propias. Se comprobó en el navegador (nivel teórico) y un test vigila el orden aviso-enunciado. No se amplió el temario con la bilateral, como pedía el encargo.

### Cierre

| | antes de la auditoría | después |
|---|---|---|
| resultados | 330 | 335 (5 nuevos: integral gaussiana, integral de Dirichlet, Dini en la recta, invariancia de $\mathcal S$, convenciones) |
| con prueba completa | 317 | 322 |
| con la cadena completa hasta los axiomas | 315 | 320 |
| tests | 319 | 345, con mutación 11 de 11 y las 50 unidades recorridas en el navegador sin errores |
| hallazgos abiertos | 17 | 0 |

Quedan fuera, como se decidió: la teoría de la transformada bilateral (sólo el aviso) y la regla de la derivada en $L^2$ (la conclusión de Heisenberg lo dice). Tampoco se demuestra la invariancia de la integral de Lebesgue por escalado: la regla de dilatación la usa y se apoya en ella sin un teorema propio. No es un error, pero queda sin demostrar.

### Después del cierre · huecos anotados

- **Invariancia de la integral.** Teorema `leb-invariancia`: $\int f(\delta x+a)\,dx=|\delta|^{-1}\int f$ para $f\in L(\mathbb R)$, probado capa por capa (escalonadas, medida cero, superiores, $L$). Lo citan los cinco pasos que la usaban sin teorema: la regla de dilatación, los teoremas de convolución en $\mathbb R$ y en el plano, el diccionario de convenciones y la fuga de las ventanas. Apostol (teorema 10.17, pp. 320–321, verificado en el PDF) describe el procedimiento y omite los detalles: «deriva».
- **Regla de la derivada en $L^2$.** Proposición `dist-derivada-L2`: si $\psi,\psi'\in L^2$, con derivada distribucional, entonces $\mathcal F(\psi')=2\pi i\xi\,\mathcal F\psi$. Se prueba con Parseval contra $\mathcal S$ y la unicidad de las distribuciones regulares. Comprobado con $\psi=e^{-|x|}$, que no es $C^1$. Heisenberg sigue enunciado en $\mathcal S$; su conclusión dice ahora con precisión qué falta para la versión general (el paso 1, por aproximación).
- **Corrección de un error de proceso.** El commit de la fase E (`2b49e40`) se publicó con un error de `tsc` en su test (usaba `fs` sin tipos de Node): se comprobó el tipado antes de añadir ese test y no después. Ahora el test usa una importación `?raw` de Vite y `tsc` pasa.

Estado: 337 resultados, 324 con prueba completa, 322 con cadena completa; 348 tests; mutación 11 de 11; 50 unidades sin errores en el navegador.

### Heisenberg en $L^2$

- `dist-primitiva`: si $\psi\in L^1_{loc}$ tiene derivada distribucional $g\in L^1_{loc}$, entonces $\psi=c+\int_0^xg$ c.t.p. Se prueba con Fubini y con la descomposición $\varphi=(\int\varphi)\theta+\chi'$.
- `dist-heisenberg-L2`: el principio de incertidumbre para $\psi,x\psi,\psi'\in L^2$, sin suponer $\psi\in\mathcal S$. La integración por partes se justifica con Fubini en el cuadrado y en el triángulo, y los términos de borde se anulan sobre una sucesión $R_n\to\infty$ porque $|x||\psi|^2\in L^1$. El caso de igualdad sólo se demuestra en $\mathcal S$, y así se dice.
- La nota de `pl-heisenberg` decía «$\xi\hat\psi\in L^2$»; ahora dice «derivada distribucional $\psi'\in L^2$», la hipótesis demostrada. La equivalencia con $\xi\hat\psi\in L^2$ necesitaría la dirección recíproca de la regla en $L^2$, que no se prueba.
- Test con $\psi=e^{-|x|}$ (fuera de $\mathcal S$): producto $\frac1{8\pi^2}\ge\frac1{16\pi^2}$, e identidad $1=-2\operatorname{Re}\int x\psi'\bar\psi$.

Estado: 339 resultados, 326 con prueba completa, 324 con cadena completa; 350 tests; mutación 11 de 11; 50 unidades sin errores en el navegador.
