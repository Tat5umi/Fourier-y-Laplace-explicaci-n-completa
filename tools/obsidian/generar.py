#!/usr/bin/env python3
"""
Genera (o actualiza) la carpeta «Fourier y Laplace/» de la bóveda de Obsidian a partir del currículo.

    python3 tools/obsidian/generar.py --destino "/ruta/a/bóveda completa"      # escribe
    python3 tools/obsidian/generar.py --destino /tmp/prueba --simular          # sólo informa

Reglas que el script hace cumplir:
- sólo escribe dentro de «<destino>/Fourier y Laplace/»;
- nunca entra en «09 Mis notas/»;
- una nota nueva se crea completa; en una nota que ya existe sólo se reescribe lo que está entre
  <!-- AUTO:INICIO --> y <!-- AUTO:FIN -->. Si la nota existe sin esos marcadores, no se toca.
- un lienzo (.canvas) que ya existe no se toca; para regenerarlo, bórralo antes.
  (Las propiedades del encabezado sólo se escriben al crear la nota.)
- las fórmulas se escriben con las macros del sitio ya expandidas, para MathJax.

Fuentes: tools/obsidian/curriculo.json (lo exporta exportar.export.ts, e incluye el catálogo de la bibliografía),
bibliografia.bib (`npm run bibliografia`) y creditos.json (dónde está cada PDF; no va en el repo: vive en «90 Sistema/» de la bóveda).
"""
import json, os, re, sys, unicodedata
from collections import Counter, defaultdict
from urllib.parse import quote

AQUI = os.path.dirname(os.path.abspath(__file__))
CUR = json.load(open(os.path.join(AQUI, 'curriculo.json'), encoding='utf8'))
# Los nombres y carpetas de los PDF son privados: creditos.json está en .gitignore. Sin él, las fichas salen sin enlace al PDF.
_cred = os.path.join(AQUI, 'creditos.json')
HAY_CREDITOS = os.path.exists(_cred)
CRED = json.load(open(_cred, encoding='utf8')) if HAY_CREDITOS else {'_pdf': {}, '_carpeta': {}}
RAIZ_CARPETA = 'Fourier y Laplace'
# Carpeta personal del computador donde está la bóveda. No se guarda en el repo, que es público.
CASA = os.environ.get('FL_CASA', '').rstrip('/')
SITIO = 'https://tat5umi.github.io/Fourier-y-Laplace-explicaci-n-completa/'
LAB = SITIO + 'lab/#/u/'
REPO = 'https://github.com/Tat5umi/Fourier-y-Laplace-explicaci-n-completa'
INI, FIN = '<!-- AUTO:INICIO -->', '<!-- AUTO:FIN -->'
CARPETAS = ['00 Inicio', '01 Bloques', '02 Transformadas', '03 Conceptos', '04 Convenciones',
            '05 Bibliografía/Libros', '05 Bibliografía/Artículos', '05 Bibliografía/Citas por unidad',
            '06 Tipografía y estilo', '07 Decisiones', '08 Pendientes', '09 Mis notas', '90 Sistema']
ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']

# Macros del sitio (assets/common.js), expandidas para MathJax.
MACROS = {r'\sin': r'\operatorname{sen}', r'\sinh': r'\operatorname{senh}', r'\arcsin': r'\operatorname{arcsen}',
          r'\sinc': r'\operatorname{sinc}', r'\Res': r'\operatorname{Res}', r'\R': r'\mathbb{R}', r'\C': r'\mathbb{C}',
          r'\N': r'\mathbb{N}', r'\Z': r'\mathbb{Z}', r'\Lap': r'\mathcal{L}', r'\Fou': r'\mathcal{F}',
          r'\Real': r'\operatorname{Re}', r'\Imag': r'\operatorname{Im}', r'\dd': r'\mathop{}\!\mathrm{d}',
          r'\sgn': r'\operatorname{sgn}', r'\erfc': r'\operatorname{erfc}', r'\rect': r'\operatorname{rect}'}
_mac = re.compile(r'(\\(?:' + '|'.join(sorted((m[1:] for m in MACROS), key=len, reverse=True)) + r'))(?![A-Za-z])')
def expandir(tex): return _mac.sub(lambda m: MACROS[m.group(1)], tex)
def md(s): return expandir(s or '')

# ---------------------------------------------------------------- nombres
PROHIBIDOS = '*"\\/<>:|?#^[]'
def limpio(s):
    s = s.replace(': ', ' — ').replace(':', '–').replace('/', '–')
    s = ''.join('' if c in PROHIBIDOS else c for c in s)
    return re.sub(r'\s+', ' ', s).strip(' .')
