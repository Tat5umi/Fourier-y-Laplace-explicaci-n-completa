#!/usr/bin/env python3
"""
Dice qué notas cambiaron desde la última vez que se copiaron a la bóveda (no escribe en la bóveda).

    FL_CASA=/home/usuario python3 tools/obsidian/sincronizar.py cambios
    FL_CASA=/home/usuario python3 tools/obsidian/sincronizar.py confirmar   # sólo tras copiarlas todas

El registro es tools/obsidian/sincronizado.json (ruta -> huella del contenido generado).
"""
import hashlib, json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import generar
REG = os.path.join(AQUI, 'sincronizado.json')
if not generar.CASA: sys.exit('Falta FL_CASA (la carpeta personal del computador).')
if not generar.HAY_CREDITOS:
    sys.exit('Falta tools/obsidian/creditos.json. No está en el repo porque es privado: tráelo de la bóveda '
             '(«Fourier y Laplace/90 Sistema/creditos.json»), déjalo en tools/obsidian/ y repite. No lo subas: está en .gitignore.')
rotos, dup = generar.comprobar()
if rotos or dup: sys.exit(f'Enlaces rotos: {rotos[:10]}; repetidos: {dup}')
ahora = {r: hashlib.sha256(t.encode()).hexdigest()[:16] for r, t in sorted(generar.NOTAS.items())}
antes = json.load(open(REG, encoding='utf8')) if os.path.exists(REG) else {}
orden = sys.argv[1] if len(sys.argv) > 1 else 'cambios'
if orden == 'confirmar':
    with open(REG, 'w', encoding='utf8') as f: json.dump(ahora, f, ensure_ascii=False, indent=1); f.write('\n')
    print(len(ahora), 'notas registradas como copiadas.')
elif orden == 'cambios':
    for r in ahora:
        if r not in antes: print('NUEVA      ', r)
        elif antes[r] != ahora[r]: print('ACTUALIZADA', r)
    for r in antes:
        if r not in ahora: print('RETIRADA   ', r, '(no borrar: avisar al autor)')
    print(sum(antes.get(r) != h for r, h in ahora.items()), 'notas por copiar.')
else: sys.exit('Usa «cambios» o «confirmar».')
