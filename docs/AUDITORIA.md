# Auditoría (fase I) y estado tras las fases II–III

Fecha: diciembre de 2026.

## 1. Diagnóstico del sitio estático original

Cada laboratorio del sitio se clasificó según lo que realmente muestra:

- **Analítico**: dibuja una fórmula exacta.
- **Numérico**: calcula con un algoritmo cuyo error importa.
- **Ilustrativo**: comunica una idea, pero no es un cálculo verificable.

| Página | Laboratorio | Tipo | Observaciones |
|---|---|---|---|
| series | Epiciclos, sumas parciales, Gibbs | Analítico | Coeficientes en forma cerrada; correcto |
| series | "Energía capturada" con Fejér activado | Numérico | **Etiqueta errónea**: con Fejér la suma no es una proyección ortogonal y el cociente no es la energía capturada (Parseval no aplica) |
| series | Ecuación del calor | Analítico | Serie truncada; correcto |
| fourier | Máquina de enrollar | Ilustrativo | Correcto como ilustración |
| fourier | Espectrograma | Numérico | El suavizado de la imagen **altera los datos**; debería decirlo o no suavizar |
| fourier | Muestreo, aliasing, FFT | Numérico | Correcto; sin métricas de error |
| laplace | Superficie \|F(s)\| | Analítico | El motor canvas ordena por profundidad media (algoritmo del pintor): hay artefactos de oclusión cerca de los polos |
| laplace | Contorno de Bromwich animado | **Ilustrativo** | No integra nada; debe presentarse como ilustración, no como cálculo |
| z | Mapa z = e^{sT}, Fibonacci | Analítico | Correcto |
| aplicaciones | 13 laboratorios | Mixto | RK4 de paso fijo sin control de error |

Problemas transversales:

- No se podía escribir una función propia. Sólo había ejemplos fijos.
- Ningún resultado numérico venía con su error.
- No había pruebas automáticas.
- Había código duplicado entre páginas.
- Faltaba el fallo explícito ante parámetros inválidos.

## 2. Qué se construyó (fases II–III)

Se construyó un laboratorio nuevo en `lab/` con el código fuente en `lab-src/`. La arquitectura está en [ARQUITECTURA.md](ARQUITECTURA.md). Todos sus resultados son **numéricos con error estimado** o **exactos verificados**, y lo ilustrativo se separa en el nivel *Visual*.

| Laboratorio | Qué calcula | Método | Verificación |
|---|---|---|---|
| Constructor · Fourier | $\hat f(\omega)$ de cualquier $f$ | Gauss–Kronrod adaptativa por frecuencia + FFT independiente | Plancherel, Heisenberg, reconstrucción, avisos de truncamiento |
| Constructor · Serie | $c_n$, sumas parciales, Fejér | GK vectorial con detección de saltos | Gibbs (0.08949), Parseval, orden de convergencia medido |
| Constructor · Laplace | $F(s)$ | Simbólico (Nerdamer) + GK en $[0,\infty)$ | Acuerdo simbólico/numérico, abscisa estimada, detección de crecimiento superexponencial, ida y vuelta por residuos o Talbot |
| Verificación | Cuadraturas, series, inversión, FFT | Trapecio, Simpson, Gauss–Legendre, GK; Talbot, Stehfest, Bromwich, residuos | Órdenes por mínimos cuadrados en log-log; Stehfest falla en funciones oscilatorias, como predice la teoría |
| Plano complejo | $\log\|F\|$, $\arg F$, polos, ceros, franjas de convergencia | Aberth–Ehrlich, residuos por integral de contorno | Señal bilateral distinta para cada franja |
| Sistemas | EDO lineales de orden n | Laplace con aritmética polinómica exacta + fracciones parciales | Comparación con Dormand–Prince 5(4) y RK4: error < 1e-8 |
| Cuaderno | Investigaciones y corridas | IndexedDB | Exportación e importación JSON, CSV, enlaces reproducibles |
| Pruebas | 52 pruebas en el navegador | Las mismas de `npm test` | 52/52 en Chrome de escritorio y de móvil |

## 3. Pruebas ejecutadas

- `npm test`: 63/63. Son las 48 numéricas y las 4 simbólicas de la batería, más 11 de integración de los trabajos del worker.
- Pruebas en el navegador (Playwright, Chromium):
  - Las 7 rutas del laboratorio, en escritorio (1360 px) claro y en móvil (390 px) oscuro.
  - Sin errores de consola, sin cajas de fallo con los valores por defecto y sin desbordamiento horizontal.
  - La página Pruebas da 52/52.
- Sitio: `index`, `edp` y `bibliografia` sin errores de KaTeX ni de consola.

## 4. Problemas encontrados y corregidos en esta fase

- El cliente del worker convertía en objeto los resultados que eran arreglos, y la página Pruebas se quedaba en blanco. **Corregido.** Además se añadió un límite de errores por laboratorio, para que un fallo de dibujo nunca deje la página vacía.
- Con los valores por defecto, la ventana de frecuencias ($\Omega=20$) truncaba un espectro que decae como $1/\omega^2$. **Ahora $\Omega=100$**, y el aviso sigue activo si el usuario la reduce.
- La forma cerrada en LaTeX mostraba 10 cifras y "cos 1t". **Ahora** muestra 6 cifras significativas y simplifica los exponentes unitarios. La versión evaluable conserva toda la precisión.
- Plotly no veía los colores del tema oscuro, y los ejes quedaban invisibles. **Corregido.**
- Nerdamer `ilt` falla en muchas funciones racionales. Se sustituyó por fracciones parciales propias por residuos, y el resultado se contrasta numéricamente.
- Talbot pierde precisión (~1e-4) en $F$ con polos cerca del eje imaginario. Cuando $F$ es racional se usan residuos. La limitación está documentada en la pestaña *Teórico*.

## 5. Fase IV (diciembre de 2026)

**Corregido en el sitio:**

- *Series, Gibbs con Fejér.* Ya no muestra "energía capturada", porque $\sigma_N$ no es una proyección ortogonal. Muestra el error cuadrático relativo de $\sigma_N$, calculado exactamente con los coeficientes $(1-n/(N+1))c_n$, junto al de $S_N$, que siempre es menor.
- *Espectrograma 3D.* Se quitó el suavizado 3×3. Cada cara es una medición, y la agrupación usa el máximo.
- *Contorno de Bromwich.* Ahora está rotulado como ilustración y enlaza al cálculo real en el laboratorio.

**Nuevos laboratorios:**

| Laboratorio | Qué mide | Verificación |
|---|---|---|
| Señales | Espectro con 5 ventanas, picos con interpolación parabólica, emparejamiento contra componentes conocidas (detectada, tapada, fundida, ausente), STFT, filtro ideal; datos de CSV, audio o micrófono | Métricas de ventanas medidas = Harris (1978); fuga, resolución y aliasing como pruebas que exigen que el fenómeno ocurra |
| Convolución | Cuadratura punto a punto, suma de Riemann por FFT, teorema de convolución, lineal frente a circular, rendimiento | rect·rect, gaussianas, exponenciales y RC frente a formas cerradas (error < 1e-11); teorema con error ~1e-15 |
| Incertidumbre | $\sigma_t\sigma_\omega$ por la identidad de la derivada y por momentos espectrales | Gaussiana 1/2, Hermite $n+\frac12$, $e^{-\lvert t\rvert}$ $1/\sqrt2$, sech $\pi/6$, triángulo $\sqrt{3/10}$; el rectángulo diverge como $\Omega^{1/2}$ |

**Hallazgos durante la fase:**

- Corregí una afirmación que había escrito sobre el relleno con ceros. La medición mostró que el relleno **sí** puede revelar dos picos que la malla de casillas no veía. Lo que no puede es separar tonos que el lóbulo principal funde. El texto de teoría y el aviso ahora dicen eso, y una prueba (spec-6) lo fija.
- El emparejamiento de picos con componentes asignaba el mismo pico a dos componentes. Ahora es uno a uno, con una tolerancia limitada a la mitad de la distancia a la componente vecina.
- La suma de Riemann muestreaba una celda fuera del soporte. Corregido; con la regla del punto medio, el error medido es de orden 2.
- Pegar un enlace con otros parámetros en la misma pestaña no recargaba el laboratorio. Ahora se vuelve a montar en cada navegación.

**Pruebas:** 90/90 en Vitest; 74/74 en el navegador.

## 6. Fase V: EDP numéricas

Hay un laboratorio nuevo, **EDP**, con tres ecuaciones. En cada una, el esquema numérico se compara con la solución exacta.

| Ecuación | Esquemas | Referencia exacta | Qué se mide |
|---|---|---|---|
| Calor (Dirichlet o Neumann) | FTCS, BTCS, Crank–Nicolson | Serie de senos o cosenos por cuadratura adaptativa, con cota de la cola | Error, $G(\theta)$ de von Neumann, violación del principio del máximo, variación total, orden en malla |
| Ondas (cuerda fija) | Salto de rana | d'Alembert con extensiones impares periódicas (exacta para cualquier $f$; $g$ por cuadratura tabulada con Hermite cúbico) | Error, CFL, energía discreta, dispersión numérica, orden |
| Laplace (cuadrado) | Jacobi, Gauss–Seidel, SOR | Serie con $\sinh$ evaluado sin desbordamiento | Error de discretización, radio espectral medido frente a teoría (Young), barrido de $\omega$ |

**Hallazgo.** La violación del principio del máximo no detecta las oscilaciones de Crank–Nicolson con $r$ grande: en el escalón, los valores se quedan en $[0,1]$, pero alternan. Se añadió la variación total, que la ecuación exacta nunca aumenta. Con $r=50$ crece a más de 1,5 veces la inicial, y una prueba lo exige.

**Pruebas:** 103/103 en Vitest; 86/86 en el navegador. Se añadieron 12 pruebas de EDP: órdenes 2, 1 y 2; FTCS estable con $r=0{,}48$ e inestable con $0{,}52$; oscilaciones de CN; conservación del promedio con Neumann; salto de rana exacto con $\nu=1$; energía conservada; dispersión; radio espectral de SOR; orden 2 en Laplace.

## 7. Fases VI y VII (inicio): sistema pedagógico y primeras unidades de análisis

**Diagnóstico.** El laboratorio tenía la teoría dispersa en las pestañas *Teórico* de cada sección. Faltaba:

- una ruta ordenada;
- prerrequisitos explícitos;
- ejercicios con corrección;
- una medida de dominio;
- una trazabilidad bibliográfica fina.

Los fundamentos de análisis (supremo, sucesiones, series, espacios, Lebesgue) no existían.

**Implementado:**

- **Modelo de datos tipado** (`lab-src/src/curriculum/`). Contiene conceptos, unidades, definiciones, teoremas con hipótesis, conclusión, tipo lógico, resultados usados y demostración paso a paso, ejemplos, contraejemplos, experimentos, ejercicios y referencias. Las referencias llevan un nivel de verificación: texto, índice, encabezados o externa.
- **Mapa de dependencias** con 50 unidades en 11 bloques. Va de los números reales a Fourier, Laplace, EDP y señales. Cada unidad tiene prerrequisitos, bibliografía verificada y enlaces a los laboratorios existentes. Se muestra como grafo por capas y como lista.
- **Mapa bibliográfico.** Incluye una matriz tema × libro y los temas que la biblioteca no cubre: análisis funcional, Sobolev, medida con σ-álgebras, Welch y wavelets. Esos temas se marcan como ampliación con fuentes externas no verificadas.
- **Demostraciones guiadas.** Muestran el objetivo y la estrategia; luego, para cada paso, una pista conceptual, una pista técnica, el paso con su justificación y enlaces a los resultados que usa. También hay errores frecuentes y estrategias alternativas.
- **Ejercicios con corrección:**
  - numéricos, que reconocen errores típicos;
  - de opción única y múltiple, con retroalimentación por opción;
  - de ordenar los pasos de una demostración;
  - demostraciones autoevaluadas con una lista de control.
- **Dominio medido sólo con ejercicios:**
  - las pistas reducen el crédito y ver la solución lo anula;
  - la autoevaluación vale como máximo la mitad;
  - para dar una unidad por dominada se exige un 80 % ponderado, al menos 5 habilidades y al menos una demostración.
