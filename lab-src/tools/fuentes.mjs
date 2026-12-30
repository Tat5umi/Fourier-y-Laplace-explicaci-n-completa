/** Copia a assets/fonts las fuentes de lectura desde los paquetes de npm y escribe assets/fuentes.css.
 *  Los archivos se copian sin modificar, junto con su licencia (SIL OFL 1.1). Uso: npm run fuentes */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAQ = join(RAIZ, 'node_modules/@fontsource-variable'), SAL = join(RAIZ, '../assets/fonts');
const FAMILIAS = [['stix-two-text', 'STIX Two Text', ['wght.css', 'wght-italic.css']], ['ibm-plex-sans', 'IBM Plex Sans', ['wght.css']]];
// El navegador sólo descarga los que aparecen en la página (unicode-range). El cirílico es por la Ш del peine de Dirac.
const JUEGOS = ['latin', 'latin-ext', 'greek', 'extra', 'cyrillic'];

rmSync(SAL, { recursive: true, force: true }); mkdirSync(SAL, { recursive: true });
let css = '/* Generado por lab-src/tools/fuentes.mjs (npm run fuentes). No editar a mano.\n   Fuentes sin modificar y con licencia SIL OFL 1.1: assets/fonts/LICENSE-*.txt */\n';
for (const [paq, nombre, hojas] of FAMILIAS) {
  copyFileSync(join(PAQ, paq, 'LICENSE'), join(SAL, `LICENSE-${paq}.txt`));
  for (const hoja of hojas) for (const [bloque] of readFileSync(join(PAQ, paq, hoja), 'utf8').matchAll(/@font-face \{[\s\S]*?\n\}/g)) {
    const archivo = bloque.match(/files\/([\w-]+\.woff2)/)[1];
    const juego = archivo.slice(paq.length + 1).replace(/-wght-(?:normal|italic)\.woff2$/, '');
    if (!JUEGOS.includes(juego)) continue;
    copyFileSync(join(PAQ, paq, 'files', archivo), join(SAL, archivo));
    css += bloque.replace(`'${nombre} Variable'`, `"${nombre}"`).replace(/url\([^)]*\) format\('[^']*'\)/, `url(fonts/${archivo}) format("woff2")`) + '\n';
  }
}
writeFileSync(join(SAL, '../fuentes.css'), css);
