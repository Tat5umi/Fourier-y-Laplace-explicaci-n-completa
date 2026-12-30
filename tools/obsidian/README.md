# Bóveda de Obsidian: carpeta «Fourier y Laplace»

1. Exportar el currículo (desde `lab-src`): `npx vitest run -c ../tools/obsidian/vitest.export.config.ts`
2. Generar o actualizar: `python3 tools/obsidian/generar.py --destino "<bóveda>"` (con `--simular` sólo informa).
3. Comprobar las fórmulas con MathJax: `npm i --prefix /tmp/mj mathjax-full@3` y
   `node tools/obsidian/comprobar_mathjax.mjs "<bóveda>/Fourier y Laplace" /tmp/mj/node_modules`.

El script sólo escribe en `Fourier y Laplace/`, nunca en `09 Mis notas/`, y en las notas existentes sólo reescribe
lo que está entre `<!-- AUTO:INICIO -->` y `<!-- AUTO:FIN -->`. `creditos.json` es provisional: se fundirá en el
catálogo único de la bibliografía.