def nombre(titulo): return 'FL - ' + limpio(titulo)
def enlace(titulo, alias=None):
    n = nombre(titulo)
    return f'[[{n}|{alias}]]' if alias else f'[[{n}]]'

UNIDADES = {u['id']: u for u in CUR['units']}
CONCEPTOS = {c['id']: c for c in CUR['concepts']}
# Los prerrequisitos salen de graph.ts (el grafo de conceptos), no de la lista de cada unidad.
for _u in CUR['units']: _u['prereqs'] = list(CONCEPTOS[_u['concept']]['prereqs'])
LIBROS = CUR['catalog']  # las obras del catálogo único (lab-src/src/curriculum/catalog.ts)
def t_unidad(u): return u['title']
def t_bloque(b): return f'Bloque {b} — {CUR["blocks"][b]}'
def t_libro(bid): return ' — '.join(x for x in (LIBROS[bid]['short'], LIBROS[bid]['title']) if x)
def t_citas(u): return f'Citas — {u["title"]}'
def t_def(d): return d['name']

# ---------------------------------------------------------------- utilidades de escritura
def frontmatter(props):
    out = ['---']
    for k, v in props.items():
        if v is None: continue
        if isinstance(v, list):
            out.append(f'{k}:' if v else f'{k}: []')
            out += [f'  - {json.dumps(x, ensure_ascii=False)}' for x in v]
        else: out.append(f'{k}: {json.dumps(v, ensure_ascii=False)}')
    out.append('---')
    return '\n'.join(out)

def nota(props, cuerpo_auto, cuerpo_libre='## Mis notas\n\n'):
    props = {**props, 'cssclasses': ['fourier-laplace']}
    return f'{frontmatter(props)}\n{INI}\n{cuerpo_auto.strip()}\n{FIN}\n\n{cuerpo_libre}'

NOTAS = {}  # ruta relativa -> contenido
def poner(ruta, contenido):
    assert not ruta.startswith('09 Mis notas'), ruta
    assert ruta not in NOTAS, f'nota duplicada: {ruta}'
    NOTAS[ruta] = contenido

def verif_resumen(refs):
    c = Counter(r['verified'] for r in refs)
    orden = ['texto', 'encabezados', 'indice', 'externa']
    return ', '.join(f'{k} {c[k]}' for k in orden if c[k]) or 'sin referencias'

def libros_de(refs): return sorted({r['book'] for r in refs if r['book'] != 'externa'})

def celda(s):
    """Texto apto para una celda de tabla de Obsidian: sin barras verticales sueltas."""
    s = md(s).replace('\n', ' ')
    return re.sub(r'\$(.+?)\$', lambda m: '$' + m.group(1).replace('|', r'\vert ') + '$', s).replace('|', '\\|') if '$' in s else s.replace('|', '\\|')

ESTADO_ES = {'completa': 'prueba completa', 'condicionada': 'condicionada', 'condensada': 'condensada', 'parcial': 'parcial', 'citado': 'citado (sin prueba aquí)', 'axioma': 'axioma'}

# ---------------------------------------------------------------- dependencias (grafo)
dependientes = defaultdict(list)
for u in CUR['units']:
    for p in u['prereqs']: dependientes[p].append(u['id'])
refs_unidad = {}
for u in CUR['units']:
    rs = list(u['refs']) + list(CONCEPTOS[u['concept']]['refs']) + [r for t in u['theorems'] for r in t['refs']]
    refs_unidad[u['id']] = rs

# Propiedad en texto plano (Obsidian no compone fórmulas en las propiedades); la fórmula va en el cuerpo.
# Sale del campo `convention` del currículo (convention.ts); no se escribe a mano.
def rotulo(c): return CUR['conventions'][c]['short'] if c in CUR['conventions'] else 'vale en las dos convenciones'
def convencion_unidad(u):
    if u['id'] in CUR['seriesUnits']: return 'coeficientes de serie (normalización escrita en la fórmula)'
    cs = Counter(x['convention'] for x in u['definitions'] + u['theorems'] if x['convention'])
    propias = [c for c in CUR['conventions'] if cs[c]]
    if propias: return '; '.join(rotulo(c) for c in propias)
    return rotulo('ambas') if cs else 'sin transformada de Fourier en sus definiciones ni resultados'

