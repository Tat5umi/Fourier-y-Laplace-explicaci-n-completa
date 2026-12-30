# Fase XIII-A: auditoría matemática de las 50 unidades

Fecha: 8 de diciembre de 2026. Punto de partida: commit `bacb525`.

## 0. Qué se revisó y qué no

**Revisado, unidad por unidad, leyendo el texto completo** (las 50 unidades, volcadas desde el código a texto plano para leerlas sin la interfaz):

- las 93 definiciones (enunciado);
- los 292 resultados (enunciado, hipótesis, conclusión y cada uno de los 944 pasos de prueba con su justificación);
- los 200 contraejemplos y los 250 ejemplos (enunciado y solución);
- los 400 ejercicios (enunciado, clave del corrector y solución);
- los textos de los 50 experimentos (hipótesis, resultado esperado, qué se puede y qué no se puede concluir).

**Recalculado de forma independiente** (Python, SciPy): todas las claves numéricas no triviales. Entre ellas están el autovalor negativo del problema de Robin (λ = −3,93892), las raíces de s³ + s² + s + 2, λ₁ = 14,3377 para −((1+x)y′)′, u(½; 0,1) = 0,47449, Si(π), el lóbulo de Hann (−31,47 dB), erf(½), el error cuadrático de Taylor frente a la proyección para eˣ y el número de iteraciones de cos x = x.

**No revisado en esta fase** (queda para las fases que lo nombran):

- las pistas de los ejercicios y de los pasos (`hintConcept`, `hintTech`) → XIII-E;
- los textos de motivación, conexiones y notación (sólo se buscaron referencias cruzadas obsoletas);
- el código de los experimentos y de los algoritmos numéricos → XIII-C, XIII-D y XIII-F;
- las 630 referencias bibliográficas una por una → XIII-F.

**Límite del método.** La revisión es una lectura matemática paso a paso hecha por un solo revisor. No es una verificación formal. Que una prueba figure aquí como «sin hallazgos» significa que cada paso es válido al nivel de detalle con que está escrito y que usa resultados enunciados antes. No significa que esté demostrada en un asistente de pruebas.

## 1. La distinción que pedía el informe: referencia verificada ≠ resultado demostrado

El «78 % de referencias con enunciado y página comprobados» mide otra cosa. Dice que la cita apunta al lugar correcto del libro. No dice que la prueba del laboratorio sea correcta ni que esté completa. Son dos ejes independientes:

| Procedencia del resultado | Referencia propia comprobada en el texto | Sólo índice | Sólo externa | Sin referencia propia |
|---|---|---|---|---|
| `libro` (168) | 164 | 2 | 1 | 1 |
| `laboratorio` (124) | 65 | 7 | 25 | 27 |

Los 124 resultados «de laboratorio» tienen pruebas escritas para el laboratorio. Para ellos, ninguna referencia respalda la prueba concreta: su corrección depende sólo de la revisión. 27 no tienen referencia propia.

**Estado de las pruebas tras esta revisión** (eje nuevo, independiente del bibliográfico):

| Estado | Número | Qué significa |
|---|---|---|
| Axioma | 1 | `r-completitud` (axioma del supremo) |
| Completa respecto del currículo | 276 | cada paso se justifica con definiciones o resultados ya probados en el laboratorio |
| Condicionada a resultados citados | 9 | la prueba es válida, pero apoya un paso en un resultado que el laboratorio no prueba |
| Condensada | 5 | algún paso se afirma sin la justificación que necesita |
| Parcial | 1 | reduce el resultado a otro que no se prueba (`nu-jordan`) |

**Cadena completa.** Un resultado con prueba propia completa puede usar otro cuya prueba no lo es. Siguiendo las dependencias declaradas (`uses`) hasta los axiomas, **185 de 292** resultados tienen toda su cadena probada en el laboratorio. Es una cota superior: si faltara alguna dependencia declarada, la cifra real sería menor.

Las lagunas de la base de Lebesgue son las que más pesan:

| Laguna | Resultados cuya cadena la atraviesa |
|---|---|
| `leb-L-bien` | 84 |
| `cl-levi` | 78 |
| `fub-cortes` | 47 |
| `fub-tonelli` | 36 |
| `ca-homotopia` | 24 |
| `lp-holder` | 17 |

Las condicionadas, las condensadas y la parcial están en la sección 3.2. El código no registraba este estado: ése es el hallazgo sistémico más importante (A-1).

## 2. Hallazgos por gravedad

### Crítico (resultado incorrecto)

**C-1 · convergencia_lebesgue · ejercicio `cl-e2`.** La clave marca como correcta la opción «x^{−1/2}·sin(nx)» en la pregunta «¿en qué sucesiones se puede aplicar convergencia dominada?». sin(nx) no converge en casi ningún punto, así que falta la hipótesis fₙ → f c.t.p. Que ∫₀¹ x^{−1/2} sin(nx) dx → 0 es cierto, pero por Riemann–Lebesgue, no por convergencia dominada. Un estudiante que razona bien era marcado como erróneo.

### Alto (hipótesis omitida o justificación insuficiente)

**A-1 · sistémico · estado de las pruebas.** 291 de 292 resultados tienen un objeto `proof`, y la interfaz los presenta todos igual. No había forma de distinguir una prueba completa de una que cita un lema sin probarlo o que reduce el resultado a otro.

**A-2 · nucleos · `nu-jordan`.** La «prueba» reduce a funciones monótonas y cita sin probarlos Apostol 11.8 y el segundo teorema del valor medio (Bonnet). Tampoco prueba la versión uniforme. El texto lo admite, pero el sistema la cuenta como demostración.

**A-3 · bloque IV · base de la integral de Lebesgue condicionada.** Seis pasos fundamentales se apoyan en lemas de Apostol que el laboratorio cita y no prueba:

- 10.6: aditividad de la integral en U(I);
- 10.19: aproximación de f ∈ L(I) por superiores;
- 10.23: Levi para superiores;
- 10.35: una medible dominada por una integrable es integrable;
- 7.47: J_ε es cerrado;
- 15.3: caracterización de la medida cero en ℝ².

Los resultados afectados son `leb-L-bien`, `cl-levi`, `mz-criterio`, `fub-cortes`, `fub-tonelli` y `lp-holder`, y a través de ellos todo lo que se construye sobre Levi y Fubini.

**A-4 · green · `gr-representacion` (y `gr-dirichlet`, `gr-semiplano` por herencia).** Usa el teorema de la divergencia, que el currículo no contiene: «se supone». Es un prerrequisito que falta.

**A-5 · wavelets · ejercicio `wv-e7`.** Pide probar que ψ ∈ L¹, con primer momento finito y ∫ψ = 0, es admisible. Falta la hipótesis ψ ∈ L², que la propia definición de admisible exige: tal como estaba, el ejercicio pedía probar una propiedad definida sólo para funciones de L² sin suponer que ψ lo es. Además, la cota de la cola ∫_{|ξ|>1}|ψ̂|²/|ξ| usa Plancherel; ψ ∈ L¹ sólo da ψ̂ acotada y → 0, sin velocidad. La solución lo admitía entre paréntesis («si también se supone»), pero el enunciado no. (No afirmo que exista un contraejemplo con todas las demás hipótesis; el defecto es que el enunciado no está bien planteado y la prueba no se sostiene sin L².)

**A-6 · resultados citados sin prueba que no existen como nodos.** Paley–Wiener, M. Riesz, Aubin–Nitsche, Daubechies, Mercer, Vinograd, Tychonoff, Carleson, Kolmogórov, el teorema de la divergencia y la oscilación de Sturm aparecen sólo dentro de contraejemplos, notas o ejercicios. No figuran en el grafo de dependencias, así que el mapa no puede mostrar qué depende de ellos. Además:

- el informe de cierre escribe «Vinograd», que es correcto (R. E. Vinograd, 1952), mientras que la petición de la fase XIII dice «Vinogradov», que es otra persona;
- el «Riesz» de esa lista es **M. Riesz** (acotación de la transformada de Hilbert en Lᵖ, 1 < p < ∞), no el teorema de representación. El de representación **sí está probado** (`op-riesz`, versión para espacios de Hilbert);
- Aubin–Nitsche sólo aparece en AUDITORIA.md, no en ninguna unidad.

Se resuelve en XIII-B.

### Medio

- **M-1 · completitud · ejemplo «cos x = x con Banach».** Texto roto: «bastan 2$ iteraciones». Desde x₀ = 1 hacen falta **32** iteraciones para |xₙ − p| < 10⁻⁶ (calculado).
- **M-2 · compacidad · `k-e6`.** El enunciado dice «aproximadamente» y la solución «unas 10 u 11», pero el corrector sólo acepta 11. Las bolas son abiertas, así que el extremo cubierto crece por un factor < 3 y hacen falta exactamente 11.
- **M-3 · sucesiones · `s-cauchy-conv`, alternativa por lím sup.** El último paso fija N con la condición de Cauchy y después pide además |u_N − L| ≤ ε. Hay que elegir N ≥ N_ε que cumpla las dos cosas.
- **M-4 · grafo de prerrequisitos incompleto.** Hay 12 usos de resultados de unidades que no son prerrequisito declarado:
  - complejos → metricos, series, continuidad, completitud;
  - cauchy → conv_uniforme, series, intercambio;
  - laplace_def → laurent;
  - lti → operadores;
  - hilbert_t → green.

  La navegación «qué necesito antes» las omite.