- **Tres unidades completas** del bloque I: números reales (supremo y completitud), sucesiones (incluido Cauchy) y series. Cada una tiene motivación, prerrequisitos, objetivos, notación, definiciones con lectura de los símbolos, entre 7 y 10 resultados con demostración completa, 5 ejemplos graduados, 4 contraejemplos con la hipótesis que falla, un experimento interactivo con «qué no se puede concluir» y 8 ejercicios que cubren las 7 habilidades.

**Verificación bibliográfica.** Los libros se leyeron en sus PDF:

- **Con capa de texto:** Apostol (*Análisis matemático* y *Calculus*), Stein–Shakarchi, Brown–Churchill, Strauss, Schiff, Osgood, Oppenheim, Brigham y Lay.
- **Por OCR:**
  - Marsden–Hoffman (índice);
  - Rosenlicht (índice, de baja calidad);
  - Spivak (no tiene índice legible: los capítulos se identificaron por los encabezados de página).
- **Copia parcial:** Körner (61 páginas).

En las tres unidades escritas, los teoremas citados de Apostol se localizaron en el texto con su número y su página impresa. Por ejemplo: axioma 10 en la p. 11, teorema 8.6 en la p. 225, teorema 4.8 en la p. 88 y teorema 8.33 en la p. 240. Cuando la demostración es propia, el resultado se marca «elaboración del laboratorio». Cuando el libro usa otras hipótesis u otro enfoque, se indica. Algunos casos:

- Apostol prueba Bolzano–Weierstrass para conjuntos, no para sucesiones.
- Apostol enuncia el criterio del cociente con lím sup.
- Apostol construye la integral de Lebesgue con funciones escalonadas, sin σ-álgebras.

**Errores encontrados en esta fase:**

- un error típico mal calculado en un ejercicio (un término de la sucesión);
- una desigualdad que no era estricta en la prueba de existencia de √2;
- la cota de la reordenación de Riemann estaba mal formulada: el error se acota por el término del último cruce, no por el último término;
- numeraciones del índice de Marsden que el OCR no permitía asegurar, ahora citadas por título.

**Pruebas:** 117/117 en Vitest; 14 son nuevas y cubren la integridad del grafo y de las unidades, los correctores, el dominio y los experimentos. En el navegador, 86/86.

## 7b. Fase VII (continuación): espacios métricos, continuidad, convergencia uniforme

**Implementado.** Tres unidades completas más, con la misma estructura que las anteriores (8 ejercicios por unidad, las 7 habilidades, 5 ejemplos de nivel 1 a 5, 4 contraejemplos):

- **Espacios métricos (bloque III).** Métrica, bolas, interior, abiertos y cerrados, adherencia, subespacios, convergencia. Resultados demostrados: Cauchy–Schwarz, d₁, d₂ y d∞ son métricas, su equivalencia en ℝⁿ (con la constante n), toda bola es abierta, uniones e intersecciones, caracterización secuencial de los cerrados, unicidad del límite. El ejemplo de nivel 5 muestra que en C[0,1] d₁ y d∞ no son equivalentes (funciones tienda).
- **Continuidad (bloque I).** Límite, continuidad, continuidad uniforme, Lipschitz y módulo de continuidad. Resultados: caracterización secuencial, composición, preimágenes de abiertos, Bolzano por supremo, valores extremos, Lipschitz ⇒ uniforme y teorema de Heine.
- **Convergencia puntual y uniforme (bloque II).** Caracterización por el supremo, continuidad del límite uniforme (argumento ε/3), condición de Cauchy uniforme, criterio M de Weierstrass y continuidad de la suma de una serie. Ejercicio integrador: una serie de Fourier con Σ|cₙ| < ∞ converge uniformemente a una función continua, y la onda cuadrada no puede hacerlo.
- **Tres experimentos nuevos** (funciones puras en `experiments.ts`, probadas):
  - bolas unidad de ‖·‖ₚ, búsqueda de violaciones de la desigualdad triangular (encuentra la de p = 1/2, con cociente 2) y distancias d₁, d₂, d∞ de las tiendas;
  - δ(ε) óptimo a partir de un módulo de continuidad muestreado, comparado con las fórmulas exactas para x², 1/x y √x;
  - error uniforme Mₙ = sup|fₙ − f| frente a la fórmula exacta, primer n con Mₙ < ε, e integrales por Simpson (ejemplo 2 de Apostol: ∫fₙ → 1 con fₙ → 0).
- El mapa añade la arista series → convergencia uniforme (las series de funciones la necesitan).

**Verificación bibliográfica.** Todos los resultados de Apostol citados se localizaron en el texto con número y página impresa. Por ejemplo: definición 3.32 en la p. 73; ejemplos de métricas 8 y 9 en la p. 74; teoremas 3.35 y 3.37 en la p. 76; teorema 4.16 en la p. 95; teorema 4.23 en la p. 99; teorema 4.32 (Bolzano) en la p. 103; teorema 4.47 (Heine) en la p. 110; definición 9.1 en la p. 268; teoremas 9.2, 9.3 y 9.6 en las pp. 269–271. Las secciones de capítulo se tomaron del índice del libro. Diferencias señaladas en las unidades:

- Apostol prueba Heine con recubrimientos; aquí se usa Bolzano–Weierstrass.
- Apostol enuncia los valores extremos para compactos de un espacio métrico; aquí sólo para [a, b], porque la compacidad es una unidad posterior.
- Apostol caracteriza los cerrados por puntos adherentes; aquí se usan sucesiones.
- Apostol presenta d₁ y d∞ como ejemplos sin demostración.

Marsden, Rosenlicht y Apostol *Calculus* quedan como referencias complementarias verificadas sólo en el índice; Spivak, por encabezados de capítulo.

**Errores encontrados y corregidos:**

- números de sección de Apostol mal asignados en el primer borrador (por ejemplo, §4.7 en lugar de §4.8), corregidos contra el índice;
- el módulo de continuidad muestreado no veía las ventanas pegadas al extremo derecho, de modo que δ(ε) para x² en [0, 10] salía mal; ahora la rejilla se agrupa en los dos extremos;
- los textos de los experimentos se mostraban sin interpretar LaTeX ni negritas (también en la unidad de números reales); ahora pasan por el mismo intérprete que el resto;
- en móvil, las tablas anchas y los pares de gráficos desbordaban; se apilan.

**Pruebas:** 125/125 en Vitest; 8 son nuevas (registro e integridad, normas y bolas, triangular, tiendas, δ(ε) exacto, colapso de δ cerca de la singularidad, supremos e integrales, errores típicos de los ejercicios numéricos). Playwright en escritorio claro y móvil oscuro, sin errores, sin LaTeX sin interpretar y sin desbordamiento horizontal.

## 7c. Fase VII (continuación): derivada, integral de Riemann, intercambio de límites

**Implementado.** Tres unidades completas más (ya son nueve), con la estructura de siempre:

- **Derivabilidad y valor medio (bloque I).** Forma de Carathéodory, derivable ⇒ continua, regla de la cadena (sin dividir por f(x) − f(c)), Fermat, Rolle, valor medio, monotonía/constancia/Lipschitz, Darboux y Taylor con resto de Lagrange. Ejercicio integrador: |cₙ(f)| ≤ máx|f′|/|n| para f periódica de clase C¹.
- **Integral de Riemann (bloque I).** Sumas de Darboux, refinamiento, condición de Riemann, integrabilidad de monótonas y de continuas (vía Heine), |∫f| ≤ ∫|f| y las dos partes del teorema fundamental. Ejemplo de nivel 5: la función de Thomae es integrable. Contraejemplo clave para el bloque IV: la función de Dirichlet es límite monótono de funciones integrables y no es integrable.
- **Intercambio de límites (bloque II).** Límite uniforme e integral (con la prueba de la integrabilidad del límite), integración término a término, límite de derivadas y derivación término a término. Ejemplos: el logaritmo como serie, la ecuación del calor para t > 0 y una serie trigonométrica uniformemente convergente que es la serie de Fourier de su suma.
- **Tres experimentos nuevos:**
  - cociente incremental en punto flotante: truncamiento O(h) y O(h²) frente a redondeo, con h óptimo ≈ 10⁻⁸ y cocientes laterales ±1 en |x|;
  - sumas de Darboux con ínfimos y supremos **exactos** (en la función de Thomae, con el menor denominador del subintervalo);
  - cinco sucesiones frente a los teoremas de intercambio, con sup|fₙ − f|, |∫fₙ − ∫f| y sup|fₙ′ − g| comparados con fórmulas exactas.
- En el mapa, la integral de Riemann pasa a depender también de la derivada (el segundo teorema fundamental usa el valor medio). Las integrales impropias quedan para el bloque de transformadas.

**Verificación bibliográfica.** Resultados de Apostol localizados con número y página impresa. Por ejemplo: teoremas 5.2–5.3 en las pp. 126–127, 5.10–5.11 en la p. 132, 5.16 en la p. 134, 5.19 en la p. 136; definición 7.18 y teorema 7.19 en la p. 186, teorema 7.27 en la p. 193, 7.32 en la p. 196, 7.34 en la p. 197, 7.48 en la p. 208; teoremas 9.8 en la p. 274, 9.13 en la p. 278 y 9.14 en la p. 280. Limitaciones y diferencias declaradas en las unidades:

- **Páginas faltantes:** el escaneo disponible no contiene la página del teorema 7.15 (refinamiento). Se cita por número y sección, con verificación «índice».
- **Riemann–Stieltjes:** Apostol trabaja con ∫f dα; aquí sólo con α(x) = x.
- **Derivación de límites:** Apostol prueba el teorema 9.13 sólo con derivabilidad, usando el valor medio. Aquí se supone C¹ y se usa el teorema fundamental.
- **Taylor:** Apostol deduce Taylor de un valor medio generalizado (teorema 5.20). Aquí se usa una función auxiliar y Rolle.

**Errores encontrados y corregidos:**

- en un ejercicio sobre la función de Thomae, el primer borrador tenía la respuesta mal calculada (los extremos de los subintervalos cuentan);
- la página de Apostol citada para el teorema 9.14 estaba corrida en una;
- un capítulo de Spivak estaba citado con un título inexacto;
- en móvil, la tabla de cocientes desbordaba y el eje derecho de un gráfico se cortaba.

**Pruebas:** 129/129 en Vitest (4 nuevas). Playwright sin errores, sin LaTeX sin interpretar y sin desbordamiento horizontal, en escritorio claro y en móvil oscuro.

## 7d. Fase VII (continuación): series de potencias, compacidad, completitud

**Implementado.** Tres unidades más; ya son doce completas.

- **Series de potencias y de Taylor (bloque II).** Lema de Abel, existencia del radio (definido como supremo, sin lim sup), radio por el cociente, derivación término a término con coeficientes f⁽ⁿ⁾(0)/n!, convergencia de la serie de Taylor si |f⁽ⁿ⁾| ≤ Mⁿ y teorema del límite de Abel con la prueba de Apostol. Ejemplo de nivel 5: el radio de la serie de 1/(1 + x²) en a es √(1 + a²), la distancia a los polos ±i. Ejercicio integrador: suma de Abel de una serie de Fourier.
- **Compacidad y conexión (bloque III).** Compacto ⇒ cerrado y acotado, [a, b] compacto por supremo, cerrado en compacto, Heine–Borel en ℝ, compacto ⇒ secuencialmente compacto, imagen continua de compactos y de conexos, intervalos conexos. Ejemplo de nivel 4: la bola unidad de C[0, 1] es cerrada y acotada y no es compacta.
- **Completitud y punto fijo de Banach (bloque III).** ℝⁿ completo, completo ⇔ cerrado dentro de un completo, C[a, b] con d∞ completo (y con d₁ no), teorema de Banach con cota de error, y existencia y unicidad de Picard para EDO.
- **Tres experimentos nuevos:**
  - sumas parciales y estimaciones del radio (raíz y cociente, válido también con coeficientes nulos alternos);
  - recubrimientos voraces: el número de bolas se estabiliza en los compactos y crece como log₃(1/ε) en (0, 1];
  - iteraciones de punto fijo frente a la cota de Banach (cos x necesita 32 iteraciones; la cota garantiza 87), los ejemplos sin completitud o sin α uniforme, y las iteraciones de Picard para y′ = y.
