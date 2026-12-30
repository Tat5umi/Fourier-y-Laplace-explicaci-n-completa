"""
Verificación de páginas y de demostraciones para las referencias que no son de Apostol (fase XIV-B).

Uso: python3 -I tools/verificar_paginas.py LIBRO TEXTO.txt REFS.json [--volcar]
- TEXTO.txt: `pdftotext -layout` del PDF (páginas separadas por \\f). Los PDF no están en el repositorio.
- REFS.json: referencias del currículo (id, book, section, result, page, ...).

Para cada referencia del LIBRO con página:
 1. traduce página impresa → página del PDF con los números de página detectados en las cabeceras y pies
    (desplazamiento local por votación: los libros cambian de desplazamiento entre partes);
 2. busca en las páginas citadas (±1) cada rótulo de `section` y `result` («teorema 4.1», «lema 5.1», «§2.3», ...);
 3. busca un marcador de demostración (Proof, Demostración, Prueba, ∎, □, ■, Q.E.D.).
No decide nada por sí sola: separa lo comprobado de lo que hay que mirar a mano. No modifica nada.
"""
import json, re, sys
from collections import Counter

book, txt, refs_path = sys.argv[1], sys.argv[2], sys.argv[3]
dump = '--volcar' in sys.argv
LIG = {'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl'}
raw = open(txt, encoding='utf-8', errors='replace').read()
for a, b in LIG.items(): raw = raw.replace(a, b)
pages = raw.split('\f')
refs = [r for r in json.load(open(refs_path)) if r['book'] == book]

# ---- 1. números de página impresos
NUM = re.compile(r'^\s*(\d{1,4})\s*$')
EDGE = re.compile(r'^\s*(\d{1,4})\s{2,}\S|\S\s{2,}(\d{1,4})\s*$')
det = {}
for i, p in enumerate(pages):
    lines = [l for l in p.split('\n') if l.strip()]
    for l in lines[:3] + lines[-3:]:
        # cabecera de dos páginas enfrentadas en una sola página del PDF («64  TÍTULO ...  TÍTULO  65»)
        two = re.match(r'^\s*(\d{1,4})\s{2,}\S.*\S\s{2,}(\d{1,4})\s*$', l)
        if two and int(two.group(2)) == int(two.group(1)) + 1:
            det.setdefault(i, []).extend([int(two.group(1)), int(two.group(2))]); continue
        m = NUM.match(l) or EDGE.search(l)
        if m:
            n = int(next(g for g in m.groups() if g))
            if 0 < n < 1500: det.setdefault(i, []).append(n)
# en las páginas dobles, el desplazamiento se mide con la página izquierda
offs = {i: [i - min(ns)] if len(ns) >= 2 and max(ns) - min(ns) == 1 else [i - n for n in ns] for i, ns in det.items()}

def offset_near(i, w=12):
    c = Counter(o for j in range(i - w, i + w + 1) for o in offs.get(j, []))
    return c.most_common(1)[0][0] if c else None

# Libros escaneados a dos páginas por hoja: correspondencia explícita, comprobada en las cabeceras.
# Churchill: la hoja i del PDF contiene las páginas 2i−16 y 2i−15 (comprobado en i = 20, 32, 71, 137).
TWO_UP = {'churchill': lambda p: (p + 16) // 2}

def pdf_index(printed):
    if book in TWO_UP: return TWO_UP[book](printed)
    exact = [i for i, ns in det.items() if printed in ns and offset_near(i) in (i - printed, i - printed + 1)]
    if exact: return exact[0]
    # sin número detectado en esa página: desplazamiento vecino
    guess = None
    for i in range(len(pages)):
        o = offset_near(i)
        if o is not None and abs(i - (printed + o)) <= 2: guess = printed + o; break
    if guess is None or guess >= len(pages): return None
    return guess

def page_range(spec):
    out = []
    for part in re.split(r'\s*(?:,|;| y )\s*', str(spec)):
        m = re.match(r'(\d+)\s*[–-]\s*(\d+)', part)
        if m: out += list(range(int(m.group(1)), int(m.group(2)) + 1))
        elif part.strip().isdigit(): out.append(int(part))
    return out

# ---- 2. rótulos
KIND = {'teorema': r'(?:Theorem|Teorema|TEOREMA|THEOREM)', 'teoremas': r'(?:Theorem|Teorema|TEOREMA|THEOREM)',
        'lema': r'(?:Lemma|Lema|LEMMA|LEMA)', 'corolario': r'(?:Corollary|Corolario|COROLLARY|COROLARIO)', 'corolarios': r'(?:Corollary|Corolario)',
        'proposición': r'(?:Proposition|Proposición|PROPOSITION)', 'definición': r'(?:Definition|Definición|DEFINITION|DEFINICIÓN)',
        'ejemplo': r'(?:Example|Ejemplo|EXAMPLE|EJEMPLO)', 'ejemplos': r'(?:Example|Ejemplo|EXAMPLE|EJEMPLO)'}
def labels(where):
    out = []
    for m in re.finditer(r'(teoremas?|lema|corolarios?|proposición|definición|ejemplos?)\s+([\d.]+)(?:\s*(?:–|y)\s*([\d.]+))?', where):
        for num in [m.group(2), m.group(3)]:
            if num:
                num = num.rstrip('.')
                out.append((f'{m.group(1)} {num}', re.compile(KIND[m.group(1)] + r'\s*' + re.escape(num) + r'(?!\d)')))
    for m in re.finditer(r'§\s*([\d.]+)', where):
        num = m.group(1).rstrip('.')
        out.append((f'§{num}', re.compile(r'(?:^|\n|\s{3})\s*(?:§\s*)?' + re.escape(num) + r'\.?\s+[A-ZÁÉÍÓÚ]')))
    return out

PROOF = re.compile(r'\bProof\b|\bPROOF\b|Demostraci[oó]n|DEMOSTRACI[OÓ]N|\bPrueba\b|∎|□|■|Q\.\s?E\.\s?D')

rows = []
for r in refs:
    pr = page_range(r['page'])
    if not pr:
        rows.append((r, 'sin página', [], False, [])); continue
    idx = sorted({i for p in pr for i in [pdf_index(p)] if i is not None})
    if not idx:
        rows.append((r, 'página no localizada', [], False, [])); continue
    span = range(max(0, idx[0] - 1), min(len(pages), idx[-1] + 2))
    text = '\n'.join(pages[i] for i in span)
    found = [(name, bool(rx.search(text))) for name, rx in labels(', '.join(filter(None, (r.get('section'), r.get('result')))))]
    proof = bool(PROOF.search(text))
    rows.append((r, 'ok', found, proof, list(span)))

ok_all = 0
for r, st, found, proof, span in rows:
    miss = [n for n, f in found if not f]
    flag = 'OK ' if st == 'ok' and not miss and proof else '-- '
    if flag == 'OK ': ok_all += 1
    print(f"{flag}{r['id']:24s} p.{r['page']:<14} pdf {span[0] if span else '?'}–{span[-1] if span else '?'}  rótulos: {', '.join(f'{n}{'✓' if f else '✗'}' for n, f in found) or '(ninguno)'}  prueba: {'sí' if proof else 'no'}  {'' if st == 'ok' else st}")
    if dump and flag != 'OK ' and span:
        print('    ' + ' '.join(pages[span[1] if len(span) > 1 else span[0]].split())[:600])
print(f'\n{book}: {ok_all} de {len(rows)} con página localizada, todos los rótulos y un marcador de demostración.')
