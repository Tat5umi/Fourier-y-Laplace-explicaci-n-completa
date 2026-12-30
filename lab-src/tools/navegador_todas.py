"""Recorre todas las unidades en Chromium headless: errores de página, recuadros de fallo,
errores de KaTeX y fórmulas que quedaron como texto con $ sin renderizar."""
import json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from navegador import serve, BASE
from playwright.sync_api import sync_playwright
ids = re.findall(r"\{ id: '([a-z0-9_]+)', title: '", (pathlib.Path(__file__).parents[1] / 'src/curriculum/graph.ts').read_text())
bad = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 412, 'height': 900})
    ctx.route(BASE + '**', serve); ctx.route(lambda u: not u.startswith(BASE), lambda r: r.abort())
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    for u in ids:
        errs.clear()
        pg.goto(BASE + 'index.html#/u/' + u); pg.wait_for_timeout(200)
        pg.goto(BASE + 'index.html#/u/' + u); pg.wait_for_timeout(2500)
        # abrir todos los <details> para que se renderice su contenido
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(600)
        kerr = pg.evaluate("[...document.querySelectorAll('.katex-error')].map(e=>e.getAttribute('title')||e.textContent).slice(0,5)")
        fails = pg.locator('.fail[role=alert]').all_inner_texts()
        txt = pg.inner_text('main') if pg.locator('main').count() else pg.inner_text('body')
        raw = re.findall(r'[^\n]{0,30}\$[^$\n]{1,40}\$[^\n]{0,10}', txt)[:5]
        w = pg.evaluate("document.documentElement.scrollWidth")
        if errs or kerr or fails or raw or w > 420:
            bad[u] = {'errores': errs[:3], 'katex': kerr, 'fallos': fails[:2], 'dolar_sin_renderizar': raw, 'ancho': w}
    b.close()
print(len(ids), 'unidades revisadas')
print(json.dumps(bad, ensure_ascii=False, indent=1))
