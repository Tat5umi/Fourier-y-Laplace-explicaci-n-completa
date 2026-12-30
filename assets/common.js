/* Utilidades compartidas: navegación, KaTeX, gráficas 2D, motor 3D, animación, FFT, integradores. */
(function(){
// La página se enseña cuando están compuestas las fórmulas de la primera pantalla; las demás siguen por debajo, sin que el texto a la vista salte.
// Lo pone y lo quita este guion (sin JavaScript se ve todo desde el principio); si algo falla, se muestra a los 1,5 s.
const raiz=document.documentElement,muestra=()=>raiz.classList.remove('componiendo');
raiz.classList.add('componiendo');setTimeout(muestra,1500);
const PAGES=[
  ['index.html','Inicio'],
  ['series.html','Series de Fourier'],
  ['fourier.html','Transformada de Fourier'],
  ['laplace.html','Transformada de Laplace'],
  ['transformada-z.html','Transformada Z'],
  ['edp.html','EDP'],
  ['aplicaciones.html','Aplicaciones'],
  ['ejercicios.html','Ejercicios'],
  ['bibliografia.html','Bibliografía'],
  ['lab/index.html','Laboratorio']
];
const MACROS={"\\sin":"\\operatorname{sen}","\\sinh":"\\operatorname{senh}","\\arcsin":"\\operatorname{arcsen}","\\sinc":"\\operatorname{sinc}","\\Res":"\\operatorname{Res}","\\R":"\\mathbb{R}","\\C":"\\mathbb{C}","\\N":"\\mathbb{N}","\\Z":"\\mathbb{Z}",
  "\\Lap":"\\mathcal{L}","\\Fou":"\\mathcal{F}","\\Real":"\\operatorname{Re}","\\Imag":"\\operatorname{Im}","\\dd":"\\mathop{}\\!\\mathrm{d}","\\sgn":"\\operatorname{sgn}","\\erfc":"\\operatorname{erfc}","\\rect":"\\operatorname{rect}"};
// En el código y en las fórmulas fuente los decimales van con punto; al mostrarlos, con coma.
window.coma=s=>String(s).replace(/(\d)\.(?=\d)/g,'$1,');
const comaTex=t=>t.replace(/(\d)\.(?=\d)/g,'$1{,}');
window.renderMath=function(el){
  if(window.renderMathInElement) renderMathInElement(el||document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],macros:MACROS,preProcess:comaTex,throwOnError:false});
};
// Marca de convención de Fourier: cada bloque con una fórmula que depende de ella lleva data-conv (docs/ARQUITECTURA.md).
const CONV={
  angular:['frecuencia angular ω','Convención angular: transformada ∫ f(t) e^(−iωt) dt; el factor 1/2π va en la inversa y en Plancherel.'],
  ordinaria:['frecuencia ordinaria (Hz)','Convención ordinaria: transformada ∫ f(t) e^(−2πiξt) dt; la inversa no lleva factor. ω = 2πξ.'],
  dft:['DFT, 1/N en la inversa','Transformada discreta: suma de xₙ e^(−2πikn/N); el factor 1/N va en la inversa.'],
  ambas:null // vale igual en las dos: queda inventariada, sin rótulo
};
/* Compone por bloques, de arriba abajo. Si se llega con un ancla o se va a imprimir, todo de una vez. */
function componer(){
  const principal=document.querySelector('main'),destino=location.hash.length>1&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const cola=[...document.body.children].flatMap(e=>e===principal?[...e.children]:e.matches('script')?[]:[e]);
  const tanda=hasta=>{while(cola.length&&!hasta())renderMath(cola.shift());};
  const todo=()=>tanda(()=>false);
  addEventListener('beforeprint',todo);
  if(destino){
    todo();muestra();
    // Al llegar las fuentes y dibujarse las gráficas todavía cambia algo de altura: se recoloca mientras el lector no toque nada.
    let quieto=true;['wheel','touchstart','keydown','pointerdown'].forEach(t=>addEventListener(t,()=>{quieto=false;},{once:true,passive:true}));
    const va=()=>{if(quieto)destino.scrollIntoView({behavior:'instant'});};
    va();document.fonts.ready.then(va);addEventListener('load',()=>{va();setTimeout(va,300);});
    return;
  }
  tanda(()=>cola[0].getBoundingClientRect().top>innerHeight*1.5);muestra();
  const sigue=()=>{const t=performance.now();tanda(()=>performance.now()-t>12);if(cola.length)setTimeout(sigue);};
  requestAnimationFrame(()=>setTimeout(sigue));
}
function markConventions(){
  document.querySelectorAll('[data-conv]').forEach(el=>{
    const c=CONV[el.dataset.conv];if(!c)return;
    const a=document.createElement('a');a.className='conv';a.href='fourier.html#convenciones';a.textContent=c[0];a.title=c[1];
    a.setAttribute('aria-label','Convención de Fourier de este bloque: '+c[0]);
    const lbl=el.querySelector(':scope>.lbl');
    if(lbl)lbl.append(' ',a);else if(el.classList.contains('tablewrap'))el.prepend(a);else el.append(' ',a);
  });
}
/* ===== Lector de pantalla: nombre hablado de los mandos y descripción de las gráficas ===== */
const DICHO={sigma:'sigma',omega:'omega',xi:'xi',mu:'mu',zeta:'zeta',kappa:'kappa',theta:'theta',alpha:'alfa'};
window.texDicho=t=>t.replace(/\\([a-z]+)/gi,(_,n)=>DICHO[n]||n).replace(/_\{?(\w+)\}?/g,' sub $1').replace(/[{}\\]/g,'').replace(/\//g,' sobre ').replace(/(\w)\((\w)\)/g,'$1 de $2').trim();
function accesible(){
  // Una etiqueta que sólo tiene una fórmula dejaría el mando sin nombre legible. Se lee antes de componer con KaTeX.
  document.querySelectorAll('.controls label').forEach(l=>{const m=l.querySelector('input,select');if(!m)return;
    const t=[...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join(' ').replace(/\$([^$]+)\$/g,(_,x)=>texDicho(x)).replace(/\s+/g,' ').trim();
    if(t)m.setAttribute('aria-label',t);});
  // El valor ya lo anuncia el deslizador (aria-valuetext).
  document.querySelectorAll('.controls output').forEach(o=>o.setAttribute('aria-hidden','true'));
  // La lectura numérica del laboratorio completa la descripción de sus gráficas.
  document.querySelectorAll('.lab').forEach(l=>{const r=l.querySelector('.readout[id]');if(r)l.querySelectorAll('canvas').forEach(c=>c.setAttribute('aria-describedby',r.id));});
}
window.LOGO=function(id){return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a5ea8"/><stop offset="1" stop-color="#14213d"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#${id})"/><path d="M5 41 C 13 23, 21 23, 29 36 S 45 50, 59 25" fill="none" stroke="#ff7a68" stroke-width="3.2" stroke-linecap="round"/><path d="M44.5 12.5 C 41 7.5, 35 9, 34.2 17 L 29.6 47 C 28.6 55, 22.5 56.5, 19 51.5" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="45" cy="14.8" r="3.3" fill="#fff"/><circle cx="19" cy="49.2" r="3.3" fill="#fff"/></svg>`;};
document.addEventListener('DOMContentLoaded',()=>{
  const here=(location.pathname.split('/').pop()||'index.html');
  const bar=document.createElement('header');bar.className='topbar';
  bar.innerHTML='<div class="in"><a class="brand" href="index.html" aria-label="Fourier y Laplace: inicio">'+LOGO('lg-top')+'<span>Fourier y Laplace</span></a><nav class="nav" aria-label="Páginas del sitio">'+PAGES.map(([h,t])=>`<a href="${h}"${h===here?' class="on" aria-current="page"':''}>${t}</a>`).join('')+'</nav></div><div class="progress"></div>';
  document.body.prepend(bar);
  const mn=document.querySelector('main');
  if(mn){mn.id=mn.id||'contenido';mn.tabIndex=-1;const sk=document.createElement('a');sk.className='saltar';sk.href='#'+mn.id;sk.textContent='Saltar al contenido';document.body.prepend(sk);}
  const on=bar.querySelector('.nav a.on');if(on)on.scrollIntoView({block:'nearest',inline:'center'});
  const pr=bar.querySelector('.progress');
  const upd=()=>{const h=document.documentElement.scrollHeight-innerHeight;pr.style.width=(h>0?100*scrollY/h:0)+'%';};
  addEventListener('scroll',upd,{passive:true});upd();
  const sig=document.createElement('footer');sig.className='signature';
  sig.innerHTML='<div class="in">'+LOGO('lg-sig')+'<p><b>Juan Pablo Vega Ruiz</b><br>Ingeniería Matemática, Universidad EAFIT. Medellín, Colombia.</p><div class="links"><a href="https://github.com/Tat5umi/Fourier-y-Laplace-explicaci-n-completa">Código en GitHub</a><a href="bibliografia.html">Bibliografía</a></div></div>';
  document.body.append(sig);
  const toc=document.getElementById('toc');
  if(toc){toc.setAttribute('aria-label','En esta página');const hs=[...document.querySelectorAll('main h2[id]')];
    toc.innerHTML='<b>En esta página</b><ol>'+hs.map(h=>`<li><a href="#${h.id}">${h.innerHTML.replace(/^\d+(½)?\.\s*/,'')}</a></li>`).join('')+'</ol>';}
  const pg=document.getElementById('pager');
  if(pg){pg.setAttribute('role','navigation');pg.setAttribute('aria-label','Página anterior y siguiente');const i=PAGES.findIndex(p=>p[0]===here);let s='';
    if(i>0)s+=`<a href="${PAGES[i-1][0]}"><small>Anterior</small>${PAGES[i-1][1]}</a>`;else s+='<span></span>';
    if(i>=0&&i<PAGES.length-1)s+=`<a class="next" href="${PAGES[i+1][0]}"><small>Siguiente</small>${PAGES[i+1][1]}</a>`;
    pg.innerHTML=s;}
  markConventions();
  accesible();
  componer();
  // botones "paso a paso"
  document.querySelectorAll('[data-steps]').forEach(box=>{
    const steps=[...box.querySelectorAll('.step')];let k=0;
    const nb=box.querySelector('.next-step'),rb=box.querySelector('.reset-step');
    const upd=()=>{steps.forEach((s,i)=>s.classList.toggle('show',i<k));if(nb){nb.disabled=k>=steps.length;nb.textContent=k>=steps.length?'Completo ✓':`Paso ${k+1} de ${steps.length} →`;}};
    nb&&nb.addEventListener('click',()=>{k=Math.min(k+1,steps.length);upd();});
    rb&&rb.addEventListener('click',()=>{k=0;upd();});
    upd();
  });
});
})();

const $=id=>document.getElementById(id);
const cssv=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const lin=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

function setupCanvas(c){const d=window.devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight,W=Math.round(w*d),H=Math.round(h*d);
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;}
  const ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);return{ctx,w,h};}
