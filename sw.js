/* Copia del sitio para leer sin conexión. Reglas:
   - Con red siempre se sirve la versión publicada; la copia sólo entra si la red falla o tarda más de ESPERA.
     Por eso no hay «versión vieja» que actualizar ni aviso que mostrar.
   - Las páginas de la raíz se guardan solas (NUCLEO). El laboratorio entero, sólo si el lector lo pide;
     si no, queda guardado lo que haya usado. La lista de sus archivos es lab/archivos.json (la escribe el build).
   - Lo que hay en lab/assets lleva su huella en el nombre: no cambia nunca y se sirve de la copia.
   - Pyodide (otro servidor) se guarda cuando el lector ejecuta Python, no antes.
   La interfaz está en assets/sinconexion.js y la prueba en lab-src/tools/sinconexion.py. */
const SITIO = 'fl-sitio', LAB = 'fl-lab', PY = 'fl-pyodide', ESPERA = 5000;
const RAIZ = new URL('./', self.location).href, PYODIDE = 'https://cdn.jsdelivr.net/pyodide/';
const PEDIDO = RAIZ + 'lab/__pedido'; // marca: el lector pidió el laboratorio entero
const PAGINAS = ['index', 'series', 'fourier', 'laplace', 'transformada-z', 'edp', 'aplicaciones', 'ejercicios', 'bibliografia'].map(p => p + '.html');
const NUCLEO = [...PAGINAS, 'bibliografia.bib', ...['common.js', 'sinconexion.js', 'style.css', 'tokens.css', 'fuentes.css', 'favicon.svg', 'favicon-32.png', 'icon-192.png', 'site.webmanifest',
  'katex/katex.min.css', 'katex/katex.min.js', 'katex/auto-render.min.js'].map(f => 'assets/' + f)];

const sinCola = u => { const x = new URL(u); x.search = x.hash = ''; if (x.pathname.endsWith('/')) x.pathname += 'index.html'; return x.href; };
const inmutable = u => u.startsWith(RAIZ + 'lab/assets/') || /\.woff2$/.test(u);
const cajaDe = u => (u.startsWith(RAIZ + 'lab/') ? LAB : SITIO);

/** Fuentes que nombra una hoja de estilo, para no repetir aquí su lista. */
async function fuentesDe(url) {
  const css = await (await caches.match(url))?.text() ?? '';
  return [...css.matchAll(/url\(([^)]+\.woff2)\)/g)].map(m => new URL(m[1].replace(/["']/g, ''), url).href);
}
async function guardar(caja, url, opciones) {
  const r = await fetch(url, opciones);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  await caja.put(url, r);
}
async function guardarNucleo() {
  const c = await caches.open(SITIO);
  await Promise.all(NUCLEO.map(f => guardar(c, RAIZ + f, { cache: 'no-cache' })));
  const fuentes = (await Promise.all(['assets/fuentes.css', 'assets/katex/katex.min.css'].map(f => fuentesDe(RAIZ + f)))).flat();
  await Promise.all(fuentes.map(async f => { if (!(await c.match(f))) await guardar(c, f); }));
}
const listaLab = async () => (await (await fetch(RAIZ + 'lab/archivos.json', { cache: 'no-cache' })).json()).archivos.map(([f, bytes]) => [RAIZ + 'lab/' + f, bytes]);
async function guardarLab(avisa = () => {}) {
  const c = await caches.open(LAB), lista = await listaLab(), total = lista.reduce((s, x) => s + x[1], 0), cola = [...lista];
  let hecho = 0;
  const obrero = async () => {
    for (let x; (x = cola.shift());) {
      if (!inmutable(x[0]) || !(await c.match(x[0]))) await guardar(c, x[0], inmutable(x[0]) ? undefined : { cache: 'no-cache' });
      avisa((hecho += x[1]) / total);
    }
  };
  await Promise.all([1, 2, 3, 4].map(obrero));
  await c.put(PEDIDO, new Response('sí'));
}
/** Pone al día lo guardado y borra los archivos del laboratorio que ya no existen. */
async function refrescar() {
  await guardarNucleo();
  const c = await caches.open(LAB), vigentes = new Set((await listaLab()).map(x => x[0]));
  if (await c.match(PEDIDO)) await guardarLab();
  for (const q of await c.keys()) if (q.url !== PEDIDO && !vigentes.has(q.url)) await c.delete(q);
}

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(guardarNucleo()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {
  const di = m => e.ports[0]?.postMessage(m), pasos = {
    estado: async () => di({ lab: !!(await caches.match(PEDIDO)) }),
    guardar: async () => { await guardarLab(p => di({ parte: p })); di({ lab: true }); },
    quitar: async () => { await caches.delete(LAB); await caches.delete(PY); di({ lab: false }); },
    refrescar,
  };
  if (pasos[e.data]) e.waitUntil(pasos[e.data]().catch(x => di({ error: String(x && x.message || x) })));
});

const SIN_COPIA = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sin conexión</title>
<body style="font:18px/1.5 Georgia,serif;max-width:34em;margin:15vh auto;padding:0 1em"><h1>Sin conexión</h1>
<p>Esta parte no está guardada en este dispositivo. Las páginas de teoría sí: <a href="${RAIZ}index.html">ir al inicio</a>.</p>
<p>Para tener también el laboratorio, usa el botón «Guardar el laboratorio» del inicio cuando haya red.</p></body></html>`;

async function redPrimero(req, url) {
  const c = await caches.open(cajaDe(url)), copia = await c.match(url);
  const red = fetch(req).then(r => { if (r.ok && r.type === 'basic') c.put(url, r.clone()).catch(() => {}); return r; });
  try {
    if (!copia) return await red;
    red.catch(() => {});
    return await Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ESPERA))]);
  } catch (x) {
    if (copia) return copia;
    if (req.mode === 'navigate') return new Response(SIN_COPIA, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    throw x;
  }
}
async function copiaPrimero(req, url, caja) {
  const c = await caches.open(caja), copia = await c.match(url);
  if (copia) return copia;
  const r = await fetch(req);
  if (r.ok) c.put(url, r.clone()).catch(() => {});
  return r;
}
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || q.headers.has('range')) return;
  if (q.url.startsWith(PYODIDE)) return e.respondWith(copiaPrimero(q, q.url, PY));
  if (!q.url.startsWith(RAIZ) || q.url.endsWith('/lab/archivos.json')) return;
  const url = sinCola(q.url);
  e.respondWith(inmutable(url) ? copiaPrimero(q, url, cajaDe(url)) : redPrimero(q, url));
});