# ---------------------------------------------------------------- 01 Bloques: bloques y unidades
for b in ROMANOS:
    us = [u for u in CUR['units'] if u['block'] == b]
    filas = '\n'.join(f'- {enlace(t_unidad(u))} · {len(u["theorems"])} resultados' for u in us)
    cuerpo = f'# {t_bloque(b)}\n\n**Unidades del bloque ({len(us)}):**\n\n{filas}\n\nVolver al {enlace("Inicio")}.'
    poner(f'01 Bloques/{b}/{nombre(t_bloque(b))}.md', nota({'tipo': 'bloque', 'bloque': b, 'estado': 'generada', 'tags': ['fl/bloque', f'fl/bloque/{b}']}, cuerpo))

for u in CUR['units']:
    c = CONCEPTOS[u['concept']]; rs = refs_unidad[u['id']]
    st = Counter(t['status'] for t in u['theorems'])
    estado = f'{len(u["theorems"])} resultados: ' + ', '.join(f'{n} {ESTADO_ES.get(k, k)}' for k, n in st.most_common())
    pre = '\n'.join(f'- {enlace(t_unidad(UNIDADES[p]))}' for p in u['prereqs']) or '- (ninguno: es un punto de partida)'
    hab = '\n'.join(f'- {enlace(t_unidad(UNIDADES[d]))}' for d in dependientes[u['id']]) or '- (ninguna unidad depende de esta)'
    defs = '\n'.join(f'- {enlace(t_def(d))}' for d in u['definitions']) or '- (sin definiciones propias)'
    res = '\n'.join(f'- {md(t["name"])} — {ESTADO_ES.get(t["status"], t["status"])}' + (' · en Mathlib' if t['formal'] == 'mathlib' else ' · Mathlib, otra versión' if t['formal'] == 'mathlib-parcial' else '') + (f' · {rotulo(t["convention"])}' if t['convention'] else '') for t in u['theorems'])
    ESTADO_AB = {'abierto': 'abierto', 'anunciado': 'demostración anunciada, sin comprobación independiente conocida'}
    abiertos = ''.join(f'\n\n### {md(o["title"])}\n{md(o["statement"])}\n\n**Qué se sabe.** {md(o["known"])}\n\n**Estado ({"-".join(reversed(o["status"]["checked"].split("-")))}): {ESTADO_AB[o["status"]["state"]]}.** {md(o["status"]["note"])}' for o in u['openProblems'])
    if abiertos: abiertos = '\n\n## Problemas abiertos' + abiertos
    libs = libros_de(rs)
    cuerpo = f'''# {u["title"]}

{md(c["summary"])}

**Bloque:** {enlace(t_bloque(u["block"]))} · **En el sitio:** [abrir la unidad]({LAB}{u["id"]}) · **Citas:** {enlace(t_citas(u))}

**Convención de Fourier:** {convencion_unidad(u)} ({enlace("Convenciones de Fourier", "tabla")})

## Prerrequisitos
{pre}

## Habilita
{hab}

## Definiciones
{defs}

## Resultados
{res}{abiertos}

## Libros que la cubren
{chr(10).join(f"- {enlace(t_libro(b))}" for b in libs) or "- (sólo fuentes externas)"}

Verificación de las referencias: {verif_resumen(rs)}.'''
    props = {'tipo': 'unidad', 'bloque': u['block'], 'unidad': u['id'], 'convención': convencion_unidad(u),
             'libros': [enlace(t_libro(b)) for b in libs], 'verificación': verif_resumen(rs), 'estado': estado, 'url': LAB + u['id'],
             'aliases': [u['title']], 'tags': ['fl/unidad', f'fl/bloque/{u["block"]}']}
    poner(f'01 Bloques/{u["block"]}/{nombre(t_unidad(u))}.md', nota(props, cuerpo))

    # 05 Citas por unidad
    filas = []
    def fila(dueno, r):
        libro = enlace(t_libro(r['book'])) if r['book'] != 'externa' else celda((r.get('citation') or '').split(',')[0])
        filas.append(f'| {celda(dueno)} | {libro} | {celda(r["section"] or "—")} | {celda(r["result"] or "—")} | {r.get("page") or "—"} | {r["verified"]} | {r.get("support") or "—"} |')
    for r in list(u['refs']) + list(c['refs']): fila('unidad', r)
    for t in u['theorems']:
        for r in t['refs']: fila(t['name'], r)
    for o in u['openProblems']:
        for r in o['refs']: fila(o['title'], r)
    tabla = '| En el laboratorio | Fuente | Sección | Resultado citado | Página | Verificación | Apoyo |\n|---|---|---|---|---|---|---|\n' + '\n'.join(filas)
    cuerpo = f'# {t_citas(u)}\n\nUnidad: {enlace(t_unidad(u))}\n\n{tabla}\n\n«Verificación» dice dónde se comprobó la cita (texto del PDF, índice, encabezados o fuente externa); «apoyo», qué hace la fuente con el enunciado (demuestra, deriva, enuncia, menciona, define, ejercicio).'
    poner(f'05 Bibliografía/Citas por unidad/{nombre(t_citas(u))}.md', nota({'tipo': 'citas', 'bloque': u['block'], 'unidad': u['id'], 'verificación': verif_resumen(rs), 'tags': ['fl/citas']}, cuerpo))

    # 03 Conceptos: una nota por definición
    for d in u['definitions']:
        cuerpo = f'# {md(d["name"])}\n\nDefinición de la unidad {enlace(t_unidad(u))}. [Ver en el sitio]({LAB}{u["id"]}?ver={d["id"]})' + (f'\n\n**Convención de Fourier:** {rotulo(d["convention"])} ({enlace("Convenciones de Fourier", "tabla")})' if d['convention'] else '')
        poner(f'03 Conceptos/{nombre(t_def(d))}.md', nota({'tipo': 'concepto', 'bloque': u['block'], 'unidad': u['id'], 'url': f'{LAB}{u["id"]}?ver={d["id"]}', 'tags': ['fl/concepto']}, cuerpo))