- **Mapa:** potencias depende también de derivada (Taylor); compacidad de continuidad; completitud de convergencia uniforme y de Riemann (C[a, b] y la ecuación integral de Picard).

**Verificación bibliográfica.** Resultados de Apostol localizados con número y página:

- teoremas 9.20 (p. 285), 9.23 (p. 287), 9.28 (p. 294), 9.31 (pp. 298–299) y 9.33 (p. 300);
- teoremas 3.29 (p. 70), 3.31 (p. 72), 3.38 (p. 77) y 3.39 (p. 78);
- teoremas 4.6 y 4.8 (p. 88), definición 4.9 y teorema 4.10 (p. 90), teoremas 4.25–4.28 (pp. 100–101), 4.37–4.38 (pp. 105–106) y 4.48 (p. 112).

Diferencias declaradas en las unidades:

- **Series de potencias:** Apostol trabaja con series complejas y define el radio con lim sup.
- **Heine–Borel:** Apostol lo prueba en ℝⁿ vía Lindelöf y Cantor; aquí, en ℝ, por supremo.
- **Compacidad secuencial:** Apostol la formula con puntos de acumulación.
- **C[a, b] completo:** Apostol no lo enuncia como teorema.
- **Picard:** la prueba es del laboratorio; Rosenlicht está verificado sólo por el índice.

**Errores encontrados y corregidos:**

- el primer borrador decía que 5 bolas de radio 0,1 cubren [0, 1] (hacen falta 6, porque las bolas abiertas deben solaparse);
- una opción de ejercicio marcaba sin x en [0, 1] como contracción;
- el número práctico de iteraciones para cos x (32, no 35);
- dos tolerancias de ejercicios numéricos que, al ser relativas, aceptaban respuestas incorrectas (lo detectó la comprobación de integridad).

**Pruebas:** 133/133 en Vitest (4 nuevas). Playwright sin errores ni desbordamiento, en escritorio claro y en móvil oscuro.

## 7e. Fase VII (continuación): densidad y aproximación

**Implementado.** Unidad «Densidad y aproximación: Fejér, Weierstrass, Arzelà–Ascoli» (bloque III); ya son trece unidades completas.

- **Resultados.** Conjuntos densos y separables, núcleos buenos (identidad aproximada) y convergencia uniforme de f ∗ Kₙ. El núcleo de Fejér es bueno (fórmula cerrada, positividad, cola O(1/N)), lo que da el **teorema de Fejér** y la unicidad de los coeficientes de Fourier. Weierstrass se prueba de dos maneras: vía Fejér y Taylor (prueba de Apostol) y con polinomios de Bernstein (prueba probabilística). La separabilidad de C[a, b] y Arzelà–Ascoli (argumento diagonal) completan la unidad.
- **Ejercicio integrador.** Identidad de Parseval para funciones continuas, combinando Bessel, la mejor aproximación en media y Fejér.
- **Experimento.** Sₙ frente a σₙ:
  - onda cuadrada: Gibbs ≈ 1,179 para Sₙ y máx σₙ ≤ 1;
  - |x|: tasas medidas ≈ 1/N para Sₙ y ≈ log N/N para σₙ;
  - núcleos de Dirichlet y de Fejér lado a lado;
  - polinomios de Bernstein: error exacto 1/(4n) para x² y ≈ 1/√(2πn) en el pico de |x − 1/2|.

**Verificación bibliográfica.** Por primera vez se usan como fuentes principales, además de Apostol, Stein–Shakarchi y Körner:

- **Apostol:** teoremas 11.14 (p. 389), 11.15 Fejér (p. 390), 11.16 (p. 391) y 11.17 Weierstrass (p. 392).
- **Stein–Shakarchi, cap. 2:** definición de núcleo bueno (p. 48), teorema 4.1 (p. 49), lema 5.1 y teorema 5.2 (p. 53), corolarios 5.3–5.4 (p. 54), corolario 2.2 (p. 41) y ejercicio 16 (p. 63). También el cap. 3, §2.2 (p. 83), sobre la función continua con serie de Fourier divergente.
- **Körner:** teorema 4.3 (p. 17).

Diferencia declarada: Apostol y Stein enuncian Fejér para f integrable y convergencia puntual; aquí se usa sólo el caso continuo uniforme. Arzelà–Ascoli sólo tiene referencia de índice (Marsden); la prueba es del laboratorio.

**Pruebas:** 137/137 en Vitest. Las 4 nuevas cubren las propiedades de los núcleos, Fejér frente a Gibbs, las tasas de convergencia y Bernstein. Playwright sin errores, en escritorio claro y en móvil oscuro.

## 7f. Fase VII (continuación): bloque IV, medida e integral de Lebesgue

**Implementado.** Tres unidades más; ya son dieciséis completas.

- **Medida cero y criterio de Lebesgue.** Medida cero y uniones numerables; [a, b] no tiene medida cero (Heine–Borel); el conjunto de Cantor (no numerable, medida cero); oscilación; y el criterio de Lebesgue para la integrabilidad de Riemann, con sus dos implicaciones. Ejercicio integrador: la indicatriz de un abierto denso de medida pequeña no es integrable Riemann.
- **Integral de Lebesgue (método de Riesz–Nagy, el de Apostol).** Funciones escalonadas en intervalos generales, el lema fundamental (decrecientes a 0 c.t.p. ⇒ integrales a 0) con su prueba por compacidad, lema de comparación, buena definición en U(I) y en L(I), Riemann ⇒ Lebesgue con la misma integral, funciones nulas c.t.p. Ejemplo: sin x/x tiene integral impropia pero no está en L.
- **Convergencia monótona, dominada y Fatou.** Levi para escalonadas (con prueba completa vía Chebyshov) y para L(I) (resumen de la prueba de Apostol, declarado como tal), convergencia dominada (prueba de Apostol con envolventes y Levi), convergencia acotada, Fatou (prueba del laboratorio), σ-aditividad y derivación bajo el signo integral. Ejemplo de nivel 5: la transformada de la gaussiana vía una EDO.
- **Tres experimentos nuevos:**
  - recubrimiento de los racionales: un abierto denso de medida < ε, frente a las etapas de Cantor;
  - sumas por capas Σ h·λ(kh) frente a Riemann, también para 1/√x, −ln x y Dirichlet;
  - cinco sucesiones (Levi, dominada, joroba, escape al infinito, Fatou estricto), con la integral exacta de la envolvente.

**Verificación bibliográfica y limitaciones.**

- **Apostol, cap. 7:** definición 7.43 (p. 206), teorema 7.44 y definición 7.45 (p. 207), teoremas 7.46–7.48 (p. 208), todo en §7.26.
- **Apostol, cap. 10:** definición 10.1 (p. 309), teoremas 10.2 (pp. 310–311), 10.3 (p. 312), 10.5 (p. 313), 10.11 (p. 316) y 10.13 (p. 318), teoremas 10.20–10.21 (p. 323), 10.22 (p. 324), 10.24–10.26 (pp. 327–329), 10.27 (pp. 330–332), 10.29 (p. 333), 10.38–10.39 (pp. 343–345) y 10.44–10.47 (pp. 353–354).
- **Limitación principal:** la biblioteca no tiene un texto de medida con σ-álgebras. Apostol construye la integral sin medida previa (Riesz–Nagy), y así se declara en cada unidad. Folland figura como referencia externa no verificada para el enfoque de Carathéodory y para el lema de Fatou, que Apostol no tiene como teorema propio.

**Errores corregidos:**

- los números de sección del capítulo 7 (§7.26, no §7.25);
- las integrales de las envolventes en el experimento de convergencia (el primer borrador daba 1 para xⁿ; es 1/2);
- un contraejemplo cuya atribución a un ejercicio de Apostol no pude verificar; se sustituyó por una prueba propia.

**Pruebas:** 141/141 en Vitest (4 nuevas, con comprobaciones Monte Carlo de las distribuciones λ y de las envolventes). Playwright sin errores, en escritorio claro y en móvil oscuro.

## 7g. Fase VII (continuación): Fubini, espacios normados, Lᵖ

**Implementado.** Tres unidades más; ya son diecinueve completas. Cierra el bloque IV y abre el V.

- **Fubini y Tonelli.** Escalonadas en ℝ², cortes de conjuntos de medida cero, Fubini en L(ℝ²) (estructura de la prueba de Apostol vía Levi en cada variable), Tonelli–Hobson y la convolución en L¹ con ‖f ∗ g‖₁ ≤ ‖f‖₁‖g‖₁. Ejemplos: la integral gaussiana, la serie doble ζ(2) − ζ(3) y la transformada de una convolución. Ejercicio integrador: la fórmula de multiplicación, paso clave de la inversión.
- **Espacios normados, Banach y operadores acotados.** Normas y seminormas, equivalencia de normas en dimensión finita (por compacidad de la esfera), el criterio de completitud por series absolutamente convergentes, y continuo ⇔ acotado. Ejemplo de nivel 5: Riemann–Lebesgue como «acotado + denso». Ejercicio integrador: constantes de Lebesgue y Banach–Steinhaus (divergencia de Fourier para continuas).
- **Lᵖ.** Young, Hölder, Minkowski, Riesz–Fischer para todo 1 ≤ p < ∞ (vía criterio de series + Levi + convergencia dominada), inclusiones en intervalos acotados. Contraejemplos: la máquina de escribir, la convergencia c.t.p. sin convergencia en Lᵖ y la ausencia de inclusiones en ℝ. Ejercicio integrador: toda sucesión de ℓ² es la de coeficientes de alguna f ∈ L².
- **Tres experimentos nuevos:**
  - integrales iteradas ±π/4 con ∫∫|f| ≈ ln(1/δ), y la serie doble que suma 0 y 1;
  - constantes de equivalencia n^{1/p−1/q} frente a muestreo aleatorio, y normas de operador de matrices 2×2 exactas frente a muestreadas;
  - integrales truncadas ∫ min(n, x^{−a})ᵖ (exactas) y la igualdad en Hölder.

**Verificación bibliográfica y limitaciones.**

- **Apostol, cap. 15:** teoremas 15.2 (pp. 497–498), 15.3–15.5 (pp. 499–500), 15.6 (pp. 501–503), 15.7 y 15.8 (p. 504).
- **Apostol, cap. 10:** §10.21–10.25, con la definición 10.53 (p. 358), el teorema 10.56 (p. 360) y el 10.57, Riesz–Fischer (p. 362).
- **Stein:** cap. 3, §2.2 (p. 83).
- **Limitaciones:**
  - La biblioteca no tiene un texto de análisis funcional ni de Lᵖ general. Kreyszig y Folland figuran como referencias externas no verificadas, citadas sólo por capítulo (no invento secciones).
  - Apostol trata sólo L² y sin cocientar por igualdad c.t.p.
  - Hölder y Minkowski con p general, Young, la equivalencia de normas y el criterio de las series se demuestran en el laboratorio.

**Pruebas:** 145/145 en Vitest. Las 4 nuevas incluyen comprobaciones numéricas de las integrales interiores de Fubini y Monte Carlo de las integrales truncadas. Playwright sin errores, en escritorio claro y en móvil oscuro.

## 7h. Fase VII (continuación): espacios de Hilbert y series de Fourier en L²

**Implementado.** Dos unidades más; ya son veintiuna completas. Con ellas se cierra el bloque V y empieza el VI (Fourier riguroso).

- **Producto interior y espacios de Hilbert.** Contenido:
  - Cauchy–Schwarz, ley del paralelogramo, mejor aproximación con fórmula exacta del error, Bessel.
  - Riesz–Fischer abstracto y proyección sobre un subespacio cerrado (vía paralelogramo y completitud).
  - Equivalencias de completitud de un sistema ortonormal: ortogonal a todo ⇒ 0, desarrollo, Parseval, densidad.
  - Ejemplos: Gram–Schmidt → Legendre; la mejor recta para eˣ frente a Taylor (0,0527 frente a 0,1212); L¹ no es Hilbert; sin completitud no hay mínimo.
- **Series de Fourier en L².** Contenido:
  - Densidad de las continuas periódicas en L² (truncamiento, escalonadas y trapecios, con convergencia dominada).
  - Completitud del sistema trigonométrico (Fejér + mejor aproximación), Parseval y su forma polarizada, L² ≅ ℓ²(ℤ).
  - Riemann–Lebesgue en L¹ por densidad de escalonadas.
  - Ejemplos: ζ(2), π²/8, ζ(4), Wirtinger y tasas del error L² según la regularidad.
  - Ejercicio integrador: la ecuación del calor en el círculo con dato en L².