function niceTicks(a,b,n){const s0=(b-a)/n,m=Math.pow(10,Math.floor(Math.log10(s0))),r=s0/m,st=(r<1.5?1:r<3?2:r<7?5:10)*m,o=[];for(let v=Math.ceil(a/st)*st;v<=b+st*1e-6;v+=st)o.push(Math.abs(v)<st*1e-6?0:v);return o;}
function fmtNum(v){const a=Math.abs(v);if(v===0)return'0';if(a>=1e4||a<1e-3)return v.toExponential(0);return coma(+v.toPrecision(3));}
const piTicks=(a,b)=>{const o=[];const st=(b-a)>10*Math.PI?2*Math.PI:Math.PI;for(let k=Math.ceil(a/st);k*st<=b+1e-9;k++){const m=k*st/Math.PI;o.push({v:k*st,l:m===0?'0':(m===1?'π':m===-1?'−π':(m<0?'−':'')+Math.abs(m)+'π')});}return o;};

/* plot(canvas, series, opts)
   series: {x:[], y:[], color, width, dash, dots, stems, fill}
   opts: xmin,xmax,ymin,ymax,xlabel,ylabel,xticks(fn) */
function plot(c,series,o={}){
  const{ctx,w,h}=setupCanvas(c);const p={l:46,r:10,t:10,b:24};
  let{xmin,xmax,ymin,ymax}=o;
  if(xmin===undefined){xmin=Infinity;xmax=-Infinity;series.forEach(s=>s.x.forEach(v=>{xmin=Math.min(xmin,v);xmax=Math.max(xmax,v);}));}
  if(ymin===undefined||ymax===undefined){let lo=Infinity,hi=-Infinity;
    series.forEach(s=>s.y.forEach(v=>{if(isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}}));
    if(ymin===undefined)ymin=Math.min(lo,0);if(ymax===undefined)ymax=Math.max(hi,0);
    if(ymax-ymin<1e-9){ymax+=1;ymin-=1;}const m=(ymax-ymin)*.08;ymax+=m;if(ymin<0)ymin-=m;}
  const X=x=>p.l+(x-xmin)/(xmax-xmin)*(w-p.l-p.r),Y=y=>h-p.b-(y-ymin)/(ymax-ymin)*(h-p.t-p.b);
  ctx.font='12px "IBM Plex Sans",system-ui';ctx.lineWidth=1;
  ctx.strokeStyle=cssv('--grid');ctx.fillStyle=cssv('--muted');
  (o.xticks?o.xticks(xmin,xmax):niceTicks(xmin,xmax,w<500?4:7)).forEach(v=>{const val=typeof v==='object'?v.v:v,lab=typeof v==='object'?v.l:fmtNum(v);ctx.beginPath();ctx.moveTo(X(val),p.t);ctx.lineTo(X(val),h-p.b);ctx.stroke();ctx.textAlign='center';ctx.fillText(lab,X(val),h-7);});
  niceTicks(ymin,ymax,4).forEach(v=>{ctx.beginPath();ctx.moveTo(p.l,Y(v));ctx.lineTo(w-p.r,Y(v));ctx.stroke();ctx.textAlign='right';ctx.fillText(fmtNum(v),p.l-5,Y(v)+4);});
  ctx.strokeStyle=cssv('--axis');
  if(ymin<0&&ymax>0){ctx.beginPath();ctx.moveTo(p.l,Y(0));ctx.lineTo(w-p.r,Y(0));ctx.stroke();}
  if(xmin<0&&xmax>0){ctx.beginPath();ctx.moveTo(X(0),p.t);ctx.lineTo(X(0),h-p.b);ctx.stroke();}
  if(o.xlabel){ctx.textAlign='right';ctx.fillText(o.xlabel,w-p.r-2,h-p.b-5);}
  if(o.ylabel){ctx.textAlign='left';ctx.fillText(o.ylabel,p.l+4,p.t+10);}
  ctx.save();ctx.beginPath();ctx.rect(p.l,p.t,w-p.l-p.r,h-p.t-p.b);ctx.clip();
  series.forEach(s=>{
    if(s.dots){ctx.fillStyle=s.color;for(let i=0;i<s.x.length;i++){if(!isFinite(s.y[i]))continue;ctx.beginPath();ctx.arc(X(s.x[i]),Y(s.y[i]),s.r||2.6,0,7);ctx.fill();}return;}
    ctx.strokeStyle=s.color;ctx.lineWidth=s.width||2;ctx.setLineDash(s.dash||[]);
    if(s.stems){ctx.fillStyle=s.color;for(let i=0;i<s.x.length;i++){ctx.beginPath();ctx.moveTo(X(s.x[i]),Y(0));ctx.lineTo(X(s.x[i]),Y(s.y[i]));ctx.stroke();ctx.beginPath();ctx.arc(X(s.x[i]),Y(s.y[i]),s.r||3,0,7);ctx.fill();}return;}
    if(s.fill){ctx.fillStyle=s.fill;ctx.beginPath();ctx.moveTo(X(s.x[0]),Y(0));for(let i=0;i<s.x.length;i++)ctx.lineTo(X(s.x[i]),Y(clamp(s.y[i],ymin,ymax)));ctx.lineTo(X(s.x[s.x.length-1]),Y(0));ctx.closePath();ctx.fill();}
    ctx.beginPath();let pen=false;
    for(let i=0;i<s.x.length;i++){const v=s.y[i];if(!isFinite(v)){pen=false;continue;}
      const yy=Y(Math.max(Math.min(v,ymax+(ymax-ymin)),ymin-(ymax-ymin)));
      if(pen)ctx.lineTo(X(s.x[i]),yy);else{ctx.moveTo(X(s.x[i]),yy);pen=true;}}
    ctx.stroke();});
  ctx.restore();ctx.setLineDash([]);
  return{X,Y,ctx,w,h,xmin,xmax,ymin,ymax};
}
function alpha(col,a){ // hex → rgba
  if(col.startsWith('#')){let h=col.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;}
  return col;}

