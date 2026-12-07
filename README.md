# Fourier y Laplace: explicación completa e interactiva

Sitio web de estudio sobre **series de Fourier**, **transformada de Fourier** y **transformada de Laplace**, con laboratorios animados en 2D y 3D.

**Ver el sitio:** https://tat5umi.github.io/Fourier-y-Laplace-explicaci-n-completa/

## Contenido

| Página | Laboratorios |
|---|---|
| `index.html` | Espiral 3D $e^{st}$ (Fourier = σ=0, Laplace = todo el plano) |
| `series.html` | Epiciclos, fenómeno de Gibbs y Parseval, cascada 3D tiempo/frecuencia, ecuación del calor en 3D |
| `fourier.html` | Máquina de enrollar, pares e incertidumbre, desplazamiento como hélice 3D, convolución animada, aliasing, filtrado con FFT, espectrograma 3D |
| `laplace.html` | Convergencia, superficie 3D \|F(s)\| con corte de Fourier, EDO paso a paso, masa-resorte con impulsos, arrastrar polos, contorno de Bromwich |
| `aplicaciones.html` | Circuito RLC y Bode, lugar de las raíces, membrana 3D, calor en ℝ, compresión con FFT 2D, teorema central del límite, paquete de ondas cuántico |
| `ejercicios.html` | 17 ejercicios con pistas y soluciones |
| `bibliografia.html` | Libros por tema y ruta de estudio |

## Técnica

HTML + canvas, sin frameworks. Las fórmulas usan [KaTeX](https://katex.org). El 3D es un motor propio pequeño en `assets/common.js` (proyección en perspectiva, ordenamiento por profundidad, sombreado de Lambert). La FFT es radix-2 propia.

Para verlo localmente: `python3 -m http.server` y abrir `http://localhost:8000`.