- **M-5 · pruebas condensadas.** Cinco pruebas tienen algún paso afirmado sin la justificación necesaria (lista en 3.2).

### Bajo

- **B-1 · transformada_l1 · `tf-e3`.** La solución dice «2/(1+π²) ≈ 0,1843»; el valor es 0,18400. La clave numérica estaba bien.
- **B-2 · nucleos · `nu-gibbs`, paso 2.** «El primer máximo es el mayor» se justifica con la monotonía de 1/sin t, que sólo vale en (0, π/2]. Falta la simetría S_N(π − x) = S_N(x).
- **B-3 · series · `se-condensacion`.** La alternativa «criterio de la integral» tiene 0 pasos. *Al comprobar la interfaz:* ya se muestra como «Otra vía» (una idea), no como prueba. No requiere cambio.
- **B-4 · fubini.** «Para f ≥ 0 medible las iteradas y la doble coinciden siempre, aunque sean ∞» se afirma sin prueba. El teorema de la unidad sólo cubre el caso finito.
- **B-5 · referencias cruzadas obsoletas.**
  - En nucleos dice que Banach–Steinhaus «no está en la biblioteca»: hoy está probado en `af-bs`.
  - densidad lo sitúa en el «bloque V»: es el VII.
  - distribuciones llama «fase X» a la transformada de Hilbert: es el bloque XI.
  - plancherel dice que «ninguna señal limitada en tiempo y banda» «queda para variable compleja»: hoy está en muestreo (`mu-e7`).
- **B-6 · operadores.** En `op-neumann` aparece «‖λ‖ᵏ» donde debe decir |λ|ᵏ. En `op-e8`, T designa a la vez el operador y la longitud del intervalo.
- **B-7 · teoremas_af · ejemplo «inversa acotada».** La cota ‖L⁻¹‖ ≤ máx|G| vale de C en C con la norma del supremo, no de C en C²₀ como dice el texto.
- **B-8 · muestreo · `mu-shannon`.** Usa PW_B sin definirlo (la definición dice «banda limitada a B»).
- **B-9 · procedencia.** Cuatro resultados marcados `libro` sólo tienen referencias de índice, externa o ninguna: `s-algebra`, `se-necesaria`, `ri-refinamiento` y `psd-welch`.

## 3. Detalle

### 3.1 Claves numéricas

Las 103 claves numéricas coinciden con el valor recalculado, dentro de su tolerancia. Las 151 de opción y de opción múltiple se revisaron a mano. La única incorrecta es C-1. Las 50 de ordenar pasos siguen la prueba de su teorema.

### 3.2 Pruebas que no son completas respecto del currículo

**Condicionadas a resultados citados (9) y parcial (1).**

| Resultado | Paso que se apoya en | Fuente citada |
|---|---|---|
| `mz-criterio` | J_ε es cerrado | Apostol 7.47 |
| `leb-L-bien` | aditividad en U(I) | Apostol 10.6 |
| `cl-levi` | aproximación por superiores; Levi en U(I) | Apostol 10.19, 10.23 |
| `fub-cortes` | caracterización de la medida cero en ℝ² | Apostol 15.3 |
| `fub-tonelli` | medible dominada ⇒ integrable | Apostol 10.35 |
| `lp-holder` | medible dominada ⇒ integrable | Apostol 10.35 |
| `fub-convolucion` | medibilidad de f(x − y)g(y) («se admite») | Apostol cap. 15 |
| `ca-homotopia` | interpolación poligonal de una homotopía | Apostol 16.11 |
| `gr-representacion` | teorema de la divergencia («se supone») | — |
| `nu-jordan` (parcial) | reduce a monótonas; Jordan para integrales de Dirichlet; segundo teorema del valor medio; versión uniforme sin probar | Apostol 11.8, 6.13 |

**Condensadas (5).**

| Resultado | Qué falta |
|---|---|
| `af-abierta` | paso 1: «por simetría y convexidad» resume el argumento que lleva de una bola en la clausura de T(B(0,k)) a una bola centrada en 0 |
| `st-completitud` | paso 4: la desigualdad de traza \|φ(a)\|² ≤ ε∫φ′² + C_ε∫φ² se usa sin probar |
| `mu-ventana` | paso 2: integración por partes de Riemann–Stieltjes con w^(k) de variación acotada, no desarrollada |
| `mu-alias` | paso 2: «Shannon en sentido de distribuciones para sinusoides», que no está probado |
| `ht-kramers` | paso 3: la transformada de sgn·h_p como convolución en 𝒮′ necesita justificar que el producto y la convolución de esas distribuciones están definidos |

## 4. Prioridades

1. **Ahora (cierre de XIII-A):** C-1, A-1 (registrar el estado de cada prueba y mostrarlo), A-5, M-1, M-2, M-3, M-4 y las de nivel bajo que son erratas (B-1, B-5, B-6, B-7, B-8).
2. **XIII-B:** A-2, A-3, A-4 y A-6 (probar o documentar los lemas citados y los resultados pendientes), y las cinco condensadas.
3. **XIII-E:** revisión de pistas y profundización de ejercicios mecánicos.
4. **XIII-F:** B-9 y la auditoría de referencias.

## 5. Cierre de XIII-A: correcciones realizadas

### 5.1 Problemas encontrados

1 crítico, 6 altos, 5 medios y 9 bajos (sección 2).

### 5.2 Correcciones realizadas

**C-1 (`cl-e2`).** La opción x^{−1/2}·sin(nx) pasa a ser incorrecta. La retroalimentación explica que falta la convergencia c.t.p. y que el límite lo da Riemann–Lebesgue. Las pistas ahora nombran las dos hipótesis de la convergencia dominada.

**A-1.** Registro nuevo `src/curriculum/proofAudit.ts`:

- estado de cada prueba (axioma, completa, condicionada, condensada o parcial), con las lagunas nombradas y la fase que las cierra;
- `chainGaps`, que sigue las dependencias hasta los axiomas.

Cada tarjeta de teorema muestra ahora el estado de su prueba y, si la cadena atraviesa una prueba no completa, enlaza a ella. El botón «Demostración completa» pasa a llamarse «Leer la demostración», porque no todas lo son.

**A-2 (`nu-jordan`).** Marcado como parcial, con las dos lagunas.

**A-3 y A-4.** Las 9 pruebas condicionadas quedan marcadas con el lema citado del que dependen. Probarlos es XIII-B.

**A-5 (`wv-e7`).**

- El enunciado exige ψ ∈ L¹ ∩ L² y pregunta para qué hace falta L².
- La solución se reescribió completa: derivación bajo la integral, valor medio en 0, cola por Plancherel.
- Se añadió un ítem a la lista de control.

**M-1.** «bastan 2$ iteraciones» → «bastan $32$».

**M-2 (`k-e6`).**

- Se pregunta el menor número de bolas, con respuesta exacta 11 y tolerancia 0.
- Nuevo error típico: «10».
- La solución prueba la cota inferior: la bola que contiene el primer punto t sin cubrir termina antes de 3t.

**M-3.** En la alternativa por lím sup de `s-cauchy-conv`, primero se fija N_ε del criterio de Cauchy y luego un N ≥ N_ε con |u_N − L| ≤ ε.

**M-4.** Al mapa le faltaban 3 aristas:

- cauchy ← intercambio;
- laplace_def ← laurent;
- lti ← operadores.

Además, los prerrequisitos de unidad de complejos, cauchy, laplace_def, lti y hilbert_t declaran las 12 dependencias que faltaban. `integrityProblems` comprueba ahora que todo resultado sólo usa resultados de su unidad o de unidades que el mapa declara como prerrequisito.

**B-1.** 0,1843 → 0,1840.

**B-2.** En `nu-gibbs`, el paso 2 cita la simetría S_N(π − x) = S_N(x).

**B-5.** Cuatro referencias cruzadas obsoletas corregidas.

**B-6.** En `op-neumann`, |λ|ᵏ y I − λV. En `op-e8`, el intervalo se llama [0, h].

**B-7.** La cota ‖L⁻¹‖ ≤ máx|G| = 1/4 se precisa de C en C.

**B-8.** Se define PW_B en el enunciado de `mu-shannon`.

### 5.3 Resultados matemáticos afectados

- `cl-e2`, `wv-e7` y `k-e6`: cambian la clave o el enunciado.
- `s-cauchy-conv` (alternativa) y `nu-gibbs`: cambia la justificación, no el enunciado.
- Ningún enunciado de teorema cambia.

### 5.4 Referencias verificadas

En esta fase no se añadió ni modificó ninguna referencia. Las lagunas citan los teoremas de Apostol que ya estaban referenciados.

### 5.5 Pruebas ejecutadas

- Nuevo `tests/audit13.test.ts`, con 10 pruebas de regresión:
  - C-1 se comprueba con la oscilación de sin(n) en la cola;
  - M-1 recalcula las 32 iteraciones;
  - M-2 ejecuta el voraz del experimento y verifica la cota 3t bola a bola;
  - el recuento del estado de las pruebas queda fijado (276/9/5/1/1 y cadena 185).
