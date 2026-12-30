# Arquitectura del laboratorio

## Dos partes, un despliegue

| Parte | Carpeta | Tecnología | Para qué |
|---|---|---|---|
| Sitio explicativo | raíz (`*.html`, `assets/`) | HTML estático, canvas propio, KaTeX en `assets/katex` | Leer: teoría, animaciones, ejercicios, bibliografía |
| Laboratorio | fuente en `lab-src/`, compilado en `lab/` | Vite + React + TypeScript | Experimentar: funciones arbitrarias, error medido, verificación, cuaderno |

Las dos partes se publican juntas en GitHub Pages desde `main`. No hay servidor: todo el cálculo ocurre en el navegador. `lab/` se versiona ya compilado, así que Pages no necesita ningún paso de compilación.

**Decisión: no migrar el sitio.** El sitio estático funciona, carga rápido y no tiene dependencias de compilación. Las páginas son explicativas: su contenido no gana nada con React. El laboratorio, en cambio, necesita estado complejo, workers, persistencia y pruebas, y para eso sí se justificó un stack moderno. Por eso es una aplicación aparte, que comparte con el sitio la identidad visual (tokens de color, tipografías, logo) y se enlaza desde la navegación.

## Capas

```
lab-src/src/
├── core/        números complejos, funciones especiales, compilador de expresiones
├── numeric/     cuadratura, FFT, EDO, raíces, polinomios, normas y órdenes de convergencia
├── transforms/  serie y transformada de Fourier, Laplace e inversión numérica,
│                análisis espectral, convolución, incertidumbre y EDP
├── symbolic/    motor simbólico (sólo en el worker)
├── worker/      trabajos (jobs.ts), worker y cliente con tiempo límite
├── validation/  batería de pruebas compartida por Vitest y por la página Pruebas
├── storage/     cuaderno en IndexedDB, exportación JSON/CSV
├── viz/         envoltura de Plotly
├── ui/          componentes comunes (entrada matemática, métricas, niveles, acciones)
├── content/     referencias bibliográficas verificadas (laboratorios)
├── curriculum/  sistema pedagógico: mapa de dependencias, libros, unidades, correctores, experimentos
├── learn/       componentes de estudio (teoremas guiados, ejercicios, experimentos, referencias)
└── labs/        las páginas (sólo componen; no contienen algoritmos)
```

Regla: **ninguna página contiene matemática**. Todos los algoritmos están en `core`, `numeric` y `transforms`. No dependen de React ni del DOM, así que se prueban en Node con Vitest. Las páginas llaman a `compute(job, args)`, que ejecuta el trabajo en un Web Worker. Si un cálculo supera el tiempo límite, el worker se termina y se crea otro. Es la única manera de cancelar JavaScript en curso.

## Dependencias adoptadas

| Biblioteca | Versión | Licencia | Por qué | Alternativa descartada |
|---|---|---|---|---|
| React + React DOM | 19.3 | MIT | Estado de formularios con muchos parámetros, carga diferida por ruta | Seguir con DOM manual: inmanejable con 4 laboratorios × 3 niveles |
| Vite | 8.4 | MIT | Compilación, workers como módulos ES, salida estática con rutas relativas (`base: './'`) para Pages | — |
| TypeScript | 7.0 | Apache-2.0 | Tipos en el motor numérico (complejos como `[re, im]`, resultados con error) | — |
| math.js | 15.3 | Apache-2.0 | Analizador de expresiones con AST. El AST se **compila a funciones JS propias** (reales y complejas), así que la evaluación es rápida y con semántica controlada (`sinc`, `u`, `rect`, rechazo explícito de `delta`) | Escribir un analizador propio: más riesgo que beneficio |
| Nerdamer | 2.1 | Apache-2.0 | `laplace` e `ilt` simbólicos; numerador y denominador | Algebrite: no tiene transformada de Laplace. Sólo se usa dentro del worker, y su resultado **siempre se contrasta numéricamente** (en 3 puntos complejos para N/D) porque falla en casos comunes |
| Plotly.js (dist-min) | 4.3 | MIT | Gráficas científicas con zoom, lectura de valores, escala log, superficies 3D en WebGL y exportación PNG en un solo paquete | D3 (habría que construir cada eje y cada interacción) y Three.js (sólo 3D, sin ejes científicos). Plotly se carga de forma diferida |
| KaTeX | 0.19.1 (la misma en las páginas) | MIT | Ya lo usaba el sitio; renderizado síncrono y rápido | MathJax: más pesado |
| idb | 8.0 | ISC | Envoltura mínima (≈1 kB) de IndexedDB con promesas | localStorage: límite de ~5 MB y sin binarios (las corridas guardan PNG) |
| Vitest | 5.1 | MIT | Pruebas con la misma configuración de Vite | — |

## Dependencias evaluadas y no adoptadas

| Propuesta | Decisión | Razón |
|---|---|---|
| Tailwind | No | El sitio ya tiene un sistema de tokens CSS. Duplicarlo en clases utilitarias rompería la identidad compartida |
| fft.js | No | La FFT propia (radix-2 + Bluestein para cualquier N) está probada contra la DFT con error < 1e-12 y se usa también para enseñar. Su tiempo se mide en Verificación → FFT |
| Algebrite | No | Redundante con Nerdamer y sin transformada de Laplace |
| MathLive | Aplazado | La entrada de texto con vista previa KaTeX en vivo es suficiente por ahora. MathLive añade ~800 kB y complica la escritura en el móvil |
| Three.js | No | Plotly cubre las superficies 3D que el laboratorio necesita. El sitio mantiene su motor canvas propio |
| D3 | No | Ver Plotly |
| WASM / Rust | No, por ahora | Ningún cálculo actual lo justifica: con los valores por defecto todos terminan en el worker sin bloquear la interfaz. La regla es reconsiderarlo sólo con una medición que lo exija |
| WebGPU | No | Ídem; además su disponibilidad en el móvil es irregular |
| OpenCV.js | No | No hay laboratorio de imágenes todavía. Si se agrega Fourier 2D de imágenes, la FFT 2D separable propia basta |
| Web Audio, MediaRecorder | Adoptadas (fase IV) | APIs nativas del navegador, no dependencias: decodifican archivos de audio, graban del micrófono y reproducen. Todo en memoria; nada sale del dispositivo |