/* RK4 para sistemas y' = f(t,y), y vector */
function rk4(f,y0,t0,t1,dt){const ts=[t0],ys=[y0.slice()];let y=y0.slice(),t=t0;
  const add=(a,b,k)=>a.map((v,i)=>v+k*b[i]);
  while(t<t1-1e-12){const k1=f(t,y),k2=f(t+dt/2,add(y,k1,dt/2)),k3=f(t+dt/2,add(y,k2,dt/2)),k4=f(t+dt,add(y,k3,dt));
    y=y.map((v,i)=>v+dt/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]));t+=dt;ts.push(t);ys.push(y.slice());}
  return{ts,ys};}

/* FFT radix-2 in-place (re, im: Float64Array de longitud potencia de 2). inv=true → inversa (con 1/N) */
function fft(re,im,inv){const n=re.length;
  for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
  for(let len=2;len<=n;len<<=1){const ang=2*Math.PI/len*(inv?1:-1),wr=Math.cos(ang),wi=Math.sin(ang);
    for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const ur=re[i+j],ui=im[i+j],k=i+j+len/2;
      const vr=re[k]*cr-im[k]*ci,vi=re[k]*ci+im[k]*cr;re[i+j]=ur+vr;im[i+j]=ui+vi;re[k]=ur-vr;im[k]=ui-vi;
      const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr;}}}
  if(inv){for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}}}

