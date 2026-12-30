"""Recorre en Chromium headless todos los laboratorios y unidades (del build): errores, fórmulas sin componer,
decimales con punto a la vista y comillas rectas. Lo que el lector escribe, el código y los números de sección quedan fuera.

Uso: python3 tools/navegador_lab.py [carpeta]   (con carpeta, guarda capturas y los PDF de impresión de unas cuantas vistas)
"""
import json, mimetypes, pathlib, re, sys
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
BASE = 'http://sitio.local/'
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
if OUT: OUT.mkdir(parents=True, exist_ok=True)
IDS = re.findall(r"\{ id: '([a-z0-9_]+)', title: '", (RAIZ / 'lab-src/src/curriculum/graph.ts').read_text())
VISTAS = ['', 'ruta', 'biblioteca', 'constructor', 'verificacion', 'plano', 'edo', 'senales', 'convolucion', 'edp', 'incertidumbre', 'python', 'examen', 'hoy', 'formal', 'estudio', 'cuaderno', 'pruebas'] + ['u/' + i for i in IDS]
PDF = {'u/nucleos', 'u/muestreo', 'constructor', 'edp', 'senales', ''}
TEXTO = r"""()=>{const out=[];
 const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
 while(w.nextNode()){const e=w.currentNode.parentElement;if(e.closest('code,pre,style,script,.mathinput input,textarea'))continue;
   if(e.closest('.katex')&&!e.closest('annotation'))continue;
   const t=e.closest('annotation')?'':w.currentNode.data;
   for(const m of t.matchAll(/\d\.\d/g))out.push((e.closest('.block,article,section')?.querySelector('h2,h3,b')?.textContent||'').slice(0,25)+' » '+t.slice(Math.max(0,m.index-45),m.index+12));
   for(const m of t.matchAll(/.{0,15}["“”].{0,15}/g))out.push('comillas » '+m[0]);}
 for(const k of document.querySelectorAll('.katex-html')){const s=k.textContent;const m=s.match(/.{0,10}\d\.\d.{0,5}/);if(m)out.push('fórmula » '+m[0]);}
 return out}"""
REF = re.compile(r'(\)\*|— I 3|Introducción, I|§|teorema|cap[.í]|defin|propos|lema|secci|corolar|ecuaci|ejemplo|arXiv|ejercicio|Apostol|Boyce|deduce|doi|10\.\d{4}|\(3\.25|tabla|figura|versi|Mathlib|caracteriz|→)[^»]*$|\d\.\d+[–,y ]*\d*\.?\d*, \d*\.?\d*', re.I)


def servir(route):
    url = route.request.url.split('#')[0].split('?')[0]
    f = RAIZ / url[len(BASE):] if url.startswith(BASE) else None
    if not f or not f.is_file(): return route.fulfill(status=404, body='no') if f else route.abort()
    tipo = 'text/javascript' if f.suffix in ('.js', '.mjs') else mimetypes.guess_type(str(f))[0] or 'application/octet-stream'
    route.fulfill(status=200, body=f.read_bytes(), content_type=tipo)


malos = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, color_scheme='dark')
    ctx.route('**/*', servir)
    for v in VISTAS:
        pg = ctx.new_page(); errs = []; vistos = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + 'lab/index.html#/' + v); pg.wait_for_timeout(1500 if v.startswith('u/') else 3500)
        pestanas = pg.locator('.levels button').count() or 1
        for k in range(pestanas):
            if pestanas > 1: pg.locator('.levels button').nth(k).click(); pg.wait_for_timeout(1500)
            pg.evaluate("document.querySelectorAll('main details').forEach(d=>d.open=true)"); pg.wait_for_timeout(150)
            vistos += pg.evaluate(TEXTO)
            if pg.locator('.katex-error').count(): errs.append('fórmula sin componer')
            errs += pg.locator('.fail[role=alert]').all_inner_texts()
        vistos = sorted({t for t in vistos if not REF.search(t)})
        if errs or vistos: malos[v] = {'errores': errs[:3], 'texto': vistos[:12]}
        if OUT and v in PDF:
            n = v.replace('/', '_') or 'inicio'
            pg.goto('about:blank'); pg.goto(BASE + 'lab/index.html#/' + v); pg.wait_for_timeout(3500)
            pg.pdf(path=str(OUT / f'{n}.pdf'), format='A4', margin={k: '12mm' for k in ('top', 'bottom', 'left', 'right')})
            pg.screenshot(path=str(OUT / f'{n}.png'))
        pg.close()
    b.close()
print(len(VISTAS), 'vistas'); print(json.dumps(malos, ensure_ascii=False, indent=1))
sys.exit(1 if malos else 0)
