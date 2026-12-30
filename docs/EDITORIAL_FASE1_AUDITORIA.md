# Fourier y Laplace · Fase 1: auditoría (sin cambios en el repo)

Fecha: 30 de diciembre de 2026. Esta auditoría no escribió nada en el repositorio ni en la bóveda.

## Alcance

- **Revisado:** el repositorio en el commit `2cbbee1`; los PDF de la copia de tu biblioteca que subiste antes (`Libros/`): portadas y créditos leídos con texto u OCR; y 802 referencias extraídas del currículo.
- **No revisado: la bóveda de Obsidian.** Tu computador no estaba conectado al puente, así que la parte D queda pendiente. Tampoco pude ver `~/Desktop/Libros (2)`.

Gravedad:

- **Alta:** dato falso o más preciso de lo que permite la fuente.
- **Media:** inconsistencia visible para el lector.
- **Baja:** forma o estilo.

## A. Bibliografía

### A1. Datos editoriales comprobados en los PDF

| Obra | Lo que dice la fuente | books.ts | bibliografia.html / README |
|---|---|---|---|
| Marsden–Hoffman | 2.ª ed., © 1998 Addison-Wesley Iberoamericana, ISBN 0-201-65369-9. El original inglés es de 1993 (Freeman). | 1998 ✓ | **1997 ✗**, copiado del nombre del archivo; la editorial correcta es «Addison-Wesley Iberoamericana», no «Longman». |
| Schiff | Portada: «Springer». No hay página de créditos en el PDF. | sin año ✓ | **1999 y «Undergraduate Texts in Mathematics», sin verificar** |
| Osgood | Portada sin fecha; metadatos del PDF del 17 de agosto de 2007; archivo `book-fall-07`. | sin año ✓ | «versión de 2007»: es una inferencia; hay que decir que es inferida |
| Boyce–DiPrima | «4a Edición», «Edición impresa LIMUSA-WILLEY» (escaneo de la UNAM); sin año visible. | **sin edición ni editorial ✗** | Limusa Wiley, **sin edición ✗** |
| Kreyszig | 3.ª ed., vol. 1, México: Limusa Wiley, 2003, ISBN 968-18-5310-5. | **sin edición, editorial ni año ✗** | «Limusa», **sin edición ni año ✗** |
| Oppenheim–Willsky | 2.ª ed., © 1997 Prentice Hall, ISBN 0-13-814757-4. | **sin año** | 1997 ✓ |
| Ogata | 5.ª ed., Pearson Educación, Madrid, 2010, ISBN 978-84-832-2651-3. | **sin año** | 2010 ✓ |
| Lay–Lay–McDonald | 5.ª ed., Pearson Educación, México, 2016, ISBN 978-607-32-3745-1. | **sin año** | sin año |
| Apostol, *Análisis* | 2.ª ed., © Reverté 1976; reimpresión de abril de 2006. | sin año | «2006»: es el año de la reimpresión, no el de la edición (APA: 1976/2006) |
| Apostol, *Calculus* I | 2.ª ed.; original © Blaisdell 1967; © Reverté 1984 y 1999. | 2.ª ed. ✓ | sin edición |
| Körner | © CUP 1988; la impresión de la copia es la 8.ª, de 2004; ISBN 978-0-521-38991-4 (rústica). El PDF sólo tiene 61 páginas. | ✓ | ✓ |
| Stein–Shakarchi | © 2003 Princeton UP, ISBN 978-0-691-11384-5. | ✓ | ✓ |
| Brown–Churchill | 5.ª ed., © 1992, 2.ª ed. en español, McGraw-Hill. | ✓ | ✓ |
| Strauss | 2.ª ed., © 2008 Wiley. | ✓ | ✓ |
| Brigham | © 1988 Prentice-Hall, ISBN 0-13-307505-2. | ✓ | ✓ |

Los 11 PDF que pediste localizar están en la copia subida. Falta la ruta exacta en tu Escritorio para los enlaces de Obsidian.

### A2. Problemas

