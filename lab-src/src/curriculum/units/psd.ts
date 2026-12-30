import type { Unit, Ref } from '../types';
import { lugar, type Lugar } from '../types';
import { EXTERNAL } from '../books';

const WE = (donde: Lugar, covers: string, role: Ref['role'] = 'principal'): Ref => ({ book: 'externa', citation: EXTERNAL.welch, ...lugar(donde), covers, verified: 'externa', role, difference: 'Artículo original no disponible en la biblioteca; se cita sin comprobar páginas. Las pruebas son del laboratorio, para procesos de media móvil y ruido blanco gaussiano.' });

export const PSD: Unit = {
  id: 'psd', concept: 'psd', block: 'XI', title: 'Densidad espectral de potencia, periodograma y método de Welch',
  motivation: [
    'Una señal aleatoria (ruido, vibración, EEG) no tiene transformada de Fourier útil: cada realización es distinta. Lo estable es cómo se reparte su **potencia** en frecuencia: la **densidad espectral** $S(f)$, transformada de la autocorrelación (Wiener–Khinchin).',
    'El estimador ingenuo, el **periodograma** $\\frac1N|X_N(f)|^2$, tiene dos defectos que esta unidad demuestra: su media es $S$ convolucionada con el **núcleo de Fejér** (sesgo, el mismo núcleo de la unidad de densidad) y, sobre todo, **su varianza no disminuye** al aumentar $N$: es inconsistente.',
    'Welch (1967) propuso partir la señal en $K$ segmentos, aplicar una ventana a cada uno y **promediar** los periodogramas: la varianza baja como $1/K$ y el precio es resolución ($\\sim1/L$ con $L=N/K$). Es el mismo compromiso que el principio de incertidumbre.',
  ],
  prereqs: [
    { id: 'muestreo', why: 'Ventanas, fuga y resolución.' },
    { id: 'dft', why: 'DFT y FFT.' },
    { id: 'densidad', why: 'Núcleo de Fejér.' },
  ],
  goals: {
    concepts: ['proceso estacionario en sentido amplio', 'autocorrelación', 'densidad espectral', 'periodograma', 'sesgo y varianza de un estimador', 'promediado de Welch'],
    results: ['Wiener–Khinchin para procesos de media móvil', 'media del periodograma = S ∗ Fejér', 'el periodograma es inconsistente (varianza σ⁴)', 'Welch: varianza σ⁴/K'],
    proofs: ['esperanza de sumas dobles', 'ortogonalidad discreta en las frecuencias de la rejilla', 'momentos de gaussianas', 'independencia de segmentos'],
    enables: ['análisis espectral de datos reales', 'wavelets (análisis local)'],
  },
  notation: ['$x[n]$ ruido blanco: independientes, media $0$, varianza $\\sigma^2$. $y=h*x$ con $h$ finita (media móvil). $r[k]=\\mathbb E\\,y[n]y[n+k]$. $S(f)=\\sum_kr[k]e^{-2\\pi ifk}$, $f\\in[-\\frac12,\\frac12]$. $P_N(f)=\\frac1N\\left|\\sum_{n<N}y[n]e^{-2\\pi ifn}\\right|^2$.'],
  definitions: [
    { id: 'psd-def', convention: 'ordinaria', name: 'Autocorrelación, densidad espectral y periodograma', statement: 'Para un proceso $y[n]$ con media $0$ y $\\mathbb E\\,y[n]y[n+k]=r[k]$ independiente de $n$ (estacionario en sentido amplio) y $r\\in\\ell^1$, la **densidad espectral de potencia** es $S(f)=\\sum_kr[k]e^{-2\\pi ifk}$. El **periodograma** de $N$ muestras es $P_N(f)=\\frac1N|\\sum_{n=0}^{N-1}y[n]e^{-2\\pi ifn}|^2$; con ventana $w$ normalizada ($\\frac1L\\sum w^2=1$) se usa $\\frac1L|\\sum w[n]y[n]e^{-2\\pi ifn}|^2$.', interpretation: ['$r[0]=\\mathbb E\\,y^2=\\int_{-1/2}^{1/2}S$: la potencia total se reparte según $S$.', 'Ruido blanco: $r=\\sigma^2\\delta$, $S\\equiv\\sigma^2$.'], refs: [WE('artículo completo', 'definición del estimador por promediado de periodogramas modificados')] },
  ],
  theorems: [
    { id: 'psd-wk', convention: 'ordinaria', kind: 'teorema', name: 'Wiener–Khinchin para procesos de media móvil', provenance: 'laboratorio', statement: 'Si $y=h*x$ con $h$ finita y $x$ ruido blanco de varianza $\\sigma^2$, entonces $y$ es estacionario, $r[k]=\\sigma^2\\sum_nh[n]h[n+k]$ y $S(f)=\\sigma^2|H(f)|^2$ con $H(f)=\\sum h[n]e^{-2\\pi ifn}$.', hypotheses: ['$h$ de soporte finito', '$x$ ruido blanco'], conclusion: '$S=\\sigma^2|H|^2$', uses: ['dft-convolucion'],
      proof: { goal: 'Calcular la covarianza por bilinealidad.', strategy: '$\\mathbb E\\,x[i]x[j]=\\sigma^2\\delta_{ij}$.',
        steps: [
          { claim: '$\\mathbb E\\,y[n]y[n+k]=\\sum_{i,j}h[i]h[j]\\mathbb E\\,x[n-i]x[n+k-j]=\\sigma^2\\sum_ih[i]h[i+k]$, que no depende de $n$.', justification: 'Linealidad de la esperanza (sumas finitas).' },
          { claim: '$\\sum_kr[k]e^{-2\\pi ifk}=\\sigma^2\\sum_{i,k}h[i]h[i+k]e^{-2\\pi ifk}=\\sigma^2\\overline{H(f)}H(f)$ (cambio $j=i+k$, $h$ real).', justification: 'Correlación ↔ producto con el conjugado.', uses: ['dft-convolucion'] },
        ], conclusion: 'Filtrar ruido blanco «colorea» el espectro con $|H|^2$: es la base de los modelos ARMA.' },
      refs: [WE('artículo completo', 'relación entre espectro y autocovarianza', 'complementaria')] },
    { id: 'psd-sesgo', convention: 'ordinaria', kind: 'teorema', name: 'La media del periodograma es S convolucionada con el núcleo de Fejér', provenance: 'laboratorio', statement: '$\\mathbb E\\,P_N(f)=\\sum_{|k|<N}\\left(1-\\frac{|k|}N\\right)r[k]e^{-2\\pi ifk}=\\int_{-1/2}^{1/2}S(f-g)F_N(g)\\dd g$, con $F_N(g)=\\frac1N\\left(\\frac{\\sin\\pi Ng}{\\sin\\pi g}\\right)^2$ el núcleo de Fejér. En particular $\\mathbb E\\,P_N\\to S$ uniformemente si $S$ es continua (asintóticamente insesgado).', hypotheses: ['$r\\in\\ell^1$'], conclusion: 'sesgo = suavizado por Fejér', uses: ['den-fejer', 'den-fejer-nucleo'],
      proof: { goal: 'Desarrollar el módulo al cuadrado y tomar esperanzas.', strategy: 'Agrupar por diferencia de índices.',
        steps: [
          { claim: '$\\mathbb E\\,P_N=\\frac1N\\sum_{m,n<N}r[n-m]e^{-2\\pi if(n-m)}$; hay $N-|k|$ pares con $n-m=k$.', justification: 'Linealidad de la esperanza.' },
          { claim: 'Así $\\mathbb E\\,P_N=\\sum_{|k|<N}(1-\\frac{|k|}N)r[k]e^{-2\\pi ifk}$: son las medias de Cesàro de la serie de Fourier de $S$.', justification: 'Recuento.' },
          { claim: 'Las medias de Cesàro son la convolución con el núcleo de Fejér, que es un núcleo bueno: convergen uniformemente a $S$ continua.', justification: 'Teorema de Fejér.', uses: ['den-fejer', 'den-fejer-nucleo'] },
        ], conclusion: 'El sesgo es mayor cerca de picos estrechos de $S$: los lóbulos de Fejér «derraman» potencia (fuga).' },
      refs: [WE('artículo completo', 'esperanza del estimador como convolución del espectro con la ventana espectral', 'complementaria')] },
    { id: 'psd-inconsistente', kind: 'teorema', name: 'El periodograma del ruido blanco gaussiano es inconsistente', provenance: 'laboratorio', statement: 'Si $x$ es ruido blanco gaussiano de varianza $\\sigma^2$ y $f=\\frac jN$ con $0<j<\\frac N2$, entonces $\\mathbb E\\,P_N(f)=\\sigma^2$ y $\\operatorname{Var}P_N(f)=\\sigma^4$ para todo $N$. En esas frecuencias, $\\frac{2P_N}{\\sigma^2}$ tiene distribución $\\chi^2_2$ (exponencial).', hypotheses: ['ruido blanco gaussiano', 'frecuencias de la rejilla, $f\\ne0,\\frac12$'], conclusion: 'la varianza no tiende a $0$', uses: ['dft-ortogonal'],
      proof: { goal: 'Ver que la parte real e imaginaria de la DFT son gaussianas independientes.', strategy: 'Ortogonalidad discreta de senos y cosenos en la rejilla.',
        steps: [
          { claim: '$A=\\sum x[n]\\cos2\\pi fn$, $B=\\sum x[n]\\sin2\\pi fn$ son conjuntamente gaussianas, de media $0$ (combinaciones lineales de las mismas gaussianas independientes).', justification: 'Estabilidad de las gaussianas.' },
          { claim: '$\\operatorname{Var}A=\\sigma^2\\sum\\cos^2=\\frac{N\\sigma^2}2$, $\\operatorname{Var}B=\\frac{N\\sigma^2}2$, $\\operatorname{Cov}(A,B)=\\sigma^2\\sum\\cos\\sin=0$ en $f=j/N$.', justification: 'Ortogonalidad discreta.', uses: ['dft-ortogonal'] },
          { claim: 'Gaussianas incorreladas ⇒ independientes. $P_N=\\frac{A^2+B^2}N$: $\\mathbb E\\,P_N=\\sigma^2$; con $\\mathbb E\\,A^4=3(\\operatorname{Var}A)^2$, $\\operatorname{Var}(A^2)=2(\\frac{N\\sigma^2}2)^2$ y $\\operatorname{Var}P_N=\\frac{2\\cdot2(N\\sigma^2/2)^2}{N^2}=\\sigma^4$.', justification: 'Momentos gaussianos.' },
        ], conclusion: 'Aumentar $N$ afina la rejilla pero no reduce la fluctuación en cada frecuencia: hay que promediar.' },
      refs: [WE('artículo completo', 'varianza del estimador y distribución aproximada χ²', 'complementaria')] },
    { id: 'psd-welch', convention: 'ordinaria', kind: 'teorema', name: 'Método de Welch: la varianza cae como 1/K', provenance: 'laboratorio', statement: 'Se parte la señal en $K$ segmentos disjuntos de longitud $L$, se calcula en cada uno el periodograma con ventana $w$ (normalizada) y se promedian: $\\hat S=\\frac1K\\sum_{i=1}^KP^{(i)}$. Para ruido blanco gaussiano en frecuencias de la rejilla (ventana rectangular), $\\mathbb E\\,\\hat S=\\sigma^2$ y $\\operatorname{Var}\\hat S=\\frac{\\sigma^4}K$. En general, $\\mathbb E\\,\\hat S=S*\\frac1L|\\hat w|^2$: la resolución empeora a $\\sim1/L=K/N$.', hypotheses: ['segmentos independientes (ruido blanco, o media móvil con separación mayor que la longitud de $h$)'], conclusion: 'varianza $\\sigma^4/K$ a cambio de resolución $K/N$', uses: ['psd-inconsistente', 'psd-sesgo'],
      proof: { goal: 'Promediar variables independientes con la misma ley.', strategy: 'Varianza de una media.',
        steps: [
          { claim: 'Para ruido blanco, segmentos disjuntos son independientes; sus periodogramas también.', justification: 'Funciones de bloques disjuntos de variables independientes.' },
          { claim: 'Cada $P^{(i)}$ tiene media $\\sigma^2$ y varianza $\\sigma^4$ (teorema anterior con $N=L$).', justification: 'Inconsistencia.', uses: ['psd-inconsistente'] },
          { claim: '$\\operatorname{Var}\\frac1K\\sum P^{(i)}=\\frac1{K^2}\\cdot K\\sigma^4=\\frac{\\sigma^4}K$.', justification: 'Varianza de una suma de independientes.' },
          { claim: 'Sesgo: como en el teorema del sesgo, con $F_L$ (o $\\frac1L|\\hat w|^2$ con ventana) en lugar de $F_N$: núcleo más ancho.', justification: 'Mismo cálculo por segmento.', uses: ['psd-sesgo'] },
        ], conclusion: 'Welch además solapa los segmentos un 50 % con ventana de Hann: la correlación entre segmentos solapados es pequeña y se gana varianza sin perder más resolución.' },
      refs: [WE('artículo completo', 'promediado de periodogramas modificados con FFT, segmentos solapados y ventana')] },
  ],
  examples: [
    { title: 'Espectro de una media móvil', level: 1, statement: 'Hallar $S$ para $y[n]=x[n]+x[n-1]$.', solution: ['$H(f)=1+e^{-2\\pi if}$, $|H|^2=2+2\\cos2\\pi f=4\\cos^2\\pi f$.', '$S=4\\sigma^2\\cos^2\\pi f$: paso bajo.'], why: 'Wiener–Khinchin en el caso más simple.' },
    { title: 'Autocorrelación', level: 2, statement: 'Para el ejemplo anterior, calcular $r[k]$.', solution: ['$r[0]=2\\sigma^2$, $r[\\pm1]=\\sigma^2$, $r[k]=0$ si $|k|\\ge2$.', '$S=2\\sigma^2+2\\sigma^2\\cos2\\pi f$ ✓.'], why: 'Las dos vías coinciden.' },
    { title: 'Media del periodograma', level: 3, statement: 'Para el ejemplo, calcular $\\mathbb E\\,P_N(f)$.', solution: ['$\\mathbb E\\,P_N=2\\sigma^2+2(1-\\frac1N)\\sigma^2\\cos2\\pi f$.'], why: 'Sesgo $O(1/N)$ por el factor de Cesàro.' },
    { title: 'Cuántos segmentos', level: 4, statement: 'Con $N=4096$ muestras, se quiere una desviación relativa del $10\\,\\%$. ¿Cuántos segmentos y qué resolución?', solution: ['Desviación relativa $\\frac1{\\sqrt K}=0{,}1$ ⇒ $K=100$; con potencias de $2$, $K=128$, $L=32$.', 'Resolución $\\approx\\frac1{32}$ en frecuencia normalizada.'], why: 'El compromiso cuantificado.' },
    { title: 'Proceso autorregresivo', level: 5, statement: 'Hallar $S$ para $y[n]=ay[n-1]+x[n]$ con $|a|<1$.', solution: ['$y=\\sum_ka^kx[n-k]$ (media móvil infinita con $h\\in\\ell^1$).', '$S=\\frac{\\sigma^2}{|1-ae^{-2\\pi if}|^2}=\\frac{\\sigma^2}{1-2a\\cos2\\pi f+a^2}$.'], why: 'Con $a$ cerca de $1$, pico estrecho en $f=0$: ahí el sesgo de Fejér importa.' },
  ],
  counterexamples: [
    { title: 'Más datos no basta', violates: 'consistencia', statement: 'El periodograma de $10^6$ muestras de ruido blanco fluctúa tanto como el de $10^3$.', analysis: ['Var $=\\sigma^4$ para todo $N$.'] },
    { title: 'Promediar sin independencia', violates: 'independencia de segmentos', statement: 'Para $y[n]=ay[n-1]+x[n]$ con $a=0{,}999$, segmentos cortos están muy correlacionados.', analysis: ['La reducción $1/K$ sólo es aproximada; hace falta $L\\gg\\frac1{1-a}$.'] },
    { title: 'Señal determinista', violates: 'aleatoriedad estacionaria', statement: 'Para $\\cos(2\\pi f_0n)$, el periodograma crece como $N$ en $f_0$: no hay densidad, hay una delta.', analysis: ['El espectro de potencia de una sinusoide es una medida singular.'] },
    { title: 'No estacionario', violates: 'estacionariedad', statement: 'Un chirp (frecuencia creciente) tiene un periodograma que mezcla todas las frecuencias recorridas.', analysis: ['Para ver la evolución temporal se necesitan espectrogramas o wavelets (siguiente unidad).'] },
  ],
  experiments: [
    { id: 'welch', title: 'Periodograma frente a Welch en un proceso autorregresivo', studies: 'el periodograma de $N=4096$ muestras de $y[n]=0{,}9y[n-1]+x[n]$ (ruido blanco gaussiano, $\\sigma=1$) y el estimador de Welch con $K$ segmentos (ventana rectangular o Hann), frente a la densidad exacta $\\frac{1}{1-1{,}8\\cos2\\pi f+0{,}81}$',
      hypotheses: 'generador pseudoaleatorio con semilla fija y Box–Muller; FFT de cada segmento; se descarta un transitorio inicial de 500 muestras',
      params: 'el número de segmentos $K$ y la ventana', expected: 'desviación típica de $\\hat S/S$ cerca de $1/\\sqrt K$; con $K$ grande, sesgo visible en el pico de $f=0$',
      conclusion: 'el promediado cambia varianza por resolución exactamente como predice la teoría',
      cannotConclude: 'con una sola realización, la desviación medida es a su vez una estimación con error del orden de $1/\\sqrt{N/K}$.' },
  ],
  exercises: [
    { id: 'psd-e1', skill: 'comprension', difficulty: 1, prompt: '¿Cuál es el principal defecto del periodograma?',
      check: { type: 'opcion', options: [
        { text: 'Su varianza no disminuye al aumentar N.', correct: true, feedback: 'Es inconsistente.' },
        { text: 'Está sesgado para siempre.', correct: false, feedback: 'Es asintóticamente insesgado.' },
        { text: 'Es caro de calcular.', correct: false, feedback: 'Con FFT es barato.' },
        { text: 'Puede ser negativo.', correct: false, feedback: 'Es un módulo al cuadrado.' }] },
      hints: ['Calcula Var P_N para ruido blanco.', 'σ⁴.'], solution: ['Inconsistencia.'] },
    { id: 'psd-e2', skill: 'definicion', difficulty: 2, prompt: 'Marca las afirmaciones correctas sobre Welch.',
      check: { type: 'multiple', options: [
        { text: 'Reduce la varianza en un factor ≈ K.', correct: true, feedback: 'Sí.' },
        { text: 'Empeora la resolución a ≈ 1/L.', correct: true, feedback: 'Sí.' },
        { text: 'Elimina el sesgo.', correct: false, feedback: 'Lo aumenta (núcleo más ancho).' },
        { text: 'Requiere que los segmentos sean (casi) independientes.', correct: true, feedback: 'Para la reducción 1/K.' }] },
      hints: ['Varianza de una media.', 'Segmentos más cortos.'], solution: ['Varianza, resolución e independencia.'] },
    { id: 'psd-e3', skill: 'calculo', difficulty: 2, prompt: 'Para $y[n]=x[n]+x[n-1]$ con $\\sigma=1$, ¿cuánto vale $S(0)$?',
      check: { type: 'numero', value: 4, tol: 1e-9, misconceptions: [{ value: 2, tol: 1e-9, feedback: 'Ésa es la potencia r[0]; S(0) = |H(0)|² = 4.' }] },
      hints: ['S = σ²|H|².', 'H(0) = 2.'], solution: ['$4$.'] },
    { id: 'psd-e4', skill: 'demostracion', difficulty: 3, prompt: 'Ordena los pasos de la prueba de que la media del periodograma es S ∗ Fejér.',
      check: { type: 'orden', steps: [
        'Se desarrolla |Σ y[n]e^{−2πifn}|² como suma doble.',
        'Al tomar esperanzas aparece r[n − m].',
        'Hay N − |k| pares con n − m = k: factor (1 − |k|/N).',
        'Las medias de Cesàro son la convolución con el núcleo de Fejér.'], feedbackWrong: 'Suma doble → autocorrelación → recuento → Fejér.' },
      hints: ['Agrupa por diferencias.', 'Unidad de densidad.'], solution: ['Ver la prueba del teorema.'] },
    { id: 'psd-e5', skill: 'contraejemplo', difficulty: 2, prompt: '¿Para qué señal no tiene sentido la densidad espectral (crece con N en una frecuencia)?',
      check: { type: 'opcion', options: [
        { text: 'Una sinusoide pura.', correct: true, feedback: 'Su espectro es una delta.' },
        { text: 'Ruido blanco.', correct: false, feedback: 'S constante.' },
        { text: 'Un AR(1).', correct: false, feedback: 'S suave.' },
        { text: 'Una media móvil.', correct: false, feedback: 'S suave.' }] },
      hints: ['Potencia concentrada en un punto.', 'P_N(f₀) ≈ N/4.'], solution: ['La sinusoide.'] },
    { id: 'psd-e6', skill: 'computacional', difficulty: 3, prompt: 'En el experimento, con $K=16$ segmentos y ventana rectangular, ¿cuál es la desviación típica teórica de $\\hat S/S$?',
      check: { type: 'numero', value: 0.25, tol: 1e-9, misconceptions: [{ value: 1 / 16, tol: 1e-9, feedback: 'Eso es la varianza (1/K); la desviación es 1/√K.' }] },
      hints: ['Var = 1/K en unidades de S².', '√(1/16).'], solution: ['$\\frac1{\\sqrt{16}}=0{,}25$.'] },
    { id: 'psd-e7', skill: 'demostracion', difficulty: 4, prompt: 'Demuestra que para $y[n]=ay[n-1]+x[n]$ con $|a|<1$ (solución estacionaria $y=\\sum_ka^kx[n-k]$), $r[k]=\\frac{\\sigma^2a^{|k|}}{1-a^2}$ y $S(f)=\\frac{\\sigma^2}{|1-ae^{-2\\pi if}|^2}$. Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Calculé r[k] = σ² Σ_j a^j a^{j+k} = σ² a^k/(1 − a²) para k ≥ 0.', 'Sumé la serie geométrica de r[k]e^{−2πifk} en las dos direcciones.', 'Simplifiqué a σ²/|1 − a e^{−2πif}|².'] },
      hints: ['Wiener–Khinchin con h = aⁿ (n ≥ 0).', 'H(f) = 1/(1 − a e^{−2πif}).'], solution: ['Con $h[n]=a^n$: $H=\\frac1{1-ae^{-2\\pi if}}$ y $S=\\sigma^2|H|^2$; la autocorrelación es la serie geométrica indicada.'] },
    { id: 'psd-e8', skill: 'integrador', difficulty: 5, prompt: 'Relaciona el compromiso de Welch (varianza frente a resolución) con el principio de incertidumbre (unidad de Plancherel), el núcleo de Fejér (unidad de densidad) y las ventanas (unidad de muestreo). ¿Qué cantidad se conserva y qué se intercambia? Escríbelo y compáralo con la solución.',
      check: { type: 'autoevaluacion', checklist: ['Resolución ~ 1/L: longitud temporal × ancho espectral ≥ constante.', 'El sesgo es convolución con F_L o |ŵ|²/L (núcleo bueno).', 'La ventana baja la fuga lejana pero ensancha el lóbulo principal.', 'N = K·L fijo: más segmentos ⇒ menos varianza y menos resolución.'] },
      hints: ['¿Qué es fijo? N.', '¿Qué controla L?'], solution: ['Con $N=KL$ fijo: varianza $\\propto1/K$, resolución $\\propto1/L$; su producto es $\\propto1/N$.'] },
  ],
  connections: [
    '**Fejér:** el sesgo del periodograma es exactamente la convolución con el núcleo de Fejér.',
    '**Ventanas:** cada segmento de Welch hereda la fuga de su ventana.',
    '**LTI:** filtrar ruido blanco multiplica la densidad por $|H|^2$.',
    '**Wavelets (siguiente):** cuando el proceso no es estacionario, se necesita localizar en tiempo y frecuencia.',
  ],
  refs: [WE('artículo completo', 'método de Welch')],
};
