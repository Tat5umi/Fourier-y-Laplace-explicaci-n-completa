/** Programas de partida del laboratorio de Python. Sólo usan la biblioteca estándar; una prueba los ejecuta con Pyodide. */
export interface EjemploPy { id: string; titulo: string; que: string; codigo: string }

export const EJEMPLOS_PY: EjemploPy[] = [
  { id: 'dft', titulo: 'DFT y FFT', que: 'La FFT da lo mismo que la definición de la DFT, salvo redondeo, con muchas menos multiplicaciones. Cambia `N` (potencia de 2) y mira cómo crece el cociente.',
    codigo: `from cmath import exp, pi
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
` },
  { id: 'gibbs', titulo: 'El pico de Gibbs', que: 'El sobreimpulso de la onda cuadrada no baja al crecer $N$: tiende a una fracción fija del salto, que sale de una integral.',
    codigo: `from math import sin, pi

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
` },
  { id: 'laplace', titulo: 'Laplace como integral', que: 'La integral truncada se acerca a $F(s)=3/(s^2+9)$ si $\\operatorname{Re}s>0$. Prueba con `s = 0` o con parte real negativa.',
    codigo: `from cmath import exp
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
` },
];
