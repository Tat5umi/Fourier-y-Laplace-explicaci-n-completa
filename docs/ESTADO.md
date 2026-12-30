# Estado del trabajo

Memoria compartida entre sesiones. Cada sesión la lee al empezar y la actualiza en el mismo commit que su trabajo.

**Rama:** `editorial/obsidian`. El autor fusiona a `main` con pull requests suyos (n.º 1 y 2, el 30-12). Las sesiones no fusionan.
**En curso:** libre

## Reglas

1. Antes de cada commit: `npm run typecheck` y `npm test` en `lab-src`. Si cambia `lab-src/src`, también `npm run build`. Con pruebas rojas no hay push.
2. Ningún dato bibliográfico, página, DOI ni enunciado de memoria. Lo que no se comprobó se marca «sin verificar».
3. Un punto de la lista por commit, con mensaje en español.
4. La bibliografía se edita sólo en `lab-src/src/curriculum/catalog.ts` (datos) y `lab-src/tools/bibliografia/fichas.ts` (qué aporta cada obra); después, `npm run bibliografia` en `lab-src`.
5. Tras cambiar el currículo o la bibliografía: `npm run blueprint` en `lab-src`, exportarlo y dejar que la tarea de la bóveda copie las notas (`tools/obsidian/README.md`).
6. Nada de rutas personales, claves ni contenido de los PDF en el repo: es público.

## Decisiones tomadas

- Cada fórmula que dependa de la convención de Fourier lleva su marca; no se unifican las convenciones.
- El seno se escribe «sen» en todo el sitio, con una macro común.
- Las «29 obras» del README son correctas: cuentan títulos, no fichas (24). Las cuenta el catálogo.
- Un dato editorial no leído en el PDF lleva `checked: false` y sale como «sin verificar» en todas partes.
- Una cita `texto` sólo vale con página dentro de `readPages` (`catalog.ts`). Ese campo se amplía después de leer, no para que pase la prueba.
- `\dd` se define como `\mathop{}\!\mathrm{d}`: pone el espacio fino sólo donde hace falta. No se escribe `\,` delante.
- Los colores y las familias se definen sólo en `assets/tokens.css`. Los dos cuerpos de texto (18 px en páginas, 17 px en el laboratorio) se mantienen a propósito: lectura larga frente a controles y tablas.
- Los coeficientes de las series de Fourier no llevan marca de convención: su normalización está escrita en la propia fórmula.
- Decimales: en el código y en las fórmulas fuente llevan punto; al mostrarlos, coma. En las páginas lo hacen `coma()` y `renderMath` (`assets/common.js`). Todo número calculado que se muestre fuera de una fórmula pasa por `coma()`. Lo que el lector escribe en el laboratorio y el código siguen con punto.
- En el laboratorio, la coma se pone sola dentro de las fórmulas y en las gráficas; en el texto no, porque «teorema 9.2» no es un decimal: ahí, `coma()`. Los intervalos con extremos decimales separan con punto y coma. Al imprimir una unidad salen todas las demostraciones y los ejemplos; los ejercicios, tal como estén en pantalla.
- Al imprimir `ejercicios.html` sólo salen las pistas y soluciones que el lector haya abierto, para que sirva de hoja de trabajo.
- Quedan para el autor: licencias, DOI en Zenodo, artículo en JOSE, piloto en EAFIT, modelo de cobro del tutor de nivel 1, y cada merge a `main`.
- En una cita, `section` es dónde está y `result` qué se cita; falta el que no se conozca, no se inventa. En los ayudantes de las unidades se escribe `'§9.6'` o `['§9.6', 'teorema 9.5']`.
- MathML: vale el que genera KaTeX junto a cada fórmula (decimales en un solo número, «sen» en una palabra), con prueba. No se añade `intent`: KaTeX no lo genera, y ponerlo por reglas obligaría a adivinar qué significa cada `^`, `*` o `|·|`.
- `creditos.json` (nombres y carpetas de los PDF del autor) no va en el repo, por decisión suya: vive en `90 Sistema/creditos.json` de la bóveda. No volver a subirlo ni copiar esos nombres a otros archivos.