# ---------------------------------------------------------------- 05 Libros
cita_por_libro = defaultdict(Counter)
for u in CUR['units']:
    for r in refs_unidad[u['id']]:
        if r['book'] != 'externa': cita_por_libro[r['book']][u['id']] += 1
for bid, b in LIBROS.items():
    pdf = CRED['_pdf'].get(bid); carpeta = CRED['_carpeta'].get(bid)
    # Ruta comprobada en el computador (bytes exactos del nombre); si no, se dice que falta.
    if carpeta and CASA: abrir = f'[abrir el PDF](file://{quote(carpeta.replace("~", CASA, 1) + "/" + pdf)}) (en `{carpeta.replace("~", CASA, 1)}`)'
    else: abrir = f'en `{carpeta}`' if carpeta else 'sin localizar en el computador'
    sv = '' if b['checked'] else ' (sin verificar)'
    def dato(k): return b[k] + sv if b.get(k) else 'sin verificar'
    autor = ', '.join(b['authors'][:-1]) + ' y ' + b['authors'][-1] if len(b['authors']) > 1 else (b['authors'] or ['sin verificar'])[0]
    if b.get('collaborator'): autor += f' (con {b["collaborator"]})'
    datos = [f'- **Autor:** {autor}', f'- **Título:** *{b["title"]}*',
             f'- **Edición:** {dato("edition")}', f'- **Editorial:** {dato("publisher")}',
             f'- **Año:** {dato("year") if b.get("year") else b.get("yearNote", "sin verificar")}' + (f' (reimpresión: {b["reprint"]})' if b.get('reprint') else ''),
             f'- **ISBN:** {dato("isbn")}']
    if b.get('series'): datos.append(f'- **Serie:** {b["series"]}')
    if b.get('note'): datos.append(f'- **Nota:** {b["note"]}')
    datos.append(f'- **De dónde salen estos datos:** {b["source"]}')
    usos = cita_por_libro[bid]
    lista = '\n'.join(f'- {enlace(t_unidad(UNIDADES[k]))} · {n} cita{"s" if n != 1 else ""}' for k, n in sorted(usos.items(), key=lambda x: -x[1])) or '- Ninguna unidad lo cita.'
    tipo_obra = b['kind']
    conv_libro = b.get('convention', {'short': 'sin verificar', 'detail': 'sin verificar'})
    cuerpo = f'''# {t_libro(bid)}

## Datos
{chr(10).join(datos)}

## Acceso
- **Tipo de acceso:** {b["access"]}. {b.get("accessNote", "")}
- **Archivo:** `{pdf or "sin localizar"}` · {abrir}.
- **Desfase entre página impresa y página del PDF:** {b.get("pageOffset", "sin verificar")}

## Convención de Fourier
{md(conv_libro["detail"])}

## Unidades que lo citan
{lista}'''
    props = {'tipo': 'libro', 'obra': tipo_obra, 'libros': [b['title']], 'verificación': b['access'], 'convención': conv_libro['short'],
             'estado': 'datos editoriales comprobados' if b['checked'] and b.get('year') else 'datos incompletos', 'url': None, 'tags': ['fl/libro', f'fl/obra/{tipo_obra}']}
    poner(f'05 Bibliografía/Libros/{nombre(t_libro(bid))}.md', nota(props, cuerpo))

