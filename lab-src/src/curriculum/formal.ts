/**
 * Capa formal (propuesta, eje A): qué dice Lean 4 / Mathlib de cada resultado estrella.
 *
 * Cada nombre de declaración se comprobó en el código fuente de Mathlib en el commit
 * `MATHLIB.commit` (script `tools/verificar_mathlib.py`, que regenera `formal/mathlib-decls.json`).
 * La CI (`.github/workflows/formal.yml`) los vuelve a comprobar con `#check` contra Mathlib.
 *
 * Estados:
 * - `mathlib`: la conclusión principal está en Mathlib con las hipótesis del laboratorio o más débiles
 *   (puede faltar alguna parte accesoria, que se dice en `diferencias`);
 * - `mathlib-parcial`: Mathlib tiene una versión, pero con hipótesis distintas, en otro marco
 *   o sólo para una parte del enunciado;
 * - `proyecto-externo`: formalizado fuera de Mathlib;
 * - `ausente`: no se encontró en Mathlib (búsqueda por nombre y tema en Analysis, MeasureTheory y Topology).
 *
 * Enlazar una declaración NO quiere decir que la prueba del laboratorio esté verificada: es la
 * prueba de Mathlib la que lo está, de un enunciado que puede diferir del nuestro.
 */
export type FormalStatus = 'mathlib' | 'mathlib-parcial' | 'proyecto-externo' | 'ausente';
export interface Formal {
  status: FormalStatus;
  /** Nombres completos de declaraciones de Mathlib (o del proyecto externo). */
  decls: string[];
  /** En qué difiere el enunciado formal del laboratorio. Obligatorio salvo coincidencia exacta. */
  diferencias: string[];
  /** Para `proyecto-externo`: repositorio y commit consultados. */
  externo?: { repo: string; commit: string; fecha: string };
  /** Para `ausente`: declaraciones relacionadas que sí existen. */
  relacionadas?: string[];
}

export const MATHLIB = { commit: '0d82bbd214ae1c2eea21ef3954448dfa8ca8b35e', fecha: '2026-12-30' };

export const FORMAL_STATUS_LABEL: Record<FormalStatus, string> = {
  mathlib: 'En Mathlib',
  'mathlib-parcial': 'En Mathlib, en otra versión',
  'proyecto-externo': 'Formalizado fuera de Mathlib',
  ausente: 'Sin formalizar en Mathlib',
};

const CONV_F = 'Mathlib usa la misma convención que el laboratorio: $\\hat f(\\xi)=\\int f(x)e^{-2\\pi i x\\xi}\\dd x$ (`Real.fourier_eq`).';
const BOCHNER0 = 'En Mathlib la integral de una función no integrable vale $0$ por convención; por eso algunos enunciados no piden integrabilidad: para $f\\in L^1$ dicen lo mismo que el laboratorio.';
const CIRCULO = 'En el círculo, Mathlib trabaja en `AddCircle T` con la medida de Haar normalizada a masa $1$ (equivale al factor $\\frac1{2\\pi}$ del laboratorio).';

