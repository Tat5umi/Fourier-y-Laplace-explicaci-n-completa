/** Copia KaTeX a assets/katex para las páginas (el laboratorio lo lleva dentro de su paquete), sin modificar el código.
 *  En la hoja de estilo sólo se quitan las fuentes woff y ttf: todos los navegadores que sirven para este sitio leen woff2.
 *  Uso: npm run katex */
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAQ = join(RAIZ, 'node_modules/katex'), SAL = join(RAIZ, '../assets/katex');
const { version } = JSON.parse(readFileSync(join(PAQ, 'package.json'), 'utf8'));

rmSync(SAL, { recursive: true, force: true }); mkdirSync(join(SAL, 'fonts'), { recursive: true });
copyFileSync(join(PAQ, 'LICENSE'), join(SAL, 'LICENSE'));
copyFileSync(join(PAQ, 'dist/katex.min.js'), join(SAL, 'katex.min.js'));
copyFileSync(join(PAQ, 'dist/contrib/auto-render.min.js'), join(SAL, 'auto-render.min.js'));
for (const f of readdirSync(join(PAQ, 'dist/fonts'))) if (f.endsWith('.woff2')) copyFileSync(join(PAQ, 'dist/fonts', f), join(SAL, 'fonts', f));
const css = readFileSync(join(PAQ, 'dist/katex.min.css'), 'utf8').replace(/,url\([^)]*\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, '');
if (/\.(?:woff|ttf)\)/.test(css)) throw new Error('La hoja de KaTeX ha cambiado de forma: revisar la limpieza de fuentes.');
writeFileSync(join(SAL, 'katex.min.css'), `/* KaTeX ${version}, copiado por lab-src/tools/katex.mjs (npm run katex). Licencia MIT: LICENSE */\n${css}`);