# ---------------------------------------------------------------- 05 Artículos (fuentes externas)
for key, txt in CUR['external'].items():
    titulo = limpio(txt.split(',')[0] + ' — ' + key)
    r = CUR['externalRecords'].get(key)
    if r:
        enl = f'[{r["doi"]}](https://doi.org/{r["doi"]})' if r.get('doi') else f'no tiene en el registro; [ver la ficha]({r["url"]})'
        ficha = f'- **Ficha:** comprobada en {r["registro"]} ({r["fecha"]}).\n- **DOI:** {enl}'
    else: ficha = '- **Ficha:** sin comprobar.\n- **DOI:** sin verificar.'
    cuerpo = f'# {txt.split(",")[0]} ({key})\n\n{md(txt)}\n\n{ficha}\n- **Contenido:** no leído; lo que el sitio le atribuye no está comprobado contra el texto.'
    poner(f'05 Bibliografía/Artículos/{nombre(titulo)}.md', nota({'tipo': 'fuente externa', 'verificación': 'externa: contenido no leído', 'estado': 'ficha comprobada' if r else 'ficha sin comprobar', 'tags': ['fl/externa']}, cuerpo))

# ---------------------------------------------------------------- 05 bibliografia.bib (copia de la del repo)
NOTAS['05 Bibliografía/bibliografia.bib'] = open(os.path.join(AQUI, '..', '..', 'bibliografia.bib'), encoding='utf8').read()

# ---------------------------------------------------------------- 02 Transformadas
TRANSF = [
    ('Series de Fourier', 'series.html', ['fourier_l2', 'nucleos', 'densidad', 'hilbert']),
    ('Transformada de Fourier', 'fourier.html', ['transformada_l1', 'plancherel', 'distribuciones', 'dft', 'muestreo']),
    ('Transformada de Laplace', 'laplace.html', ['laplace_def', 'laplace_prop', 'laplace_edo', 'bromwich']),
    ('Transformada Z', 'transformada-z.html', []),
]
for titulo, pagina, us in TRANSF:
    lista = '\n'.join(f'- {enlace(t_unidad(UNIDADES[x]))}' for x in us) or '- El laboratorio todavía no tiene una unidad propia de la transformada Z.'
    cuerpo = f'# {titulo}\n\n- **Página del sitio:** [{pagina}]({SITIO}{pagina})\n- **Convenciones:** {enlace("Convenciones de Fourier")}\n\n## Unidades del laboratorio\n{lista}'
    poner(f'02 Transformadas/{nombre(titulo)}.md', nota({'tipo': 'transformada', 'url': SITIO + pagina, 'tags': ['fl/transformada']}, cuerpo))

# ---------------------------------------------------------------- 04 Convenciones
conv = r'''# Convenciones de Fourier

El sitio usa dos convenciones. No es un error, pero cada fórmula debe decir cuál usa.

| Dónde | Transformada | Inversa |
|---|---|---|
| Páginas (`fourier.html`) | $\hat f(\omega)=\int f(t)e^{-i\omega t}\,\mathrm{d}t$ | $f(t)=\frac{1}{2\pi}\int\hat f(\omega)e^{i\omega t}\,\mathrm{d}\omega$ |
| Laboratorio (bloque VI), Stein–Shakarchi, Osgood, Mathlib | $\hat f(\xi)=\int f(x)e^{-2\pi i x\xi}\,\mathrm{d}x$ | $f(x)=\int\hat f(\xi)e^{2\pi i x\xi}\,\mathrm{d}\xi$ |

## Conversión
Con $\omega=2\pi\xi$: $\hat f_{\omega}(\omega)=\hat f_{\xi}\!\left(\frac{\omega}{2\pi}\right)$. El factor $\frac{1}{2\pi}$ de la inversa en $\omega$ sale de $\mathrm{d}\xi=\frac{\mathrm{d}\omega}{2\pi}$.
Plancherel cambia de forma: $\int|\hat f_\xi|^2\,\mathrm{d}\xi=\int|f|^2$, pero $\int|\hat f_\omega|^2\,\mathrm{d}\omega=2\pi\int|f|^2$.
Está demostrado en el laboratorio: [Las dos convenciones](''' + LAB + 'plancherel?ver=pl-convenciones' + r''').

## Libros (sólo lo comprobado en el texto)
- Stein–Shakarchi, Osgood: frecuencia ordinaria.
- Brigham §2.1: frecuencia ordinaria, con $j$ en vez de $i$.
- Oppenheim §4.1 (con $j$), Strauss §12.3 (la llama $k$) y Apostol, *Análisis*, §11.19: frecuencia angular, con $\frac{1}{2\pi}$ en la inversa.
- Marsden §10.8: frecuencia angular, pero con $\frac{1}{2\pi}$ en la **directa**: su $\hat f$ es la de las páginas dividida por $2\pi$.
- Körner: sin comprobar; la copia no incluye la parte de transformadas.

## Inventario del laboratorio
La marca se refiere al enunciado; si en él no aparece ninguna transformada, a su demostración.

''' + '\n'.join(f'- **{rotulo(c)[0].upper() + rotulo(c)[1:]}:** ' + '; '.join(
    f'[{md(x["name"])}]({LAB}{u["id"]}?ver={x["id"]})' for u in CUR['units'] for x in u['definitions'] + u['theorems'] if x['convention'] == c) + '.'
    for c in [*CUR['conventions'], 'ambas']) + '\n\nDecisión tomada: ' + enlace('Decisiones') + '.'
