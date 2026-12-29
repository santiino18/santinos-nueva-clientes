// The tour is injected only into this customer's HTML at the Worker boundary.
// It deliberately has no API calls, no form writes, and no booking/payment hooks.
const style = `
<style id="santino-guide-style">
#sg-help{font-size:.75rem;font-family:inherit;cursor:pointer;min-height:44px;letter-spacing:inherit}
#sg-help:focus-visible,#sg-dialog button:focus-visible,#sg-title:focus-visible{outline:3px solid #c8ff3d;outline-offset:4px}
html.sg-active{scroll-behavior:auto!important}
#sg-dialog:not([open]){display:none}
#sg-dialog[open]{display:block;position:fixed;inset:0;margin:0;border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;background:transparent;color:#f5f2eb;overflow:hidden;overscroll-behavior:contain;box-sizing:border-box}
#sg-dialog::backdrop{background:transparent}
#sg-shade{position:absolute;inset:0;background:rgba(0,0,0,.76);pointer-events:none}
#sg-dialog.sg-spot #sg-shade{background:transparent}
#sg-hole{display:none;position:absolute;border:2px solid #c8ff3d;border-radius:14px;box-shadow:0 0 0 180vmax rgba(0,0,0,.73),0 0 0 5px rgba(200,255,61,.18);pointer-events:none;box-sizing:border-box}
#sg-dialog.sg-spot #sg-hole{display:block}
#sg-panel{position:absolute;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom));width:min(94%,460px);max-height:calc(100% - 24px);max-height:min(calc(100dvh - 28px),420px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:18px 18px 16px;color:#f5f2eb;background:linear-gradient(154deg,#202119,#12130f 72%);border:1px solid #626b41;border-radius:18px;box-shadow:0 14px 48px #000b;font-family:inherit}
#sg-dialog.sg-top #sg-panel{bottom:auto;top:max(12px,env(safe-area-inset-top))}
#sg-dialog.sg-center #sg-panel{bottom:auto;top:50%;transform:translate(-50%,-50%)}
#sg-panel .sg-brand{display:flex;align-items:center;gap:8px;color:#c8ff3d;font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}
#sg-panel .sg-brand img{width:28px;height:28px;object-fit:contain;border-radius:5px}
#sg-count{margin-left:auto;white-space:nowrap;color:#e8e5df;letter-spacing:.05em}
#sg-progress{height:3px;margin:11px 0 14px;background:#414532;border-radius:3px;overflow:hidden}
#sg-progress span{height:100%;width:0%;display:block;background:#c8ff3d;transition:width .18s ease-out}
#sg-title{margin:0!important;font-size:clamp(23px,5vw,30px)!important;color:#f5f2eb!important;line-height:1.1!important;font-weight:800;letter-spacing:-.02em}
#sg-copy{margin:9px 0 0;color:#e8e5df;font-size:14px;line-height:1.46}
#sg-sample{margin:10px 0 0;padding:9px 12px;border:1px dashed #737a59;border-radius:9px;color:#d7e1c3;font-size:12px}
#sg-note{margin:12px 0 0;color:#b4bf9d;font-size:11px;line-height:1.35}
#sg-controls{display:flex;align-items:center;gap:8px;margin-top:14px}
#sg-panel button{min-height:44px;padding:9px 12px;border:1px solid #626b41;border-radius:10px;background:#22251c;color:#f5f2eb;font-size:13px;line-height:1.15;font-weight:700;font-family:inherit;cursor:pointer}
#sg-panel #sg-next{margin-left:auto;min-width:106px;background:#c8ff3d;color:#11140a;border-color:#c8ff3d;font-weight:800}
#sg-panel #sg-skip{padding-inline:9px;color:#dfebcf;background:transparent;border-color:transparent;text-decoration:underline}
#sg-panel [hidden]{display:none!important}
#sg-panel.sg-enter{animation:sg-arrive .22s ease-out}
@keyframes sg-arrive{from{opacity:.65;filter:brightness(.8)}to{opacity:1;filter:brightness(1)}}
@media(max-width:350px){#sg-panel{padding:14px 12px}#sg-controls{gap:4px}#sg-panel button{padding:8px;font-size:12px}#sg-panel #sg-next{min-width:92px}}
@media(prefers-reduced-motion:reduce){#sg-panel,#sg-progress span{animation:none!important;transition:none!important}}
</style>`;

