# Propuesta: el atlas verificable de Fourier y Laplace

La meta es que cada teorema del sitio tenga cuatro capas conectadas:

1. la **prueba informal estructurada**, que ya existe;
2. su **estado de verificación formal** en Lean 4 / Mathlib, enlazado y comprobado en CI, o una marca honesta de «no existe todavía»;
3. un **experimento** que muestra qué dice el teorema y qué no;
4. un **motor de práctica y un tutor** que usan el grafo de dependencias para saber qué falta y no regalan respuestas.

Esta es la versión de trabajo de la propuesta que salió de la investigación del 30 de diciembre de 2026. Registra qué se ha construido y qué queda.

## Ejes y estado

| eje | contenido | estado |
|---|---|---|
| B · motor de aprendizaje | página «Hoy»: FSRS, intercalado, prioridad por el grafo | **hecho** (ver abajo) |
| C · tutor socrático | nivel 0: escalera de pistas determinista; nivel 1: LLM con la clave del usuario; nivel 2: modelo local en escritorio | **nivel 0 hecho**; niveles 1 y 2 pendientes |
| A · capa formal | estado Mathlib por teorema, CI con `#check`, botón «Ábrelo en Lean», mapa de huecos, exportación a leanblueprint | **hecho** |
| E · accesibilidad | MathML junto al HTML de KaTeX, teclado, descripción de las gráficas, revisión con axe-core | **hecho**; sin `intent` (ver `ESTADO.md`) y sin probar con un lector de pantalla real |
| G · apertura | PWA sin conexión; licencias, DOI en Zenodo y artículo en JOSE (requieren decisión y cuentas del autor) | pendiente |
| D · cálculo y sonido | Pyodide en el laboratorio; sonificación de Gibbs y del aliasing; WebGPU | **hecho** salvo WebGPU, que hoy no hace falta: ningún laboratorio lo necesita por velocidad |
| F · conexiones | Poisson → ecuación funcional de $\theta$ y $\zeta$; Laplace como Fourier «girado»; JPEG y DCT; RMN; Carleson formalizado; análisis armónico en $\mathbb Z/N$, $\mathbb T$ y $\mathbb R$ | **hecho**: `fourier.html#theta` y `#grupos`, `aplicaciones.html#compresion` y `#rmn`; el estado de Carleson está en la capa formal |

## Eje B · página «Hoy» (hecho)

**Tarjetas generadas del currículo.** Hay tres tipos:

- **Hipótesis:** el resultado con todas sus hipótesis, autocalificado.
- **Justificación de un paso de prueba:** tres opciones; los distractores son justificaciones de otros pasos de la misma prueba.
- **Contraejemplo:** qué hipótesis viola.

El orden de las opciones es determinista.

**Programación.** FSRS, con la biblioteca `ts-fsrs` 5.4 y una retención objetivo de 0,9. El límite de tarjetas nuevas es *por día*: cuentan las tarjetas cuyo primer repaso fue hoy. Un primer diseño contaba sólo las pendientes, de modo que cada tarjeta respondida liberaba un cupo; lo detectó la prueba en el navegador y tiene un test.

**El grafo de dependencias.** Un resultado es *débil* si lo fallaste en los últimos 7 días o si su probabilidad de recuerdo FSRS es menor que 0,7. Si es débil:

- no se presentan resultados nuevos que dependan de él;
- sus tarjetas se adelantan, salvo las repasadas hace menos de una hora.

Además, un resultado nuevo sólo entra cuando sus dependencias de las unidades activas ya se introdujeron. Es la heurística $P(\text{dominio}(T))\le\min_{L\in\operatorname{pre}(T)}P(\text{dominio}(L))$, sin modelos estadísticos que necesiten datos de muchos usuarios.

**Práctica intercalada.** Tres problemas de plantillas de bloques distintos, sin dos seguidos del mismo bloque, con la misma semilla durante todo el día.

**Datos.** Todo vive en el navegador. El estado viaja en la exportación de «Estudio»; al importar, por tarjeta gana la que tiene más repasos.

Pruebas: `lab-src/tests/hoy.test.ts` y el flujo completo en Chromium (activar unidades, responder, recargar, problema intercalado).

## Eje C, nivel 0 · escalera de pistas en el modo guiado (hecho)

Cada paso de cada prueba (1120 pasos en las pruebas principales) ofrece pistas que no inventan texto matemático: todo sale de los datos de la prueba.

1. **Qué herramienta.** Cuántos resultados previos usa el paso y de qué tipo, más la pista conceptual escrita a mano cuando existe (96 pasos).
2. **Elegir entre tres.** Uno es un resultado que el paso usa; los otros dos salen primero de lo que usan los demás pasos de la misma prueba, después de la unidad y después de las unidades previas. Disponible en los 643 pasos que citan resultados. La pregunta es qué usa *esta* prueba: un distractor podría servir en otra prueba, y la interfaz lo dice.
3. **Revisar hipótesis.** Las hipótesis de cada resultado usado (o el enunciado, si es una definición) y la pista técnica, con la instrucción de comprobar cuál falta.
4. **Ver el paso.**

Cada paso revelado registra en el navegador cuántas pistas se pidieron (`tutor.pistas`). Al terminar, la pasada se resume diciendo explícitamente que la métrica que cuenta es repetir con menos pistas otro día. La estrategia del modo incluye la autoexplicación (Hodds et al., 2014).

Pruebas: `lab-src/tests/tutor.test.ts`, que en todos los pasos comprueba que la opción correcta está en `uses` y los distractores no; además, el flujo en Chromium.

