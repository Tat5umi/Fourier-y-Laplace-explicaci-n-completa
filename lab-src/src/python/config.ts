/** Versión fijada de Pyodide. La dirección es la que usa el propio paquete para esa versión. */
export const PYODIDE_VERSION = '314.0.8';
export const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
/** Se ejecuta antes del programa del lector: le da `grafica(x, y, nombre)`. Los valores no finitos dejan un hueco. */
export const PRELUDIO = `
import json as _json, math as _math
_graficas = []
def grafica(x, y, nombre="serie"):
    """Dibuja y frente a x debajo del programa. Se puede llamar varias veces."""
    limpio = lambda v: float(v) if _math.isfinite(v) else None
    x, y = [limpio(v) for v in x], [limpio(v) for v in y]
    if len(x) != len(y):
        raise ValueError(f"x tiene {len(x)} valores e y tiene {len(y)}")
    _graficas.append({"x": x, "y": y, "nombre": str(nombre)})
`;