const markup = `
<dialog id="sg-dialog" class="sg-center" aria-labelledby="sg-title" aria-describedby="sg-copy sg-note">
  <div id="sg-shade" aria-hidden="true"></div><div id="sg-hole" aria-hidden="true"></div>
  <div id="sg-panel">
    <div class="sg-brand"><img src="/assets/logo.jpg" alt="" width="28" height="28"> GUÍA / SANTINO’S <span id="sg-count"></span></div>
    <div id="sg-progress" role="progressbar" aria-label="Progreso del tutorial" aria-valuemin="0" aria-valuemax="8" aria-valuenow="0"><span></span></div>
    <h2 id="sg-title" tabindex="-1">¡Bienvenido a Santino’s!</h2>
    <p id="sg-copy"></p><p id="sg-sample" hidden></p>
    <p id="sg-note">Es una demostración: no modifica tu turno ni hace ningún cobro.</p>
    <div id="sg-controls"><button type="button" id="sg-skip">Saltar tutorial</button><button type="button" id="sg-prev" hidden>Atrás</button><button type="button" id="sg-next">Empezar</button></div>
  </div>
</dialog>`;

// Keep browser code literal so a Workers bundler cannot rewrite it or introduce
// server-side helper references into the executable code sent to customers.
const browserScript = String.raw`;(function guide() {
  'use strict';
  const key='santinos-guia-reserva-v1';
  const get=id=>document.getElementById(id);
  const modal=get('sg-dialog');
  const panel=get('sg-panel');
  const hero=document.querySelector('.hero-badges');
  if(!modal||!panel||!hero||typeof modal.showModal!=='function')return;
  const welcome={title:'¡Bienvenido a Santino’s!',copy:'Tu próximo corte empieza acá. En este recorrido te mostramos las opciones reales de la web para reservar con confianza.'};
  const steps=[
    {title:'Elegí tu servicio',copy:'En el catálogo vas a ver cada corte, su precio y cuánto tarda. Elegí el que más te guste.',targets:['#card-foto-corte','#titulo-servicios']},
    {title:'Elegí tu barbero',copy:'Seleccioná al integrante del equipo que prefieras o Cualquiera disponible para ver todas las opciones.',targets:['#barber-grid .barber-card','#barber-grid','#barber-hint']},
    {title:'Buscá un día',copy:'Elegí una fecha en los días disponibles o con el calendario.',targets:['#pildoras-dias button','#campo-dia']},
    {title:'Elegí el horario',copy:'Los horarios se cargan en vivo según el servicio, el día y el barbero. Solo se puede elegir un horario disponible.',targets:['#contenedor-horas button','#label-paso-hora']},
    {title:'Completá tus datos',copy:'En la reserva real vas a escribir tu nombre, teléfono y correo. No tenés que ingresar nada durante este tutorial.',targets:['#campo-nombre']},
    {title:'Elegí cómo pagar',copy:'Podés solicitar el turno para confirmar por WhatsApp y pagar en el local, o elegir Mercado Pago cuando esté habilitado.',targets:['#mp-choice-wrap .mp-option','#barra-inferior']},
    {title:'Reservá con un toque',copy:'Revisá el servicio, fecha, hora y precio. Solo al tocar Reservar fuera de esta guía se enviará tu solicitud o se iniciará el pago que elegiste.',targets:['#btn-reservar']},
    {title:'Consultá tu turno',copy:'Una vez enviada una reserva, la pantalla de estado muestra el resultado y las opciones disponibles. Guardá el enlace de tu turno; confirmá por WhatsApp si corresponde.',targets:['#mp-view-btn','#mp-result'],sample:'Ejemplo de lo que vas a ver después: Ver mi turno · Estado de tu reserva'}
  ];
  const heading=get('sg-title'), copy=get('sg-copy'), sample=get('sg-sample'), hole=get('sg-hole');
  const next=get('sg-next'), prev=get('sg-prev'), skip=get('sg-skip'), count=get('sg-count'), progress=get('sg-progress');
  if([heading,copy,sample,hole,next,prev,skip,count,progress].some(x=>!x))return;
  let storageOK=false, alreadySeen=false;
  try{alreadySeen=!!localStorage.getItem(key);storageOK=true}catch{}
  let active=false,index=0,position=null,opener=null,dirty=false,frame=0;

  const help=document.createElement('button');
  help.type='button';help.id='sg-help';help.className='hero-pill';help.textContent='¿Cómo reservar?';
  help.setAttribute('aria-haspopup','dialog');help.setAttribute('aria-controls','sg-dialog');
  hero.append(help);

  function remember() {try{localStorage.setItem(key,'seen')}catch{}}
  function existingBooking(){
    // Only checks presence of a booking/draft; never parses, displays or logs a token or customer data.
    try{
      if(location.search||location.hash||document.documentElement.dataset.santinoReviewInvite==='1')return true;
      if(['santino-reserva-v2','santino-mp-draft','santino-mp-lookup'].some(k=>localStorage.getItem(k)||sessionStorage.getItem(k)))return true;
      if(!get('mp-result')?.hidden||!get('mp-active-guard')?.hidden)return true;
      return ['campo-nombre','campo-telefono','mp-email'].some(id=>!!get(id)?.value);
    }catch{return true}
  }
  function cleanup(save){
    if(save)remember();
    if(frame){cancelAnimationFrame(frame);frame=0}
    active=false;
    modal.classList.remove('sg-spot','sg-top');
    modal.classList.add('sg-center');
    if(modal.open){try{modal.close()}catch{modal.removeAttribute('open')}}
    if(position){try{window.scrollTo({top:position.y,left:position.x,behavior:'auto'})}catch{}}
    document.documentElement.classList.remove('sg-active');
    const focus=opener;
    position=null;opener=null;
    if(focus?.isConnected){try{focus.focus({preventScroll:true})}catch{}}
  }
  function protect(fn){
    return (...args)=>{try{return fn(...args)}catch{
      if(active)cleanup(true);
    }};
  }
  function findTarget(step){
    for(const sel of step?.targets||[]){
      const el=document.querySelector(sel);
      if(!el||el.closest('[hidden]'))continue;
      const rect=el.getBoundingClientRect(),computed=getComputedStyle(el);
      if(rect.width>4&&rect.height>4&&computed.visibility!=='hidden'&&computed.display!=='none')return el;
    }
    return null;
  }
  function isFixed(el){
    for(let e=el;e&&e!==document.body;e=e.parentElement){
      if(getComputedStyle(e).position==='fixed')return true;
    }
    return false;
  }
  function place(doScroll=false){
    if(!active)return;
    const step=steps[index-1];
    const target=findTarget(step);
    const visible=!!target;
    modal.classList.toggle('sg-center',!visible);
    modal.classList.remove('sg-spot','sg-top');
    if(!visible)return;
    const w=modal.clientWidth,h=modal.clientHeight;
    const fixed=isFixed(target);
    let r=target.getBoundingClientRect();
    if(fixed&&r.top>h/2){modal.classList.add('sg-top')}
    const p=panel.getBoundingClientRect();
    if(doScroll&&!fixed){
      const available=Math.max(50,h-p.height-30);
      // Keep the real control above the card, without changing the booking selection.
      const top=Math.max(8,(available-Math.min(r.height,available))/2);
      window.scrollBy({top:r.top-top,behavior:'auto'});
      r=target.getBoundingClientRect();
    }
    const safe=6;
    const left=Math.max(safe,r.left-5),right=Math.min(w-safe,r.right+5);
    const top=Math.max(safe,r.top-5),bottom=Math.min(h-safe,r.bottom+5);
    if(right-left<8||bottom-top<8){modal.classList.add('sg-center');return}
    const card=panel.getBoundingClientRect();
    if(!fixed&&bottom>card.top-3&&top<card.bottom+3){
      // Very short screens (landscape/zoom): prefer readable copy over an obscured spotlight.
      modal.classList.add('sg-center');return;
    }
    if(fixed&&bottom>card.top-3&&top<card.bottom+3){
      modal.classList.add('sg-center');return;
    }
    Object.assign(hole.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
    modal.classList.add('sg-spot');
  }
  const reflow=protect(()=>place(false));
  function showStep(){
    const step=steps[index-1]||welcome;
    heading.textContent=step.title;copy.textContent=step.copy;
    sample.hidden=!step.sample;sample.textContent=step.sample||'';
    count.textContent=index?String(index).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0'):'BIENVENIDA';
    progress.setAttribute('aria-valuenow',String(index));
    progress.querySelector('span').style.width=(index/steps.length*100)+'%';
    prev.hidden=index===0;
    next.textContent=index===0?'Empezar':index===steps.length?'Finalizar':'Siguiente';
    panel.classList.remove('sg-enter');void panel.offsetWidth;panel.classList.add('sg-enter');
    heading.focus({preventScroll:true});
    place(true);
    if(frame)cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{frame=0;reflow()});
  }
  function open(source){
    if(active)return;
    // A manual click is explicit. Automatic opening will never interrupt a draft,
    // a payment return, an existing booking, a deep link or recent user interaction.
    if(source==='auto'&&(!storageOK||alreadySeen||dirty||existingBooking()||document.visibilityState!=='visible'||window.scrollY>25))return;
    position={x:window.scrollX,y:window.scrollY};
    opener=source==='manual'?help:document.activeElement;
    active=true;index=0;
    document.documentElement.classList.add('sg-active');
    try{modal.showModal();showStep()}catch{cleanup(false)}
  }
  const interacted=e=>{if(e.isTrusted&&!active)dirty=true};
  // No listeners mutate the booking form or simulate any client action.
  for(const event of ['pointerdown','input','change','keydown'])document.addEventListener(event,interacted,{capture:true,passive:true});
  help.addEventListener('click',protect(()=>open('manual')));
  skip.addEventListener('click',protect(()=>cleanup(true)));
  prev.addEventListener('click',protect(()=>{if(index>0){index--;showStep()}}));
  next.addEventListener('click',protect(()=>{if(index===steps.length)cleanup(true);else{index++;showStep()}}));
  modal.addEventListener('keydown',protect(e=>{
    if(e.key!=='Tab')return;
    const buttons=[skip,prev,next].filter(b=>!b.hidden&&!b.disabled);
    if(!buttons.length)return;
    const first=buttons[0],last=buttons[buttons.length-1],focused=document.activeElement;
    if(e.shiftKey&&(focused===first||focused===heading)){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&focused===last){e.preventDefault();first.focus()}
  }));
  modal.addEventListener('cancel',e=>{e.preventDefault();cleanup(true)});
  modal.addEventListener('close',()=>{if(active)cleanup(true)});
  window.addEventListener('resize',reflow,{passive:true});
  window.addEventListener('scroll',reflow,{passive:true});
  window.visualViewport?.addEventListener('resize',reflow,{passive:true});
  setTimeout(protect(()=>open('auto')),250);
})();`;

// CSP already permits inline scripts/styles. Only insert into intact HTML and
// never throw on a changed markup shape: the original page remains usable.
export function injectTutorial(html) {
  if(typeof html!=='string'||html.includes('id="sg-dialog"')||!html.includes('</head>')||!html.includes('</body>'))return html;
  const code='<script id="santino-guide-js">'+browserScript+'</script>';
  return html.replace('</head>',()=>style+'\n</head>').replace('</body>',()=>markup+code+'\n</body>');
}
