"""Comprueba la copia sin conexión (sw.js) en Chromium headless, con un servidor propio que después se apaga.

1. Una visita a la portada deja guardadas las nueve páginas, pero no el laboratorio.
2. «Guardar el laboratorio» lo guarda entero; sin servidor se abren las páginas, unidades, gráficas y el cálculo en segundo plano.
3. Con red se ve siempre lo publicado, aunque haya copia. «Quitar» borra lo guardado.
Uso: python3 tools/sinconexion.py
"""
import functools, http.server, pathlib, shutil, sys, tempfile, threading
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
TMP = pathlib.Path(tempfile.mkdtemp()); SITIO = TMP / 'sitio'  # copia, para poder cambiarla; en subcarpeta, como en GitHub Pages
SITIO.mkdir()
for x in [*RAIZ.glob('*.html'), RAIZ / 'sw.js', RAIZ / 'bibliografia.bib']: shutil.copy(x, SITIO)
for x in ('assets', 'lab'): shutil.copytree(RAIZ / x, SITIO / x)


class Mudo(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def handle(self):
        try: super().handle()
        except (ConnectionError, BrokenPipeError): pass


def servidor(puerto=0):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', puerto), functools.partial(Mudo, directory=str(TMP)))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s


malos = []
def mira(que, ok, dato=''):
    print('ok ' if ok else 'MAL', que, dato)
    if not ok: malos.append(que)


GUARDADOS = "async()=>{const o={};for(const k of await caches.keys())o[k]=(await(await caches.open(k)).keys()).length;return o}"
PAGS = sorted(x.name for x in RAIZ.glob('*.html'))
s = servidor(); puerto = s.server_address[1]; BASE = f'http://localhost:{puerto}/sitio/'
apaga = lambda s: (s.shutdown(), s.server_close())
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    boton, estado = pg.locator('[data-sin-conexion] button'), pg.locator('[data-sin-conexion] [role=status]')
    pg.goto(BASE); pg.wait_for_function("navigator.serviceWorker.controller"); pg.wait_for_function("!document.querySelector('[data-sin-conexion] button').disabled")
    pg.wait_for_timeout(1500); c = pg.evaluate(GUARDADOS)
    mira('la primera visita guarda las páginas y no el laboratorio', c.get('fl-sitio', 0) >= 40 and not c.get('fl-lab'), c)
    mira('el botón dice cuánto pesa', 'MB' in boton.inner_text(), boton.inner_text())

    apaga(s)
    for pag in PAGS:
        errs.clear(); r = pg.goto(BASE + pag); pg.wait_for_timeout(500)
        k = pg.evaluate("[document.querySelectorAll('.katex').length,document.querySelectorAll('.katex-error').length,document.fonts.check('16px KaTeX_Main')&&[...document.fonts].some(f=>f.status==='loaded'&&/STIX/.test(f.family))]")
        mira(f'sin red: {pag}', r.status == 200 and (k[0] > 0 or pag == 'bibliografia.html') and k[1] == 0 and k[2] and not errs, (k, errs[:2]))
    r = pg.goto(BASE + 'lab/index.html')
    mira('sin red y sin guardar: el laboratorio lo explica', r.status == 503 and 'no está guardada' in pg.inner_text('body'))

    s = servidor(puerto); pg.goto(BASE + 'index.html'); pg.wait_for_function("!document.querySelector('[data-sin-conexion] button').disabled")
    boton.click(); pg.wait_for_function("/está guardado/.test(document.querySelector('[data-sin-conexion] [role=status]').textContent)", timeout=60000)
    mira('guardar el laboratorio', 'Quitar' in boton.inner_text(), pg.evaluate(GUARDADOS))

    apaga(s)
    for ruta, sel in [('', 'h1'), ('ruta', 'h1'), ('u/transformada_z', '.experiment .plot-box svg.main-svg'), ('u/nucleos', '.experiment .plot-box svg.main-svg'), ('edp', '.plot-box svg.main-svg'), ('constructor', '.plot-box svg.main-svg'), ('biblioteca', 'h1')]:
        errs.clear(); pg.goto(BASE + 'index.html'); pg.goto(BASE + 'lab/index.html#/' + ruta)
        try: pg.wait_for_selector(sel, timeout=25000, state='attached'); ok = True
        except Exception: ok = False
        mira(f'sin red: laboratorio #/{ruta}', ok and not errs and not pg.locator('.fail').count(), errs[:2])

    # contenido nuevo publicado: se ve a la primera, con copia y todo
    f = SITIO / 'index.html'; f.write_text(f.read_text(encoding='utf8').replace('<h1', '<h1 data-nuevo', 1), encoding='utf8')
    s = servidor(puerto); pg.goto(BASE + 'index.html')
    mira('con red se ve lo publicado, no la copia', pg.locator('[data-nuevo]').count() == 1)
    viejo = next((SITIO / 'lab/assets').glob('Edp-*.js')); viejo.unlink()  # un archivo que desaparece en la versión siguiente
    j = SITIO / 'lab/archivos.json'; j.write_text(j.read_text().replace(f'["assets/{viejo.name}",', '["assets/nuevo.js",')); (SITIO / 'lab/assets/nuevo.js').write_text('export{}')
    pg.evaluate("navigator.serviceWorker.ready.then(r=>r.active.postMessage('refrescar'))"); pg.wait_for_timeout(3000)
    q = pg.evaluate("async()=>(await(await caches.open('fl-lab')).keys()).map(r=>r.url.split('/').pop())")
    mira('al ponerse al día entra lo nuevo y sale lo que ya no existe', 'nuevo.js' in q and viejo.name not in q)
    pg.wait_for_function("!document.querySelector('[data-sin-conexion] button').disabled"); boton.click(); pg.wait_for_function("/^Guardar/.test(document.querySelector('[data-sin-conexion] button').textContent)")
    mira('quitar la copia', 'fl-lab' not in pg.evaluate(GUARDADOS), pg.evaluate(GUARDADOS))
    apaga(s); b.close()
shutil.rmtree(TMP)
sys.exit(1 if malos else 0)