| # | Archivo:línea | Problema | Gravedad | Arreglo propuesto |
|---|---|---|---|---|
| 1 | `bibliografia.html:109`, `README.md:348` | Apostol, *Teoría analítica de los números*: la ficha misma dice «el archivo no se pudo abrir… las referencias siguen la edición estándar». Son capítulos citados de memoria. | Alta | Pasarla a «externa no comprobada» y quitar los capítulos, o verificar contra el PDF si está en `Libros (2)`. |
| 2 | `bibliografia.html:104` | Apostol, *Calculus* vol. II: dice «no se pudo abrir», pero se describe. | Media | Igual que el n.º 1. |
| 3 | `bibliografia.html:89` | Marsden: 1997 y «Longman». | Alta | 1998, Addison-Wesley Iberoamericana. |
| 4 | `bibliografia.html:35`, `README.md:334` | Schiff: 1999 y la serie UTM sin fuente. | Alta | «sin verificar» hasta ver los créditos. |
| 5 | `fourier.html:39` | «Kreyszig usa $\omega$»: la Fourier de Kreyszig está en el vol. 2, que no tienes (lo dice la propia `bibliografia.html:70`). | Alta | Quitar a Kreyszig de la frase. |
| 6 | `books.ts` (boyce) frente a las referencias | `accessNote` lista las páginas leídas por OCR (111–116, 309–317, 344–348, 383–388, 413–414, 486–496), pero hay referencias `verified: 'texto'` en 388–428, 473–507, 652–663 y 658–659. O la nota está desactualizada (hay OCR de 652–657 en el entorno) o las citas son más precisas que el acceso. | Alta | Reconciliar página por página; lo que no se leyó baja a `indice`. |
| 7 | `densidad/den-arzela` (Marsden) | `verified: 'texto'` con páginas 272–273 y 299–301 en un libro cuyo acceso es `ocr` y cuya nota dice «enunciados internos no verificados». | Alta | Comprobar esas páginas por OCR o bajar a `indice`. |
| 8 | `README.md:8, 75, 241` | «29 libros»; `bibliografia.html` tiene 24 fichas y `books.ts` 17 obras. | Media | Un solo catálogo; los números se generan desde él. |
| 9 | `books.ts` | Faltan año y editorial en 6 obras que sí los tienen en los créditos (tabla A1). | Media | Completar. |
| 10 | `books.ts:EXTERNAL` | 26 fuentes externas sin DOI y sin separar «consultada» de «no comprobada». Mallat va sin año ni edición. | Media | Campo `estado`; DOI sólo los verificados. |
| 11 | `bibliografia.html:139`, `fourier.html:223` | Libros de C++ con ediciones (5.ª y 3.ª) que no aparecen en la copia subida. | Media | Verificar en `Libros (2)` o marcar «sin verificar». |
| 12 | catálogo | `kreyszig_ing` está en `books.ts`, pero 0 referencias lo citan. | Baja | Mantenerlo como obra general, no de referencia. |
| 13 | catálogo | No se distinguen las obras de referencia (citadas por resultado), los libros generales (física, Stewart, programación) y tus notas de clase. | Media | Campo `tipo: referencia | general | notas`. |
| 14 | citas | Las referencias no muestran el resultado citado en un campo propio: va mezclado en `where`, como en «cap. 6, §6.6, teorema 6.6.1». | Media | Separar `seccion` y `resultado`; ya existen `page`, `verified` y `support`. |

Distribución actual de las 802 referencias (libro, verificación):

- Apostol, *Análisis*: 271 en texto y 30 en índice.
- Stein: 62 / 9.
- Churchill: 51 / 7.
- Strauss: 51 / 6.
- Schiff: 27 / 4.
- Osgood: 21 / 13.
- Marsden: 1 / 40.
- Spivak: 13 por encabezados.
- Externas: 103.

## B. Convenciones de Fourier

| Dónde | Convención | Nota |
|---|---|---|
| `fourier.html` (definición, l. 28) | $\hat f(\omega)=\int f(t)e^{-i\omega t}dt$, inversa con $\frac1{2\pi}$ | Ya tiene una tabla de convenciones (l. 35–39). |
| `fourier.html` (l. 176–179) | DFT con $e^{-2\pi ikn/N}$ | Coherente con la ordinaria. |
| Laboratorio, unidad `transformada_l1` y Plancherel | $\int f(x)e^{-2\pi ix\xi}dx$ | `pl-convenciones` ya demuestra la conversión entre las dos convenciones. |
| Mathlib (capa formal) | $e^{-2\pi i\langle x,\xi\rangle}$ | Igual que el laboratorio. |
| Stein–Shakarchi | $e^{-2\pi ix\xi}$ | Comprobado en el texto. |
| Osgood | $e^{-2\pi ist}$ | Comprobado en el texto. |
| Strauss §12.3 | $F(k)=\int f(x)e^{-ikx}dx$ | Comprobado; falta ver dónde pone el $\frac1{2\pi}$. |
| Oppenheim | $\omega$ y $j$ | Lo dice `fourier.html`; en esta fase no lo comprobé en el texto. |
| Brigham | frecuencia ordinaria | Lo dice `fourier.html`; mi búsqueda no lo encontró (el formato del texto es irregular). |
| Apostol §11.17, Körner, Marsden §10.8 | sin inventariar | |
| `series.html`, `laplace.html`, `transformada-z.html`, `aplicaciones.html`, `ejercicios.html`, `edp.html` | Mezcla: 0 a 20 apariciones de $\omega$ y 0 a 8 de $2\pi i$ por página. | Falta el inventario fórmula por fórmula (fase 2). |

