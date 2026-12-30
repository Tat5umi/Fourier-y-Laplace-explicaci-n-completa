const e=`https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`;let t=null;const n=()=>t??=import(
/* @vite-ignore */
e+`pyodide.mjs`).then(async t=>{let n=await t.loadPyodide({indexURL:e}),r={batched:e=>self.postMessage({tipo:`texto`,texto:e+`
`})};return n.setStdout(r),n.setStderr(r),n});self.onmessage=async e=>{let i;try{i=await n()}catch(e){t=null,self.postMessage({tipo:`sin-motor`,texto:e.message});return}self.postMessage({tipo:`listo`});let a=i.globals.get(`dict`)();try{await i.loadPackagesFromImports(e.data.codigo),i.runPython(`
import json as _json, math as _math
_graficas = []
def grafica(x, y, nombre="serie"):
    """Dibuja y frente a x debajo del programa. Se puede llamar varias veces."""
    limpio = lambda v: float(v) if _math.isfinite(v) else None
    x, y = [limpio(v) for v in x], [limpio(v) for v in y]
    if len(x) != len(y):
        raise ValueError(f"x tiene {len(x)} valores e y tiene {len(y)}")
    _graficas.append({"x": x, "y": y, "nombre": str(nombre)})
`,{globals:a}),await i.runPythonAsync(e.data.codigo,{globals:a,filename:`programa.py`}),self.postMessage({tipo:`fin`,graficas:JSON.parse(i.runPython(`_json.dumps(_graficas)`,{globals:a}))})}catch(e){self.postMessage({tipo:`error`,texto:r(e.message)})}finally{a.destroy()}};function r(e){let t=e.indexOf(`File "programa.py"`);return(t<0?e:`Traceback:
  `+e.slice(t)).trim()}