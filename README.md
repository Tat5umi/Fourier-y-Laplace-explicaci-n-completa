<div align="center">

<img src="assets/icon-192.png" width="112" alt="Ícono: una integral cruzada por una onda">

# Fourier y Laplace, explicados con las manos

**Un cuaderno interactivo para entender de verdad las series de Fourier, la transformada de Fourier, la transformada de Laplace y la transformada Z.**
41 laboratorios en 2D y 3D (tres con sonido), 49 ejercicios resueltos y un mapa exacto de dónde leer cada tema en 29 obras.

### [👉 Abrir el sitio](https://tat5umi.github.io/Fourier-y-Laplace-explicaci-n-completa/)

![GitHub Pages](https://img.shields.io/badge/publicado%20en-GitHub%20Pages-1f4e8c?style=flat-square)
![Sin frameworks](https://img.shields.io/badge/frameworks-ninguno-c0392b?style=flat-square)
![KaTeX](https://img.shields.io/badge/f%C3%B3rmulas-KaTeX-2e7d5b?style=flat-square)
![Motor 3D propio](https://img.shields.io/badge/3D-motor%20propio-6a4c93?style=flat-square)
![Idioma](https://img.shields.io/badge/idioma-espa%C3%B1ol-b5651d?style=flat-square)

*Hecho por **Juan Pablo Vega Ruiz**, estudiante de Ingeniería Matemática en la Universidad EAFIT (Medellín, Colombia).*

</div>

---

## Contenido

1. [Qué es esto](#1-qué-es-esto)
2. [La idea que une todo](#2-la-idea-que-une-todo)
3. [Teoría en una página](#3-teoría-en-una-página)
4. [Recorrido por el sitio, laboratorio por laboratorio](#4-recorrido-por-el-sitio-laboratorio-por-laboratorio)
5. [Cómo está hecho por dentro](#5-cómo-está-hecho-por-dentro)
6. [Diseño](#6-diseño)
7. [Bibliografía: qué leer y dónde](#7-bibliografía-qué-leer-y-dónde)
8. [Usarlo, modificarlo y agregar laboratorios](#8-usarlo-modificarlo-y-agregar-laboratorios)
9. [Ideas para seguir](#9-ideas-para-seguir)
10. [Créditos y derechos](#10-créditos-y-derechos)

---

## 1. Qué es esto

> **Nuevo: la [ruta de estudio](lab/index.html#/ruta)**, 51 unidades completas desde los números reales hasta las wavelets: análisis real, Lebesgue, Hilbert, Fourier, distribuciones, variable compleja, Laplace, EDO, análisis funcional, EDP (Sturm–Liouville, Green, diferencias finitas, Sobolev) y señales (LTI, muestreo, transformada Z, Welch, Hilbert, wavelets). Cada unidad tiene demostraciones guiadas paso a paso, ejemplos, contraejemplos, un experimento, ocho ejercicios con corrección y un mapa bibliográfico verificado contra los PDF.
>
> **Nuevo: el [modo examen](lab/index.html#/examen)**, con problemas de parámetros aleatorios (reproducibles con una semilla), pistas graduales y corrección con retroalimentación sobre errores típicos.
>
> **El [Laboratorio](lab/index.html).** Escribe cualquier $f(t)$ y obtén su transformada de Fourier, su serie de Fourier o su transformada de Laplace, de forma simbólica cuando existe y siempre numérica, con el error medido. Incluye además:
>
> - verificación de cuadraturas, series, inversión de Laplace y FFT contra resultados exactos;
> - el plano complejo con polos y regiones de convergencia;
> - EDO resueltas por Laplace y contrastadas con Dormand–Prince;
> - señales y audio (archivo o micrófono): ventanas, fuga, resolución, aliasing y espectrograma;
> - convolución continua y discreta, y el teorema de convolución verificado;
> - el principio de incertidumbre medido por dos caminos;
> - programas propios en Python, ejecutados en el navegador;
> - calor, ondas y Laplace por diferencias finitas frente a la solución exacta (estabilidad, CFL, energía, dispersión, SOR), también en dos dimensiones, y elementos finitos en triángulos;
> - un cuaderno de investigación exportable;
> - una página de estudio: búsqueda en definiciones y resultados, marcadores, notas, historial, registro de errores, progreso y exportación de tus datos;
> - demostraciones en tres modos (lectura, guiado y reconstrucción corregida automáticamente), diagnóstico de dominio por unidad y evaluación acumulativa entre bloques;
> - 86 pruebas automáticas que se ejecutan en tu navegador.
>
> **Estado de las demostraciones y de las fuentes (fases XIII y XIV).** Cada teorema muestra el estado de su prueba, independiente de la bibliografía: de 339 resultados, 326 tienen prueba completa, 11 son resultados citados (enunciado exacto, versión usada, prerrequisitos que faltan y ruta de estudio, sin prueba aquí), 1 depende de un citado y 1 es un axioma; 324 tienen la cadena completa probada en el laboratorio. Cada referencia indica, además de si se verificó en el texto, qué hace la fuente con el enunciado (demuestra, da un argumento formal o parcial, sólo enuncia, menciona, define, lo plantea como ejercicio), y las de libros distintos de Apostol se revisaron pasaje por pasaje: 218 de los 328 resultados no citados tienen una fuente que los demuestra, 193 de ellos verificada en el texto del PDF. Detalle en [`docs/AUDITORIA_XIII.md`](docs/AUDITORIA_XIII.md) y, para Fourier y Laplace, en [`docs/FASE_XIII_AUDITORIA_FOURIER_LAPLACE.md`](docs/FASE_XIII_AUDITORIA_FOURIER_LAPLACE.md).
>
> Detalles en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md), [docs/AUDITORIA.md](docs/AUDITORIA.md) y [docs/AUDITORIA_XIII.md](docs/AUDITORIA_XIII.md).

Un sitio web estático (HTML, CSS y JavaScript puro) que explica las transformadas integrales con dos ingredientes:

- **Teoría honesta:** definiciones, teoremas con hipótesis, demostraciones desplegables y advertencias sobre convenciones. No es un resumen de fórmulas: cada idea se justifica.
- **Laboratorios que se mueven:** epiciclos que dibujan funciones, superficies 3D de $|F(s)|$ que se pueden rotar con el dedo, polos que se arrastran y cambian la respuesta en vivo, una FFT que limpia ruido, un tambor que vibra, un paquete de ondas cuántico que se dispersa.

Está pensado para un estudiante de Ingeniería Matemática que ve Ecuaciones Diferenciales, Variable Compleja o Análisis, y que quiere entender *por qué* funciona Laplace, no sólo usar la tabla.

| | |
|---|---|
| **Páginas** | 8: inicio, series, Fourier, Laplace, Z, aplicaciones, ejercicios y bibliografía |
| **Laboratorios** | 41 (11 en 3D, tres con sonido), más la portada animada |
| **Ejercicios** | 49, graduados en tres niveles, con pista y solución, en 7 bloques |
| **Bibliografía** | 29 obras con capítulo y sección exactos para cada tema |
| **Dependencias** | Ninguna externa para leer: KaTeX está en `assets/katex`. El laboratorio de Python descarga Pyodide desde jsDelivr, sólo al ejecutar el primer programa. Las fuentes (STIX Two Text e IBM Plex Sans, licencia SIL OFL) están en `assets/fonts`. El 3D, la FFT y los integradores son código propio |
| **Sin conexión** | Las páginas quedan guardadas tras la primera visita; el laboratorio, con un botón de la portada (`sw.js`) |
| **Funciona en** | Computador y celular, modo claro y oscuro |

---

## 2. La idea que une todo

Todas las transformadas del sitio hacen lo mismo: **escriben una señal como combinación de exponenciales**, porque las exponenciales son autofunciones de la derivada:

$$\frac{d}{dt}e^{st}=s\,e^{st}.$$

Así, derivar se vuelve multiplicar, y una ecuación diferencial se vuelve una ecuación algebraica. Lo que cambia de una transformada a otra es **qué exponenciales** se usan:

```mermaid
flowchart LR
    S["Serie de Fourier<br/>señal periódica<br/>frecuencias n·ω₀"] -->|"periodo → ∞"| F["Transformada de Fourier<br/>señal en ℝ<br/>s = iω"]
    F -->|"amortiguar con e^(−σt)"| L["Transformada de Laplace<br/>t ≥ 0<br/>s = σ + iω en todo ℂ"]
    F -->|"muestrear"| D["DTFT y DFT<br/>señal discreta<br/>z = e^(iΩ)"]
    L -->|"muestrear: z = e^(sT)"| Z["Transformada Z<br/>sucesión x[n]<br/>z en todo ℂ"]
    D -->|"salir del círculo unitario"| Z
    D -->|"N log N"| FFT["FFT<br/>Cooley–Tukey"]
```

La portada del sitio lo muestra con una espiral 3D de $e^{st}$: con $\sigma=0$ es una hélice perfecta (Fourier); con $\sigma\neq0$ la hélice se abre o se cierra (Laplace).

---

## 3. Teoría en una página

### Las cuatro definiciones

| Transformada | Definición | Inversa | Dónde vive la variable |
|---|---|---|---|
| Serie de Fourier | $c_n=\frac{1}{2L}\int_{-L}^{L}f(t)e^{-in\pi t/L}\,dt$ | $f(t)=\sum_n c_n e^{in\pi t/L}$ | enteros $n$ |
| Fourier | $\hat f(\omega)=\int_{-\infty}^{\infty}f(t)e^{-i\omega t}\,dt$ | $f(t)=\frac{1}{2\pi}\int \hat f(\omega)e^{i\omega t}\,d\omega$ | recta real $\omega$ |
| Laplace | $F(s)=\int_0^\infty f(t)e^{-st}\,dt$ | $f(t)=\frac{1}{2\pi i}\int_{\gamma-i\infty}^{\gamma+i\infty}F(s)e^{st}\,ds$ | semiplano $\operatorname{Re}s>\sigma_c$ |
| Z | $X(z)=\sum_n x[n]z^{-n}$ | $x[n]=\frac{1}{2\pi i}\oint X(z)z^{n-1}\,dz$ | anillo $r_1<\lvert z\rvert<r_2$ |

### Los teoremas que más se usan

| Teorema | Enunciado corto |
|---|---|
| Dirichlet | La serie converge a $\frac{f(t^+)+f(t^-)}{2}$ si $f$ es $C^1$ a trozos |
| Gibbs | Cerca de un salto $J$, $S_N$ sobrepasa en $\approx 0.0895\,J$ para todo $N$ |
| Fejér | Las medias $\sigma_N$ convergen uniformemente si $f$ es continua, y no tienen sobreimpulso |
| Parseval y Plancherel | $\int\lvert f\rvert^2=\frac{1}{2\pi}\int\lvert\hat f\rvert^2$: la energía se conserva |
| Convolución | $\widehat{f*g}=\hat f\,\hat g$ y $\mathcal L\{f*g\}=FG$ |
| Derivada | $\widehat{f'}=i\omega\hat f$ y $\mathcal L\{f'\}=sF-f(0)$ |
| Heisenberg | $\sigma_t\,\sigma_\omega\ge\frac12$, con igualdad sólo para gaussianas |
| Poisson | $\sum_n f(n)=\sum_k \hat f(2\pi k)$ |
| Nyquist–Shannon | Una señal con banda $B$ se reconstruye si $f_s>2B$ |
| Valor final | $\lim_{t\to\infty}f=\lim_{s\to0}sF(s)$ si los polos de $sF$ están en $\operatorname{Re}s<0$ |
| Estabilidad | Continua: polos en $\operatorname{Re}s<0$. Discreta: polos en $\lvert z\rvert<1$ |

### El diccionario entre dominios

| Tiempo | Frecuencia / $s$ / $z$ |
|---|---|
| derivar | multiplicar por $i\omega$ o $s$ |
| retrasar $t_0$ | multiplicar por $e^{-i\omega t_0}$ o $e^{-st_0}$ (en discreto, $z^{-k}$) |
| modular por $e^{i\omega_0t}$ | trasladar el espectro |
| comprimir | estirar el espectro |
| convolucionar | multiplicar |
| una discontinuidad | coeficientes que decaen como $1/n$ |
| suavidad | decaimiento rápido |
| un polo en $p$ | un término $e^{pt}$ (o $p^n$) |

> **Ojo con las convenciones.** Este sitio usa $\hat f(\omega)=\int f e^{-i\omega t}dt$, con frecuencia angular, como Strauss (§12.3, que la llama $k$). Stein y Shakarchi y Osgood usan $\int f e^{-2\pi i x\xi}dx$. Las convenciones de Oppenheim y Willsky y de Brigham están sin verificar en el texto. Antes de copiar una fórmula de una tabla, verifica cuál usa.

---

## 4. Recorrido por el sitio, laboratorio por laboratorio

### 🏠 Inicio — `index.html`

| Laboratorio | Qué se ve | Qué se aprende |
|---|---|---|
| Portada: el ícono dibujado por epiciclos | La integral $\int$ del logo trazada por su propia serie de Fourier compleja, con 3, 6, 12, 30 y todos los círculos | Cualquier curva cerrada es una suma de círculos que giran |
| 3D: la espiral $e^{st}$ | Hélice en el espacio $(t,\operatorname{Re},\operatorname{Im})$ con sus sombras $\cos$ y $\sin$; control de $\sigma$ y $\omega$ | Fourier y Laplace son la misma idea con $\sigma=0$ o $\sigma\neq0$ |

### 〰️ Series de Fourier — `series.html`

| Laboratorio | Qué se ve | Qué se aprende |
|---|---|---|
| Epiciclos | Vectores encadenados que giran y dibujan onda cuadrada, diente de sierra, triángulo o parábola | Cada armónico es un círculo; las esquinas necesitan círculos rápidos |
| Gibbs, Parseval y Fejér | Suma parcial, error, zoom al salto, porcentaje de energía capturada; opción de medias de Fejér | El 9 % de Gibbs no se va; Fejér lo elimina; convergencia uniforme vs. puntual |
| 3D: tiempo vs. frecuencia | Cada armónico en su carril, la suma al frente y el espectro al fondo; se construye solo | Una señal, dos descripciones: rota la vista y pasa de una a otra |
| 3D + 2D: ecuación del calor | Superficie $u(x,t)$, perfil actual y amplitudes $\lvert b_ne^{-\kappa n^2t}\rvert$ | Los armónicos altos mueren primero: el calor suaviza |

También tiene un ejemplo paso a paso (la onda cuadrada que termina en la serie de Leibniz), la tabla de suavidad vs. decaimiento y las demostraciones de ortogonalidad.

### 🌀 Transformada de Fourier — `fourier.html`

| Laboratorio | Qué se ve | Qué se aprende |
|---|---|---|
| Máquina de enrollar | La señal enrollada en un círculo a $\xi$ vueltas por segundo y su centro de masa | La definición de $\hat f$ como "centro de masa" que se dispara en las frecuencias presentes |
| Pares de transformadas | Rect, gaussiana, Laplace, exponencial causal y triángulo con $\operatorname{Re}$, $\operatorname{Im}$ y $\lvert\hat f\rvert$; cálculo de $\sigma_t\sigma_\omega$ | Comprimir en $t$ ensancha en $\omega$; la gaussiana es óptima |
| 3D: el desplazamiento es una hélice | $\hat f(\omega)e^{-i\omega t_0}$ retorciéndose en el espacio mientras $\lvert\hat f\rvert$ queda igual | Retrasar sólo cambia la fase |
| Convolución animada | $g$ reflejada y deslizándose, el área sombreada y $(f*g)(t)$ construyéndose | Qué es convolucionar, y por qué un circuito RC "suaviza" |
| Aliasing | Señal, muestras, el alias que se ve y las réplicas del espectro con la banda de Nyquist | Por qué hace falta $f_s>2B$ y de dónde sale la frecuencia fantasma |
| Filtrar ruido con la FFT | Señal con ruido, espectro, corte, reconstrucción y error RMS | FFT → cortar → FFT inversa; y cuánto ahorra $N\log N$ |
| Función theta | Las dos sumas de Poisson para la gaussiana, truncadas en $N$ | El mismo número con costes opuestos: donde una necesita muchos términos, a la otra le basta uno |
| 3D: espectrograma | Superficie tiempo-frecuencia de un chirp, tres notas o un golpe, con tres tamaños de ventana | La incertidumbre en la práctica: no se puede tener todo a la vez |

Además: propiedades, Riemann–Lebesgue, inversión, Plancherel, demostración de Heisenberg, distribuciones, sumación de Poisson, DFT y FFT.

### 🧲 Transformada de Laplace — `laplace.html`

| Laboratorio | Qué se ve | Qué se aprende |
|---|---|---|
| El factor de amortiguamiento | $f(t)e^{-\sigma t}$ y la integral acumulada según $\sigma$ | Qué es la abscisa de convergencia |
| 3D: la superficie $\lvert F(s)\rvert$ | Polos como volcanes, la frontera de la ROC, el corte $\sigma=0$ (Fourier) y un corte móvil; color por altura o por fase | Fourier es Laplace restringida al eje imaginario |
| EDO paso a paso + verificación | $y''+3y'+2y=6$ resuelta con Laplace y comparada con RK4 | Cómo entran solas las condiciones iniciales |
| Masa y resorte animados | Golpe $\delta$, escalón, pulso y golpes periódicos en resonancia | $e^{-cs}$, impulsos y resonancia |
| Arrastra los polos | Plano $s$ interactivo con respuesta al impulso y al escalón, $\zeta$ y $\omega_n$ | La estabilidad es geometría: dónde están los polos |
| Contorno de Bromwich | El semicírculo que crece y va encerrando los polos | Por qué la inversa es una suma de residuos |
| Calor en la barra semi-infinita | Perfiles $\operatorname{erfc}\big(x/2\sqrt{\kappa t}\big)$ y el frente $2\sqrt{\kappa t}$ | Laplace convierte una EDP en una EDO |

Además: tabla de transformadas y propiedades, valor inicial y final (con el contraejemplo), función Gamma, funciones periódicas y comparación con Fourier.

### 🔢 Transformada Z — `transformada-z.html`

| Laboratorio | Qué se ve | Qué se aprende |
|---|---|---|
| El mapa $z=e^{sT}$ | Un punto que recorre el plano $s$ y su imagen en el plano $z$, con la franja principal | El semiplano izquierdo es el disco; el aliasing es dar la vuelta |
| 3D: la superficie $\lvert X(z)\rvert$ | Un polo, un resonador o un promedio móvil, con la circunferencia unitaria y la DTFT | La DTFT vive en el círculo unitario |
| Arrastra los polos en $z$ | Respuesta al impulso $h[n]$ según el radio y el ángulo | Estable si y sólo si los polos están dentro del disco |

Además: Fibonacci resuelto con la transformada Z hasta la fórmula de Binet.

### ⚙️ Aplicaciones — `aplicaciones.html`

| Laboratorio | Qué se ve | Qué se aprende |
|---|---|---|
| Circuito RLC + Bode | Esquema con corriente animada, diagrama de Bode con el punto de operación y $v_{in}$, $v_C$ en vivo | Resonancia, filtrado de armónicos, polos del circuito |
| Lugar de las raíces | Polos de $s^3+4s^2+3s+K$ moviéndose con $K$ y la respuesta al escalón | Routh–Hurwitz: estable si $0<K<12$ |
| 3D: el tambor | Membrana cuadrada vibrando en un modo $(m,n)$ o después de un golpe | Series dobles de Fourier; por qué un tambor no "afina" |
| Calor en $\mathbb R$ | $u(x,t)$ y $\lvert\hat u(\omega,t)\rvert$ al mismo tiempo | El núcleo gaussiano y la conexión con Black–Scholes |
| Compresión con FFT 2D | Imagen original, espectro con los coeficientes conservados y reconstrucción | La idea detrás de JPEG; por qué los bordes cuestan; la FFT global frente a la DCT en bloques de 8×8 |
| Teorema central del límite | Densidad de $S_n$ y $\lvert\varphi\rvert^n$ acercándose a la normal | El TCL es un teorema de Fourier |
| Paquete de ondas cuántico | $\operatorname{Re}\psi$ y $\lvert\psi\rvert^2$ avanzando y dispersándose | Schrödinger libre resuelto exactamente con FFT |
| Cuerda de guitarra (con sonido) | La cuerda vibrando, su espectro y un botón que sintetiza el sonido con esos armónicos | Pulsar en $L/3$ borra los armónicos 3, 6, 9: eso es el timbre |
| Fasores de corriente alterna | $V_R$, $V_L$, $V_C$ girando y sumándose, y sus proyecciones en el tiempo | Impedancia compleja y resonancia |
| Radio AM | Señal modulada, envolvente, espectro trasladado y demodulación | Modular es trasladar el espectro |
| Radar por correlación | Un eco invisible en el ruido y el pico de la correlación calculada con FFT | El filtro acoplado |
| Equidistribución de Weyl | Puntos $\{n\alpha\}$ llenando la circunferencia y su histograma | Fourier en teoría de números |
| Función de Weierstrass | Zoom infinito sobre una función continua sin derivada | Series lacunares y fractales |
| Resonancia magnética nuclear | Un decaimiento con dos frecuencias y ruido, y su espectro | La duración fija la anchura de las líneas; promediar quita ruido, pero no separa picos |

### ✍️ Ejercicios — `ejercicios.html`

49 problemas en tres niveles (★, ★★, ★★★) con pista y solución desplegable, en siete bloques:

| Bloque | Ejemplos |
|---|---|
| 1. Series de Fourier (9) | Basilea con Parseval, $\sum 1/(2k+1)^2$, criterio M, Fourier como mínimos cuadrados, cuerda pulsada, núcleo de Fejér |
| 2. Transformada de Fourier (11) | Gaussianas, Plancherel, función de Green, $\sum 1/(1+n^2)=\pi\coth\pi$ con Poisson, audio de CD, DFT de un coseno |
| 3. Laplace (13) | Escalones, impulsos, residuos, $\lvert\sin t\rvert$, Gamma, ecuación integral de Volterra, sistemas, resonancia |
| 4. Transformada Z (4) | Recurrencias, estabilidad, un ahorro mensual |
| 5. Física, circuitos y control (6) | Resonancia RLC, guitarra, Routh–Hurwitz, sobreimpulso, ancho de banda de AM |
| 6. Rigor (3) | Riemann–Lebesgue, suavidad y decaimiento, unicidad vía Fejér |
| 7. Programación (3) | La recurrencia de la FFT, una FFT en C++, conteo de operaciones |

Cada bloque termina con los problemas de los libros que conviene hacer para practicar más.

### 📚 Bibliografía — `bibliografia.html`

Las 29 obras de la biblioteca: las especializadas (Stein y Shakarchi, Osgood, Schiff, Boyce y DiPrima, Oppenheim y Willsky, Brigham, Strauss, Brown y Churchill, Ogata, Kreyszig, Körner) y también las de análisis (Apostol, Marsden y Hoffman, Rosenlicht), cálculo (Apostol, Spivak, Stewart), álgebra lineal (Lay), física (Sears, Serway), algoritmos y C++, cada una con lo que aporta capítulo por capítulo, más una ruta de estudio. Además, **cada página tiene al final una caja "📖 Dónde leerlo en tus libros"** con la sección exacta de cada tema.

---

## 5. Cómo está hecho por dentro

### Estructura

```
.
├── index.html               portada + espiral e^{st}
├── series.html              series de Fourier
├── fourier.html             transformada de Fourier, DFT, FFT
├── laplace.html             transformada de Laplace
├── transformada-z.html      transformada Z
├── aplicaciones.html        circuitos, control, EDP, compresión, probabilidad, cuántica
├── ejercicios.html          problemas resueltos
├── edp.html                 ecuaciones en derivadas parciales
├── bibliografia.html        libros y ruta de estudio
├── lab/                     laboratorio compilado (no editar a mano)
├── lab-src/                 código fuente del laboratorio (Vite + React + TS)
├── docs/                    AUDITORIA.md y ARQUITECTURA.md
├── assets/
│   ├── common.js            navegación, gráficas 2D, motor 3D, FFT, RK4, complejos
│   ├── style.css            tema claro/oscuro, tipografía, componentes
│   ├── favicon.svg          el ícono (integral + onda)
│   ├── favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png
│   └── site.webmanifest     para instalarlo como app en el celular
└── .nojekyll                GitHub Pages sirve los archivos tal cual
```

Cada página es autónoma: su HTML, su teoría y, al final, un `<script>` con sus laboratorios. Todo lo compartido está en `assets/common.js`.

### El motor 3D (unas cien líneas)

No se usa Three.js ni WebGL: es un canvas 2D con proyección a mano.

1. **Rotación.** Con giro horizontal $\phi$ (yaw) e inclinación $\theta$ (pitch), cada punto $(x,y,z)$ del mundo se rota:
   $$x_1=x\cos\phi-y\sin\phi,\quad y_1=x\sin\phi+y\cos\phi,$$
   $$\text{arriba}=z\cos\theta+y_1\sin\theta,\quad \text{profundidad}=y_1\cos\theta-z\sin\theta.$$
2. **Perspectiva.** Con la cámara a distancia $D$, el factor $f=\frac{D}{D+\text{profundidad}}$ achica lo lejano: pantalla $=(c_x+S\,x_1f,\;c_y-S\,\text{arriba}\cdot f)$.
3. **Algoritmo del pintor.** Cada segmento, punto y cuadrilátero se guarda con su profundidad media. Se ordenan de lejos a cerca y se dibujan en ese orden, así lo cercano tapa a lo lejano.
4. **Sombreado de Lambert.** La normal de cada cara es el producto cruz de sus diagonales, $\mathbf n=\mathbf d_1\times\mathbf d_2$. El brillo es $0.5+0.5\,\lvert\hat{\mathbf n}\cdot\mathbf L\rvert$ con una luz fija $\mathbf L$, y multiplica el color del mapa *viridis*.
5. **Interacción.** Arrastrar cambia $\phi$ y $\theta$ con eventos `pointer`. En celular sólo se gira en horizontal, para que el deslizamiento vertical siga haciendo scroll. Doble clic reanuda el giro automático.

### Los métodos numéricos

| Qué | Dónde | Cómo |
|---|---|---|
| **FFT radix-2** | `fft()` | Permutación por inversión de bits y mariposas de Cooley–Tukey: $X_k=E_k+e^{-2\pi ik/N}O_k$. In-place, $O(N\log N)$. Se usa para filtrado, espectrogramas (ventana de Hann), compresión 2D (filas y luego columnas), TCL y Schrödinger |
| **Runge–Kutta 4** | `rk4()` y en los labs | Para las EDO de masa-resorte, RLC y lazo cerrado. Los impulsos $\delta$ se aplican como saltos de velocidad |
| **Simpson** | calor en `series.html` | Coeficientes $b_n=\frac2\pi\int_0^\pi f\sin nx\,dx$ con 3000 subintervalos |
| **Durand–Kerner** | lugar de las raíces | Las tres raíces complejas del polinomio a la vez, por iteración simultánea |
| **DFT directa** | portada | La serie compleja del ícono: el trazo de la integral se recorre de ida y vuelta para cerrarlo, se calculan sus coeficientes y se ordenan por tamaño |
| **erfc** | Laplace en EDP | Aproximación de Abramowitz–Stegun 7.1.26, con error menor que $1.5\times10^{-7}$ |
| **Aritmética compleja** | objeto `C` | Suma, producto, cociente, módulo, argumento y exponencial sobre pares `[re, im]` |

### Rendimiento y accesibilidad

- Cada animación corre sólo mientras su canvas está en pantalla (`IntersectionObserver`), así que tener 28 laboratorios no cuesta nada.
- Los canvas se ajustan a `devicePixelRatio`: se ven nítidos en pantallas retina.
- Respeta `prefers-reduced-motion`: sin giro automático para quien lo pida.
- Foco visible con teclado, contraste suficiente y modo oscuro automático según el sistema.
- Las fórmulas se renderizan con KaTeX y macros propias (`\Lap`, `\Fou`, `\sinc`, `\Res`, `\erfc`…).

---

## 6. Diseño

La idea es **un cuaderno de matemáticas**: papel frío, tinta azul de Prusia y un lápiz rojo para lo que hay que mirar. En modo oscuro, una pizarra.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| Papel | `#f5f7fa` | `#0e1726` | fondo |
| Tinta | `#14213d` | `#e7ecf4` | texto |
| Azul de Prusia | `#1f4e8c` | `#8db7ff` | enlaces, curvas principales, teoremas |
| Lápiz rojo | `#c0392b` | `#ff7a68` | lo importante: trazos, marcadores, barra de progreso |
| Verde | `#2e7d5b` | `#6fd3a0` | definiciones, regiones estables |
| Violeta | `#6a4c93` | `#c3a6ff` | curvas secundarias |

- **Tipografía:** [STIX Two Text](https://fonts.google.com/specimen/STIX+Two+Text) para leer, la misma familia que usan las fórmulas matemáticas, así el texto y KaTeX se ven como un solo libro. [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans) para controles, tablas y navegación.
- **Teoremas como en los libros:** una línea vertical de color y el título en itálica negrita, sin cajas pesadas.
- **El ícono:** una integral $\int$ blanca, inclinada como en la tipografía matemática, cruzada por una onda roja, sobre un degradado azul. Une el cálculo (la integral de la transformada) con lo que se transforma (la onda). En la portada, ese mismo ícono lo dibujan epiciclos: el logo está hecho de su propia serie de Fourier.
- **Firma:** cada página termina con la firma del autor y el enlace al código.

---

## 7. Bibliografía: qué leer y dónde

<!-- CATALOGO:tabla:INICIO (generado: npm run bibliografia) -->
| Obra | Edición | Para qué |
|---|---|---|
| Stein y Shakarchi, *Fourier Analysis: An Introduction* | Princeton Lectures in Analysis I. Princeton University Press, 2003 | Rigor: series (caps. 1–4), transformada (cap. 5), $\mathbb R^d$ (cap. 6), FFT (cap. 7) |
| Osgood, *Lecture Notes for EE 261: The Fourier Transform and its Applications* | Stanford University (apuntes de curso, sin fecha en la portada; el archivo es de agosto de 2007) | Intuición: transformada, convolución, distribuciones, muestreo, DFT (caps. 1–8) |
| Schiff, *The Laplace Transform: Theory and Applications* | Springer (año sin verificar) | Laplace completa, inversión compleja (cap. 4) y EDP (cap. 5) |
| Boyce y DiPrima, *Ecuaciones diferenciales y problemas con valores en la frontera* | 4.ª ed. Limusa-Wiley (año sin verificar) | El curso: Laplace (cap. 6), series de Fourier y EDP (cap. 10) |
| Oppenheim y Willsky, *Signals and Systems* | 2.ª ed. Prentice Hall, 1997 | Señales: Fourier continua y discreta, muestreo, Laplace (cap. 9), Z (cap. 10) |
| Brigham, *The Fast Fourier Transform and its Applications* | Prentice-Hall, 1988 | Todo sobre la FFT y sus aplicaciones |
| Strauss, *Partial Differential Equations: An Introduction* | 2.ª ed. John Wiley & Sons, 2008 | EDP, Gibbs (§5.5), transformadas en EDP (cap. 12) |
| Brown y Churchill, *Variable compleja y aplicaciones* | 5.ª ed. (2.ª ed. en español). McGraw-Hill/Interamericana, 1992 | Residuos e inversa de Laplace (§62) |
| Ogata, *Ingeniería de control moderna* | 5.ª ed. Pearson Educación (Madrid), 2010 | Función de transferencia, Routh, lugar de las raíces, Bode |
| Kreyszig, *Matemáticas avanzadas para ingeniería, vol. 1* | 3.ª ed. Limusa Wiley (México), 2003 | Laplace (cap. 6) |
| Körner, *Fourier Analysis* | Cambridge University Press, 1988 | Lectura amena con historia |
| Apostol, *Análisis matemático* | 2.ª ed. Reverté, 1976 (reimpresión de abril de 2006) | Cap. 11: series e integrales de Fourier con rigor; §16.26: inversión de Laplace por residuos |
| Marsden y Hoffman, *Análisis clásico elemental* | 2.ª ed. Addison-Wesley Iberoamericana, 1998 | Cap. 10: análisis de Fourier; cap. 5: convergencia uniforme |
| Rosenlicht, *Introduction to Analysis* | Dover, 1986 | Convergencia uniforme y existencia de soluciones de EDO |
| Lay, Lay y McDonald, *Álgebra lineal y sus aplicaciones* | 5.ª ed. Pearson Educación (México), 2016 | §6.8: aproximación de Fourier como proyección; §4.8: ecuaciones en diferencias |
| Apostol, *Calculus, vol. 1*<br>Apostol, *Calculus, vol. 2* | 2.ª ed. Reverté, 1984<br>Reverté, 1984 | Series y criterios (cap. 10), exponencial compleja (§9.7–9.9), EDO lineales (cap. 8) |
| Apostol, *Introducción a la teoría analítica de los números* | Reverté (año sin verificar) | Caracteres y sumas de Gauss: Fourier finito (caps. 6 y 8) |
| Spivak, *Cálculo infinitesimal* | 2.ª ed. Reverté, 1992 | Series, convergencia uniforme y exponencial compleja (caps. 22–27) |
| Stewart, *Cálculo de una variable*<br>Stewart, *Cálculo de varias variables*<br>Stewart, Watson y Redlin, *Precálculo: matemáticas para el cálculo* | 7.ª ed. Cengage, 2012<br>7.ª ed. Cengage, 2012<br>7.ª ed. Cengage, 2017 | Series y criterios (cap. 11), EDO de segundo orden, identidades trigonométricas |
| Young y Freedman, *Física universitaria (Sears–Zemansky), vols. 1 y 2* | 13.ª ed. Pearson, 2013 | Modos normales (§15.8), fasores y corriente alterna (cap. 31) |
| Serway y Jewett, *Física para ciencias e ingeniería, vols. 1 y 2* | 10.ª ed. Cengage, 2018 | Ondas no sinusoidales y teorema de Fourier (§17.8), RLC (cap. 32) |
| Gómez Fuentes y Cervantes Ojeda, *Introducción al análisis y al diseño de algoritmos*<br>Aho, Hopcroft y Ullman, *Estructura de datos y algoritmos* | 1.ª ed. Universidad Autónoma Metropolitana (México), 2014<br>Addison-Wesley Iberoamericana, 1988 | Divide y vencerás: la idea de la FFT |
| Lippman, Lajoie y Moo, *C++ Primer*<br>Stroustrup, *Programming: Principles and Practice Using C++*<br>Goodrich, Tamassia y Mount, *Data Structures and Algorithms in C++* | 5.ª ed. Pearson Education, 2013<br>3.ª ed. Pearson Education, 2024<br>2.ª ed. John Wiley & Sons, 2011 | La herramienta para implementar la FFT |
<!-- CATALOGO:tabla:FIN -->

La tabla completa, con la sección exacta de cada tema, está en la [página de bibliografía](https://tat5umi.github.io/Fourier-y-Laplace-explicaci-n-completa/bibliografia.html) y en las cajas 📖 de cada página.

---

## 8. Usarlo, modificarlo y agregar laboratorios

### Verlo en tu computador

```bash
git clone https://github.com/Tat5umi/Fourier-y-Laplace-explicaci-n-completa.git
cd Fourier-y-Laplace-explicaci-n-completa
python3 -m http.server 8000
# abre http://localhost:8000
```

No hay nada que instalar ni compilar para ver el sitio. Tampoco hace falta internet, salvo para Python en el laboratorio.

Para modificar el laboratorio:

```bash
cd lab-src && npm install
npm test        # pruebas del motor
npm run dev     # servidor de desarrollo
npm run build   # recompila ../lab
```

### Agregar un laboratorio 2D

```html
<div class="lab"><span class="lbl">Laboratorio 2D</span>
  <canvas id="miPlot" class="plot"></canvas>
  <div class="controls">
    <label>Frecuencia <input type="range" id="miW" min="1" max="10" step="0.1" value="3"><output></output></label>
  </div>
</div>
<script>
liveOutputs();                         // muestra el valor de cada slider
function dibujar(){
  const w = +$('miW').value, t = lin(0, 2*Math.PI, 600);
  plot($('miPlot'), [{x: t, y: t.map(x => Math.sin(w*x)), color: cssv('--c1')}], {xlabel: 't'});
}
bindInputs(['miW'], dibujar);          // redibuja al mover el slider
lab(dibujar);                          // dibuja al cargar, al cambiar tamaño y al cambiar de tema
</script>
```

### Agregar un laboratorio 3D animado

```js
const c = $('miCanvas'), v = View3D(c, {yaw: -0.6, pitch: 0.4, scale: 0.34});
let t = 0;
animate(c, dt => {                     // sólo corre cuando el canvas es visible
  t += dt;
  v.begin(dt);                         // limpia y aplica el giro automático
  v.floorGrid([[-1,1],[-1,1]], 8, -0.6);
  v.surface((x, y) => [x, y, 0.4*Math.sin(3*x + t)*Math.cos(3*y)],
            -1, 1, 30, -1, 1, 30, (a, b, p) => cmap((p[2] + 0.4)/0.8));
  v.render();                          // ordena por profundidad y dibuja
});
```

API del motor: `seg`, `line`, `point`, `text`, `poly`, `surface`, `axes`, `box`, `floorGrid`, `render`.

---

## 9. Ideas para seguir

- Transformada de Fourier en 2D con una foto propia (difracción, filtros de imagen).
- Wavelets de Haar y comparación con el espectrograma.
- Transformada de Hilbert y señal analítica.
- Funciones de Bessel y el tambor circular (Strauss, §10.2–10.5).
- Un laboratorio de Radon: reconstruir una imagen desde sus proyecciones (Stein y Shakarchi, cap. 6 §5; Osgood, §8.11).
- Modo "examen" con ejercicios generados al azar.
- Traducción al inglés.

---

## 10. Créditos y derechos

- Autor: **Juan Pablo Vega Ruiz** — Ingeniería Matemática, Universidad EAFIT.
- La "máquina de enrollar" está inspirada en el video *But what is the Fourier Transform? A visual introduction* de **3Blue1Brown**.
- Fórmulas con [KaTeX](https://katex.org). Fuentes STIX Two Text e IBM Plex Sans (licencia SIL Open Font).
- Los textos del sitio son explicaciones propias. **Los libros citados no están en este repositorio**: son material con derechos de autor y se citan sólo como referencia.

<div align="center">
<br>
<img src="assets/favicon.svg" width="40" alt="">
<br>
<sub>Hecho con exponenciales complejas, canvas y café.</sub>
</div>
