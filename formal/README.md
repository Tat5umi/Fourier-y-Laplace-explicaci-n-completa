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
