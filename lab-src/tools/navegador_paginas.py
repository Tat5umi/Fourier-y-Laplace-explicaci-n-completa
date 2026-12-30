"""Revisa las páginas del sitio y la portada del laboratorio en Chromium headless: errores, fórmulas
sin componer, decimales con punto, fuentes no cargadas, peticiones a otros servidores y desborde horizontal.

No levanta servidor: responde desde el repo, y KaTeX desde node_modules.
Uso: python3 tools/navegador_paginas.py [carpeta_de_capturas]   (con carpeta, guarda además los PDF de impresión)
"""
import mimetypes, pathlib, re, sys
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
BASE = 'http://sitio.local/'
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
if OUT: OUT.mkdir(parents=True, exist_ok=True)
fuera = set()


def servir(route):
    url = route.request.url.split('#')[0].split('?')[0]
    cdn = re.match(r'https://cdn\.jsdelivr\.net/npm/katex@[\d.]+/(.*)', url)
    if cdn: f = RAIZ / 'lab-src/node_modules/katex' / cdn[1]
    elif url.startswith(BASE): f = RAIZ / (url[len(BASE):] or 'index.html')
    else: fuera.add(url); return route.abort()
    if f.is_dir(): f = f / 'index.html'
    if not f.is_file(): return route.fulfill(status=404, body='no')
    tipo = 'text/javascript' if f.suffix in ('.js', '.mjs') else mimetypes.guess_type(str(f))[0] or 'application/octet-stream'
    route.fulfill(status=200, body=f.read_bytes(), content_type=tipo, headers={'Access-Control-Allow-Origin': '*'})


malos = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for ancho in (1280, 390):
        for tema in ('light', 'dark'):
            ctx = b.new_context(viewport={'width': ancho, 'height': 900}, color_scheme=tema)
            ctx.route('**/*', servir)
            for pag in sorted(x.name for x in RAIZ.glob('*.html')) + ['lab/index.html']:
                pg = ctx.new_page(); errs = []
                pg.add_init_script("const f0=CanvasRenderingContext2D.prototype.fillText;window.__txt=new Set();CanvasRenderingContext2D.prototype.fillText=function(t,...a){__txt.add(String(t));return f0.call(this,t,...a);}")
                pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.on('response', lambda r: r.status >= 400 and errs.append(f'{r.status} {r.url}'))
                pg.goto(BASE + pag); pg.wait_for_timeout(1500)
                r = pg.evaluate("""async(pagina)=>{await document.fonts.ready;
                  const fuentes=[...document.fonts].filter(f=>f.status==='loaded'&&/STIX|Plex/.test(f.family)).length; // antes de tocar las hojas de estilo
                  dispatchEvent(new Event('beforeprint'));dispatchEvent(new Event('afterprint')); // dibuja también lo que está fuera de la vista
                  return{
                  fuentes,
                  fallidas:[...document.fonts].filter(f=>f.status==='error').map(f=>f.family),
                  katex:document.querySelectorAll('.katex').length, mal:document.querySelectorAll('.katex-error').length,
                  punto:pagina?[...[...document.querySelectorAll('.lab *,.katex')].filter(e=>e.matches('.katex')||!e.closest('.katex')).flatMap(e=>e.matches('.katex')?[e.querySelector('annotation')?.textContent||'']:[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data)),...__txt].flatMap(t=>t.match(/.{0,15}\\d\\.\\d.{0,5}/g)||[]).slice(0,5):[],
                  ancho:document.documentElement.scrollWidth}}""", not pag.startswith('lab/'))
                mal = errs or r['fallidas'] or r['mal'] or r['punto'] or r['fuentes'] < 2 or r['ancho'] > ancho
                malos += bool(mal)
                print('MAL' if mal else 'ok ', ancho, tema, pag, r, errs[:3])
                if OUT:
                    n = pag.replace('/', '_')[:-5]
                    pg.screenshot(path=str(OUT / f'{n}-{ancho}-{tema}.png'))
                    if ancho == 1280 and tema == 'dark' and 'lab' not in pag: pg.pdf(path=str(OUT / f'{n}.pdf'), format='A4')
                pg.close()
            ctx.close()
    b.close()
print('peticiones a otros servidores:', sorted(fuera) or 'ninguna')
sys.exit(1 if malos or fuera else 0)