export const FORMAL: Record<string, Formal> = {
  // ---------------------------------------------------------------- transformada de Fourier en ℝ
  'tf-basicas': { status: 'mathlib-parcial', decls: ['Real.norm_fourier_le_integral_norm', 'VectorFourier.fourierIntegral_continuous'],
    diferencias: [CONV_F, 'Mathlib da la cota $|\\hat f(\\xi)|\\le\\|f\\|_1$ y la continuidad; la continuidad *uniforme* no está en estos enunciados.'] },
  'tf-rl': { status: 'mathlib', decls: ['Real.zero_at_infty_fourier'], diferencias: [BOCHNER0, 'El límite se expresa con el filtro `cocompact ℝ` (es decir, $|\\xi|\\to\\infty$).'] },
  'tf-integral-gauss': { status: 'mathlib', decls: ['integral_gaussian'], diferencias: ['Mathlib: $\\int e^{-bx^2}\\dd x=\\sqrt{\\pi/b}$; con $b=\\pi$ da $1$. La prueba de Mathlib no es la del laboratorio.'] },
  'tf-gauss': { status: 'mathlib', decls: ['fourier_gaussian_pi'], diferencias: ['Mathlib trata la familia $e^{-\\pi b x^2}$ con $b\\in\\mathbb C$, $\\operatorname{Re}b>0$; $b=1$ es el enunciado del laboratorio y $b=1/\\delta$ da el núcleo dilatado.'] },
  'tf-convolucion': { status: 'mathlib-parcial', decls: ['Real.fourier_mul_convolution_eq'],
    diferencias: ['Enlazamos sólo $\\widehat{f*g}=\\hat f\\,\\hat g$ para $f,g\\in L^1$; que $f*g\\in L^1$ con $\\|f*g\\|_1\\le\\|f\\|_1\\|g\\|_1$ no está en este enlace.'] },
  'tf-reglas': { status: 'mathlib-parcial', decls: ['Real.fourier_deriv'],
    diferencias: ['Sólo la regla de la derivada: Mathlib pide $f$ derivable, $f,f\'\\in L^1$ (no pide $f\\to0$, que se deduce). Traslación, modulación y dilatación no están enlazadas.'] },
  'tf-inversion': { status: 'mathlib-parcial', decls: ['Continuous.fourierInv_fourier_eq'],
    diferencias: ['Mathlib supone además $f$ continua y concluye la igualdad en todo punto. La versión c.t.p. para $f\\in L^1$ sin continuidad y la unicidad no están en este enlace.'] },
  'pl-plancherel': { status: 'mathlib-parcial', decls: ['MeasureTheory.Lp.norm_fourier_eq'],
    diferencias: ['Mathlib define $\\mathcal F$ directamente en $L^2$ y prueba $\\|\\mathcal Ff\\|_2=\\|f\\|_2$. No enlazamos un lema que identifique ese $\\mathcal Ff$ con la integral cuando $f\\in L^1\\cap L^2$ (no lo comprobamos).'] },
  'pl-extension': { status: 'mathlib-parcial', decls: ['MeasureTheory.Lp.fourierTransformₗᵢ', 'MeasureTheory.Lp.norm_fourier_eq'],
    diferencias: ['Mathlib construye $\\mathcal F:L^2\\to L^2$ como isometría lineal, en $\\mathbb R^n$ y no sólo en $\\mathbb R$. La fórmula $\\mathcal Ff=\\lim_R\\widehat{f\\mathbf 1_{[-R,R]}}$ no está en el enlace.'] },
  'pl-unitario': { status: 'mathlib-parcial', decls: ['MeasureTheory.Lp.fourierTransformₗᵢ', 'MeasureTheory.Lp.instFourierPair'],
    diferencias: ['Biyectividad e isometría (y con ellas Parseval) sí; la fórmula de inversión como límite de $\\int_{-R}^R$ y $\\mathcal F^2f=f(-\\cdot)$ no están enlazadas.'] },
  // ---------------------------------------------------------------- distribuciones
  'dist-schwartz': { status: 'mathlib', decls: ['SchwartzMap.fourierTransformCLM', 'SchwartzMap.instFourierPair', 'SchwartzMap.instFourierInvPair'],
    diferencias: ['Mathlib lo hace en $\\mathbb R^n$ con valores vectoriales: $\\mathcal F$ es lineal continua en $\\mathcal S$ y tiene inversa a ambos lados. La cota explícita con $(2\\pi)^{-k}$ no está.'] },
  'dist-poisson': { status: 'mathlib', decls: ['Real.tsum_eq_tsum_fourier_of_rpow_decay'],
    diferencias: ['Hipótesis más débiles: $f$ continua con $f$ y $\\hat f$ en $O(|x|^{-b})$, $b>1$; vale para toda $\\varphi\\in\\mathcal S$. En $x=0$ da $\\sum\\varphi(n)=\\sum\\hat\\varphi(n)$. La forma distribucional $\\widehat{Ш}=Ш$ no está.'] },
  // ---------------------------------------------------------------- series de Fourier en L²
  'fl-ortonormal': { status: 'mathlib', decls: ['AddCircle.orthonormal_fourier'], diferencias: [CIRCULO] },
  'fl-parseval': { status: 'mathlib', decls: ['AddCircle.tsum_sq_fourierCoeff', 'HilbertBasis.tsum_inner_mul_inner'],
    diferencias: [CIRCULO, 'La forma polarizada sale de la base de Hilbert `AddCircle.fourierBasis`; la versión en senos y cosenos no está.'] },
  'fl-completo': { status: 'mathlib', decls: ['AddCircle.span_fourier_closure_eq_top', 'AddCircle.hasSum_fourier_series_L2'],
    diferencias: [CIRCULO, '`HasSum` sobre $\\mathbb Z$ es convergencia incondicional, más fuerte que la de las sumas simétricas $S_Nf$.'] },
  'fl-isomorfismo': { status: 'mathlib', decls: ['AddCircle.fourierBasis'], diferencias: [CIRCULO, 'Una `HilbertBasis` es, por definición, una isometría lineal sobre $\\ell^2$.'] },
  'fl-abs-uniforme': { status: 'mathlib-parcial', decls: ['AddCircle.hasSum_fourier_series_of_summable'],
    diferencias: ['Mathlib supone $f$ continua y concluye convergencia uniforme (incondicional) a $f$. El caso $f\\in L^2$, donde el límite coincide con $f$ sólo c.t.p., no está en el enlace.'] },
  // ---------------------------------------------------------------- Hilbert y análisis funcional
  'h-cs': { status: 'mathlib-parcial', decls: ['norm_inner_le_norm'], diferencias: ['Sólo la desigualdad; el caso de igualdad y la desigualdad triangular no están enlazados.'] },
  'h-bessel': { status: 'mathlib', decls: ['Orthonormal.tsum_inner_products_le'], diferencias: ['Para familias ortonormales con cualquier índice. Que $\\langle f,e_n\\rangle\\to0$ no está enlazado.'] },
  'h-proyeccion': { status: 'mathlib-parcial', decls: ['exists_norm_eq_iInf_of_complete_convex', 'Submodule.orthogonalProjectionOnto'],
    diferencias: ['La existencia del punto más cercano está para convexos completos (más general). La unicidad y la caracterización $f-Pf\\perp M$ están en otros lemas que no enlazamos.'] },
  'op-riesz': { status: 'mathlib', decls: ['InnerProductSpace.toDual'], diferencias: ['Mathlib da una equivalencia isométrica (semilineal) $H\\cong H\'$, que contiene existencia, unicidad y $\\|\\varphi\\|=\\|z\\|$.'] },
  'so-laxmilgram': { status: 'mathlib-parcial', decls: ['IsCoercive.continuousLinearEquivOfBilin'],
    diferencias: ['Mathlib representa $a$ por un operador y prueba que es un isomorfismo continuo; la cota $\\|u\\|\\le\\|F\\|/\\alpha$ no está enlazada.'] },
  'af-bs': { status: 'mathlib', decls: ['banach_steinhaus'], diferencias: ['El contrapositivo (densidad del conjunto donde el supremo es infinito) no está enlazado.'] },
  'af-hb': { status: 'mathlib', decls: ['exists_extension_norm_eq'], diferencias: ['Vale sobre $\\mathbb R$ y $\\mathbb C$. Los corolarios no están enlazados.'] },
  'af-abierta': { status: 'mathlib', decls: ['ContinuousLinearMap.isOpenMap', 'LinearMap.continuous_of_isClosed_graph'], diferencias: ['El corolario de la inversa acotada no está enlazado.'] },
  'es-fredholm': { status: 'mathlib-parcial', decls: ['IsCompactOperator.hasEigenvalue_or_mem_resolventSet'],
    diferencias: ['Mathlib: para $T$ compacto (no hace falta autoadjunto) y $\\lambda\\ne0$, o $\\lambda$ es autovalor o $T-\\lambda$ es invertible. La fórmula espectral de la inversa no está.'] },
  // ---------------------------------------------------------------- integración de Lebesgue
  'lp-riesz-fischer': { status: 'mathlib-parcial', decls: ['MeasureTheory.Lp.instCompleteSpace'],
    diferencias: ['Completitud para cualquier medida y $1\\le p\\le\\infty$. La subsucesión que converge c.t.p. está en otro lema que no enlazamos.'] },
  'cl-levi': { status: 'mathlib-parcial', decls: ['MeasureTheory.lintegral_iSup'],
    diferencias: ['Mathlib la enuncia para la integral de funciones medibles con valores en $[0,\\infty]$, sin pedir que las integrales estén acotadas. El laboratorio sigue a Apostol (clase $L(I)$); pasar de una a otra es estándar, pero no está hecho aquí.'] },
  'cl-fatou': { status: 'mathlib-parcial', decls: ['MeasureTheory.lintegral_liminf_le'], diferencias: ['Igual que Levi: integral en $[0,\\infty]$ de funciones medibles.'] },
  'cl-dominada-thm': { status: 'mathlib', decls: ['MeasureTheory.tendsto_integral_of_dominated_convergence'],
    diferencias: ['Mathlib pide medibilidad explícita (en Apostol va dentro de $f_n\\in L(I)$) y vale para cualquier medida. Que $\\int|f_n-f|\\to0$ no está enlazado.'] },
  'cl-derivar': { status: 'mathlib-parcial', decls: ['hasDerivAt_integral_of_dominated_loc_of_deriv_le'], diferencias: ['Hipótesis locales en un entorno de $x_0$ y medibilidad explícita; concluye la derivada en $x_0$.'] },
  'fub-fubini': { status: 'mathlib', decls: ['MeasureTheory.integral_prod'], diferencias: ['Para medidas σ-finitas generales; la otra iterada está en `MeasureTheory.integral_prod_symm` (no enlazada).'] },
  'fub-tonelli': { status: 'mathlib-parcial', decls: ['MeasureTheory.lintegral_prod'],
    diferencias: ['Mathlib da Tonelli para funciones con valores en $[0,\\infty]$; el criterio de integrabilidad de Tonelli–Hobson sale combinándolo con Fubini (no está enlazado).'] },
  'lp-holder': { status: 'mathlib-parcial', decls: ['ENNReal.lintegral_mul_le_Lp_mul_Lq'], diferencias: ['Forma con integrales en $[0,\\infty]$ y exponentes conjugados finitos; los casos $p=1,\\infty$ no están en este enlace.'] },
  'lp-minkowski': { status: 'mathlib', decls: ['MeasureTheory.eLpNorm_add_le'], diferencias: ['En términos de `eLpNorm`, con valores en $[0,\\infty]$, para $1\\le p$.'] },
  // ---------------------------------------------------------------- análisis real
  'den-weierstrass': { status: 'mathlib', decls: ['exists_polynomial_near_continuousMap', 'polynomialFunctions_closure_eq_top'], diferencias: [] },
  'den-arzela': { status: 'mathlib-parcial', decls: ['BoundedContinuousFunction.arzela_ascoli'],
    diferencias: ['Mathlib da la compacidad de la clausura de una familia equicontinua con valores en un compacto; la versión con subsucesión requiere además pasar a compacidad secuencial.'] },
  'u-continuidad': { status: 'mathlib-parcial', decls: ['TendstoUniformly.continuous'], diferencias: ['Versión global (continuidad en todo punto), no en un punto $c$.'] },
  'u-mtest': { status: 'mathlib', decls: ['tendstoUniformly_tsum'], diferencias: ['Convergencia uniforme de las sumas sobre conjuntos finitos (incondicional), más fuerte que la de las sumas parciales.'] },
  'c-bolzano': { status: 'mathlib', decls: ['intermediate_value_Icc'], diferencias: ['Mathlib da el valor intermedio en órdenes generales; Bolzano, con $c\\in(a,b)$, es un caso particular.'] },
  'c-extremos': { status: 'mathlib', decls: ['IsCompact.exists_isMaxOn', 'IsCompact.exists_isMinOn'], diferencias: ['En cualquier compacto no vacío.'] },
  'c-heine': { status: 'mathlib', decls: ['IsCompact.uniformContinuousOn_of_continuous'], diferencias: ['En cualquier compacto de un espacio uniforme.'] },
  'd-rolle': { status: 'mathlib', decls: ['exists_deriv_eq_zero'],
    diferencias: ['Mathlib no pide derivabilidad: si $f$ no es derivable en $c$, `deriv f c` vale $0$ por convención. Con $f$ derivable dice lo mismo que el laboratorio.'] },
  'd-tvm': { status: 'mathlib', decls: ['exists_deriv_eq_slope'], diferencias: [] },
  'ri-tfc1': { status: 'mathlib-parcial', decls: ['intervalIntegral.integral_hasDerivAt_right'], diferencias: ['Para la integral de Lebesgue, no la de Riemann. Que $F$ sea de Lipschitz no está enlazado.'] },
  'ri-tfc2': { status: 'mathlib-parcial', decls: ['intervalIntegral.integral_eq_sub_of_hasDerivAt'],
    diferencias: ['Integral de Lebesgue. Esta versión pide derivada en todo $[a,b]$; la que sólo la pide en $(a,b)$ es otra variante, no enlazada.'] },
  's-bw': { status: 'mathlib', decls: ['tendsto_subseq_of_bounded'], diferencias: ['En espacios métricos propios (por ejemplo $\\mathbb R^n$).'] },
  'k-cerrado-acotado': { status: 'mathlib', decls: ['IsCompact.isClosed', 'IsCompact.isBounded'], diferencias: [] },
  'cmp-banach': { status: 'mathlib', decls: ['ContractingWith.fixedPoint_isFixedPt', 'ContractingWith.fixedPoint_unique', 'ContractingWith.tendsto_iterate_fixedPoint', 'ContractingWith.apriori_dist_iterate_fixedPoint_le'], diferencias: [] },
  'edo-picard': { status: 'mathlib-parcial', decls: ['IsPicardLindelof.exists_eq_forall_mem_Icc_hasDerivWithinAt', 'ODE_solution_unique_of_mem_Icc'],
    diferencias: ['Versión local, con hipótesis en una bola; la existencia global en todo el intervalo y la convergencia uniforme de las iteradas no están enlazadas.'] },
  'edo-gronwall': { status: 'mathlib-parcial', decls: ['norm_le_gronwallBound_of_norm_deriv_right_le'], diferencias: ['Forma diferencial ($\\|f\'\\|\\le K\\|f\\|+\\varepsilon$), no la integral del laboratorio.'] },
  // ---------------------------------------------------------------- variable compleja
  'ca-formula': { status: 'mathlib', decls: ['DiffContOnCl.circleIntegral_sub_inv_smul'], diferencias: ['Para circunferencias; la versión general con índice $n(\\gamma,z)$ no está.'] },
  'ca-liouville': { status: 'mathlib-parcial', decls: ['Differentiable.apply_eq_apply_of_bounded', 'Complex.exists_root'], diferencias: ['Liouville y el teorema fundamental del álgebra; las desigualdades de Cauchy no están enlazadas.'] },
  'la-taylor': { status: 'mathlib', decls: ['DifferentiableOn.hasFPowerSeriesOnBall'], diferencias: ['Con la bola cerrada dentro del dominio; los coeficientes se dan por la integral de Cauchy.'] },
  'la-ceros': { status: 'mathlib-parcial', decls: ['AnalyticOnNhd.eqOn_of_preconnected_of_frequently_eq'], diferencias: ['El teorema de identidad; el orden de los ceros no está enlazado.'] },
  'la-maximo': { status: 'mathlib-parcial', decls: ['Complex.norm_le_of_forall_mem_frontier_norm_le'], diferencias: ['Sólo el corolario: el máximo en un acotado se alcanza en la frontera.'] },
  // ---------------------------------------------------------------- series
  'se-leibniz': { status: 'mathlib-parcial', decls: ['Antitone.tendsto_alternating_series_of_tendsto_zero'], diferencias: ['Convergencia sí; la cota $|s-s_n|\\le b_{n+1}$ no está enlazada.'] },
  'se-condensacion': { status: 'mathlib', decls: ['summable_condensed_iff_of_nonneg', 'Real.summable_one_div_nat_rpow'], diferencias: [] },
  'se-comparacion': { status: 'mathlib', decls: ['Summable.of_norm_bounded'], diferencias: ['La cota se pide para todo $n$; desde un $N$ se reduce cambiando finitos términos.'] },
  // ---------------------------------------------------------------- fuera de Mathlib
  'nu-carleson': { status: 'proyecto-externo', decls: ['classical_carleson'],
    externo: { repo: 'https://github.com/fpvandoorn/carleson', commit: '1e6035263958c4f205ad23aec2de548c7fa01f64', fecha: '2026-12-27' },
    diferencias: ['El proyecto verifica el caso de $f$ **continua** y $2\\pi$-periódica. Según su README, la versión $L^p$, $p>1$ (Carleson–Hunt, que incluye el $L^2$ del laboratorio), está enunciada pero su prueba aún depende de `sorry`.'] },
  're-teorema': { status: 'ausente', decls: [], diferencias: [], relacionadas: ['DiffContOnCl.circleIntegral_sub_inv_smul'] },
  'ar-rouche': { status: 'ausente', decls: [], diferencias: [] },
  'pl-heisenberg': { status: 'ausente', decls: [], diferencias: [] },
  'mu-shannon': { status: 'ausente', decls: [], diferencias: [], relacionadas: ['Real.sinc'] },
  'den-fejer': { status: 'ausente', decls: [], diferencias: [], relacionadas: ['AddCircle.span_fourier_closure_eq_top'] },
  'es-espectral': { status: 'ausente', decls: [], diferencias: ['Mathlib tiene el teorema espectral en dimensión finita, no el de operadores compactos.'], relacionadas: ['LinearMap.IsSymmetric.eigenvectorBasis'] },
  'ld-existencia': { status: 'ausente', decls: [], diferencias: ['No hay transformada de Laplace en Mathlib; sí la de Mellin, que se le relaciona por un cambio de variable.'], relacionadas: ['mellin'] },
  'br-formula': { status: 'ausente', decls: [], diferencias: ['La inversión de Mellin es la versión más cercana: se relaciona con Bromwich por $t=e^{-u}$, pero el enlace no está hecho.'], relacionadas: ['mellinInv_mellin_eq'] },
};