/* PRNG reproducible y ruido gaussiano */
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function gaussRand(r){const u=Math.max(r(),1e-12),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}

/* mapa de colores tipo viridis */
const VIRIDIS=[[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37]];
function cmap(x){x=Math.max(0,Math.min(1,x))*(VIRIDIS.length-1);const i=Math.min(Math.floor(x),VIRIDIS.length-2),f=x-i;return VIRIDIS[i].map((c,j)=>Math.round(c+(VIRIDIS[i+1][j]-c)*f));}
/* mapa divergente azul-blanco-naranja para valores con signo (x en [-1,1]) */
function dmap(x){x=clamp(x,-1,1);const a=[37,99,235],m=[240,240,240],b=[234,88,12];const t=Math.abs(x),e=x<0?a:b;return m.map((c,j)=>Math.round(c+(e[j]-c)*t));}

/* aritmética compleja: z = [re, im] */
const C={add:(a,b)=>[a[0]+b[0],a[1]+b[1]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1]],mul:(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],
  div:(a,b)=>{const d=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d];},abs:a=>Math.hypot(a[0],a[1]),arg:a=>Math.atan2(a[1],a[0]),
  exp:a=>{const r=Math.exp(a[0]);return[r*Math.cos(a[1]),r*Math.sin(a[1])];},sc:(a,k)=>[a[0]*k,a[1]*k]};

