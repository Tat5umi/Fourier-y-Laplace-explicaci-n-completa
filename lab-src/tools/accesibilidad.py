"""Accesibilidad de las páginas y del laboratorio en Chromium headless.

- axe-core en cada vista (con las demostraciones abiertas), en claro.
- Páginas: con todo en pausa ninguna gráfica se mueve, y las que se manejan con las flechas responden.
Las cabeceras de tabla que sólo tienen una fórmula no cuentan como vacías: axe no lee el MathML, los lectores sí.
Tampoco los nodos del mapa de la ruta: su nombre es el título completo y a la vista va recortado con «…».

Uso: python3 tools/accesibilidad.py [paginas|lab]   (sin argumento, las dos partes; el laboratorio tarda varios minutos)
"""
import json, mimetypes, pathlib, re, sys
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
BASE = 'http://sitio.local/'
PARTE = sys.argv[1] if len(sys.argv) > 1 else ''
AXE = (RAIZ / 'lab-src/node_modules/axe-core/axe.min.js').read_text()
IDS = re.findall(r"\{ id: '([a-z0-9_]+)', title: '", (RAIZ / 'lab-src/src/curriculum/graph.ts').read_text())
LAB = ['', 'ruta', 'biblioteca', 'constructor', 'verificacion', 'plano', 'edo', 'senales', 'convolucion', 'edp', 'incertidumbre', 'python', 'examen', 'hoy', 'formal', 'estudio', 'cuaderno', 'pruebas'] + ['u/' + i for i in IDS]
CORRER = """()=>axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(v=>({regla:v.id,
  nodos:v.nodes.filter(n=>!(v.id==='empty-table-header'&&document.querySelector(n.target[0])?.querySelector('math'))&&!(v.id==='label-content-name-mismatch'&&document.querySelector(n.target[0])?.closest('.depmap'))).map(n=>n.html.slice(0,140))}))
  .filter(v=>v.nodos.length).map(v=>`${v.regla} ×${v.nodos.length}: ${v.nodos.slice(0,2).join(' ⏎ ')}`))"""


def servir(route):
    url = route.request.url.split('#')[0].split('?')[0]
    cdn = re.match(r'https://cdn\.jsdelivr\.net/npm/katex@[\d.]+/(.*)', url)
    f = RAIZ / 'lab-src/node_modules/katex' / cdn[1] if cdn else RAIZ / (url[len(BASE):] or 'index.html') if url.startswith(BASE) else None
    if not f: return route.abort()
    if not f.is_file(): return route.fulfill(status=404, body='no')
    tipo = 'text/javascript' if f.suffix in ('.js', '.mjs') else mimetypes.guess_type(str(f))[0] or 'application/octet-stream'
    route.fulfill(status=200, body=f.read_bytes(), content_type=tipo, headers={'Access-Control-Allow-Origin': '*'})


def axe(pg):
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    pg.evaluate(AXE)
    return pg.evaluate(CORRER)


def dibujo(pg, i): return pg.evaluate("i=>document.getElementById(i).toDataURL()", i)


def graficas(pg):
    """Con todo en pausa: qué gráficas se siguen moviendo y cuáles no responden a las flechas."""
    malas = []
    pg.evaluate("document.querySelectorAll('[data-play]').forEach(b=>{if(/Pausa/.test(b.textContent))b.click()})")
    for i, rol, en_lab in pg.evaluate("[...document.querySelectorAll('canvas')].map(c=>[c.id,c.getAttribute('role'),!!c.closest('.lab')])"):
        pg.locator('#' + i).scroll_into_view_if_needed(); pg.wait_for_timeout(350)
        a = dibujo(pg, i); pg.wait_for_timeout(200); b = dibujo(pg, i)
        if en_lab and a != b: malas.append(f'{i} se mueve en pausa')
        if rol == 'application':
            pg.locator('#' + i).focus()
            for t in ('ArrowLeft', 'ArrowUp', ' '): pg.keyboard.press(t)
            pg.wait_for_timeout(300)
            if dibujo(pg, i) == b: malas.append(f'{i} no responde al teclado')
    return malas


malos = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}); ctx.route('**/*', servir)
    vistas = [] if PARTE == 'lab' else sorted(x.name for x in RAIZ.glob('*.html'))
    vistas += [] if PARTE == 'paginas' else ['lab/index.html#/' + v for v in LAB]
    for v in vistas:
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + v); pg.wait_for_timeout(2500)
        errs += axe(pg)
        if not v.startswith('lab/'): errs += graficas(pg)
        if errs: malos[v] = errs
        pg.close()
    b.close()
print(len(vistas), 'vistas'); print(json.dumps(malos, ensure_ascii=False, indent=1))
sys.exit(1 if malos else 0)
