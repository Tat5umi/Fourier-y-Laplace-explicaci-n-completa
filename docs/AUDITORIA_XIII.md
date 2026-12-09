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