poner(f'04 Convenciones/{nombre("Convenciones de Fourier")}.md', nota({'tipo': 'convención', 'convención': 'ambas', 'tags': ['fl/convencion']}, conv))

# ---------------------------------------------------------------- 06, 07, 08
tipo = r'''# Tipografía y estilo

Estado del sitio (auditoría de la fase 1, 30 de diciembre de 2026):

- **Texto:** STIX Two Text. **Interfaz:** IBM Plex Sans. **Fórmulas:** fuentes de KaTeX.
- **Cuerpo:** 18 px/1,7 en las páginas y 17 px/1,6 en el laboratorio. Los tokens están duplicados entre `assets/style.css` y `lab-src/src/ui/lab.css`.
- **KaTeX:** la misma versión y las mismas macros en las páginas y en el laboratorio; `\sin` se compone «sen».
- **Tamaños mínimos:** rótulos de 11 px en `common.js` y `Plot.tsx`; 22 tamaños por debajo de 0,8rem en `lab.css`.
- **Contraste:** `--muted` sobre `--paper` en el laboratorio da 4,28:1 (AA pide 4,5:1).

En esta bóveda las notas usan la clase `fourier-laplace`; el estilo está en ''' + enlace('Sistema') + '.'
poner(f'06 Tipografía y estilo/{nombre("Tipografía y estilo")}.md', nota({'tipo': 'estilo', 'tags': ['fl/estilo']}, tipo))
dec = '''# Decisiones

| Decisión | Opciones | Estado |
|---|---|---|
| Convención de Fourier | marcar cada fórmula (elegida) · unificar | hecho: páginas y laboratorio |
| `\\sin` como «sen» | sí · no | sí: hecho con una macro común |
| Catálogo único de bibliografía | `catalog.ts` del que se generan books.ts, bibliografia.html, README, .bib y estas fichas | hecho |
| Propiedades de las notas | sólo al crear (actual) · que el script también las actualice | pendiente |
| Estilo CSS en Obsidian | copiar el snippet a `.obsidian/snippets` | copiado; se activa en Ajustes → Apariencia |
'''
poner(f'07 Decisiones/{nombre("Decisiones")}.md', nota({'tipo': 'decisiones', 'estado': 'abierto', 'tags': ['fl/decision']}, dec))
pend = '''# Pendientes (de la auditoría de la fase 1)

- [ ] Apostol, *Teoría analítica de los números* y *Calculus* II: citados de memoria en `bibliografia.html`; verificar o marcar como externos.
- [x] Marsden–Hoffman: corregido a 1998, Addison-Wesley Iberoamericana.
- [ ] Schiff: año y serie sin verificar.
- [x] `fourier.html:39`: quitado Kreyszig (su transformada de Fourier está en el vol. 2).
- [x] Boyce: citas `texto` ajustadas a las páginas leídas; las demás van por el índice.
- [x] Marsden, `den-arzela`: sus páginas constan como leídas por OCR; falta releerlas con el PDF.
- [x] README: son 29 obras en 24 fichas (una es de notas de clase); las cuenta el catálogo.
- [x] Completar el año y la editorial en el catálogo (ver las fichas de libro).
- [ ] Fuentes externas: separar «consultada» de «no comprobada»; DOI sólo si se verifican.
- [x] Inventario de convenciones fórmula por fórmula en las páginas y el laboratorio.
- [ ] Tipografía: tokens comunes, mínimo de 12 px, contraste AA, impresión.
- [ ] Mover a una carpeta estable los 11 PDF que están en `Downloads/Books`; si se mueven, cambiar `_carpeta` en `90 Sistema/creditos.json` y regenerar.
'''
poner(f'08 Pendientes/{nombre("Pendientes")}.md', nota({'tipo': 'pendientes', 'estado': 'abierto', 'tags': ['fl/pendiente']}, pend))

