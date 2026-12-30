"""Prueba de humo en Chromium headless de las páginas del laboratorio.

No levanta ningún servidor: las peticiones a http://lab.local/ se responden
desde ../lab (el build) mediante interceptación de Playwright.
Uso: python3 tools/navegador.py [salida_capturas]
"""
import mimetypes, pathlib, sys, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2] / 'lab'
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/capturas')
OUT.mkdir(parents=True, exist_ok=True)
BASE = 'http://lab.local/'

PAGES = [
    ('inicio', ''),
    ('estudio', 'estudio'),
    ('examen', 'examen'),
    ('nucleos', 'u/nucleos'),
    ('bromwich', 'u/bromwich'),
    ('numerico_edp', 'u/numerico_edp'),
    ('calor_ondas', 'u/calor_ondas'),
    ('transformada_l1', 'u/transformada_l1'),
    ('lebesgue', 'u/lebesgue'),
    ('ruta', 'ruta'),
    ('verificacion', 'verificacion'),
    ('pruebas', 'pruebas'),
    ('biblioteca', 'biblioteca'),
]


def serve(route):
    url = route.request.url
    rel = url[len(BASE):].split('#')[0].split('?')[0] or 'index.html'
    f = ROOT / rel
    if not f.is_file():
        route.fulfill(status=404, body='no')
        return
    ctype = mimetypes.guess_type(str(f))[0] or 'application/octet-stream'
    if f.suffix in ('.js', '.mjs'):
        ctype = 'text/javascript'
    route.fulfill(status=200, body=f.read_bytes(), headers={'content-type': ctype})


def main():
    report = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=1)
        ctx.route(BASE + '**', serve)
        ctx.route(lambda u: not u.startswith(BASE), lambda r: r.abort())
        for name, h in PAGES:
            page = ctx.new_page()
            errs = []
            page.on('console', lambda m, errs=errs: errs.append(m.text) if m.type == 'error' else None)
            page.on('requestfailed', lambda r, errs=errs: errs.append('fallo red: ' + r.url[:90]))
            page.on('pageerror', lambda e, errs=errs: errs.append('pageerror: ' + str(e)))
            page.goto(BASE + 'index.html#/' + h)
            page.wait_for_timeout(3500)
            fails = page.locator('.fail').all_inner_texts()
            katex_err = page.locator('.katex-error').count()
            text = page.inner_text('body')
            page.screenshot(path=str(OUT / f'{name}.png'), full_page=False)
            report[name] = {'errores': errs[:8], 'fallos': fails[:5], 'katex_error': katex_err, 'chars': len(text)}
            page.close()
        b.close()
    print(json.dumps(report, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
