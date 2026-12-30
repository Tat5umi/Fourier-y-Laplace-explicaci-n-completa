# Bóveda de Obsidian: carpeta «Fourier y Laplace»

1. Exportar el currículo (desde `lab-src`): `npx vitest run -c ../tools/obsidian/vitest.export.config.ts`
2. Generar o actualizar: `python3 tools/obsidian/generar.py --destino "<bóveda>"` (con `--simular` sólo informa).
3. Comprobar las fórmulas con MathJax: `npm i --prefix /tmp/mj mathjax-full@3` y
   `node tools/obsidian/comprobar_mathjax.mjs "<bóveda>/Fourier y Laplace" /tmp/mj/node_modules`.

El script sólo escribe en `Fourier y Laplace/`, nunca en `09 Mis notas/`, y en las notas existentes sólo reescribe
lo que está entre `<!-- AUTO:INICIO -->` y `<!-- AUTO:FIN -->`. Los datos de los libros salen del
catálogo único (`lab-src/src/curriculum/catalog.ts`); `creditos.json` sólo dice dónde está
cada PDF. Es privado y no va en el repo (`.gitignore`): vive en `90 Sistema/creditos.json` de la bóveda.

Si cambia la bibliografía: `npm run bibliografia` en `lab-src` (página, README y `.bib`) y después el paso 1.


## Copiar a la bóveda desde otro equipo

`FL_CASA` es la carpeta personal del computador de la bóveda; no se guarda en el repo porque es público.

0. Traer de la bóveda `Fourier y Laplace/90 Sistema/creditos.json` a `tools/obsidian/creditos.json`. Sin él, el paso 1 se detiene. Nunca se sube.
1. `FL_CASA=… python3 tools/obsidian/sincronizar.py cambios` lista sólo lo que cambió.
2. Traer de la bóveda las notas listadas que ya existan, a una réplica con la misma estructura.
3. `FL_CASA=… python3 tools/obsidian/generar.py --destino <réplica>`: conserva lo escrito fuera de los marcadores.
4. Copiar a la bóveda sólo las notas listadas. El lienzo existente nunca se reemplaza.
5. `sincronizar.py confirmar` y commit de `sincronizado.json`.