- Suite completa: 235 pruebas de Vitest, todas pasan. `tsc` sin errores. La compilación de producción funciona.
- La tarjeta de teorema se comprobó renderizándola en el servidor para `pl-plancherel`, `nu-jordan` y `r-arquimedes`.
- No pude hacer la comprobación visual con navegador: se bloqueó la ejecución de un servidor local.

### 5.6 Limitaciones que permanecen

- Las 15 pruebas no completas siguen sin completarse.
- Los resultados citados sin prueba no existen todavía como nodos.
- Las pistas, el código de los experimentos y las referencias una por una no se revisaron (sección 0).
- La clasificación «completa» es una lectura de un solo revisor, no una verificación formal.

### 5.7 Próximos pasos

XIII-B:

1. probar los lemas de Apostol 7.47, 10.6, 10.19, 10.23, 10.35 y 15.3 (cierra la base de Lebesgue y sube la cifra de cadenas completas);
2. añadir el teorema de la divergencia como prerrequisito, con su enunciado preciso y la versión usada;
3. escribir los pasos de las cinco pruebas condensadas;
4. crear nodos para los resultados citados (Paley–Wiener, M. Riesz, Aubin–Nitsche, Daubechies, Mercer, Vinograd, Tychonoff, Carleson, Kolmogórov, oscilación de Sturm), cada uno con su enunciado exacto, hipótesis, prerrequisitos que faltan y el tipo de prueba que se da (completa, de un caso particular o bosquejo).

---

## 6. Fase XIII-B: demostraciones pendientes

Fecha: 9 de diciembre de 2026. Objetivo: cerrar las lagunas de §3.2 y convertir los resultados citados en nodos con enunciado exacto. Se mantiene la regla: lo que no se demuestra se marca como tal; ningún esbozo se presenta como prueba.

### 6.1 Problemas encontrados

1. Los seis lemas de base de Apostol (7.47, 10.6, 10.9, 10.16, 10.19, 10.23, 10.30/10.35, 15.3) se citaban dentro de pasos de prueba. Al reescribirlos aparecieron dos lagunas que XIII-A no había listado:
   - el paso 1 de la convergencia dominada decía «el máximo de finitas integrables es integrable» sin prueba (Apostol 10.9 y 10.16);
   - la observación «toda $f\in L(I)$ es medible» de la definición de medible no tenía prueba.
2. `fub-convolucion` admitía la medibilidad de $(x,y)\mapsto f(x-y)g(y)$. Probarla exige que el límite c.t.p. de medibles sea medible (Apostol 10.37). Apostol, al probar 10.36, llama escalonada a $\varphi(s_n,t_n)$, lo que falla en intervalos no acotados si $\varphi(0,0)\ne0$; aquí se recorta con $\chi_{[-n,n]}$.
3. `nu-jordan` citaba el segundo teorema del valor medio (Bonnet) y Apostol 11.8; la versión uniforme del enunciado no tenía prueba. Además, la definición de variación acotada afirma «equivalentemente, diferencia de crecientes», que no se probaba (sólo se usaba en esta prueba).
4. **Corrección a XIII-A (§2, A-6):** escribí que «R. E. Vinograd, 1952» era la atribución correcta. No pude comprobarlo y lo retiro: el contraejemplo se reemplaza por el de Markus y Yamabe (1960), cuya referencia sí verifiqué y cuyo cálculo está demostrado y probado numéricamente.

### 6.2 Correcciones realizadas

**Lemas nuevos con prueba completa** (9 resultados; todos `libro` salvo uno):

| Id | Resultado | Fuente |
|---|---|---|
| `mz-cerrado` | $J_\varepsilon=\{\omega_f\ge\varepsilon\}$ es cerrado; contraejemplo explícito para $\{\omega_f>\varepsilon\}$ | Apostol 7.47, p. 208 |
| `leb-U-algebra` | suma, $c\ge0$, monotonía, máx/mín y resta de escalonadas en $U(I)$ | Apostol 10.6 y 10.9, pp. 314–315 |
| `leb-L-reticulo` | monotonía en $L(I)$; $f^\pm$, $\lvert f\rvert$, máx, mín integrables | Apostol 10.14 y 10.16, pp. 319–320 |
| `leb-aprox-U` | $f=u-v$ con $v\ge0$, $\int v<\varepsilon$ | Apostol 10.19(a), p. 322 |
| `cl-levi-U` | Levi para funciones superiores (sucesión diagonal) | Apostol 10.23, pp. 325–326 |
| `cl-medible-dominada` | medible dominada por integrable es integrable | Apostol 10.30 y 10.35, pp. 334 y 341 |
| `cl-medibles` | $L\subset$ medibles; $\varphi(f,g)$, cocientes y límites c.t.p. de medibles | Apostol 10.36–10.37, pp. 341–342 |
| `fub-cero-caract` | medida cero en $\mathbb R^2$ ⇔ recubrimiento de área finita que cubre cada punto infinitas veces | Apostol 15.3, p. 499 |
| `fub-traslacion-medible` | medibilidad de $f(x-y)$, $g(y)$ y su producto; la franja $\{x-y\in N\}$ es nula | laboratorio |

**Pruebas reescritas:** `mz-criterio`, `leb-L-bien`, `cl-levi` (ahora con todos los pasos: series, aproximación, Levi en $U$), `cl-dominada-thm`, `fub-cortes`, `fub-tonelli`, `lp-holder`, `fub-convolucion`.

**Pruebas condensadas y parciales completadas:**
- `af-abierta`: el paso «por simetría y convexidad» se escribe (Baire → bola en $\overline{T(B_k)}$ → bola centrada en $0$ → escalado), y se añade el paso final «contiene una bola ⇒ abierto».
- `st-completitud`: desigualdad de traza $\lvert\varphi(a)\rvert^2\le\varepsilon\int\varphi'^2+(\frac1\ell+\frac1\varepsilon)\int\varphi^2$ demostrada (teorema fundamental, promedio, Young), y la cota inferior de los autovalores con constantes explícitas.
- `ca-homotopia`: prueba completa con primitivas locales y poligonales de los vértices de la malla; ya no se integra sobre curvas intermedias que sólo son continuas.
- `nu-jordan`: prueba completa, puntual y uniforme. El segundo teorema del valor medio se sustituye por un lema propio («capas horizontales»: una creciente es, salvo $\varepsilon/k$, una suma de indicatrices de intervalos con el mismo extremo derecho) más la cota uniforme $B\le\pi R+4S$ de $\int_c^dD_N$. La descomposición de Jordan y la continuidad de la variación se prueban dentro de la demostración.

**Nueva categoría `citado`** (campo `cited` del teorema): enunciado exacto, versión que usa el laboratorio, por qué no se demuestra, prerrequisitos que faltan, ruta de estudio y, cuando ayuda, una idea de prueba rotulada «esbozo, no es una demostración». Un citado no puede tener `proof`, y quien lo use hereda la laguna en su cadena.

| Id | Resultado | Versión usada | Referencia |
|---|---|---|---|
| `lti-paley-wiener` | criterio de Paley–Wiener para filtros causales | $L^2$; sólo la necesidad | Paley–Wiener 1934, teorema XII (externa) |
| `ht-riesz` | M. Riesz: $\mathcal H$ acotada en $L^p$, $1<p<\infty$ | recta; $p=2$ sí se prueba | M. Riesz 1928 (externa) |
| `wv-daubechies` | wavelets con soporte compacto y $N$ momentos nulos | existencia y momentos | Daubechies 1988 (externa) |
| `es-mercer` | Mercer | núcleo de Green de $-u''$ | Mercer 1909 (externa) |
| `co-tychonoff` | unicidad con crecimiento $e^{ax^2}$ y no unicidad sin él | ambas partes | Stein–Shakarchi cap. 5, problemas 4–6, pp. 171–173 (texto) |
| `nu-carleson` | Carleson | $L^2$, c.t.p. | Carleson 1966 (externa) |
| `nu-kolmogorov` | $f\in L^1$ con serie divergente en todo punto | — | Kolmogórov 1926 (externa) |
| `gr-divergencia` | teorema de la divergencia y 2.ª identidad de Green | $D\setminus\overline{B(x_0,\varepsilon)}$ | Strauss, apéndice A.3, p. 423 (texto) |
| `st-oscilacion` | oscilación de Sturm ($n-1$ ceros) | conteo de ceros en el experimento | Coddington–Levinson, cap. 8 (externa) |

**Resultados citados que pasaron a tener prueba completa:**
- `so-aubin-nitsche`: error $O(h^2)$ en $L^2$ de los elementos finitos lineales en 1D, para $-u''+qu=f$ con $q\ge0$ continua, con constantes explícitas. La extensión a 2D (que usa el experimento del cuadrado) necesita regularidad $H^2$ del problema dual y queda citada en el texto del experimento.
- `edo-markus-yamabe`: el contraejemplo de autovalores negativos con $A(t)$ variable, demostrado por cálculo directo.

### 6.3 Resultados matemáticos afectados