- **Dos experimentos nuevos:**
  - Gram–Schmidt exacto sobre monomios y error cuadrático de la proyección frente a Taylor (eˣ, |x|, sgn x);
  - sumas parciales de Parseval con coeficientes exactos y el error L² frente al error uniforme (Gibbs: el uniforme no baja de ≈ 1 en la onda cuadrada).
- **Error corregido en la ruta.** El enrutador de unidades sólo aceptaba `[a-z_]` y rechazaba `fourier_l2` (y habría rechazado `transformada_l1`). Ahora usa `unitIdFromHash`, con `[a-z0-9_]`, y una prueba recorre todos los conceptos del mapa.

**Verificación bibliográfica y limitaciones.**

- **Apostol, cap. 11 (texto completo):**
  - definiciones 11.1 y 11.3 (pp. 374, 376);
  - teorema 11.2, óptima aproximación (§11.3, p. 375);
  - teorema 11.4, Bessel y Parseval (§11.5, p. 377);
  - teorema 11.5, Riesz–Fischer (§11.6, p. 379);
  - teorema 11.6, Riemann–Lebesgue (§11.8, p. 381);
  - teorema 11.16, consecuencias de Fejér (§11.14, pp. 391–392).
- **Stein:**
  - cap. 3: teorema 1.1 (p. 70), lema 1.2 (p. 78), teoremas 1.3 y 1.4 (p. 80), lema 1.5 (p. 81);
  - cap. 2: lema 3.2 (p. 47).
- **Lay:** §6.3, teoremas 8–9 (pp. 350–352); §6.7, teoremas 16–17 (pp. 381–382); §6.8 (pp. 388–389).
- **Marsden:** §10.1–10.3, verificado sólo por el índice.
- **Diferencias de hipótesis, señaladas en cada referencia:**
  - Apostol prueba Parseval para f continua; Stein, para f integrable Riemann. La extensión a toda f ∈ L² (densidad con la integral de Lebesgue) es del laboratorio.
  - Apostol toma Parseval como definición de sistema completo; la equivalencia con las otras tres condiciones es del laboratorio.
  - El teorema de proyección abstracto no está en la biblioteca: lo demuestra el laboratorio, con Kreyszig como referencia externa citada sólo por capítulo.
- **Sin prueba, declarados como tales:** el contraejemplo sobre la falta de velocidad en Riemann–Lebesgue, y Kolmogórov y Carleson, que se mencionan sólo como contexto.

**Pruebas:** 151/151 en Vitest. Las seis nuevas cubren:
- la ortonormalidad de Gram–Schmidt y la normalización de Legendre (eₙ(1) = √((2n+1)/2));
- el error exacto de la proyección y su coincidencia con la cuadratura;
- las identidades de Parseval y las tasas N⁻¹ y N⁻³;
- que ‖S_N f‖² por cuadratura coincide con la suma de Parseval, y que Gibbs persiste;
- el enrutador;
- las respuestas de los ejercicios numéricos.

Playwright sin errores de consola ni de KaTeX, sin desbordamiento horizontal, en escritorio y móvil, claro y oscuro. Las capturas sirvieron para corregir dos cosas: exponentes sin renderizar en «Qué se espera ver» y el suelo artificial de 10⁻¹⁶ en la gráfica de error, que ahora oculta los valores bajo la precisión de la cuadratura.

## 7i. Fase VII (continuación): convergencia puntual y transformada en L¹(ℝ)

**Implementado.** Dos unidades más; ya son veintitrés completas.

- **Núcleos de Dirichlet y Fejér; convergencia puntual.** Contenido:
  - S_N f = f ∗ D_N y la forma cerrada de D_N.
  - Constantes de Lebesgue, con la prueba de L_N ≥ (4/π²) log(N + 1).
  - Localización de Riemann y criterio de Dini, ambos con Riemann–Lebesgue.
  - Criterio de Jordan: reducción a monótonas; el lema de Dirichlet–Bonnet se cita, no se demuestra.
  - Fejér en un punto para f ∈ L¹.
  - Gibbs con prueba completa: S_N sgn(π/(N+1)) → (2/π)Si(π) por convergencia dominada.
  - Ejemplos: Leibniz, π²/8 por convergencia puntual, el valor en un salto, y divergencia para continuas vía Banach–Steinhaus.
- **Transformada de Fourier en L¹(ℝ).** Contenido:
  - f̂ continua y acotada, Riemann–Lebesgue, reglas operacionales.
  - Gaussiana autodual (por una EDO).
  - Teorema de convolución en L¹ (Tonelli + Fubini) y fórmula de multiplicación.
  - Inversión cuando f̂ ∈ L¹ (en puntos de continuidad y c.t.p.) y unicidad, con el núcleo de Gauss.
  - Ejercicio integrador: la ecuación del calor en ℝ.
- **Dos experimentos nuevos:**
  - núcleos D_N y F_N, tabla de L_N con incrementos → (4/π²) ln 2, pico de Gibbs, y S_N frente a σ_N en un punto elegido;
  - transformadas exactas frente a cuadratura, decaimiento según la regularidad, e inversión truncada (Gibbs ≈ 1,09) frente a la gaussiana (sin sobrepico; ½ en el salto).

**Verificación bibliográfica y limitaciones.**

- **Apostol, cap. 11 (texto completo):**
  - teorema 11.8, Jordan (§11.9, p. 384);
  - teorema 11.10 (§11.10, pp. 386–387);
  - teoremas 11.11 y 11.12 (p. 388);
  - teoremas 11.13 y 11.14 (p. 389) y 11.15, Fejér (p. 390);
  - teoremas 11.18 y 11.19, integral de Fourier (pp. 394–397);
  - definición 11.20 (p. 399) y teoremas 11.22 y 11.23 (p. 401);
  - teorema 11.24, Poisson (pp. 403–404).
- **Apostol, cap. 6:** definición 6.4 (p. 160) y teorema 6.13 (p. 165).
- **Stein, cap. 2:** §3–5 (pp. 44–54), con el lema 5.1 y el teorema 5.2 (pp. 52–53).
- **Stein, cap. 3:** teorema 2.1 (p. 81), teorema 2.2 (p. 83) y el ejercicio de Gibbs (p. 94).
- **Stein, cap. 5:**
  - proposición 1.2 (p. 136) y teorema 1.4 (p. 138);
  - corolario 1.7 y proposición 1.8 (p. 140);
  - teorema 1.9 (p. 141) y proposición 1.11 (p. 142);
  - teorema 3.1 (p. 154).
- **Diferencias de hipótesis, señaladas:**
  - Stein trabaja en S(ℝ); la extensión a L¹ es del laboratorio.
  - Apostol exige que f o g sea continua y acotada en el teorema de convolución; aquí basta L¹, con igualdad c.t.p.
  - La inversión de Apostol es puntual, como integral impropia y bajo variación acotada o Dini; la del laboratorio pide f̂ ∈ L¹.
  - Convenciones distintas: Apostol usa e^{−ixy}; Stein y esta unidad, e^{−2πixξ}; algunas páginas del laboratorio, ω.
- **Sin prueba, declarados como tales:**
  - el ejemplo explícito de du Bois-Reymond (Stein lo construye en el cap. 3);
  - Banach–Steinhaus;
  - Carleson;
  - la versión uniforme de Jordan (Marsden §10.4, verificado sólo por el índice).

**Pruebas:** 156/156 en Vitest. Las cinco nuevas cubren:
- L₀, L₁ y la cota inferior de las constantes de Lebesgue;
- el límite y la posición del pico de Gibbs;
- transformadas exactas frente a cuadratura, y triángulo = caja²;
- la inversión gaussiana (exacta para la gaussiana, ½ en el salto);
- el valor de la truncada con Si(5π), el sobrepico, y las respuestas de los ejercicios.

Playwright sin errores en escritorio y móvil, claro y oscuro. En móvil la tabla de constantes de Lebesgue desbordaba su contenedor: se transpuso.

## 7j. Fase VII (continuación): Plancherel e incertidumbre; DFT y FFT

**Implementado.** Dos unidades más; ya son veinticinco completas. El bloque VI queda completo salvo distribuciones.

- **Plancherel, transformada en L² e incertidumbre.** Contenido:
  - Plancherel en L¹ ∩ L². La prueba es la de Stein con h = f ∗ f̃, pero sustituye la hipótesis ĥ ∈ L¹ por el factor de Gauss y convergencia monótona.
  - Extensión de 𝓕 a L² por densidad.
  - 𝓕 es unitaria: 𝓕² f = f(−·) en el denso {f ∗ K_δ}, luego 𝓕⁴ = I.
  - Heisenberg, con caso de igualdad.
  - Ejemplos: ∫sinc² = 1, ∫(1+4π²ξ²)⁻² = ¼, la gaussiana mínima, la caja con Δξ = ∞, el filtro paso bajo ideal como proyección.
  - Ejercicio integrador: el teorema de muestreo.
- **DFT y FFT.** Contenido:
  - Ortogonalidad discreta, inversión y Parseval.
  - Convolución circular, y cuándo coincide con la lineal (relleno con ceros).
  - Fórmula exacta de aliasing X_k/N = Σ f̂(k + jN) para f periódica con coeficientes sumables.
  - FFT radix 2 con m(N) = (N/2) log₂N multiplicaciones.
  - Ejercicio integrador: método espectral para el calor periódico.
- **Experimentos:**
  - cola de Plancherel (1/R para la caja, 1/R³ para las continuas);
  - 16π²Δx²Δξ² = 1, 2 y 6/5, independiente de la anchura;
  - FFT recursiva propia frente a la DFT directa, con recuento de multiplicaciones, picos, fuga y alias;
  - error de aliasing ≈ 1/(3N²) para la onda triangular.
- **Error propio detectado por las pruebas.** El primer borrador de la unidad DFT estimaba el error de aliasing como 2/(π²N²). Lo correcto es Σ_{j≠0} 1/(π²(1+jN)²) ≈ 1/(3N²). Está corregido en el ejemplo, en la gráfica y en la prueba.
- **Etiquetas corregidas.** Las etiquetas de varias familias (transformada, incertidumbre y Fubini) mostraban `e^{…}` sin renderizar. Ahora usan `e^(…)`.

**Verificación bibliográfica y limitaciones.**

- **Stein:**
  - cap. 5: teorema 1.12, Plancherel (p. 143); §1.7 (p. 144); teorema 4.1, Heisenberg (pp. 158–159);
  - cap. 7: lema 1.1 (p. 222), teorema 1.2 (p. 223), teorema 1.3 y lema 1.4, FFT (pp. 224–225).
- **Apostol:** teorema 11.22 (p. 401).
- **Oppenheim:** §5.1, DTFT (pp. 358–366, comprobado en el texto).
- **Brigham:** caps. 6–8 y 10 (pp. 89–166 y 204). Las secciones y páginas están comprobadas en el índice; el enunciado interno, no.
- **Osgood:** §3.11, §5.11 y cap. 6, comprobados sólo en el índice.
- **Diferencias señaladas:**
  - Stein trabaja en S(ℝ), y su extensión llega a funciones de decrecimiento moderado, no a L². La extensión a L² es del laboratorio, con Folland como referencia externa.
  - Stein pone el 1/N en la DFT directa; el laboratorio y numpy lo ponen en la inversa.
  - Stein cuenta todas las operaciones de la FFT; aquí se cuentan sólo los factores de giro.
- **Sin prueba, declarado:** que ninguna señal no nula esté limitada en tiempo y en banda. Requiere analiticidad y queda para variable compleja.

**Pruebas:** 162/162 en Vitest. Las seis nuevas cubren:
- las colas de Plancherel y las energías exactas;
- los productos de Heisenberg, y la varianza en frecuencia por Plancherel comparada con el cálculo directo;
- FFT = DFT para N = 2…256, con los recuentos N² y (N/2) log₂N y Parseval discreto;
- picos, alias, fuga e impulso;
- la fórmula de aliasing contra la suma explícita de coeficientes;
- las respuestas de los ejercicios.

Playwright sin errores en escritorio y móvil, claro y oscuro.