## Lista de trabajo (en orden)

Detalle de los puntos 1 a 12 en `EDITORIAL_FASE1_AUDITORIA.md`; del 13 en adelante, en `PROPUESTA_ATLAS.md`.
[PDF] = necesita los libros del computador del autor.

- [x] 1. Catálogo único de bibliografía (`catalog.ts`) del que salgan `books.ts`, `bibliografia.html`, la tabla del README, `bibliografia.bib` y las fichas, con un test de coincidencia. Incluye Apostol *Teoría analítica* y *Calculus* II, *C++ Primer* y Stroustrup.
- [x] 1b. [PDF] Créditos de las 13 obras con `checked: false` leídos en los PDF. Quedan sin año Schiff, Boyce, Osgood y la *Teoría analítica*: sus PDF no lo traen.
- [x] 2. Corregir los datos falsos de A2: Marsden, Schiff, Kreyszig en `fourier.html:39`, número de libros del README.
- [x] 3. Test de precisión: ninguna referencia `texto` fuera de las páginas leídas declaradas.
- [x] 4. [PDF] Boyce 383–428, 473–507 y 652–663, y Marsden 272–273 y 299–301, leídos por OCR; las citas de §7.4–7.9, §9.1–9.3 y §11.3 suben a «texto».
- [x] 5. [PDF] Apostol, *Teoría analítica de los números*: caps. 6 y 8 comprobados en el índice.
- [x] 6. [PDF] Convención de Fourier leída en Oppenheim, Brigham, Apostol, Marsden y Strauss, con página. Marsden usa una cuarta, con $\frac{1}{2\pi}$ en la directa: añadida a la tabla. Körner no se puede comprobar: su copia no incluye las transformadas.
- [x] 7. Inventario y marca de convención fórmula por fórmula, enlazada con `pl-convenciones`.
  - [x] 7a. Páginas: atributo `data-conv`, etiqueta con enlace a la tabla de `fourier.html` y prueba que impide transformadas sin marca.
  - [x] 7b. Laboratorio: la misma marca en definiciones y teoremas (campo en el currículo), con `pl-convenciones` enlazado de vuelta a `fourier.html#convenciones`, y las propiedades «convención» de las notas de Obsidian a partir de ese campo.
- [x] 8. «sen» y macros comunes en páginas y laboratorio; KaTeX en la misma versión.
  - [x] 8a. Macros únicas en páginas, laboratorio y notas, «sen» en fórmulas y texto, KaTeX 0.19.1 en todas partes, con prueba (`tipografia.test.ts`).
  - [x] 8b. Diferenciales con `\dd` (d recta) en laboratorio, exámenes y páginas, también en `\frac{\dd}{\dd t}`; prueba que distingue diferenciales de distancias, índices y límites.
- [x] 9. Tokens compartidos en `assets/tokens.css`; mínimo de 12 px; contraste AA en claro y oscuro, con prueba (`estilos.test.ts`).
- [x] 10. Fuentes alojadas en el repo, comillas «», coma decimal y estilos de impresión.
  - [x] 10a. Fuentes en `assets/fonts` (STIX Two Text e IBM Plex Sans variables, OFL, sin modificar) con `npm run fuentes`; prueba de que nadie las pide fuera. KaTeX sigue en jsDelivr hasta el punto 17.
  - [x] 10b. Comillas «» y coma decimal en las páginas: texto, fórmulas, lecturas y rótulos de las gráficas, con prueba y comprobación en navegador.
  - [x] 10c. Estilos de impresión en las páginas: tema claro, demostraciones abiertas y gráficas redibujadas.
  - [x] 10d. Comillas, coma decimal e impresión en el laboratorio (`src/core/formato.ts`, `src/ui/impresion.ts`), con prueba y `tools/navegador_lab.py`, que recorre todas las vistas.
