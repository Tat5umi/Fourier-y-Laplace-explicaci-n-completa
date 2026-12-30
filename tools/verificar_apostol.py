"""
Verificación independiente de las referencias a Apostol, *Análisis matemático* (fase XIII-F).

Uso: python3 -I tools/verificar_apostol.py TEXTO_DEL_PDF.txt REFS.json
- TEXTO_DEL_PDF.txt: texto extraído del PDF (no está en el repositorio: los libros no se suben).
- REFS.json: volcado de las referencias del currículo (lo genera tests/zz_refs del laboratorio).

Para cada referencia que nombra «teorema X.Y» o «definición X.Y», busca el enunciado en el texto,
calcula su página a partir de los encabezados de página y la compara con la página citada.
Imprime una línea por discrepancia y un resumen. No modifica nada.
"""
import json, re, sys

text = open(sys.argv[1], encoding='utf-8', errors='replace').read().split('\n')
refs = json.load(open(sys.argv[2]))

# Encabezados: «Título  NNN» (páginas impares) o «NNN  Título» (pares): sólo letras en el título.
T = r"[A-Za-zÁÉÍÓÚáéíóúñÑüÜ ,.;\-]{6,70}"
cand = []
for i, l in enumerate(text):
    s = l.strip()
    m = re.match(r'^(\d{1,3})\s{2,}(' + T + ')$', s) or re.match(r'^(' + T + r')\s{2,}(\d{1,3})$', s)
    if m:
        g = m.groups(); cand.append((i, int(g[0] if g[0].isdigit() else g[1])))
# Se acepta un encabezado si continúa la numeración (+1…+3) o si los dos siguientes la confirman.
acc, last = [], None
for k, (i, p) in enumerate(cand):
    nxt = [q for _, q in cand[k + 1:k + 3]]
    if (last is not None and 0 < p - last <= 3) or (len(nxt) == 2 and 0 < nxt[0] - p <= 2 and 0 < nxt[1] - nxt[0] <= 2):
        acc.append((i, p)); last = p
page_at = [None] * len(text)
j = 0
for i in range(len(text)):
    while j + 1 < len(acc) and acc[j + 1][0] <= i: j += 1
    page_at[i] = acc[j][1] if acc and acc[j][0] <= i else None

# Primeras páginas de capítulo: el número va al pie, en una línea sola. Sus líneas reciben ese número.
for i, l in enumerate(text):
    m = re.match(r'^\s*(\d{2,3})\s*$', l)
    if m and page_at[i] is not None and 1 <= int(m.group(1)) - page_at[i] <= 2:
        old, k = page_at[i], i
        # sólo las líneas desde la última línea que menciona el título de capítulo: se aproxima con
        # las 60 líneas anteriores (una página tiene ~45), sin pasar del encabezado anterior
        while k >= 0 and page_at[k] == old and i - k < 60: page_at[k] = int(m.group(1)); k -= 1

# Enunciados con el número destrozado por el OCR, localizados a mano (línea del texto, 0-indexada).
MANUAL = {('Definición', '3.32'): 3496, ('Teorema', '5.19'): 6127, ('Definición', '7.16'): 7940, ('Teorema', '10.16'): 13840}
# Enunciados que el OCR omitió: sólo se pueden verificar por el índice.
OMITTED = {('Teorema', '7.15')}

def find(kind, num):
    if (kind, num) in MANUAL: return [MANUAL[(kind, num)]]
    a, b = num.split('.')
    # el OCR a veces cambia el punto por una coma («Teorema 8,22») o daña la palabra («Deñnición»)
    pat = re.compile(r"^\s*\W{0,2}" + kind[:5] + r'\S{0,6}\s+' + a + r'\s*[.,]\s*' + b + r'\b')
    return [i for i, l in enumerate(text) if pat.match(l)]

def pages_of(spec):
    out = set()
    for part in re.split(r'[,;]\s*', str(spec)):
        m = re.match(r'(\d+)\s*[–-]\s*(\d+)', part)
        if m: out.update(range(int(m.group(1)), int(m.group(2)) + 1))
        elif part.strip().isdigit(): out.add(int(part))
    return out

checked = ok = 0
for r in refs:
    if r.get('book') != 'apostol_am': continue
    w = ', '.join(filter(None, (r.get('section'), r.get('result'))))
    for kind, word in (('Teorema', r'teoremas?'), ('Definición', r'definici[oó]n(?:es)?')):
        for m in re.finditer(word + r'\s+(\d+\.\d+)', w):
            num = m.group(1)
            checked += 1
            if (kind, num) in OMITTED:
                print(f'OMITIDO POR OCR {r["owner"]:27s} {kind} {num}  (sólo verificable por el índice; nivel declarado: {r.get("verified")})'); continue
            hits = find(kind, num)
            if not hits:
                print(f'NO ENCONTRADO  {r["owner"]:28s} {kind} {num}  (cita: {w})'); continue
            pg = {page_at[h] for h in hits if page_at[h]}
            cited = pages_of(r.get('page', ''))
            # tolerancia de una página: el enunciado puede empezar al pie de una y seguir en la otra
            if cited and not any(abs(p - c) <= 1 for p in pg for c in cited):
                print(f'PÁGINA         {r["owner"]:28s} {kind} {num}  citada {r.get("page")}  texto {sorted(pg)}')
            else:
                ok += 1
print(f'\n{checked} menciones de teoremas o definiciones de Apostol; {ok} encontradas en el texto con página compatible.')
