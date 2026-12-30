/**
 * Capa formal: mapa de qué resultados del laboratorio tienen un enunciado en Lean 4 / Mathlib,
 * con qué diferencias, y cuáles no están formalizados (los huecos).
 */
import { ITEMS, UNITS } from '../curriculum';
import { FORMAL, FORMAL_STATUS_LABEL, MATHLIB, type FormalStatus } from '../curriculum/formal';
import type { Theorem } from '../curriculum/types';
import { Block, LabHeader, Md } from '../ui/kit';

const ORDER: FormalStatus[] = ['mathlib', 'mathlib-parcial', 'proyecto-externo', 'ausente'];
const NOTE: Record<FormalStatus, string> = {
  mathlib: 'La conclusión principal está en Mathlib con las mismas hipótesis o más débiles. Puede faltar alguna parte accesoria.',
  'mathlib-parcial': 'Mathlib tiene una versión con hipótesis distintas, en otro marco o de sólo una parte. Cerrar la diferencia es trabajo de formalización concreto.',
  'proyecto-externo': 'Formalizado fuera de Mathlib.',
  ausente: 'No se encontró en Mathlib. Son los huecos: candidatos a contribuir.',
};

export default function Formal() {
  const ids = Object.keys(FORMAL);
  const total = UNITS.reduce((n, u) => n + u.theorems.filter((t) => t.kind !== 'axioma').length, 0);
  const count = (s: FormalStatus) => ids.filter((id) => FORMAL[id].status === s).length;
  return (
    <div className="lab">
      <LabHeader kicker="Capa formal" title="Qué está verificado por computadora"
        problem="Una prueba en papel puede tener un hueco que nadie ve. Un asistente de pruebas como Lean comprueba cada paso, pero formaliza su propio enunciado, que no siempre es el del laboratorio."
        objective="Saber, para cada resultado central, si Mathlib (la biblioteca matemática de Lean 4) tiene un enunciado equivalente, uno distinto o ninguno, y en qué difiere." />
      <Block title="Resumen">
        <p>Revisados {ids.length} resultados centrales de los {total} del laboratorio (sin contar axiomas): {ORDER.map((s, i) => <span key={s}>{i ? '; ' : ''}<span className={'fbadge fs-' + s}>{FORMAL_STATUS_LABEL[s]}</span> {count(s)}</span>)}.</p>
        <p className="note">Nombres comprobados en el código fuente de Mathlib, commit <code>{MATHLIB.commit.slice(0, 7)}</code> ({MATHLIB.fecha}), con <code>tools/verificar_mathlib.py</code>; la CI vuelve a comprobarlos compilando <code>formal/Atlas.lean</code>. Que un resultado esté en Mathlib no verifica la prueba del laboratorio: verifica la de Mathlib, de su propio enunciado.</p>
      </Block>
      {ORDER.map((s) => {
        const rows = ids.filter((id) => FORMAL[id].status === s);
        if (!rows.length) return null;
        return (
          <Block key={s} title={`${FORMAL_STATUS_LABEL[s]} (${rows.length})`}>
            <p className="note">{NOTE[s]}</p>
            <table className="formal-table"><tbody>{rows.map((id) => {
              const it = ITEMS.get(id); const f = FORMAL[id];
              return <tr key={id}>
                <td><a href={`#/u/${it?.unit.id}?ver=${id}`}>{(it?.item as Theorem | undefined)?.name ?? id}</a><div className="note">{it?.unit.title}</div></td>
                <td>{f.decls.length ? f.decls.map((d) => <div key={d}><code>{d}</code></div>) : f.relacionadas?.length ? <span className="note">relacionadas: {f.relacionadas.join(', ')}</span> : '—'}
                  {f.diferencias[0] ? <div className="note"><Md as="span">{f.diferencias[f.diferencias.length - 1]}</Md></div> : null}</td>
              </tr>;
            })}</tbody></table>
          </Block>
        );
      })}
    </div>
  );
}