/* registro de laboratorios estáticos: se dibujan al cargar y al cambiar tamaño/tema */
window.LABS=[];
function lab(fn){LABS.push(fn);}
window.addEventListener('load',()=>LABS.forEach(f=>{try{f();}catch(e){console.error(e);}}));
let __rt;window.addEventListener('resize',()=>{clearTimeout(__rt);__rt=setTimeout(()=>LABS.forEach(f=>f()),150);});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>LABS.forEach(f=>f()));
function bindInputs(ids,fn){ids.forEach(i=>{const el=$(i);el.addEventListener('input',fn);el.addEventListener('change',fn);});}
/* muestra el valor de cada slider en su <output> hermano */
function liveOutputs(fmt={}){document.querySelectorAll('.controls input[type=range]').forEach(r=>{const o=r.parentElement.querySelector('output');if(!o)return;const f=()=>{o.textContent=coma(fmt[r.id]?fmt[r.id](+r.value):r.value);r.setAttribute('aria-valuetext',o.textContent);};r.addEventListener('input',f);f();});}

/* ===== Bucle de animación: corre sólo mientras el canvas está visible ===== */
const ANIMS=[];
const SIN_MOV=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate(c,fn){
  ANIMS.push([c,fn]);
  // Todo laboratorio con movimiento se puede parar: si no trae su botón, se le pone uno.
  const zona=c.closest('.lab');let st=null;
  if(zona&&!zona.querySelector('[data-play]')){const b=document.createElement('button');let k=zona.querySelector('.controls');
    if(!k){k=document.createElement('div');k.className='controls';c.after(k);}k.append(b);st=playToggle(b);}
  let vis=false,id=null,last=null;
  const req=()=>{if(id===null&&vis)id=requestAnimationFrame(frame);};
  function frame(ts){id=null;if(!vis){last=null;return;}const dt=last===null?0:Math.min(.05,(ts-last)/1000);last=ts;
    try{fn(st&&!st.on?0:dt);}catch(e){console.error(e);return;}req();}
  new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis)req();else last=null;},{rootMargin:'80px'}).observe(c);
}
/* ===== Impresión: demostraciones abiertas y gráficas redibujadas con los colores claros ===== */
let __imp=null;
window.addEventListener('beforeprint',()=>{
  if(__imp)return;
  const ds=[...document.querySelectorAll('main details:not([open])')].filter(()=>!/ejercicios\.html$/.test(location.pathname));
  const reglas=[];
  for(const h of document.styleSheets){try{for(const r of h.cssRules)if(r.media&&/prefers-color-scheme: ?dark/.test(r.media.mediaText))reglas.push([r,r.media.mediaText]);}catch(e){/* hoja de otro origen */}}
  __imp={ds,reglas};
  ds.forEach(d=>d.open=true);reglas.forEach(([r])=>r.media.mediaText='not all');redibujar();
});
window.addEventListener('afterprint',()=>{
  if(!__imp)return;
  __imp.ds.forEach(d=>d.open=false);__imp.reglas.forEach(([r,m])=>r.media.mediaText=m);__imp=null;redibujar();
});
function redibujar(){LABS.forEach(f=>f());ANIMS.forEach(([c,f])=>{if(c.clientWidth)try{f(0);}catch(e){console.error(e);}});}
/* botón play/pausa estándar */
function playToggle(btn,init=true){btn.dataset.play='';const st={on:init&&!SIN_MOV};const z=btn.closest('.lab');const upd=()=>{btn.textContent=st.on?'❚❚ Pausa':'▶ Reproducir';if(z)z.classList.toggle('parado',!st.on);};btn.addEventListener('click',()=>{st.on=!st.on;upd();});upd();return st;}

/* ===== Motor 3D minimalista sobre canvas 2D =====
   Coordenadas del mundo normalizadas aprox. a [-1,1]^3, eje z hacia arriba.
   Arrastra para rotar (en táctil: deslizamiento horizontal). */
