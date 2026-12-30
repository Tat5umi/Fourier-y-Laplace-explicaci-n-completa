/** Tokens únicos, tamaño mínimo de 12 px y contraste WCAG AA (4,5:1) en claro y en oscuro. */
import { describe, expect, it } from 'vitest';
import tokens from '../../assets/tokens.css?raw';
import style from '../../assets/style.css?raw';
import lab from '../src/ui/lab.css?raw';
import common from '../../assets/common.js?raw';
import ruta from '../src/labs/Ruta.tsx?raw';

const PAGINAS = import.meta.glob('../../*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const FUENTES = import.meta.glob('../src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const limpio = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');

type RGB = number[];
const hex = (h: string): RGB => { const x = h.slice(1), y = x.length === 3 ? [...x].map((c) => c + c).join('') : x; return [0, 2, 4].map((i) => parseInt(y.slice(i, i + 2), 16)); };
const lum = (c: RGB) => c.map((v) => { const u = v / 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a: RGB, b: RGB) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mezcla = (a: RGB, b: RGB, p: number) => a.map((v, i) => p * v + (1 - p) * b[i]);

const decl = (s: string) => Object.fromEntries([...s.matchAll(/--([\w-]+):([^;}]+)/g)].map((m) => [m[1], m[2].trim()]));
const css = limpio(tokens), oscuroCss = css.match(/@media screen and \(prefers-color-scheme:dark\)\{:root\{([^}]*)\}\}/)![1];
const claro = decl(css.replace(/@media[^{]*\{:root\{[^}]*\}\}/, '')), oscuro = { ...claro, ...decl(oscuroCss) };
const TEMAS = { claro, oscuro };
const color = (t: Record<string, string>, n: string): RGB => { const v = t[n]; const r = v?.match(/^var\(--([\w-]+)\)$/); if (r) return color(t, r[1]); if (!v?.startsWith('#')) throw new Error(`--${n} no es un color`); return hex(v); };

describe('hojas de estilo', () => {
  it('la fórmula de contraste da los valores conocidos: 21 entre negro y blanco, 1 consigo mismo', () => {
    expect(contraste(hex('#000'), hex('#fff'))).toBeCloseTo(21, 10);
    expect(contraste(hex('#5b6580'), hex('#5b6580'))).toBe(1);
  });
  it('los tokens se definen sólo en assets/tokens.css, y todos los usados existen', () => {
    for (const [n, s] of [['style.css', style], ['lab.css', lab]]) {
      const t = limpio(s);
      expect(Object.keys(decl(t)).filter((k) => k in claro), n).toEqual([]);
      const usados = [...t.matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]);
      // --k, --b: color de cada serie, libro o bloque, puesto en el propio elemento.
      expect([...new Set(usados)].filter((k) => !(k in claro) && !['k', 'b'].includes(k)), n).toEqual([]);
    }
    expect(lab).toContain("@import '../../../assets/tokens.css'");
    for (const [p, h] of Object.entries(PAGINAS)) expect(h.indexOf('assets/tokens.css'), p).toBeGreaterThan(0);
    for (const [p, h] of Object.entries(PAGINAS)) expect(h.indexOf('assets/tokens.css'), p).toBeLessThan(h.indexOf('assets/style.css'));
  });
  it('al imprimir hay reglas propias y los colores oscuros no se aplican', () => {
    expect(css).not.toMatch(/@media \(prefers-color-scheme:dark\)/);
    const imp = limpio(style).split('@media print{')[1];
    for (const r of ['.topbar', '.controls', 'details:not([open])', 'break-inside:avoid', 'canvas{height:auto']) expect(imp, r).toContain(r);
    expect(common).toContain("addEventListener('beforeprint'"); expect(common).toContain("addEventListener('afterprint'");
  });
  it('todo color de texto llega a 4,5:1 sobre todo fondo', () => {
    const malos: string[] = [];
    for (const [n, t] of Object.entries(TEMAS)) {
      for (const f of ['ink', 'ink-2', 'muted', 'accent', 'pencil', 'c3', 'c4', 'c5', 'ej', 'warn', 'ok', 'bad', 'thm', 'def'])
        for (const b of ['paper', 'sheet', 'accent-soft', 'codebg']) { const c = contraste(color(t, f), color(t, b)); if (c < 4.5) malos.push(`${n}: ${f} sobre ${b} = ${c.toFixed(2)}`); }
      for (const b of ['paper', 'sheet']) { const c = contraste(color(t, b), color(t, 'accent')); if (c < 4.5) malos.push(`${n}: botón principal ${c.toFixed(2)}`); }
    }
    expect(malos).toEqual([]);
  });
  it('las insignias y avisos con fondo mezclado también', () => {
    const malos: string[] = []; let n = 0;
    for (const s of [style, lab]) for (const r of limpio(s).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const m = r[2].match(/background:color-mix\(in srgb,var\(--([\w-]+)\) (\d+)%,(?:var\(--([\w-]+)\)|transparent)\)/); if (!m || m[1] === 'bg' || m[1] === 'paper') continue;
      const f = r[2].match(/(?:^|;)color:var\(--([\w-]+)\)/)?.[1];
      for (const [k, t] of Object.entries(TEMAS)) for (const x of f ? [f] : ['ink', 'ink-2', 'muted', m[1]]) {
        n++; const c = contraste(color(t, x), mezcla(color(t, m[1]), color(t, m[3] ?? 'paper'), +m[2] / 100)); if (c < 4.5) malos.push(`${k}: ${r[1].trim()} (${x}) = ${c.toFixed(2)}`);
      }
    }
    expect(n).toBeGreaterThan(30); expect(malos).toEqual([]);
  });
  it('los colores de los bloques se leen con texto blanco y como rótulo del mapa', () => {
    const cs = [...ruta.match(/BLOCK_COLORS[^{]*\{([^}]*)\}/)![1].matchAll(/#[0-9a-f]{6}/g)].map((m) => m[0]);
    expect(cs).toHaveLength(11);
    for (const c of cs) {
      expect(contraste(hex('#fff'), hex(c)), c).toBeGreaterThanOrEqual(4.5);
      expect(contraste(mezcla(hex(c), hex('#fff'), 0.45), color(oscuro, 'sheet')), c).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('nada se compone por debajo de 12 px', () => {
    const malos: string[] = [];
    const px = (v: string, u: string) => (u === 'px' ? +v : +v * 16);
    for (const [n, s] of [['style.css', style], ['lab.css', lab], ...Object.entries(PAGINAS)])
      for (const m of limpio(s).matchAll(/font(?:-size)?:[^;{}"']*?(?<![\d.])(\d*\.?\d+)(px|rem)/g)) if (px(m[1], m[2]) < 12) malos.push(`${n}: ${m[0]}`);
    for (const [n, s] of [['common.js', common], ...Object.entries(PAGINAS), ...Object.entries(FUENTES)]) {
      for (const m of s.matchAll(/font\s*=\s*['"`](?:(?:bold|italic|\d{3}) )*(\d+)px/g)) if (+m[1] < 12) malos.push(`${n}: ${m[0]}`);
      for (const m of s.matchAll(/font: ?\{[^}]*size: ?(\d+)/g)) if (+m[1] < 12) malos.push(`${n}: ${m[0]}`);
    }
    expect(malos).toEqual([]);
  });
});