/** Código Lean que comprueba las declaraciones de un resultado; se abre en live.lean-lang.org. */
export function leanSnippet(id: string): string | null {
  const f = FORMAL[id]; if (!f) return null;
  const names = f.status === 'proyecto-externo' ? [] : [...f.decls, ...(f.relacionadas ?? [])];
  if (!names.length) return null;
  return ['import Mathlib', '', `-- ${id}: ${FORMAL_STATUS_LABEL[f.status]} (Mathlib ${MATHLIB.commit.slice(0, 7)}, ${MATHLIB.fecha})`, ...names.map((n) => `#check @${n}`), ''].join('\n');
}
/** Página de la documentación de Mathlib que busca la declaración. */
export const mathlibDocUrl = (name: string) => 'https://leanprover-community.github.io/mathlib4_docs/find/?pattern=' + encodeURIComponent(name) + '#doc';
export const leanUrl = (code: string) => 'https://live.lean-lang.org/#code=' + encodeURIComponent(code);

/** Todas las declaraciones de Mathlib citadas (para la CI). */
export const ALL_MATHLIB_DECLS = [...new Set(Object.values(FORMAL).filter((f) => f.status !== 'proyecto-externo').flatMap((f) => [...f.decls, ...(f.relacionadas ?? [])]))].sort();