| | XIII-A | XIII-B |
|---|---|---|
| resultados | 292 | 312 |
| completas | 276 | 298 |
| condicionadas | 9 | 1 (`gr-representacion`, por el teorema de la divergencia) |
| condensadas | 5 | 3 (`mu-ventana`, `mu-alias`, `ht-kramers`: se tratan en XIII-C) |
| parciales | 1 | 0 |
| citados | — | 9 |
| axiomas | 1 | 1 |
| **cadena completa hasta los axiomas** | **185 (63 %)** | **296 (95 %)** |

La cadena completa sigue siendo una cota superior: depende de que los `uses` declarados estén completos.

### 6.4 Referencias verificadas

- Apostol, *Análisis matemático*: teoremas 7.47, 10.6, 10.9, 10.14, 10.16, 10.19, 10.23, 10.30, 10.35–10.37 y 15.3 leídos en el texto del PDF, con número de página. Teoremas 6.13–6.14 (pp. 159–160) para Jordan.
- Strauss, apéndice A.3, p. 423 (teorema de la divergencia, enunciado sin prueba).
- Stein–Shakarchi, cap. 5, problemas 4–6, pp. 171–173 (Tychonoff).
- Externas, comprobadas sólo en sus datos bibliográficos (revista, volumen, páginas, año) mediante búsqueda: Markus–Yamabe 1960, Carleson 1966, M. Riesz 1928, Daubechies 1988, Nitsche 1968, Mercer 1909, Tychonoff 1935, Paley–Wiener 1934 (teorema XII). Kolmogórov 1926 y Coddington–Levinson cap. 8 se citan sin comprobación de página.

### 6.5 Pruebas ejecutadas

- `tests/audit13b.test.ts` (nuevo, 15 pruebas): órdenes observados 2 y 1 de elementos finitos (independientes del código del laboratorio); las cotas (i) y (ii) de Aubin–Nitsche con sus constantes en 20 mallas no uniformes aleatorias; una prueba de mutación que comprueba que $\text{error}/h^2$ se estabiliza (la cota no es pesimista); Markus–Yamabe con traza, determinante y un RK4 independiente hasta $t=10$ (error relativo $<10^{-9}$); la cota $B\le\pi R+4S$ de Jordan; el lema de capas horizontales; la desigualdad de traza en 200 polinomios aleatorios; los nueve nodos citados; las cadenas cerradas; la integridad.
- `tests/audit13.test.ts`: recuentos actualizados; los citados no pueden tener prueba.
- Suite completa: 248 pruebas, `tsc` limpio, compilación correcta. Todas las tarjetas de teorema se renderizan en servidor sin errores.

### 6.6 Limitaciones que permanecen

- Las pruebas de $\mathbb R^2$ (Fubini, Tonelli, medibles) remiten a «la misma prueba que en $\mathbb R$», como Apostol. No se reescriben en dos dimensiones.
- `es-mercer` es citado aunque su prueba está al alcance del laboratorio; queda pendiente escribirla.
- La regla del producto en $H^1$ no está probada; por eso Aubin–Nitsche se demuestra con $p$ constante.
- Las tres pruebas condensadas restantes son de análisis de señales y distribuciones; pasan a XIII-C.
- La revisión de las pruebas nuevas es mía, paso a paso; no es una verificación formal.

### 6.7 Próximos pasos

XIII-C: convergencia de Fourier (puntual, uniforme, $L^p$, $L^2$) con un experimento que compare los tres modos sobre la misma función; inversión, Plancherel, Parseval, distribuciones, DFT/FFT, muestreo, incertidumbre; Laplace (existencia, ROC, analiticidad, unicidad, Bromwich, Talbot, Stehfest, amplificación del ruido) y las tres pruebas condensadas.

---

## 7. Fase XIII-C: Fourier y Laplace en profundidad

Fecha: 11 de diciembre de 2026.

### 7.1 Problemas encontrados

Primero revisé qué existía. Inversión, Plancherel, Parseval, distribuciones, DFT/FFT, muestreo e incertidumbre ya tenían teoremas con prueba. En Laplace ya estaban la existencia, la región de convergencia, la analiticidad, la unicidad (Lerch) y Bromwich, y Talbot y Stehfest tenían comparación numérica en la página de verificación. Los vacíos eran estos:

1. **Modos de convergencia.** No había ningún resultado que relacionara convergencia puntual, uniforme y en norma, ni un criterio probado de convergencia uniforme por regularidad (coeficientes sumables). Tampoco había un experimento que comparara los modos sobre una misma función.
2. **Inversión numérica.** Talbot y Stehfest se implementaban y se comparaban, pero ningún teorema decía cuándo funcionan, por qué fallan ni por qué el ruido crece. La afirmación «Stehfest falla con funciones oscilantes» no estaba justificada.
3. **Tres pruebas condensadas** (de XIII-A):
   - `mu-ventana` se apoyaba en Riemann–Stieltjes, que el laboratorio no desarrolla.
   - `mu-alias` aplicaba Shannon a sinusoides, que no están en $L^2$.
   - `ht-kramers` usaba productos y convoluciones en $\mathcal S'$ sin justificarlos.

### 7.2 Correcciones realizadas

**Fourier (unidad de núcleos), con prueba completa:**
- `fl-abs-uniforme`: si $f\in L^2$ y $\sum|\hat f(n)|<\infty$, la serie converge uniformemente a un representante continuo de $f$.
- `fl-c1-abs`: si $f$ es periódica y primitiva de una $g\in L^2$, entonces $\sum|\hat f(n)|\le|\hat f(0)|+2\|g\|_2$. La integración por partes se hace con Fubini, sin pedir $C^1$.
- `fl-modos`:
  - $\|h\|_1\le\|h\|_2\le\|h\|_\infty$, de modo que uniforme ⇒ $L^2$ ⇒ $L^1$;
  - convergencia en $L^2$ ⇒ convergencia c.t.p. de una subsucesión (con Levi);
  - un contraejemplo probado para cada recíproco: la onda cuadrada, y la función de $L^2$ con $\hat f(n)=\frac1{2|n|}$, cuya suma parcial en $0$ es el número armónico.
- Mapa de prerrequisitos: núcleos ← Fubini.

**Laplace (unidad de Bromwich):**
- `br-mal-puesto` (prueba completa). La inversa no es continua respecto de los valores reales de $F$: $\|\sin\omega t\|_\infty=1$ mientras $\sup_{s>0}|F_\omega|\le\frac1\omega$. En la recta de Bromwich, en cambio, $|F_\omega(\gamma+i\omega)|\to\frac1{2\gamma}$.
- `br-gaver` (prueba completa). El funcional de Gaver es $\int K_nf$ con un núcleo positivo de integral $1$; en la variable $x=e^{-au}$ es una densidad beta concentrada en $u=t$, y Chebyshev da la convergencia cuando $f$ es acotada y continua en $t$.
- `br-amplificacion` (prueba completa). La amplificación exacta del ruido es $A_n=a\frac{(2n)!}{n!(n-1)!}2^n\ge\frac{a\,n\,8^n}{2n+1}$, y se alcanza.
- `br-stehfest` (citado; Kuznetsov 2013): convergencia de Gaver–Stehfest en aritmética exacta.
- `br-talbot` (citado; Talbot 1979, Abate–Valkó 2004): deformación del contorno y convergencia geométrica del trapecio, con hipótesis explícitas.

**Pruebas condensadas completadas:**
- `mu-ventana`: traslación de medio período, $2\hat h=\widehat{h(\cdot)-h(\cdot+\tau)}$, más «las diferencias de una función de variación acotada son $O(\tau)$ en $L^1$». La cota resultante es $|\hat w(f)|\le V/(4|f|)^{k+1}$. El nivel de $-31{,}5$ dB queda declarado como dato numérico.
- `mu-alias`: los números $\operatorname{sinc}(u-k)$ son los coeficientes de Fourier de $\nu\mapsto e^{2\pi i\nu u}$, y la reconstrucción con sumas simétricas converge por Dini. En $f_a=f_s/2$ el límite es el promedio del salto, $\cos\phi\cos(\pi f_st)$, lo que demuestra la dependencia de la fase.
- `ht-kramers`: se trabaja todo en $L^2$ con $\mathcal F^2f(x)=f(-x)$ y la definición de $\mathcal H$ por multiplicador.

**Experimentos nuevos:**
- `modos`: cuatro errores (norma $L^2$ por Parseval exacta, norma $L^1$, supremo total y lejos de las singularidades, error en $x_0$) y su orden observado, sobre las mismas tres funciones.
- `inversion`: Talbot, Gaver–Stehfest, Gaver sin acelerar y Bromwich discretizado, sobre cinco transformadas y con tres niveles de ruido.

### 7.3 Resultados afectados

| | XIII-B | XIII-C |
|---|---|---|
| resultados | 312 | 320 |
| completas | 298 | 307 |
| condensadas | 3 | **0** |
| citados | 9 | 11 |
| condicionadas | 1 | 1 |
| cadena completa | 296 | **305 (95 %)** |

### 7.4 Lo que muestran los experimentos (evidencia, no demostración)

**Inversión** (error máximo en 4 instantes, sin ruido):

