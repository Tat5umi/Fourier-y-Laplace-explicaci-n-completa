import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';

const ST = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'stein', ...lugar(donde), page, covers, verified: 'texto', role, difference });
const BR = (donde: Lugar, page: string, covers: string, role: Ref['role'] = 'principal', difference?: string): Ref => ({ book: 'brigham', ...lugar(donde), page, covers, verified: 'indice', role, difference });
const NORM = 'Stein normaliza aₙ = (1/N)Σ F(k)e^{−2πikn/N} (con el 1/N en la transformada directa); aquí, como en numpy y en las páginas del laboratorio, X_k = Σ xₙe^{−2πikn/N} y el 1/N va en la inversa. Es el mismo resultado con X_k = N·a_k.';

export const DFT: Unit = {
  id: 'dft', concept: 'dft', block: 'VI', title: 'Transformada discreta de Fourier y FFT',
  motivation: [
    'Un ordenador no integra: muestrea. Con $N$ muestras $x_0,\\dots,x_{N-1}$, la única transformada que se puede calcular exactamente es la **DFT** $X_k=\\sum_nx_ne^{-2\\pi ikn/N}$. Es un análisis de Fourier completo, con inversión, Parseval y teorema de convolución, en el espacio $\\mathbb C^N$ de dimensión finita: aquí no hay problemas de convergencia.',
    'Las preguntas son otras. ¿Qué relación hay entre $X_k$ y los coeficientes o la transformada continua de la señal muestreada? La respuesta es **aliasing**: $\\frac{X_k}N$ es la suma de todos los coeficientes $\\hat f(k+mN)$. ¿Y cuánto cuesta calcularla? La definición pide $N^2$ productos; la **FFT** lo hace en $\\frac N2\\log_2N$, y eso es lo que hace posible el procesamiento digital de señales.',
  ],
  prereqs: [
    { id: 'fourier_l2', why: 'Sistemas ortonormales, Parseval, coeficientes de Fourier de funciones periódicas.' },
    { id: 'nucleos', why: 'Convergencia de las sumas parciales y decaimiento de los coeficientes (para acotar el aliasing).' },
  ],
  goals: {
    concepts: ['raíces N-ésimas de la unidad', 'DFT e IDFT', 'convolución circular', 'aliasing', 'fuga espectral', 'FFT radix 2'],
    results: ['ortogonalidad discreta', 'inversión y Parseval discretos', 'teorema de convolución circular', 'fórmula de aliasing', 'coste O(N log N) de la FFT'],
    proofs: ['ortogonalidad por suma geométrica', 'inversión', 'aliasing por intercambio de sumas', 'recurrencia de coste de la FFT'],
    enables: ['espectros de señales muestreadas', 'convolución rápida', 'métodos espectrales para EDP', 'Welch y espectrogramas (fase X)'],
  },
  notation: ['$\\omega_N=e^{-2\\pi i/N}$; $X_k=\\sum_{n=0}^{N-1}x_n\\omega_N^{kn}$; índices módulo $N$. $(x\\circledast y)_n=\\sum_{m=0}^{N-1}x_my_{n-m}$ (convolución circular).'],
  definitions: [
    { id: 'dft-def', convention: 'dft', name: 'DFT e IDFT', statement: 'Para $x\\in\\mathbb C^N$, su **DFT** es $X_k=\\sum_{n=0}^{N-1}x_ne^{-2\\pi ikn/N}$, $k=0,\\dots,N-1$. La **IDFT** es $x_n=\\frac1N\\sum_{k=0}^{N-1}X_ke^{2\\pi ikn/N}$.',
      interpretation: ['$X_k$ mide la correlación de $x$ con la oscilación de $k$ ciclos en $N$ muestras.', '$X_k$ es $N$-periódica en $k$: $X_{k+N}=X_k$. Para $x$ real, $X_{N-k}=\\overline{X_k}$: las frecuencias por encima de $N/2$ son las negativas.', 'Es la serie de Fourier en el grupo $\\mathbb Z(N)$, con las funciones $e_k(n)=e^{2\\pi ikn/N}$ como sistema ortogonal.'],
      refs: [ST('cap. 7, §1.1–1.2', '219–223', 'el grupo ℤ(N) y el análisis de Fourier en él', 'principal', NORM), BR('cap. 6, §6.2–6.3', '92–97', 'desarrollo teórico de la DFT y su inversa')] },
  ],
  theorems: [
    { id: 'dft-ortogonal', kind: 'lema', name: 'Ortogonalidad discreta', provenance: 'libro', statement: '$\\sum_{n=0}^{N-1}e^{2\\pi i(k-l)n/N}=N$ si $k\\equiv l\\pmod N$, y $0$ en otro caso. Es decir, los vectores $e_k=(e^{2\\pi ikn/N})_n$ son ortogonales en $\\mathbb C^N$ con $\\|e_k\\|^2=N$.', hypotheses: ['$k,l\\in\\mathbb Z$'], conclusion: 'ortogonalidad', uses: ['se-geometrica'],
      proof: { goal: 'Sumar una progresión geométrica.', strategy: 'La razón es una raíz $N$-ésima de la unidad.',
        steps: [
          { claim: 'Sea $z=e^{2\\pi i(k-l)/N}$, con $z^N=1$. Si $z=1$ (es decir, $k\\equiv l$), la suma vale $N$.', justification: 'Cada término es $1$.' },
          { claim: 'Si $z\\ne1$: $\\sum_{n=0}^{N-1}z^n=\\frac{1-z^N}{1-z}=0$.', justification: 'Suma geométrica finita.', uses: ['se-geometrica'] },
        ], conclusion: 'Son $N$ vectores ortogonales no nulos en un espacio de dimensión $N$: una base ortogonal. Ésa es toda la teoría.' },
      refs: [ST(['cap. 7', 'lema 1.1'], '222', 'la familia {e₀, …, e_{N−1}} es ortogonal')] },
    { id: 'dft-inversion', convention: 'dft', kind: 'teorema', name: 'Inversión y Parseval discretos', provenance: 'libro', statement: 'Para todo $x\\in\\mathbb C^N$: $x_n=\\frac1N\\sum_kX_ke^{2\\pi ikn/N}$ y $\\sum_n|x_n|^2=\\frac1N\\sum_k|X_k|^2$. Más generalmente, $\\sum_nx_n\\overline{y_n}=\\frac1N\\sum_kX_k\\overline{Y_k}$.', hypotheses: ['$x,y\\in\\mathbb C^N$'], conclusion: 'inversión y Parseval', uses: ['dft-ortogonal'],
      proof: { goal: 'Desarrollar $x$ en la base ortogonal $\\{e_k\\}$.', strategy: 'Los coeficientes en una base ortogonal son productos interiores divididos por la norma al cuadrado.',
        steps: [
          { claim: '$x=\\sum_kc_ke_k$ con $c_k=\\frac{\\langle x,e_k\\rangle}{\\|e_k\\|^2}=\\frac1N\\sum_nx_ne^{-2\\pi ikn/N}=\\frac{X_k}N$.', justification: 'Base ortogonal (lema).', uses: ['dft-ortogonal'] },
          { claim: '$\\|x\\|^2=\\sum_k|c_k|^2\\|e_k\\|^2=N\\sum_k\\frac{|X_k|^2}{N^2}=\\frac1N\\sum|X_k|^2$, y lo mismo para el producto interior.', justification: 'Pitágoras en dimensión finita.' },
        ], conclusion: 'En dimensión finita no hay nada que converja: la «completitud» es contar dimensiones. La matriz $\\frac1{\\sqrt N}(\\omega_N^{kn})$ es unitaria.' },
      refs: [ST(['cap. 7', 'teorema 1.2'], '223', 'inversión y Parseval–Plancherel en ℤ(N)', 'principal', NORM), BR('cap. 6, §6.3', '97', 'transformada discreta inversa')] },
    { id: 'dft-convolucion', kind: 'teorema', name: 'Teorema de convolución circular', provenance: 'laboratorio', statement: 'Si $z=x\\circledast y$, entonces $Z_k=X_kY_k$ para todo $k$. La convolución **lineal** de dos sucesiones de longitudes $L$ y $M$ se obtiene así si se rellenan ambas con ceros hasta $N\\ge L+M-1$.', hypotheses: ['$x,y\\in\\mathbb C^N$, índices módulo $N$'], conclusion: '$\\widehat{x\\circledast y}=XY$', uses: ['dft-def', 'dft-ortogonal'],
      proof: { goal: 'Intercambiar dos sumas finitas.', strategy: 'Igual que en $\\mathbb R$, sin necesidad de Fubini.',
        steps: [
          { claim: '$Z_k=\\sum_n\\sum_mx_my_{n-m}\\omega^{kn}=\\sum_mx_m\\omega^{km}\\sum_ny_{n-m}\\omega^{k(n-m)}$.', justification: 'Intercambio de sumas finitas y $\\omega^{kn}=\\omega^{km}\\omega^{k(n-m)}$.' },
          { claim: 'La suma interior, con $j=n-m$ recorriendo todas las clases módulo $N$, es $Y_k$ (gracias a $\\omega^N=1$).', justification: 'Periodicidad.' },
          { claim: 'Con relleno de ceros hasta $N\\ge L+M-1$, ningún índice $n-m$ «da la vuelta»: la circular coincide con la lineal.', justification: 'Los índices de la convolución lineal van de $0$ a $L+M-2<N$.' },
        ], conclusion: 'Convolución rápida: FFT, producto, IFFT, en $O(N\\log N)$ en lugar de $O(N^2)$. Sin relleno aparece el «enrollamiento» (contraejemplo).' },
      refs: [BR('cap. 7, §7.1; cap. 10', '118, 204', 'convolución discreta y convolución por FFT', 'principal', 'Brigham lo trata con gráficos y ejemplos; la prueba en dos líneas es del laboratorio.')] },
    { id: 'dft-aliasing', convention: 'dft', kind: 'teorema', name: 'DFT de muestras y aliasing', provenance: 'laboratorio', statement: 'Sea $f$ continua y $1$-periódica con $\\sum_m|\\hat f(m)|<\\infty$, y $x_n=f(n/N)$. Entonces $\\frac{X_k}N=\\sum_{m\\in\\mathbb Z}\\hat f(k+mN)$. En particular $\\left|\\frac{X_k}N-\\hat f(k)\\right|\\le\\sum_{m\\ne0}|\\hat f(k+mN)|$.', hypotheses: ['$f$ periódica', 'coeficientes absolutamente sumables'], conclusion: 'fórmula de aliasing', uses: ['dft-ortogonal', 'u-mtest', 'den-unicidad'],
      proof: { goal: 'Meter la serie de Fourier de $f$ en la DFT.', strategy: 'Convergencia absoluta permite intercambiar; la ortogonalidad discreta selecciona $m\\equiv k$.',
        steps: [
          { claim: '$f(t)=\\sum_m\\hat f(m)e^{2\\pi imt}$ en todo $t$, con convergencia uniforme.', justification: 'M-test ($\\sum|\\hat f(m)|<\\infty$) y unicidad para continuas: el límite uniforme tiene los mismos coeficientes que $f$.', uses: ['u-mtest', 'den-unicidad'] },
          { claim: '$\\frac{X_k}N=\\sum_m\\hat f(m)\\frac1N\\sum_ne^{2\\pi i(m-k)n/N}$.', justification: 'Sustituir e intercambiar la suma finita con la serie absolutamente convergente.' },
          { claim: 'La suma interior es $1$ si $m\\equiv k\\pmod N$ y $0$ si no: queda $\\sum_{m\\equiv k}\\hat f(m)=\\sum_j\\hat f(k+jN)$.', justification: 'Ortogonalidad discreta.', uses: ['dft-ortogonal'] },
        ], conclusion: 'Las frecuencias $k$ y $k\\pm N$ son indistinguibles en las muestras. Si $f$ tiene coeficientes $O(|m|^{-p})$, el error de aproximar $\\hat f(k)$ por $X_k/N$ es $O(N^{-p})$ para $|k|\\ll N$: muestrear funciones suaves da coeficientes casi exactos.' },
      refs: [BR('cap. 6, §6.4', '98', 'relación entre la DFT y la transformada continua (aliasing, truncamiento, fuga)', 'principal', 'Brigham deriva la relación gráficamente para la transformada en ℝ; la fórmula exacta para funciones periódicas es del laboratorio.'), { book: 'osgood', section: '§6.1–6.3', covers: 'de lo continuo a lo discreto; dos mallas recíprocas', verified: 'indice', role: 'complementaria' }] },
    { id: 'dft-fft', kind: 'teorema', name: 'La FFT: coste O(N log N)', provenance: 'libro', statement: 'Si $N=2^n$, la DFT se puede calcular con a lo sumo $\\frac N2\\log_2N$ multiplicaciones complejas por factores de giro (y $N\\log_2N$ sumas), frente a las $N^2$ de la definición. En términos de Stein: $\\#(N)=O(N\\log N)$.', hypotheses: ['$N$ potencia de $2$'], conclusion: 'coste $O(N\\log N)$', uses: ['dft-def'],
      proof: { goal: 'Partir la DFT de tamaño $N$ en dos de tamaño $N/2$.', strategy: 'Decimación en el tiempo: índices pares e impares.',
        steps: [
          { claim: 'Con $E_k$, $O_k$ las DFT de tamaño $M=N/2$ de $(x_{2j})$ y $(x_{2j+1})$: $X_k=E_k+\\omega_N^kO_k$ y $X_{k+M}=E_k-\\omega_N^kO_k$ para $0\\le k<M$.', justification: '$\\omega_N^{2jk}=\\omega_M^{jk}$ y $\\omega_N^{M}=-1$.', hintTech: 'Separa $\\sum_n$ en $n=2j$ y $n=2j+1$.' },
          { claim: 'Si $m(N)$ es el número de multiplicaciones: $m(N)=2m(N/2)+\\frac N2$, $m(1)=0$.', justification: 'Una multiplicación $\\omega_N^kO_k$ por cada $k<M$, reutilizada para $X_k$ y $X_{k+M}$.' },
          { claim: 'Por inducción, $m(2^n)=n2^{n-1}=\\frac N2\\log_2N$.', justification: '$2\\cdot(n-1)2^{n-2}+2^{n-1}=n2^{n-1}$.' },
        ], conclusion: 'Para $N=2^{20}$: $10^7$ productos frente a $10^{12}$. La FFT no cambia el resultado (es la misma DFT), sólo su coste; los errores de redondeo crecen como $O(\\log N)$, mejor que la definición.' },
      refs: [ST(['cap. 7, §1.3', 'teorema 1.3 y lema 1.4'], '224–225', 'FFT con #(2M) ≤ 2#(M) + 8M', 'principal', 'Stein cuenta todas las operaciones (incluidas las potencias de ω); aquí se cuentan sólo las multiplicaciones por factores de giro.'), BR('cap. 8', '131–166', 'FFT: formulación matricial, grafo de flujo, programas y desarrollo teórico'), { book: 'oppenheim', section: 'cap. 5, §5.1', page: '358–366', covers: 'transformada de Fourier en tiempo discreto (DTFT), el análogo de frecuencia continua', verified: 'texto', role: 'complementaria' }] },
  ],
  examples: [
    { title: 'Impulso y constante', level: 1, statement: 'Calcular la DFT de $\\delta=(1,0,0,0)$ y de $(1,1,1,1)$.', solution: ['$X_k=\\sum x_n\\omega^{kn}=1$ para todo $k$: el impulso tiene espectro plano.', 'Para la constante, $X_k=\\sum_n\\omega^{kn}=4\\delta_{k0}$ (ortogonalidad): toda la energía en $k=0$.', 'Parseval: $1=\\frac14\\cdot4$ y $4=\\frac14\\cdot16$.'], why: 'Dualidad impulso ↔ constante.' },
    { title: 'Una frecuencia en la malla', level: 2, statement: 'DFT de $x_n=\\cos(2\\pi\\cdot5n/N)$ con $N=64$.', solution: ['$\\cos=\\frac12(e^{2\\pi i5n/N}+e^{-2\\pi i5n/N})$; por ortogonalidad, $X_5=X_{N-5}=\\frac N2=32$ y el resto $0$.', '$X_{N-5}$ representa la frecuencia $-5$.'], why: 'Espectro de líneas exacto cuando la frecuencia es entera.' },
    { title: 'Aliasing', level: 3, statement: 'Mostrar que $\\cos(2\\pi\\cdot61n/64)$ y $\\cos(2\\pi\\cdot3n/64)$ tienen las mismas muestras.', solution: ['$61=64-3$: $\\cos(2\\pi(64-3)n/64)=\\cos(2\\pi n-2\\pi\\cdot3n/64)=\\cos(2\\pi\\cdot3n/64)$.', 'Ninguna operación sobre las muestras puede distinguirlas: hay que filtrar antes de muestrear (Nyquist: frecuencias $<N/2$).'], why: 'Es la fórmula de aliasing en el caso más simple.' },
    { title: 'Fuga espectral', level: 4, statement: 'DFT de $\\cos(2\\pi\\cdot5{,}5\\,n/N)$.', solution: ['$\\sum_ne^{2\\pi i(5{,}5-k)n/N}=\\frac{1-e^{2\\pi i(5{,}5-k)}}{1-e^{2\\pi i(5{,}5-k)/N}}=\\frac{2}{1-e^{2\\pi i(5{,}5-k)/N}}$, que no se anula para ningún $k$.', '$|X_k|$ decae como $\\frac N{2\\pi|k-5{,}5|}$ lejos del pico: la energía «fuga» a todas las frecuencias.', 'Equivale a ver un trozo no periódico de la señal: la DFT la extiende periódicamente con un salto. Las ventanas (Hann) atenúan el salto.'], why: 'Por qué los analizadores de espectro usan ventanas.' },
    { title: 'Coeficientes de Fourier por muestreo', level: 5, statement: 'Estimar el error al calcular los coeficientes de la onda triangular $f(t)=|t|$ en $[-\\frac12,\\frac12)$ (periódica) con la DFT de $N$ muestras.', solution: ['$\\hat f(m)=-\\frac1{\\pi^2m^2}$ para $m$ impar, $\\frac14$ para $m=0$, $0$ para $m$ par: absolutamente sumables.', 'Aliasing ($N$ par, así que todos los $1+jN$ son impares y del mismo signo): $\\frac{X_1}N-\\hat f(1)=-\\sum_{j\\ne0}\\frac1{\\pi^2(1+jN)^2}\\approx-\\frac1{\\pi^2}\\cdot2\\cdot\\frac{\\pi^2}{6N^2}=-\\frac1{3N^2}$.', 'Con $N=64$, error $\\approx8\\cdot10^{-5}$; el experimento y las pruebas lo confirman ($-0{,}10140$ frente a $-0{,}10132$).'], why: 'Así calculan coeficientes los programas: la DFT con un error controlado por la suavidad.' },
  ],
  counterexamples: [
    { title: 'Convolución circular ≠ lineal', violates: 'olvidar el relleno de ceros', statement: 'Con $x=y=(1,1,1,1)$, la convolución circular vale $(4,4,4,4)$ y la lineal $(1,2,3,4,3,2,1)$: los extremos se «enrollan» y se suman.', analysis: ['Rellenar hasta $N\\ge7$ elimina el enrollamiento.'] },
    { title: 'Muestrear no conserva la información en general', violates: 'esperar recuperar f de sus muestras', statement: '$\\sin(2\\pi Nt)$ y $0$ tienen las mismas $N$ muestras en $t=n/N$.', analysis: ['Sólo las funciones de banda limitada (frecuencias $<N/2$) quedan determinadas: es el teorema de muestreo.'] },
    { title: 'Rellenar con ceros no aumenta la resolución', violates: 'confundir interpolación con información', statement: 'Rellenar $x$ con ceros hasta $2N$ muestrea con más densidad la misma función $\\sum_nx_ne^{-2\\pi in\\theta}$: dos frecuencias más cercanas que $\\frac1N$ ciclos/muestra siguen sin separarse.', analysis: ['La resolución la fija la duración de la observación, no $N$ (Heisenberg discreto).'] },
    { title: 'La DFT no son muestras de la transformada continua', violates: 'identificar Xₖ con f̂(k/T)', statement: 'Para una señal no periódica truncada a $[0,T)$, $\\frac TNX_k$ aproxima $\\hat f(k/T)$ sólo si la truncación y el muestreo no dañan la señal: hay error de truncamiento (fuga) y de muestreo (aliasing).', analysis: ['Brigham §6.4 analiza los dos errores gráficamente.'] },
  ],
  experiments: [
    { id: 'dft', title: 'DFT, FFT, aliasing y fuga', studies: 'el espectro $|X_k|$ de señales elegidas, la coincidencia DFT/FFT, el número de multiplicaciones complejas ($N^2$ frente a $\\frac N2\\log_2N$), Parseval discreto y el error de aliasing al calcular coeficientes de Fourier por muestreo',
      hypotheses: 'FFT radix 2 recursiva programada en el laboratorio (decimación en el tiempo) y DFT por la definición; $N$ potencia de 2; los recuentos son de multiplicaciones por factores de giro',
      params: 'la señal y N', expected: 'picos exactos para frecuencias enteras; fuga para las no enteras; alias indistinguibles; diferencia FFT − DFT del orden de $10^{-13}$; error de aliasing para la onda triangular $\\sim N^{-2}$',
      conclusion: 'la FFT calcula exactamente la misma DFT con un coste $O(N\\log N)$, y el aliasing está controlado por el decaimiento de los coeficientes',
      cannotConclude: 'los recuentos de operaciones no son tiempos de ejecución (la memoria y la vectorización también cuentan); para tiempos, ver la página de verificación.' },
  ],
  exercises: [
    { id: 'dft-e1', skill: 'comprension', difficulty: 1, prompt: 'Para $x$ real, ¿qué relación hay entre $X_k$ y $X_{N-k}$?',
      check: { type: 'opcion', options: [
        { text: 'X_{N−k} = conj(X_k)', correct: true, feedback: 'Las frecuencias por encima de N/2 son las negativas.' },
        { text: 'X_{N−k} = X_k', correct: false, feedback: 'Sólo si además x es par (simétrica).' },
        { text: 'X_{N−k} = −X_k', correct: false, feedback: 'No en general.' },
        { text: 'No hay relación.', correct: false, feedback: 'Sí la hay para x real.' }] },
      hints: ['Conjuga la definición.', 'ω^{(N−k)n} = ω^{−kn}.'], solution: ['$\\overline{X_k}=\\sum x_n\\omega^{-kn}=X_{N-k}$.'] },
    { id: 'dft-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca las afirmaciones correctas sobre la DFT con la convención del laboratorio.',
      check: { type: 'multiple', options: [
        { text: 'x_n = (1/N) Σ X_k e^{2πikn/N}', correct: true, feedback: 'IDFT.' },
        { text: 'Σ|x_n|² = (1/N) Σ|X_k|²', correct: true, feedback: 'Parseval.' },
        { text: 'Σ|x_n|² = Σ|X_k|²', correct: false, feedback: 'Falta el 1/N (la matriz sin normalizar no es unitaria).' },
        { text: 'X_{k+N} = X_k', correct: true, feedback: 'Periodicidad.' },
        { text: 'La FFT da un resultado distinto (aproximado) de la DFT.', correct: false, feedback: 'Es la misma transformada, salvo redondeo.' }] },
      hints: ['La matriz (ω^{kn})/√N es unitaria.', 'La FFT es un algoritmo, no otra transformada.'], solution: ['Inversión, Parseval con $\\frac1N$ y periodicidad.'] },
    { id: 'dft-e3', skill: 'calculo', difficulty: 2, prompt: 'Calcula $|X_5|$ para $x_n=\\cos(2\\pi\\cdot5n/64)$, $n=0,\\dots,63$.',
      check: { type: 'numero', value: 32, tol: 1e-6, misconceptions: [{ value: 64, tol: 1e-6, feedback: 'El coseno reparte la energía entre k = 5 y k = 59: cada uno N/2.' }, { value: 0.5, tol: 1e-6, feedback: 'Ése es X_5/N (normalización de Stein).' }] },
      hints: ['cos = (e^{iθ} + e^{−iθ})/2.', 'Ortogonalidad: cada exponencial aporta N.'], solution: ['$\\frac N2=32$.'] },
    { id: 'dft-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de la fórmula de aliasing.',
      check: { type: 'orden', steps: [
        'f(t) = Σ_m f̂(m)e^{2πimt} uniformemente, porque Σ|f̂(m)| < ∞.',
        'Se sustituye en X_k/N = (1/N)Σ_n f(n/N)e^{−2πikn/N} y se intercambian las sumas.',
        'La ortogonalidad discreta deja sólo los m ≡ k (mod N).',
        'X_k/N = Σ_j f̂(k + jN).'], feedbackWrong: 'Serie → sustitución e intercambio → ortogonalidad → fórmula.' },
      hints: ['¿Qué justifica el intercambio?', 'La suma sobre n es la del lema de ortogonalidad.'], solution: ['Serie absolutamente convergente → intercambio → ortogonalidad.'] },
    { id: 'dft-e5', skill: 'contraejemplo', difficulty: 2, prompt: 'Con $N=8$, ¿qué exponencial $e^{2\\pi ikn/N}$ tiene las mismas muestras que la de $k=3$?',
      check: { type: 'opcion', options: [
        { text: 'k = 11', correct: true, feedback: '11 ≡ 3 (mod 8).' },
        { text: 'k = 5', correct: false, feedback: '5 ≡ −3: da el conjugado (para señales reales, el mismo coseno), pero como exponencial compleja es otra frecuencia.' },
        { text: 'k = 6', correct: false, feedback: '6 ≢ 3.' },
        { text: 'k = 4', correct: false, feedback: '4 ≢ 3.' }] },
      hints: ['Aliasing: k y k + jN.', '3 + 8 = ?'], solution: ['$k=11$ (y $3+8j$ en general). Con cosenos reales tampoco se distinguiría $k=5$, porque $5\\equiv-3$ y el coseno es par.'] },
    { id: 'dft-e6', skill: 'computacional', difficulty: 3, prompt: '¿Cuántas multiplicaciones complejas por factores de giro hace la FFT radix 2 para $N=1024$? (El experimento las cuenta.)',
      check: { type: 'numero', value: 5120, tol: 1e-9, misconceptions: [{ value: 1024 * 1024, tol: 1e-9, feedback: 'Ésas son las de la definición (N²).' }, { value: 10240, tol: 1e-9, feedback: 'Ésas son N log₂N: cada multiplicación se reutiliza dos veces (mariposa).' }] },
      hints: ['m(N) = (N/2) log₂N.', 'log₂1024 = 10.'], solution: ['$512\\cdot10=5120$, frente a $1\\,048\\,576$ de la definición.'] },
    { id: 'dft-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra el teorema de convolución circular y explica por qué el relleno con ceros hasta $N\\ge L+M-1$ da la convolución lineal. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Intercambié las sumas finitas y factoricé ω^{kn} = ω^{km}ω^{k(n−m)}.', 'Usé la periodicidad de y para reindexar la suma interior.', 'Comprobé que con el relleno no hay índices n − m negativos que den la vuelta.'] },
      hints: ['Igual que en ℝ, sin Fubini.', 'Los índices de la convolución lineal llegan a L + M − 2.'], solution: ['Ver la prueba del teorema. Con relleno, $y_{n-m}$ con $n-m<0$ se lee como $y_{n-m+N}=0$, porque $n-m+N\\ge N-(L-1)\\ge M$.'] },
    { id: 'dft-e8', skill: 'integrador', difficulty: 5, prompt: 'Diseña un método espectral para $u_t=u_{xx}$ en $[0,1)$ periódico: muestrea el dato, aplica la FFT, multiplica cada modo por un factor y vuelve con la IFFT. ¿Qué factor, por qué el método es exacto para datos de banda limitada, y de qué orden es el error para un dato $C^\\infty$? Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Usé que el modo e^{2πimx} evoluciona como e^{−4π²m²t}.', 'Interpreté los índices k > N/2 como frecuencias negativas k − N.', 'Para banda limitada (|m| < N/2), las muestras determinan el dato exactamente (sin aliasing).', 'Para datos C^∞, el error es el de aliasing: más rápido que cualquier potencia de N.', 'Lo relacioné con la página de EDP y con la unidad de series en L².'] },
      hints: ['La solución exacta multiplica f̂(m) por e^{−4π²m²t}.', 'El error sólo viene del aliasing.'], solution: ['Factor $e^{-4\\pi^2m_k^2t}$ con $m_k=k$ si $k<N/2$ y $k-N$ si $k>N/2$. Si $f$ tiene frecuencias $|m|<N/2$, $X_k/N=\\hat f(m_k)$ exactamente y el método es exacto. Si no, el error en cada coeficiente es $\\sum_{j\\ne0}|\\hat f(m_k+jN)|$, que para $f\\in C^\\infty$ decae más rápido que cualquier potencia de $N$ («precisión espectral»).'] },
  ],
  connections: [
    '**Verificación y señales del laboratorio:** la página de verificación compara la FFT del laboratorio (radix 2 + Bluestein) con la DFT directa y mide tiempos; la de señales usa ventanas contra la fuga.',
    '**EDP:** el método espectral del ejercicio integrador es el que usa la página de EDP para el caso periódico.',
    '**Plancherel y muestreo:** la fórmula de aliasing es la versión discreta del teorema de muestreo; Parseval discreto es Plancherel en $\\mathbb Z(N)$.',
    '**Fase X:** Welch (promediado de periodogramas) y espectrogramas se construyen con esta DFT y ventanas.',
  ],
  refs: [
    ST('cap. 7, §1', '218–226', 'análisis de Fourier en ℤ(N), inversión, Parseval y FFT', 'principal', NORM),
    BR('caps. 6–8 y 10', '89–166, 204', 'DFT, convolución discreta, FFT y convolución por FFT'),
    { book: 'osgood', section: 'cap. 6', covers: 'la DFT y sus propiedades', verified: 'indice', role: 'complementaria' },
  ],
};