Problema central [Seguro]: las páginas usan $\omega$ y el laboratorio usa $\xi$ con $2\pi$. La tabla de `fourier.html` y el teorema `pl-convenciones` cubren la conversión, pero no se enlazan entre sí, y ninguna fórmula lleva al lado la marca de su convención. No propongo unificar; propongo marcar cada fórmula. La decisión es tuya en la fase 2.

## C. Tipografía

| # | Archivo:línea | Problema | Gravedad |
|---|---|---|---|
| 1 | 27 `<script>` en los `.html` frente a `lab-src/package.json:15` | KaTeX 0.16.11 en las páginas y ^0.19.1 en el laboratorio. | Media |
| 2 | `assets/common.js:15-16` frente al laboratorio | Las macros (`\dd`, `\R`, `\Fou`…) sólo existen en las páginas. El laboratorio escribe `dx` y `\mathbb R` a mano: en un lado la $\mathrm d$ es recta y en el otro, cursiva. | Media |
| 3 | `assets/style.css:29` frente a `lab.css:21` | Cuerpo de 18 px/1,7 con números elzevirianos, y 17 px/1,6 con números de tabla: dos sistemas. Los tokens están duplicados y con valores distintos. | Media |
| 4 | `common.js:78, 205`; `Plot.tsx:21, 26` | Rótulos de 11 px. | Media |
| 5 | `lab.css` | 22 declaraciones por debajo de 0,8rem (13,6 px), la menor de 0,68rem ≈ 11,6 px. Incluye `.fbadge`, que añadí hoy. | Media |
| 6 | `lab.css` `--muted #6b7590` sobre `--paper #f5f7fa` | Contraste 4,28:1, por debajo de AA (4,5) en texto pequeño; sobre blanco es 4,59. | Media |
| 7 | 9 páginas | Google Fonts en remoto: no hay fuentes alojadas en el repo. | Baja |
| 8 | páginas | 0 comillas «» y entre 4 y 10 comillas rectas por página. Muchos decimales con punto, pero el recuento mezcla números de sección («§11.17»): hay que revisarlo a mano. | Baja |
| 9 | páginas | `\sin`: 103 usos (50 en `ejercicios.html`). Si se quiere «sen», bastaría una macro, pero choca con los libros en inglés y con el laboratorio. | Decisión tuya |
| 10 | `style.css`, `lab.css` | No hay estilos de impresión (`@media print`). | Baja |
| 11 | `style.css:36` | `.katex{font-size:1.06em}` sólo en las páginas. Falta comparar el tamaño de STIX con KaTeX con capturas (fase 2). | — |

## D. Obsidian

Bloqueada: la bóveda no está accesible. Cuando el computador esté conectado, reviso que no exista ya una carpeta `Fourier y Laplace/` ni notas con el prefijo `FL - `, y miro qué plugins hay (Dataview, por ejemplo).

## Lo que no pude verificar

- La bóveda y `Libros (2)`.
- El año de Schiff y el de Boyce.
- La convención de Brigham, Oppenheim, Apostol, Körner y Marsden en el texto.
- El contraste en modo oscuro.

## 5 mejoras por impacto

1. Un **catálogo único** (`catalog.ts`) con tipo, edición y año comprobados, ruta del PDF, desfase de página y convención de Fourier. Desde él se generarían `books.ts`, `bibliografia.html`, la tabla del README, `bibliografia.bib` y las fichas de Obsidian, con un test que exija que todo coincida.
2. Un **test de precisión**: ninguna referencia `texto` con página fuera de las páginas leídas que declara el libro. Arregla de raíz los n.º 6 y 7.
3. Una **marca de convención** junto a cada fórmula que dependa de ella, con un enlace a `pl-convenciones` y a la tabla de `fourier.html`.
4. **Tokens tipográficos compartidos** (un CSS común que importen las páginas y el laboratorio), KaTeX igualado en 0.19 y las mismas macros en los dos lados.
5. **Contraste y tamaño mínimo** en los tokens (`--muted` más oscuro, 12 px como piso), con un test que lea los CSS.
