#!/usr/bin/env python3
"""
Comprueba que cada declaración de Mathlib citada en lab-src/src/curriculum/formal.ts existe en el
código fuente de Mathlib en el commit fijado (MATHLIB.commit) y escribe formal/mathlib-decls.json
con archivo y línea de cada una. También genera formal/Atlas.lean con un `#check` por declaración.

Uso:  python3 tools/verificar_mathlib.py [--mathlib /ruta/a/mathlib4]
Sin --mathlib clona Mathlib (sólo Analysis, MeasureTheory y Topology) en un directorio temporal.

Limitación: el índice lee `namespace`, `theorem`, `lemma`, `def`, `instance`, ... del código; no ve los
nombres generados por atributos como `to_additive`. Por eso la comprobación definitiva es la de la CI,
que compila formal/Atlas.lean contra Mathlib.
"""
import json, os, re, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORMAL_TS = os.path.join(RAIZ, 'lab-src/src/curriculum/formal.ts')
src = open(FORMAL_TS, encoding='utf8').read()
commit = re.search(r"commit: '([0-9a-f]{40})'", src).group(1)
fecha = re.search(r"MATHLIB = \{ commit: '[0-9a-f]+', fecha: '([0-9-]+)'", src).group(1)

# declaraciones citadas: decls y relacionadas de las entradas que no son de un proyecto externo
entradas = re.findall(r"^  '([a-z0-9-]+)': \{ status: '([a-z-]+)'(.*?)\},?$", src, re.S | re.M)
citadas = set()
for _id, status, cuerpo in entradas:
    if status == 'proyecto-externo': continue
    for campo in ('decls', 'relacionadas'):
        m = re.search(campo + r": \[([^\]]*)\]", cuerpo)
        if m: citadas |= set(re.findall(r"'([^']+)'", m.group(1)))

ml = None
if '--mathlib' in sys.argv: ml = sys.argv[sys.argv.index('--mathlib') + 1]
else:
    ml = os.path.join(tempfile.mkdtemp(), 'mathlib4')
    subprocess.run(['git', 'clone', '-q', '--filter=blob:none', '--sparse', '--no-checkout', 'https://github.com/leanprover-community/mathlib4', ml], check=True)
    subprocess.run(['git', '-C', ml, 'sparse-checkout', 'set', 'Mathlib/Analysis', 'Mathlib/MeasureTheory', 'Mathlib/Topology'], check=True)
    subprocess.run(['git', '-C', ml, 'checkout', '-q', commit], check=True)
cabeza = subprocess.run(['git', '-C', ml, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
if cabeza != commit: print(f'AVISO: Mathlib está en {cabeza}, formal.ts dice {commit}')

decl = re.compile(r'^(?:@\[[^\]]*\]\s*)?(?:(?:private|protected|noncomputable|nonrec)\s+)*(theorem|lemma|def|instance|abbrev|structure|class)\s+([^\s:({\[]+)')
ns, end = re.compile(r'^namespace\s+(\S+)'), re.compile(r'^end(?:\s+(\S+))?\s*$')
sec = re.compile(r'^section(?:\s+(\S+))?\s*$')
indice = {}
for dp, _, fs in os.walk(os.path.join(ml, 'Mathlib')):
    for f in fs:
        if not f.endswith('.lean'): continue
        p = os.path.join(dp, f); pila = []; com = 0
        for i, l in enumerate(open(p, encoding='utf8').read().split('\n')):
            if '/-' in l and '-/' not in l: com += 1
            if com:
                if '-/' in l: com -= 1
                continue
            if (m := ns.match(l)): pila.append(('ns', m.group(1))); continue
            if (m := sec.match(l)): pila.append(('sec', m.group(1) or '')); continue
            if (m := end.match(l)) and pila: pila.pop(); continue
            if (m := decl.match(l)):
                n = m.group(2)
                full = n[7:] if n.startswith('_root_.') else '.'.join([x for k, x in pila if k == 'ns'] + [n])
                indice.setdefault(full, f"{os.path.relpath(p, ml)}:{i + 1}")

faltan = sorted(n for n in citadas if n not in indice)
salida = {'commit': commit, 'fecha': fecha, 'decls': {n: indice[n] for n in sorted(citadas) if n in indice}, 'faltan': faltan}
os.makedirs(os.path.join(RAIZ, 'formal'), exist_ok=True)
json.dump(salida, open(os.path.join(RAIZ, 'formal/mathlib-decls.json'), 'w'), ensure_ascii=False, indent=1)
with open(os.path.join(RAIZ, 'formal/Atlas.lean'), 'w') as g:
    g.write(f'-- Generado por tools/verificar_mathlib.py. Mathlib {commit} ({fecha}).\n')
    g.write('-- Cada línea comprueba que la declaración citada por el laboratorio existe y tipa.\nimport Mathlib\n\n')
    for n in sorted(citadas): g.write(f'#check @{n}\n')
print(f'{len(citadas)} declaraciones citadas; {len(citadas) - len(faltan)} encontradas en Mathlib {commit[:7]}.')
if faltan: print('FALTAN:', ', '.join(faltan)); sys.exit(1)
