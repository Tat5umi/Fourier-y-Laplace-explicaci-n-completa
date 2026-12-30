import{G as e,a as t,l as n,o as r,r as i,x as a}from"./index-jJjln_fH.js";import{r as o,t as s}from"./Plot-CdutmOW5.js";var c=e(),l=[{id:`dft`,titulo:`DFT y FFT`,que:"La FFT da lo mismo que la definición de la DFT, salvo redondeo, con muchas menos multiplicaciones. Cambia `N` (potencia de 2) y mira cómo crece el cociente.",codigo:`from cmath import exp, pi
import random

mult = 0  # multiplicaciones complejas

def dft(x):
    global mult
    N = len(x)
    mult += N * N
    return [sum(x[n] * exp(-2j * pi * k * n / N) for n in range(N)) for k in range(N)]

def fft(x):
    """Cooley-Tukey: separa pares e impares. N debe ser potencia de 2."""
    global mult
    N = len(x)
    if N == 1:
        return list(x)
    E, O = fft(x[::2]), fft(x[1::2])
    T = [exp(-2j * pi * k / N) * O[k] for k in range(N // 2)]
    mult += N // 2
    return [E[k] + T[k] for k in range(N // 2)] + [E[k] - T[k] for k in range(N // 2)]

N = 256
random.seed(1)
x = [random.gauss(0, 1) for _ in range(N)]

mult = 0; A = dft(x); m_dft = mult
mult = 0; B = fft(x); m_fft = mult

print("diferencia máxima:", max(abs(a - b) for a, b in zip(A, B)))
print("multiplicaciones: DFT", m_dft, " FFT", m_fft, " cociente", m_dft / m_fft)
grafica(range(N // 2), [abs(z) for z in B[:N // 2]], "|X_k|")
`},{id:`gibbs`,titulo:`El pico de Gibbs`,que:`El sobreimpulso de la onda cuadrada no baja al crecer $N$: tiende a una fracción fija del salto, que sale de una integral.`,codigo:`from math import sin, pi

def S(N, x):
    """Suma parcial de la onda cuadrada de altura 1 (salto J = 2)."""
    return sum(4 / (n * pi) * sin(n * x) for n in range(1, N + 1, 2))

# valor límite: (1/pi) * integral de sen(x)/x entre 0 y pi, menos 1/2 (regla de Simpson)
f = lambda x: sin(x) / x if x else 1.0
m = 200
h = pi / m
simpson = h / 3 * sum((1 if i in (0, m) else 4 if i % 2 else 2) * f(i * h) for i in range(m + 1))
limite = simpson / pi - 1 / 2
print("límite teórico:", 100 * limite, "% del salto")

for N in (9, 49, 199):
    # el primer máximo de S_N, con N impar, está en x = pi/(N+1)
    pico = S(N, pi / (N + 1))
    print("N =", N, " sobreimpulso:", 100 * (pico - 1) / 2, "%")

xs = [-1 + 2 * i / 800 for i in range(801)]
for N in (9, 49):
    grafica(xs, [S(N, x) for x in xs], f"S_{N}")
`},{id:`laplace`,titulo:`Laplace como integral`,que:"La integral truncada se acerca a $F(s)=3/(s^2+9)$ si $\\operatorname{Re}s>0$. Prueba con `s = 0` o con parte real negativa.",codigo:`from cmath import exp
from math import sin

def laplace(f, s, T, m=20000):
    """Integral de f(t) e^(-st) entre 0 y T, por Simpson."""
    h = T / m
    return h / 3 * sum((1 if i in (0, m) else 4 if i % 2 else 2) * f(i * h) * exp(-s * i * h) for i in range(m + 1))

f = lambda t: sin(3 * t)
s = 0.5 + 1j
exacta = 3 / (s**2 + 9)

Ts = [2, 4, 8, 16, 32]
errores = []
for T in Ts:
    F = laplace(f, s, T)
    errores.append(abs(F - exacta))
    print("T =", T, " F =", F, " error", errores[-1])
print("exacta:", exacta)
grafica(Ts, errores, "error al truncar en T")
`}],u=`314.0.8`,d=a(),f=2e4;function p(){let[e,a]=(0,c.useState)(0),[p,m]=(0,c.useState)(l[0].codigo),[h,g]=(0,c.useState)(`quieto`),[_,v]=(0,c.useState)(``),[y,b]=(0,c.useState)(``),[x,S]=(0,c.useState)(``),[C,w]=(0,c.useState)([]),T=(0,c.useRef)(null),E=(0,c.useRef)(!1),D=()=>{T.current?.terminate(),T.current=null,E.current=!1};(0,c.useEffect)(()=>D,[]);let O=()=>{let e=new Worker(new URL(new URL(`python.worker-B43t-6EW.js`,import.meta.url).href,``+import.meta.url),{type:`module`});return e.onmessage=e=>{let t=e.data;t.tipo===`listo`?(E.current=!0,g(`corriendo`)):t.tipo===`texto`?v(e=>e.length>f?e:e.length+t.texto.length>f?e+`… (salida cortada)
`:e+t.texto):(g(`quieto`),t.tipo===`fin`?(w(t.graficas),S(`Programa terminado.`)):t.tipo===`error`?b(t.texto):(D(),b(`No se pudo descargar Python. Hace falta conexión a internet, y que tu red permita cdn.jsdelivr.net.`)))},e.onerror=e=>{D(),g(`quieto`),b(`El motor de Python falló: `+(e.message||`error desconocido`))},e},k=()=>{v(``),b(``),S(``),w([]),g(E.current?`corriendo`:`cargando`),(T.current??=O()).postMessage({codigo:p})},A=()=>{D(),g(`quieto`),S(`Detenido. La próxima ejecución vuelve a arrancar Python.`)},j=t=>{(p===l[e].codigo||confirm(`Se perderán los cambios del programa actual. ¿Continuar?`))&&(a(t),m(l[t].codigo),v(``),b(``),S(``),w([]))},M=o(),N=[M.c1,M.c2,M.c3,M.c4,M.c5];return(0,d.jsxs)(`div`,{className:`lab-page`,children:[(0,d.jsx)(r,{kicker:`Laboratorio · Python`,title:`Escribe tu propio experimento`,problem:`Los demás laboratorios traen el método ya elegido. Aquí el algoritmo lo escribes tú: la DFT desde su definición, una suma parcial, una integral truncada.`,objective:`Pasar una fórmula a un programa, compararla con un valor exacto y ver de dónde sale el error.`}),(0,d.jsx)(`div`,{className:`seg big`,role:`group`,"aria-label":`Programa de partida`,children:l.map((t,n)=>(0,d.jsx)(`button`,{"aria-pressed":e===n,className:e===n?`on`:``,onClick:()=>j(n),children:t.titulo},t.id))}),(0,d.jsxs)(i,{title:`Programa`,children:[(0,d.jsx)(n,{children:l[e].que}),(0,d.jsxs)(`label`,{className:`py-editor`,children:[(0,d.jsx)(`span`,{children:`Código Python (grafica(x, y, nombre) dibuja una curva)`}),(0,d.jsx)(`textarea`,{value:p,onChange:e=>m(e.target.value),spellCheck:!1,autoCapitalize:`off`,autoComplete:`off`,rows:Math.min(34,p.split(`
`).length+1),onKeyDown:e=>{e.key===`Enter`&&(e.ctrlKey||e.metaKey)&&h===`quieto`&&(e.preventDefault(),k())}})]}),(0,d.jsxs)(`div`,{className:`actions`,children:[(0,d.jsx)(`button`,{className:`primary`,onClick:k,disabled:h!==`quieto`,children:`Ejecutar`}),(0,d.jsx)(`button`,{onClick:A,disabled:h===`quieto`,children:`Detener`}),(0,d.jsx)(`button`,{onClick:()=>m(l[e].codigo),disabled:p===l[e].codigo,children:`Restaurar el ejemplo`}),(0,d.jsx)(`span`,{className:`flash`,role:`status`,children:h===`cargando`?`Descargando Python…`:h===`corriendo`?`Ejecutando…`:x})]}),(0,d.jsxs)(`p`,{className:`note`,children:[`Al pulsar «Ejecutar» por primera vez se descarga Python (Pyodide `,(0,d.jsx)(`code`,{children:u}),`, unos 13 MB) desde jsDelivr. El programa corre en tu navegador y no se envía a ningún sitio. Ctrl + Intro también ejecuta. Los programas no se guardan: copia el tuyo antes de salir. Si importas NumPy u otra biblioteca incluida en Pyodide, se descarga también.`]})]}),y&&(y.startsWith(`Traceback`)?(0,d.jsx)(i,{title:`Error del programa`,children:(0,d.jsx)(`pre`,{className:`py-salida mal`,role:`alert`,tabIndex:0,children:y})}):(0,d.jsx)(t,{message:y})),_&&(0,d.jsx)(i,{title:`Salida`,children:(0,d.jsx)(`pre`,{className:`py-salida`,tabIndex:0,"aria-label":`Salida del programa`,children:_})}),C.length>0&&(0,d.jsx)(i,{title:`Gráfica`,children:(0,d.jsx)(s,{ariaLabel:`curvas del programa`,height:340,data:C.map((e,t)=>({x:e.x,y:e.y,name:e.nombre,mode:e.x.length<30?`lines+markers`:`lines`,line:{color:N[t%5]}})),layout:{showlegend:!0}})})]})}export{p as default};