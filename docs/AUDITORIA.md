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

## 5. Pendiente (fases siguientes)

1. Corregir en el sitio la etiqueta de "energía capturada" con Fejér, el aviso del espectrograma y el rótulo "ilustración" del contorno de Bromwich.
2. Fourier:
   - constructor de señales con datos importados (CSV);
   - convolución;
   - laboratorio de incertidumbre;
   - audio real procesado localmente con Web Audio.
3. Laplace: comparación de inversión con datos ruidosos (mal condicionamiento).
4. Análisis y variable compleja: laboratorios con definiciones, hipótesis, teoremas y contraejemplos.
5. EDP:
   - solucionadores en diferencias finitas con análisis de estabilidad (CFL) medido;
   - comparación con la serie de Fourier exacta.
6. Modo examen: problemas con parámetros aleatorios, corrección automática y pistas graduales.
7. Entrada matemática visual (MathLive), si las pruebas con usuarios lo justifican.
