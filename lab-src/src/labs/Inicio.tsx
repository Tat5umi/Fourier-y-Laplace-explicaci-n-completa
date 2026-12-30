import { Md, Tex } from '../ui/kit';

const LABS: { href: string; title: string; tex: string; text: string }[] = [
  { href: '#/ruta', title: 'Ruta de estudio', tex: '\\sup A\\to\\lim a_n\\to\\sum a_n\\to\\cdots', text: 'Mapa de dependencias desde los números reales hasta Fourier, Laplace, EDP y señales. Unidades con motivación, definiciones, demostraciones guiadas, ejemplos, contraejemplos, experimentos y ejercicios con corrección; el dominio se mide con ejercicios.' },
  { href: '#/constructor', title: 'Constructor matemático', tex: 'f(t)\\;\\mapsto\\;\\hat f(\\omega),\\;c_n,\\;F(s)', text: 'Escribe cualquier $f(t)$ con parámetros. Calcula su transformada de Fourier, su serie de Fourier o su transformada de Laplace, de forma simbólica cuando existe y siempre numérica, con estimación de error.' },
  { href: '#/verificacion', title: 'Verificación', tex: '\\|e_N\\|\\sim C\\,N^{-p}', text: 'Cuadraturas, series, inversión de Laplace y FFT contra resultados exactos. Órdenes de convergencia medidos, no supuestos, y casos donde un método falla.' },
  { href: '#/plano', title: 'Plano complejo', tex: '|F(\\sigma+i\\omega)|', text: 'Superficie $|F(s)|$ en 3D y coloreado de dominio. Polos, ceros y regiones de convergencia: la misma $F$ da señales distintas según la franja.' },
  { href: '#/edo', title: 'Sistemas dinámicos', tex: 'P(D)\\,y=g', text: 'EDO lineales de orden $n$ resueltas por Laplace en forma cerrada y contrastadas con Dormand–Prince y RK4. Transitorio, régimen forzado y estabilidad.' },
  { href: '#/senales', title: 'Señales y audio', tex: '|X_w(f)|,\\;S(t,f)', text: 'Espectro con ventanas medidas, fuga, resolución, aliasing y espectrograma. Señales sintéticas con componentes conocidas, CSV, archivos de audio o tu micrófono, procesados en tu dispositivo.' },
  { href: '#/convolucion', title: 'Convolución', tex: '\\widehat{f*g}=\\hat f\\,\\hat g', text: 'El área que se desliza, cuadratura frente a FFT, el teorema de convolución verificado, lineal frente a circular y el cruce $O(N^2)$ contra $O(N\\log N)$.' },
  { href: '#/incertidumbre', title: 'Incertidumbre', tex: '\\sigma_t\\,\\sigma_\\omega\\ge\\tfrac12', text: 'La cota medida por dos caminos independientes, la igualdad de la gaussiana, las funciones de Hermite y el rectángulo, donde $\\sigma_\\omega=\\infty$.' },
  { href: '#/edp', title: 'Ecuaciones en derivadas parciales', tex: 'u_t=\\alpha u_{xx}', text: 'Calor, ondas y Laplace por diferencias finitas frente a la serie de Fourier o d\'Alembert: estabilidad de von Neumann, CFL, oscilaciones de Crank–Nicolson, energía, dispersión numérica y SOR.' },
  { href: '#/python', title: 'Python', tex: 'X_k=\\sum x_n e^{-2\\pi i kn/N}', text: 'Escribe tu propio programa y ejecútalo en el navegador: la DFT desde su definición, el pico de Gibbs, una integral de Laplace truncada.' },
  { href: '#/cuaderno', title: 'Cuaderno de investigación', tex: '\\text{pregunta}\\to\\text{conclusión}', text: 'Pregunta, hipótesis, método, resultados y conclusiones. Compara corridas y exporta todo en JSON o CSV.' },
  { href: '#/pruebas', title: 'Pruebas del motor', tex: '86\\ \\text{pruebas}', text: 'La batería de validación completa, ejecutada en tu navegador.' },
];

export default function Inicio() {
  return (
    <div className="lab-page home">
      <header className="labhead">
        <h1>Laboratorio de Fourier y Laplace</h1>
        <p className="sub">Un lugar para hacer experimentos matemáticos: proponer una función, calcular, medir el error, comparar métodos y decidir qué se puede afirmar. Todo se calcula en tu dispositivo.</p>
      </header>
      <section className="three">
        <div><h2>Visual</h2><Md>{'Observar el fenómeno: gráficas, superficies, animaciones. Sirve para formular conjeturas. **No demuestra nada.**'}</Md></div>
        <div><h2>Computacional</h2><Md>{'Calcular con algoritmos de error controlado, medir normas $L^1$, $L^2$, $L^\\infty$, órdenes de convergencia y tiempos, y comparar métodos.'}</Md></div>
        <div><h2>Teórico</h2><Md>{'Definiciones, hipótesis, teoremas, demostraciones y contraejemplos, con referencia al libro y la sección.'}</Md></div>
      </section>
      <section className="labcards">
        {LABS.map((l) => (
          <a key={l.href} href={l.href} className="labcard">
            <span className="lc-tex"><Tex tex={l.tex} /></span>
            <b>{l.title}</b>
            <Md as="span">{l.text}</Md>
          </a>
        ))}
      </section>
      <section className="honest">
        <h2>Qué garantiza este laboratorio y qué no</h2>
        <ul>
          <li><Md as="span">{'Cada resultado numérico viene con su método y una estimación de error. Cuando el resultado es exacto (simbólico o por residuos), se marca como **exacto**; cuando es aproximado, como **aprox.**'}</Md></li>
          <li><Md as="span">{'Si los parámetros no tienen sentido (una integral que diverge, una función no definida, un crecimiento superexponencial), el laboratorio **lo dice y se detiene** en vez de mostrar una gráfica falsa.'}</Md></li>
          <li><Md as="span">{'Una buena concordancia numérica sugiere, pero no prueba, un teorema. Las demostraciones están en la pestaña *Teórico*.'}</Md></li>
          <li><Md as="span">{'Los algoritmos se comprueban automáticamente contra resultados conocidos: ver **Pruebas**.'}</Md></li>
        </ul>
      </section>
    </div>
  );
}
