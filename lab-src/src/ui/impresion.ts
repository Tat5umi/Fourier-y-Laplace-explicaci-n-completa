/**
 * Impresión del laboratorio. Las gráficas se dibujan con un ancho y unos colores fijos, así que al
 * imprimir hay que volver a componer la página antes de que el navegador la reparta en hojas: tema
 * claro, ancho de una hoja, ejemplos y demostraciones abiertos. Los ejercicios salen como estén, para
 * que sirvan de hoja de trabajo (la misma regla que en ejercicios.html).
 */
import { createContext, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export const Impresion = createContext(false);
export const useImprimiendo = () => useContext(Impresion);

/** Para la raíz de la aplicación: verdadero mientras se imprime. */
export function useImpresion(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let deshacer: (() => void) | null = null;
    const antes = () => {
      if (deshacer) return;
      const reglas: [CSSMediaRule, string][] = [];
      for (const hoja of document.styleSheets) {
        try { for (const r of hoja.cssRules) if (r instanceof CSSMediaRule && /prefers-color-scheme: ?dark/.test(r.media.mediaText)) reglas.push([r, r.media.mediaText]); } catch { /* hoja de otro origen */ }
      }
      const ejemplos = [...document.querySelectorAll<HTMLDetailsElement>('details.example:not([open])')];
      reglas.forEach(([r]) => { r.media.mediaText = 'not all'; });
      ejemplos.forEach((d) => { d.open = true; });
      document.documentElement.classList.add('imprimiendo');
      deshacer = () => {
        reglas.forEach(([r, m]) => { r.media.mediaText = m; });
        ejemplos.forEach((d) => { d.open = false; });
        document.documentElement.classList.remove('imprimiendo');
      };
      flushSync(() => setOn(true));
    };
    const despues = () => { if (!deshacer) return; deshacer(); deshacer = null; flushSync(() => setOn(false)); };
    addEventListener('beforeprint', antes); addEventListener('afterprint', despues);
    return () => { removeEventListener('beforeprint', antes); removeEventListener('afterprint', despues); };
  }, []);
  return on;
}