# ---------------------------------------------------------------- 90 Sistema + CSS + inicio + canvas
css = '''/* Fourier y Laplace: sólo afecta a notas con cssclasses: [fourier-laplace] */
.fourier-laplace {
  --fl-serif: "STIX Two Text", "STIX Two Math", Cambria, Georgia, serif;
  --fl-sans: "IBM Plex Sans", system-ui, sans-serif;
}
.fourier-laplace.markdown-preview-view,
.fourier-laplace .markdown-preview-view,
.fourier-laplace.markdown-source-view.mod-cm6 .cm-content { font-family: var(--fl-serif); line-height: 1.65; }
.fourier-laplace .markdown-preview-sizer,
.fourier-laplace.markdown-source-view .cm-sizer { max-width: 70ch; }
.fourier-laplace table { font-family: var(--fl-sans); font-size: 0.88em; }
.fourier-laplace mjx-container { font-size: 1.04em; }
.fourier-laplace .metadata-container { font-family: var(--fl-sans); }
'''
NOTAS['90 Sistema/fourier-laplace.css'] = css
sistema = f'''# Sistema

Esta carpeta se genera con `tools/obsidian/generar.py` en el [repositorio]({REPO}) (rama `editorial/obsidian`).

- El script sólo reescribe lo que está entre los marcadores `AUTO:INICIO` y `AUTO:FIN`. Lo que escribas fuera de ellos (por ejemplo, bajo «Mis notas») se conserva.
- Nunca toca `09 Mis notas`, ni un lienzo que ya exista: para regenerar el mapa, bórralo antes.
- Las propiedades del encabezado se escriben sólo al crear cada nota.
- Las fórmulas usan las macros del sitio ya expandidas, porque Obsidian usa MathJax.

## El grafo
Los prerrequisitos son enlaces reales entre notas, tomados de `graph.ts`, así que la vista de grafo de Obsidian muestra el mapa de dependencias del laboratorio.

- **Filtro para ver sólo este proyecto:** `path:"Fourier y Laplace"`. Es global: bórralo para volver a ver Real Analysis Lab.
- **Grupos de color:** ámbar, bloques; azul, unidades; verde, conceptos; rosa, transformadas; violeta, libros; gris, citas.
- **Grafo local:** en una unidad, con profundidad 2, muestra sus prerrequisitos y lo que habilita.
- **Lienzo ordenado:** el mapa por bloques está en {enlace("Mapa de dependencias")}.

## Estilo
`fourier-laplace.css` se limita a `cssclasses: [fourier-laplace]`. Hay una copia en `.obsidian/snippets/`; se activa en Ajustes → Apariencia → Fragmentos CSS.
'''
poner(f'90 Sistema/{nombre("Sistema")}.md', nota({'tipo': 'sistema', 'tags': ['fl/sistema']}, sistema))

total_t = sum(len(u['theorems']) for u in CUR['units'])
inicio = f'''# Fourier y Laplace

Mapa de trabajo del sitio [Fourier y Laplace]({SITIO}) y de su [laboratorio]({SITIO}lab/). El contenido completo vive en el [repositorio]({REPO}); aquí hay resúmenes y enlaces.

- **{len(CUR["units"])} unidades** en 11 bloques, con {total_t} resultados.
- **Mapa de dependencias:** {enlace("Mapa de dependencias")} (lienzo) o la vista de grafo (ver {enlace("Sistema")}).

## Bloques
{chr(10).join(f"- {enlace(t_bloque(b))}" for b in ROMANOS)}

## Transformadas
{chr(10).join(f"- {enlace(t)}" for t, _, _ in TRANSF)}

## Bibliografía, convenciones y estilo
- Libros: carpeta `05 Bibliografía/Libros` · {enlace("Convenciones de Fourier")} · {enlace("Tipografía y estilo")}
- {enlace("Decisiones")} · {enlace("Pendientes")}
'''
poner(f'00 Inicio/{nombre("Inicio")}.md', nota({'tipo': 'inicio', 'tags': ['fl/inicio']}, inicio))

# Lienzo: columnas por nivel topológico, filas ordenadas por bloque; flechas prerrequisito → unidad
nivel = {}
def niv(x):
    if x not in nivel: nivel[x] = 0 if not UNIDADES[x]['prereqs'] else 1 + max(niv(p) for p in UNIDADES[x]['prereqs'])
    return nivel[x]
