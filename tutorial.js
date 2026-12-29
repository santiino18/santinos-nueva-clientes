// The tour is injected only into this customer's HTML at the Worker boundary.
// It deliberately has no API calls, no form writes, and no booking/payment hooks.
const style = `
<style id="santino-guide-style">
#sg-help{font-size:.75rem;font-family:inherit;cursor:pointer;min-height:44px;letter-spacing:inherit}
#sg-help:focus-visible{outline:2px solid #c8ff3d;outline-offset:2px}
html.sg-active{scroll-behavior:auto!important}
#sg-dialog:not([open]){display:none}
#sg-dialog[open]{display:block;position:fixed;inset:0;margin:0;border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;background:transparent;color:#f5f2eb;overflow:hidden;overscroll-behavior:contain;box-sizing:border-box}
#sg-dialog::backdrop{background:transparent}
#sg-shade{position:absolute;inset:0;background:rgba(0,0,0,.78);pointer-events:none}
#sg-dialog.sg-spot #sg-shade{background:transparent}
/* A clean cut-out, not a new outline around an already outlined control. */
#sg-hole{display:none;position:absolute;border:0;border-radius:14px;box-shadow:0 0 0 180vmax rgba(0,0,0,.78);pointer-events:none;box-sizing:border-box}
#sg-dialog.sg-spot #sg-hole{display:block}
#sg-panel{position:absolute;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom));width:min(94%,454px);max-height:calc(100% - 24px);max-height:min(calc(100dvh - 28px),410px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:18px 20px 16px;color:#f5f2eb;background:linear-gradient(142deg,#282c1c 0%,#151711 43%,#10110e 100%);border:0;border-radius:22px;box-shadow:0 18px 60px #000a;font-family:var(--font-sans,Jost,system-ui,sans-serif)}
#sg-dialog.sg-top #sg-panel{bottom:auto;top:max(12px,env(safe-area-inset-top))}
#sg-dialog.sg-center #sg-panel{bottom:auto;top:50%;transform:translate(-50%,-50%)}
#sg-panel .sg-brand{display:flex;align-items:center;gap:11px;min-width:0}
#sg-avatar{width:50px;height:50px;flex:none;display:grid;place-items:center;position:relative;color:#c8ff3d;background:#313b1b;border:0;border-radius:17px;box-shadow:inset 0 0 18px #c8ff3d12}
#sg-avatar svg{width:29px;height:29px;transform-origin:center}
#sg-avatar::after{content:'';position:absolute;right:4px;top:4px;width:7px;height:7px;border-radius:50%;background:#c8ff3d;box-shadow:0 0 12px #c8ff3d80}
#sg-panel .sg-voice{min-width:0;flex:1;line-height:1.15}
#sg-panel .sg-overline{display:block;font-weight:650;font-size:10px;letter-spacing:.17em;text-transform:uppercase;color:#c8ff3d}
#sg-panel .sg-speaker{display:block;margin-top:4px;font-family:Anton,Impact,sans-serif;font-weight:400;font-size:19px;color:#f5f2eb;letter-spacing:.025em}
#sg-count{align-self:start;white-space:nowrap;color:#d6dfbf;font-size:10px;letter-spacing:.08em;font-weight:700;margin-top:2px}
#sg-progress{height:3px;margin:13px 0 14px;background:#3d4430;border-radius:4px;overflow:hidden}
#sg-progress span{height:100%;width:0%;display:block;background:#c8ff3d;transition:width .2s ease-out}
#sg-title{margin:0!important;color:#f5f2eb!important;line-height:1.02!important;letter-spacing:0;outline:none!important}
#sg-title-main{display:block;font-family:Anton,Impact,'Arial Narrow',sans-serif;font-size:clamp(29px,7.6vw,42px);font-weight:400;letter-spacing:.018em;text-transform:uppercase;line-height:1.05;overflow-wrap:break-word}
#sg-title-accent{display:block;margin:3px 0 0;font-family:var(--font-serif,'Bodoni Moda',Didot,Georgia,serif);font-weight:500;font-style:italic;font-size:clamp(22px,5.8vw,31px);line-height:1.05;color:#c8ff3d;text-transform:none;overflow-wrap:break-word}
#sg-copy{margin:11px 0 0;color:#f2f1e9;font:500 15px/1.48 var(--font-sans,Jost,system-ui,sans-serif)}
#sg-sample{margin:10px 0 0;color:#c8ff3d;font-size:12px;font-weight:600;line-height:1.35}
#sg-note{margin:11px 0 0;color:#bdc6aa;font-size:11px;line-height:1.3;letter-spacing:.015em}
#sg-controls{display:flex;align-items:center;justify-content:space-between;gap:7px;margin-top:13px}
#sg-panel button{min-height:44px;padding:9px 12px;border:0;border-radius:11px;background:#2b3022;color:#f5f2eb;font-size:13px;line-height:1.15;font-weight:650;font-family:inherit;cursor:pointer}
#sg-panel button:focus-visible{outline:2px solid #f5f2eb;outline-offset:-4px}
#sg-panel #sg-next{margin-left:auto;min-width:112px;background:#c8ff3d;color:#10130a;font-weight:800}
#sg-panel #sg-next:focus-visible{outline-color:#14170d}
#sg-panel #sg-skip{padding-inline:4px;color:#d5dcc7;background:transparent;font-size:12px;text-decoration:underline;text-underline-offset:3px}
#sg-panel [hidden]{display:none!important}
#sg-panel.sg-enter #sg-avatar svg{animation:sg-speak .84s ease-in-out 2}
#sg-panel.sg-enter #sg-avatar::after{animation:sg-blink .78s ease-in-out 2}
#sg-panel.sg-enter #sg-title,#sg-panel.sg-enter #sg-copy{animation:sg-reveal .28s ease-out both}
@keyframes sg-speak{0%,100%{transform:rotate(-6deg) scale(.96)}50%{transform:rotate(9deg) scale(1.13)}}
@keyframes sg-blink{0%,100%{opacity:.6}50%{opacity:1}}
@keyframes sg-reveal{from{opacity:.64;transform:translateY(3px)}to{opacity:1;transform:none}}
@media(max-width:350px){#sg-panel{padding:15px 13px 13px}#sg-avatar{width:44px;height:44px;border-radius:14px}#sg-controls{gap:4px}#sg-panel button{padding:8px;font-size:12px}#sg-panel #sg-next{min-width:92px}#sg-title-main{font-size:28px}#sg-title-accent{font-size:22px}#sg-copy{font-size:14px}}
@media(prefers-reduced-motion:reduce){#sg-panel,#sg-panel *,#sg-panel *::after,#sg-progress span{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
</style>`;