| | Talbot | Stehfest | Gaver $n=8$ | Bromwich |
|---|---|---|---|---|
| $e^{-t}$ | $2\cdot10^{-11}$ | $1\cdot10^{-5}$ | $3\cdot10^{-2}$ | $6\cdot10^{-2}$ |
| $1/\sqrt{\pi t}$ | $6\cdot10^{-11}$ | $4\cdot10^{-7}$ | $2\cdot10^{-2}$ | $4\cdot10^{-1}$ |
| $\sin t$ | $4\cdot10^{-12}$ | $7\cdot10^{-2}$ | $8\cdot10^{-1}$ | $3\cdot10^{-4}$ |
| $H(t-1)$ | no aplica | $5\cdot10^{-2}$ | $9\cdot10^{-2}$ | $3\cdot10^{-2}$ |
| $e^{-t}\sin10t/10$ | $5\cdot10^{-4}$ | $2\cdot10^{-2}$ | $4\cdot10^{-2}$ | $8\cdot10^{-5}$ |

Con ruido relativo $10^{-6}$, Stehfest da errores entre $20$ y $1500$, Talbot se degrada a $10^{-3}$–$10^{-1}$ y Bromwich no cambia. Lectura:
- Talbot es el mejor cuando se cumplen sus hipótesis, pero no aplica a $e^{-s}/s$ (allí $F$ no tiende a $0$ a la izquierda).
- Bromwich es lento, pero robusto al ruido y a los polos lejanos.
- Stehfest sirve sólo para funciones regulares no oscilantes y sin ruido.
- **Ningún método es superior en todos los casos.**

**Modos de convergencia** (pendientes log–log, $N=4$–$256$):

| función | $L^2$ | supremo total | supremo lejos de las singularidades |
|---|---|---|---|
| triangular | $-1{,}5$ | $\approx-1$ | $-1{,}9$ |
| cuadrada | $-0{,}5$ | $0$ (vale $1$ para todo $N$) | $-0{,}9$ |
| logarítmica | $-0{,}5$ | infinito | $-0{,}9$ |

### 7.5 Referencias verificadas

- Stein–Shakarchi:
  - cap. 2, corolario 2.3 (p. 41) y corolario 2.4 con su comentario (pp. 42–43), en el texto del PDF;
  - cap. 3, §1–2 (pp. 70–84), en el índice y los encabezados.
- Apostol §11.12–11.14, pp. 388–391.
- Externas, verificadas por búsqueda en sus datos bibliográficos: Gaver 1966, Stehfest 1970, Kuznetsov 2013, Talbot 1979, Abate–Valkó 2004 y Abate–Whitt 2006.

### 7.6 Pruebas ejecutadas

`tests/audit13c.test.ts` (15 pruebas):
- la cola de Parseval contrastada con una integración numérica independiente;
- los coeficientes de la función logarítmica calculados numéricamente;
- los órdenes observados $-0{,}5$ y $-1{,}5$;
- el supremo de la onda cuadrada $\ge1$ para todo $N$;
- el núcleo de Gaver: integral $1$ e identidad con $\int K_nf$ para $f=\cos$;
- convergencia $O(1/n)$ de Gaver;
- la amplificación alcanzada exactamente por una perturbación alternada;
- los pesos de Stehfest ($\sum V_k/k=1$, $\sum|V_k|$ exponencial);
- la tabla de «ningún método gana»;
- la robustez de Bromwich;
- `br-mal-puesto`.

Suite completa: 263 pruebas, `tsc` limpio y compilación correcta.

### 7.7 Limitaciones

- Los widgets nuevos no se pudieron renderizar en servidor, porque el tema de los gráficos lee estilos del DOM. Se probaron sus funciones de cálculo; la interfaz no se revisó visualmente.
- Las tasas de Talbot ($10^{-0{,}6M}$) y la convergencia de Stehfest siguen citadas.
- La convergencia en $L^p$ de las series ($1<p<\infty$) depende del teorema de M. Riesz, que está citado.
- El supremo de los experimentos se calcula en una malla, así que es una cota inferior del supremo verdadero.

### 7.8 Próximo paso

Sigue XIII-D: tipos de solución de EDP (analítica, clásica, débil, numérica, discreta), condiciones de estabilidad y su origen, derivación de los órdenes de convergencia, estudios de convergencia en malla y auditoría del calor y la onda en 2D y de los elementos finitos.

---

## 8. Fase XIII-D: EDP y métodos numéricos

Fecha: 11 de diciembre de 2026. Revisé las unidades de calor y ondas, esquemas numéricos y Sobolev, la página de EDP en 2D y su código (`core/edp2d.ts`).

### 8.1 Problemas encontrados

1. **Tipos de solución sin separar.** El laboratorio hablaba de «solución» sin distinguir clásica, en serie, débil, discreta y numérica. En la página 2D, el error máximo de la membrana con el dato «bloque» (discontinuo) se presentaba como si midiera la convergencia del esquema. Con ese dato no hay solución clásica: la referencia es una solución débil con saltos, y el error máximo no puede tender a $0$.
2. **Resultados 2D sin prueba.**
   - Las condiciones $s\le\frac14$ y $\nu\le\frac1{\sqrt2}$ sólo aparecían en textos de la página.
   - El texto de la membrana atribuía $\frac1{\sqrt2}$ («porque») sólo al argumento geométrico de dependencia, que es una condición necesaria. La estabilidad la decide von Neumann.
   - El orden $h^2$ del calor en 2D no estaba demostrado.
3. **Elementos finitos en 2D.**
   - La igualdad «rigidez P1 = laplaciano de cinco puntos» se afirmaba sin prueba.
   - Los órdenes $h$ y $h^2$ dependían implícitamente de estimaciones de interpolación en triángulos y de regularidad $H^2$, que no estaban ni probadas ni citadas como tales.
   - El error se mide con una sola cuadratura (puntos medios de las aristas), que no se había contrastado.
4. **Referencia truncada.** La serie de referencia de la página 2D usa $30\times30$ modos con coeficientes calculados por punto medio. Para datos discontinuos eso introduce un error del orden del $1\,\%$, y no estaba dicho.

No encontré errores en el código de los esquemas: el arranque de segundo orden del salto de rana, el factor $1-8s$ y la cuadratura de la carga son correctos.

### 8.2 Correcciones

- **`co-tipos-solucion`** (definición): clásica, en serie, débil, discreta y numérica, con sus relaciones.
- **`co-onda-debil`** (prueba completa): para $f\in L^2$, la serie de la cuerda converge en $L^2$ uniformemente en $t$ a $\frac12[F(x+t)+F(x-t)]$ y es solución débil. Con $f=\chi_{(a,b)}$ tiene saltos de $\frac12$ en $a\pm t$ y $b\pm t$, así que no es clásica.
- **`nu-convergencia-2d`** (prueba completa):
  - con $s\le\frac14$, principio del máximo discreto y $\|e^n\|_\infty\le t_n(\frac{\Delta t}2\max|u_{tt}|+\frac{h^2}{12}(\max|u_{xxxx}|+\max|u_{yyyy}|))$;
  - con $s>\frac14$, el modo $m=N-1$ crece;
  - en $d$ dimensiones la condición es $s\le\frac1{2d}$.
- **`nu-cfl-2d`** (prueba completa): recurrencia de tres términos por modo; las raíces tienen módulo $1$ si y sólo si $\nu^2\sigma\le1$, con $\sigma<2$. Se aclara que la condición geométrica da el mismo número pero tiene otro papel. **No** demuestro la convergencia de orden $h^2$ de la membrana, y lo digo explícitamente.
- **`nu-fem-cinco-puntos`** (prueba completa): rigideces locales de los dos tipos de triángulo y ensamblado.
- **`nu-fem-2d`** (citado; Brenner–Scott caps. 4–5): órdenes $h$ en $H^1$ y $h^2$ en $L^2$ en polígonos convexos, con su ruta de estudio.
- **Experimento `malla`**: calor, membrana y elementos finitos para $N=8,\dots,64$, con un dato de dos modos cuya solución exacta es cerrada (no se trunca ninguna serie). La tabla indica qué orden está demostrado, cuál es citado y cuál sólo se observa.
- **Textos de la página 2D:** papel de von Neumann frente a la condición geométrica; solución débil del «bloque»; error de la referencia truncada; referencia al teorema citado de elementos finitos.

### 8.3 Resultados afectados

| | XIII-C | XIII-D |
|---|---|---|
| resultados | 320 | 325 |
| completas | 307 | 311 |
| citados | 11 | 12 |
| cadena completa | 305 | 309 |

### 8.4 Lo que muestra el estudio de malla (evidencia, no demostración)

| error | órdenes observados (8→16→32→64) | estado del orden |
|---|---|---|
| calor, máximo nodal ($s=0{,}2$) | 2,18 · 1,97 · 2,01 | demostrado (2) |
| membrana, máximo nodal ($\nu=0{,}5$) | 2,14 · 2,04 · 2,01 | no demostrado aquí |
| elementos finitos, $L^2$ | 1,98 · 1,99 · 2,00 | citado en 2D, probado en 1D |
| elementos finitos, $H^1$ | 0,99 · 1,00 · 1,00 | citado en 2D, probado en 1D |
| elementos finitos, nodal | 2,00 · 2,00 · 2,00 | ninguno garantizado (propiedad de esta malla) |

### 8.5 Referencias verificadas

- Strauss en el texto del PDF:
  - §8.3, p. 215: el esquema aproxima mal datos con salto;
  - §8.5, pp. 222–225: rigidez;
  - §1.5 (pp. 25–28) y §8.1 (pp. 199–202).