- [x] 11. Fuentes externas: separar «ficha comprobada» de «contenido leído»; DOI sólo si lo da un registro.
  - [x] 11a. `EXTERNAL_RECORDS` en `catalog.ts`, con enlace en el laboratorio, `.bib` y notas, y prueba. 10 de 26 comprobadas; páginas de Talbot completadas (97–120).
  - [x] 11b. 25 de 26 fichas comprobadas (16 con DOI; el resto enlaza a un catálogo o a arXiv). Kolmogorov queda sin comprobar: las bibliografías discrepan en la página final (1328 o 1329) y la cita sólo da la inicial. Mallat es la 3.ª ed. (2009); Wu se publicó en *J. Anal. Math.* 149 (2023).
  - [x] 11c. Problemas abiertos con estado y fecha de consulta (`OpenProblem.status` en `types.ts`: «abierto» o «anunciado»), en el sitio y en las notas de unidad de Obsidian. OpenAI anunció el 26-10-2026 una demostración del suavizado local en toda dimensión, que implicaría restricción y Bochner–Riesz: ambos quedan como «anunciado», no como resueltos, porque no se encontró revisión por pares ni comprobación independiente (consultado el 30-12-2026). Las sumas esféricas en L² siguen «abierto»; búsqueda no exhaustiva. El artículo no se ha leído. Convergencia c.t.p. en L log L (OpenAI, 23-09-2026): no se menciona en el sitio, porque ningún texto suyo la da por abierta. **En la revisión final (19), volver a consultar y cambiar `checked`.**
- [x] 12. Referencias con `section` y `result` por separado (`types.ts`), en el laboratorio y en la tabla de citas de Obsidian (columna «Resultado citado»), con prueba.
- [x] 13. Eje E: accesibilidad (MathML, teclado, lector de pantalla).
  - [x] 13a. Páginas: descripción de las 71 gráficas, nombre hablado de los mandos, teclado en las 3D y en los tableros, botón de pausa, movimiento reducido, salto al contenido.
  - [x] 13b. Laboratorio: lo mismo con axe-core en todas las vistas, foco al cambiar de vista y descripción de las gráficas de Plotly.
  - [x] 13c. MathML: comprobar lo que genera KaTeX (macros, `\dd`, coma decimal) y decidir sobre `intent`.
- [x] 14. Eje A: comprobar la CI de Lean y exportar a leanblueprint.
  - [x] 14a. Leer el registro de la CI y corregir lo que el sitio y los documentos dicen de ella.
  - [x] 14b. Exportar el atlas al formato de leanblueprint.
- [x] 15. Eje D: Pyodide y sonificación de Gibbs y del aliasing.
  - [x] 15a. Sonificación de Gibbs (`series.html`) y del aliasing (`fourier.html`).
  - [x] 15b. Python en el laboratorio con Pyodide, cargado sólo cuando el lector lo pide.
- [x] 16. Eje F: conexiones (Poisson y $\theta$, DCT y JPEG, RMN, $\mathbb Z/N$).
  - [x] 16a. Poisson, $\vartheta$ y la ecuación funcional de $\zeta$ (`fourier.html#theta`), con laboratorio.
  - [x] 16b. DCT y JPEG: bloques de 8×8 frente a la FFT global (`aplicaciones.html#compresion`).
  - [x] 16c. RMN: decaimiento libre, espectro y lorentzianas (`aplicaciones.html`).
  - [x] 16d. El mismo análisis en $\mathbb Z/N$, $\mathbb T$ y $\mathbb R$: tabla y conexiones.