Límite: la pista 1 sólo cuenta y clasifica los resultados usados; no reconoce el *tipo de movimiento* (acotar, pasar al límite, cambiar de variable). Eso necesitaría etiquetar los pasos a mano.

## Eje A · capa formal (hecho)

- `lab-src/src/curriculum/formal.ts` revisa 68 resultados centrales:
  - 31 están en Mathlib;
  - 28 están en Mathlib en otra versión, y cada una dice en qué difiere;
  - 1 está formalizado fuera de Mathlib: Carleson, en `fpvandoorn/carleson`, sólo en el caso continuo;
  - 8 no están formalizados (residuos, Rouché, Heisenberg, Shannon, Fejér, teorema espectral compacto, Laplace, Bromwich).
- Los nombres se comprobaron en el código fuente de Mathlib, commit `0d82bbd` (30 de diciembre de 2026), con `tools/verificar_mathlib.py`. El script genera `formal/mathlib-decls.json` y `formal/Atlas.lean`.
- `.github/workflows/formal.yml` compila `Atlas.lean` contra Mathlib con `lake exe cache get`. Ejecutada con éxito el 30-12-2026: las 79 declaraciones compilan contra Mathlib `0d82bbd`. Lean avisa de que `Differentiable.apply_eq_apply_of_bounded` está obsoleta (propone `Differentiable.isConst_of_isBounded`): se cambiará al subir de commit.
- `formal/blueprint` es la exportación al formato de leanblueprint (`npm run blueprint`), compilada con leanblueprint 0.0.20.
- Cada teorema enlazado muestra un recuadro «Capa formal» con un botón «Ábrelo en Lean» (live.lean-lang.org, `#code=`). La página `#/formal` es el mapa de huecos.

Advertencias que el sitio muestra:

- Enlazar no verifica la prueba del laboratorio.
- Mathlib usa convenciones que cambian el sentido de algunos enunciados: la integral de una función no integrable vale $0$ y `deriv` vale $0$ donde no hay derivada.

## Evidencia (grado y límites)

- **Práctica de recuperación.** Metaanálisis de 118 estudios: $g\approx0{,}61$ (Adesope, Trevisan y Sundararajan, 2017, *Review of Educational Research*). Evidencia alta.
- **Práctica intercalada.** Ensayo aleatorizado preregistrado en 54 clases de 7.º grado: $d=0{,}83$ en una prueba al mes (Rohrer et al., 2020, *Journal of Educational Psychology*). Evidencia alta en escolar; aplicarla a la universidad es una extrapolación.
- **Autoexplicación de demostraciones.** $d=0{,}95$ (Hodds, Alcock e Inglis, 2014, *JRME*). Es específica de demostraciones.
- **Fracaso productivo.** $g=0{,}36$ en 53 estudios (Sinha y Kapur, 2021, *RER*). Evidencia media-alta; necesita consolidación posterior.
- **Comprensión de pruebas.** Marco de siete tipos de ítem (Mejía-Ramos et al., 2012, *Educational Studies in Mathematics*).
- **Tutoría con IA:**
  - Kestin et al. (2025, *Scientific Reports*): un tutor con soluciones expertas y diseñado para no dar respuestas duplicó la ganancia mediana en física introductoria.
  - Bastani et al. (2025, *PNAS*): sin barandas, el rendimiento empeoró un 17 % al retirar la ayuda.
  - Li et al. (2026, preprint en arXiv): con IA diseñada por los profesores, $+0{,}32$ DE en 19 universidades.

  Ninguno de los tres estudia directamente el aprendizaje de pruebas de análisis.

## Riesgos que la propuesta reconoce

- **Falsa equivalencia formal:** enlazar una declaración de Mathlib con hipótesis o convenciones distintas. Por eso el estado `mathlib-parcial` y la columna `diferencias` son obligatorios.
- **Renombres en Mathlib:** por eso la verificación va en CI.
- **Sobrecarga de repasos:** por eso hay un límite diario.
- **Dependencia del tutor:** el tutor nunca está disponible en el modo examen, y la métrica que importa es el desempeño sin ayuda.

## Decisiones que corresponden al autor

- La licencia del contenido (CC BY o CC BY-SA) y la del código (MIT).
- El DOI en Zenodo, que necesita su cuenta.
- El piloto con un profesor de EAFIT, que JOSE exige como experiencia de uso real.
- Si el tutor de nivel 1 usará la clave del propio estudiante o un servicio con costo.

## Fuentes principales

- Becker, van Doorn et al., *Formalizing Carleson's Theorem in Lean*: https://arxiv.org/html/2609.31334v1
- leanblueprint: https://github.com/PatrickMassot/leanblueprint
- Documentación de Mathlib (Fourier): https://leanprover-community.github.io/mathlib4_docs/Mathlib/Analysis/Fourier/AddCircle.html
- ts-fsrs: https://github.com/open-spaced-repetition/ts-fsrs
- Hodds, Alcock e Inglis (2014): https://eric.ed.gov/?id=EJ1028348
- Mejía-Ramos et al. (2012): https://sites.math.rutgers.edu/~jpmejia/files/Mejia_TUES_method.pdf
- Bastani et al. (2025): https://www.pnas.org/doi/pdf/10.1073/pnas.2422633122
- Li et al. (2026): https://arxiv.org/pdf/2611.19099
- lean4web: https://github.com/leanprover-community/lean4web/blob/main/README.md?plain=1
- JOSE, guía de envío: https://openjournals.readthedocs.io/en/jose/submitting.html