- Strauss no trata los esquemas en 2D: las pruebas 2D son del laboratorio y llevan a Strauss sólo como referencia complementaria de la versión 1D.
- Brenner–Scott: citado por capítulos, sin comprobar páginas.

### 8.6 Pruebas ejecutadas

`tests/audit13d.test.ts` (13 pruebas):
- órdenes observados;
- la cota explícita del teorema 2D del calor, comprobada con las derivadas del dato;
- mutaciones de estabilidad: con $s=0{,}26$ explota y con $0{,}25$ no; con $\nu=0{,}75$ explota y con $0{,}7$ no;
- el factor $1-8s\sin^2$ comparado con un paso del código;
- el error $L^2$ de elementos finitos medido con otra cuadratura (64 subtriángulos por triángulo), que confirma el orden 2;
- la rigidez ensamblada de forma independiente igual a la de cinco puntos;
- d'Alembert para el dato discontinuo: convergencia $L^2$ de la serie, saltos de $\frac12$ y la identidad débil verificada numéricamente.

Suite completa: 276 pruebas, `tsc` limpio y compilación correcta.

### 8.7 Limitaciones

- La convergencia del salto de rana en 2D y la teoría de elementos finitos en 2D no se demuestran.
- La página 1D de EDP (`labs/Edp.tsx`) no se revisó línea a línea en esta fase; sus teoremas sí se auditaron en XIII-A.
- No hay esquemas implícitos (Crank–Nicolson) en 2D.

### 8.8 Próximo paso

XIII-E: tres modos de demostración (lectura, guiado, reconstrucción) con estrategias, sistema de diagnóstico de dominio, auditoría y profundización de ejercicios, evaluaciones acumulativas entre bloques y problemas abiertos marcados aparte.

---

## 9. Fase XIII-E: aprendizaje

Fecha: 11 de diciembre de 2026.

### 9.1 Problemas encontrados

1. **Modos de demostración.** Había dos: «Estudiar la demostración» (guiado, con pistas) y «Leer la demostración». No había un modo que **comprobara** que el estudiante puede reconstruir una prueba, ni estrategias explícitas de estudio para cada modo.
2. **Dominio sin diagnóstico.** El criterio de dominio por unidad (≥ 80 % ponderado, ≥ 5 habilidades, ≥ 1 demostración) daba un sí o un no con razones, pero no decía *qué* falla. Tres huecos concretos:
   - no separaba la evidencia automática de la autoevaluación (el 50 % de los ejercicios de demostración son autoevaluados);
   - no miraba los prerrequisitos;
   - no detectaba la dependencia de las pistas.
3. **Auditoría de los 400 ejercicios** (recuento automático):
   - Distribución: 100 de opción, 51 múltiples, 103 numéricos, 50 de orden y 96 de autoevaluación; 8 por unidad; todas las unidades tienen 5 o más habilidades, al menos una demostración y dificultad ≥ 4; ningún ejercicio sin pistas ni solución; todos los numéricos tienen errores típicos.
   - **Hallazgo:** los ids `nu-e1`…`nu-e8` se repiten en las unidades de núcleos y de esquemas numéricos. No corrompe el progreso, que se guarda por unidad, pero los identificadores no son globales. No los renombré, porque eso borraría los intentos ya guardados; los ejercicios nuevos de esquemas usan el prefijo `ne-`.
   - **Hallazgo:** ningún ejercicio cubría los resultados nuevos de XIII-B a XIII-D.
4. **Sin evaluación acumulativa.** El examen elegía unidades sueltas y ninguna plantilla combinaba bloques. Hay 37 plantillas que cubren 35 de 50 unidades.
5. **Sin problemas abiertos** marcados como tales.

### 9.2 Correcciones

- **Tres modos de demostración** en cada teorema, cada uno con estrategias de estudio:
  - *Lectura*: la prueba completa, con estrategia de lectura activa (localizar dónde se usa cada hipótesis).
  - *Guiado*: paso a paso con pistas conceptual y técnica.
  - *Reconstrucción* (nuevo; en las pruebas de 3 o más pasos):
    - el estudiante ordena los pasos barajados (orden determinista por teorema);
    - luego elige la justificación de cada paso entre tres opciones (los distractores salen de la misma prueba y de otras de la unidad);
    - se corrige automáticamente y, si es perfecta, queda registrada como evidencia de dominio.
- **Diagnóstico de dominio** (`curriculum/diagnosis.ts`, panel en cada unidad). Es una regla explícita y rastreable, no un modelo estadístico. Indica:
  - el estado de la unidad;
  - las habilidades débiles y las no intentadas;
  - los ejercicios fallidos;
  - la dependencia de la pista técnica;
  - las demostraciones acreditadas sólo por autoevaluación;
  - las reconstrucciones correctas;
  - los prerrequisitos directos sin evidencia;
  - y acciones ordenadas por prioridad.
- **13 ejercicios nuevos**, de dificultad 3 a 5, sobre los resultados de XIII-B a XIII-D. Todos tienen corrección automática salvo la reconstrucción de orden, y los numéricos incluyen errores típicos. Por unidad:
  - **Medida.** El contraejemplo $\{\omega_f>\varepsilon\}$.
  - **Lebesgue.** La aproximación por superiores.
  - **Convergencia de Lebesgue.** Por qué hace falta la medibilidad.
  - **Núcleos.** $\sum|\hat f(n)|=\pi$ para $|x|$, y la verdad o falsedad de los modos de convergencia.
  - **Bromwich.** La aproximación de Gaver, la amplificación $A_5\approx27\,948$, y qué hacer con datos reales y una $f$ oscilante.
  - **Esquemas numéricos.** $s\le\frac16$ en 3D y $\Delta t\le h/\sqrt2$ en la membrana.
  - **Calor y ondas.** El salto $\frac12$ de la cuerda.
  - **Sobolev.** La constante 6 de Aubin–Nitsche.
  - **Muestreo.** El alias de 80 Hz.
- **Evaluación acumulativa** en el modo examen:
  - una pregunta de cada bloque hasta el elegido;
  - más 4 plantillas **transversales**, cada una con una comprobación numérica independiente:
    - Parseval para $\sum\frac1{n^4}$ (series + Fourier);
    - convolución por Laplace (LTI + Laplace);
    - aproximación de Gaver (Laplace + Lebesgue + Bromwich);
    - $\Delta t$ máximo del calor en 2D (calor + esquemas).
- **Problemas abiertos**, en una sección propia de la unidad, sin crédito y con su estado verificado en la literatura:
  - convergencia c.t.p. de las sumas esféricas en $L^2(\mathbb T^N)$, $N\ge2$ (núcleos);
  - conjetura de Bochner–Riesz en $n\ge3$ (núcleos);
  - conjetura de restricción en $n\ge3$ (transformada en $L^1$).

### 9.3 Resultados afectados

- No cambia ningún teorema; siguen siendo 325 resultados.
- Ejercicios: 400 → 413. Plantillas de examen: 37 → 41.
- El criterio de dominio por unidad no cambió. Lo que cambia es el diagnóstico, que ahora explica por qué falta el dominio y qué hacer.

### 9.4 Referencias verificadas (problemas abiertos)

Estado comprobado por búsqueda, sin páginas:
- Ashurov, arXiv:1901.03028: la conjetura de Luzin para sumas esféricas sigue abierta.
- Tao, arXiv:math/0311181: revisión de la conjetura de restricción y de su relación con Bochner–Riesz.
- Wu, arXiv:2008.13043: Bochner–Riesz está abierta en $\mathbb R^3$ y resuelta en el plano por Carleson–Sjölin y Fefferman.
- Wang–Wu, arXiv:2411.08871: restricción en $\mathbb R^3$ para $p>22/7$.

### 9.5 Pruebas ejecutadas

`tests/audit13e.test.ts` (12 pruebas):
- **Reconstrucción.**
  - Las 260 o más pruebas reconstruibles generan permutaciones barajadas, con la opción correcta presente y opciones distintas.
  - La corrección da «perfecto» con la identidad, y un intercambio baja el puntaje en la cantidad exacta.
  - La reconstrucción es determinista.
- **Diagnóstico.** Tres escenarios sintéticos: sin evidencia; habilidades débiles con dependencia de pistas y prerrequisitos sin evidencia; demostración sólo autoevaluada, que deja de señalarse tras una reconstrucción.
- **Ejercicios.**
  - La auditoría de ejercicios queda como prueba de regresión (ids por unidad, demostración, dificultad, habilidades, errores típicos).
  - El hallazgo de los ids repetidos queda fijado: son 8.
  - Las respuestas nuevas se recalculan de forma independiente (serie, cuadratura del núcleo de Gaver, factoriales).
- **Evaluación acumulativa:**
  - es reproducible;
  - tiene un bloque por pregunta;
  - incluye las transversales;
  - respeta el límite de bloque.
- **Problemas abiertos:** están separados de los ejercicios y tienen referencias.
- Las plantillas transversales pasan además por la prueba general de exámenes, con 12 semillas comparadas contra la evaluación numérica.

Suite completa: 288 pruebas, `tsc` limpio y compilación correcta.

### 9.6 Limitaciones