- [x] 17. Eje G: PWA sin conexión.
  - [x] 17a. Alojar KaTeX en el repo, como las fuentes, con prueba de que nadie lo pide fuera.
  - [x] 17b. `sw.js`: primero la red y, si falla, la copia. Sin versiones ni aviso de actualización, porque con red nunca se sirve algo viejo. El laboratorio entero (10 MB), sólo con el botón de la portada; Pyodide, al usarlo.
- [x] 18. Unidad `transformada_z` (bloque XI): 2 definiciones, 8 resultados con prueba completa, 8 ejercicios y el experimento `polosz` (`experiments_z.ts`, `WidgetZ.tsx`). Citas comprobadas en el PDF de Oppenheim (cap. 10; página impresa = PDF − 30) y de Schiff (§2.9). ROC = convergencia absoluta, como en Oppenheim (10.21): con el anillo abierto, el criterio de estabilidad falla para 1/n².
- [x] 19. Revisión final: enlaces, móvil, modo oscuro, rendimiento y lectura completa. Informe de cierre.
  - [x] 19a. Enlaces internos: `lab-src/tools/enlaces.py` (páginas, anclas, unidades, resultados, README y docs).
  - [x] 19b. Lectura completa de las 8 páginas de teoría y ejercicios: 17 precisiones de hipótesis o de redacción; ningún error de cálculo en los 49 ejercicios.
  - [x] 19c. Fuentes de la física de la RMN.
  - [x] 19d. Accesibilidad de las 69 vistas del laboratorio, tras la unidad nueva: sin avisos.
  - [x] 19e. Rendimiento y saltos al cargar en las páginas.
  - [x] 19f. Laboratorio: saltos al cargar (0,15 en unidades y en la ruta) y tiempo de la ruta en un móvil lento.
  - [x] 19g. Lectura de los textos de las 51 unidades que no hayan pasado por una auditoría posterior a la XIV.
  - [x] 19h. Informe de cierre para el autor, con lo que sólo él puede decidir.
  - [x] 19i. Demostraciones de los bloques VI, VIII, IX, X y XI: 9 huecos completados.
  - [x] 19j. Demostraciones de los bloques I a V y VII, con el mismo criterio: buscar casos límite sin cubrir (división por cero, máximo nulo), hipótesis usadas y no declaradas, y pruebas que demuestran algo más débil que la definición. Corregir sólo lo que falle; actualizar la tabla de `INFORME_CIERRE.md`.

## Bitácora