function View3D(c,o={}){
  const RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v={yaw:o.yaw??-0.8,pitch:o.pitch??0.42,scale:o.scale??0.36,D:o.D??6,spin:RM?0:(o.spin??0.12),prims:[],grabbed:false};
  const zona=c.closest('.lab');
  let drag=null;c.style.touchAction='pan-y';c.style.cursor='grab';
  c.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,t:e.pointerType};v.grabbed=true;c.style.cursor='grabbing';});
  c.addEventListener('pointermove',e=>{if(!drag)return;v.yaw+=(e.clientX-drag.x)*0.01;
    if(drag.t==='mouse')v.pitch=clamp(v.pitch+(e.clientY-drag.y)*0.01,-1.45,1.45);drag.x=e.clientX;drag.y=e.clientY;});
  const up=()=>{drag=null;c.style.cursor='grab';};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('pointerleave',up);
  c.addEventListener('dblclick',()=>{v.grabbed=false;});
  porTeclado(c,'gráfica 3D','Flechas: girar. Inicio: volver a la vista inicial.',{
    ArrowLeft:()=>{v.yaw-=.12;v.grabbed=true;},ArrowRight:()=>{v.yaw+=.12;v.grabbed=true;},
    ArrowUp:()=>{v.pitch=clamp(v.pitch-.08,-1.45,1.45);v.grabbed=true;},ArrowDown:()=>{v.pitch=clamp(v.pitch+.08,-1.45,1.45);v.grabbed=true;},
    Home:()=>{v.yaw=o.yaw??-0.8;v.pitch=o.pitch??0.42;v.grabbed=false;}});
  v.begin=function(dt=0){const r=setupCanvas(c);v.ctx=r.ctx;v.w=r.w;v.h=r.h;v.prims=[];
    if(!v.grabbed&&!zona?.classList.contains('parado'))v.yaw+=v.spin*dt;
    const cy=Math.cos(v.yaw),sy=Math.sin(v.yaw),cp=Math.cos(v.pitch),sp=Math.sin(v.pitch),S=Math.min(v.w,v.h*1.25)*v.scale,cx=v.w/2,cyy=v.h/2+(o.dy||0);
    v.P=(x,y,z)=>{const x1=x*cy-y*sy,y1=x*sy+y*cy;const up=z*cp+y1*sp,dep=y1*cp-z*sp;const f=v.D/(v.D+dep);return[cx+S*x1*f,cyy-S*up*f,dep];};
    v.light=[-0.35,-0.55,0.76];return v;};
  v.seg=function(a,b,col,wd=2,al=1){const A=v.P(...a),B=v.P(...b);v.prims.push({d:(A[2]+B[2])/2,f:ctx=>{ctx.globalAlpha=al;ctx.strokeStyle=col;ctx.lineWidth=wd;ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke();ctx.globalAlpha=1;}});};
  v.line=function(pts,col,wd=2,al=1){for(let i=1;i<pts.length;i++)if(pts[i-1]&&pts[i])v.seg(pts[i-1],pts[i],col,wd,al);};
  v.point=function(p,col,r=4){const A=v.P(...p);v.prims.push({d:A[2]-0.01,f:ctx=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(A[0],A[1],r,0,7);ctx.fill();}});};
  v.text=function(p,s,col,font='12px system-ui',align='center'){const A=v.P(...p);v.prims.push({d:A[2]-1,f:ctx=>{ctx.fillStyle=col||cssv('--muted');ctx.font=font;ctx.textAlign=align;ctx.fillText(s,A[0],A[1]);}});};
  v.poly=function(pts,fill,stroke,al=1){const Q=pts.map(p=>v.P(...p));const d=Q.reduce((s,q)=>s+q[2],0)/Q.length;
    v.prims.push({d,f:ctx=>{ctx.globalAlpha=al;ctx.beginPath();ctx.moveTo(Q[0][0],Q[0][1]);for(let i=1;i<Q.length;i++)ctx.lineTo(Q[i][0],Q[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.6;ctx.stroke();}ctx.globalAlpha=1;}});};
  /* superficie paramétrica F(u,w)->[x,y,z]; color(u,w,p)->[r,g,b] */
  v.surface=function(F,u0,u1,nu,w0,w1,nw,color,opt={}){
    const G=[];for(let i=0;i<=nu;i++){G.push([]);for(let j=0;j<=nw;j++){const u=u0+(u1-u0)*i/nu,w=w0+(w1-w0)*j/nw;G[i].push([u,w,F(u,w)]);}}
    const L=v.light,al=opt.alpha??1,st=opt.stroke;
    for(let i=0;i<nu;i++)for(let j=0;j<nw;j++){const a=G[i][j],b=G[i+1][j],c2=G[i+1][j+1],d=G[i][j+1];
      if(!a[2]||!b[2]||!c2[2]||!d[2])continue;
      if([a,b,c2,d].some(q=>!isFinite(q[2][2])))continue;
      const e1=[c2[2][0]-a[2][0],c2[2][1]-a[2][1],c2[2][2]-a[2][2]],e2=[d[2][0]-b[2][0],d[2][1]-b[2][1],d[2][2]-b[2][2]];
      const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],nn=Math.hypot(...n)||1;
      const lam=Math.abs((n[0]*L[0]+n[1]*L[1]+n[2]*L[2])/nn),k=opt.flat?1:0.5+0.5*lam;
      const um=(a[0]+c2[0])/2,wm=(a[1]+c2[1])/2,pm=[(a[2][0]+c2[2][0])/2,(a[2][1]+c2[2][1])/2,(a[2][2]+c2[2][2])/2];
      const col=color(um,wm,pm);const fill=`rgb(${Math.round(col[0]*k)},${Math.round(col[1]*k)},${Math.round(col[2]*k)})`;
      v.poly([a[2],b[2],c2[2],d[2]],fill,st?alpha(st,.25):fill,al);}
  };
  /* ejes con etiquetas; ext = [[x0,x1],[y0,y1],[z0,z1]] en coords del mundo */
  v.axes=function(lbl=['x','y','z'],ext=[[-1,1],[-1,1],[-1,1]],opt={}){const ax=cssv('--axis'),mu=cssv('--muted');
    const o=opt.origin||[0,0,0];
    v.seg([ext[0][0],o[1],o[2]],[ext[0][1],o[1],o[2]],ax,1.2);v.seg([o[0],ext[1][0],o[2]],[o[0],ext[1][1],o[2]],ax,1.2);v.seg([o[0],o[1],ext[2][0]],[o[0],o[1],ext[2][1]],ax,1.2);
    v.text([ext[0][1]*1.08,o[1],o[2]],lbl[0],mu,'italic 13px serif');v.text([o[0],ext[1][1]*1.08,o[2]],lbl[1],mu,'italic 13px serif');v.text([o[0],o[1],ext[2][1]*1.08],lbl[2],mu,'italic 13px serif');};
  v.box=function(ext,col){const[x,y,z]=ext,cl=col||cssv('--grid');
    [[x[0],y[0]],[x[1],y[0]],[x[1],y[1]],[x[0],y[1]]].forEach((p,i,a)=>{const q=a[(i+1)%4];v.seg([p[0],p[1],z[0]],[q[0],q[1],z[0]],cl,1);});};
  v.floorGrid=function(ext,n=8,z){const[x,y]=ext,g=cssv('--grid'),zz=z??ext[2][0];
    for(let i=0;i<=n;i++){const a=x[0]+(x[1]-x[0])*i/n,b=y[0]+(y[1]-y[0])*i/n;v.seg([a,y[0],zz],[a,y[1],zz],g,1);v.seg([x[0],b,zz],[x[1],b,zz],g,1);}};
  v.render=function(){v.prims.sort((a,b)=>b.d-a.d);const ctx=v.ctx;ctx.lineCap='round';ctx.lineJoin='round';v.prims.forEach(p=>p.f(ctx));
    ctx.fillStyle=cssv('--muted');ctx.font='12px "IBM Plex Sans",system-ui';ctx.textAlign='right';ctx.globalAlpha=.75;ctx.fillText(v.grabbed?'doble clic: reanudar giro':'arrastra para rotar ↻',v.w-8,v.h-8);ctx.globalAlpha=1;};
  return v;
}