## 7k. Cierre de la fase VII (distribuciones) e inicio de la fase VIII (variable compleja)

**Implementado.** Tres unidades más; ya son veintiocho completas.

- **Distribuciones y delta de Dirac.** Con esta unidad termina el bloque VI y, con él, la fase VII. Contenido:
  - D, S, D′ y S′; derivada, traslación y producto por funciones suaves; transformada por dualidad.
  - L¹_loc ⊂ D′, con identificación c.t.p. demostrada por regularización.
  - Saltos ⇒ deltas: H′ = δ y |x|″ = 2δ.
  - Convergencia débil: núcleos buenos → δ y Σ e^{inx} = 2πδ.
  - Lema ξT = 0 ⇒ T = cδ (prueba completa).
  - δ̂ = 1, 1̂ = δ, y (sgn)^ = p.v. 1/(πiξ) deducida de sgn′ = 2δ.
  - Peine de Dirac: Ш^ = Ш (Poisson).
  - Ejercicio integrador: función de Green de −u″ + k²u.
- **Números complejos y su geometría.** Contenido:
  - ℂ es un cuerpo no ordenable; desigualdad triangular.
  - Exponencial (núcleo 2πiℤ); forma polar; raíces n-ésimas.
  - Logaritmo multivaluado, con prueba de que no existe un argumento continuo en la circunferencia (valor intermedio).
  - Completitud de ℂ.
  - Ejercicio integrador: los polos de un sistema de segundo orden.
- **Derivabilidad compleja y Cauchy–Riemann.** Contenido:
  - Reglas de derivación; Cauchy–Riemann necesarias y, con parciales continuas, suficientes.
  - La diferencial es girar y escalar (conformidad).
  - Derivada nula, o u, v, |f| constantes, ⇒ f constante.
  - Armonicidad y armónicas conjugadas.
  - Contraejemplos: √|xy|, z̄, |z|², ln|z| sin conjugada global, y la ausencia de valor medio complejo.
- **Tres experimentos nuevos:**
  - aproximaciones de δ y derivadas distribucionales sobre funciones de prueba;
  - raíces, producto (−1)ⁿ⁺¹z, De Moivre frente a multiplicar, y el salto de Arg;
  - cocientes incrementales en 72 direcciones y residuos de Cauchy–Riemann.

**Auditoría de páginas de Apostol.**

- Escribí un verificador que localiza cada «teorema X.Y» o «definición X.Y» citado de Apostol en el texto completo y lee el número de página en el encabezado impreso. No asume un desfase fijo entre PDF y página.
- **Resultado:** 322 citas correctas. Hubo tres errores, ya corregidos:
  - unidad de reales: teorema 1.10 en la p. 8, no en la p. 3 (el OCR del encabezado decía «3»);
  - unidad de núcleos: definición 6.4 y teorema 6.13 en las pp. 154 y 159, no en la 160 y la 165 (yo había supuesto un desfase de 8 páginas, pero en los caps. 5 y 6 es de 14).
- **Falsos positivos explicados:** el teorema 5.19, cuyo título está dañado por el OCR (la p. 136 se comprobó a mano), y la definición 8.1, cuyo encabezado de página falta (p. 223, comprobada por la página vecina).

**Verificación bibliográfica y limitaciones.**

- **Strauss, cap. 12:** §12.1 (pp. 331–336) y §12.3, tabla (p. 345), comprobados en el texto.
- **Osgood:** cap. 4 (pp. 137–215) y §5.2–5.3, comprobados en el texto.
- **Stein:** teorema 3.1 del cap. 5.
- **Apostol:**
  - cap. 1, §1.21–1.30 (pp. 19–28), definiciones y teoremas 1.26–1.53;
  - cap. 5, definición 5.21 y teoremas 5.22–5.23 (pp. 141–145).
- **Churchill (texto completo):** cap. 1, cap. 2 §11–21 y cap. 3 §22–27. El PDF tiene dos páginas impresas por página escaneada, así que las páginas se dan como rangos.
- **Diferencias señaladas:**
  - Strauss trabaja en D′ y con e^{−ikx}.
  - Osgood no prueba que S sea invariante por la transformada.
  - Apostol deja la suficiencia de Cauchy–Riemann para el cap. 12; se sigue la prueba de Churchill.
  - Las convenciones de Arg y arg difieren entre Apostol y Churchill.
- **Sin prueba, declarado:** la imposibilidad de un producto de distribuciones (Schwartz).

**Pruebas:** 166/166 en Vitest. Las cuatro nuevas cubren:
- δ y las derivadas distribucionales sobre tres funciones de prueba;
- el valor principal calculado como límite;
- raíces, producto, De Moivre y salto de Arg;
- cocientes direccionales y residuos de Cauchy–Riemann;
- las respuestas de los ejercicios.

Playwright sin errores en escritorio y móvil, claro y oscuro.

## 7l. Fase VIII (continuación): teorema de Cauchy; Taylor y Laurent

**Implementado.** Dos unidades más; ya son treinta completas.

- **Integración compleja y teorema de Cauchy.** Contenido:
  - Integral de contorno, acotación ML, primitivas e independencia del camino.
  - Cauchy–Goursat para triángulos con prueba completa por subdivisión. No supone f′ continua.
  - Cauchy en convexos, admitiendo un punto excepcional.
  - Invariancia por homotopía, por primitivas locales y continuidad uniforme.
  - Fórmula integral de Cauchy; analítica ⇒ C^∞.
  - Desigualdades de Cauchy, Liouville, teorema fundamental del álgebra y Morera.
  - Ejercicio integrador: ∫ dx/(1+x²) con una semicircunferencia.
- **Series de Taylor y Laurent; singularidades.** Contenido:
  - Taylor desde la fórmula de Cauchy, con radio igual a la distancia a la singularidad.
  - Ceros aislados, identidad y módulo máximo.
  - Laurent en un anillo, con existencia y unicidad.
  - Clasificación de singularidades; Riemann (acotada ⇒ evitable) y Casorati–Weierstrass, con pruebas del laboratorio.
  - Ejemplos: dos desarrollos de 1/(z(z−1)), y los coeficientes de Fourier de una analítica como coeficientes de Laurent.
  - Ejercicio integrador: la transformada Z.
- **Experimentos:**
  - integrales sobre circunferencias con la regla del trapecio, frente a los valores exactos según las singularidades rodeadas; convergencia geométrica; fórmula de Cauchy para f, f′ y f″;
  - coeficientes de Laurent por contorno, con dependencia del anillo, y la serie de 1/(1+x²) dentro y fuera de su radio.

**Verificación bibliográfica y limitaciones.**

- **Apostol, cap. 16 (texto completo):**
  - definiciones 16.1–16.3 y teoremas 16.4–16.7 (pp. 527–530);
  - teoremas 16.8 (p. 532) y 16.9 (p. 533);
  - definición 16.10 y teoremas 16.11–16.13, definición 16.14 (pp. 534–538);
  - teoremas 16.15 (p. 539), 16.16 y definición 16.17 (p. 540), 16.18 (p. 542), 16.19 (p. 544), 16.20 (p. 546), 16.21 (p. 548), 16.23–16.27 (pp. 550–551), 16.31 (p. 555);
  - definición 16.32 (p. 557) y la clasificación (p. 558).
  - En el OCR, los números de los teoremas 16.8, 16.9, 16.12 y 16.13 aparecen como «16,9» y similares, o se pierden. Los comprobé a mano en el texto; el verificador automático (357 citas correctas) no los detecta.
- **Churchill (texto completo):** cap. 4 §30–43, cap. 5 §44–52 y cap. 6 §53–57. Las páginas se dan en rangos porque cada página escaneada tiene dos impresas.
- **Diferencias de hipótesis, señaladas:**
  - Apostol llama analítica a una función con derivada **continua** (definición 16.1) y deriva bajo la integral; aquí basta la derivabilidad (Goursat), y la continuidad de f′ se demuestra.
  - Churchill prueba Goursat con cuadrados; aquí se usan triángulos.
  - Ahlfors (externa) es la referencia para Casorati–Weierstrass, que no está en la biblioteca.
- **Sin prueba, declarado:** el teorema de Picard, mencionado sólo como contexto.

**Pruebas:** 171/171 en Vitest. Las cinco nuevas cubren:
- integrales sobre cinco circunferencias para seis familias;
- la convergencia geométrica del trapecio;
- la fórmula de Cauchy para f, f′, f″ y f‴, y las desigualdades de Cauchy;
- los coeficientes de Laurent en todos los anillos de las tres familias;
- la serie de 1/(1+x²) a ambos lados del radio, y las respuestas de los ejercicios.

Playwright sin errores en escritorio y móvil, claro y oscuro.

## 7m. Fase VIII (continuación): residuos; principio del argumento y Rouché

**Implementado.** Dos unidades más; ya son treinta y dos completas.

- **Residuos y cálculo de integrales.** Contenido:
  - Teorema de los residuos con índices, probado restando las partes principales.
  - Fórmulas de residuos en polos.
  - Integrales racionales sobre ℝ y el lema de Jordan, probado con la desigualdad de concavidad del seno.
  - Integrales trigonométricas en [0, 2π].
  - Corte de ramificación: ∫₀^∞ x^{s−1}/(1+x) = π/sin πs.
  - ζ(2) por residuos con π cot πz, incluida la acotación de cot en los cuadrados.
  - Ejemplos: ∫ dx/(1+x⁴), la transformada de 1/(1+x²) e ∫ sin x/x con indentación.
  - Ejercicio integrador: inversión de Laplace como suma de residuos.
- **Principio del argumento y Rouché.** Contenido:
  - Residuos de f′/f.
  - Principio del argumento como número de vueltas de f(γ).
  - Rouché, por la imagen de 1 + g/f.
  - Exactamente n raíces, con cota explícita del radio.
  - Aplicación abierta, por Rouché.
  - Criterio de Nyquist, por el principio del argumento en el contorno D.
  - Ejemplos: z⁵ + 3z + 1, z⁷ − 5z³ + 12, eᶻ = 3z, el margen de ganancia de K/(s+1)³ y la estabilidad de un sistema de tercer orden.
- **Experimentos:**
  - cuatro integrales reales por cuadratura frente a la fórmula de residuos (diferencias de 10⁻⁸ o menos), y residuos por la fórmula límite;
  - curva imagen f(γ), vueltas numéricas frente a ceros − polos (raíces por Durand–Kerner), y verificación de la hipótesis de Rouché.

**Verificación bibliográfica y limitaciones.**

- **Apostol, texto completo:**
  - §16.21 (pp. 558–560), con las fórmulas para polos simples y dobles;
  - teorema 16.34 (p. 560);
  - teorema 16.35 (p. 561);
  - teoremas 16.36–16.37 (pp. 563–564);
  - teorema 16.30, aplicación abierta (p. 553).
- **Churchill:** cap. 6 §53–57 y cap. 7 §58–63, con Rouché en §63 (pp. 230–233) y la inversa de Laplace en §62.
- **Oppenheim:** §11.4, Nyquist (pp. 846–847), comprobado sólo en el índice.
- **Diferencias señaladas:**
  - Apostol da fórmulas de residuo sólo para polos de orden 1 y 2.
  - Apostol prueba la aplicación abierta con el módulo mínimo; aquí se usa Rouché, que además da el número de preimágenes.
  - Churchill prueba Rouché con la familia f + tg.
  - El criterio de Nyquist (con la orientación precisa) y la cota de raíces son del laboratorio.

**Pruebas:** 175/175 en Vitest. Las cuatro nuevas cubren:
- integrales reales frente a residuos;
- residuos por la fórmula límite, incluido 1/(1+z⁴);
- vueltas = ceros − polos en cinco casos, Rouché para z⁷ − 5z³ + 12 y el cruce de Nyquist en −1;
- las respuestas de los ejercicios.

Playwright sin errores en escritorio y móvil, claro y oscuro.

## 7n. Cierre de la fase VIII: transformada de Laplace (existencia) e inversión de Bromwich

**Implementado.** Dos unidades más; ya son treinta y cuatro completas. Con la inversión de Bromwich queda completa la variable compleja (fase VIII), y empieza el bloque IX (Laplace).

