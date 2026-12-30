"""Comprueba los enlaces internos: páginas, anclas, unidades y resultados del laboratorio, archivos del README y de docs.
Los externos sólo se listan con --externos (no se visitan). Uso: python3 tools/enlaces.py [--externos]"""
import json, pathlib, re, sys, unicodedata
from urllib.parse import unquote

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CUR = json.loads((RAIZ / 'tools/obsidian/curriculo.json').read_text(encoding='utf8'))
ITEMS = {u['id']: {x['id'] for x in u['definitions'] + u['theorems'] + u.get('openProblems', [])} for u in CUR['units']}
APP = (RAIZ / 'lab-src/src/App.tsx').read_text(encoding='utf8')
RUTAS = {''} | set(re.findall(r"^  (\w+): \{ title:", APP, re.M))
externos, malos = set(), []


def slug(h):
    h = re.sub(r'[`*_]|\[([^\]]*)\]\([^)]*\)', lambda m: m[1] or '', h).strip().lower()
    return re.sub(r'\s', '-', ''.join(c for c in h if c in '-_ ' or unicodedata.category(c)[0] in 'LN'))


def anclas(f):
    t = f.read_text(encoding='utf8')
    ids = set(re.findall(r'\sid="([^"]+)"', t))
    if f.suffix == '.md': ids |= {slug(m) for m in re.findall(r'^#+ (.+)$', t, re.M)}
    return ids


def lab(h):
    h = h.lstrip('#/'); ruta, _, q = h.partition('?'); p = ruta.split('/')
    if p[0] not in RUTAS: return f'ruta desconocida {ruta}'
    if p[0] == 'u':
        if len(p) < 2 or p[1] not in ITEMS: return f'unidad desconocida {ruta}'
        v = re.search(r'ver=([\w-]+)', q)
        if v and v[1] not in ITEMS[p[1]]: return f'{p[1]} no tiene {v[1]}'


def mira(origen, href, base):
    if re.match(r'(https?:|mailto:|data:|javascript:)', href): externos.add((href, origen)); return
    ruta, _, h = unquote(href).partition('#')
    f = (base / ruta.split('?')[0]).resolve() if ruta else base / origen.name
    if ruta and f.is_dir(): f = f / 'index.html'
    if not f.exists(): malos.append((origen.name, href, 'no existe')); return
    if h and f == RAIZ / 'lab/index.html':
        e = lab(h)
        if e: malos.append((origen.name, href, e))
    elif h and f.suffix in ('.html', '.md') and h not in anclas(f): malos.append((origen.name, href, 'sin esa ancla'))


n = 0
for f in [*RAIZ.glob('*.html'), RAIZ / 'README.md', *(RAIZ / 'docs').glob('*.md')]:
    t = re.sub(r'```.*?```|<!--.*?-->', '', f.read_text(encoding='utf8'), flags=re.S)
    hs = re.findall(r'(?:href|src)="([^"$]+)"', re.sub(r'<script>.*?</script>', '', t, flags=re.S))
    if f.suffix == '.md': hs += re.findall(r'\]\(([^)\s]+)\)', re.sub(r'`[^`\n]*`|\$[^$\n]*\$', '', t))
    for h in hs: mira(f, h, f.parent); n += 1
for f in (RAIZ / 'lab-src/src').rglob('*.ts*'):
    t = f.read_text(encoding='utf8')
    for h in re.findall(r"""["'`(](#/[\w/?=-]*)["'`)]""", t):
        n += 1; e = lab(h)
        if e and not h.endswith(('/', '=')): malos.append((f.name, h, e))
    for h in re.findall(r"""["'`(](\.\./[\w-]+\.html(?:#[\w-]+)?)["'`)]""", t): mira(f, h, RAIZ / 'lab'); n += 1
print(n, 'enlaces internos,', len(malos), 'rotos'); [print('MAL', *m) for m in malos]
if '--externos' in sys.argv: [print(h, '←', o.name) for h, o in sorted(externos, key=str)]
sys.exit(1 if malos else 0)