for x in UNIDADES: niv(x)
COLOR = {'I': '1', 'II': '1', 'III': '2', 'IV': '2', 'V': '3', 'VI': '4', 'VII': '3', 'VIII': '5', 'IX': '6', 'X': '6', 'XI': '4'}
cols = defaultdict(list)
for x in UNIDADES: cols[nivel[x]].append(x)
nodos, aristas = [], []
for n, xs in cols.items():
    xs.sort(key=lambda x: (ROMANOS.index(UNIDADES[x]['block']), UNIDADES[x]['title']))
    for i, x in enumerate(xs):
        u = UNIDADES[x]
        nodos.append({'id': x, 'type': 'file', 'file': f'{RAIZ_CARPETA}/01 Bloques/{u["block"]}/{nombre(t_unidad(u))}.md', 'x': n * 420, 'y': i * 140, 'width': 340, 'height': 100, 'color': COLOR[u['block']]})
for x, u in UNIDADES.items():
    for p in u['prereqs']: aristas.append({'id': f'{p}->{x}', 'fromNode': p, 'fromSide': 'right', 'toNode': x, 'toSide': 'left'})
NOTAS[f'00 Inicio/{nombre("Mapa de dependencias")}.canvas'] = json.dumps({'nodes': nodos, 'edges': aristas}, ensure_ascii=False, indent=1)

# ---------------------------------------------------------------- comprobaciones internas
def objetivos():
    t = set()
    for ruta in NOTAS:
        if ruta.endswith('.md'): t.add(os.path.basename(ruta)[:-3])
        if ruta.endswith('.canvas'): t.add(os.path.basename(ruta)[:-7])
    return t
def comprobar():
    existen = objetivos(); rotos = []
    for ruta, txt in NOTAS.items():
        for m in re.finditer(r'\[\[([^\]|#]+)', txt):
            if m.group(1) not in existen: rotos.append((ruta, m.group(1)))
    nombres = Counter(os.path.basename(r).lower() for r in NOTAS)
    dup = [n for n, k in nombres.items() if k > 1]
    return rotos, dup

# ---------------------------------------------------------------- escritura
def escribir(destino, simular):
    base = os.path.join(destino, RAIZ_CARPETA)
    creadas = actualizadas = iguales = saltadas = 0
    for c in CARPETAS:
        if not simular: os.makedirs(os.path.join(base, c), exist_ok=True)
    for ruta, txt in sorted(NOTAS.items()):
        p = os.path.realpath(os.path.join(base, ruta))
        assert p.startswith(os.path.realpath(base) + os.sep), p
        assert '/09 Mis notas/' not in p
        if not os.path.exists(p):
            creadas += 1
            if not simular:
                os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf8').write(txt)
            continue
        viejo = open(p, encoding='utf8').read()
        if not ruta.endswith('.md'):
            # .bib y .css se reemplazan sólo si son generados; un lienzo que ya existe no se toca (puede estar reordenado a mano)
            if viejo == txt: iguales += 1
            elif viejo.startswith('% Generado') or viejo.startswith('/* Fourier y Laplace'):
                actualizadas += 1
                if not simular: open(p, 'w', encoding='utf8').write(txt)
            else: saltadas += 1
            continue
        if INI not in viejo or FIN not in viejo: saltadas += 1; continue
        nuevo_auto = txt[txt.index(INI):txt.index(FIN) + len(FIN)]
        nuevo = viejo[:viejo.index(INI)] + nuevo_auto + viejo[viejo.index(FIN) + len(FIN):]
        if nuevo == viejo: iguales += 1
        else:
            actualizadas += 1
            if not simular: open(p, 'w', encoding='utf8').write(nuevo)
    return creadas, actualizadas, iguales, saltadas

if __name__ == '__main__':
    rotos, dup = comprobar()
    if rotos: print('ENLACES ROTOS:', rotos[:20]); sys.exit(1)
    if dup: print('NOMBRES REPETIDOS:', dup); sys.exit(1)
    if '--destino' not in sys.argv:
        print(f'{len(NOTAS)} archivos generados en memoria; 0 enlaces rotos. Usa --destino para escribir.'); sys.exit(0)
    d = sys.argv[sys.argv.index('--destino') + 1]
    c, a, i, s = escribir(d, '--simular' in sys.argv)
    print(f'{len(NOTAS)} archivos: {c} nuevos, {a} actualizados, {i} sin cambios, {s} no tocados.' + (' (simulación)' if '--simular' in sys.argv else ''))