const markup = `
<dialog id="sg-dialog" class="sg-center" aria-labelledby="sg-title" aria-describedby="sg-copy sg-note">
  <div id="sg-shade" aria-hidden="true"></div><div id="sg-hole" aria-hidden="true"></div>
  <div id="sg-panel">
    <div class="sg-brand">
      <!-- Same visual identity as #sai-trigger / Tu asesor de estilo; no separate AI service. -->
      <span id="sg-avatar" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3l3.5 9.5L29 16l-9.5 3.5L16 29l-3.5-9.5L3 16l9.5-3.5L16 3Z"/><path d="M25 3v6M22 6h6M7 24v5M4.5 26.5h5"/></svg></span>
      <span class="sg-voice"><span class="sg-overline">SANTINO / IA · GUÍA RÁPIDA</span><span class="sg-speaker">Tu asesor de estilo</span></span>
      <span id="sg-count"></span>
    </div>
    <div id="sg-progress" role="progressbar" aria-label="Progreso del tutorial" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0"><span></span></div>
    <h2 id="sg-title" tabindex="-1"><span id="sg-title-main">¡Hola!</span> <em id="sg-title-accent">Soy Santino IA.</em></h2>
    <p id="sg-copy"></p><p id="sg-sample" hidden></p>
    <p id="sg-note">Guía prearmada · No reserva ni cobra.</p>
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
  const welcome={title:'¡Hola!',accent:'Soy Santino IA.',copy:'Te acompaño a sacar tu turno. Mirá cómo se hace en cinco pasos, sin reservar de verdad.'};
  const steps=[
    {title:'Elegí el corte.',accent:'Tu estilo, tus reglas.',copy:'Mirá el catálogo: cada servicio tiene su precio y duración. Elegí el que más te guste.',targets:['#card-foto-mullet','#titulo-servicios']},
    {title:'Armá tu turno.',accent:'El momento es tuyo.',copy:'Elegí barbero o Cualquiera disponible. Después marcá día y horario libre.',targets:['#barber-grid .barber-card','#barber-grid','#campo-dia','#label-paso-hora']},
    {title:'Tus datos.',accent:'Así de simple.',copy:'En la reserva real, completá tu nombre, teléfono y correo. Nada más.',targets:['#campo-nombre']},
    {title:'Confirmá.',accent:'A un toque.',copy:'Pagá en el local y confirmá por WhatsApp, o elegí Mercado Pago si está disponible. Tocá Reservar.',targets:['#mp-choice-wrap .mp-option','#btn-reservar','#barra-inferior']},
    {title:'¡Listo!',accent:'Nos vemos ahí.',copy:'Revisá el estado y guardá el enlace. Si pagás en el local, confirmá tu turno por WhatsApp.',targets:['#mp-view-btn','#mp-result'],sample:'Después de reservar: Ver mi turno'}
  ];
  const heading=get('sg-title'), titleMain=get('sg-title-main'), titleAccent=get('sg-title-accent'), copy=get('sg-copy'), sample=get('sg-sample'), hole=get('sg-hole');
  const next=get('sg-next'), prev=get('sg-prev'), skip=get('sg-skip'), count=get('sg-count'), progress=get('sg-progress');
  if([heading,titleMain,titleAccent,copy,sample,hole,next,prev,skip,count,progress].some(x=>!x))return;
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
      const available=Math.max(0,p.top-24);
      // Leave distinct breathing room between the highlighted control and the card.
      const top=Math.max(10,(available-Math.min(r.height,available))/2);
      window.scrollBy({top:r.top-top,behavior:'auto'});
      r=target.getBoundingClientRect();
    }
    const safe=8;
    const card=panel.getBoundingClientRect(),gap=14;
    const left=Math.max(safe,r.left-4),right=Math.min(w-safe,r.right+4);
    const top=Math.max(safe,r.top-4),bottom=Math.min(h-safe,r.bottom+4);
    if(right-left<8||bottom-top<8){modal.classList.add('sg-center');return}
    if(bottom>card.top-gap&&top<card.bottom+gap){
      // Short screens or zoom: prefer a readable clean card, never overlapping focus.
      modal.classList.add('sg-center');return;
    }
    Object.assign(hole.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
    modal.classList.add('sg-spot');
  }
  const reflow=protect(()=>place(false));
  function showStep(){
    const step=steps[index-1]||welcome;
    titleMain.textContent=step.title;titleAccent.textContent=step.accent;copy.textContent=step.copy;
    sample.hidden=!step.sample;sample.textContent=step.sample||'';
    count.textContent=index?String(index).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0'):'5 PASOS';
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