/* ===== Más análisis complejo ===== */
Object.assign(C,{
  log:a=>[Math.log(Math.hypot(a[0],a[1])),Math.atan2(a[1],a[0])],
  sin:a=>[Math.sin(a[0])*Math.cosh(a[1]),Math.cos(a[0])*Math.sinh(a[1])],
  cos:a=>[Math.cos(a[0])*Math.cosh(a[1]),-Math.sin(a[0])*Math.sinh(a[1])],
  sqrt:a=>{const r=Math.sqrt(Math.hypot(a[0],a[1])),t=Math.atan2(a[1],a[0])/2;return[r*Math.cos(t),r*Math.sin(t)];},
  pow:(a,n)=>{let r=[1,0];for(let i=0;i<n;i++)r=C.mul(r,a);return r;},
  gamma:function g(z){ // Lanczos (g=7) con reflexión
    if(z[0]<0.5){const s=C.sin([Math.PI*z[0],Math.PI*z[1]]);return C.div([Math.PI,0],C.mul(s,g([1-z[0],-z[1]])));}
    const p=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
    const zz=[z[0]-1,z[1]];let x=[p[0],0];for(let i=1;i<9;i++)x=C.add(x,C.div([p[i],0],[zz[0]+i,zz[1]]));
    const t=[zz[0]+7.5,zz[1]];const lt=C.log(t);
    const a=C.exp(C.mul([zz[0]+0.5,zz[1]],lt));return C.mul(C.mul([Math.sqrt(2*Math.PI),0],C.mul(a,C.exp([-t[0],-t[1]]))),x);}
});
/* FFT 2D in-place sobre arreglos N×N (fila mayor) */
function fft2(re,im,N,inv){const r=new Float64Array(N),i2=new Float64Array(N);
  for(let y=0;y<N;y++){for(let x=0;x<N;x++){r[x]=re[y*N+x];i2[x]=im[y*N+x];}fft(r,i2,inv);for(let x=0;x<N;x++){re[y*N+x]=r[x];im[y*N+x]=i2[x];}}
  for(let x=0;x<N;x++){for(let y=0;y<N;y++){r[y]=re[y*N+x];i2[y]=im[y*N+x];}fft(r,i2,inv);for(let y=0;y<N;y++){re[y*N+x]=r[y];im[y*N+x]=i2[y];}}}
/* pinta un campo W×H en un canvas (escalado suave). col(v)->[r,g,b] */
function drawField(c,data,W,H,col){const off=drawField.cache.get(c)||document.createElement('canvas');drawField.cache.set(c,off);
  if(off.width!==W||off.height!==H){off.width=W;off.height=H;}const g=off.getContext('2d'),id=g.createImageData(W,H);
  for(let i=0;i<W*H;i++){const k=col(data[i],i);id.data[4*i]=k[0];id.data[4*i+1]=k[1];id.data[4*i+2]=k[2];id.data[4*i+3]=255;}
  g.putImageData(id,0,0);const{ctx,w,h}=setupCanvas(c);ctx.imageSmoothingEnabled=true;ctx.drawImage(off,0,0,w,h);return{ctx,w,h};}
