# Capa formal

`Atlas.lean` tiene un `#check` por cada declaración de Mathlib que cita el laboratorio
(`lab-src/src/curriculum/formal.ts`). Se genera con `python3 tools/verificar_mathlib.py`,
que además comprueba los nombres contra el código fuente de Mathlib y escribe `mathlib-decls.json`.

La comprobación definitiva, que compila `Atlas.lean` contra Mathlib, la hace la CI
(`.github/workflows/formal.yml`). Para correrla en local:

```
cd formal
lake exe cache get   # descarga Mathlib ya compilado
lake env lean Atlas.lean
```

Enlazar una declaración no verifica la prueba del laboratorio: dice que Mathlib tiene un enunciado
relacionado, y las diferencias se anotan en `formal.ts`.

## Exportación a leanblueprint

`blueprint/src/` tiene el currículo en el formato de [leanblueprint](https://github.com/PatrickMassot/leanblueprint):
un capítulo por unidad, un nodo por definición y resultado, y un grafo de dependencias por capítulo.
`content.tex` se genera desde `lab-src` con `npm run blueprint`; no se edita a mano. Para compilar la web:

```
pip install leanblueprint        # necesita Graphviz
cd formal/blueprint/src
plastex -c plastex.cfg web.tex   # deja el resultado en formal/blueprint/web
```

Sólo llevan `\mathlibok` los resultados con estado `mathlib` en `formal.ts`: dice que Mathlib tiene el enunciado,
no que la prueba del laboratorio esté formalizada. Ninguna lleva `\leanok`. Las versiones parciales y las ausencias
van en una nota junto al resultado. No hay versión en PDF ni se publica la web: es una exportación de trabajo.