- La reconstrucción no comprueba que el estudiante sepa dónde se usa cada hipótesis, porque el currículo no registra esa relación paso a paso. Se pide como estrategia, sin corrección.
- Los distractores de las justificaciones pueden ser fáciles de descartar cuando las justificaciones de una prueba son muy distintas entre sí.
- La interfaz nueva (reconstrucción, diagnóstico, evaluación acumulativa) se comprobó con `tsc` y con pruebas de su lógica, **no en un navegador**.
- 15 unidades siguen sin plantillas de examen.

### 9.7 Próximo paso

XIII-F: clasificación de las 630 referencias (con atención a las de operadores, densidad espectral de potencia y wavelets), separación entre «menciona» y «demuestra», pruebas de mutación del propio conjunto de pruebas, y funciones de estudio (notas, marcadores, historial, registro de errores, búsqueda, exportación, progreso).

---

## 10. Fase XIII-F: bibliografía, validación y experiencia de estudio

Fecha: 11 de diciembre de 2026.

### 10.1 Problemas encontrados

1. **«Verificada» no es «demostrada».** Las 680 referencias tenían un nivel de verificación (texto, índice, encabezados, externa), pero nada decía si el pasaje citado **demuestra** el enunciado del laboratorio, sólo lo enuncia, lo menciona o lo deja como ejercicio. Es la misma confusión que el usuario señaló al comienzo de la fase XIII, ahora del lado de las fuentes.
2. **Cuatro resultados marcados como «libro» sin una fuente que los demuestre:** `s-algebra`, `se-necesaria`, `cx-completo` y `psd-welch`. La fuente sólo es complementaria o sólo enuncia.
3. **Unidades sin libro en la biblioteca.** Operadores (Kreyszig, Brezis), densidad espectral (Welch, 1967) y wavelets (Mallat) tienen las 24 referencias `externa`. La regla general «fuente principal ⇒ demuestra» no basta para ellas.
   - **Hallazgo concreto:** el artículo de Welch **no** demuestra el teorema de Wiener–Khinchin (sólo lo usa) ni la inconsistencia del periodograma (la da por conocida), aunque las dos referencias lo sugerían.
4. **Pruebas sin control de calidad.** No había forma de saber si las pruebas detectan errores reales.
5. **Estudio.** Ya existían el cuaderno de investigación, la exportación del cuaderno y el historial de exámenes. Faltaba:
   - búsqueda;
   - marcadores;
   - notas por resultado;
   - historial de unidades;
   - registro de errores;
   - un resumen de progreso;
   - la exportación e importación de los datos de estudio.

### 10.2 Correcciones

- **Nuevo eje `support` en cada referencia** (`curriculum/refSupport.ts`): demuestra, sólo enuncia, sólo menciona, define, lo plantea como ejercicio, contexto de la unidad o relacionado.
  - Se asigna con reglas explícitas y documentadas en el código. Una regla se corrigió durante la fase: «Apostol lo enuncia para…» describe la forma del enunciado, no la falta de prueba, y no cuenta como «sólo enuncia».
  - Las 16 referencias de operadores, densidad espectral y wavelets que no son de contexto ni de definición tienen **anotación manual**, con una nota de por qué.
  - La etiqueta se muestra junto al nivel de verificación en cada lista de referencias.
- **Distribución (680 referencias):**

| apoyo | texto | índice | encabezados | externa |
|---|---|---|---|---|
| demuestra | 224 | 6 | — | 36 |
| define | 98 | 2 | — | 9 |
| sólo enuncia | 12 | — | — | 7 |
| sólo menciona | — | — | — | 1 |
| ejercicio | 6 | — | — | — |
| relacionado | 86 | 14 | — | 26 |
| contexto | 90 | 37 | 9 | 17 |

- **La cifra que importa.**
  - De los 313 resultados no citados, **240 tienen una fuente que los demuestra** y **213 tienen esa fuente verificada en el texto del PDF**.
  - Los 73 restantes tienen prueba propia del laboratorio y referencias que sólo tratan el tema. Se marcan así; no se presentan como respaldados.
  - Son dos criterios distintos de «prueba completa en el laboratorio», que se mide aparte: 311 completas y 309 con la cadena completa.
- **Procedencia corregida a «laboratorio»** en los cuatro resultados sin fuente que los demuestre. Una prueba nueva impide que reaparezca un «libro» sin fuente que demuestre.
- **Verificación independiente de las 260 citas de teoremas y definiciones de Apostol** con `tools/verificar_apostol.py`, que lee el texto del PDF (no incluido en el repositorio):
  - localiza cada enunciado, tolerando los daños del OCR («Teorema 8,22», «Deñnición»);
  - calcula su página a partir de los encabezados, incluidas las primeras páginas de capítulo con el número al pie;
  - **resultado: 259 de 260 encontradas con página compatible (±1).** La que falta (teorema 7.15) no aparece en el OCR y ya estaba declarada como verificada sólo por el índice.
  - Cuatro enunciados con el número destruido por el OCR se localizaron a mano; están listados en el script.
- **Pruebas de mutación** (`lab-src/tools/mutacion.mjs`): 11 mutantes, cada uno con un solo cambio:
  - factor $1-8s$;
  - laplaciano de cinco puntos;
  - arranque del salto de rana;
  - normalización de Gaver;
  - cola de Parseval;
  - crédito con una pista;
  - puntaje de la reconstrucción;
  - aviso de dependencia de pistas;
  - estado de un citado;
  - respuesta de una plantilla;
  - clasificación de una definición.

  **El primer pase detectó 10 de 11.** Sobrevivió el cambio del crédito con una pista de 0,85 a 0,9: ninguna prueba fijaba ese valor. Se añadió la prueba, y el segundo pase detectó **11 de 11**.
- **Página «Estudio»** (`#/estudio`). La lógica es pura, en `storage/study.ts`, y está probada sin navegador. Incluye:
  - búsqueda en 418 definiciones y resultados, sin distinguir mayúsculas ni tildes, que exige todas las palabras y da más peso al nombre;
  - marcadores y nota personal en cada tarjeta de resultado;
  - historial de las 50 últimas unidades visitadas;
  - registro de errores, con la retroalimentación que se mostró (que ahora se guarda con el intento) y si el ejercicio se acertó después;
  - progreso por unidad;
  - exportación e importación en JSON, que fusiona sin duplicar intentos y conserva la nota más reciente.

  No se añadió nada decorativo.

### 10.3 Resultados afectados

- Cambia la procedencia de cuatro resultados (de «libro» a «laboratorio»). Ningún enunciado ni demostración cambia.
- Pruebas: 288 → 299.

### 10.4 Referencias verificadas

- Apostol: 259 de 260 citas comprobadas automáticamente contra el texto.
- No se repitió la comprobación automática para Stein, Strauss, Churchill y los demás libros. Sus niveles siguen siendo los de las fases anteriores, verificados pasaje por pasaje al escribirlos.
- Las anotaciones manuales de Kreyszig, Brezis, Mallat y Welch se basan en el contenido conocido de esas obras, sin texto en la biblioteca. Por eso siguen como `externa`.

### 10.5 Pruebas ejecutadas

`tests/audit13f.test.ts` (13 pruebas):
- todas las referencias clasificadas;
- las reglas, incluido el caso «lo enuncia para…»;
- la revisión manual completa en las tres unidades;
- el recuento 313 / 240 / 213;
- ningún «libro» sin fuente que demuestre;
- notas, marcadores, historial, registro de errores, búsqueda con resultados reales, exportación e importación de ida y vuelta, y rechazo de un archivo de otra versión;
- el crédito exacto, que cierra el hueco hallado por mutación.

Suite completa: 299 pruebas. Mutación: 11 de 11. `tsc` limpio y compilación correcta.

### 10.6 Limitaciones

- La clasificación por reglas es una presunción, revisada a mano sólo en tres unidades. Una revisión pasaje por pasaje de las 266 marcadas «demuestra» requeriría leer cada una contra el PDF, y no se hizo.
- El verificador de páginas cubre sólo Apostol.
- La página «Estudio» y las herramientas de las tarjetas no se probaron en un navegador.

---

## 11. Cierre de la fase XIII

| | antes de XIII | después de XIII |
|---|---|---|
| resultados | 292 | 325 |
| prueba completa | sin medir | 311 |
| citados (sin prueba aquí, con ruta) | sin distinguir | 12 |
| cadena completa hasta los axiomas | 185 (medida en XIII-A) | 309 (95 %) |
| referencias con apoyo clasificado | 0 | 680 |
| resultados con fuente que los demuestra y verificada en texto | sin medir | 213 de 313 |
| ejercicios | 400 | 413 |
| pruebas automáticas (Vitest) | 235 (al cerrar XIII-A) | 299 |
| mutantes detectados | sin medir | 11 de 11 |

**Lo que sigue abierto (no se hizo y se dice):**
- convergencia del salto de rana en 2D;
- teoría de elementos finitos en 2D;
- Mercer;
- Talbot y Gaver–Stehfest acelerado;
- las pruebas en $\mathbb R^2$ que remiten a «la misma prueba»;
- la revisión pasaje por pasaje de las fuentes que no son Apostol;
- la prueba en navegador de la interfaz nueva.

## 12. Fase XIV-A · prueba de la interfaz en un navegador

