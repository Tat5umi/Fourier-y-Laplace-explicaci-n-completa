/* Registra sw.js y dibuja, donde haya un elemento con data-sin-conexion, los mandos para guardar el laboratorio. */
(function(){
const caja=document.querySelector('[data-sin-conexion]'),guion=document.currentScript.src;
const di=(t)=>{if(caja)caja.querySelector('[role=status]').textContent=t;};
if(!('serviceWorker' in navigator)||!window.isSecureContext){if(caja)caja.hidden=true;return;}
const sw=new URL('../sw.js',guion).href;
function manda(orden,oye){return navigator.serviceWorker.ready.then(r=>new Promise((si,no)=>{
  const c=new MessageChannel();
  c.port1.onmessage=e=>{const d=e.data;if('parte' in d)oye&&oye(d.parte);else if(d.error)no(new Error(d.error));else si(d);};
  r.active.postMessage(orden,[c.port2]);
}));}
// Al día una vez por jornada, sin estorbar la carga de la página.
function alDia(){try{const h=new Date().toDateString();if(localStorage.getItem('fl.copia')===h)return;localStorage.setItem('fl.copia',h);}catch{}
  if(navigator.onLine)navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage('refrescar'));}
addEventListener('load',()=>navigator.serviceWorker.register(sw).then(()=>setTimeout(alDia,3000)).catch(()=>{if(caja)caja.hidden=true;}));
if(!caja)return;
const boton=caja.querySelector('button');
let guardado=false;
function pinta(e){guardado=e.lab;boton.textContent=guardado?'Quitar la copia del laboratorio':'Guardar el laboratorio en este dispositivo';
  di(guardado?'El laboratorio está guardado: funciona sin conexión.':'');}
const megas=()=>fetch(new URL('../lab/archivos.json',guion)).then(r=>r.json()).then(j=>(j.archivos.reduce((s,x)=>s+x[1],0)/1e6).toFixed(0));
manda('estado').then(e=>{pinta(e);boton.disabled=false;if(!e.lab)megas().then(m=>{if(!guardado)boton.textContent+=` (${m} MB)`;}).catch(()=>{});});
boton.addEventListener('click',()=>{
  boton.disabled=true;
  if(!guardado&&navigator.storage&&navigator.storage.persist)navigator.storage.persist();
  let ultimo=-1;
  manda(guardado?'quitar':'guardar',p=>{const n=Math.floor(p*10)*10;if(n!==ultimo){ultimo=n;di(`Guardando: ${n} %`);}})
    .then(pinta).catch(()=>di('No se pudo guardar. Comprueba la conexión y el espacio libre, y vuelve a intentarlo.')).finally(()=>{boton.disabled=false;});
});
})();
