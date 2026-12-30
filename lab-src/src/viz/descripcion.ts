/** Resumen en palabras de una gráfica, para quien usa lector de pantalla: qué curvas hay y entre qué valores van. */
import { coma } from '../core/formato';

const num = (v: number) => coma(String(+v.toPrecision(3))).replace('-', '−');
const limpio = (s: unknown) => String(s ?? '').replace(/<[^>]+>/g, '').trim();
const lista = (v: unknown): unknown[] => (Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<unknown>) : []);
const finitos = (v: unknown[]) => v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));
function rango(v: number[]): string {
  let a = Infinity, b = -Infinity;
  for (const x of v) { if (x < a) a = x; if (x > b) b = x; }
  return a === b ? `vale ${num(a)}` : `entre ${num(a)} y ${num(b)}`;
}
const titulo = (eje: any) => limpio(typeof eje?.title === 'object' ? eje.title?.text : eje?.title);

/** Sólo describe lo que está en los datos; no interpreta la gráfica. */
export function describirGrafica(nombre: string, data: any[], layout: any = {}): string {
  const partes: string[] = [];
  const visibles = data.filter((t) => t && t.visible !== false && t.visible !== 'legendonly');
  for (const t of visibles.slice(0, 5)) {
    const z = lista(t.z), x = lista(t.x), y = lista(t.y);
    if (z.length) {
      const v = finitos(z.flatMap((f) => (lista(f).length ? lista(f) : [f])));
      if (v.length) partes.push(`${limpio(t.name) || 'valores'}: ${rango(v)}`);
      continue;
    }
    const fy = finitos(y), fx = finitos(x);
    if (!fy.length) continue;
    const ejeX = titulo(layout.xaxis) || 'x';
    partes.push(`${limpio(t.name) || 'serie'}: ${fy.length} ${fy.length === 1 ? 'punto' : 'puntos'}, ${rango(fy)}${fx.length ? `, con ${ejeX} ${rango(fx).replace(/^vale/, '=')}` : ''}`);
  }
  const mas = visibles.length > 5 ? [`y ${visibles.length - 5} más`] : [];
  const T = titulo(layout);
  return [`Gráfica: ${nombre}${T && T !== nombre ? ` (${T})` : ''}`, ...partes, ...mas].join('. ') + '.';
}