drawField.cache=new Map();
/* mapa "inferno" aproximado para calor */
const INFERNO=[[0,0,4],[40,11,84],[101,21,110],[159,42,99],[212,72,66],[245,125,21],[250,193,39],[252,255,164]];
function hot(x){x=clamp(x,0,1)*(INFERNO.length-1);const i=Math.min(Math.floor(x),INFERNO.length-2),f=x-i;return INFERNO[i].map((c,j)=>Math.round(c+(INFERNO[i+1][j]-c)*f));}
function hsl2rgbC(h,s,l){const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return[255*f(0),255*f(8),255*f(4)].map(Math.round);}
/* normal estándar */
function erfA(x){const s=Math.sign(x);x=Math.abs(x);const t=1/(1+0.3275911*x),y=1-t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))*Math.exp(-x*x);return s*y;}
const normCDF=x=>0.5*(1+erfA(x/Math.SQRT2));
/* Bessel J_m por la integral de Bessel (regla del trapecio, exacta para integrandos periódicos) */
function besselJ(m,x){const n=96;let s=0;for(let k=0;k<n;k++){const t=Math.PI*(k+0.5)/n;s+=Math.cos(m*t-x*Math.sin(t));}return s/n;}
function besselZero(m,k){let x=0.5,c=0,prev=besselJ(m,x);while(true){const nx=x+0.05,v=besselJ(m,nx);if(prev*v<0){c++;if(c===k){let a=x,b=nx;for(let i=0;i<40;i++){const mid=(a+b)/2;if(besselJ(m,a)*besselJ(m,mid)<=0)b=mid;else a=mid;}return(a+b)/2;}}prev=v;x=nx;if(x>60)return NaN;}}
/* audio: reproduce un Float32Array mono */
let __actx=null,__fuente=null;function playBuffer(data,sr){try{if(__fuente)try{__fuente.stop();}catch(e){/* ya terminó */}__actx=__actx||new (window.AudioContext||window.webkitAudioContext)();const b=__actx.createBuffer(1,data.length,sr);b.getChannelData(0).set(data);const s=__actx.createBufferSource();s.buffer=b;s.connect(__actx.destination);s.start();__fuente=s;return __actx;}catch(e){console.error(e);}}
/* Tramos de sonido seguidos, con 0,25 s de silencio entre ellos y la misma ganancia (para poder compararlos).
   tramos: funciones de t en segundos; cada uno dura dur, con entrada y salida suaves de 15 ms. */
function tramosDeSonido(tramos,dur,sr){
  const n=Math.round(dur*sr),h=Math.round(.25*sr),d=new Float32Array(tramos.length*(n+h)-h);let mx=0;
  tramos.forEach((f,k)=>{for(let i=0;i<n;i++){const v=f(i/sr)*Math.min(1,i/(.015*sr),(n-1-i)/(.015*sr));d[k*(n+h)+i]=v;mx=Math.max(mx,Math.abs(v));}});
  if(mx>0)for(let i=0;i<d.length;i++)d[i]*=.3/mx;
  return d;}
function audioRate(){try{__actx=__actx||new (window.AudioContext||window.webkitAudioContext)();return __actx.sampleRate;}catch(e){return 44100;}}
/* gráfica que se maneja también con el teclado: teclas = {tecla: función} */
function porTeclado(c,tipo,ayuda,teclas){
  c.tabIndex=0;c.setAttribute('role','application');c.setAttribute('aria-roledescription',tipo);
  c.setAttribute('aria-label',(c.getAttribute('aria-label')||'').replace(/\.?$/,'. ')+ayuda);
  c.addEventListener('keydown',e=>{const f=teclas[e.key];if(!f||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();f(e);});}
/* arrastre con puntero sobre un canvas: cb(x,y,tipo) en coords CSS */
function onDrag(c,cb){let down=false;c.style.touchAction='none';
  const pos=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
  c.addEventListener('pointerdown',e=>{down=true;c.setPointerCapture(e.pointerId);cb(...pos(e),'down');});
  c.addEventListener('pointermove',e=>{if(down)cb(...pos(e),'move');});
  const up=e=>{if(down){down=false;cb(...pos(e),'up');}};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  // Con teclado: las flechas mueven un cursor y Espacio o Intro equivalen a tocar ahí.
  let kx=.5,ky=.5,p=null;
  const ver=()=>{if(!p){p=document.createElement('span');p.className='puntero';c.after(p);}p.hidden=false;p.style.left=c.offsetLeft+kx*c.clientWidth+'px';p.style.top=c.offsetTop+ky*c.clientHeight+'px';};
  const mover=(dx,dy)=>()=>{kx=clamp(kx+dx,.02,.98);ky=clamp(ky+dy,.02,.98);ver();};
  const tocar=()=>{ver();cb(kx*c.clientWidth,ky*c.clientHeight,'down');cb(kx*c.clientWidth,ky*c.clientHeight,'up');};
  porTeclado(c,'tablero','Flechas: mover el cursor. Espacio: tocar en ese punto.',{ArrowLeft:mover(-.04,0),ArrowRight:mover(.04,0),ArrowUp:mover(0,-.04),ArrowDown:mover(0,.04),' ':tocar,Enter:tocar});
  c.addEventListener('blur',()=>{if(p)p.hidden=true;});}