- 2026-12-30: bóveda creada (261 archivos), PDF de las 17 fichas localizados y sincronizador añadido.
- 2026-12-30 (07:22): punto 1, catálogo único con generador y 5 pruebas de coincidencia; 12 fichas de libro nuevas para la bóveda. Commit «Catálogo único de la bibliografía». 
- 2026-12-30 (07:22): punto 2. Kreyszig retirado de la nota de convenciones; Oppenheim y Brigham quedan «sin verificar» (punto 6). Marsden, Schiff y el recuento ya salen del catálogo.
- 2026-12-30 (07:22): punto 3. `readPages` y prueba de precisión. Las pp. 652–663 de Boyce y las de Marsden sí constaban como leídas (`docs/AUDITORIA.md`, `revisionXIV.ts`): la nota estaba desactualizada. Dos citas de Boyce bajan a «índice» y una se ajusta a 111–117. Sigue el punto 7 (4, 5 y 6 son [PDF]).
- 2026-12-30 (07:29): punto 7a, marcas de convención en las 6 páginas con transformadas (commit «Marcas de convención de Fourier en las páginas»). También se definió la función característica en el TCL de `aplicaciones.html`. Sigue el 7b.
- 2026-12-30 (08:12): la tarea de la bóveda no copió nada: las carpetas del computador no estaban conectadas y el permiso sigue por aprobar allí. Quedan 28 notas por copiar (12 nuevas, 16 actualizadas); `sincronizado.json` sin confirmar. Tampoco se pudo avanzar en el grafo ni en los puntos [PDF].
- 2026-12-30 (08:24): punto 7b, campo `convention` en 52 definiciones y resultados del laboratorio, con etiqueta enlazada a la tabla, prueba y propiedad en Obsidian (commit «Marca de convención de Fourier en el laboratorio»). Las notas de unidad llevan ahora la convención en el cuerpo, porque las propiedades sólo se escriben al crear; hay unas 94 notas por copiar. Sigue el 8.
- 2026-12-30 (08:28): punto 8a. `\sin` se compone «sen» con una macro común; también en rótulos y textos sueltos. El analizador de expresiones acepta `sen`, `senh` y `arcsen`. Páginas a KaTeX 0.19.1: revisadas en Chromium las 9 páginas y las 50 unidades con los archivos de npm, sin errores; la descarga desde jsDelivr no se pudo probar desde aquí. Sigue el 8b.
- 2026-12-30 (09:15): la tarea de la bóveda sigue sin acceso: el permiso de las carpetas espera aprobación en el computador. Quedan 88 notas por copiar (12 nuevas, 76 actualizadas); `sincronizado.json` sin confirmar. Grafo y puntos [PDF], sin avance.
- 2026-12-30 (09:27): punto 8b, 732 diferenciales pasados a `\dd`; al deshacer el cambio se recupera el texto original. Revisadas en Chromium las 9 páginas y las 50 unidades (11 541 fórmulas, sin errores). El comprobador de MathJax no avisaba de macros sin expandir: corregido, y con él tres fichas de libro. Para revisar unidades en navegador, la ruta es `#/u/<id>`. Sigue el 9.
- 2026-12-30 (09:34): punto 9 (commit «Tokens compartidos…»). Se oscurecen un poco gris, rojo, verde, naranja y ámbar del tema claro, que no llegaban a 4,5:1. Medido en Chromium en 28 vistas, claro y oscuro, a 1280 y 390 px: ningún texto HTML por debajo de 4,5:1 ni de 12 px, sin desbordes; quedan fuera de esa medida las fórmulas, el texto dentro de SVG y las gráficas. El mapa de la ruta tiene ahora un ancho mínimo de 1180 px y se desplaza en horizontal. Sigue el 10; para el 19: en la vista previa del Constructor, los parámetros salen en cursiva y la variable $t$ en redonda.
- 2026-12-30 (10:15): puntos 1b y 5. El libro citado como «Data Structures and Algorithms in C» es «… in C++» (Goodrich, Tamassia y Mount). Grafo de Obsidian: 7 grupos de color añadidos. Bóveda copiada desde una sesión con acceso; la tarea programada de la bóveda sigue esperando permiso sobre las carpetas.
- 2026-12-30 (10:21): punto 4, primera ejecución de la tarea programada con acceso a las carpetas. Boyce y Marsden confirman las citas; en Marsden, la prueba de 5.6.2 sólo cubre una implicación, y el desfase de páginas cambia a lo largo del libro (12, 11 y 10). 6 notas copiadas a la bóveda y confirmadas. Sigue el 6 [PDF].
- 2026-12-30 (10:23): punto 6, desde una sesión con acceso a los libros. Tabla de `fourier.html`, catálogo y nota de convenciones actualizados. Con esto no quedan puntos [PDF].
- 2026-12-30 (10:40): punto 11a, desde una sesión paralela. Sigue el 11b.
- 2026-12-30 (10:38): puntos 10a (commit «Fuentes alojadas…»), 10b y 10c (commit «Comillas, coma decimal e impresión en las páginas»). Nuevo `lab-src/tools/navegador_paginas.py`: revisa las 9 páginas y la portada del laboratorio en claro y oscuro, a 1280 y 390 px, y con una carpeta como argumento guarda capturas y PDF. Impresión revisada en PDF en 4 páginas (Fourier, Series, Aplicaciones, Ejercicios) y la portada. Las carpetas `lab/` generadas chocan si dos sesiones trabajan a la vez: se resuelve reconstruyendo. Sigue el 10d.
- 2026-12-30 (11:47): punto 10d (commit «Coma decimal, comillas «» e impresión en el laboratorio…»). Revisadas en Chromium las 67 vistas en su estado inicial y sus tres niveles: sin errores ni decimales con punto a la vista; lo que sale al cambiar parámetros lo cubre sólo la prueba de código. Impresión revisada en PDF en 6 vistas. Al imprimir apareció un enunciado roto (`nu-kolmogorov` decía «finL^1(-pi,pi)»: barras inversas perdidas): corregido, y una prueba impide que vuelva a pasar. Sigue el 12.
- 2026-12-30 (11:14): 28 notas copiadas a la bóveda y confirmadas (26 fichas externas, `bibliografia.bib` y pendientes), sin rechazos. No quedan puntos [PDF].
- 2026-12-30 (11:42): punto 11b, desde una sesión paralela. Sigue el 11c, prioritario.
- 2026-12-30 (11:48): punto 11c, desde una sesión paralela. De paso, corregida la ficha del teorema de Kolmogórov: sus fórmulas tenían una sola barra y se leían «fin L^1(-pi,pi)». Nueva prueba `barras.test.ts` que lo impide.
- 2026-12-30 (11:51): 31 notas copiadas a la bóveda y confirmadas (punto 11c y comillas «» de las fichas externas), sin rechazos.
- 2026-12-30 (12:14): bóveda al día, 0 notas por copiar. Los 7 grupos `tag:#fl/…` de `.obsidian/graph.json` siguen completos una hora después de añadirlos: grafo terminado, pendiente quitado. No quedan puntos [PDF].
- 2026-12-30 (13:32): punto 12 (commit «Sección y resultado por separado…»). Migradas las 700 citas exportadas y comprobadas una a una contra el texto anterior: sólo cambian la puntuación y la forma de abreviar («cap. 2, §4»). Dos secciones completadas con otras citas del propio currículo (teoremas 4.6 y 4.8 de Apostol) y corregido «§3.1» en Stein, cap. 2, que según `revisionXIV.ts` no existe. Revisadas en Chromium las 67 vistas, sin errores. Hay notas de Obsidian por copiar: cambia la tabla de citas de todas las unidades. Sigue el 13a.
- 2026-12-30 (13:34): punto 13a (commit «Accesibilidad de las páginas…»). Nuevo `lab-src/tools/accesibilidad.py` (axe-core; `paginas` o `lab`) y prueba `accesibilidad.test.ts`. En las 9 páginas axe no da avisos, salvo cabeceras de tabla con sólo una fórmula, que son falsos positivos. En pausa no se mueve ninguna gráfica de los laboratorios, y las 15 que se manejan con flechas responden. Con «movimiento reducido» todo arranca parado. La portada tiene un adorno animado sin botón de pausa. No se ha probado con un lector de pantalla real. Sigue el 13b.
- 2026-12-30 (13:45): punto 13b (commit «Accesibilidad del laboratorio…»). axe-core en las 67 vistas del laboratorio: sin avisos, salvo los títulos recortados del mapa de la ruta, que llevan el nombre completo en la etiqueta. Cada gráfica se resume sola a partir de sus datos (`src/viz/descripcion.ts`): series, número de puntos y rangos, sin interpretarlas. El foco pasa al contenido al cambiar de vista, las pestañas de nivel se mueven con las flechas y los encabezados no saltan niveles. axe sólo revisa la vista inicial de cada laboratorio, no lo que aparece al cambiar de nivel. En la bitácora del 13a: el commit de ese punto (2d53002) se publicó sin pasar el typecheck, por tres errores de tipos en la prueba nueva; corregido en a61b47d. Sigue el 13c.
- 2026-12-30 (13:46): punto 13c. El MathML ya lo genera KaTeX en las páginas y en el laboratorio; la prueba está en `accesibilidad.test.ts` y entró con el commit del 13b. Decidido no usar `intent`. Sigue el 14a.
- 2026-12-30 (13:50): puntos 14a y 14b (commit «Atlas exportado a leanblueprint…»). El registro de la CI (ejecución 52780966576) muestra las 79 declaraciones compiladas; una está obsoleta en Mathlib y queda anotada en `PROPUESTA_ATLAS.md`. `npm run blueprint` escribe `formal/blueprint/src/content.tex` (50 capítulos); compilado con leanblueprint 0.0.20, y todas sus fórmulas pasan por MathJax 3 sin errores. Sólo los 31 resultados con estado `mathlib` llevan marca. No se publica la web ni hay PDF. **Al cambiar el currículo hay que repetir `npm run blueprint`** (lo exige `blueprint.test.ts`). Sigue el 15.
- 2026-12-30 (13:52): punto 15a (commit «Gibbs y aliasing se oyen…»). Comprobado con el espectro del sonido generado, no de oído: con 7 Hz muestreada a 10 Hz salen 700 y 300 Hz, y la suma parcial lleva sólo los armónicos hasta N. Sigue el 15b.
- 2026-12-30 (13:55): punto 15b (commit «Python en el laboratorio…»). Vista nueva `#/python` con tres programas de partida; Pyodide 314.0.8 corre en un worker que se puede detener y sólo se descarga al pulsar «Ejecutar». `python.test.ts` ejecuta los programas con esa versión, y se revisó en Chromium sirviendo el paquete de npm: error del programa, bucle infinito, salida larga y sin conexión. **Sin comprobar:** la descarga real desde jsDelivr y la de NumPy, que aquí bloquea la red. Los programas no se guardan. Al cambiar de versión hay que cambiar a la vez `src/python/config.ts` y `package.json` (lo exige la prueba). Sigue el 16.
- 2026-12-30 (13:57): punto 16a (commit «De Poisson a theta y zeta…»). Demostradas Poisson (en Schwartz), la identidad de Jacobi y la ecuación funcional; comprobadas además con mpmath a 28 cifras en 7 puntos. El README decía 34 laboratorios y eran 39: corregido a 40, con prueba que los cuenta. Sigue el 16b.
- 2026-12-30 (13:58): punto 16b (commit «DCT por bloques de 8×8…»). El laboratorio de compresión compara la FFT global con la DCT ortonormal por bloques, con el mismo número de coeficientes; la DCT gana desde un 2 % en la imagen de texto y un 5 % en la suave. Demostrado que la DCT es una DFT de la extensión par. El texto advierte de que JPEG cuantiza y no elige los mayores. Sigue el 16c.
- 2026-12-30 (13:51): punto 18, desde una sesión paralela. Al revisarla apareció un fallo general: Plotly 4 ignora `title: 'texto'` y casi ninguna gráfica del laboratorio mostraba los títulos de los ejes. `conTitulos` (`viz/Plot.tsx`) los convierte, y la leyenda pasa arriba. Revisadas las 51 unidades y 8 laboratorios a 1280 y 390 px: 214 gráficas, sin solapes. Hay notas de Obsidian por copiar.
- 2026-12-30 (14:02): punto 16c (commit «Resonancia magnética nuclear…»). Comprobadas numéricamente la anchura $1/\pi T_2$ y el criterio de separación con $1/\sqrt3$. La física del texto (precesión, $T_2^*$, imagen por gradientes) es conocimiento general **sin verificar** contra una fuente: falta una referencia. Revisadas en Chromium las 9 páginas, en claro y oscuro, a 1280 y 390 px, y con axe-core. Sigue el 16d.
- 2026-12-30 (14:04): punto 16d (commit «Cuatro transformadas…»). Tabla de $\mathbb R$, circunferencia, $\mathbb Z$ y $\mathbb Z/N$ en `fourier.html#grupos`, con demostración completa en el caso finito. Con esto queda hecho el 16; el 11 se marca hecho porque sus tres subpuntos lo están. Integrada la unidad de la transformada Z de la otra sesión. Para el 19: buscar una fuente para la física de la RMN, probar en línea la descarga de Pyodide y de NumPy, y pasar `accesibilidad.py lab` completo tras la unidad nueva. Sigue el 17a.
- 2026-12-30 (14:15): 63 notas copiadas a la bóveda y confirmadas (4 nuevas de la transformada Z, 59 actualizadas, casi todas por la columna «Resultado citado»), sin rechazos. El lienzo «Mapa de dependencias» de la bóveda no incluye la unidad nueva: los lienzos existentes no se reemplazan, y para regenerarlo el autor tiene que borrarlo antes. Al confirmar queda registrado como copiado, así que «cambios» ya no lo listará; si lo borra, hay que copiarlo a mano. No quedan puntos [PDF].
- 2026-12-30 (14:17): punto 17, desde una sesión paralela. `tools/sinconexion.py` lo prueba con un servidor que se apaga: 9 páginas y 7 vistas del laboratorio se abren sin red. **Sin comprobar:** la copia de Pyodide (desde aquí no se llega a jsDelivr) y Safari o Firefox. No tendrá efecto en el sitio publicado hasta el merge a `main`.
- 2026-12-30 (14:32): puntos 19a–19e, desde una sesión paralela. Las correcciones más importantes: Bromwich por residuos pide $F$ estrictamente propia; el muestreo pide $f\in L^2$; «una función continua» no garantiza coeficientes más pequeños que $1/n$, hace falta derivable a trozos. Las páginas componen primero la primera pantalla (`componer` en `common.js`): sin saltos y con las anclas en su sitio. Sigue el 19f.
- 2026-12-30 (14:50): puntos 19f–19h. Salto del laboratorio: de 0,14 a 0,014 como máximo en las vistas medidas. Segunda lectura de enunciados (14 correcciones) y de ejemplos y ejercicios (6). Las dos graves: en `ri-e1` se marcaba como falsa una opción equivalente a la correcta, y $A_{10}$ de Gaver era $1{,}3\cdot10^9$, no $3\cdot10^{10}$. Hay ejercicios con el mismo id en unidades distintas (`lp-`, `nu-`): no se mezclan, porque el progreso se guarda por unidad, y renombrarlos borraría avances. Informe en `INFORME_CIERRE.md`. La lista está terminada: una sesión nueva sólo debe corregir fallos comprobados o copiar notas pendientes, no inventar puntos.
- 2026-12-30 (18:10): punto 19i y Python en línea. El hueco principal: «si $h\notin L^1$ no es BIBO» usaba una entrada distinta para cada $T$; ahora se construye una sola, por bloques con signo elegido (`le-bibo`, `lt-bibo`). También: Duhamel con hipótesis y prueba, $P_y*h$ armónica para $h$ sólo acotada, condiciones en los extremos para d’Alembert en $[0,l]$ y casos $M=0$, $K=0$ y $\operatorname{Re}\lambda=0$. En el sitio publicado, Pyodide se descarga y el programa de la DFT termina bien (diferencia $2{,}6\cdot10^{-12}$). Firefox no se puede instalar aquí: la red no permite descargarlo. Sigue el 19j.
- 2026-12-30 (18:25): punto 19j. 11 huecos en los bloques I a V y VII: el recíproco de la caracterización de $Pf$ por ortogonalidad, la parte de densidad de Banach–Steinhaus (paso nuevo), el ínfimo en valores extremos, $r=\infty$ en la inclusión de $L^r$ en $L^p$, el caso finito del teorema espectral, $\varphi=0$ en Hahn–Banach, igualdad en Young, $X\neq\varnothing$, $\rho=1$ y dos precisiones menores. **Lista terminada.** Una sesión nueva sólo debe corregir fallos comprobados o copiar notas pendientes; si no hay nada, que termine sin commit.
