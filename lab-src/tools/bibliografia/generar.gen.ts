/** Escribe bibliografia.html, README.md y bibliografia.bib desde el catálogo. Desde lab-src: `npm run bibliografia`. */
import { it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { bib, paginaBibliografia, readme } from './render';

it('genera la bibliografía', () => {
  const pasar = (ruta: string, f: (s: string) => string) => writeFileSync(ruta, f(readFileSync(ruta, 'utf8')));
  pasar('../bibliografia.html', paginaBibliografia);
  pasar('../README.md', readme);
  writeFileSync('../bibliografia.bib', bib());
});