- **Transformada de Laplace: existencia y convergencia.** Contenido:
  - Existencia para orden exponencial, con convergencia absoluta y uniforme.
  - La región de convergencia es un semiplano (prueba por partes con la primitiva acotada); σ_c ≤ σ_a, con el ejemplo eᵗ sin(eᵗ), que tiene σ_c = 0 y σ_a = 1.
  - F analítica, por Morera y límite uniforme, con F⁽ⁿ⁾ = L[(−t)ⁿf].
  - F → 0 cuando Re s → ∞, por convergencia dominada.
  - Laplace = Fourier de e^{−σt}f𝟙; Lerch, probado vía la unicidad de Fourier y el teorema de identidad.
  - Traslaciones y regla de la derivada.
  - Ejercicio integrador: funciones periódicas y la relación de los polos de (1/s)tanh(s/2) con la serie de Fourier.
- **Fórmula de inversión de Bromwich.** Contenido:
  - Inversión desde el criterio de Dini para la integral de Fourier, con valor medio en los saltos.
  - Lema del arco izquierdo (Jordan + ML).
  - Inversión como suma de residuos; expansión de Heaviside.
  - Ejemplos: polos complejos, polo doble, retardo (el arco sólo se anula si t > 1) y una infinidad de polos ((1/s)tanh(s/2) → serie de Fourier de la onda cuadrada).
  - Ejercicio integrador: corte de ramificación y erfc para la ecuación del calor.
- **Experimentos:**
  - integrales de Laplace truncadas a ambos lados de σ_c, incluida la diferencia entre σ_c y σ_a;
  - integral de Bromwich truncada sobre Re s = 1 frente a la inversa exacta y la suma de residuos: ½ en el salto, Gibbs, y convergencia según el decaimiento de F.

**Verificación bibliográfica y limitaciones.**

- **Schiff (texto completo):**
  - cap. 1: definición 1.10 y teorema 1.11 (pp. 12–13), §1.2 (pp. 6–7), teoremas 1.20 (p. 21), 1.23 (Lerch, p. 24), 1.27 (p. 27), 1.31 (p. 29) y 1.34 (p. 31);
  - §2.2–2.3, con el teorema 2.7 (p. 54);
  - teoremas 3.1 y 3.3 (pp. 124–126);
  - cap. 4: lema 4.1 (pp. 154–156), teorema 4.3 y corolario 4.4 (p. 157), ejemplos (pp. 158–162), puntos de ramificación (pp. 166–170).
  - El desfase entre página del PDF e impresa cambia de 13 a 14 a lo largo del libro, así que comprobé cada página por su encabezado.
- **Churchill:** cap. 7, §62.
- **Doetsch:** externa, para el semiplano de convergencia (Schiff no lo enuncia en general).
- **Diferencias señaladas:**
  - Schiff trabaja con funciones continuas a trozos y la integral de Riemann; aquí se admite L¹_loc, que incluye t^{−1/2}.
  - Schiff enuncia Lerch sin demostrarlo; aquí se prueba.
  - Schiff deduce Bromwich de su teorema A.14 (integral de Fourier); aquí se usa el criterio de Dini de la unidad de núcleos.
  - Schiff prueba la analiticidad con Cauchy–Riemann; aquí, con Morera.
- **Referencia retirada:** había citado Boyce para la inversión por fracciones simples, pero el texto de Boyce disponible no contiene «Laplace». La quité.

**Pruebas:** 178/178 en Vitest. Las tres nuevas cubren:
- la convergencia de las truncadas, F exacta, σ_c < σ_a y L[t³];
- Bromwich truncada frente a la exacta, los residuos, ½ en el salto, la independencia de la recta y el decaimiento del error con R;
- las respuestas de los ejercicios.

Playwright sin errores en escritorio y móvil, claro y oscuro.

## 7o. Bloque IX–X: propiedades de Laplace (convolución) y EDO

**Unidades nuevas:** `laplace_prop` (bloque IX) y `edo` (bloque X). Total: 36 unidades completas.

**laplace_prop**
- Teoremas: convolución (Tonelli + Fubini), transformada de la integral, funciones periódicas, impulso como límite débil, valores inicial y final, transformación término a término de series.
- Experimento `convolucion`: f∗g por trapecio frente a la inversa exacta de FG en cuatro pares, y sF(s) en s → ∞ y s → 0. El par sin ∗ sin muestra que sF(s) → 0 aunque sin t no tenga límite.

**edo**
- Teoremas: Picard–Lindelöf (prueba con la norma de Bielecki), Grönwall y dependencia continua, existencia global de sistemas lineales, exponencial de matrices y variación de parámetros, estabilidad por autovalores (prueba por residuos de e^{st}(sI − A)^{−1}).
- Experimento `edo`: iteraciones de Picard para y′ = y, y′ = y², y′ = √|y| (no unicidad) e y′ = sin y; separación de soluciones frente a la cota de Grönwall.

**Verificación bibliográfica (Boyce por OCR; página del PDF = página impresa)**

| Resultado | Boyce | Nivel | Diferencia con el laboratorio |
|---|---|---|---|
| Existencia y unicidad | T2.11.1, p. 112; prueba pp. 113–116 | texto (OCR) | Boyce: escalar, local, iteraciones con serie mayorante. Aquí: sistemas, Banach + norma de Bielecki, versión global. |
| Sistemas lineales | T7.4.1–7.4.2, pp. 384–385 | texto (OCR) | Igual contenido; la prueba de existencia global se deriva aquí de Picard. |
| Estabilidad | T9.3.1, p. 495 | texto (OCR) | Boyce: n = 2, por plano fase. Aquí: n arbitrario, cota de ‖e^{tA}‖ por residuos. |
| Convolución | T6.6.1, p. 345 | texto (OCR) | Boyce: funciones continuas a trozos de orden exponencial. Aquí: L¹ con peso y Fubini. |
| Escalón e impulso | §6.3–6.5 | índice | — |
| Exponencial de matrices | §7.5–7.9 | índice (salvo p. 388) | — |

- Schiff: convolución T2.39 (p. 92), periódicas T2.4 (p. 47), valores límite T2.34–2.36 (pp. 88–89), series T1.18 (p. 18), con páginas comprobadas por cabecera.
- **Corrección de §7n:** allí dije que el texto de Boyce «no contiene Laplace». Era un efecto del escaneo (sin capa de texto). Por OCR, el cap. 6 (p. 309) trata Laplace; la cita retirada en `bromwich` no se repuso porque Boyce no desarrolla la fórmula de Bromwich, sólo fracciones simples.
- **Se cita sin prueba:** el ejemplo de Vinograd (autovalores negativos con A(t) variable y soluciones no acotadas).

**Pruebas:** 182/182 en Vitest. Las cuatro nuevas cubren:
- convolución numérica frente a la exacta, conmutatividad y (sin ∗ sin)(π) = π/2;
- valores inicial y final, y el caso oscilante;
- Picard: polinomios de Taylor, error decreciente, explosión, iteraciones nulas para √|y|, soluciones exactas, cota de Grönwall;
- e^{tA} del ejemplo frente a Euler fino, y las respuestas de los ejercicios.

Playwright sin errores de KaTeX ni desbordamiento en escritorio y móvil, claro y oscuro.

## 7p. Bloque IX cerrado: Laplace aplicada a EDO

**Unidad nueva:** `laplace_edo`. Total: 37 unidades.
- Teoremas: justificación del método (las soluciones son de orden exponencial, por Grönwall), BIBO ⇔ h ∈ L¹ ⇔ polos en Re s < 0, Hurwitz para grado 3 (con Rouché), sistema de segundo orden y sobreimpulso.
- Experimento `transferencia`: RK4 frente a la respuesta exacta, sobreimpulso medido frente a la fórmula, y raíces de s³ + 3s² + 3s + 1 + K frente a la condición de Hurwitz.

**Libro nuevo en el catálogo:** Ogata, *Ingeniería de control moderna*, 5.ª ed. Tiene texto completo; página impresa = página del PDF − 12.

| Resultado | Fuente | Diferencia |
|---|---|---|
| Función de transferencia | Ogata §2-2, pp. 15–17 | Ogata no discute la existencia de las transformadas. |
| Respuesta y = g∗f | Schiff §2.8, pp. 103–104 | Schiff procede «formalmente». |
| Derivadas de orden n | Schiff T2.12, p. 57 | Schiff supone el orden exponencial de la solución; aquí se prueba. |
| Segundo orden, M_p | Ogata §5-3, pp. 164–178 (M_p en p. 172) | Ogata invierte por fracciones simples; aquí, por residuos. |
| Routh, tercer orden | Ogata §5-6, pp. 212–217 (condición a₁a₂ > a₀a₃ en p. 214) | Ogata no lo demuestra. |

**Pruebas:** 185/185. Incluyen 300 polinomios cúbicos aleatorios en los que el criterio de Hurwitz se compara con las raíces calculadas.

## 7q. Bloque VII: operadores acotados, dual y Riesz

**Unidad nueva:** `operadores`. Total: 38 unidades.
- Teoremas: B(X, Y) es de Banach, serie de Neumann (en la versión con Σ‖Tᵏ‖ < ∞), dual de ℓᵖ, representación de Riesz, existencia y norma del adjunto (‖T*T‖ = ‖T‖²).
- Experimento `neumann`: serie de Neumann para f − λKf = 1.
  - Núcleo de Fredholm st: razón |λ|/3; diverge si λ = 4, aunque haya solución.
  - Núcleo de Volterra: converge para todo λ.

**Limitación bibliográfica.** La biblioteca no tiene un texto de análisis funcional. Cito Kreyszig (*Introductory Functional Analysis*) y Brezis solo por capítulo o sección, sin números de teorema, porque no pude comprobarlos contra el texto. Todas las pruebas son del laboratorio.

**Pruebas:** 187/187.

## 7r. Bloque VII: teoremas fundamentales

**Unidad nueva:** `teoremas_af`. Total: 39 unidades.
- Teoremas: Baire, Banach–Steinhaus, existencia de una f continua con serie de Fourier divergente en 0, aplicación abierta con la inversa acotada y el gráfico cerrado, Hahn–Banach (extensión en una dimensión más Zorn).
- Experimento `baire`: constantes de Lebesgue y Λ_N f_N con f_N = tanh(D_N/0,05), que es continua y cumple |f_N| ≤ 1.
  - Λ_N f_N alcanza el 99,9 % de L_N.
  - L_N − (4/π²) log N → 1,2706.
- **Corrección numérica:** L₁₀₀ ≈ 3,139, comprobado con NumPy y con el experimento. Lo había estimado mal en un primer borrador (3,0).

**Bibliografía**
- Stein–Shakarchi, cap. 3, §2.2, pp. 83–87. Comprobado en el texto: construcción explícita de la función continua con serie divergente. Allí se construye; aquí se deduce de Banach–Steinhaus.
- Kreyszig (análisis funcional) y Brezis solo por capítulo; no están en la biblioteca.

**Pruebas:** 189/189.

## 7s. Bloque VII cerrado: compactos autoadjuntos y teorema espectral

**Unidad nueva:** `espectral`. Total: 40 unidades.
- Teoremas: Hilbert–Schmidt ⇒ compacto, ±‖T‖ es autovalor (Rayleigh), teorema espectral, máximo de Rayleigh y minimax, alternativa de Fredholm.
- Experimento `espectral`: método de Nyström para el operador de Green de −u″ y autovalores por Jacobi.
  - n²π²μₙ ≈ 1, con error 1,3·10⁻⁴ para n = 1.
  - Σμₙ² ≈ 1/90 y Σμₙ ≈ 1/6.
  - Reconstrucción espectral de f.

**Bibliografía (Strauss, comprobado en el texto; impresa = PDF − 12)**

| Resultado | Strauss | Diferencia |
|---|---|---|
| Principio de mínimo | T11.1.1–11.1.2, pp. 301–303 | Strauss **supone** que existe el minimizador. Aquí se prueba con la compacidad del operador de Green. |
| Minimax | T11.2.1, p. 307 | Igual |
| Completitud | T11.3.2, pp. 310–313 | Strauss supone la existencia de los mínimos y λₙ → ∞ (que prueba en §11.6). Aquí sale del teorema espectral. |
| Alternativa de Fredholm | T11.5.1, pp. 318–319 | Strauss la prueba a partir de la completitud |

**Pruebas:** 192/192.

## 7t. Bloque X: Sturm–Liouville

