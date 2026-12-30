"""Interacciones concretas en Chromium headless (sin servidor; ver navegador.py)."""
import pathlib, sys, json
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from navegador import serve, BASE

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/capturas')
OUT.mkdir(parents=True, exist_ok=True)
log = {}


def shot(page, sel, name):
    el = page.locator(sel).first
    el.scroll_into_view_if_needed()
    page.wait_for_timeout(800)
    el.screenshot(path=str(OUT / f'{name}.png'))


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 412, 'height': 900})
    ctx.route(BASE + '**', serve)
    ctx.route(lambda u: not u.startswith(BASE), lambda r: r.abort())
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))

    # 1. Widgets nuevos
    for unit, exp in [('nucleos', 'Cuatro modos'), ('bromwich', 'ningún método gana'), ('numerico_edp', 'Estudio de convergencia en malla')]:
        page.goto(BASE + 'index.html#/u/' + unit)
        page.wait_for_timeout(3000)
        sec = page.locator('section.experiment', has_text=exp)
        log[f'widget_{unit}'] = {'n': sec.count(), 'texto': sec.first.inner_text()[:0] if sec.count() else None,
                                 'plots': sec.locator('.js-plotly-plot').count() if sec.count() else 0,
                                 'tablas': sec.locator('table').count() if sec.count() else 0}
        if sec.count():
            sec.first.scroll_into_view_if_needed(); page.wait_for_timeout(2500)
            sec.first.screenshot(path=str(OUT / f'widget_{unit}.png'))

    # 2. Modos de demostración en un teorema completo
    page.goto(BASE + 'index.html#/u/bromwich')
    page.wait_for_timeout(3000)
    card = page.locator('.theorem', has_text='Gaver').first
    if card.count() == 0:
        card = page.locator('article', has_text='Gaver').first
    log['modos_botones'] = page.get_by_role('button', name='Reconstrucción').count()
    btn = page.get_by_role('button', name='Reconstrucción').first
    if btn.count():
        btn.scroll_into_view_if_needed(); btn.click(); page.wait_for_timeout(800)
        box = btn.locator('xpath=ancestor::*[contains(@class,"thm") or contains(@class,"theorem") or self::article][1]')
        target = box if box.count() else page.locator('body')
        target.first.screenshot(path=str(OUT / 'reconstruccion.png'))
        log['reconstruccion_texto'] = target.first.inner_text()[:600]
    g = page.get_by_role('button', name='Guiado').first
    if g.count():
        g.click(); page.wait_for_timeout(600)
        log['guiado_ok'] = True

    # 3. Estudio: búsqueda
    page.goto(BASE + 'index.html#/estudio')
    page.wait_for_timeout(2500)
    inp = page.locator('input.search').first
    if inp.count():
        inp.fill('parseval'); page.wait_for_timeout(1200)
        log['busqueda_resultados'] = page.locator('main li, .hits li, ol li').count()
    page.screenshot(path=str(OUT / 'estudio_busqueda.png'), full_page=True)
    log['estudio_texto'] = page.inner_text('main')[:900] if page.locator('main').count() else page.inner_text('body')[:900]

    # 4. Examen acumulativo
    page.goto(BASE + 'index.html#/examen')
    page.wait_for_timeout(2500)
    acc = page.get_by_text('Evaluación acumulativa').first
    log['acumulativa'] = acc.count()
    if acc.count():
        acc.scroll_into_view_if_needed(); page.wait_for_timeout(500)
        page.screenshot(path=str(OUT / 'examen_acumulativa.png'))

    # 5. Diagnóstico y problemas abiertos
    page.goto(BASE + 'index.html#/u/nucleos')
    page.wait_for_timeout(3000)
    log['diagnostico'] = page.get_by_text('Diagnóstico').count()
    log['abiertos'] = page.locator('#sec-abiertos').count()
    if page.locator('#sec-abiertos').count():
        shot(page, '#sec-abiertos', 'abiertos')

    log['pageerrors'] = errs
    b.close()
print(json.dumps(log, ensure_ascii=False, indent=1))