Hasta XIII-F la interfaz nueva sólo se había comprobado por su lógica y por la compilación. En XIV-A se abrió el
build en Chromium sin interfaz (`lab-src/tools/navegador*.py`), sin servidor: Playwright responde las peticiones
desde `lab/` por interceptación. Ancho de pantalla de 412 px, como un teléfono.

Cobertura: las 50 unidades (con todos los `<details>` abiertos), las 15 páginas de laboratorio, la búsqueda, el
flujo completo de reconstrucción de una prueba, la evaluación acumulativa hasta el bloque XI y la batería de 86
pruebas del motor ejecutada dentro del navegador (86 de 86).

| problema encontrado | corrección |
|---|---|
| El historial repetía una unidad visitada dos veces no seguidas | una entrada por unidad, la más reciente; también al importar (test) |
| En las tablas de los widgets, «3,2e-1» se partía en «3,2e-» / «1» en pantallas estrechas | celdas numéricas sin corte y tabla con desplazamiento horizontal |
| Etiquetas del gráfico de barras de inversión encima de la leyenda | leyenda arriba, etiquetas inclinadas, margen automático |
| `\|s\|^{-1/2}` y otras notas de los widgets en Unicode o sin renderizar | notas y cabeceras en LaTeX |
| Botones de la reconstrucción sin el estilo del sitio | dentro de `.actions`; botones ↑ ↓ con tamaño táctil |
| La reconstrucción fallida contaba como «intento» de ejercicio y la unidad mostraba «0 %» | progreso separa ejercicios y pruebas reconstruidas; el registro de errores nombra la prueba |
| El bloque III no tenía plantilla de examen: la acumulativa lo saltaba en silencio, aunque promete una pregunta por bloque | plantilla nueva (cota a priori de Banach) con su error típico; test que exige plantilla en cada bloque |
| El test de XIII-E comparaba contra «los bloques que tienen plantilla», y por eso no lo detectaba | el test nuevo compara contra todos los bloques |
| Un título de ejemplo con LaTeX se mostraba como texto | títulos de ejemplos, contraejemplos, experimentos y problemas abiertos pasan por `Md` |
| `Md` no conocía el código en línea: aparecían comillas invertidas | soporte de `` `código` `` |

Se añadió `tests/katex.test.ts`, que no existía: compila en KaTeX estricto todas las cadenas del currículo (más de
10 000) y cada plantilla de examen con 25 semillas, y comprueba que no queden `$` sueltos. Antes se verificó que el
detector sí detecta una macro inexistente, una llave sin cerrar y un `$` suelto. Resultado: ninguna fórmula rota.

Límites: Chromium es el único motor probado (no Safari ni Firefox); las fuentes de Google no cargan en el entorno
de prueba, así que la tipografía real no se vio; la interacción táctil se simuló con clics.

## 13. Fase XIV-B · revisión pasaje por pasaje de las fuentes que no son Apostol

Alcance: las 94 referencias a libros distintos de Apostol que figuraban como «demuestra» en un resultado.
`tools/verificar_paginas.py` traduce la página impresa a la del PDF (con un caso explícito para Churchill,
escaneado a dos páginas por hoja: la hoja $i$ contiene las páginas $2i-16$ y $2i-15$), busca los rótulos de la
cita y un marcador de demostración. Todo lo que no pasó las tres pruebas se leyó a mano; Boyce y Marsden, que son
escaneos sin texto, se leyeron con OCR de las páginas citadas. Las decisiones, con la evidencia de cada una, están
en `lab-src/src/curriculum/revisionXIV.ts` (31 cambios y 25 confirmaciones sin cambio), y un test exige que
cada entrada coincida con exactamente una referencia.

Categoría nueva: **deriva** — la fuente da un argumento, pero formal (operaciones sin justificar) o parcial (deja
pasos al lector, usa hipótesis más fuertes o cubre un caso particular). Antes estos casos sólo podían quedar como
«demuestra» (exagerado) o «enuncia» (injusto).

| hallazgo | referencias |
|---|---|
| Schiff no demuestra la inversión de Fourier (su teorema A.14 remite a Jerri), así que su prueba de Bromwich es una reducción | `br-formula` → deriva, página corregida a 151–152 |
| Strauss prueba los principios variacionales para el laplaciano **suponiendo** que el mínimo existe, y la completitud sólo para funciones de prueba; no trata la versión abstracta de operadores compactos | 4 resultados `es-*` → relacionado |
| Osgood: derivaciones formales con distribuciones (peine III, valor principal de $1/x$) | 7 → deriva |
| Oppenheim: convolución por superposición sin convergencia; BIBO con la necesidad como problema; aliasing cualitativo | 4 → deriva |
| Stein deja la fórmula del núcleo de Fejér al ejercicio 15; observa la ortonormalidad sin cálculo (p. 77, no 72–73) | 2 |
| Schiff prueba $F(s)\to0$ sólo con orden exponencial | `ld-limite` → deriva |
| Citas que apuntaban a ejemplos o a rótulos inexistentes | `br-residuos`, `nu-conv`, `gr-dirichlet`, 4 rótulos de Strauss |
| El semiplano es un ejercicio en Strauss; §8.5 no tiene ortogonalidad de Galerkin ni errores | `gr-semiplano` → ejercicio, `nu-galerkin` → relacionado |
| Páginas comprobadas en el texto: suben de «índice» a «texto» | 4 de Brigham, Arzelà–Ascoli en Marsden (pp. 272–273, prueba en 299–301) |
| Confirmadas sin cambios tras leerlas | Churchill (10, pruebas en prosa), Boyce (4, por OCR), Strauss (6), Stein, Schiff, Ogata, Oppenheim (1 cada uno) |

Consecuencias: 12 resultados quedaron sin ninguna fuente que los demuestre y pasan a «demostración del
laboratorio» (sus pruebas no cambian). Resultados no citados con una fuente que los demuestra: 240 → **217**;
con esa fuente verificada en el texto: 213 → **193**. Las cifras bajan porque ahora miden lo que las fuentes hacen,
no lo que se presumía.

Límites: la lectura manual de Churchill se hizo sobre un OCR de dos columnas mezcladas; la de Boyce y Marsden,
sobre OCR propio. Las referencias «relacionado» y las de unidades completas no se revisaron con este detalle.

## 14. Fase XIV-C · huecos teóricos cerrados

| hueco (limitación declarada en XIII) | qué se hizo | comprobación |
|---|---|---|
| Convergencia del salto de rana de la membrana en 2D («no demostrado aquí») | `nu-onda-2d`: $\|e^n\|_h\le\frac{t_n(t_n+\Delta t)}{24}(\Delta t^2M_t+h^2(M_x+M_y))$ para $\nu\le\frac1{\sqrt2}$, por modos de senos, polinomios de Chebyshev ($|U_j|\le j+1$) y Parseval | implementación independiente: la cota se cumple en cada paso para $\nu=0{,}25$, $0{,}5$ y $1/\sqrt2$; la razón error/cota es constante al refinar (0,040 y 0,019), así que la cota captura el orden $h^2$; con $\nu=0{,}75$ se viola (mutación). El estudio de malla mide ahora también la norma $L^2$ discreta |
| Teorema de Mercer (citado) | prueba completa en 8 pasos (diagonal no negativa de un núcleo positivo, Cauchy–Schwarz, teorema espectral, Dini) y teorema de Dini nuevo (`u-dini`, Apostol ej. 9.9) | Green de $-u''$: el error uniforme decrece, la cota del paso 8 se cumple, y $\sum\frac1{n^2\pi^2}=\frac16$ |
| Pruebas en $\mathbb R^2$ «como en $\mathbb R$» | `fub-heine-borel` (bisección), `fub-fundamental` (lema fundamental con rectángulos), `fub-transferencia` (qué se traslada y por qué) | un test recorre las dependencias de las pruebas trasladadas y exige que sólo toquen la geometría de $\mathbb R$ a través del lema fundamental |

El test de traslación **encontró una dependencia real**: la prueba de que el límite c.t.p. de medibles es medible
usaba $g=\frac1{1+x^2}$, integrable por ser Riemann, y por esa vía arrastraba la integral de Riemann y la
compacidad de $[a,b]$. Se sustituyó por $g=\sum_k\frac{2^{-k}}{2k}\chi_{[-k,k]}$, construida sólo con escalonadas;
la prueba unidimensional queda más simple y vale tal cual en el plano.

Dos citas a Apostol escritas de memoria al redactar se corrigieron contra el texto antes de publicar: Heine–Borel
está en la p. 70 (no 75) y la extensión a $\mathbb R^n$ en §15.1–15.3, pp. 491–493 (no 495–497).

Siguen abiertos, a propósito: la teoría de elementos finitos en 2D (`nu-fem-2d`, citado), las tasas de
convergencia de Talbot y de Gaver–Stehfest acelerado (resultados de investigación numérica), el orden 2 nodal de
la membrana (sólo se deduce $O(h)$ de la cota $L^2$) y el resto de citados (Carleson, Kolmogorov, Paley–Wiener,
Riesz, Daubechies, Tychonoff…), que están fuera del alcance de un curso.

Estado: 330 resultados, 317 completos, 11 citados, 315 con cadena completa; 319 tests; mutación 11 de 11.