**Unidad nueva:** `sturm`. Total: 41 unidades.
- Teoremas y prueba de cada uno:

| Teorema | Prueba |
|---|---|
| Identidad de Lagrange | Integración por partes |
| Autovalores reales y autofunciones ortogonales en L²_r | Lagrange |
| Simplicidad | Wronskiano |
| Función de Green G = u₁(mín)u₂(máx)/c con c = −pW | Variación de parámetros |
| Completitud y λₙ → +∞ | Teorema espectral aplicado a G en L²_r, más una cota inferior por energía |

- Experimento `sturm`: método del disparo (RK4 más bisección) en tres casos.
  - Dirichlet: coincide con n²π².
  - Robin con a₀ = −2, a_l = 3: coincide con la ecuación trascendente de Strauss y tiene un único autovalor negativo, λ₀ = −3,93892.
  - Coeficiente variable p = 1 + x: λₙ − (nπ/∫√(r/p))² tiende a una constante (asintótica de Liouville).
  - En los tres, la n-ésima autofunción tiene n − 1 ceros. Es la oscilación de Sturm, que se observa pero no se demuestra.
- **Correcciones durante la redacción**
  - En la función de Green, el signo correcto es c = −pW (con L = −(py′)′ + qy). Lo verifico con Dirichlet (c = 1) y con un ejemplo de Robin comprobado por cuadratura.
  - El contraejemplo de condiciones no simétricas ahora es concreto: y(0) = 0, y(1) = y′(0) da sin β = β, con β ≈ 7,498 + 2,769i (verificado con Newton).

**Bibliografía**

| Resultado | Fuente | Nota |
|---|---|---|
| Teoremas 11.3.1–11.3.3 | Boyce §11.3, pp. 652–663 (OCR) | Boyce **omite** la prueba de la 11.3.3. |
| Teorema 11.3.4 | Boyce, pp. 658–659 | Enunciado sin prueba |
| Condiciones de Robin | Strauss §4.3, pp. 93–103 | — |
| Teoremas 5.3.1–5.3.3 | Strauss, pp. 120–122 | — |
| Teorema 5.4.1 | Strauss, p. 125 | Remite la prueba a otros textos. |

**Pruebas:** 194/194.

## 7u. Bloque X: calor, ondas y Laplace

**Unidad nueva:** `calor_ondas`. Total: 42 unidades.
- Teoremas y prueba de cada uno:

| Teorema | Prueba |
|---|---|
| Serie del calor: C^∞ para t > 0 y convergencia a φ en L² | Criterio M con el factor e^{−n²π²t} |
| Máximo débil, unicidad y estabilidad | Perturbación εx² |
| Energía: decae para el calor y se conserva para las ondas | — |
| Fórmula de d'Alembert y velocidad finita | Con extensión impar periódica |
| Propiedad de la media y máximo para armónicas | Laplaciano en polares; no depende de la fórmula de Poisson |

- Experimento `calorondas`: el mismo dato evoluciona con el calor y con las ondas.
  - La serie de ondas coincide con d'Alembert (error 10⁻³ con 200 términos en la cuerda pulsada).
  - La energía de la cuerda es 2, igual a ½∫φ′²².
  - Con el dato escalón, la energía truncada crece con N: el dato no está en H¹.

**Bibliografía**
- Strauss: §2.1–2.5 (pp. 35–58; máximo en pp. 42–45; tabla comparativa en p. 54), §4.1 (pp. 84–88), §6.1 (pp. 153–156), §6.3 (pp. 169–170).
- Diferencias:
  - Strauss deduce la media de la fórmula de Poisson; aquí se obtiene directamente.
  - Strauss deriva la serie formalmente; aquí se justifica con el criterio M.
- Schiff, cap. 5, pp. 175–192: EDP con la transformada de Laplace.
- **Corrección:** u(½; 0,1) = 0,4745, no 0,4757 como en el primer borrador.

**Pruebas:** 197/197.

## 7v. Bloque X: funciones de Green

**Unidad nueva:** `green`. Total: 43 unidades.
- Teoremas:
  - fórmula de representación en ℝ², con excisión de una bola;
  - solución de Dirichlet con G y simetría de G;
  - núcleo de Poisson del semiplano, por imágenes y por Fourier;
  - calor en la recta por convolución con la gaussiana, y Duhamel.
- Experimento `green`: convoluciones numéricas frente a fórmulas cerradas (arcotangentes y erf), con error ≤ 10⁻¹².
  - Laplaciano discreto ≈ 10⁻⁶.
  - La masa del calor se conserva (= 2).
  - Convergencia al dato:

| Núcleo | Error en x = 0 | Motivo |
|---|---|---|
| Poisson | O(y) | Colas 1/x² |
| Calor | Superexponencial | Colas gaussianas |

**Bibliografía**

| Fuente | Contenido | Diferencia |
|---|---|---|
| Strauss §7.2–7.4, pp. 185–197 | Representación, T7.3.1–7.3.2, imágenes | Strauss trabaja en ℝ³; aquí, ℝ² |
| Strauss §2.4, pp. 47–53 | Núcleo de calor | Lo obtiene por invariancias |
| Strauss §3.3, pp. 67–70 | Duhamel | — |
| Stein cap. 5 §2.1–2.2, pp. 145–151 | T2.1 y lema 2.4 | Stein supone datos en S(ℝ); aquí, continuos y acotados |

El teorema de la divergencia se supone (cálculo vectorial); no se demuestra en el laboratorio.

**Pruebas:** 199/199.

## 7w. Bloque X: diferencias finitas y elementos finitos

**Unidad nueva:** `numerico_edp`. Total: 44 unidades.
- Teoremas:
  - consistencia O(Δt + Δx²);
  - principio del máximo discreto y **convergencia para s ≤ ½** (Strauss omite esta prueba en la p. 207; aquí se completa);
  - von Neumann: inestabilidad para s > ½;
  - CFL para las ondas, por amplificación y por dominio de dependencia;
  - elementos finitos en 1D: ortogonalidad de Galerkin, exactitud nodal (porque la función de Green está en V_h) y error en energía ≤ h·max|u″|.
- Experimento `numerico`:
  - Esquema explícito con J = 20: error 2,4·10⁻³ si s = ½; si s = 0,6 el error crece a 10⁷ en 67 pasos (ξ = −1,385).
  - Elementos finitos: error nodal ≈ 4·10⁻¹² y orden 1,000 en energía.

**Bibliografía:** Strauss cap. 8, pp. 201–227. La estabilidad está en pp. 205–207, Crank–Nicolson en p. 208, CFL en pp. 213–214 y elementos finitos en pp. 223–227. Strauss presenta el método; las estimaciones de error son del laboratorio.

**Pruebas:** 202/202.

## 7x. Bloque X cerrado: Sobolev y formulación variacional

**Unidad nueva:** `sobolev`. Total: 45 unidades.
- Teoremas:
  - H¹ es de Hilbert;
  - en 1D, H¹ ⊂ C^{1/2} (con el lema de du Bois-Reymond);
  - Poincaré con constante 1/√2; la óptima es 1/π, por Parseval;
  - Lax–Milgram, probado con Riesz y rango cerrado;
  - solución débil de −(pu′)′ + qu = f, su regularidad y el lema de Céa.
- Experimento `sobolev`: barra con p = 1 | 10.
  - La solución débil exacta tiene flujo continuo y u′ salta.
  - Elementos finitos con N par: nodos exactos (10⁻¹⁷) y orden 1,000.
  - Con N impar: orden 0,503, como predice Céa.
- **Corrección de código:** el error en energía evaluaba p y u′ justo en la interfaz, en el extremo del elemento, y daba un orden falso de 0,55. Ahora se integra en el interior abierto de cada elemento.

**Limitación bibliográfica.** La biblioteca no trata Sobolev. Cito Brezis por capítulo (5 y 8) y Strauss §12.1 y §14.3, pp. 333–338 y 397–400, como complemento.

**Pruebas:** 205/205.

## 7y. Bloque XI: sistemas LTI

**Unidad nueva:** `lti`. Total: 46 unidades.
- Teoremas:
  - todo sistema LTI acotado en c₀ es una convolución con h ∈ ℓ¹ y ‖T‖ = ‖h‖₁ (prueba propia; Oppenheim no exige continuidad);
  - BIBO ⇔ h ∈ L¹, y causalidad ⇔ h = 0 en t < 0;
  - las exponenciales son autofunciones;
  - el paso bajo ideal no es causal ni BIBO-estable: ∫|h| ≥ (4/π²) log(WT/π). Su sobreimpulso es 1,0895.
- Experimento `lti`: RC con τ = 0,2 frente al paso bajo ideal con W = 5.
  - Ganancia y fase medidas iguales a H(ω), con 4 decimales.
  - La respuesta al escalón del ideal tiene máximo 1,0895.
  - ∫|h| crece como (4/π²) log T.

**Bibliografía:** Oppenheim, comprobado en el texto; impresa = PDF − 31.

| Sección | Páginas | Contenido |
|---|---|---|
| §2.1 | 75–90 | Convolución discreta |
| §2.3.6–2.3.7 | 112–114 | Ecuaciones (2.86)–(2.87) |
| §3.2 | 182 | Autofunciones |
| §4.4 | 314 | Propiedad de convolución |
| §6.2 | 427–436 | Fase y retardo de grupo |
| §6.3–6.4 | 439–447 | Filtros ideales |

El teorema de Paley–Wiener se cita sin prueba.

**Pruebas:** 207/207.

## 7z. Bloque XI: muestreo, aliasing y ventanas

**Unidad nueva:** `muestreo`. Total: 47 unidades.
- Teoremas:
  - el espectro de las muestras es la periodización (por coeficientes de Fourier);
  - Whittaker–Shannon en PW_B, con convergencia en L² y uniforme;
  - las sinc trasladadas son una base ortonormal;
  - frecuencia alias;
  - fuga espectral: si w^{(k)} es de variación acotada, entonces |ŵ| = O(f^{−k−1}). Rectangular: k = 0; Hann: k = 2.
- Experimento `muestreo`:
  - La reconstrucción de Shannon de un tono submuestreado coincide con cos(2πf_a t), con error ~2·10⁻⁵ por la truncación.
  - Lóbulos laterales medidos: −13,25 dB (rectangular) y −31,47 dB (Hann).
- **Corrección:** en el primer borrador el enunciado de la fuga decía «C^k» y asignaba k = 1 a Hann, lo que habría dado 1/f². Lo reformulé con la regularidad correcta (w′ absolutamente continua, w″ de variación acotada; k = 2, que da 1/f³).

**Bibliografía**
- Oppenheim §7.1–7.3, pp. 514–531.
- Osgood cap. 5, comprobado en el texto (impresa = PDF − 6):
  - III, pp. 212–215;
  - transformada de III, pp. 216–218;
  - muestreo e interpolación, pp. 222–228;
  - ortonormalidad de las sinc, pp. 229–230;
  - problemas del muestreo, pp. 236–245.
- Osgood deduce Shannon con distribuciones sin tratar la convergencia; aquí se prueba.
- Brigham, caps. 6 y 9: solo por el índice.

**Pruebas:** 209/209.

## 7aa. Bloque XI: densidad espectral y Welch

**Unidad nueva:** `psd`. Total: 48 unidades.
- Teoremas:
  - Wiener–Khinchin para medias móviles;
  - la media del periodograma es S ∗ Fejér (asintóticamente insesgado);
  - el periodograma es inconsistente: Var = σ⁴ en la rejilla (ruido gaussiano, χ²₂);
  - Welch: varianza σ⁴/K a cambio de resolución 1/L.
- Experimento `welch`: AR(1) con a = 0,9 y N = 4096.

| K | Desviación de Ŝ/S medida | Teórica |
|---|---|---|
| 1 | 0,998 | 1 |
| 16 | 0,233 | 0,25 |
| 64 | 0,128 | 0,125 |

  - Con K = 64 y ventana rectangular, la media sube a 1,13 lejos del pico. Es fuga desde el pico de S(0) = 100, el sesgo que predice el teorema; con Hann disminuye.

**Limitación bibliográfica.** La biblioteca no trata la estimación espectral; Brigham solo cita a Cooley–Lewis–Welch. Cito el artículo de Welch (1967) sin comprobar páginas. Las pruebas son del laboratorio y se limitan a procesos de media móvil y ruido gaussiano.

