# Informe de cierre

30 de diciembre de 2026. Resume qué se comprobó, qué no y qué decisiones quedan para el autor. El detalle de cada punto está en `ESTADO.md`.

## Qué hay

- 9 páginas de lectura y un laboratorio con 51 unidades en 11 bloques, con demostraciones, experimentos y ejercicios.
- Espejo en Obsidian, generado a partir del mismo currículo.
- Bibliografía única, de la que salen la página, el `.bib` y las fichas.
- Uso sin conexión, impresión y programas en Python dentro del laboratorio.

## Qué se comprobó

| Aspecto | Cómo | Resultado |
|---|---|---|
| Enunciados, hipótesis y contraejemplos de las 51 unidades | Lectura completa | 14 correcciones |
| Ejemplos y ejercicios de las 51 unidades | Lectura completa, con cuentas rehechas donde había duda | 6 correcciones |
| Demostraciones de los bloques VI, VIII, IX, X y XI (sin la transformada Z, escrita ese mismo día) | Lectura completa | 9 huecos completados; ninguna cuenta mal |
| 8 páginas de teoría y los 49 ejercicios de `ejercicios.html` | Lectura completa | 17 precisiones; ningún error de cálculo en los ejercicios |
| Enlaces internos | `tools/enlaces.py` | Ninguno roto |
| Accesibilidad | axe, en 9 páginas y 69 vistas | Sin avisos |
| Uso sin conexión | Servidor apagado, 9 páginas y 7 vistas, en Chromium | Se abren |
| Saltos al cargar | Móvil simulado | 0 en la página medida; 0,014 como máximo en las 4 vistas medidas del laboratorio |

La lectura la hizo el mismo asistente que escribió buena parte de los textos. No sustituye a la revisión de un profesor.

## Qué no se comprobó

- Las demostraciones de los bloques I a V y VII en esta última lectura; las cubrió la auditoría XIII.
- La copia de Pyodide para usarlo sin conexión. La descarga desde jsDelivr y la ejecución sí se probaron en el sitio publicado, en Chrome.
- Safari y Firefox.
- Un lector de pantalla real; axe sólo detecta una parte de los problemas.
- Los datos marcados «sin verificar» en la bibliografía.
- El sitio con estudiantes: que los textos sean correctos no demuestra que enseñen bien.

## Lo que sólo puede decidir el autor

1. **Licencias** del código y de los textos. Sin licencia, nadie más tiene permiso claro para reutilizarlos.
2. **Revisión externa.** Conviene empezar por las unidades de Bromwich, Sobolev y wavelets, donde esta lectura encontró hipótesis que ajustar o el contenido es más técnico.
3. **Piloto** con estudiantes.
4. **DOI y artículo.** Tienen sentido después de la licencia y de la revisión externa.
5. **Tutor de nivel 1:** si se hace y quién paga su uso.
6. **Publicación:** cuándo pasa a `main` lo que haya en la rama de trabajo.
