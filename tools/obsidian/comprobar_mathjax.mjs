/**
 * Comprueba con MathJax 3 (el motor de Obsidian) todas las fórmulas de las notas generadas.
 *   npm i --prefix /tmp/mj mathjax-full@3
 *   node tools/obsidian/comprobar_mathjax.mjs "/ruta/a/Fourier y Laplace" /tmp/mj/node_modules
 * Sin «noundefined», para que una macro del sitio sin expandir (\dd, \Lap…) cuente como error.
 * Sale con código 1 si alguna fórmula no compila.
 */
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const [dir, mods] = process.argv.slice(2);
const require = createRequire(join(mods, 'x.js'));
const { mathjax } = require('mathjax-full/js/mathjax.js');
const { TeX } = require('mathjax-full/js/input/tex.js');
const { SVG } = require('mathjax-full/js/output/svg.js');
const { liteAdaptor } = require('mathjax-full/js/adaptors/liteAdaptor.js');
const { RegisterHTMLHandler } = require('mathjax-full/js/handlers/html.js');
const { AllPackages } = require('mathjax-full/js/input/tex/AllPackages.js');
const adaptor = liteAdaptor(); RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', { InputJax: new TeX({ packages: AllPackages.filter((p) => p !== 'noundefined'), formatError: (jax, err) => { throw err; } }), OutputJax: new SVG() });
const files = []; const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') && files.push(p); } }; walk(dir);
let n = 0; const bad = [];
for (const f of files) {
  const t = readFileSync(f, 'utf8').replace(/^---[\s\S]*?\n---\n/, '');
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g; let m;
  while ((m = re.exec(t))) { n++; const tex = (m[1] ?? m[2]).replace(/\\\|/g, '|'); try { doc.convert(tex, { display: !!m[1] }); } catch (e) { bad.push(`${f.split('/').slice(-2).join('/')}: ${tex.slice(0, 80)} → ${e.message}`); } }
}
console.log(`${files.length} notas, ${n} fórmulas, ${bad.length} con error`);
bad.slice(0, 30).forEach((b) => console.log('  ' + b));
process.exit(bad.length ? 1 : 0);