**Pruebas:** 211/211.

## 7ab. Bloque XI: transformada de Hilbert

**Unidad nueva:** `hilbert_t`. Total: 49 unidades.
- Teoremas:
  - el multiplicador de vp(1/πx) es −i·sgn ξ;
  - H es unitario, H² = −I y antiautoadjunto;
  - la señal analítica tiene espectro unilateral, es holomorfa en el semiplano superior (Morera) y su parte real es la extensión de Poisson;
  - Bedrosian;
  - Kramers–Kronig: X = −HR para sistemas causales.
- Experimento `hilbert_t`: transformada de Hilbert por FFT.

| Señal | Error de envolvente | Error de frecuencia |
|---|---|---|
| AM con portadora de 20 Hz | 10⁻¹³ | 10⁻¹² |
| Portadora baja (falla Bedrosian) | 2·10⁻² | 1,5 Hz |
| Chirp | — | 10⁻⁴ |

**Bibliografía**
- Osgood §7.11–7.12, pp. 314–321, comprobado en el texto. **Diferencia de signo:** Osgood usa el multiplicador i·sgn s; aquí se usa −i·sgn ξ (convención de Stein).
- Stein cap. 5 §2.2 para el núcleo de Poisson.
- Bedrosian (1963) se cita sin acceso al artículo.
- El teorema de M. Riesz (acotación en Lᵖ) se menciona sin prueba.

**Pruebas:** 213/213.

## 7ac. Bloque XI cerrado: wavelets

**Unidad nueva:** `wavelets`. Total: 50 unidades. **Todos los bloques del currículo (I–XI) están completos.**
- Teoremas:
  - fórmula de Calderón (isometría de la transformada continua), con Plancherel en b y Tonelli;
  - la base de Haar es ortonormal y completa (proyecciones diádicas; P_j → I y P_j → 0);
  - decaimiento de coeficientes: 2^{−3j/2} donde la señal es suave, 2^{−j/2} en un salto;
  - transformada rápida en O(N).
- Experimento `wavelets`: mapa de coeficientes por nivel y compresión con los M coeficientes más grandes, Haar frente a Fourier (error relativo, Haar / Fourier):

| Señal | M = 16 | M = 64 | M = 256 |
|---|---|---|---|
| Salto | 0,154 / 0,113 | 0,039 / 0,052 | 0,009 / 0,025 |
| Ráfaga | 0,25 / 0,79 | 0,014 / 0,21 | — |
| Suave periódica | — | 0,014 / 2·10⁻¹⁶ (gana Fourier) | — |

  - Con el salto hay un cruce: con M = 16 gana Fourier; a partir de M = 64, Haar.
- **Corrección:** la estimación del número de coeficientes para compresión con salto era O(ε^{−1/2}); el cálculo correcto con umbral da O(ε^{−1}).

**Limitación bibliográfica.** La biblioteca no trata wavelets. Cito Mallat por capítulo, sin comprobar contra el texto; las pruebas son del laboratorio.

**Pruebas:** 215/215.

## 7ad. Fase IX del plan: EDP en 2D y elementos finitos

**Pestañas nuevas** en el laboratorio de EDP (`#/edp`): «Calor y ondas en 2D» y «Elementos finitos 2D». Código en `src/core/edp2d.ts` y `src/labs/Edp2D.tsx`.
- Calor y ondas en el cuadrado con Dirichlet: esquema de cinco puntos (calor explícito; ondas con salto de rana) frente a la serie doble de senos de 30 × 30 modos.
  - Condición de estabilidad: s ≤ ¼ (peor modo 1 − 8s).
  - CFL: ν ≤ 1/√2.
  - Energía exacta de la membrana.
- Elementos finitos P1 para −Δu = f en una malla estructurada de triángulos, con gradiente conjugado.
  - Tres soluciones exactas: seno, polinomio y pico gaussiano.
  - Órdenes medidos entre N = 32 y 64: L² 2,00, H¹ 1,00, nodal 2,00.
  - En 2D los nodos **no** son exactos, a diferencia de 1D.
  - En esta malla la rigidez coincide con el laplaciano de cinco puntos; lo que cambia frente a diferencias finitas es la carga.

**Pruebas nuevas** (`tests/edp2d.test.ts`, 4):
- coeficientes y serie;
- calor: orden 2, explosión con s = 0,3 y máximo decreciente;
- ondas: CFL y energía;
- elementos finitos: órdenes 2 y 1, nodos no exactos, laplaciano de la solución con pico.

**Bibliografía:** Strauss §10.1–10.2 (separación en 2D, tambor), §8.2–8.5 (esquemas y elementos finitos). Aubin–Nitsche (orden 2 en L²) se cita sin prueba.

## 7ae. Fase XI del plan: modo examen

**Página nueva:** `#/examen` (`src/labs/Examen.tsx`, plantillas en `src/curriculum/exam.ts`).
- **35 plantillas** con parámetros aleatorios en 35 unidades de los bloques II–XI.
  - Cada plantilla trae tres pistas graduales (concepto, método, casi la cuenta), la solución y, cuando procede, los errores típicos con su retroalimentación.
- **Generador con semilla:** el mismo enlace da el mismo examen. Opciones: selección de unidades por bloque, número de preguntas y límite de tiempo opcional.
- **Entrega y corrección:** se entrega una sola vez.
  - Crédito por pregunta: 1, 0,85, 0,6 o 0,4 según las pistas usadas.
  - Resumen por unidad, con enlace a la unidad y botón para repasar las unidades con menos del 80 %.
  - El historial se guarda en IndexedDB con identificadores `examen:*`; no cuenta para el dominio de las unidades.
- **Pruebas nuevas** (`tests/exam.test.ts`, 4):
  - cada plantilla pertenece a una unidad existente;
  - **la respuesta coincide con una evaluación numérica independiente** (cuadratura, sumas parciales, raíces de polinomios, diferencias) en 12 semillas;
  - el corrector acepta la respuesta y nombra los errores típicos;
  - reproducibilidad y crédito.
- Playwright con 36 preguntas de todas las unidades y dos semillas: sin errores de KaTeX ni de consola, en escritorio y móvil.

## 9. Auditoría final (fase XII)

### 9.1 Contenido del currículo

| Indicador | Valor |
|---|---|
| Unidades completas | **50/50** (bloques I–XI); ninguna queda «planificada» en el grafo |
| Teoremas, lemas y proposiciones | 292: 168 con respaldo en un libro y 124 elaborados en el laboratorio |
| Pasos de demostración guiada | 944, con justificación, dependencias y pistas |
| Ejemplos | 250 (5 por unidad, en niveles 1–5) |
| Contraejemplos | 200 (4 por unidad) |
| Experimentos interactivos | 50, cada uno con qué se puede y qué no se puede concluir |
| Ejercicios con corrección | 400 (8 por unidad): comprensión, definición, cálculo, demostración (orden y autoevaluación), contraejemplo, computacional e integrador |
| Plantillas del modo examen | 35, verificadas numéricamente en 12 semillas cada una |

`integrityProblems()` no informa ningún problema. Comprueba que toda dependencia («usa») de una demostración apunta a un resultado de una unidad antecesora en el grafo, que los ejercicios están bien formados y que las respuestas numéricas son correctas.

### 9.2 Bibliografía

Hay 630 referencias asociadas a unidades, definiciones y teoremas:

| Nivel de verificación | Referencias | Proporción |
|---|---|---|
| Texto: enunciado y página comprobados en el PDF | 491 | 78 % |
| Índice | 59 | 9 % |
| Encabezados (libro escaneado) | 9 | 1 % |
| Externas, no comprobables con la biblioteca | 71 | 11 % |

- Catálogo: 17 libros. Durante esta fase se añadió Ogata, *Ingeniería de control moderna*.
- Auditoría automática de las páginas de Apostol (`tools/audit_am.py`): **365 correctas**. Quedan los 2 falsos positivos conocidos (definición 8.1 y teorema 5.19), revisados a mano.
- Boyce está escaneado y se leyó por OCR solo en las páginas citadas: §2.11, §6, §7.4–7.5, §9.3 y §11.3. El resto de Boyce y todo Kreyszig (también escaneado) se citan solo por el índice o no se citan.
- **Unidades sin texto de la biblioteca:** `operadores`, `psd` y `wavelets`. Se citan Kreyszig (análisis funcional), Welch (1967) y Mallat por capítulo, sin números de teorema ni páginas. Todas sus demostraciones son del laboratorio.
- `teoremas_af` y `sobolev` combinan referencias externas con Stein o Strauss verificados.
- **Diferencias de hipótesis o de convención anotadas en las referencias.** Ejemplos:
  - Strauss supone la existencia de los minimizadores (cap. 11).
  - Schiff y Oppenheim proceden «formalmente».
  - Osgood usa el signo opuesto en la transformada de Hilbert.
  - Strauss omite la prueba de convergencia de diferencias finitas.
  - Boyce omite la prueba del teorema 11.3.3.
- **Resultados citados sin prueba** (marcados en su unidad): Paley–Wiener, M. Riesz (Lᵖ), Aubin–Nitsche, Daubechies, Mercer, Vinograd, Tychonoff, Carleson y la oscilación de Sturm (solo observada numéricamente). El teorema de la divergencia se supone.

### 9.3 Pruebas y revisión visual

- **Vitest: 223 pruebas.** Cubren currículo, experimentos, EDP 2D, elementos finitos y modo examen. Todas pasan.
- **Playwright, las 50 unidades** en dos configuraciones (escritorio con tema claro y móvil de 390 px con tema oscuro). En todas:
  - 0 errores de KaTeX;
  - 0 desbordamientos horizontales;
  - 0 fórmulas sin renderizar;
  - 0 errores de consola;
  - 8 ejercicios y al menos un gráfico por unidad.
- **Playwright, las 14 rutas** (inicio, ruta, bibliografía, constructor, verificación, plano complejo, sistemas, señales, convolución, EDP, incertidumbre, examen, cuaderno y pruebas) en las mismas dos configuraciones: sin errores.
- Compilación de producción: 83 archivos, 9,8 MB (Plotly ocupa 4,6 MB y se carga solo en las páginas que lo usan).

### 9.4 Correcciones registradas en la fase final

Cada corrección está documentada en su sección (7o–7ae):
- signo de la constante de la función de Green;
- constante de Lebesgue L₁₀₀;
- valor u(½; 0,1) del calor;
- orden de regularidad de la ventana de Hann;
- número de coeficientes en la compresión con salto;
- evaluación del error en energía en la interfaz;
- contraejemplo de condiciones no simétricas en Sturm–Liouville.

### 9.5 Posterior a la auditoría: inversión de Laplace con datos ruidosos

Pestaña nueva en Verificación (`#/verificacion?exp=ruido`; código en `src/transforms/noisy.ts`). Cada evaluación de F(s) se multiplica por (1 + εg), con g gaussiana y semilla fija, y se mide el error de cada método según ε.

Factor de amplificación (error/ε) medido para 1/(s+1)² con ε = 10⁻⁶:

| Método | Error/ε | Comentario |
|---|---|---|
| Bromwich (K = 2000) | ≈ 15 | El más estable, pero con suelo de truncamiento 10⁻⁵ |
| Talbot (M = 32) | ≈ 3·10³ | Sus pesos crecen como e^{2M/5} |
| Stehfest (N = 16) | ≈ 2·10⁸ | Σ\|V_k\| = 1,5·10¹⁰. Con ruido 10⁻⁶ conviene N = 8 (error 5·10⁻³ frente a 180 con N = 16) |

Teoría: con f_n = sin nt, F_n(s) ≤ 1/n en el eje real mientras ‖f_n‖_∞ = 1. Por eso la inversión a partir de datos reales es inestable (operador inverso no acotado). En la recta de Bromwich, |F_n(γ + in)| ≈ 1/(2γ) no decae.

Pruebas: 225/225 (2 nuevas en `tests/noisy.test.ts`). Playwright sin errores en escritorio y móvil.

## 8. Pendiente (fases siguientes)

1. Entrada matemática visual (MathLive), si las pruebas con usuarios lo justifican.

## 10. Fase XIII

La auditoría matemática de la fase XIII (hallazgos, estado de las demostraciones y correcciones) está en [AUDITORIA_XIII.md](AUDITORIA_XIII.md).