## Tamaño

El paquete principal pesa ≈340 kB gzip (React + math.js + KaTeX). Plotly (≈1.4 MB gzip) y el worker (≈1.3 MB sin comprimir, por Nerdamer) se cargan sólo cuando hacen falta.

## Reproducibilidad

- Todo el estado de cada laboratorio vive en el hash de la URL (`#/constructor?s=…`). Copiar el enlace reproduce el experimento exacto.
- "Guardar en el cuaderno" almacena parámetros, método, métricas, una imagen PNG y los datos en CSV, además del enlace.
- El cuaderno se exporta e importa como JSON con versión de formato.

## Compilar

```bash
cd lab-src
npm install
npm test          # 117 pruebas (Vitest)
npm run typecheck
npm run build     # escribe ../lab
```

## Sistema pedagógico

El contenido matemático de las unidades es **dato tipado** (`curriculum/types.ts`), no texto suelto en componentes. Así, una prueba automática puede comprobar:

- que el mapa no tiene ciclos;
- que cada teorema cita resultados que existen;
- que cada demostración tiene una justificación en cada paso;
- que cada referencia «verificada en el texto» tiene página;
- que cada ejercicio tiene un corrector válido y acepta su propia respuesta.

No se añadió ninguna dependencia nueva.

El progreso se guarda en una base IndexedDB aparte (`aprendizaje-fourier-laplace`), y el dominio se calcula a partir de los intentos (`curriculum/check.ts`).

## Marcas de convención de Fourier

Todo bloque con una transformada (`\hat`, `\widehat`, `\Fou`) lleva `data-conv`, y `assets/common.js` le añade la etiqueta:

- `angular`: $\int f e^{-i\omega t}dt$, la del sitio. `ordinaria`: $\int f e^{-2\pi i\xi t}dt$. `dft`: suma con $1/N$ en la inversa.
- `ambas`: la fórmula vale igual en las dos convenciones; queda inventariada, sin etiqueta.

Los coeficientes de las series no se marcan, porque llevan su normalización escrita. `lab-src/tests/convenciones.test.ts` falla si aparece una transformada sin marca.

En el laboratorio la marca es el campo `convention` de `Definition` y `Theorem` (rótulos en `curriculum/convention.ts`, iguales a los de las páginas). Se refiere al enunciado; si en él no hay transformadas, a su demostración. La misma prueba exige el campo donde aparece una transformada y comprueba que no contradiga el núcleo escrito. Las unidades de series (`SERIES_UNITS`) quedan fuera. Las notas de Obsidian toman la convención de este campo.

## Macros de KaTeX

Las macros están en `assets/common.js` (páginas), `lab-src/src/ui/macros.ts` (laboratorio) y `tools/obsidian/generar.py` (notas); `tests/tipografia.test.ts` exige que sean iguales y que las páginas carguen la versión de KaTeX instalada en `lab-src`. En el código de las fórmulas se escribe `\sin`, que se compone «sen»; en el texto corrido se escribe «sen». Las expresiones que teclea el usuario aceptan `sin` y `sen`.

**Decimales.** En el código y en las fórmulas fuente se escriben con punto. En las páginas, `renderMath` los compone con coma (`{,}`) y los números que se muestran fuera de una fórmula pasan por `coma()`. `python3 lab-src/tools/navegador_paginas.py` avisa de los que se escapen, también en los rótulos de las gráficas.
En el laboratorio, `Tex` y `Md` ponen la coma dentro de las fórmulas; en el texto, no, porque «teorema 9.2» no es un decimal: ahí el número calculado pasa por `coma()` (`src/core/formato.ts`). Plotly lo hace con `separators`. `python3 lab-src/tools/navegador_lab.py` recorre los 17 laboratorios y las 50 unidades del build y avisa de los que se escapen.

**Impresión del laboratorio.** `src/ui/impresion.ts` recompone la página en `beforeprint` (tema claro, ancho de una hoja, ejemplos y demostraciones abiertos) y la restaura en `afterprint`; los estilos están al final de `lab.css`.

**Fuentes.** `npm run fuentes` (en `lab-src`) copia a `assets/fonts` las de lectura, sin modificar y con su licencia, y escribe `assets/fuentes.css`. El laboratorio enlaza esa misma hoja (`../assets/fuentes.css`), así que con `npm run dev` se ven las de respaldo.

**KaTeX en las páginas.** `npm run katex` lo copia a `assets/katex` desde el paquete del laboratorio, con su licencia. Hay que repetirlo al subir de versión: lo exige `tipografia.test.ts`.

**Sin conexión.** `sw.js` (en la raíz) sirve siempre lo publicado y recurre a la copia sólo si la red falla o tarda más de 5 s; así no hay versiones viejas ni aviso de actualización. Las páginas se guardan solas. El laboratorio (unos 10 MB), con el botón de la portada; la lista de sus archivos es `lab/archivos.json`, que escribe el build. Una página o un recurso nuevo de la raíz hay que añadirlo a `NUCLEO`: lo exige `sinconexion.test.ts`. La prueba completa, con el servidor apagado, es `python3 tools/sinconexion.py`.
